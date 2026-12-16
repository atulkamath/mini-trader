import { HistorySchema, RangeSchema, StockSchema, type PriceTick, type Range } from '@mini-trader/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MockMarketProvider } from './mock-market-provider';
import { mulberry32 } from './random-walk';
import { STOCK_CATALOG } from './stock-catalog';

const TICK_MS = 2000;

function createProvider(): MockMarketProvider {
  return new MockMarketProvider({ tickMs: TICK_MS, random: mulberry32(42) });
}

describe('MockMarketProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-05T15:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lists all 15 catalog stocks as valid Stock objects', () => {
    const stocks = createProvider().listStocks();
    expect(stocks).toHaveLength(15);
    for (const stock of stocks) expect(() => StockSchema.parse(stock)).not.toThrow();
    expect(stocks.map((s) => s.symbol)).toContain('AAPL');
  });

  it('after 3 ticks, listStocks shows the latest ticked prices and untouched stocks keep theirs', () => {
    const provider = createProvider();
    const opening = new Map(provider.listStocks().map((s) => [s.symbol, s.price]));
    const latestTick = new Map<string, PriceTick>();
    provider.onTick((tick) => latestTick.set(tick.symbol, tick));

    provider.start();
    vi.advanceTimersByTime(TICK_MS * 3);
    provider.stop();

    // About half the stocks move per tick, so after 3 ticks some moved and (very likely) some didn't.
    expect(latestTick.size).toBeGreaterThan(0);
    expect(latestTick.size).toBeLessThan(15);

    for (const stock of provider.listStocks()) {
      expect(stock.price).toBeGreaterThan(0);
      const tick = latestTick.get(stock.symbol);
      if (tick) {
        expect(stock.price).toBe(tick.price);
        expect(stock.change).toBe(tick.change);
        expect(stock.updatedAt).toBe(tick.ts);
      } else {
        expect(stock.price).toBe(opening.get(stock.symbol));
        expect(stock.change).toBe(0);
      }
    }
  });

  it('stops notifying after unsubscribe and after stop()', () => {
    const provider = createProvider();
    const received: PriceTick[] = [];
    const unsubscribe = provider.onTick((tick) => received.push(tick));
    provider.start();

    vi.advanceTimersByTime(TICK_MS);
    const countAfterOneTick = received.length;
    expect(countAfterOneTick).toBeGreaterThan(0);

    unsubscribe();
    vi.advanceTimersByTime(TICK_MS * 3);
    expect(received).toHaveLength(countAfterOneTick);

    provider.stop();
    const before = provider.listStocks();
    vi.advanceTimersByTime(TICK_MS * 3);
    expect(provider.listStocks()).toEqual(before);
  });

  it('getStock returns undefined for unknown symbols', () => {
    const provider = createProvider();
    expect(provider.getStock('AAPL')?.name).toBe('Apple Inc.');
    expect(provider.getStock('ZZZZ')).toBeUndefined();
  });

  describe('getHistory', () => {
    it('1D: 288 points, starting at the open and ending at the current price', () => {
      const provider = createProvider();
      const open = provider.getStock('AAPL')?.price;
      provider.start();
      vi.advanceTimersByTime(TICK_MS * 10);

      const history = provider.getHistory('AAPL', '1D');
      expect(history).toBeDefined();
      expect(() => HistorySchema.parse(history)).not.toThrow();
      const points = history?.points ?? [];
      expect(points).toHaveLength(288);
      expect(points[0]?.price).toBe(open);
      expect(points.at(-1)?.price).toBe(provider.getStock('AAPL')?.price);
      expect(points.at(-1)?.t).toBe(Date.now());
      expect((points[1]?.t ?? 0) - (points[0]?.t ?? 0)).toBe(5 * 60_000);
    });

    it('is identical across calls while the price has not changed', () => {
      const provider = createProvider();
      expect(provider.getHistory('AAPL', '1D')).toEqual(provider.getHistory('AAPL', '1D'));
      // A fresh provider (think: server restart) produces the same chart.
      expect(createProvider().getHistory('AAPL', '1Y')).toEqual(provider.getHistory('AAPL', '1Y'));
    });

    it('keeps the same start when the price moves, and re-anchors the last point', () => {
      const provider = createProvider();
      const before = provider.getHistory('TSLA', '1M')?.points ?? [];
      provider.start();
      vi.advanceTimersByTime(TICK_MS * 20);
      const after = provider.getHistory('TSLA', '1M')?.points ?? [];

      expect(after[0]?.price).toBe(before[0]?.price);
      expect(after.at(-1)?.price).toBe(provider.getStock('TSLA')?.price);
    });

    it('has the right number of points for every range', () => {
      const provider = createProvider();
      const counts: Record<Range, number> = { '1D': 288, '1W': 168, '1M': 180, '1Y': 365 };
      for (const { symbol } of STOCK_CATALOG) {
        for (const range of RangeSchema.options) {
          const points = provider.getHistory(symbol, range)?.points ?? [];
          expect(points).toHaveLength(counts[range]);
          for (const point of points) expect(point.price).toBeGreaterThan(0);
        }
      }
    });

    it('returns undefined for an unknown symbol', () => {
      expect(createProvider().getHistory('ZZZZ', '1D')).toBeUndefined();
    });
  });
});
