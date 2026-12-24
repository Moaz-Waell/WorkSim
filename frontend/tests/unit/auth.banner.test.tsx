import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountBanners } from "@/features/shell/account-banners";
import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import type { Api } from "@/lib/api/ports";
import { QueryProvider } from "@/lib/api/query/query-provider";

const MESSAGE = "Verify your email to enroll in simulations.";

let api: Api;
let engine: SimEngine;

const open = async (seedId: string) => {
  engine = new SimEngine({ seedId });
  api = createMockApi(engine);
  const view = render(
    <QueryProvider api={api}>
      <AccountBanners />
    </QueryProvider>,
  );
  await settle();
  return view;
};
/** The engine answers in promises, and hashing takes real time. */
const settle = () =>
  act(async () => {
    for (let i = 0; i < 20; i += 1) await vi.advanceTimersByTimeAsync(0);
  });

beforeEach(() => {
  sessionStorage.clear();
  vi.useFakeTimers({
    toFake: [
      "Date",
      "setInterval",
      "clearInterval",
      "setTimeout",
      "clearTimeout",
    ],
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const resend = () => screen.getByRole("button", { name: /^Resend link/ });

describe("the unverified banner (UI-13, R9)", () => {
  it("shows the message to an unverified learner", async () => {
    await open("auth.unverified");
    expect(screen.getByText(MESSAGE)).toBeDefined();
    expect(resend().textContent).toBe("Resend link");
  });

  it("stays away for a verified learner, with its live region in place", async () => {
    const { container } = await open("default");
    expect(screen.queryByText(MESSAGE)).toBeNull();
    expect(container.querySelector("[aria-live='polite']")).not.toBeNull();
  });

  it("is for learners only", async () => {
    engine = new SimEngine();
    api = createMockApi(engine);
    const me = await api.auth.me();
    vi.spyOn(api.auth, "me").mockResolvedValue({
      ...me,
      role: "administrator",
      emailVerified: false,
    });
    render(
      <QueryProvider api={api}>
        <AccountBanners />
      </QueryProvider>,
    );
    await settle();
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it("counts down after a resend, keeps the focus, and does not read every second out", async () => {
    await open("auth.unverified");
    const send = vi.spyOn(api.auth, "resendVerification").mockResolvedValue();
    const button = resend();
    button.focus();
    fireEvent.click(button);
    await settle();
    expect(resend().textContent).toBe("Resend link in 1:00");
    expect(resend()).toBe(button);
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.closest("[aria-live]")!.getAttribute("aria-live")).toBe(
      "off",
    );

    fireEvent.click(button);
    expect(send).toHaveBeenCalledOnce();
    await act(() => vi.advanceTimersByTimeAsync(18_000));
    expect(resend().textContent).toBe("Resend link in 0:42");
    await act(() => vi.advanceTimersByTimeAsync(42_000));
    expect(resend().textContent).toBe("Resend link");
    expect(button.getAttribute("aria-disabled")).toBeNull();
  });

  it("goes on counting after a reload of the tab", async () => {
    await open("auth.unverified");
    vi.spyOn(api.auth, "resendVerification").mockResolvedValue();
    fireEvent.click(resend());
    await settle();
    cleanup();
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    await open("auth.unverified");
    expect(resend().textContent).toBe("Resend link in 0:40");
  });

  it("follows the server when it says how long to wait", async () => {
    await open("auth.unverified");
    const { ApiError } = await import("@/lib/api/contracts");
    vi.spyOn(api.auth, "resendVerification").mockRejectedValue(
      new ApiError("RateLimited", { retryAfter: 25 }),
    );
    fireEvent.click(resend());
    await settle();
    expect(resend().textContent).toBe("Resend link in 0:25");
  });
});
