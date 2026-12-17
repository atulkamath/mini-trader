import { RangeSchema } from '@mini-trader/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FlashingPrice } from '@/components/flashing-price';
import { WatchlistToggle } from '@/features/watchlist/watchlist-toggle';
import { useLivePrices } from '@/hooks/use-live-prices';
import { ApiRequestError, getHistory, getStock } from '@/lib/api';
import { changeColour, formatChange, formatPercent } from '@/lib/format';
import { PriceChart } from './price-chart';

export function StockDetailPage() {
  // Uppercase so /stocks/aapl uses the same cache entry and socket room as /stocks/AAPL.
  const symbol = (useParams().symbol ?? '').toUpperCase();

  // ?range= in the URL; anything missing or invalid means 1D.
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedRange = RangeSchema.safeParse(searchParams.get('range'));
  const range = parsedRange.success ? parsedRange.data : '1D';
  function changeRange(value: string): void {
    setSearchParams(value === '1D' ? {} : { range: value }, { replace: true });
  }

  const stockQuery = useQuery({
    queryKey: ['stock', symbol],
    queryFn: ({ signal }) => getStock(symbol, signal),
  });
  const stock = stockQuery.data;
  useLivePrices(stock ? [stock.symbol] : []);

  const historyQuery = useQuery({
    queryKey: ['history', symbol, range],
    queryFn: ({ signal }) => getHistory(symbol, range, signal),
    enabled: stockQuery.isSuccess, // no point asking for the history of a stock that doesn't exist
    placeholderData: keepPreviousData, // keep the old chart on screen while the new range loads
  });
  const history = historyQuery.data;

  if (stockQuery.isPending) {
    return (
      <div role="status" aria-label="Loading stock" className="space-y-4">
        <Skeleton className="h-8 w-48 bg-border" />
        <Skeleton className="h-64 bg-border" />
      </div>
    );
  }

  if (!stock) {
    const notFound =
      stockQuery.error instanceof ApiRequestError && [400, 404].includes(stockQuery.error.status);
    return (
      <div role="alert" className="space-y-4">
        <h1 className="text-2xl font-semibold">{notFound ? 'Stock not found' : "We couldn't load this stock."}</h1>
        {notFound ? (
          <Button asChild size="lg">
            <Link to="/">Back to all stocks</Link>
          </Button>
        ) : (
          <Button size="lg" onClick={() => stockQuery.refetch()}>
            Retry
          </Button>
        )}
      </div>
    );
  }

  // On 1D the last point is "now", so it follows the live price. Worked out here instead of written
  // into the history cache, so the cache always holds exactly what the server sent.
  const chartHistory =
    history && history.range === '1D'
      ? { ...history, points: history.points.map((point, i, all) => (i === all.length - 1 ? { ...point, price: stock.price } : point)) }
      : history;

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        All stocks
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{stock.name}</h1>
          <p className="text-muted-foreground">{stock.symbol}</p>
        </div>
        <WatchlistToggle stock={stock} />
      </div>

      <div className="tabular-nums">
        <FlashingPrice price={stock.price} className="inline-block font-serif text-5xl" />
        <p className={changeColour(stock.change)}>
          {formatChange(stock.change)} ({formatPercent(stock.changePercent)}) today
        </p>
      </div>

      <Tabs value={range} onValueChange={changeRange}>
        <TabsList className="bg-border">
          {RangeSchema.options.map((option) => (
            <TabsTrigger key={option} value={option}>
              {option}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={range} className="pt-2">
          {historyQuery.isPending && <Skeleton role="status" aria-label="Loading chart" className="h-64 bg-border" />}

          {historyQuery.isLoadingError && (
            <div role="alert" className="space-y-4">
              <p>We couldn't load the chart.</p>
              <Button size="lg" onClick={() => historyQuery.refetch()}>
                Retry
              </Button>
            </div>
          )}

          {chartHistory && (
            // Faded while the new range loads, so it's clear this is still the old chart.
            <div className={historyQuery.isPlaceholderData ? 'opacity-50' : undefined}>
              <PriceChart history={chartHistory} />
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
