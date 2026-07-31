import { Fragment, useMemo, useState } from "react";
import type { CoinResult, Timeframe } from "../types";
import { ScoreCell } from "./ScoreCell";
import { ConfirmedBadge } from "./ConfirmedBadge";
import { CoinDetailRow } from "./CoinDetailRow";

type SortKey = "weightedScore" | "1h" | "4h" | "1d" | "symbol";

const COLUMN_COUNT = 6;

function scoreFor(coin: CoinResult, key: SortKey): number {
  if (key === "weightedScore") return coin.weightedScore;
  if (key === "symbol") return 0;
  return coin.timeframes[key as Timeframe].score;
}

export function ResultsTable({ results }: { results: CoinResult[] }) {
  const [minScore, setMinScore] = useState<string>("");
  const [confirmedOnly, setConfirmedOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("weightedScore");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const min = minScore === "" ? -Infinity : parseFloat(minScore);
    return results.filter(
      (c) => c.weightedScore >= min && (!confirmedOnly || c.confirmed)
    );
  }, [results, minScore, confirmedOnly]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sortKey === "symbol") {
      copy.sort((a, b) => sortDir * a.symbol.localeCompare(b.symbol));
    } else {
      copy.sort((a, b) => sortDir * (scoreFor(a, sortKey) - scoreFor(b, sortKey)));
    }
    return copy;
  }, [filtered, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === -1 ? 1 : -1));
    } else {
      setSortKey(key);
      setSortDir(-1);
    }
  }

  function toggleExpand(symbol: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(symbol)) next.delete(symbol);
      else next.add(symbol);
      return next;
    });
  }

  function headerProps(key: SortKey) {
    return {
      className: key === sortKey ? "sorted" : undefined,
      onClick: () => toggleSort(key),
    };
  }

  if (results.length === 0) {
    return <div className="empty-state">No results yet — run a scan to see ranked coins.</div>;
  }

  return (
    <>
      <div className="filter-row">
        <label className="filter-field">
          Min composite score
          <input
            type="number"
            step="0.05"
            value={minScore}
            onChange={(e) => setMinScore(e.target.value)}
            placeholder="-1.5"
          />
        </label>
        <label className="filter-field">
          <input
            type="checkbox"
            checked={confirmedOnly}
            onChange={(e) => setConfirmedOnly(e.target.checked)}
          />
          Confirmed only (1h/4h/1d agree)
        </label>
        <span className="result-count">
          {sorted.length} of {results.length} pairs
        </span>
      </div>

      <div className="legend">
        <span>
          <span className="legend-swatch" style={{ background: "var(--diverging-pos)" }} />
          Bullish
        </span>
        <span>
          <span className="legend-swatch" style={{ background: "var(--diverging-mid)" }} />
          Neutral
        </span>
        <span>
          <span className="legend-swatch" style={{ background: "var(--diverging-neg)" }} />
          Bearish
        </span>
      </div>

      <div className="results-table-wrap">
        <table className="results-table">
          <thead>
            <tr>
              <th></th>
              <th {...headerProps("symbol")}>Symbol</th>
              <th {...headerProps("weightedScore")}>Composite</th>
              <th {...headerProps("1h")}>1h</th>
              <th {...headerProps("4h")}>4h</th>
              <th {...headerProps("1d")}>1d</th>
              <th>Confirmed</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((coin) => (
              <Fragment key={coin.symbol}>
                <tr>
                  <td>
                    <button
                      className="expand-toggle"
                      onClick={() => toggleExpand(coin.symbol)}
                      aria-expanded={expanded.has(coin.symbol)}
                      aria-label={`Toggle indicator detail for ${coin.symbol}`}
                    >
                      {expanded.has(coin.symbol) ? "▾" : "▸"}
                    </button>
                  </td>
                  <td className="symbol-cell">
                    {coin.baseAsset}
                    <span className="base-asset">/USDT</span>
                  </td>
                  <td>
                    <ScoreCell score={coin.weightedScore} />
                  </td>
                  <td>
                    <ScoreCell score={coin.timeframes["1h"].score} />
                  </td>
                  <td>
                    <ScoreCell score={coin.timeframes["4h"].score} />
                  </td>
                  <td>
                    <ScoreCell score={coin.timeframes["1d"].score} />
                  </td>
                  <td>
                    <ConfirmedBadge confirmed={coin.confirmed} />
                  </td>
                </tr>
                {expanded.has(coin.symbol) && (
                  <CoinDetailRow coin={coin} colSpan={COLUMN_COUNT + 1} />
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
