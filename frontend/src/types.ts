export type Timeframe = "1h" | "4h" | "1d";

export interface IndicatorSnapshot {
  rsi: number | null;
  macdHistogram: number | null;
  macdHistogramPercent: number | null;
  macdBullishCross: boolean | null;
  macdBearishCross: boolean | null;
  emaAlignment: number | null;
  bbPercent: number | null;
  stochK: number | null;
  stochD: number | null;
  adx: number | null;
  obvSlope: number | null;
  volumeRatio: number | null;
}

export interface TimeframeScore {
  timeframe: Timeframe;
  score: number;
  indicators: IndicatorSnapshot;
}

export interface CoinResult {
  symbol: string;
  baseAsset: string;
  weightedScore: number;
  confirmed: boolean;
  timeframes: Record<Timeframe, TimeframeScore>;
}

export interface ScanProgress {
  completed: number;
  total: number;
  symbol: string;
}
