import express from "express";
import cors from "cors";
import { runScan } from "./scanner.js";

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4000;

const app = express();
app.use(cors());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/scan", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const keepAlive = setInterval(() => res.write(": ping\n\n"), 15_000);

  let clientClosed = false;
  req.on("close", () => {
    clientClosed = true;
    clearInterval(keepAlive);
  });

  try {
    const results = await runScan((progress) => {
      if (!clientClosed) send("progress", progress);
    });
    if (!clientClosed) {
      send("result", results);
    }
  } catch (err) {
    console.error("Scan failed:", err);
    if (!clientClosed) {
      send("scanerror", { message: (err as Error).message });
    }
  } finally {
    clearInterval(keepAlive);
    if (!clientClosed) res.end();
  }
});

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
