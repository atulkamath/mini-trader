import type { ClientToServerEvents, ServerToClientEvents } from '@mini-trader/shared';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { z } from 'zod';
import { createApp } from './http/app';
import { logger } from './logger';
import { MockMarketProvider } from './market/mock-market-provider';
import { attachPriceStream } from './socket/price-stream';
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

// Express and socket.io share one HTTP server, so both live on the same port.
const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: env.WEB_ORIGIN },
});
attachPriceStream(io, provider);

// e.g. the port is already in use: say so clearly instead of crashing with a stack trace.
httpServer.on('error', (err) => {
  logger.error('Server failed to start', err);
  process.exit(1);
});

httpServer.listen(env.PORT, () => {
  provider.start();
  logger.info(`API and price stream listening on http://localhost:${env.PORT}`);
});

// Ctrl-C (SIGINT) or a process manager (SIGTERM): stop ticking, close sockets, then exit.
let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return; // a second Ctrl-C shouldn't close things twice
  shuttingDown = true;
  logger.info(`${signal} received, shutting down`);

  provider.stop();
  io.close(() => process.exit(0)); // also closes httpServer
  // Don't hang forever if a connection refuses to close; unref() so this timer alone doesn't keep us alive.
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
