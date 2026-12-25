import { prefersReducedMotion } from "@/lib/theme/theme";

/** Plan §2.8.2 */
export const MAX_TILT = 8;

/** The turn around both axes, in degrees, for a pointer at `x` and `y` from 0 to 1. */
export function tiltAt(x: number, y: number): { x: number; y: number } {
  const turn = (at: number) =>
    (Math.min(1, Math.max(0, at)) - 0.5) * 2 * MAX_TILT;
  // Together at most 8° too, in a corner.
  const across = turn(x);
  const down = -turn(y) || 0;
  const total = Math.hypot(across, down);
  const scale = total > MAX_TILT ? MAX_TILT / total : 1;
  return { x: down * scale, y: across * scale };
}

export const canTilt = () =>
  !prefersReducedMotion() &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/** Lets the seal lean towards the pointer until the pointer leaves. */
export function startTilt(seal: HTMLElement): void {
  if (seal.dataset.tilting !== undefined || !canTilt()) return;
  seal.dataset.tilting = "";
  const follow = ({ clientX, clientY }: PointerEvent) => {
    const box = seal.parentElement!.getBoundingClientRect();
    const { x, y } = tiltAt(
      (clientX - box.left) / box.width,
      (clientY - box.top) / box.height,
    );
    seal.style.transform = `perspective(320px) rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
  };
  const stop = () => {
    seal.parentElement?.removeEventListener("pointermove", follow);
    seal.style.transform = "";
    delete seal.dataset.tilting;
  };
  seal.parentElement!.addEventListener("pointermove", follow);
  seal.parentElement!.addEventListener("pointerleave", stop, { once: true });
}
