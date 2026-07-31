import type { Timeframe, TimeframeScore } from "./types.js";

// Higher timeframes carry more weight: a 1d trend is a stronger signal than a 1h blip.
const TIMEFRAME_WEIGHTS: Record<Timeframe, number> = {
  "1d": 0.5,
  "4h": 0.3,
  "1h": 0.2,
};

const CONFIRMATION_THRESHOLD = 0.3;

export function combineTimeframes(scores: Record<Timeframe, TimeframeScore>): {
  weightedScore: number;
  confirmed: boolean;
} {
  const rawWeightedScore =
    scores["1d"].score * TIMEFRAME_WEIGHTS["1d"] +
    scores["4h"].score * TIMEFRAME_WEIGHTS["4h"] +
    scores["1h"].score * TIMEFRAME_WEIGHTS["1h"];
  const weightedScore = Number.isFinite(rawWeightedScore) ? rawWeightedScore : 0;

  const signs = (["1h", "4h", "1d"] as Timeframe[]).map((tf) => Math.sign(scores[tf].score));
  const allAgree = signs.every((s) => s === signs[0]) && signs[0] !== 0;

  const confirmed = allAgree && Math.abs(weightedScore) >= CONFIRMATION_THRESHOLD;

  return { weightedScore, confirmed };
}
