import type { CoinResult, Timeframe } from "../types";

const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  "1h": "1 hour",
  "4h": "4 hour",
  "1d": "1 day",
};

function fmt(value: number | null, digits = 2): string {
  return value == null ? "—" : value.toFixed(digits);
}

export function CoinDetailRow({ coin, colSpan }: { coin: CoinResult; colSpan: number }) {
  return (
    <tr className="detail-row">
      <td colSpan={colSpan}>
        <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
          {(["1h", "4h", "1d"] as Timeframe[]).map((tf) => {
            const ts = coin.timeframes[tf];
            const ind = ts.indicators;
            return (
              <div key={tf}>
                <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 12 }}>
                  {TIMEFRAME_LABELS[tf]} · score {ts.score.toFixed(2)}
                </div>
                <div className="indicator-grid">
                  <div className="indicator-item">
                    <span className="indicator-label">RSI (14)</span>
                    <span className="indicator-value">{fmt(ind.rsi, 1)}</span>
                  </div>
                  <div className="indicator-item">
                    <span className="indicator-label">MACD hist</span>
                    <span className="indicator-value">{fmt(ind.macdHistogram, 4)}</span>
                  </div>
                  <div className="indicator-item">
                    <span className="indicator-label">EMA alignment</span>
                    <span className="indicator-value">{fmt(ind.emaAlignment)}</span>
                  </div>
                  <div className="indicator-item">
                    <span className="indicator-label">BB position</span>
                    <span className="indicator-value">{fmt(ind.bbPercent)}</span>
                  </div>
                  <div className="indicator-item">
                    <span className="indicator-label">Stoch %K / %D</span>
                    <span className="indicator-value">
                      {fmt(ind.stochK, 1)} / {fmt(ind.stochD, 1)}
                    </span>
                  </div>
                  <div className="indicator-item">
                    <span className="indicator-label">ADX (14)</span>
                    <span className="indicator-value">{fmt(ind.adx, 1)}</span>
                  </div>
                  <div className="indicator-item">
                    <span className="indicator-label">OBV slope</span>
                    <span className="indicator-value">{fmt(ind.obvSlope)}</span>
                  </div>
                  <div className="indicator-item">
                    <span className="indicator-label">Volume vs SMA20</span>
                    <span className="indicator-value">{fmt(ind.volumeRatio)}x</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </td>
    </tr>
  );
}
