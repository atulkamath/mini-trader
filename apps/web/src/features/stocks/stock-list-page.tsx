import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useLivePrices } from '@/hooks/use-live-prices';
import { getStocks } from '@/lib/api';
import { StockRow } from './stock-row';

export function StockListPage() {
  // isLoadingError: the first load failed. If a later refetch fails, we keep showing the list we have.
  const { data: stocks, isPending, isLoadingError, refetch } = useQuery({
    queryKey: ['stocks'],
    queryFn: ({ signal }) => getStocks(signal),
  });
  useLivePrices(stocks?.map((stock) => stock.symbol) ?? []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Stocks</h1>

      {isPending && (
        <div role="status" aria-label="Loading stocks" className="space-y-3">
          {[1, 2, 3, 4, 5, 6].map((row) => (
            <Skeleton key={row} className="h-14 bg-border" />
          ))}
        </div>
      )}

      {isLoadingError && (
        <div role="alert" className="space-y-4">
          <p>We couldn't load the stocks.</p>
          <Button size="lg" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {stocks?.length === 0 && <p className="text-muted-foreground">No stocks to show.</p>}

      {stocks && stocks.length > 0 && (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {stocks.map((stock) => (
            <StockRow key={stock.symbol} stock={stock} />
          ))}
        </ul>
      )}
    </div>
  );
}
