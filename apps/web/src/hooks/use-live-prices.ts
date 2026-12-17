import type { PriceTick, Stock } from '@mini-trader/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { socket, subscribe, unsubscribe } from '@/lib/socket';

/**
 * Keeps cached prices live while the calling component is mounted.
 * It returns nothing: ticks go into the query cache, and useQuery re-renders whoever reads it.
 */
export function useLivePrices(symbols: string[]): void {
  const queryClient = useQueryClient();
  // Callers pass a new array on every render. A string compares by value,
  // so the effect only runs again when the symbols really change.
  const symbolsKey = symbols.join(',');

  useEffect(() => {
    if (symbolsKey === '') return; // nothing loaded yet
    const wanted = symbolsKey.split(',');

    function handleTick(tick: PriceTick): void {
      // If nothing is cached yet, both return undefined and the cache stays empty for useQuery to fill.
      queryClient.setQueryData<Stock[]>(['stocks'], (stocks) => stocks?.map((stock) => applyTick(stock, tick)));
      queryClient.setQueryData<Stock>(['stock', tick.symbol], (stock) => stock && applyTick(stock, tick));
    }

    socket.on('price:update', handleTick);
    subscribe(wanted);

    return () => {
      socket.off('price:update', handleTick);
      unsubscribe(wanted);
    };
  }, [queryClient, symbolsKey]);
}

/** Returns the same object when the tick doesn't apply, so React can see that nothing changed. */
function applyTick(stock: Stock, tick: PriceTick): Stock {
  if (stock.symbol !== tick.symbol) return stock;
  if (tick.ts <= stock.updatedAt) return stock; // we already have this price or a newer one
  return {
    ...stock,
    price: tick.price,
    change: tick.change,
    changePercent: tick.changePercent,
    updatedAt: tick.ts,
  };
}
