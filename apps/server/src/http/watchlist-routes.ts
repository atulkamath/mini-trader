import type { Watchlist } from '@mini-trader/shared';
import { Router, type Request, type Response } from 'express';
import type { MarketDataProvider } from '../market/market-provider';
import type { WatchlistRepo } from '../watchlist/watchlist-repo';
import { stockNotFound } from './stock-routes';
import { SymbolParamsSchema } from './validation';

// PUT and DELETE are idempotent and both return the whole watchlist,
// so the client can replace its cached copy with the response.
export function watchlistRoutes(provider: MarketDataProvider, watchlist: WatchlistRepo): Router {
  const router = Router();

  router.get('/', async (_req: Request, res: Response<Watchlist>) => {
    res.json({ symbols: await watchlist.list() });
  });

  router.put('/:symbol', async (req: Request, res: Response<Watchlist>) => {
    const { symbol } = SymbolParamsSchema.parse(req.params);
    if (!provider.getStock(symbol)) throw stockNotFound(symbol);
    await watchlist.add(symbol);
    res.json({ symbols: await watchlist.list() });
  });

  router.delete('/:symbol', async (req: Request, res: Response<Watchlist>) => {
    const { symbol } = SymbolParamsSchema.parse(req.params);
    await watchlist.remove(symbol);
    res.json({ symbols: await watchlist.list() });
  });

  return router;
}
