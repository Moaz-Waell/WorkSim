import { useQueryClient } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import { DEMO_PASSWORD } from "@/lib/api/adapters/mock/fixtures/seed";
import { withSilentRefresh } from "@/lib/api/adapters/silent-refresh";
import { ApiError, type ApiErrorCode } from "@/lib/api/contracts";
import type { Api } from "@/lib/api/ports";
import { QueryProvider } from "@/lib/api/query/query-provider";
import { useCatalog } from "@/lib/api/query/use-catalog";
import { useLogin, useResendVerification } from "@/lib/api/query/use-auth";
import { useLogout, useMe, useUpdateProfile } from "@/lib/api/query/use-me";
import { signInPath } from "@/lib/session/roles";
import { useSessionEnded } from "@/lib/session/session-ended";

let engine: SimEngine;
let api: Api;

beforeEach(() => {
  engine = new SimEngine();
  api = createMockApi(engine);
  useSessionEnded.getState().set(false);
});
afterEach(cleanup);

const expired = () => new ApiError("TokenExpired");
const codeOf = (call: Promise<unknown>) =>
  call.then(
    () => "ok",
    (error: ApiError) => error.code,
  );

describe("silent refresh (plan §4.5)", () => {
  it("refreshes once, sends the call once more, and nobody notices", async () => {
    const me = vi.spyOn(api.auth, "me").mockRejectedValueOnce(expired());
    const refresh = vi.spyOn(api.auth, "refresh");
    const profile = await withSilentRefresh(api).auth.me();
    expect(profile.fullName).toBe("Nour Adel");
    expect(me).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("gives up after one retry", async () => {
    const me = vi.spyOn(api.auth, "me").mockRejectedValue(expired());
    const refresh = vi.spyOn(api.auth, "refresh");
    expect(await codeOf(withSilentRefresh(api).auth.me())).toBe("TokenExpired");
    expect(me).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("does not send the call again when the refresh fails", async () => {
    const me = vi.spyOn(api.auth, "me").mockRejectedValue(expired());
    vi.spyOn(api.auth, "refresh").mockRejectedValue(
      new ApiError("SessionExpired"),
    );
    expect(await codeOf(withSilentRefresh(api).auth.me())).toBe("TokenExpired");
    expect(me).toHaveBeenCalledOnce();
  });

  it("calls that fail together share one refresh", async () => {
    vi.spyOn(api.auth, "me").mockRejectedValueOnce(expired());
    vi.spyOn(api.enrollment, "catalog").mockRejectedValueOnce(expired());
    const refresh = vi.spyOn(api.auth, "refresh");
    const wrapped = withSilentRefresh(api);
    await Promise.all([wrapped.auth.me(), wrapped.enrollment.catalog({})]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each<ApiErrorCode>(["SessionExpired", "InternalError", "RuleViolation"])(
    "leaves %s alone",
    async (code) => {
      const me = vi.spyOn(api.auth, "me").mockRejectedValue(new ApiError(code));
      const refresh = vi.spyOn(api.auth, "refresh");
      expect(await codeOf(withSilentRefresh(api).auth.me())).toBe(code);
      expect(me).toHaveBeenCalledOnce();
      expect(refresh).not.toHaveBeenCalled();
    },
  );
});

describe("a write that fails", () => {
  const run = async (code: ApiErrorCode, times: number) => {
    const update = vi.spyOn(api.auth, "updateProfile");
    for (let i = 0; i < times; i += 1) {
      update.mockRejectedValueOnce(new ApiError(code));
    }
    const wrapped = withSilentRefresh(api);
    const { result } = renderHook(useUpdateProfile, {
      wrapper: ({ children }) => (
        <QueryProvider api={wrapped}>{children}</QueryProvider>
      ),
    });
    act(() => result.current.mutate({ bio: "New" }));
    await waitFor(() => expect(result.current.isIdle).toBe(false));
    await waitFor(() => expect(result.current.isPending).toBe(false));
    return { update, result };
  };

  it("runs exactly twice after TokenExpired and a refresh", async () => {
    const { update, result } = await run("TokenExpired", 1);
    expect(update).toHaveBeenCalledTimes(2);
    expect(result.current.isSuccess).toBe(true);
    expect((await api.auth.me()).bio).toBe("New");
    expect(useSessionEnded.getState().ended).toBe(false);
  });

  it.each<ApiErrorCode>(["InternalError", "NetworkError", "RateLimited"])(
    "runs exactly once after %s",
    async (code) => {
      const refresh = vi.spyOn(api.auth, "refresh");
      const { update, result } = await run(code, 1);
      expect(update).toHaveBeenCalledOnce();
      expect(refresh).not.toHaveBeenCalled();
      expect(result.current.error?.code).toBe(code);
    },
  );
});

describe("the mock session", () => {
  it.each([
    ["learner", "Nour Adel"],
    ["administrator", "Mariam Hassan"],
    ["proctor", "Karim Samir"],
  ] as const)("signs in as the seeded %s", async (role, fullName) => {
    await engine.signInAs(role);
    expect(await api.auth.me()).toMatchObject({ role, fullName });
  });

  it("has no profile after signing out", async () => {
    await api.auth.logout();
    expect(await codeOf(api.auth.me())).toBe("SessionExpired");
    expect(await codeOf(api.auth.refresh())).toBe("SessionExpired");
  });
});

describe("the end of a session", () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryProvider api={api}>{children}</QueryProvider>
  );
  const ended = () => useSessionEnded.getState().ended;

  it("a first visit without a session is not an end", async () => {
    await engine.signInAs(null);
    const { result } = renderHook(useMe, { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(ended()).toBe(false);
  });

  it("a profile that stops loading is one", async () => {
    const { result } = renderHook(useMe, { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());
    await engine.signInAs(null);
    await act(() => result.current.refetch());
    expect(ended()).toBe(true);
    // What was on the page stays there, behind the dialog.
    expect(result.current.data?.fullName).toBe("Nour Adel");
  });

  it.each<[ApiErrorCode, boolean]>([
    ["SessionExpired", true],
    ["SessionRevoked", true],
    ["TokenExpired", true],
    ["Forbidden", false],
    ["InternalError", false],
  ])("%s on another query: %s", async (code, expected) => {
    vi.spyOn(api.enrollment, "catalog").mockRejectedValue(new ApiError(code));
    const { result } = renderHook(() => useCatalog(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(ended()).toBe(expected);
  });

  it("a write that fails is one too, and is not sent again", async () => {
    const update = vi
      .spyOn(api.auth, "updateProfile")
      .mockRejectedValue(new ApiError("SessionRevoked"));
    const { result } = renderHook(useUpdateProfile, { wrapper });
    act(() => result.current.mutate({ bio: "New" }));
    await waitFor(() => expect(ended()).toBe(true));
    expect(update).toHaveBeenCalledOnce();
  });

  it("a new sign-in closes M-14 and leaves nothing of the last user", async () => {
    const { result } = renderHook(
      () => ({ me: useMe(), login: useLogin(), client: useQueryClient() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.me.data).toBeDefined());
    const { client } = result.current;
    client.setQueryData(["kanban", "board", "x"], "of Nour");
    useSessionEnded.getState().set(true);
    act(() =>
      result.current.login.mutate(() => ({
        email: "admin@example.com",
        password: DEMO_PASSWORD,
      })),
    );
    await waitFor(() => expect(result.current.login.isSuccess).toBe(true));
    expect(ended()).toBe(false);
    expect(client.getQueryData(["kanban", "board", "x"])).toBeUndefined();
    expect(JSON.stringify(client.getQueryCache().getAll())).not.toContain(
      "Nour",
    );
  });

  it.each<[ApiErrorCode, boolean]>([
    ["InvalidCredentials", false],
    ["AccountLocked", false],
    ["AccountSuspended", false],
  ])("%s at sign-in: %s", async (code, expected) => {
    vi.spyOn(api.auth, "login").mockRejectedValue(new ApiError(code));
    const { result } = renderHook(useLogin, { wrapper });
    act(() => result.current.mutate(() => ({ email: "", password: "" })));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(ended()).toBe(expected);
  });

  it("asking for a new link without a session is an end", async () => {
    await engine.signInAs(null);
    const { result } = renderHook(() => useResendVerification("user-1"), {
      wrapper,
    });
    act(() => result.current.mutate());
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(ended()).toBe(true);
  });

  it("signing out twice is not an error", async () => {
    await engine.signInAs(null);
    const { result } = renderHook(useLogout, { wrapper });
    act(() => result.current.mutate());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(ended()).toBe(false);
  });
});

it("keeps the whole address for the way back", () => {
  expect(signInPath("/w/1?panel=chat&channel=qa")).toBe(
    "/sign-in?returnTo=%2Fw%2F1%3Fpanel%3Dchat%26channel%3Dqa",
  );
});
