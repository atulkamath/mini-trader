import type { History, HistoryPoint, Range, Stock } from '@mini-trader/shared';
import { logger } from '../logger';
import { toTick, type MarketDataProvider, type TickListener } from './market-provider';
import { STOCK_CATALOG, type CatalogEntry } from './stock-catalog';
import {
  bridgeOffsets,
  hashString,
  MIN_PRICE,
  mulberry32,
  nextPrice,
  roundPrice,
  type RandomFn,
} from './random-walk';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

interface RangeConfig {
  points: number;
  stepMs: number;
  /** How far (±) from the open price the chart may start. 1D always starts exactly at the open. */
  startSpread: number;
  /** Rough size of the chart's wiggles over the whole range, for a volatility-1 stock. */
  wiggle: number;
}

const RANGE_CONFIG: Record<Range, RangeConfig> = {
  '1D': { points: 288, stepMs: 5 * MINUTE, startSpread: 0, wiggle: 0.012 },
  '1W': { points: 168, stepMs: HOUR, startSpread: 0.08, wiggle: 0.03 },
  '1M': { points: 180, stepMs: 4 * HOUR, startSpread: 0.15, wiggle: 0.06 },
  '1Y': { points: 365, stepMs: DAY, startSpread: 0.45, wiggle: 0.12 },
};

/** Chance that a given stock moves on a tick, so the list feels calm rather than jittery. */
const MOVE_CHANCE = 0.5;

interface LiveStock {
  entry: CatalogEntry;
  open: number;
  price: number;
  updatedAt: number;
}

/** The random part of a chart, generated once per (symbol, range) and reused. */
interface HistoryShape {
  startPrice: number;
  offsets: number[];
}

export interface MockMarketOptions {
  /** Milliseconds between ticks. Default 2000. */
  tickMs?: number;
  /** Randomness for live ticks. Tests pass a seeded one for repeatable results. */
  random?: RandomFn;
  /** Clock for timestamps. Defaults to Date.now (which vitest fake timers also control). */
  now?: () => number;
}

export class MockMarketProvider implements MarketDataProvider {
  private readonly stocks = new Map<string, LiveStock>();
  private readonly listeners = new Set<TickListener>();
  private readonly shapes = new Map<string, HistoryShape>();
  private readonly tickMs: number;
  private readonly random: RandomFn;
  private readonly now: () => number;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(options: MockMarketOptions = {}) {
    this.tickMs = options.tickMs ?? 2000;
    this.random = options.random ?? Math.random;
    this.now = options.now ?? Date.now;

    // The "day's open" is simply the price when the server starts.
    const startedAt = this.now();
    for (const entry of STOCK_CATALOG) {
      this.stocks.set(entry.symbol, {
        entry,
        open: entry.basePrice,
        price: entry.basePrice,
        updatedAt: startedAt,
      });
    }
  }

  listStocks(): Stock[] {
    return [...this.stocks.values()].map(toStock);
  }

  getStock(symbol: string): Stock | undefined {
    const live = this.stocks.get(symbol);
    return live ? toStock(live) : undefined;
  }

  getHistory(symbol: string, range: Range): History | undefined {
    const live = this.stocks.get(symbol);
    if (!live) return undefined;

    const config = RANGE_CONFIG[range];
    const shape = this.getShape(live, range);
    const now = this.now();
    const lastIndex = config.points - 1;
    const logStart = Math.log(shape.startPrice);
    const logEnd = Math.log(live.price);

    // Straight line (in log space) from the start price to the live price, plus the stored wiggles.
    // Only the end moves with the live price, so the chart keeps its shape between requests.
    const points: HistoryPoint[] = shape.offsets.map((offset, i) => {
      const t = now - (lastIndex - i) * config.stepMs;
      if (i === 0) return { t, price: shape.startPrice };
      if (i === lastIndex) return { t, price: live.price };
      const progress = i / lastIndex;
      const price = Math.exp(logStart + progress * (logEnd - logStart) + offset);
      return { t, price: Math.max(MIN_PRICE, roundPrice(price)) };
    });

    return { symbol, range, points };
  }

  onTick(listener: TickListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  start(): void {
    if (this.timer) return; // already running
    this.timer = setInterval(() => this.tick(), this.tickMs);
  }

  stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  private tick(): void {
    const now = this.now();
    for (const live of this.stocks.values()) {
      if (this.random() >= MOVE_CHANCE) continue;

      live.price = nextPrice(live.price, live.entry.volatility, this.random);
      live.updatedAt = now;

      const tick = toTick(toStock(live));
      for (const listener of this.listeners) {
        // One broken listener must not stop the ticker or crash the server.
        try {
          listener(tick);
        } catch (err) {
          logger.error('Tick listener failed', err);
        }
      }
    }
  }

  private getShape(live: LiveStock, range: Range): HistoryShape {
    const key = `${live.entry.symbol}:${range}`;
    const cached = this.shapes.get(key);
    if (cached) return cached;

    // Seeded by symbol + range, so the same chart comes back even after a restart.
    const random = mulberry32(hashString(key));
    const config = RANGE_CONFIG[range];
    const startPrice =
      range === '1D'
        ? live.open // so the 1D chart colour matches the header's change vs open
        : roundPrice(live.open * (1 + (random() * 2 - 1) * config.startSpread));
    // Divide by sqrt(points) so the total wiggle is about `wiggle`, whatever the point count.
    const stepSize = (config.wiggle * live.entry.volatility) / Math.sqrt(config.points);
    const shape = { startPrice, offsets: bridgeOffsets(config.points, stepSize, random) };

    this.shapes.set(key, shape);
    return shape;
  }
}

function toStock(live: LiveStock): Stock {
  const change = live.price - live.open;
  return {
    symbol: live.entry.symbol,
    name: live.entry.name,
    price: live.price,
    change: roundPrice(change),
    changePercent: roundPrice((change / live.open) * 100),
    updatedAt: live.updatedAt,
  };
}
