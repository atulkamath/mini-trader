import { describe, expect, it } from 'vitest';
import { InMemoryWatchlistRepo } from './watchlist-repo';

describe('InMemoryWatchlistRepo', () => {
  it('keeps insertion order, ignores duplicates and removes idempotently', async () => {
    const repo = new InMemoryWatchlistRepo();
    await repo.add('TSLA');
    await repo.add('AAPL');
    await repo.add('TSLA');
    expect(await repo.list()).toEqual(['TSLA', 'AAPL']);

    await repo.remove('TSLA');
    await repo.remove('TSLA');
    expect(await repo.list()).toEqual(['AAPL']);
  });
});
