# Mini Trader — agent rules

Take-home mini trading app: live stock list, stock detail with range chart, watchlist.
Runs locally with `pnpm install && pnpm dev`. Plan: `.ulpi/plans/mini-trader.md` (source of truth: `.json`).

**This file overrides the generic agent prompts in `.claude/agents/` and `.agents/agents/`.**
Where they disagree, follow this file. Keep it simple: this is a small app, not a production platform.

## Stack

- pnpm workspace, TypeScript strict everywhere (`tsconfig.base.json`)
- `packages/shared` — Zod schemas + inferred types used by server and web
- `apps/server` — Express 5, socket.io, Zod, Vitest + Supertest
- `apps/web` — Vite, React, Tailwind v4, shadcn/ui, TanStack Query, React Router, Recharts (via shadcn chart), socket.io-client, Vitest + React Testing Library

## Structure

```
packages/shared/src/index.ts      schemas, types, socket event maps
apps/server/src/market/           stock catalog, random walk, MarketDataProvider + MockMarketProvider
apps/server/src/watchlist/        WatchlistRepo interface + in-memory implementation
apps/server/src/http/             createApp, routes, error handling
apps/server/src/socket/           price stream (socket.io rooms)
apps/server/src/index.ts          wiring + startup
apps/web/src/lib/                 api client, socket client
apps/web/src/hooks/               use-live-prices
apps/web/src/features/<feature>/  stocks, watchlist, stock-detail
```

## Commands

```
pnpm dev          # server :4000 + web :5173 (Vite proxies /api and /socket.io)
pnpm test         # all tests
pnpm typecheck    # all packages
pnpm build
pnpm --filter @mini-trader/<pkg> exec vitest run <path>   # one test file/folder
```

## Decisions & overrides

Use:
- **Zod** for all validation, shared between client and server (not Joi or express-validator).
- **TanStack Query** for server state. Socket ticks are written into the Query cache.
- **URL params / useState** for UI state (selected tab, chart range).
- A tiny console-based logger on the server.
- Interfaces at the seams: `MarketDataProvider`, `WatchlistRepo`. Swap implementations, not callers.

Do NOT add:
- Next.js, NestJS, Zustand/Redux, Passport/auth, Redis, Bull/queues, PM2, Pino, rate limiting,
  circuit breakers, databases, Docker, CI. They are deliberate non-goals for this scope.
- Real market APIs. Data is mocked by `MockMarketProvider` and must behave like a live feed.

Domain rules:
- Single demo user; the watchlist is in memory and resets when the server restarts.
- Timestamps are epoch milliseconds.
- History is deterministic per (symbol, range); its last point equals the live price.
- Prices tick every `TICK_MS` (default 2000); about half the stocks move per tick, in small steps.
- API errors are always `{ error: { code, message } }`; never send stack traces.

## Conventions

- Function components, one component per file, files under ~300 lines.
- Accessible by default: real `<button>`/`<a>`, labels on icon buttons, visible focus, loading/error/empty states.
- Theme tokens live in `apps/web/src/index.css` (Sarwa-inspired palette); don't hard-code colours in components.
- Tests cover behaviour (server logic, API contract, socket, live-price hook), not implementation details.
- No `any`; prefer `unknown` + Zod parsing at boundaries.

## Workflow

- One plan task = one Conventional Commit: `<type>(<scope>): <summary>`, scopes `shared|server|web|docs`.
- Run the task's `validateCommand` before committing. Stage new files before reviewing a diff.
- Commit once per task after it validates (agreed with the owner); never push.
