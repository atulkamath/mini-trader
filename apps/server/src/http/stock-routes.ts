import type { History, Stock } from '@mini-trader/shared';
import { Router, type Request, type Response } from 'express';
import type { MarketDataProvider } from '../market/market-provider';
import { HttpError } from './errors';
import { HistoryQuerySchema, SymbolParamsSchema } from './validation';

export function stockRoutes(provider: MarketDataProvider): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response<Stock[]>) => {
    res.json(provider.listStocks());
  });

  router.get('/:symbol', (req: Request, res: Response<Stock>) => {
    const { symbol } = SymbolParamsSchema.parse(req.params);
    const stock = provider.getStock(symbol);
    if (!stock) throw stockNotFound(symbol);
    res.json(stock);
  });

  router.get('/:symbol/history', (req: Request, res: Response<History>) => {
    const { symbol } = SymbolParamsSchema.parse(req.params);
    const { range } = HistoryQuerySchema.parse(req.query);
    const history = provider.getHistory(symbol, range);
    if (!history) throw stockNotFound(symbol);
    res.json(history);
  });

  return router;
}

export function stockNotFound(symbol: string): HttpError {
  return new HttpError(404, 'NOT_FOUND', `Unknown stock: ${symbol}`);
}
