import type { PriceTick, Stock } from '@mini-trader/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useLivePrices } from './use-live-prices';

// Stands in for the real connection: records what we emit, and `receive` plays the server's part.
// vi.hoisted creates it before the imports above run, because socket.ts calls io() as it loads.
const fakeSocket = vi.hoisted(() => {
  const listeners = new Map<string, Set<(payload?: unknown) => void>>();
  return {
    connected: true,
    emit: vi.fn(),
    on(event: string, listener: () => void) {
      listeners.set(event, (listeners.get(event) ?? new Set()).add(listener));
    },
    off(event: string, listener: () => void) {
      listeners.get(event)?.delete(listener);
    },
    receive(event: string, payload?: unknown) {
      listeners.get(event)?.forEach((listener) => listener(payload));
    },
  };
});
vi.mock('socket.io-client', () => ({ io: () => fakeSocket }));

const aapl: Stock = { symbol: 'AAPL', name: 'Apple', price: 100, change: 0, changePercent: 0, updatedAt: 1 };
const msft: Stock = { symbol: 'MSFT', name: 'Microsoft', price: 200, change: 0, changePercent: 0, updatedAt: 1 };
const aaplTick: PriceTick = { symbol: 'AAPL', price: 101, change: 1, changePercent: 1, ts: 2 };

let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient();
  fakeSocket.emit.mockClear();
});

function renderLivePrices(symbols: string[]) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useLivePrices(symbols), { wrapper });
}

it('updates only the stock that ticked', () => {
  queryClient.setQueryData(['stocks'], [aapl, msft]);
  renderLivePrices(['AAPL', 'MSFT']);

  fakeSocket.receive('price:update', aaplTick);

  const stocks = queryClient.getQueryData<Stock[]>(['stocks']);
  expect(stocks?.[0]).toEqual({ ...aapl, price: 101, change: 1, changePercent: 1, updatedAt: 2 });
  expect(stocks?.[1]).toBe(msft); // toBe: the very same object, not a copy
});

it('unsubscribes on unmount', () => {
  const { unmount } = renderLivePrices(['AAPL']);
  expect(fakeSocket.emit).toHaveBeenLastCalledWith('subscribe', ['AAPL']);

  unmount();
  expect(fakeSocket.emit).toHaveBeenLastCalledWith('unsubscribe', ['AAPL']);
});

it('subscribes to everything once after a reconnect', () => {
  renderLivePrices(['AAPL']);
  fakeSocket.emit.mockClear();

  fakeSocket.connected = false;
  renderLivePrices(['MSFT']);
  expect(fakeSocket.emit).not.toHaveBeenCalled(); // offline: wait for the connection

  fakeSocket.connected = true;
  fakeSocket.receive('connect');
  expect(fakeSocket.emit).toHaveBeenCalledExactlyOnceWith('subscribe', ['AAPL', 'MSFT']);
});

it('stays subscribed until the last user of a symbol unmounts', () => {
  const first = renderLivePrices(['AAPL']);
  const second = renderLivePrices(['AAPL']);
  expect(fakeSocket.emit).toHaveBeenCalledTimes(1); // the second user needs no new subscription

  first.unmount();
  expect(fakeSocket.emit).not.toHaveBeenCalledWith('unsubscribe', ['AAPL']);

  second.unmount();
  expect(fakeSocket.emit).toHaveBeenLastCalledWith('unsubscribe', ['AAPL']);
});
