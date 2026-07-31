import { computeIndicatorSnapshot } from "./indicators.js";
import type { Candle, IndicatorSnapshot, TimeframeScore, Timeframe } from "./types.js";

// Weights are exported so they can be retuned without touching the scoring logic.
// They apply to additive subscores; ADX is handled separately as a confidence
// multiplier on the combined additive score rather than an additive term itself.
export const WEIGHTS = {
  rsi: 0.15,
  macd: 0.2,
  emaAlignment: 0.2,
  bollinger: 0.1,
  stochastic: 0.1,
  volume: 0.15,
};

function clamp(value: number, min = -1, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

function rsiScore(rsi: number | null): number {
  if (rsi == null) return 0;
  return clamp((50 - rsi) / 50);
}

function macdScore(indicators: IndicatorSnapshot): number {
  const { macdHistogramPercent, macdBullishCross, macdBearishCross } = indicators;
  let score = macdHistogramPercent != null ? clamp(macdHistogramPercent * 500) : 0;
  if (macdBullishCross) score = clamp(score + 0.3);
  if (macdBearishCross) score = clamp(score - 0.3);
  return score;
}

function bollingerScore(bbPercent: number | null): number {
  if (bbPercent == null) return 0;
  // Price near the lower band (bbPercent near 0) => bullish mean-reversion signal.
  // Price near the upper band (bbPercent near 1) => bearish.
  return clamp((0.5 - bbPercent) * 2);
}

function stochasticScore(stochK: number | null, stochD: number | null): number {
  if (stochK == null || stochD == null) return 0;
  let score = 0;
  if (stochK < 20 && stochK > stochD) score = 0.8; // oversold + turning up
  else if (stochK > 80 && stochK < stochD) score = -0.8; // overbought + turning down
  else score = clamp((50 - stochK) / 50) * 0.4; // mild lean otherwise
  return clamp(score);
}

function volumeScore(indicators: IndicatorSnapshot): number {
  const { obvSlope, volumeRatio } = indicators;
  const obvComponent = obvSlope ?? 0;
  const spikeComponent = volumeRatio != null ? clamp((volumeRatio - 1) / 2) : 0;
  // OBV direction matters most; a volume spike amplifies whatever OBV is already saying.
  return clamp(obvComponent * 0.7 + Math.sign(obvComponent || 1) * spikeComponent * 0.3);
}

function adxMultiplier(adx: number | null): number {
  if (adx == null) return 1;
  // ADX < 20: weak/no trend, dampen the signal. ADX > 40: strong trend, amplify it.
  return clamp(0.5 + adx / 40, 0.5, 1.5);
}

export function scoreTimeframe(timeframe: Timeframe, candles: Candle[]): TimeframeScore {
  const indicators = computeIndicatorSnapshot(candles);

  const additive =
    WEIGHTS.rsi * rsiScore(indicators.rsi) +
    WEIGHTS.macd * macdScore(indicators) +
    WEIGHTS.emaAlignment * (indicators.emaAlignment ?? 0) +
    WEIGHTS.bollinger * bollingerScore(indicators.bbPercent) +
    WEIGHTS.stochastic * stochasticScore(indicators.stochK, indicators.stochD) +
    WEIGHTS.volume * volumeScore(indicators);

  const rawScore = additive * adxMultiplier(indicators.adx);
  const score = Number.isFinite(rawScore) ? clamp(rawScore, -1.5, 1.5) : 0;

  return { timeframe, score, indicators };
}
