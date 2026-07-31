export type Timeframe = "1h" | "4h" | "1d";

export const TIMEFRAMES: Timeframe[] = ["1h", "4h", "1d"];

export interface Candle {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  closeTime: number;
}

export interface IndicatorSnapshot {
  rsi: number | null;
  macdHistogram: number | null;
  macdHistogramPercent: number | null; // histogram normalized by price
  macdBullishCross: boolean | null;
  macdBearishCross: boolean | null;
  emaAlignment: number | null; // -1..1
  bbPercent: number | null; // position within bands, 0..1
  stochK: number | null;
  stochD: number | null;
  adx: number | null;
  obvSlope: number | null;
  volumeRatio: number | null; // current volume vs SMA20 volume
}

export interface TimeframeScore {
  timeframe: Timeframe;
  score: number; // weighted composite, roughly -1..1 (can exceed slightly after ADX multiplier)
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
