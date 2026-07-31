import { useCallback, useRef, useState } from "react";
import type { CoinResult, ScanProgress } from "./types";

export type ScanStatus = "idle" | "running" | "done" | "error";

export function useScan() {
  const [status, setStatus] = useState<ScanStatus>("idle");
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [results, setResults] = useState<CoinResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const sourceRef = useRef<EventSource | null>(null);

  const startScan = useCallback(() => {
    sourceRef.current?.close();
    setStatus("running");
    setProgress(null);
    setResults([]);
    setError(null);

    const source = new EventSource("/api/scan");
    sourceRef.current = source;

    source.addEventListener("progress", (e) => {
      setProgress(JSON.parse((e as MessageEvent).data));
    });

    source.addEventListener("result", (e) => {
      setResults(JSON.parse((e as MessageEvent).data));
      setStatus("done");
      source.close();
    });

    // Named "scanerror" event: a scan-level failure reported by the backend
    // (distinct from EventSource's own connection-level "error" below).
    source.addEventListener("scanerror", (e) => {
      const data = (e as MessageEvent).data;
      try {
        setError(data ? JSON.parse(data).message : "Scan failed");
      } catch {
        setError("Scan failed");
      }
      setStatus("error");
      source.close();
    });

    source.onerror = () => {
      setStatus((prev) => {
        if (prev === "done" || prev === "error") return prev;
        setError("Connection to backend lost");
        return "error";
      });
      source.close();
    };
  }, []);

  return { status, progress, results, error, startScan };
}
