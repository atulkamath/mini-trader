import type { Watchlist } from '@mini-trader/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { addToWatchlist, getWatchlist, removeFromWatchlist } from '@/lib/api';

const watchlistKey = ['watchlist'];

export function useWatchlist() {
  return useQuery({
    queryKey: watchlistKey,
    queryFn: ({ signal }) => getWatchlist(signal),
  });
}

interface ToggleVariables {
  symbol: string;
  add: boolean; // decided by the caller at click time, from what the star shows
}

/** Stars and unstars a stock, updating the screen before the server answers. */
export function useToggleWatchlist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: watchlistKey,
    // Send one watchlist request at a time, so a fast star-then-unstar reaches the server in order.
    // The star itself still changes instantly: onMutate runs straight away, only the request waits.
    scope: { id: 'watchlist' },
    mutationFn: ({ symbol, add }: ToggleVariables) => (add ? addToWatchlist(symbol) : removeFromWatchlist(symbol)),

    onMutate: async ({ symbol, add }) => {
      // 1. Stop any watchlist refetch in flight, so its older answer can't overwrite our change.
      await queryClient.cancelQueries({ queryKey: watchlistKey });
      // 2. Remember the current list, to put it back if the request fails.
      const previous = queryClient.getQueryData<Watchlist>(watchlistKey);
      // 3. Show the change straight away.
      queryClient.setQueryData<Watchlist>(watchlistKey, (old) =>
        old && { symbols: add ? [...old.symbols, symbol] : old.symbols.filter((s) => s !== symbol) },
      );
      // 4. Whatever we return here is handed to onError.
      return { previous };
    },

    onError: (_error, { add }, context) => {
      queryClient.setQueryData(watchlistKey, context?.previous);
      toast.error(add ? "Couldn't add the stock to your watchlist" : "Couldn't remove the stock from your watchlist");
    },

    onSettled: () => {
      // Get the server's version of the list, but only once the last click has finished. Refetching
      // after an earlier click would briefly show a list that is missing the later clicks.
      // (This mutation still counts as running here, hence 1.)
      if (queryClient.isMutating({ mutationKey: watchlistKey }) === 1) {
        return queryClient.invalidateQueries({ queryKey: watchlistKey });
      }
    },
  });
}
