// Shared contract between the server and the web app.
// Schemas validate data at the edges (HTTP, sockets); the inferred types are used everywhere else.
// All timestamps are epoch milliseconds.
import { z } from 'zod';

export const SymbolSchema = z.string().regex(/^[A-Z]{1,5}$/, 'Symbol must be 1-5 uppercase letters');
export type StockSymbol = z.infer<typeof SymbolSchema>;

export const StockSchema = z.object({
  symbol: SymbolSchema,
  name: z.string(),
  price: z.number(),
  /** Absolute change since the day's open. */
  change: z.number(),
  /** Change since the day's open, in percent (1.5 means +1.5%). */
  changePercent: z.number(),
  updatedAt: z.number(),
});
export type Stock = z.infer<typeof StockSchema>;

export const PriceTickSchema = z.object({
  symbol: SymbolSchema,
  price: z.number(),
  change: z.number(),
  changePercent: z.number(),
  ts: z.number(),
});
export type PriceTick = z.infer<typeof PriceTickSchema>;

export const RangeSchema = z.enum(['1D', '1W', '1M', '1Y']);
export type Range = z.infer<typeof RangeSchema>;

export const HistoryPointSchema = z.object({
  t: z.number(),
  price: z.number(),
});
export type HistoryPoint = z.infer<typeof HistoryPointSchema>;

export const HistorySchema = z.object({
  symbol: SymbolSchema,
  range: RangeSchema,
  points: z.array(HistoryPointSchema),
});
export type History = z.infer<typeof HistorySchema>;

export const WatchlistSchema = z.object({
  symbols: z.array(SymbolSchema),
});
export type Watchlist = z.infer<typeof WatchlistSchema>;

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

// socket.io event maps: plugging these into Server/Socket generics types both ends of the socket.
export interface ServerToClientEvents {
  'price:update': (tick: PriceTick) => void;
}

export interface ClientToServerEvents {
  subscribe: (symbols: string[]) => void;
  unsubscribe: (symbols: string[]) => void;
}
