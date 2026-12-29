import http from "http";
import { APP_SPEC } from "../../../shared/spec";

function normalizeApiBase(raw: string): string {
  const v = (raw || "").trim();
  if (!v) return "http://127.0.0.1:4001";
  if (v.startsWith("http://") || v.startsWith("https://")) return v.replace(/\/+$/, "");
  return "https://" + v.replace(/\/+$/, "");
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function createWebServer() {
  const startedAt = Date.now();
  const apiBaseUrl = normalizeApiBase(process.env.API_BASE_URL || "");
  return http.createServer((req, res) => {
    const urlPath = (req.url || "/").split("?")[0];
    if (urlPath === "/healthz") {
      const json = JSON.stringify({ ok: true, service: "web", app: APP_SPEC.slug, apiBaseUrl, uptimeSec: Math.round((Date.now() - startedAt) / 1000) });
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(json);
      return;
    }
    const m = APP_SPEC.engineeringMath;
    const html = [
      "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"/><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"/>",
      "<title>" + escapeHtml(APP_SPEC.appName) + "</title>",
      "<style>body{font-family:system-ui,sans-serif;margin:0;padding:24px;background:#0b1020;color:#e8eefc}.wrap{max-width:920px;margin:0 auto}.card{background:#141c34;border:1px solid #26345c;border-radius:12px;padding:18px;margin-bottom:16px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}.stat{background:#0f162a;border-radius:8px;padding:12px}.label{font-size:12px;color:#8fa5d6;text-transform:uppercase}.val{font-size:20px;font-weight:700;margin-top:4px}code{color:#7dd3fc}</style></head><body>",
      "<div class=\"wrap\"><div class=\"card\"><h1>" + escapeHtml(APP_SPEC.appName) + "</h1><p>" + escapeHtml(APP_SPEC.description) + "</p>",
      "<p>API Service: <code>" + escapeHtml(apiBaseUrl) + "</code> | Tier: <code>" + escapeHtml(APP_SPEC.tier) + "</code></p></div>",
      "<div class=\"card\"><h2>Computed Engineering Mathematics</h2><div class=\"grid\">",
      "<div class=\"stat\"><div class=\"label\">Peak RPS</div><div class=\"val\">" + m.traffic.peakRps + "</div></div>",
      "<div class=\"stat\"><div class=\"label\">Concurrency (L)</div><div class=\"val\">" + m.traffic.concurrentConnections + "</div></div>",
      "<div class=\"stat\"><div class=\"label\">P99 Budget</div><div class=\"val\">" + m.latencyBudget.targetP99Ms + " ms</div></div>",
      "<div class=\"stat\"><div class=\"label\">DB Pool</div><div class=\"val\">" + m.database.totalPoolConnections + "/" + m.database.planMaxConnections + "</div></div>",
      "<div class=\"stat\"><div class=\"label\">Worker Capacity</div><div class=\"val\">" + m.queue.capacityPerWorkerJps + " jobs/s</div></div>",
      "<div class=\"stat\"><div class=\"label\">Est. Cost</div><div class=\"val\">$" + m.cost.totalMonthlyUsd + "/mo</div></div>",
      "</div></div></div></body></html>",
    ].join("\n");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createWebServer().listen(port, "0.0.0.0", () => {
    console.log("[" + APP_SPEC.slug + "-web] listening on 0.0.0.0:" + port);
  });
}
