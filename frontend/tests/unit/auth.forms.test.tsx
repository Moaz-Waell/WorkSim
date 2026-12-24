import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { StrictMode, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConfirmEmail } from "@/features/auth/confirm-email";

import { LimitNotice } from "@/features/auth/form-message";
import { LinkAccountForm } from "@/features/auth/link-account-form";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";
import { resolve } from "@/features/auth/resolver";
import {
  registerSchema,
  resetSchema,
  signInSchema,
} from "@/features/auth/schemas";
import { SignInForm } from "@/features/auth/sign-in-form";
import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import { DEMO_PASSWORD } from "@/lib/api/adapters/mock/fixtures/seed";
import { ApiError, type SessionResponse } from "@/lib/api/contracts";
import type { Api } from "@/lib/api/ports";
import { useLogin, useRegister } from "@/lib/api/query/use-auth";
import { QueryProvider } from "@/lib/api/query/query-provider";
import { useQueryClient } from "@tanstack/react-query";

const router = { replace: vi.fn(), push: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const SECRET = "Secret-Pass1";
let api: Api;

const wrapper = ({ children }: { children: ReactNode }) => (
  <StrictMode>
    <QueryProvider api={api}>{children}</QueryProvider>
  </StrictMode>
);

beforeEach(() => {
  sessionStorage.clear();
  api = createMockApi(new SimEngine({ seedId: "auth.signed-out" }));
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  history.replaceState(null, "", "/");
});

describe("the resolver", () => {
  const errorsOf = async (
    schema: Parameters<typeof resolve>[0],
    values: Record<string, unknown>,
  ) => {
    const { errors } = await resolve(schema)(values as never, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    return Object.keys(errors);
  };
  const valid = {
    fullName: "Omar Khaled",
    email: "omar@example.com",
    password: "First-Pass1",
    confirm: "First-Pass1",
    consent: true,
  };

  it("tells an empty confirmation from a different one", async () => {
    for (const [confirm, message] of [
      ["", /missing/],
      ["x", /different/],
    ] as const) {
      const { errors } = await resolve(resetSchema)(
        { password: SECRET, confirm },
        undefined,
        { fields: {}, shouldUseNativeValidation: false },
      );
      expect(errors.confirm!.message).toMatch(message);
    }
  });

  it("names every field that is wrong, the confirmation too", async () => {
    expect(await errorsOf(registerSchema, {})).toEqual([
      "fullName",
      "email",
      "password",
      "confirm",
      "consent",
    ]);
    expect(await errorsOf(registerSchema, valid)).toEqual([]);
    expect(
      await errorsOf(registerSchema, { ...valid, fullName: " ", confirm: "x" }),
    ).toEqual(["fullName", "confirm"]);
    expect(
      await errorsOf(registerSchema, { ...valid, consent: false }),
    ).toEqual(["consent"]);
    expect(
      await errorsOf(registerSchema, { ...valid, email: "omar@" }),
    ).toEqual(["email"]);
    expect(
      await errorsOf(resetSchema, { password: "weak", confirm: "weak" }),
    ).toEqual(["password"]);
    // An existing password may be older than the policy.
    expect(
      await errorsOf(signInSchema, { email: "a@example.com", password: "x" }),
    ).toEqual([]);
  });
});

describe("secrets (R11)", () => {
  it.each([true, false])(
    "no password stays in the cache (accepted: %s)",
    async (accepted) => {
      if (!accepted) {
        vi.spyOn(api.auth, "login").mockRejectedValue(
          new ApiError("InvalidCredentials"),
        );
      }
      const { result } = renderHook(
        () => ({
          login: useLogin(),
          register: useRegister(),
          client: useQueryClient(),
        }),
        { wrapper },
      );
      const { client } = result.current;
      const body = {
        email: "nour.adel@example.com",
        password: accepted ? DEMO_PASSWORD : SECRET,
      };
      act(() => result.current.login.mutate(() => body));
      await waitFor(() => expect(result.current.login.isIdle).toBe(false));
      await waitFor(() => expect(result.current.login.isPending).toBe(false));
      expect(result.current.login.isSuccess).toBe(accepted);
      const kept = JSON.stringify([
        ...client
          .getMutationCache()
          .getAll()
          .map(({ state }) => state),
        ...client
          .getQueryCache()
          .getAll()
          .map(({ state }) => state),
      ]);
      expect(kept).not.toContain(body.password);
    },
  );
});

describe("the sign-in form", () => {
  it("shows a message for the six keys and for no other", async () => {
    const texts = new Set<string>();
    for (const key of [
      "federated_expired",
      "provider_unavailable",
      "email_unverified",
      "account_suspended",
      "account_locked",
      "provider_already_linked",
    ]) {
      history.replaceState(
        null,
        "",
        `/sign-in?error=${key}&returnTo=%2Fcatalog`,
      );
      render(<SignInForm />, { wrapper });
      const message = await screen.findByRole("alert");
      expect(message.textContent, key).toMatch(/\w.*\./);
      texts.add(message.textContent!);
      // The key goes, the way back stays.
      expect(location.search).toBe("?returnTo=%2Fcatalog");
      cleanup();
    }
    expect(texts.size).toBe(6);
    for (const key of ["nothing", "toString", ""]) {
      history.replaceState(null, "", `/sign-in?error=${key}`);
      render(<SignInForm />, { wrapper });
      await act(async () => {});
      expect(screen.queryByRole("alert"), key).toBeNull();
      cleanup();
    }
  });
});

describe("the verification link", () => {
  const open = async (path: string) => {
    history.replaceState(null, "", path);
    render(<ConfirmEmail />, { wrapper });
    await act(async () => {});
  };

  it("sends one request in Strict Mode, and the token leaves the address", async () => {
    const verify = vi.spyOn(api.auth, "verifyEmail").mockResolvedValue();
    await open("/verify-email/confirm?token=abc");
    expect(await screen.findByText("Email verified")).toBeDefined();
    expect(verify).toHaveBeenCalledOnce();
    expect(verify).toHaveBeenCalledWith("abc");
    expect(location.search).toBe("");
    expect(
      screen.getByRole("link", { name: "Go to catalog" }).getAttribute("href"),
    ).toBe("/catalog");
  });

  it("without a token it asks nobody", async () => {
    const verify = vi.spyOn(api.auth, "verifyEmail");
    await open("/verify-email/confirm");
    expect(
      await screen.findByRole("heading", {
        name: "This link has expired or was already used. Request a new one.",
      }),
    ).toBeDefined();
    expect(verify).not.toHaveBeenCalled();
    expect(
      screen.getByRole("link", { name: "Sign in" }).getAttribute("href"),
    ).toBe("/sign-in?returnTo=%2Fverify-email");
  });
});

describe("text from before React ran (R10)", () => {
  it("counts for the checklist as well", async () => {
    history.replaceState(null, "", "/reset-password?token=x");
    // As in production: Strict Mode runs effects twice, which hides a missed update.
    const page = () => (
      <QueryProvider api={api}>
        <ResetPasswordForm />
      </QueryProvider>
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(page());
    const password =
      container.querySelector<HTMLInputElement>("[name=password]")!;
    password.value = SECRET;
    render(page(), { container, hydrate: true });
    await waitFor(() =>
      expect(container.querySelectorAll("[data-met=true]")).toHaveLength(4),
    );
    expect(password.value).toBe(SECRET);
    container.remove();
  });
});

describe("linking Google", () => {
  it("does not say that the link expired while it is being used", async () => {
    const question = Promise.withResolvers<never>();
    const linking = Promise.withResolvers<SessionResponse>();
    const session = await api.auth.login({
      email: "nour.adel@example.com",
      password: DEMO_PASSWORD,
    });
    vi.spyOn(api.auth, "pendingLink").mockReturnValue(question.promise);
    vi.spyOn(api.auth, "linkFederated").mockReturnValue(linking.promise);
    render(<LinkAccountForm />, { wrapper });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: DEMO_PASSWORD },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Link accounts/ }));
    await waitFor(() => expect(api.auth.linkFederated).toHaveBeenCalled());
    // The server has used the link up, and answers the older question first.
    await act(async () =>
      question.reject(new ApiError("FederatedFlowInvalid")),
    );
    await act(async () => linking.resolve(session));
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    expect(router.replace.mock.calls).toEqual([["/dashboard"]]);
  });
});

describe("the lockout notice (R2)", () => {
  it("has the focus, and a name that does not change every second", () => {
    vi.useFakeTimers();
    render(
      <LimitNotice
        limit={{ code: "AccountLocked", until: Date.now() + 600_000 }}
        onEnd={() => {}}
      />,
    );
    const name = "Too many failed attempts. Try again in 10:00.";
    const notice = screen.getByRole("group", { name });
    expect(document.activeElement).toBe(notice);
    act(() => void vi.advanceTimersByTime(5000));
    expect(notice.textContent).toContain("9:55");
    expect(screen.getByRole("group", { name })).toBe(notice);
    const spoken = notice.querySelector("[aria-live]")!;
    expect(spoken.textContent).toBe("");
    act(() => void vi.advanceTimersByTime(56_000));
    expect(spoken.textContent).toMatch(/: 9\.$/);
    vi.useRealTimers();
  });
});
