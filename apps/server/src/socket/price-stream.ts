import type { ClientToServerEvents, ServerToClientEvents } from '@mini-trader/shared';
import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import { toTick, type MarketDataProvider } from '../market/market-provider';

export type PriceServer = Server<ClientToServerEvents, ServerToClientEvents>;
type PriceSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

// The event map says "string[]", but a client can send anything, so check at runtime.
// Uppercased like the HTTP routes, so 'aapl' works over the socket too.
const SymbolListSchema = z.array(z.string().toUpperCase());

/** One socket.io room per stock: subscribers join it, ticks are broadcast to it. */
function roomFor(symbol: string): string {
  return `price:${symbol}`;
}

/**
 * Streams live prices: clients `subscribe` to symbols and receive `price:update` for those only.
 * Returns a function that detaches the stream (used by tests and on shutdown).
 */
export function attachPriceStream(io: PriceServer, provider: MarketDataProvider): () => void {
  function onConnection(socket: PriceSocket): void {
    socket.on('subscribe', (payload: unknown) => {
      const parsed = SymbolListSchema.safeParse(payload);
      if (!parsed.success) return; // malformed payload: ignore it rather than crash or disconnect

      for (const symbol of parsed.data) {
        const stock = provider.getStock(symbol);
        if (!stock) continue; // unknown symbol: skip it

        socket.join(roomFor(symbol));
        // Send the current price right away, so the client doesn't wait for the next tick.
        socket.emit('price:update', toTick(stock));
      }
    });

    socket.on('unsubscribe', (payload: unknown) => {
      const parsed = SymbolListSchema.safeParse(payload);
      if (!parsed.success) return;

      for (const symbol of parsed.data) socket.leave(roomFor(symbol));
    });
  }

  io.on('connection', onConnection);
  const stopListening = provider.onTick((tick) => {
    io.to(roomFor(tick.symbol)).emit('price:update', tick);
  });

  return () => {
    stopListening();
    io.off('connection', onConnection);
  };
}
