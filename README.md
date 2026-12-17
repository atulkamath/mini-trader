# Mini Trader

A small trading app: live stock prices, a detail page with a chart, and a watchlist.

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
Server
   Mock market        changes some prices every 2 seconds
   REST API           answers when the browser asks: stocks, history, watchlist
   Socket.io rooms    tells each browser when a stock it's watching changes

Browser
   Page opens         gets all stocks from the API once and keeps a copy   (useQuery)
   Price changes      the socket updates that copy                         (useLivePrices)
   → the screen updates by itself, with no polling
```

```
apps/server       Express 5 + Socket.io
apps/web          React + Vite, TanStack Query, shadcn/ui, Recharts
packages/shared   Zod schemas and types used by both
```

## How I built it

This is how I build production apps at work: **spec first, then agents build in small, checked steps.** I use these skills and agents regularly on production code, and I've tweaked them to fit how I work:

```
Skills:  github.com/ulpi-io/skills
Agents:  github.com/ulpi-io/agents
```

- **Planning skills** turn the brief into a spec before any code: the API and data contracts, tasks in dependency order, a check for each task, and what not to build. A second skill reviews the plan.
- **React and Express agents, each with a reviewer**, cover accessibility, state, performance, validation, error handling and security.

I didn't need my full set here, because this is a small take-home app with a single user. I kept the stack simple for the same reason:

- **React with Vite, not Next.js.** Prices update live in the browser over a socket, so server rendering would add little.
- **Express, not NestJS.** With only six endpoints, Nest's modules and dependency injection would be overkill.

### The plan

```mermaid
flowchart TD
  T1["Task 1 · Project rules and plan"] --> T2["Task 2 · Shared data types"]
  subgraph Backend["Backend · Express agent"]
    direction LR
    T3["3 · Mock market"] --> T4["4 · REST API"] --> T5["5 · Live prices by socket"]
  end
  subgraph Frontend["Frontend · React agent"]
    direction LR
    T6["6 · Web setup and theme"] --> T7["7 · Live stock list"] --> T8["8 · Watchlist stars"] --> T9["9 · Stock detail and chart"]
  end
  T2 --> Backend
  T2 --> Frontend
  Backend --> Frontend
  Frontend --> T10["Task 10 · Final review and README"]
```

- **I cut the first plan from 24 tasks to 10.** The planning skill keeps each task to three files, which suits a big codebase but split this small app into too many steps.
- **I review each task before it's committed**, a rule I added after the backend. Each task is one commit, followed by separate commits for my review fixes, so the git history follows the plan.

More detail: [docs/ai-workflow.md](docs/ai-workflow.md)

## Key decisions

- **Mocked market**, as the brief allows. It behaves like a live feed and can be replaced with a real one.
- **TanStack Query holds the data.** Socket prices go into its cache, so there's one source of truth.
- **Reconnects.** The app resubscribes and the server sends current prices straight away.
- **Optimistic star.** It changes instantly and rolls back with a message if the request fails.
- **Shared Zod types** for the server and the browser.
- **Tests where it matters most** (`pnpm test`, 43 tests): the API endpoints, the socket price stream, live price updates and the optimistic watchlist.

## Limits and next steps

- One demo user, with the watchlist in memory (it resets on restart). Next: a database and login.
- One server. Running several would need a shared socket adapter such as Redis.
