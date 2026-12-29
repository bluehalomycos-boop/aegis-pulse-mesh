import http from "http";
import { APP_SPEC } from "../../../shared/spec";

export interface ProcessedJobResult {
  jobId: string;
  kind: string;
  processedAt: string;
  checksum: number;
}

export function processJobPayload(jobId: string, kind: string, payload: Record<string, unknown>): ProcessedJobResult {
  const raw = JSON.stringify(payload || {});
  let checksum = 0;
  for (let i = 0; i < raw.length; i++) checksum = (checksum * 31 + raw.charCodeAt(i)) >>> 0;
  return {
    jobId,
    kind: kind || "default",
    processedAt: new Date().toISOString(),
    checksum,
  };
}

export function createWorkerServer() {
  const startedAt = Date.now();
  const concurrency = Math.max(1, Number(process.env.WORKER_CONCURRENCY) || APP_SPEC.engineeringMath.queue.concurrencyPerWorker);
  let processedCount = 0;

  return http.createServer((req, res) => {
    const method = req.method || "GET";
    const urlPath = (req.url || "/").split("?")[0];

    if (method === "GET" && urlPath === "/healthz") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: true,
          service: "worker",
          app: APP_SPEC.slug,
          concurrency,
          processedCount,
          uptimeSec: Math.round((Date.now() - startedAt) / 1000),
        })
      );
      return;
    }

    if (method === "POST" && urlPath === "/worker/tick") {
      let raw = "";
      req.on("data", (chunk) => {
        if (raw.length < 512_000) raw += String(chunk);
      });
      req.on("end", () => {
        let parsed: Record<string, unknown> = {};
        try { parsed = raw ? JSON.parse(raw) : {}; } catch { parsed = {}; }
        const result = processJobPayload(
          String(parsed.jobId || "job_tick_" + (processedCount + 1)),
          String(parsed.kind || "maintenance"),
          typeof parsed.payload === "object" && parsed.payload ? (parsed.payload as Record<string, unknown>) : {}
        );
        processedCount++;
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, processed: processedCount, result }));
      });
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: "Not found" }));
  });
}

if (require.main === module) {
  if (process.argv.includes("--once")) {
    const res = processJobPayload("cron_once", "scheduled_maintenance", { at: new Date().toISOString() });
    console.log(JSON.stringify({ ok: true, mode: "cron_once", res }));
    process.exit(0);
  }
  const port = Number(process.env.PORT) || 4002;
  createWorkerServer().listen(port, "0.0.0.0", () => {
    console.log("[" + APP_SPEC.slug + "-worker] listening on 0.0.0.0:" + port);
  });
}
