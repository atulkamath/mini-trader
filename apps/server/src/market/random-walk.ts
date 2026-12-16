// Small math helpers for the mock market: a seeded random generator and price steps.
// Seeded randomness means the same seed always gives the same numbers,
// which is what makes history charts stable across requests and server restarts.

export type RandomFn = () => number;

/** Turns a string (e.g. "AAPL:1D") into a 32-bit seed. FNV-1a hash. */
export function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** mulberry32: a tiny, well-known seeded PRNG. Returns numbers in [0, 1). */
export function mulberry32(seed: number): RandomFn {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal sample (mean 0, std 1) via Box-Muller. Real price moves are roughly bell-shaped. */
export function gaussian(random: RandomFn): number {
  // 1 - random() keeps u away from 0, because log(0) is -Infinity.
  const u = 1 - random();
  const v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function roundPrice(price: number): number {
  return Math.round(price * 100) / 100;
}

/** Typical size of one live tick, as a fraction of the price, for a volatility-1 stock (0.04%). */
export const TICK_STEP = 0.0004;

export const MIN_PRICE = 0.01;

/** One live tick: a small percentage move, scaled by the stock's volatility. */
export function nextPrice(price: number, volatility: number, random: RandomFn): number {
  const moved = price * (1 + gaussian(random) * TICK_STEP * volatility);
  return Math.max(MIN_PRICE, roundPrice(moved));
}

/**
 * Random wiggles for a chart that must start AND end at known prices (a "Brownian bridge").
 * Returns `count` offsets in log-price space; the first and last are exactly 0,
 * so adding them to a straight line between two prices keeps both ends pinned.
 */
export function bridgeOffsets(count: number, stepSize: number, random: RandomFn): number[] {
  const walk = [0];
  for (let i = 1; i < count; i++) {
    walk.push((walk[i - 1] ?? 0) + gaussian(random) * stepSize);
  }
  const end = walk[count - 1] ?? 0;
  const lastIndex = Math.max(count - 1, 1);
  // Subtract a straight line from 0 to `end` so the walk returns to 0 at the last point.
  return walk.map((value, i) => value - (i / lastIndex) * end);
}
