import type { Stock } from '@mini-trader/shared';
import { cn } from 'cn';
import { Link } from 'react-router';

const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const percentFormat = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero', // "+1.50%", so colour isn't the only cue
});

export function StockRow({ stock }: { stock: Stock }) {
  return (
    <li className="flex items-center">
      <Link
        to={`/stocks/${stock.symbol}`}
        className="flex min-w-0 flex-1 items-center justify-between gap-4 px-4 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <div className="min-w-0">
          <p className="truncate font-medium">{stock.name}</p>
          <p className="text-sm text-muted-foreground">{stock.symbol}</p>
        </div>
        <div className="text-right tabular-nums">
          <p className="font-medium">{priceFormat.format(stock.price)}</p>
          <p className={cn('text-sm', changeColour(stock.changePercent))}>
            {/* The API sends 1.5 for 1.5%, but Intl expects 0.015. */}
            {percentFormat.format(stock.changePercent / 100)}
          </p>
        </div>
      </Link>
    </li>
  );
}

function changeColour(change: number): string {
  if (change > 0) return 'text-gain';
  if (change < 0) return 'text-loss';
  return 'text-muted-foreground';
}
