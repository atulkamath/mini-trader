# Mini Trader

A small trading app: a stock list with live prices, a detail page with a price chart, and a watchlist.

| Stock list with live prices and watchlist | Stock detail with range chart |
|---|---|
| ![Stock list](docs/screenshots/stock-list.png) | ![Apple stock detail](docs/screenshots/stock-detail.png) |

## Run it

Needs Node 22.22 or later (24 LTS recommended) and pnpm 10.

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173. The API and socket server run on port 4000, and Vite forwards `/api` and `/socket.io` to it.

```bash
pnpm test        # all tests
pnpm typecheck   # all packages
pnpm build
```

## How it works

```
Mock market (server)        changes about half the prices every 2 seconds
   ├── REST API             the browser asks once: stock list, one stock, history, watchlist
   └── Socket.io rooms      the server pushes each new price to browsers watching that stock

Browser
   useQuery           loads the data once and caches it
   useLivePrices      writes each socket price into that same cache (setQueryData)
   → the page re-renders from one source of truth, with no polling
```

```
apps/server       Express 5 + Socket.io
apps/web          React + Vite, TanStack Query, shadcn/ui, Recharts
packages/shared   Zod schemas and types used by both
```

## Decisions

- **React with Vite, not Next.js.** Prices update live in the browser over a socket, so server rendering would add little.
- **Express, not NestJS.** Six endpoints and one socket event don't need Nest's modules and dependency injection.
- **A mocked market, as the brief allows.** It behaves like a live feed: prices tick, history is consistent, and the chart's last point matches the live price. No API keys, rate limits or market hours.
- **Socket.io rooms, one per stock.** A browser only receives the prices it subscribed to. On subscribe, the server sends the current price at once.
- **Socket prices go into the TanStack Query cache.** The API fills the cache and the socket keeps it up to date, so components only read from one place. `staleTime` is 30 seconds because the socket already keeps prices fresh.
- **Reconnects.** Socket.io reconnects by itself. The client then resubscribes to every symbol still on screen, and the server answers with current prices, so no refetch is needed. Subscriptions are counted, so two components sharing a symbol don't unsubscribe each other.
- **Optimistic watchlist.** The star changes at once, rolls back with a toast if the request fails, and refetches when the last click finishes.
- **Shared Zod schemas.** The server and the browser use the same types, and Zod checks data at the edges: URL params on the server and API responses in the browser.
- **Interfaces at the seams.** Routes depend on `MarketDataProvider` and `WatchlistRepo`, not on the mock or the in-memory store, so either can be replaced with few changes elsewhere.
- **UI state in the URL.** The selected tab and chart range are in `?tab=` and `?range=`, so they survive a reload and can be shared.

## Limits and next steps

- **One demo user.** The watchlist is kept in memory and resets when the server restarts. Next: a database behind `WatchlistRepo`, and a user id from auth.
- **One server.** Socket rooms live in one process. Running several servers would need sticky sessions and a shared adapter, such as Redis.
- **A real feed** would replace `MockMarketProvider`. Its methods would likely become async, so the routes would `await` them.
- **Market indices**, such as the S&P 500 and Nasdaq, could sit above the list. The mock market and socket rooms would work the same way for an index.
- **Missed prices aren't replayed.** After a reconnect, the client gets the current price, not every change it missed. That's fine for a price list.

## How I used AI

See [docs/ai-workflow.md](docs/ai-workflow.md). The agents, skills, project rules and plan are committed in `.claude/`, `.agents/`, `AGENTS.md` and `.ulpi/plans/`.
