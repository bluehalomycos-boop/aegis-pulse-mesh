import test from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "net";
import { createWorkerServer, processJobPayload } from "../src/server";

test("Worker service /healthz and /worker/tick process jobs deterministically", async () => {
  const det = processJobPayload("j1", "audit", { n: 42 });
  assert.equal(det.jobId, "j1");
  assert.ok(det.checksum > 0);

  const srv = createWorkerServer();
  await new Promise<void>((resolve) => srv.listen(0, "127.0.0.1", () => resolve()));
  const { port } = srv.address() as AddressInfo;
  try {
    const h = await fetch("http://127.0.0.1:" + port + "/healthz");
    assert.equal(h.status, 200);
    const hj: any = await h.json();
    assert.equal(hj.ok, true);
    assert.equal(hj.service, "worker");

    const t = await fetch("http://127.0.0.1:" + port + "/worker/tick", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: "j_live", kind: "sync", payload: { ok: true } }),
    });
    assert.equal(t.status, 200);
    const tj: any = await t.json();
    assert.equal(tj.ok, true);
    assert.equal(tj.processed, 1);
  } finally {
    srv.close();
  }
});
