import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSprintAdvances } from "@/features/dashboard/use-sprint-advance";
import {
  ApiError,
  type EnrollmentCard,
  type ShiftStatusView,
} from "@/lib/api/contracts";
import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { memoryPersistence } from "@/lib/api/adapters/mock/engine/persistence";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import { createState } from "@/lib/api/adapters/mock/fixtures/scenarios";
import { QueryProvider } from "@/lib/api/query/query-provider";
import {
  shiftHoldsFor,
  useEnrollments,
  useResumeEnrollment,
  useShift,
  useWithdrawEnrollment,
} from "@/lib/api/query/use-enrollments";

/** Monday 14 December 2026, 16:50 in Cairo. The shift ends at 17:00. */
const NOW = Date.parse("2026-12-14T14:50:00Z");
const MINUTE = 60_000;

let visibility: DocumentVisibilityState;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  localStorage.clear();
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(
    () => visibility,
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const turn = async (state: DocumentVisibilityState) => {
  visibility = state;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
  });
  await pass(50);
};

function open(seedId: string) {
  const api = createMockApi(
    new SimEngine({ persistence: memoryPersistence(createState(seedId)) }),
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryProvider api={api}>{children}</QueryProvider>
  );
  return { api, wrapper };
}

async function shiftOf(seedId = "default") {
  const { api, wrapper } = open(seedId);
  const [card] = await api.enrollment.myEnrollments();
  const shift = vi.spyOn(api.enrollment, "shift");
  const { result } = renderHook(() => useShift(card), { wrapper });
  await pass(50);
  expect(result.current.data).toBeDefined();
  expect(shift).toHaveBeenCalledOnce();
  return { api, shift, result };
}

describe("useShift (I-92)", () => {
  it("asks again at nextChangeAt, and not before", async () => {
    const { shift, result } = await shiftOf();
    expect(result.current.data).toMatchObject({
      onShift: true,
      nextChangeAt: "2026-12-14T15:00:00.000Z",
    });
    await pass(9 * MINUTE);
    await turn("hidden");
    await turn("visible");
    expect(shift).toHaveBeenCalledOnce();

    await pass(MINUTE + 1000);
    expect(shift).toHaveBeenCalledTimes(2);
    expect(result.current.data!.onShift).toBe(false);

    await pass(60 * MINUTE);
    expect(shift).toHaveBeenCalledTimes(2);
  });

  it("asks once when a tab that slept over the change becomes visible", async () => {
    const { shift, result } = await shiftOf();
    await turn("hidden");
    await pass(3 * 60 * MINUTE);
    expect(shift).toHaveBeenCalledOnce();
    await turn("visible");
    expect(shift).toHaveBeenCalledTimes(2);
    expect(result.current.data!.onShift).toBe(false);
    await pass(60 * MINUTE);
    expect(shift).toHaveBeenCalledTimes(2);
  });

  it("does not ask in a loop when the clock of the device is ahead", async () => {
    const { shift } = await shiftOf();
    const stuck = await shift.mock.results[0]!.value;
    shift.mockResolvedValue(stuck as ShiftStatusView);
    await pass(10 * MINUTE + 50);
    shift.mockClear();
    await pass(10 * MINUTE);
    expect(shift.mock.calls.length).toBeLessThanOrEqual(10);
  });

  it("stops after an error: the learner decides", async () => {
    const { shift } = await shiftOf();
    shift.mockRejectedValue(new ApiError("InternalError"));
    await pass(11 * MINUTE);
    expect(shift).toHaveBeenCalledTimes(2);
    await pass(60 * MINUTE);
    expect(shift).toHaveBeenCalledTimes(2);
  });

  it("holds for good without a next change", () => {
    expect(shiftHoldsFor({}, NOW)).toBe(Infinity);
  });
});

describe("resume and withdraw", () => {
  async function list(seedId: string) {
    const { api, wrapper } = open(seedId);
    const { result } = renderHook(
      () => ({
        list: useEnrollments(),
        resume: useResumeEnrollment(),
        withdraw: useWithdrawEnrollment(),
      }),
      { wrapper },
    );
    await pass(50);
    const id = result.current.list.data![0]!.id;
    const asked = vi.spyOn(api.enrollment, "myEnrollments");
    return { api, asked, id, result };
  }

  it("resume shows the new status only with the answer", async () => {
    const { id, result } = await list("dashboard.paused");
    act(() => result.current.resume.mutate(id));
    expect(result.current.list.data![0]!.status).toBe("paused");
    await pass(50);
    expect(result.current.list.data![0]!.status).toBe("active");
  });

  it("asks for the list again when another tab was faster", async () => {
    const { api, asked, id, result } = await list("dashboard.paused");
    await api.enrollment.withdraw(id);
    act(() => result.current.resume.mutate(id));
    await pass(50);
    expect(result.current.resume.error!.code).toBe(
      "IllegalEnrollmentTransition",
    );
    expect(asked).toHaveBeenCalledOnce();
    expect(result.current.list.data).toEqual([]);
  });

  it("leaves the list alone after a failure of the server", async () => {
    const { api, asked, id, result } = await list("dashboard.paused");
    vi.spyOn(api.enrollment, "resume").mockRejectedValue(
      new ApiError("InternalError"),
    );
    act(() => result.current.resume.mutate(id));
    await pass(50);
    expect(asked).not.toHaveBeenCalled();
    expect(result.current.list.data![0]!.status).toBe("paused");
  });

  it("withdraw takes the enrollment out of the list and asks again", async () => {
    const { asked, id, result } = await list("dashboard.two-active");
    act(() => result.current.withdraw.mutate(id));
    await pass(50);
    expect(result.current.list.data!.map(({ status }) => status)).toEqual([
      "onboarding",
    ]);
    expect(asked).toHaveBeenCalledOnce();
  });
});

describe("useSprintAdvances (R11)", () => {
  const card = (currentSprintNo?: number) =>
    [{ id: "enr", currentSprintNo }] as EnrollmentCard[];
  const visit = (sprintNo?: number) => {
    const cards = card(sprintNo);
    const { result, unmount } = renderHook(() =>
      useSprintAdvances("user", cards),
    );
    unmount();
    return result.current;
  };

  it("comes once, and not on the first visit", () => {
    expect(visit(1)).toEqual({});
    expect(visit(1)).toEqual({});
    expect(visit(2)).toEqual({ enr: 1 });
    expect(visit(2)).toEqual({});
  });

  it("knows each user apart, and waits for a sprint", () => {
    expect(visit(undefined)).toEqual({});
    visit(1);
    const cards = card(2);
    const other = renderHook(() => useSprintAdvances("other", cards));
    expect(other.result.current).toEqual({});
  });

  it("also sees an advance while the page is open", () => {
    const { result, rerender } = renderHook(
      ({ cards }) => useSprintAdvances("user", cards),
      { initialProps: { cards: card(1) } },
    );
    expect(result.current).toEqual({});
    rerender({ cards: card(2) });
    expect(result.current).toEqual({ enr: 1 });
  });

  it("does without the moment when storage is blocked", () => {
    const refuse = () => {
      throw new DOMException("denied", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
    expect(visit(1)).toEqual({});
    expect(visit(2)).toEqual({});
  });
});
