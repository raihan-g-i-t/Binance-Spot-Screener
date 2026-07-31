import pLimit from "p-limit";
import type { Candle, Timeframe } from "./types.js";

const BASE_URL = "https://api.binance.com";

// Binance's exchangeInfo reports a 6000 request-weight/min cap per IP (REQUEST_WEIGHT).
// klines costs weight 2 per call; exchangeInfo costs weight 20 (called rarely, cached).
// A full scan (~480 symbols x 3 timeframes x weight 2 =~ 2900) fits in one window, so this
// budget is headroom against a ban, not an expected throttle point during normal use.
const MAX_WEIGHT_PER_MINUTE = 5000;
const CONCURRENCY = 8;

const limit = pLimit(CONCURRENCY);

let usedWeight = 0;
let weightWindowStart = Date.now();

function trackWeight(headerValue: string | null) {
  const now = Date.now();
  if (now - weightWindowStart > 60_000) {
    weightWindowStart = now;
    usedWeight = 0;
  }
  const reported = headerValue ? parseInt(headerValue, 10) : NaN;
  if (!Number.isNaN(reported)) {
    usedWeight = reported;
  }
}

async function waitForWeightBudget(cost: number) {
  const now = Date.now();
  if (now - weightWindowStart > 60_000) {
    weightWindowStart = now;
    usedWeight = 0;
    return;
  }
  if (usedWeight + cost > MAX_WEIGHT_PER_MINUTE) {
    const msUntilReset = 60_000 - (now - weightWindowStart) + 250;
    await new Promise((resolve) => setTimeout(resolve, Math.max(msUntilReset, 250)));
    weightWindowStart = Date.now();
    usedWeight = 0;
  }
}

const NETWORK_RETRY_DELAYS_MS = [300, 800, 1500];

async function binanceGet(
  path: string,
  weightCost: number,
  networkRetriesLeft = NETWORK_RETRY_DELAYS_MS.length
): Promise<Response> {
  await waitForWeightBudget(weightCost);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`);
  } catch (err) {
    // Transient network errors (socket resets, DNS blips) are common under concurrency
    // and shouldn't silently drop a symbol from the scan - retry a few times before giving up.
    if (networkRetriesLeft <= 0) throw err;
    const delay = NETWORK_RETRY_DELAYS_MS[NETWORK_RETRY_DELAYS_MS.length - networkRetriesLeft];
    await new Promise((resolve) => setTimeout(resolve, delay));
    return binanceGet(path, weightCost, networkRetriesLeft - 1);
  }

  trackWeight(res.headers.get("x-mbx-used-weight-1m"));
  if (res.status === 429 || res.status === 418) {
    const retryAfter = parseInt(res.headers.get("retry-after") ?? "5", 10);
    await new Promise((resolve) => setTimeout(resolve, (retryAfter + 1) * 1000));
    return binanceGet(path, weightCost, networkRetriesLeft);
  }
  if (!res.ok) {
    throw new Error(`Binance request failed (${res.status}): ${path}`);
  }
  usedWeight += weightCost;
  return res;
}

interface ExchangeInfoSymbol {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  status: string;
  isSpotTradingAllowed: boolean;
}

interface SymbolInfo {
  symbol: string;
  baseAsset: string;
}

let symbolCache: { symbols: SymbolInfo[]; fetchedAt: number } | null = null;
const SYMBOL_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function getUsdtSpotSymbols(): Promise<SymbolInfo[]> {
  if (symbolCache && Date.now() - symbolCache.fetchedAt < SYMBOL_CACHE_TTL_MS) {
    return symbolCache.symbols;
  }
  const res = await binanceGet("/api/v3/exchangeInfo", 20);
  const data = (await res.json()) as { symbols: ExchangeInfoSymbol[] };
  const symbols = data.symbols
    .filter(
      (s) =>
        s.quoteAsset === "USDT" &&
        s.status === "TRADING" &&
        s.isSpotTradingAllowed
    )
    .map((s) => ({ symbol: s.symbol, baseAsset: s.baseAsset }));
  symbolCache = { symbols, fetchedAt: Date.now() };
  return symbols;
}

type RawKline = [
  number, // open time
  string, // open
  string, // high
  string, // low
  string, // close
  string, // volume
  number, // close time
  string, // quote asset volume
  number, // number of trades
  string, // taker buy base volume
  string, // taker buy quote volume
  string // ignore
];

export async function getKlines(
  symbol: string,
  interval: Timeframe,
  limitCount = 200
): Promise<Candle[]> {
  return limit(async () => {
    const res = await binanceGet(
      `/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limitCount}`,
      2
    );
    const raw = (await res.json()) as RawKline[];
    return raw.map((k) => ({
      openTime: k[0],
      open: parseFloat(k[1]),
      high: parseFloat(k[2]),
      low: parseFloat(k[3]),
      close: parseFloat(k[4]),
      volume: parseFloat(k[5]),
      closeTime: k[6],
    }));
  });
}
