import http from "http";
import { randomUUID } from "crypto";
import { APP_SPEC, type AsyncJobItem, type RecordItem } from "../../../shared/spec";

export function createApiServer() {
  const startedAt = Date.now();
  const dbPoolMax = Math.max(1, Number(process.env.DB_POOL_MAX) || APP_SPEC.engineeringMath.database.poolPerApiInstance);
  const records: RecordItem[] = [
    {
      id: "rec_seed_1",
      title: APP_SPEC.sampleSeedTitle,
      status: "active",
      payload: { source: "seed", tier: APP_SPEC.tier },
      createdAt: new Date().toISOString(),
    },
  ];
  const jobs: AsyncJobItem[] = [];

  function sendJson(res: http.ServerResponse, status: number, body: unknown) {
    const json = JSON.stringify(body);
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(json),
      "Access-Control-Allow-Origin": "*",
    });
    res.end(json);
  }

  function readBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
    return new Promise((resolve) => {
      let raw = "";
      req.on("data", (chunk) => {
        if (raw.length < 1_000_000) raw += String(chunk);
      });
      req.on("end", () => {
        try {
          resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
        } catch {
          resolve({});
        }
      });
    });
  }

  return http.createServer(async (req, res) => {
    const method = req.method || "GET";
    const urlPath = (req.url || "/").split("?")[0];

    if (method === "GET" && urlPath === "/healthz") {
      return sendJson(res, 200, {
        ok: true,
        service: "api",
        app: APP_SPEC.slug,
        uptimeSec: Math.round((Date.now() - startedAt) / 1000),
        dbPoolMax,
        recordCount: records.length,
        queuedJobs: jobs.filter((j) => j.status === "queued").length,
      });
    }

    if (method === "GET" && urlPath === "/api/spec") {
      return sendJson(res, 200, { ok: true, spec: APP_SPEC });
    }

    if (method === "GET" && urlPath === "/api/records") {
      return sendJson(res, 200, { ok: true, count: records.length, items: records });
    }

    if (method === "POST" && urlPath === "/api/records") {
      const body = await readBody(req);
      const title = String(body.title || "").trim();
      if (!title) return sendJson(res, 400, { ok: false, error: "title is required" });
      const item: RecordItem = {
        id: "rec_" + randomUUID().slice(0, 8),
        title: title.slice(0, 160),
        status: String(body.status || "active").slice(0, 32),
        payload: typeof body.payload === "object" && body.payload ? (body.payload as Record<string, unknown>) : {},
        createdAt: new Date().toISOString(),
      };
      records.unshift(item);
      return sendJson(res, 201, { ok: true, item });
    }

    if (method === "GET" && urlPath === "/api/jobs") {
      return sendJson(res, 200, { ok: true, count: jobs.length, jobs });
    }

    if (method === "POST" && urlPath === "/api/jobs") {
      const body = await readBody(req);
      const job: AsyncJobItem = {
        id: "job_" + randomUUID().slice(0, 8),
        kind: String(body.kind || "compute").slice(0, 64),
        status: "queued",
        payload: typeof body.payload === "object" && body.payload ? (body.payload as Record<string, unknown>) : {},
        createdAt: new Date().toISOString(),
      };
      jobs.unshift(job);
      return sendJson(res, 201, { ok: true, job });
    }

    return sendJson(res, 404, { ok: false, error: "Not found" });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 4001;
  createApiServer().listen(port, "0.0.0.0", () => {
    console.log("[" + APP_SPEC.slug + "-api] listening on 0.0.0.0:" + port);
  });
}
