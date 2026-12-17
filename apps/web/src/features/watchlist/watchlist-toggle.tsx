import type { Stock } from '@mini-trader/shared';
import { cn } from 'cn';
import { StarIcon } from 'lucide-react';
import { useToggleWatchlist, useWatchlist } from './use-watchlist';

export function WatchlistToggle({ stock }: { stock: Stock }) {
  const { data: watchlist } = useWatchlist();
  const toggle = useToggleWatchlist();
  const isOn = watchlist?.symbols.includes(stock.symbol) ?? false;

  return (
    <button
      type="button"
      // Until the watchlist has loaded (or if it failed) we don't know the right state, so don't offer one.
      disabled={!watchlist}
      aria-pressed={isOn}
      aria-label={isOn ? `Remove ${stock.name} from watchlist` : `Add ${stock.name} to watchlist`}
      onClick={() => toggle.mutate({ symbol: stock.symbol, add: !isOn })}
      className="grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:opacity-40"
    >
      <StarIcon aria-hidden="true" className={cn('size-5', isOn && 'fill-star text-star')} />
    </button>
  );
}
