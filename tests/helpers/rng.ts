// Random numbers for tests. The game passes `rand` into its pure functions,
// so tests can make every roll repeatable.

/** A seeded random in 0..1 (mulberry32): the same seed gives the same rolls. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random that returns the given values in order, then starts over. */
export function sequence(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

/** The largest number below 1 that Math.random() can return. */
export const ALMOST_ONE = 1 - Number.EPSILON / 2;
