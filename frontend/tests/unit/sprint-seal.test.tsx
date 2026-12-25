import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MAX_TILT, tiltAt } from "@/components/patterns/sprint-seal/seal-tilt";
import { SprintSeal } from "@/components/patterns/sprint-seal/sprint-seal";

const media = { reduced: false, fine: true };

beforeEach(() => {
  media.reduced = false;
  media.fine = true;
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduced-motion")
      ? media.reduced
      : query.includes("pointer")
        ? media.fine
        : false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the tilt of a seal (R10)", () => {
  it("is flat in the middle and never more than 8°", () => {
    expect(tiltAt(0.5, 0.5)).toEqual({ x: 0, y: 0 });
    for (const x of [-1, 0, 0.3, 1, 2]) {
      for (const y of [-1, 0, 0.7, 1, 2]) {
        const tilt = tiltAt(x, y);
        expect(Math.hypot(tilt.x, tilt.y)).toBeLessThanOrEqual(MAX_TILT + 1e-9);
      }
    }
    expect(MAX_TILT).toBe(8);
  });

  async function point() {
    const { container } = render(<SprintSeal sprintNo={3} />);
    const seal = container.querySelector<HTMLElement>("[data-seal]")!;
    const medal = seal.firstElementChild as HTMLElement;
    vi.spyOn(seal, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 80, 80),
    );
    fireEvent.pointerEnter(seal);
    // The code of the tilt arrives.
    await new Promise((resolve) => setTimeout(resolve, 30));
    fireEvent(
      seal,
      new MouseEvent("pointermove", { clientX: 80, clientY: 40 }),
    );
    return { seal, medal };
  }

  it("follows the pointer, and is flat again when it leaves", async () => {
    const { seal, medal } = await point();
    await waitFor(() =>
      expect(medal.style.transform).toContain("rotateY(8deg)"),
    );
    fireEvent(seal, new MouseEvent("pointerleave"));
    expect(medal.style.transform).toBe("");
  });

  it.each([
    ["reduced motion", { reduced: true }],
    ["no fine pointer", { fine: false }],
  ])("stays flat with %s", async (_, change) => {
    Object.assign(media, change);
    const { medal } = await point();
    expect(medal.style.transform).toBe("");
  });
});

it("is a drawing, not a control, and is stamped only when it arrives", () => {
  const { container, rerender } = render(<SprintSeal sprintNo={3} />);
  expect(container.querySelector("button, a, [tabindex]")).toBeNull();
  expect(container.querySelector("svg")!.getAttribute("aria-hidden")).toBe(
    "true",
  );
  expect(container.innerHTML).not.toContain("animate-stamp");
  rerender(<SprintSeal sprintNo={3} arriving />);
  expect(container.innerHTML).toContain("motion-safe:animate-stamp");
});
