function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

// Diverging bar mark: grows from a center baseline, blue for bullish (positive),
// red for bearish (negative). Magnitude blends toward the neutral gray midpoint
// so a weak signal reads as quiet, not just "smaller."
export function ScoreCell({ score, max = 1 }: { score: number; max?: number }) {
  const t = clamp(score / max, -1, 1);
  const pct = Math.abs(t) * 50; // half-track width in %
  const isPos = t > 0.02;
  const isNeg = t < -0.02;
  const color = isPos ? "var(--diverging-pos)" : isNeg ? "var(--diverging-neg)" : "var(--diverging-mid)";

  return (
    <div className="score-cell">
      <span className="score-value">{score.toFixed(2)}</span>
      <span className="score-arrow" aria-hidden="true">
        {isPos ? "▲" : isNeg ? "▼" : "–"}
      </span>
      <div className="score-bar-track" aria-hidden="true">
        <div
          className="score-bar-fill"
          style={{
            left: isPos ? "50%" : `${50 - pct}%`,
            width: `${pct}%`,
            background: color,
          }}
        />
      </div>
    </div>
  );
}
