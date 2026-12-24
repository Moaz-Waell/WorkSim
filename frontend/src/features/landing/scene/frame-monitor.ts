/** Between these the scene chooses its pixel ratio (§2.8.3). */
export const DPR = [1, 1.75] as const;
const STEP = 0.25;
/** One decision takes this many frames, about half a second. */
const SAMPLE = 30;
/** Slower than about 50 frames a second. */
const SLOW = 1000 / 48;

export const startDpr = (devicePixelRatio: number) =>
  Math.min(Math.max(devicePixelRatio, DPR[0]), DPR[1]);

/**
 * Lowers the pixel ratio when the frames of a scroll take too long. It measures only while
 * the scene moves: with `frameloop="demand"` the time between two frames is mostly a pause.
 */
export function createFrameMonitor(
  start: number,
  onChange: (dpr: number) => void,
) {
  let dpr = start;
  let last: number | undefined;
  let times: number[] = [];

  return {
    frame(now: number) {
      if (last !== undefined) times.push(now - last);
      last = now;
      if (times.length < SAMPLE) return;
      const median = times.toSorted((a, b) => a - b)[SAMPLE / 2]!;
      times = [];
      if (median > SLOW && dpr > DPR[0]) {
        dpr = Math.max(dpr - STEP, DPR[0]);
        onChange(dpr);
      }
    },
    /** The scene has come to rest. The pause that follows is not a slow frame. */
    rest() {
      last = undefined;
    },
  };
}
