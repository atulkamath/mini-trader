import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useWatchlist } from '@/features/watchlist/use-watchlist';
import { useLivePrices } from '@/hooks/use-live-prices';
import { getStocks } from '@/lib/api';
import { StockRow } from './stock-row';

export function StockListPage() {
  // isLoadingError: the first load failed. If a later refetch fails, we keep showing the list we have.
  const { data: stocks, isPending, isLoadingError, refetch } = useQuery({
    queryKey: ['stocks'],
    queryFn: ({ signal }) => getStocks(signal),
  });
  const watchlist = useWatchlist();
  useLivePrices(stocks?.map((stock) => stock.symbol) ?? []);

  // The tab lives in the URL (?tab=watchlist), so a reload or a shared link opens the same tab.
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'watchlist' ? 'watchlist' : 'all';
  function changeTab(value: string): void {
    // replace: switching tabs shouldn't add entries to the back button's history.
    setSearchParams(value === 'watchlist' ? { tab: 'watchlist' } : {}, { replace: true });
  }

  // The watchlist tab filters the same cached stocks, so its prices stay live too.
  const shownStocks =
    tab === 'watchlist' ? stocks?.filter((stock) => watchlist.data?.symbols.includes(stock.symbol)) : stocks;
  const showWatchlistError = tab === 'watchlist' && watchlist.isLoadingError;
  const isLoading = isPending || (tab === 'watchlist' && watchlist.isPending);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Stocks</h1>

      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList className="bg-border">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="watchlist">
            Watchlist{watchlist.data && ` (${watchlist.data.symbols.length})`}
          </TabsTrigger>
        </TabsList>

        {/* Both tabs show the same list, filtered, so one panel is enough. */}
        <TabsContent value={tab} className="pt-2">
          {isLoading && (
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

          {showWatchlistError && (
            <div role="alert" className="space-y-4">
              <p>We couldn't load your watchlist.</p>
              <Button size="lg" onClick={() => watchlist.refetch()}>
                Retry
              </Button>
            </div>
          )}

          {!isLoading && !showWatchlistError && shownStocks?.length === 0 && (
            <p className="text-muted-foreground">
              {tab === 'watchlist'
                ? 'No stocks in your watchlist yet. Tap the star on any stock to add it.'
                : 'No stocks to show.'}
            </p>
          )}

          {!isLoading && shownStocks && shownStocks.length > 0 && (
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              {shownStocks.map((stock) => (
                <StockRow key={stock.symbol} stock={stock} />
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
