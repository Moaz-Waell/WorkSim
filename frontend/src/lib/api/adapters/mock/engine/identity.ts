import { meetsPasswordPolicy } from "@/lib/session/password-policy";
import { safeReturnTo } from "@/lib/session/return-to";
import { ROLE_HOME } from "@/lib/session/roles";

import {
  ApiError,
  type SessionResponse,
  type UserView,
} from "../../../contracts";
import type { AuthApi } from "../../../ports";

import {
  SaveThenReject,
  type PublicContext,
  type SimEngine,
} from "./sim-engine";
import type { EngineState, OneTimeTokenRow, UserRow } from "./tables";

const MINUTE = 60_000;
/** The mock never ends it by itself: tests inject `TokenExpired`. */
const ACCESS_TOKEN_LIFE = 15 * MINUTE;
const VERIFICATION_LIFE = 24 * 60 * MINUTE;
const RESET_LIFE = 15 * MINUTE;
const PENDING_LINK_LIFE = 10 * MINUTE;
const RESEND_COOLDOWN = MINUTE;
/** FR-05: this many failures within the window lock the account for as long again. */
const MAX_FAILURES = 5;
const LOCKOUT = 15 * MINUTE;

/** Whom Google always answers with in the mock (R16). */
const GOOGLE_USER = {
  provider: "google",
  subject: "mock-google-nour",
  email: "nour.adel@example.com",
} as const;

const ALGORITHM = "pbkdf2-sha256";
const ITERATIONS = 100_000;
const encoder = new TextEncoder();

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string) =>
  Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

/**
 * A salted hash, "algorithm$iterations$salt$hash". Pass an earlier hash to use its salt: the
 * result is the same when the password is. The server uses Argon2id (NFR-12), which a
 * browser does not have.
 */
export async function hashPassword(
  password: string,
  earlier?: string,
): Promise<string> {
  const salt = earlier
    ? fromBase64(earlier.split("$")[2]!)
    : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
    key,
    256,
  );
  return [
    ALGORITHM,
    ITERATIONS,
    toBase64(salt),
    toBase64(new Uint8Array(bits)),
  ].join("$");
}

const hashToken = async (token: string) =>
  toBase64(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", encoder.encode(token)),
    ),
  );

interface NewToken {
  token: string;
  tokenHash: string;
}

async function createToken(): Promise<NewToken> {
  const token = toBase64(crypto.getRandomValues(new Uint8Array(32)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
  return { token, tokenHash: await hashToken(token) };
}

const normalize = (email: string) => email.trim().toLowerCase();
const toInstant = (time: number) => new Date(time).toISOString();
const secondsLeft = (until: number, now: number) =>
  Math.ceil((until - now) / 1000);

const userByEmail = (state: Pick<EngineState, "tables">, email: string) =>
  Object.values(state.tables.users).find((user) => user.email === email);

const invalid = (field: string, message: string) =>
  new ApiError("ValidationError", { fieldErrors: { [field]: message } });

export const toUserView = (user: UserRow): UserView => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  emailVerified: Boolean(user.emailVerifiedAt),
  role: user.role,
  status: user.status,
});

export const toSession = (user: UserRow, now: number): SessionResponse => ({
  user: toUserView(user),
  expiresAt: toInstant(now + ACCESS_TOKEN_LIFE),
});

type Purpose = OneTimeTokenRow["purpose"];

/** Uses up every open token of a user, so at most the newest link works (DN-3). */
function consumeTokens(
  { tables, now }: PublicContext,
  userId: string,
  purpose: Purpose,
): void {
  for (const row of Object.values(tables.oneTimeTokens)) {
    if (row.userId === userId && row.purpose === purpose) {
      row.consumedAt ??= toInstant(now);
    }
  }
}

const MAILS = {
  email_verification: {
    path: "/verify-email/confirm",
    life: VERIFICATION_LIFE,
  },
  password_reset: { path: "/reset-password", life: RESET_LIFE },
};

function sendLink(
  context: PublicContext,
  user: UserRow,
  purpose: Purpose,
  { token, tokenHash }: NewToken,
): void {
  const { tables, now, send } = context;
  const { path, life } = MAILS[purpose];
  consumeTokens(context, user.id, purpose);
  const id = crypto.randomUUID();
  tables.oneTimeTokens[id] = {
    id,
    userId: user.id,
    purpose,
    tokenHash,
    createdAt: toInstant(now),
    expiresAt: toInstant(now + life),
  };
  send({ kind: purpose, to: user.email, link: `${path}?token=${token}` });
}

/**
 * The user of a token that is known, unused and in time. CD-28 has no code for any other
 * token, so all of them are `NotFound` (contract gap, R15).
 */
function userOfToken(
  { tables, now }: PublicContext,
  tokenHash: string,
  purpose: Purpose,
): UserRow {
  const row = Object.values(tables.oneTimeTokens).find(
    (entry) => entry.tokenHash === tokenHash && entry.purpose === purpose,
  );
  const user = row && tables.users[row.userId];
  if (!user || row.consumedAt || Date.parse(row.expiresAt) <= now) {
    throw new ApiError("NotFound");
  }
  return user;
}

const isLocked = ({ identity, now }: PublicContext, email: string) =>
  (identity.lockedUntil[email] ?? 0) > now;

/** Throws while the account is locked. The password is not looked at then (UC-02 A2). */
function refuseLocked(context: PublicContext, email: string): void {
  if (!isLocked(context, email)) return;
  const { identity, now } = context;
  throw new ApiError("AccountLocked", {
    retryAfter: secondsLeft(identity.lockedUntil[email]!, now),
  });
}

/** The 5th failure locks, and still gets the answer of the other four (UC-02 A4). */
function countFailure(context: PublicContext, email: string): SaveThenReject {
  const { identity, now, send } = context;
  const failures = (identity.failedLogins[email] ?? [])
    .filter((time) => time > now - LOCKOUT)
    .concat(now);
  if (failures.length < MAX_FAILURES) {
    identity.failedLogins[email] = failures;
  } else {
    delete identity.failedLogins[email];
    identity.lockedUntil[email] = now + LOCKOUT;
    if (userByEmail(context, email))
      send({ kind: "account_locked", to: email });
  }
  return new SaveThenReject(new ApiError("InvalidCredentials"));
}

/** Hashes the password with the salt of the account, or a new one, which takes as long. */
const preparePassword =
  (password: string, emailOf: (state: Readonly<EngineState>) => string) =>
  (state: Readonly<EngineState>) =>
    hashPassword(password, userByEmail(state, emailOf(state))?.passwordHash);

/** The checks that sign-in and linking share, in the order of UC-02. */
function checkPassword(
  context: PublicContext,
  email: string,
  hash: string,
): UserRow | SaveThenReject {
  refuseLocked(context, email);
  const user = userByEmail(context, email);
  if (!user?.passwordHash || user.passwordHash !== hash) {
    return countFailure(context, email);
  }
  if (user.status !== "active") throw new ApiError("AccountSuspended");
  delete context.identity.failedLogins[email];
  return user;
}

function openLink({ identity, now }: PublicContext) {
  const link = identity.pendingLink;
  if (!link || link.expiresAt <= now)
    throw new ApiError("FederatedFlowInvalid");
  return link;
}

type IdentityOperations = Pick<
  AuthApi,
  | "register"
  | "verifyEmail"
  | "resendVerification"
  | "login"
  | "logout"
  | "requestPasswordReset"
  | "resetPassword"
  | "federatedStartUrl"
  | "pendingLink"
  | "linkFederated"
>;

/** `IdentitySvc` of the mock: UC-01 to UC-04 with the rules of R12. */
export function identityService(engine: SimEngine): IdentityOperations {
  return {
    register: ({ fullName, password, acceptsDataProcessing, ...body }) => {
      const email = normalize(body.email);
      return engine.writePublic(
        "auth.register",
        (context, { passwordHash, link }) => {
          if (!fullName.trim()) throw invalid("fullName", "Enter your name.");
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw invalid("email", "This email address is not valid.");
          }
          if (!meetsPasswordPolicy(password)) {
            throw invalid("password", "The password breaks the policy.");
          }
          if (!acceptsDataProcessing) {
            throw invalid("acceptsDataProcessing", "Consent is required.");
          }
          if (userByEmail(context, email)) throw new ApiError("EmailTaken");
          const user: UserRow = {
            id: crypto.randomUUID(),
            role: "learner",
            email,
            passwordHash,
            fullName: fullName.trim(),
            skillTags: [],
            theme: "system",
            emailDigestEnabled: true,
            status: "active",
            shiftVersions: [],
          };
          context.tables.users[user.id] = user;
          context.identity.verificationSentAt[user.id] = context.now;
          sendLink(context, user, "email_verification", link);
          return toUserView(user);
        },
        async () => ({
          passwordHash: await hashPassword(password),
          link: await createToken(),
        }),
      );
    },

    verifyEmail: (token) =>
      engine.writePublic(
        "auth.verifyEmail",
        (context, tokenHash) => {
          const user = userOfToken(context, tokenHash, "email_verification");
          user.emailVerifiedAt ??= toInstant(context.now);
          consumeTokens(context, user.id, "email_verification");
        },
        () => hashToken(token),
      ),

    resendVerification: () =>
      engine.write(
        "auth.resendVerification",
        (context, link) => {
          const { user, identity, now } = context;
          if (user.emailVerifiedAt) return;
          const next =
            (identity.verificationSentAt[user.id] ?? -Infinity) +
            RESEND_COOLDOWN;
          if (next > now) {
            throw new ApiError("RateLimited", {
              retryAfter: secondsLeft(next, now),
            });
          }
          identity.verificationSentAt[user.id] = now;
          sendLink(context, user, "email_verification", link);
        },
        createToken,
      ),

    login: ({ email, password }) =>
      engine.writePublic(
        "auth.login",
        (context, hash) => {
          const user = checkPassword(context, normalize(email), hash);
          if (user instanceof SaveThenReject) return user;
          context.signIn(user.id);
          return toSession(user, context.now);
        },
        preparePassword(password, () => normalize(email)),
      ),

    /** Without a session it answers the same (UC-02 A11). */
    logout: () => engine.writePublic("auth.logout", ({ signOut }) => signOut()),

    requestPasswordReset: ({ email }) =>
      engine.writePublic(
        "auth.requestPasswordReset",
        (context, link) => {
          const user = userByEmail(context, normalize(email));
          if (user?.status === "active") {
            sendLink(context, user, "password_reset", link);
          }
        },
        createToken,
      ),

    resetPassword: ({ token, password }) =>
      engine.writePublic(
        "auth.resetPassword",
        (context, { tokenHash, passwordHash }) => {
          const user = userOfToken(context, tokenHash, "password_reset");
          // Thrown, so the link still works for a better password (UC-04 A3).
          if (!meetsPasswordPolicy(password)) {
            throw invalid("password", "The password breaks the policy.");
          }
          user.passwordHash = passwordHash;
          consumeTokens(context, user.id, "password_reset");
          if (context.user?.id === user.id) context.signOut();
        },
        async () => ({
          tokenHash: await hashToken(token),
          passwordHash: await hashPassword(password),
        }),
      ),

    /**
     * Stands in for the whole way to Google and back (I-87): the answer is where the
     * callback would send the browser. The seed always has the account of `GOOGLE_USER`, so
     * the first sign-in of a new email (UC-03 A1) does not come up here.
     */
    federatedStartUrl: (provider, returnTo) =>
      engine.writePublic("auth.federatedStartUrl", (context) => {
        const { tables, identity, now } = context;
        // LinkedIn is switched off (FR-08, I-87).
        if (provider !== GOOGLE_USER.provider) throw new ApiError("NotFound");
        const linked = Object.values(tables.federatedIdentities).find(
          (row) =>
            row.provider === provider && row.subject === GOOGLE_USER.subject,
        );
        const user = linked && tables.users[linked.userId];
        if (!user) {
          identity.pendingLink = {
            ...GOOGLE_USER,
            expiresAt: now + PENDING_LINK_LIFE,
          };
          return "/sign-in/link-account";
        }
        if (user.status !== "active") return "/sign-in?error=account_suspended";
        if (isLocked(context, user.email)) {
          return "/sign-in?error=account_locked";
        }
        context.signIn(user.id);
        return safeReturnTo(returnTo) ?? ROLE_HOME[user.role];
      }),

    pendingLink: () =>
      engine.readPublic("auth.pendingLink", (context) => {
        const { provider, email } = openLink(context);
        return { provider, email };
      }),

    linkFederated: ({ password }) =>
      engine.writePublic(
        "auth.linkFederated",
        (context, hash) => {
          const { tables, identity, now } = context;
          const { provider, subject, email } = openLink(context);
          const user = checkPassword(context, email, hash);
          if (user instanceof SaveThenReject) return user;
          const id = crypto.randomUUID();
          tables.federatedIdentities[id] = {
            id,
            userId: user.id,
            provider,
            subject,
            emailAtLink: email,
            linkedAt: toInstant(now),
          };
          identity.pendingLink = null;
          context.signIn(user.id);
          return toSession(user, now);
        },
        preparePassword(
          password,
          ({ identity }) => identity.pendingLink?.email ?? "",
        ),
      ),
  };
}
