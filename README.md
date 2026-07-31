# Binance Spot Screener

A web app that scans every Binance **USDT spot pair**, scores each one with a
weighted combination of technical indicators across three timeframes, and shows
a ranked "most bullish / most bearish" dashboard in the browser.

It only reads Binance's public market-data endpoints (`exchangeInfo`, `klines`)
— no API key, account, or funds are involved.

## How it works

1. **Backend** (`backend/`) fetches all `TRADING` USDT spot symbols, then for
   each symbol pulls 1h / 4h / 1d candles and computes:
   - RSI(14), MACD(12,26,9), EMA20/50/200 alignment, Bollinger Bands(20,2),
     Stochastic(14,3,3), ADX(14), OBV, and volume vs. its 20-period average.
   - Each indicator is normalized to a `-1..1` bullish/bearish subscore, combined
     into a per-timeframe weighted score (weights in `backend/src/scoring.ts`),
     then the three timeframes are combined into one composite score (1d 50% /
     4h 30% / 1h 20%) with a `confirmed` flag when all three agree in direction.
2. The scan is **on-demand only** — opening `GET /api/scan` *is* the trigger.
   There's no scheduler/cron/websocket; the backend streams progress and the
   final ranked list back over Server-Sent Events.
3. **Frontend** (`frontend/`) is a dashboard: click "Run Scan", watch the
   progress bar, then sort/filter the resulting table by composite score,
   per-timeframe score, or "confirmed only". Click a row to expand the raw
   indicator values behind its score.

A full scan covers ~480 symbols and typically takes **1–3 minutes**, paced to
stay under Binance's public rate limit (6000 request-weight/minute per IP).

⚠️ This is a technical-indicator screener, not investment advice or a
backtested trading strategy — scores are heuristic and the weights are easy to
retune in `backend/src/scoring.ts` if you disagree with them.

## Project structure

```
backend/    Node + TypeScript + Express — fetches data, scores, streams results (SSE)
frontend/   React + TypeScript + Vite — the dashboard UI
```

## Installation

Requires **Node.js 18+** (Node 22 recommended — the backend uses the native
`fetch` API).

```bash
# from the project root
cd backend && npm install
cd ../frontend && npm install
```

## Running

Start each in its own terminal:

```bash
# terminal 1
cd backend
npm run dev        # http://localhost:4000

# terminal 2
cd frontend
npm run dev         # http://localhost:5173
```

Open **http://localhost:5173** and click **Run Scan**. The Vite dev server
proxies `/api/*` requests to the backend on port 4000 (see
`frontend/vite.config.ts`), so no CORS setup is needed in dev.

### Production build

```bash
# backend
cd backend
npm run build       # compiles to backend/dist
npm start           # runs the compiled server

# frontend
cd frontend
npm run build        # outputs static assets to frontend/dist
npm run preview      # serve the production build locally
```

For a real deployment, either serve `frontend/dist` behind the same host as the
backend (with a reverse-proxy rule for `/api`) or point the frontend at the
backend's URL directly.

## Notes on the scoring model

- Weights and thresholds are plain exported constants (`backend/src/scoring.ts`,
  `backend/src/multiTimeframe.ts`) — tune them without touching the fetching or
  streaming logic.
- Every indicator read is funneled through a `finite()` guard before it can
  reach the score: some indicators (notably ADX on a flat/no-range price
  series) can return `NaN`, which `JSON.stringify` silently turns into `null`
  on the wire if left unguarded.
- Network-level fetch failures to Binance are retried with backoff (separate
  from the 429/418 rate-limit backoff) so a transient blip doesn't silently
  drop a symbol — including major ones like BTC/ETH — from the results.
