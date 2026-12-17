import type { Watchlist } from '@mini-trader/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { afterEach, expect, it, vi } from 'vitest';
import { useToggleWatchlist } from './use-watchlist';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

afterEach(() => vi.unstubAllGlobals());

it('shows the star at once, then rolls back and explains when the request fails', async () => {
  // The server is "down": PUT fails, but we decide when, so we can look at the in-between state.
  let failPut: (response: Response) => void = () => {};
  vi.stubGlobal('fetch', (_url: string, init?: RequestInit) =>
    init?.method === 'PUT'
      ? new Promise<Response>((resolve) => (failPut = resolve))
      : Promise.resolve(Response.json({ symbols: [] })),
  );
  const queryClient = new QueryClient();
  queryClient.setQueryData<Watchlist>(['watchlist'], { symbols: [] });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useToggleWatchlist(), { wrapper });

  act(() => result.current.mutate({ symbol: 'AAPL', add: true }));
  await waitFor(() => expect(queryClient.getQueryData(['watchlist'])).toEqual({ symbols: ['AAPL'] }));

  failPut(new Response('', { status: 500 }));
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(queryClient.getQueryData(['watchlist'])).toEqual({ symbols: [] });
  expect(toast.error).toHaveBeenCalledOnce();
});
