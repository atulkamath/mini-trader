import { describe, expect, it } from 'vitest';
import { bridgeOffsets, hashString, mulberry32, nextPrice } from './random-walk';

describe('mulberry32', () => {
  it('gives the same sequence for the same seed', () => {
    const a = mulberry32(hashString('AAPL:1D'));
    const b = mulberry32(hashString('AAPL:1D'));
    const c = mulberry32(hashString('AAPL:1W'));
    const seqA = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(seqA);
    expect([c(), c(), c()]).not.toEqual(seqA);
    for (const n of seqA) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });
});

describe('nextPrice', () => {
  it('moves by small steps and never drops to zero', () => {
    const random = mulberry32(1);
    let price = 100;
    for (let i = 0; i < 1000; i++) {
      const next = nextPrice(price, 1, random);
      // 0.04% typical step: even a rare big move stays well under 1%.
      expect(Math.abs(next - price) / price).toBeLessThan(0.01);
      price = next;
    }

    let penny = 0.01;
    for (let i = 0; i < 100; i++) penny = nextPrice(penny, 50, random);
    expect(penny).toBeGreaterThanOrEqual(0.01);
  });
});

describe('bridgeOffsets', () => {
  it('returns the requested count with both ends pinned at zero', () => {
    const offsets = bridgeOffsets(288, 0.01, mulberry32(7));
    expect(offsets).toHaveLength(288);
    expect(offsets[0]).toBe(0);
    expect(offsets[287]).toBeCloseTo(0, 12);
    expect(offsets.some((o) => o !== 0)).toBe(true);
  });
});
