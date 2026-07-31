import "./App.css";
import { useScan } from "./useScan";
import { ProgressBar } from "./components/ProgressBar";
import { ResultsTable } from "./components/ResultsTable";

function App() {
  const { status, progress, results, error, startScan } = useScan();
  const isRunning = status === "running";

  return (
    <>
      <header className="app-header">
        <div>
          <h1 className="app-title">Binance Spot Screener</h1>
          <p className="app-subtitle">
            Ranks every USDT spot pair by a weighted RSI / MACD / EMA / Bollinger /
            Stochastic / volume score, confirmed across 1h, 4h and 1d.
          </p>
        </div>
        <button className="scan-button" onClick={startScan} disabled={isRunning}>
          {isRunning ? "Scanning…" : "Run Scan"}
        </button>
      </header>

      {isRunning && <ProgressBar progress={progress} />}
      {status === "error" && error && <div className="error-banner">{error}</div>}

      <ResultsTable results={results} />
    </>
  );
}

export default App;
