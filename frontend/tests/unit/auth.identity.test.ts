import { describe, expect, it } from "vitest";

import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { hashPassword } from "@/lib/api/adapters/mock/engine/identity";
import { memorySettings } from "@/lib/api/adapters/mock/engine/settings";
import {
  SimEngine,
  type SentMail,
} from "@/lib/api/adapters/mock/engine/sim-engine";
import type { EngineState } from "@/lib/api/adapters/mock/engine/tables";
import { createState } from "@/lib/api/adapters/mock/fixtures/scenarios";
import { DEMO_PASSWORD } from "@/lib/api/adapters/mock/fixtures/seed";
import { ApiError } from "@/lib/api/contracts";

const NOW = Date.parse("2026-12-14T08:00:00Z");
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const NOUR = "nour.adel@example.com";
const NEW = {
  fullName: "Omar Khaled",
  email: "Omar.Khaled@Example.com",
  password: "First-Pass1",
  acceptsDataProcessing: true,
};

function start(change: (state: EngineState) => void = () => {}) {
  const state = createState("default");
  state.sessionUserId = null;
  change(state);
  const saved: EngineState[] = [];
  const clock = { now: NOW };
  const mails: SentMail[] = [];
  const engine = new SimEngine({
    now: () => clock.now,
    persistence: {
      load: () => Promise.resolve(state),
      save: async (next) => void saved.push(structuredClone(next)),
    },
  });
  engine.onMail = (mail) => mails.push(mail);
  const { auth } = createMockApi(engine);
  const login = (password = DEMO_PASSWORD, email = NOUR) =>
    auth.login({ email, password });
  const lastToken = () =>
    new URL(mails.at(-1)!.link!, "http://x").searchParams.get("token")!;
  return { auth, clock, mails, saved, login, lastToken };
}

const failure = async (call: Promise<unknown>): Promise<ApiError> => {
  const reason: unknown = await call.then(
    () => new Error("It did not fail"),
    (error: unknown) => error,
  );
  expect(reason).toBeInstanceOf(ApiError);
  return reason as ApiError;
};
const code = async (call: Promise<unknown>) => (await failure(call)).code;

const nour = (state: EngineState) =>
  Object.values(state.tables.users).find(({ email }) => email === NOUR)!;
const suspended = (state: EngineState) => {
  nour(state).status = "suspended";
};
const unverified = (state: EngineState) => {
  delete nour(state).emailVerifiedAt;
  state.sessionUserId = nour(state).id;
};

describe("password hashes", () => {
  it("are salted, and the seed has the one of the demo password", async () => {
    const [first, second] = await Promise.all([
      hashPassword("First-Pass1"),
      hashPassword("First-Pass1"),
    ]);
    expect(first).not.toBe(second);
    const seeded = nour(createState("default")).passwordHash!;
    expect(await hashPassword(DEMO_PASSWORD, seeded)).toBe(seeded);
    expect(await hashPassword("wrong", seeded)).not.toBe(seeded);
  });
});

describe("login (FR-03, FR-05)", () => {
  it("starts a session, whatever the case of the email", async () => {
    const { auth, login } = start();
    const { user, expiresAt } = await login(
      DEMO_PASSWORD,
      " NOUR.Adel@example.com ",
    );
    expect(user).toMatchObject({ fullName: "Nour Adel", role: "learner" });
    expect(expiresAt).toBe("2026-12-14T08:15:00.000Z");
    expect((await auth.me()).email).toBe(NOUR);
  });

  it("never shows the password hash", async () => {
    const { auth, login } = start();
    const answers = [
      await login(),
      await auth.me(),
      await auth.refresh(),
      await auth.updateProfile({ bio: "New" }),
    ];
    expect(JSON.stringify(answers)).not.toMatch(/pbkdf2|passwordHash/);
  });

  it.each([
    ["a known email", NOUR],
    ["an unknown email", "nobody@example.com"],
  ])("locks %s after 5 failures, from the 6th attempt on", async (_, email) => {
    const { clock, login } = start();
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      expect(await code(login("wrong", email)), `${attempt}`).toBe(
        "InvalidCredentials",
      );
      clock.now += SECOND;
    }
    // Locked at the time of the 5th failure, one second ago. The right password does not help.
    expect(await failure(login(DEMO_PASSWORD, email))).toMatchObject({
      code: "AccountLocked",
      status: 423,
      retryAfter: 899,
    });
    clock.now += 899 * SECOND - 1;
    expect(await failure(login(DEMO_PASSWORD, email))).toMatchObject({
      code: "AccountLocked",
      retryAfter: 1,
    });
    clock.now += 1;
    // The count starts again.
    expect(await code(login("wrong", email))).toBe("InvalidCredentials");
    expect(await code(login("wrong", email))).toBe("InvalidCredentials");
  });

  it("signs in again after the lock", async () => {
    const { clock, login } = start();
    for (let i = 0; i < 5; i += 1) await failure(login("wrong"));
    clock.now += 15 * MINUTE;
    expect((await login()).user.email).toBe(NOUR);
  });

  it("saves the failures", async () => {
    const { login, saved } = start();
    await failure(login("wrong"));
    expect(saved).toHaveLength(1);
    expect(saved[0]!.identity.failedLogins[NOUR]).toEqual([NOW]);
  });

  it("counts only the last 15 minutes, and a success clears the count", async () => {
    const { clock, login } = start();
    for (let i = 0; i < 4; i += 1) await failure(login("wrong"));
    clock.now += 15 * MINUTE;
    await failure(login("wrong"));
    expect((await login()).user.email).toBe(NOUR);
    for (let i = 0; i < 4; i += 1) await failure(login("wrong"));
    expect((await login()).user.email).toBe(NOUR);
  });

  it("sends the lockout notice to an account, and to nobody else", async () => {
    const { login, mails } = start();
    for (let i = 0; i < 5; i += 1) {
      await failure(login("wrong"));
      await failure(login("wrong", "nobody@example.com"));
    }
    expect(mails).toEqual([
      { kind: "account_locked", to: NOUR, sentAt: "2026-12-14T08:00:00.000Z" },
    ]);
  });

  it("tells about a suspension only after the right password", async () => {
    const { auth, login } = start(suspended);
    expect(await code(login("wrong"))).toBe("InvalidCredentials");
    expect(await code(login())).toBe("AccountSuspended");
    expect(await code(auth.me())).toBe("SessionExpired");
  });

  it("does not lose failures that arrive together", async () => {
    const { login } = start();
    await Promise.all([1, 2, 3, 4, 5].map(() => failure(login("wrong"))));
    expect(await code(login())).toBe("AccountLocked");
  });
});

describe("a suspended user with a session", () => {
  it("can only sign out", async () => {
    const { auth } = start((state) => {
      suspended(state);
      state.sessionUserId = nour(state).id;
    });
    expect(await code(auth.me())).toBe("AccountSuspended");
    await auth.logout();
    expect(await code(auth.me())).toBe("SessionExpired");
  });

  it("logout works without a session as well (UC-02 A11)", async () => {
    await expect(start().auth.logout()).resolves.toBeUndefined();
  });
});

describe("register (FR-01)", () => {
  it("creates an unverified learner without a session, and sends the link", async () => {
    const { auth, mails, login } = start();
    const user = await auth.register(NEW);
    expect(user).toEqual({
      id: expect.any(String) as string,
      fullName: "Omar Khaled",
      email: "omar.khaled@example.com",
      emailVerified: false,
      role: "learner",
      status: "active",
    });
    expect(await code(auth.me())).toBe("SessionExpired");
    expect(mails).toEqual([
      {
        kind: "email_verification",
        to: "omar.khaled@example.com",
        link: expect.stringMatching(
          /^\/verify-email\/confirm\?token=[\w-]{43}$/,
        ) as string,
        sentAt: "2026-12-14T08:00:00.000Z",
      },
    ]);
    await login(NEW.password, NEW.email);
    expect(await auth.me()).toMatchObject({ id: user.id, skillTags: [] });
  });

  it("keeps no password and no token, only hashes", async () => {
    const { auth, saved, lastToken } = start();
    await auth.register(NEW);
    const stored = JSON.stringify(saved);
    expect(stored).not.toContain(NEW.password);
    expect(stored).not.toContain(lastToken());
    expect(stored).toContain("pbkdf2-sha256$");
  });

  it("refuses an email that is taken, in any case", async () => {
    const { auth, mails, saved } = start();
    expect(
      await failure(auth.register({ ...NEW, email: "NOUR.ADEL@example.com" })),
    ).toMatchObject({ code: "EmailTaken", status: 409 });
    expect(mails).toEqual([]);
    expect(saved).toEqual([]);
  });

  it.each([
    ["fullName", { fullName: "  " }],
    ["email", { email: "omar@" }],
    ["password", { password: "weakpassword" }],
    ["acceptsDataProcessing", { acceptsDataProcessing: false }],
  ])("checks %s again", async (field, change) => {
    const error = await failure(start().auth.register({ ...NEW, ...change }));
    expect(error.code).toBe("ValidationError");
    expect(Object.keys(error.fieldErrors!)).toEqual([field]);
  });
});

describe("the verification link (FR-02)", () => {
  it("works once, also signed out", async () => {
    const { auth, lastToken, login } = start();
    await auth.register(NEW);
    await auth.verifyEmail(lastToken());
    expect(await failure(auth.verifyEmail(lastToken()))).toMatchObject({
      code: "NotFound",
      status: 404,
    });
    expect((await login(NEW.password, NEW.email)).user.emailVerified).toBe(
      true,
    );
  });

  it("is valid for 24 hours", async () => {
    const early = start();
    await early.auth.register(NEW);
    early.clock.now += 24 * HOUR - 1;
    await early.auth.verifyEmail(early.lastToken());

    const late = start();
    await late.auth.register(NEW);
    late.clock.now += 24 * HOUR;
    expect(await code(late.auth.verifyEmail(late.lastToken()))).toBe(
      "NotFound",
    );
  });

  it.each(["", "unknown"])("answers NotFound for %j", async (token) => {
    expect(await code(start().auth.verifyEmail(token))).toBe("NotFound");
  });

  it("cannot be sent twice within 60 seconds", async () => {
    const { auth, mails } = start(unverified);
    await auth.resendVerification();
    expect(await failure(auth.resendVerification())).toMatchObject({
      code: "RateLimited",
      retryAfter: 60,
    });
    expect(mails).toHaveLength(1);
  });

  it("can be sent again after 60 seconds, and then only the new one works", async () => {
    const { auth, clock, lastToken } = start(unverified);
    await auth.resendVerification();
    const older = lastToken();
    clock.now += 59_001;
    expect((await failure(auth.resendVerification())).retryAfter).toBe(1);
    clock.now += 999;
    await auth.resendVerification();
    expect(lastToken()).not.toBe(older);
    expect(await code(auth.verifyEmail(older))).toBe("NotFound");
    await auth.verifyEmail(lastToken());
    expect((await auth.me()).emailVerified).toBe(true);
  });

  it("the cooldown runs from the registration", async () => {
    const { auth, clock, login } = start();
    await auth.register(NEW);
    clock.now += 20 * SECOND;
    await login(NEW.password, NEW.email);
    expect((await failure(auth.resendVerification())).retryAfter).toBe(40);
  });

  it("a verified account changes nothing, and a visitor has no link to send", async () => {
    const { auth, login, mails } = start();
    expect(await code(auth.resendVerification())).toBe("SessionExpired");
    await login();
    await auth.resendVerification();
    await auth.resendVerification();
    expect(mails).toEqual([]);
  });
});

describe("password reset (FR-06)", () => {
  it("answers the same for a known, an unknown and a suspended account", async () => {
    const known = start();
    const other = start(suspended);
    expect(await known.auth.requestPasswordReset({ email: NOUR })).toBe(
      await known.auth.requestPasswordReset({ email: "nobody@example.com" }),
    );
    expect(
      await other.auth.requestPasswordReset({ email: NOUR }),
    ).toBeUndefined();
    expect(known.mails.map(({ kind, to }) => [kind, to])).toEqual([
      ["password_reset", NOUR],
    ]);
    expect(known.mails[0]!.link).toMatch(/^\/reset-password\?token=/);
    expect(other.mails).toEqual([]);
  });

  it("sets the password once and ends the session of that user", async () => {
    const { auth, lastToken, login } = start((state) => {
      state.sessionUserId = nour(state).id;
    });
    await auth.requestPasswordReset({ email: NOUR.toUpperCase() });
    const token = lastToken();
    await auth.resetPassword({ token, password: "Second-Pass2" });
    expect(await code(auth.me())).toBe("SessionExpired");
    expect(await code(login())).toBe("InvalidCredentials");
    expect((await login("Second-Pass2")).user.email).toBe(NOUR);
    expect(
      await code(auth.resetPassword({ token, password: "Third-Pass3" })),
    ).toBe("NotFound");
  });

  it("leaves the session of another user alone", async () => {
    const { auth, lastToken, login } = start();
    await login(DEMO_PASSWORD, "admin@example.com");
    await auth.requestPasswordReset({ email: NOUR });
    await auth.resetPassword({ token: lastToken(), password: "Second-Pass2" });
    expect((await auth.me()).role).toBe("administrator");
  });

  it("a weak password does not use the link up (UC-04 A3)", async () => {
    const { auth, lastToken } = start();
    await auth.requestPasswordReset({ email: NOUR });
    const token = lastToken();
    expect(
      (await failure(auth.resetPassword({ token, password: "weak" })))
        .fieldErrors,
    ).toHaveProperty("password");
    await auth.resetPassword({ token, password: "Second-Pass2" });
  });

  it("is valid for 15 minutes, and a new link replaces the older one", async () => {
    const { auth, clock, lastToken } = start();
    await auth.requestPasswordReset({ email: NOUR });
    const first = lastToken();
    await auth.requestPasswordReset({ email: NOUR });
    const second = lastToken();
    const reset = (token: string) =>
      auth.resetPassword({ token, password: "Second-Pass2" });
    expect(await code(reset(first))).toBe("NotFound");
    clock.now += 15 * MINUTE;
    expect(await code(reset(second))).toBe("NotFound");
  });

  it("a link of one kind does not work as the other", async () => {
    const { auth, lastToken } = start();
    await auth.requestPasswordReset({ email: NOUR });
    expect(await code(auth.verifyEmail(lastToken()))).toBe("NotFound");
  });
});

describe("Google (FR-07, R16)", () => {
  const LINK = "/sign-in/link-account";

  it("asks for the password first, and signs in from then on", async () => {
    const { auth } = start();
    expect(await auth.federatedStartUrl("google", "/catalog")).toBe(LINK);
    expect(await auth.pendingLink()).toEqual({
      provider: "google",
      email: NOUR,
    });
    expect(await code(auth.me())).toBe("SessionExpired");
    const { user } = await auth.linkFederated({ password: DEMO_PASSWORD });
    expect(user.email).toBe(NOUR);
    expect(await code(auth.pendingLink())).toBe("FederatedFlowInvalid");
    await auth.logout();
    expect(await auth.federatedStartUrl("google", "/catalog")).toBe("/catalog");
    expect((await auth.me()).email).toBe(NOUR);
    expect(await auth.federatedStartUrl("google", "//evil.example")).toBe(
      "/dashboard",
    );
  });

  it("the pending link ends after 10 minutes", async () => {
    const { auth, clock } = start();
    await auth.federatedStartUrl("google");
    clock.now += 10 * MINUTE;
    for (const call of [
      auth.pendingLink(),
      auth.linkFederated({ password: DEMO_PASSWORD }),
    ]) {
      expect(await code(call)).toBe("FederatedFlowInvalid");
    }
  });

  it("a wrong password counts toward the lockout of the account", async () => {
    const { auth, login } = start();
    await auth.federatedStartUrl("google");
    for (let i = 0; i < 5; i += 1) {
      expect(await code(auth.linkFederated({ password: "wrong" }))).toBe(
        "InvalidCredentials",
      );
    }
    expect(await code(auth.linkFederated({ password: DEMO_PASSWORD }))).toBe(
      "AccountLocked",
    );
    expect(await code(login())).toBe("AccountLocked");
  });

  it("a suspended account is not linked", async () => {
    const { auth, saved } = start(suspended);
    await auth.federatedStartUrl("google");
    expect(await code(auth.linkFederated({ password: DEMO_PASSWORD }))).toBe(
      "AccountSuspended",
    );
    expect(saved.at(-1)!.tables.federatedIdentities).toEqual({});
  });

  it("refuses a linked account that is suspended or locked, with a key", async () => {
    const link = async (change: (state: EngineState) => void) => {
      const { auth } = start((state) => {
        const { id } = nour(state);
        state.tables.federatedIdentities.f = {
          id: "f",
          userId: id,
          provider: "google",
          subject: "mock-google-nour",
          emailAtLink: NOUR,
          linkedAt: "2026-12-14T07:00:00.000Z",
        };
        change(state);
      });
      return auth.federatedStartUrl("google");
    };
    expect(await link(suspended)).toBe("/sign-in?error=account_suspended");
    expect(
      await link((state) => {
        state.identity.lockedUntil[NOUR] = NOW + 1;
      }),
    ).toBe("/sign-in?error=account_locked");
    expect(await link(() => {})).toBe("/dashboard");
  });

  it("LinkedIn is not enabled", async () => {
    expect(await code(start().auth.federatedStartUrl("linkedin"))).toBe(
      "NotFound",
    );
  });
});

describe("the engine (R13)", () => {
  it("still refuses everything else without a session", async () => {
    const { auth } = start();
    for (const call of [
      auth.me(),
      auth.refresh(),
      auth.updateProfile({ bio: "x" }),
      auth.resendVerification(),
    ]) {
      expect(await code(call)).toBe("SessionExpired");
    }
  });

  it("an injected fault stops a public operation too, and changes nothing", async () => {
    const settings = memorySettings();
    settings.write({
      clockOffset: 0,
      faults: { "auth.login": { code: "RateLimited", times: 1 } },
    });
    const { auth } = createMockApi(new SimEngine({ settings }));
    const call = () => auth.login({ email: NOUR, password: DEMO_PASSWORD });
    expect(await failure(call())).toMatchObject({
      code: "RateLimited",
      retryAfter: 30,
    });
    expect((await call()).user.email).toBe(NOUR);
  });
});

describe("the scenarios (R17)", () => {
  const open = (id: string) => {
    const engine = new SimEngine({ seedId: id });
    return createMockApi(engine).auth;
  };
  const signIn = { email: NOUR, password: DEMO_PASSWORD };

  it("auth.signed-out", async () => {
    expect(await code(open("auth.signed-out").me())).toBe("SessionExpired");
  });
  it("auth.unverified", async () => {
    expect((await open("auth.unverified").me()).emailVerified).toBe(false);
  });
  it("auth.suspended", async () => {
    const auth = open("auth.suspended");
    expect(await code(auth.me())).toBe("AccountSuspended");
    expect(await code(auth.login(signIn))).toBe("AccountSuspended");
  });
  it("auth.locked", async () => {
    const error = await failure(open("auth.locked").login(signIn));
    expect(error.code).toBe("AccountLocked");
    expect(error.retryAfter).toBeGreaterThan(890);
  });
  it("auth.pending-link", async () => {
    const auth = open("auth.pending-link");
    expect((await auth.pendingLink()).email).toBe(NOUR);
    expect(await code(auth.me())).toBe("SessionExpired");
  });
});
