/** Mulberry32: small, fast, and the same numbers for the same seed in every browser. */
export function createRandom(seed: string): () => number {
  let state = 0;
  for (const char of seed) {
    state = Math.imul(state ^ char.codePointAt(0)!, 0x5bd1e995) >>> 0;
  }
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Ids in the shape of a version 4 UUID, but the same for the same seed. */
export const createIds = (random: () => number) => (): string =>
  "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () =>
    Math.floor(random() * 16).toString(16),
  );
