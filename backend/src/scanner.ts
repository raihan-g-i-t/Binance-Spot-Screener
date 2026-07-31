import { getUsdtSpotSymbols, getKlines } from "./binance.js";
import { scoreTimeframe } from "./scoring.js";
import { combineTimeframes } from "./multiTimeframe.js";
import { TIMEFRAMES } from "./types.js";
import type { CoinResult, ScanProgress, Timeframe, TimeframeScore } from "./types.js";

const CANDLE_LIMIT = 250; // enough history for EMA200 on the 1h/4h/1d timeframes

export async function runScan(
  onProgress: (progress: ScanProgress) => void
): Promise<CoinResult[]> {
  const symbols = await getUsdtSpotSymbols();
  const total = symbols.length;
  let completed = 0;

  const results: CoinResult[] = [];

  // Symbols are processed with modest parallelism; the shared rate limiter inside
  // binance.ts caps actual outbound request concurrency/weight regardless of this number.
  const SYMBOL_BATCH = 15;
  for (let i = 0; i < symbols.length; i += SYMBOL_BATCH) {
    const batch = symbols.slice(i, i + SYMBOL_BATCH);
    const batchResults = await Promise.all(
      batch.map(async ({ symbol, baseAsset }) => {
        try {
          const timeframeScores = await Promise.all(
            TIMEFRAMES.map(async (tf) => {
              const candles = await getKlines(symbol, tf, CANDLE_LIMIT);
              return scoreTimeframe(tf, candles);
            })
          );

          const timeframes = Object.fromEntries(
            timeframeScores.map((ts) => [ts.timeframe, ts])
          ) as Record<Timeframe, TimeframeScore>;

          const { weightedScore, confirmed } = combineTimeframes(timeframes);

          const result: CoinResult = {
            symbol,
            baseAsset,
            weightedScore,
            confirmed,
            timeframes,
          };
          return result;
        } catch (err) {
          console.error(`Failed to score ${symbol}:`, (err as Error).message);
          return null;
        } finally {
          completed += 1;
          onProgress({ completed, total, symbol });
        }
      })
    );

    for (const r of batchResults) {
      if (r) results.push(r);
    }
  }

  results.sort((a, b) => b.weightedScore - a.weightedScore);
  return results;
}
