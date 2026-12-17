import '@fontsource/figtree/400.css';
import '@fontsource/figtree/500.css';
import '@fontsource/figtree/600.css';
import '@fontsource/instrument-serif/400.css';
import './index.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppLayout } from '@/components/app-layout';
import { NotFoundPage } from '@/components/not-found-page';
import { RouteError } from '@/components/route-error';
import { Toaster } from '@/components/ui/sonner';
import { StockDetailPage } from '@/features/stock-detail/stock-detail-page';
import { StockListPage } from '@/features/stocks/stock-list-page';
import { ApiRequestError } from '@/lib/api';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // The socket keeps prices fresh, so moving between pages doesn't need a refetch every time.
      staleTime: 30_000,
      // A 4xx (e.g. unknown stock) will fail again, so show it at once. Retry anything else twice.
      retry: (failureCount, error) => {
        const isClientError = error instanceof ApiRequestError && error.status < 500;
        return !isClientError && failureCount < 2;
      },
    },
  },
});

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        // On its own route inside the layout, so the header stays visible when a page crashes.
        errorElement: <RouteError />,
        children: [
          { path: '/', element: <StockListPage /> },
          { path: '/stocks/:symbol', element: <StockDetailPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing #root element in index.html');

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  </StrictMode>,
);
