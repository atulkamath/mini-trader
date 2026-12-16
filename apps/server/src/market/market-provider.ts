import type { History, PriceTick, Range, Stock } from '@mini-trader/shared';

/**
 * Where prices come from. Routes and sockets only talk to this interface,
 * so the mock can be swapped for a real market feed without touching them.
 */
export interface MarketDataProvider {
  listStocks(): Stock[];
  /** undefined when the symbol is not traded. */
  getStock(symbol: string): Stock | undefined;
  /** undefined when the symbol is not traded. The last point always equals the live price. */
  getHistory(symbol: string, range: Range): History | undefined;
  /** Called once per stock that moved. Returns a function that removes the listener. */
  onTick(listener: TickListener): () => void;
  start(): void;
  stop(): void;
}

export type TickListener = (tick: PriceTick) => void;

/** The socket payload for a stock's current price. */
export function toTick(stock: Stock): PriceTick {
  return {
    symbol: stock.symbol,
    price: stock.price,
    change: stock.change,
    changePercent: stock.changePercent,
    ts: stock.updatedAt,
  };
}
