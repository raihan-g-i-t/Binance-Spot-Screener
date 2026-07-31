import type { ScanProgress } from "../types";

export function ProgressBar({ progress }: { progress: ScanProgress | null }) {
  const pct = progress && progress.total > 0 ? (progress.completed / progress.total) * 100 : 0;

  return (
    <div className="progress-wrap">
      <div className="progress-track" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="progress-label">
        {progress
          ? `Scanning ${progress.symbol}… (${progress.completed}/${progress.total})`
          : "Starting scan…"}
      </div>
    </div>
  );
}
