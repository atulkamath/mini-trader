# Plan: Mini Trader — take-home (lean, 10 commits)

**Mode:** REDUCTION · **Review:** end (one pass by express- and react-vite-tailwind-engineer-reviewer in TASK-010) · **Created:** 2026-12-16

## Overview

A small trading app that runs locally with `pnpm install && pnpm dev`. Brief requirements: live stock list over a socket, detail page with live price and 1D/1W/1M/1Y chart, starrable watchlist. pnpm monorepo: apps/server (Express 5 + socket.io + Zod), apps/web (Vite + React + TS + Tailwind + shadcn/ui + TanStack Query + Recharts + React Router), packages/shared (Zod schemas used by both — not required by the brief; our answer to 'code a team will keep building on'). Market data is mocked behind a provider interface. Sarwa-inspired theme. One task = one commit, so the git history shows how it was built.

## Scope Challenge

- **Existing:** Only AI setup (.claude/, .agents/, a 603-line AGENTS.md concatenating six generic agent prompts, lock files). No code, no git repo.
- **Reuse:** Installed agents react-vite-tailwind-engineer and express-senior-engineer (+ reviewers).
- **New:** Everything under apps/ and packages/, workspace config, README.

## Prerequisites

- Node >= 22 and pnpm >= 10 (verified: node v23.11.0, pnpm 10.20.0); git 2.47.1.
- Network access for pnpm install and the shadcn CLI (TASK-006).

## Non-Goals

- Auth / multiple users — one demo user; README explains how userId would key the watchlist.
- Database — watchlist is in-memory behind a WatchlistRepo interface; resets on server restart.
- Real market API — MockMarketProvider behind MarketDataProvider; a real adapter is described, not built.
- Trading (orders, portfolio), search, dark mode, e2e tests, CI, deploy, rate limiting.
- Zustand — TanStack Query holds server state; URL + useState hold UI state.
- Sarwa logo, name or licensed fonts — colours only.

## Contracts

- **Shared types (packages/shared/src/index.ts):** Zod schemas + z.infer types. Symbol ^[A-Z]{1,5}$. Stock {symbol, name, price, change, changePercent, updatedAt}. PriceTick {symbol, price, change, changePercent, ts}. Range '1D'|'1W'|'1M'|'1Y'. HistoryPoint {t, price}. History {symbol, range, points}. Watchlist {symbols: string[]}. ApiError {error: {code, message}}. Socket maps: client->server subscribe(symbols[]), unsubscribe(symbols[]); server->client 'price:update'(PriceTick). All timestamps are epoch milliseconds.
- **REST API:** GET /api/stocks -> Stock[]. GET /api/stocks/:symbol -> Stock | 404. GET /api/stocks/:symbol/history?range=1D (default) -> History | 400 bad range | 404. GET /api/watchlist -> Watchlist. PUT /api/watchlist/:symbol and DELETE /api/watchlist/:symbol -> Watchlist (both idempotent; PUT unknown symbol -> 404). Errors are always {error:{code,message}}, never stack traces.
- **Socket:** socket.io, same origin via Vite proxy in dev. subscribe joins room price:<SYMBOL> and immediately sends the current tick; server emits price:update to each room every tick (TICK_MS, default 2000 ms). Unknown or malformed symbols are ignored.
- **Mock market:** 15 stocks with base price + volatility; random walk every TICK_MS (default 2 s); each tick about half the stocks move, by small realistic steps (~0.04% x volatility), so the list feels calm, not jittery. change/changePercent are vs the day's open (set when the server starts). History is deterministic per (symbol, range); its last point equals the current price, and the 1D series starts at the open price so header colour and chart colour agree. Points: 1D 288 (5 min), 1W 168 (1 h), 1M 180 (4 h), 1Y 365 (1 day). On 1D the client updates the last point with live ticks rather than appending forever.
- **Versions:** pnpm catalog in pnpm-workspace.yaml pins one version each of zod, typescript, vitest so every package shares them (avoids ZodError instanceof mismatches). Express 5.
- **Theme:** Tokens in apps/web/src/index.css: primary #07351A, foreground #0A140A, background #F8F9F9, star/accent #FFB932, gain #106E37, loss #B42318, border #E6E7E6, muted surface #F5F9F3, muted text #848984. Fonts via @fontsource: Figtree (UI, close to Sarwa's Soleil), Instrument Serif (logo + big price, close to their serif display). Tabular numbers for prices.
- **Commits:** One Conventional Commit per task, made after the task's validateCommand passes and the owner has read it: `<type>(<scope>): <summary>`. New files are staged before committing.

## Existing Code Leverage

- AGENTS.md is replaced in TASK-001; the original agent prompts remain in .claude/agents/ and .agents/agents/ and are explicitly overridden by the new AGENTS.md.
- Reviewer agents run once in TASK-010.

## Tasks

### TASK-001: Git + project rules (starting point)

git init; .gitignore (node_modules, dist, .env*, .claude/settings.local.json, .DS_Store); replace AGENTS.md with a short project file (stack, folder map, commands, conventions) that explicitly overrides the generic agent prompts: Zod (not Joi/express-validator), no Passport/Redis/Bull/PM2/Pino/rate limiting, no Next.js, no Zustand, single demo user. CLAUDE.md points to AGENTS.md. Commit the AI setup + this plan together.

**Type:** chore · **Priority:** P0 · **Effort:** S · **Agent:** `general-purpose` · **Review:** end

**Depends on:** —

**Acceptance Criteria:**

- [ ] AGENTS.md is under 100 lines and contains no 'Do not modify code' / Next.js rules.
- [ ] .claude/settings.local.json is git-ignored (git check-ignore succeeds).

**writeScope:** `.gitignore`, `AGENTS.md`, `CLAUDE.md`

**validateCommand:** `git rev-parse --git-dir && git check-ignore -q .claude/settings.local.json && test $(wc -l < AGENTS.md) -lt 100`

**Commit:** `chore: AI setup, project rules and build plan`

### TASK-002: Workspace + shared types

Root package.json (scripts: dev runs server + web in parallel, build, test, typecheck), pnpm-workspace.yaml with catalog (zod, typescript, vitest), tsconfig.base.json (strict, noUncheckedIndexedAccess). packages/shared with the schemas from the Shared types contract and a small test.

**Type:** chore · **Priority:** P0 · **Effort:** S · **Agent:** `express-senior-engineer` · **Review:** end

**Depends on:** TASK-001

**Acceptance Criteria:**

- [ ] RangeSchema accepts exactly 1D/1W/1M/1Y and rejects '5Y'; SymbolSchema rejects 'aapl'.
- [ ] pnpm install and the shared package's typecheck + test pass.

**writeScope:** `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `packages/shared/**`

**validateCommand:** `pnpm install && pnpm --filter @mini-trader/shared test && pnpm --filter @mini-trader/shared typecheck`

**Commit:** `chore: pnpm workspace and shared zod types`

### TASK-003: Server scaffold + mock market provider

apps/server package (express 5, socket.io, zod, cors; dev: tsx, vitest, supertest, socket.io-client). src/market/: stock-catalog.ts (15 stocks), random-walk.ts (seeded PRNG + price step), market-provider.ts (interface: listStocks, getStock, getHistory, onTick, start, stop), mock-market-provider.ts implementing the Mock market contract. Tests with fake timers.

**Type:** feature · **Priority:** P0 · **Effort:** M · **Agent:** `express-senior-engineer` · **Review:** end

**Depends on:** TASK-002

**Acceptance Criteria:**

- [ ] Advancing fake timers by 3 ticks updates listStocks to the latest prices and notifies listeners; untouched stocks keep their price; prices stay > 0.
- [ ] getHistory('AAPL','1D') has 288 points, first = open price, last = current price, and is identical across two calls; unknown symbol returns undefined.

**writeScope:** `apps/server/package.json`, `apps/server/tsconfig.json`, `apps/server/src/market/**`

**validateCommand:** `pnpm install && pnpm --filter @mini-trader/server exec vitest run src/market`

**Commit:** `feat(server): mock market provider with live ticks and history`

### TASK-004: REST API + server entry

src/watchlist/watchlist-repo.ts (interface + in-memory implementation, single demo user). src/http/app.ts: createApp({provider, watchlist}) with cors, json, the routes from the REST API contract, 404 + error handler (Zod -> 400, HttpError -> status, else 500 generic). src/index.ts: create provider + repo + app, listen on PORT (default 4000), start provider. Supertest tests.

**Type:** feature · **Priority:** P1 · **Effort:** M · **Agent:** `express-senior-engineer` · **Review:** end

**Depends on:** TASK-003

**Acceptance Criteria:**

- [ ] GET /api/stocks returns 15 valid stocks; history with range=1W returns 168 points; PUT then GET /api/watchlist shows the symbol, and PUT twice doesn't duplicate it.
- [ ] range=5Y -> 400, unknown symbol -> 404, both with {error:{code,message}} and no stack trace.

**writeScope:** `apps/server/src/watchlist/**`, `apps/server/src/http/**`, `apps/server/src/index.ts`

**validateCommand:** `pnpm --filter @mini-trader/server exec vitest run src/http && pnpm --filter @mini-trader/server typecheck`

**Commit:** `feat(server): REST API for stocks, history and watchlist`

### TASK-005: Socket.io live prices

src/socket/price-stream.ts: attach socket.io to the http server, handle subscribe/unsubscribe per the Socket contract, forward provider ticks to rooms. Wire into src/index.ts; stop the provider and close sockets on Ctrl-C. One integration test with socket.io-client.

**Type:** feature · **Priority:** P1 · **Effort:** S · **Agent:** `express-senior-engineer` · **Review:** end

**Depends on:** TASK-004

**Acceptance Criteria:**

- [ ] A client subscribed to ['AAPL'] gets an immediate tick, then price:update only for AAPL; after unsubscribe it gets none.
- [ ] A malformed payload (e.g. 'AAPL' instead of an array) is ignored and the server keeps running.

**writeScope:** `apps/server/src/socket/**`, `apps/server/src/index.ts`

**validateCommand:** `pnpm --filter @mini-trader/server exec vitest run src/socket`

**Commit:** `feat(server): live prices over socket.io rooms`

### TASK-006: Web scaffold, theme and data plumbing

Vite react-ts app in apps/web (non-interactive CLI), Tailwind v4, shadcn init + button, card, tabs, badge, skeleton, sonner, chart. Vite proxy /api and /socket.io (ws) -> :4000; @ alias. Theme tokens + fonts from the Theme contract. src/lib/api.ts (typed fetch helpers parsing responses with shared schemas; throws on error), src/lib/socket.ts (one typed socket client), main.tsx with QueryClientProvider + Toaster + React Router (layout with header, '/', '/stocks/:symbol', not-found, route errorElement with Retry). Placeholder pages until TASK-007/009.

**Type:** chore · **Priority:** P0 · **Effort:** M · **Agent:** `react-vite-tailwind-engineer` · **Review:** end

**Depends on:** TASK-002

**Acceptance Criteria:**

- [ ] pnpm --filter @mini-trader/web build succeeds with no warnings and the primary button renders #07351A.
- [ ] Unknown route shows the not-found view with a link home.

**writeScope:** `apps/web/**`

**validateCommand:** `pnpm install && pnpm --filter @mini-trader/web build`

**Commit:** `chore(web): vite, tailwind, shadcn with sarwa-inspired theme`

### TASK-007: Live stock list

src/hooks/use-live-prices.ts: subscribes to symbols, writes each tick into the TanStack Query cache (['stocks'] item and ['stock', symbol]), unsubscribes on unmount, re-subscribes on reconnect; subscriptions are reference-counted in socket.ts so two components can share a symbol. src/features/stocks/stock-list-page.tsx + stock-row.tsx: name, symbol, live price, coloured change %, link to detail, loading skeleton and error with retry. One hook test.

**Type:** feature · **Priority:** P1 · **Effort:** M · **Agent:** `react-vite-tailwind-engineer` · **Review:** end

**Depends on:** TASK-005, TASK-006

**Acceptance Criteria:**

- [ ] With `pnpm dev`, prices on the list visibly update every couple of seconds.
- [ ] Hook test: a tick for AAPL updates only AAPL in the cache; unmount emits unsubscribe.

**writeScope:** `apps/web/src/hooks/**`, `apps/web/src/lib/socket.ts`, `apps/web/src/features/stocks/**`, `apps/web/src/main.tsx`

**validateCommand:** `pnpm --filter @mini-trader/web exec vitest run src/hooks && pnpm --filter @mini-trader/web build`

**Commit:** `feat(web): stock list with live prices`

### TASK-008: Watchlist star + tab

src/features/watchlist/use-watchlist.ts: query ['watchlist'] + toggle mutation with optimistic update and rollback + toast on error. watchlist-toggle.tsx: button with aria-pressed and aria-label, amber star. Add All / Watchlist tabs (?tab=watchlist) to the list page with an empty state.

**Type:** feature · **Priority:** P1 · **Effort:** S · **Agent:** `react-vite-tailwind-engineer` · **Review:** end

**Depends on:** TASK-007

**Acceptance Criteria:**

- [ ] Starring flips instantly, survives a page reload, and appears under the Watchlist tab.
- [ ] If the request fails (server stopped) the star reverts and a toast explains it.

**writeScope:** `apps/web/src/features/watchlist/**`, `apps/web/src/features/stocks/**`

**validateCommand:** `pnpm --filter @mini-trader/web build`

**Commit:** `feat(web): watchlist star with optimistic updates`

### TASK-009: Stock detail + range chart

src/features/stock-detail/: price-chart.tsx (shadcn chart + Recharts area, gain/loss colour by first vs last point, hover tooltip with crosshair showing price + time, time format per range, aria-label summary), stock-detail-page.tsx (name, live price, change, star, back link, 1D/1W/1M/1Y tabs synced to ?range=, keeps previous chart while loading, live ticks update the last 1D point, 'Stock not found' for unknown symbols). Replace the placeholder route.

**Type:** feature · **Priority:** P1 · **Effort:** M · **Agent:** `react-vite-tailwind-engineer` · **Review:** end

**Depends on:** TASK-008

**Acceptance Criteria:**

- [ ] Switching ranges updates the URL and the chart; header price ticks live; hovering the chart shows price and time for that point.
- [ ] /stocks/ZZZZ shows 'Stock not found' with a link back.

**writeScope:** `apps/web/src/features/stock-detail/**`, `apps/web/src/main.tsx`

**validateCommand:** `pnpm --filter @mini-trader/web build`

**Commit:** `feat(web): stock detail with live price and range chart`

### TASK-010: Review, verify, README

Run express-senior-engineer-reviewer and react-vite-tailwind-engineer-reviewer once over the whole repo, with AGENTS.md overrides as context; fix real defects only. Run root typecheck, test, build; click through the app. Write README.md (quick start, architecture sketch, decisions and trade-offs, what's next, known limitations) and docs/ai-workflow.md (agents, skills, plan -> founder review -> streamline -> build -> review loop, where the AI was overruled and why).

**Type:** docs · **Priority:** P2 · **Effort:** M · **Agent:** `general-purpose` · **Review:** end

**Depends on:** TASK-009

**Acceptance Criteria:**

- [ ] pnpm typecheck && pnpm test && pnpm build all pass at the root.
- [ ] A fresh clone started using only the README's commands shows live prices.

**writeScope:** `README.md`, `docs/ai-workflow.md`, `defect fixes in files owned by earlier tasks`

**validateCommand:** `pnpm typecheck && pnpm test && pnpm build`

**Commit:** `docs: README with decisions and AI workflow`

## Failure Modes

| Risk | Mitigation |
|---|---|
| Header and chart disagree on up/down | 1D history starts at the open price and ends at the current price (TASK-003). |
| Star out of sync after a failed request | Optimistic update with rollback and refetch (TASK-008). |
| Two components sharing a symbol unsubscribe each other | Reference-counted subscriptions in socket.ts (TASK-007). |
| Watchlist lost on server restart | Accepted; documented with the DB swap path (TASK-010). |

## Ship Cut

- **After TASK-005:** Backend complete and tested; demo with curl.
- **After TASK-008:** Live list + watchlist work in the browser.
- **After TASK-009:** All three features in the brief done.
- **After TASK-010:** Submittable.

## Test Coverage Map

| Area | Tests | Task |
|---|---|---|
| Shared schemas | `packages/shared` | TASK-002 |
| Price model + mock provider | `apps/server/src/market` | TASK-003 |
| REST API | `apps/server/src/http` | TASK-004 |
| Socket stream | `apps/server/src/socket` | TASK-005 |
| Live price cache hook | `apps/web/src/hooks` | TASK-007 |
| UI flows | `manual browser check` | TASK-010 |

## Execution Summary

- **Tasks:** 10
- **Critical path (9):** TASK-001 → TASK-002 → TASK-003 → TASK-004 → TASK-005 → TASK-007 → TASK-008 → TASK-009 → TASK-010
- **Parallel layers:**

  - Layer 0: TASK-001
  - Layer 1: TASK-002
  - Layer 2: TASK-003, TASK-006
  - Layer 3: TASK-004
  - Layer 4: TASK-005
  - Layer 5: TASK-007
  - Layer 6: TASK-008
  - Layer 7: TASK-009
  - Layer 8: TASK-010

## Task Dependencies

```mermaid
graph TD
  TASK001[TASK-001] --> TASK002[TASK-002]
  TASK002[TASK-002] --> TASK003[TASK-003]
  TASK003[TASK-003] --> TASK004[TASK-004]
  TASK004[TASK-004] --> TASK005[TASK-005]
  TASK002[TASK-002] --> TASK006[TASK-006]
  TASK005[TASK-005] --> TASK007[TASK-007]
  TASK006[TASK-006] --> TASK007[TASK-007]
  TASK007[TASK-007] --> TASK008[TASK-008]
  TASK008[TASK-008] --> TASK009[TASK-009]
  TASK009[TASK-009] --> TASK010[TASK-010]
```
