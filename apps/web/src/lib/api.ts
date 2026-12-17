import {
  ApiErrorSchema,
  HistorySchema,
  StockSchema,
  WatchlistSchema,
  type History,
  type Range,
  type Stock,
  type Watchlist,
} from '@mini-trader/shared';
import { z } from 'zod';

/** Thrown when the server answers with an error status. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

// The GET helpers take an AbortSignal so TanStack Query can cancel requests nobody needs any more.

export function getStocks(signal?: AbortSignal): Promise<Stock[]> {
  return request('/stocks', z.array(StockSchema), { signal });
}

export function getStock(symbol: string, signal?: AbortSignal): Promise<Stock> {
  return request(`/stocks/${encodeURIComponent(symbol)}`, StockSchema, { signal });
}

export function getHistory(symbol: string, range: Range, signal?: AbortSignal): Promise<History> {
  return request(`/stocks/${encodeURIComponent(symbol)}/history?range=${range}`, HistorySchema, { signal });
}

export function getWatchlist(signal?: AbortSignal): Promise<Watchlist> {
  return request('/watchlist', WatchlistSchema, { signal });
}

export function addToWatchlist(symbol: string): Promise<Watchlist> {
  return request(`/watchlist/${encodeURIComponent(symbol)}`, WatchlistSchema, { method: 'PUT' });
}

export function removeFromWatchlist(symbol: string): Promise<Watchlist> {
  return request(`/watchlist/${encodeURIComponent(symbol)}`, WatchlistSchema, { method: 'DELETE' });
}

/** Calls the API and checks the response against the schema, so the rest of the app can trust the types. */
async function request<T>(path: string, schema: z.ZodType<T>, init: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) throw await toRequestError(response);
  return schema.parse(await response.json());
}

async function toRequestError(response: Response): Promise<ApiRequestError> {
  // The body may not be JSON, e.g. when the server is down and the Vite proxy answers instead.
  const body: unknown = await response.json().catch(() => null);
  const parsed = ApiErrorSchema.safeParse(body);
  if (parsed.success) {
    const { code, message } = parsed.data.error;
    return new ApiRequestError(response.status, code, message);
  }
  return new ApiRequestError(response.status, 'UNKNOWN', `Request failed (${response.status})`);
}
