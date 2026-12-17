import type { Stock } from '@mini-trader/shared';
import { cn } from 'cn';
import { Link } from 'react-router';
import { FlashingPrice } from '@/components/flashing-price';
import { WatchlistToggle } from '@/features/watchlist/watchlist-toggle';
import { changeColour, formatPercent } from '@/lib/format';

export function StockRow({ stock }: { stock: Stock }) {
  return (
    <li className="flex items-center pr-2">
      <Link
        to={`/stocks/${stock.symbol}`}
        className="flex min-w-0 flex-1 items-center justify-between gap-4 px-4 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <div className="min-w-0">
          <p className="truncate font-medium">{stock.name}</p>
          <p className="text-sm text-muted-foreground">{stock.symbol}</p>
        </div>
        <div className="text-right tabular-nums">
          <FlashingPrice price={stock.price} className="font-medium" />
          <p className={cn('text-sm', changeColour(stock.changePercent))}>
            {formatPercent(stock.changePercent)}
          </p>
        </div>
      </Link>
      {/* Beside the link, not inside it: a button inside a link is invalid HTML and confusing to use. */}
      <WatchlistToggle stock={stock} />
    </li>
  );
}
