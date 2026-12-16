import { ApiErrorSchema, HistorySchema, StockSchema, WatchlistSchema } from '@mini-trader/shared';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { logger } from '../logger';
import { MockMarketProvider } from '../market/mock-market-provider';
import { InMemoryWatchlistRepo } from '../watchlist/watchlist-repo';
import { createApp } from './app';

function setup() {
  const provider = new MockMarketProvider();
  const app = createApp({ provider, watchlist: new InMemoryWatchlistRepo() });
  return { app, provider };
}

/** Every error response must be exactly { error: { code, message } } with nothing leaked. */
function expectApiError(body: unknown, code: string): void {
  expect(ApiErrorSchema.strict().parse(body).error.code).toBe(code);
  expect(JSON.stringify(body)).not.toMatch(/stack|\.ts:\d+|at [A-Za-z.]+ \(/);
}

describe('GET /api/stocks', () => {
  it('returns 15 valid stocks', async () => {
    const res = await request(setup().app).get('/api/stocks').expect(200);
    expect(res.body).toHaveLength(15);
    expect(() => StockSchema.array().parse(res.body)).not.toThrow();
  });
});

describe('GET /api/stocks/:symbol', () => {
  it('returns one stock, accepting a lowercase symbol', async () => {
    const res = await request(setup().app).get('/api/stocks/aapl').expect(200);
    expect(StockSchema.parse(res.body).symbol).toBe('AAPL');
  });

  it('404s for an unknown symbol', async () => {
    const res = await request(setup().app).get('/api/stocks/ZZZZ').expect(404);
    expectApiError(res.body, 'NOT_FOUND');
  });

  it('400s for a malformed symbol', async () => {
    const res = await request(setup().app).get('/api/stocks/TOOLONG').expect(400);
    expectApiError(res.body, 'VALIDATION');
  });
});

describe('GET /api/stocks/:symbol/history', () => {
  it('defaults to 1D (288 points)', async () => {
    const res = await request(setup().app).get('/api/stocks/AAPL/history').expect(200);
    const history = HistorySchema.parse(res.body);
    expect(history.range).toBe('1D');
    expect(history.points).toHaveLength(288);
  });

  it('returns 168 points for range=1W, ending at the live price', async () => {
    const { app, provider } = setup();
    const res = await request(app).get('/api/stocks/MSFT/history?range=1W').expect(200);
    const history = HistorySchema.parse(res.body);
    expect(history.points).toHaveLength(168);
    expect(history.points.at(-1)?.price).toBe(provider.getStock('MSFT')?.price);
  });

  it('400s for range=5Y', async () => {
    const res = await request(setup().app).get('/api/stocks/AAPL/history?range=5Y').expect(400);
    expectApiError(res.body, 'VALIDATION');
    expect(res.body.error.message).toContain('range');
  });

  it('404s for an unknown symbol', async () => {
    const res = await request(setup().app).get('/api/stocks/ZZZZ/history').expect(404);
    expectApiError(res.body, 'NOT_FOUND');
  });
});

describe('/api/watchlist', () => {
  it('starts empty', async () => {
    const res = await request(setup().app).get('/api/watchlist').expect(200);
    expect(WatchlistSchema.parse(res.body)).toEqual({ symbols: [] });
  });

  it('PUT adds a symbol once, even when repeated', async () => {
    const { app } = setup();
    await request(app).put('/api/watchlist/AAPL').expect(200);
    const second = await request(app).put('/api/watchlist/aapl').expect(200);
    expect(second.body).toEqual({ symbols: ['AAPL'] });

    const res = await request(app).get('/api/watchlist').expect(200);
    expect(res.body).toEqual({ symbols: ['AAPL'] });
  });

  it('PUT 404s for an unknown symbol and does not store it', async () => {
    const { app } = setup();
    const res = await request(app).put('/api/watchlist/ZZZZ').expect(404);
    expectApiError(res.body, 'NOT_FOUND');
    expect((await request(app).get('/api/watchlist')).body).toEqual({ symbols: [] });
  });

  it('DELETE removes a symbol and is idempotent', async () => {
    const { app } = setup();
    await request(app).put('/api/watchlist/AAPL');
    await request(app).put('/api/watchlist/TSLA');
    const res = await request(app).delete('/api/watchlist/AAPL').expect(200);
    expect(res.body).toEqual({ symbols: ['TSLA'] });
    await request(app).delete('/api/watchlist/AAPL').expect(200);
  });
});

describe('error handling', () => {
  it('404s with the error shape for unknown routes', async () => {
    const res = await request(setup().app).get('/api/nope').expect(404);
    expectApiError(res.body, 'NOT_FOUND');
  });

  it('400s for a malformed JSON body', async () => {
    const res = await request(setup().app)
      .put('/api/watchlist/AAPL')
      .set('Content-Type', 'application/json')
      .send('{not json')
      .expect(400);
    expectApiError(res.body, 'BAD_REQUEST');
  });

  it('hides unexpected errors behind a generic 500 and logs them', async () => {
    const { app, provider } = setup();
    vi.spyOn(provider, 'listStocks').mockImplementation(() => {
      throw new Error('database exploded');
    });
    const logSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});

    const res = await request(app).get('/api/stocks').expect(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
    expect(logSpy).toHaveBeenCalledOnce();
    logSpy.mockRestore();
  });
});
