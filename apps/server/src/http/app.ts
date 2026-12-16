import cors from 'cors';
import express, { type Express } from 'express';
import type { MarketDataProvider } from '../market/market-provider';
import type { WatchlistRepo } from '../watchlist/watchlist-repo';
import { errorHandler, notFoundHandler } from './errors';
import { stockRoutes } from './stock-routes';
import { watchlistRoutes } from './watchlist-routes';

export interface AppDeps {
  provider: MarketDataProvider;
  watchlist: WatchlistRepo;
  /** Browser origin allowed to call the API directly (in dev, Vite proxies so this rarely matters). */
  webOrigin?: string;
}

/** Builds the Express app without starting it, so tests can call it with supertest. */
export function createApp({ provider, watchlist, webOrigin = 'http://localhost:5173' }: AppDeps): Express {
  const app = express();

  app.use(cors({ origin: webOrigin }));
  app.use(express.json());

  app.use('/api/stocks', stockRoutes(provider));
  app.use('/api/watchlist', watchlistRoutes(provider, watchlist));

  // Order matters: the 404 handler catches anything no route matched, and the error handler goes last.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
