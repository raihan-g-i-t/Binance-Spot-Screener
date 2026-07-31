import { RSI, MACD, EMA, BollingerBands, Stochastic, ADX, OBV, SMA } from "technicalindicators";
import type { Candle, IndicatorSnapshot } from "./types.js";

function last<T>(arr: T[]): T | null {
  return arr.length ? arr[arr.length - 1] : null;
}

// technicalindicators can emit NaN (e.g. ADX on a flat/no-range price series) instead of
// throwing or omitting the value. NaN survives `?? null` checks (it isn't nullish) and then
// poisons every downstream calculation, and JSON.stringify silently turns it into `null` on
// the wire — so every raw indicator read is funneled through this to fail closed instead.
function finite(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function computeIndicatorSnapshot(candles: Candle[]): IndicatorSnapshot {
  const close = candles.map((c) => c.close);
  const high = candles.map((c) => c.high);
  const low = candles.map((c) => c.low);
  const volume = candles.map((c) => c.volume);

  const rsiValues = RSI.calculate({ values: close, period: 14 });
  const rsi = finite(last(rsiValues));

  const macdValues = MACD.calculate({
    values: close,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    SimpleMAOscillator: false,
    SimpleMASignal: false,
  });
  const macdLast = last(macdValues);
  const macdPrev = macdValues.length > 1 ? macdValues[macdValues.length - 2] : null;
  const macdHistogram = finite(macdLast?.histogram);
  const macdPrevHistogram = finite(macdPrev?.histogram);
  const macdBullishCross =
    macdHistogram != null && macdPrevHistogram != null
      ? macdPrevHistogram <= 0 && macdHistogram > 0
      : null;
  const macdBearishCross =
    macdHistogram != null && macdPrevHistogram != null
      ? macdPrevHistogram >= 0 && macdHistogram < 0
      : null;

  const ema20 = finite(last(EMA.calculate({ values: close, period: 20 })));
  const ema50 = finite(last(EMA.calculate({ values: close, period: 50 })));
  const ema200 = finite(last(EMA.calculate({ values: close, period: 200 })));
  const lastClose = finite(last(close));

  let emaAlignment: number | null = null;
  if (ema20 != null && ema50 != null && ema200 != null && lastClose != null) {
    // Score how many of the 4 bullish orderings hold: price>ema20>ema50>ema200
    const checks = [
      lastClose > ema20,
      ema20 > ema50,
      ema50 > ema200,
      lastClose > ema200,
    ];
    const bullishCount = checks.filter(Boolean).length;
    emaAlignment = (bullishCount / checks.length) * 2 - 1; // maps 0..4 -> -1..1
  }

  const bb = last(BollingerBands.calculate({ values: close, period: 20, stdDev: 2 }));
  let bbPercent: number | null = null;
  if (bb && lastClose != null && bb.upper !== bb.lower) {
    bbPercent = finite((lastClose - bb.lower) / (bb.upper - bb.lower)); // 0..1
  }

  const stoch = last(Stochastic.calculate({ high, low, close, period: 14, signalPeriod: 3 }));
  const stochK = finite(stoch?.k);
  const stochD = finite(stoch?.d);

  const adxValues = ADX.calculate({ high, low, close, period: 14 });
  const adx = finite(last(adxValues)?.adx);

  const obvValues = OBV.calculate({ close, volume });
  let obvSlope: number | null = null;
  if (obvValues.length >= 6) {
    const recent = obvValues.slice(-6);
    const first = recent[0];
    const lastObv = recent[recent.length - 1];
    const spread = Math.max(...obvValues.slice(-50).map(Math.abs), 1);
    obvSlope = finite(Math.max(-1, Math.min(1, (lastObv - first) / spread)));
  }

  const volSma = finite(last(SMA.calculate({ values: volume, period: 20 })));
  const lastVolume = finite(last(volume));
  const volumeRatio =
    volSma && volSma > 0 && lastVolume != null ? finite(lastVolume / volSma) : null;

  const macdHistogramPercent =
    macdHistogram != null && lastClose ? finite(macdHistogram / lastClose) : null;

  return {
    rsi,
    macdHistogram,
    macdHistogramPercent,
    macdBullishCross,
    macdBearishCross,
    emaAlignment,
    bbPercent,
    stochK,
    stochD,
    adx,
    obvSlope,
    volumeRatio,
  };
}
