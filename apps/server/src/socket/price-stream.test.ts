import type { ClientToServerEvents, PriceTick, ServerToClientEvents } from '@mini-trader/shared';
import { createServer, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import { io as connect, type Socket as ClientSocket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MockMarketProvider } from '../market/mock-market-provider';
import { mulberry32 } from '../market/random-walk';
import { attachPriceStream, type PriceServer } from './price-stream';

// Real sockets on a random port, with a fast real-timer market (fake timers would also freeze socket I/O).
const TICK_MS = 20;

type Client = ClientSocket<ServerToClientEvents, ClientToServerEvents>;

let httpServer: HttpServer;
let io: PriceServer;
let provider: MockMarketProvider;
let detach: () => void;
let client: Client;

beforeEach(async () => {
  httpServer = createServer();
  io = new Server(httpServer);
  provider = new MockMarketProvider({ tickMs: TICK_MS, random: mulberry32(42) });
  detach = attachPriceStream(io, provider);
  provider.start();

  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  const { port } = httpServer.address() as AddressInfo;
  client = connect(`http://localhost:${port}`, { transports: ['websocket'] });
  await new Promise<void>((resolve) => client.on('connect', resolve));
});

afterEach(async () => {
  client.disconnect();
  detach();
  provider.stop();
  await io.close();
});

function nextUpdate(): Promise<PriceTick> {
  return new Promise((resolve) => client.once('price:update', resolve));
}

/** Collects every price:update received during `ms` milliseconds. */
async function collectFor(ms: number): Promise<PriceTick[]> {
  const received: PriceTick[] = [];
  const onUpdate = (tick: PriceTick): void => {
    received.push(tick);
  };
  client.on('price:update', onUpdate);
  await new Promise((resolve) => setTimeout(resolve, ms));
  client.off('price:update', onUpdate);
  return received;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('price stream', () => {
  it('sends the current tick on subscribe, then updates for that symbol only, and none after unsubscribe', async () => {
    const immediate = nextUpdate();
    client.emit('subscribe', ['AAPL']);
    const first = await immediate;
    expect(first.symbol).toBe('AAPL');
    expect(first.price).toBe(provider.getStock('AAPL')?.price);

    // ~15 ticks: other stocks move too, but this client must only hear about AAPL.
    const updates = await collectFor(TICK_MS * 15);
    expect(updates.length).toBeGreaterThan(0);
    expect(updates.every((tick) => tick.symbol === 'AAPL')).toBe(true);

    client.emit('unsubscribe', ['AAPL']);
    await sleep(TICK_MS * 2); // let the server process the unsubscribe; in-flight ticks may still land
    expect(await collectFor(TICK_MS * 10)).toEqual([]);
  });

  it('drops unknown symbols', async () => {
    const immediate = collectFor(TICK_MS);
    // Stop ticking so only the immediate "current price" messages arrive.
    provider.stop();
    client.emit('subscribe', ['ZZZZ', 'TSLA', 'aapl']);
    const received = await immediate;
    // ZZZZ is unknown; 'aapl' is uppercased like the HTTP routes do.
    expect(received.map((tick) => tick.symbol)).toEqual(['TSLA', 'AAPL']);
  });

  it('ignores malformed payloads and keeps serving', async () => {
    // Send garbage the typed client wouldn't allow, the way a buggy or hostile client might.
    const raw = client as unknown as { emit: (event: string, payload: unknown) => void };
    raw.emit('subscribe', 'AAPL');
    raw.emit('subscribe', null);
    raw.emit('subscribe', [1, 2, 3]);
    raw.emit('unsubscribe', { symbol: 'AAPL' });

    // Events are handled in order, so if the server survived, this valid one is answered first.
    const immediate = nextUpdate();
    client.emit('subscribe', ['KO']);
    expect((await immediate).symbol).toBe('KO');
    expect(client.connected).toBe(true);
  });
});
