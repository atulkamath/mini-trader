import { z } from 'zod';
import { createApp } from './http/app';
import { logger } from './logger';
import { MockMarketProvider } from './market/mock-market-provider';
import { InMemoryWatchlistRepo } from './watchlist/watchlist-repo';

// Check env vars once at startup, so a typo fails loudly instead of becoming NaN later.
const env = z
  .object({
    PORT: z.coerce.number().int().positive().default(4000),
    TICK_MS: z.coerce.number().int().min(100).default(2000),
    WEB_ORIGIN: z.string().default('http://localhost:5173'),
  })
  .parse(process.env);

const provider = new MockMarketProvider({ tickMs: env.TICK_MS });
const watchlist = new InMemoryWatchlistRepo();
const app = createApp({ provider, watchlist, webOrigin: env.WEB_ORIGIN });

app.listen(env.PORT, () => {
  provider.start();
  logger.info(`API listening on http://localhost:${env.PORT}`);
});
