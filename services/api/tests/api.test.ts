import test from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "net";
import { createApiServer } from "../src/server";

test("API service /healthz and /api/records work end to end", async () => {
  const srv = createApiServer();
  await new Promise<void>((resolve) => srv.listen(0, "127.0.0.1", () => resolve()));
  const { port } = srv.address() as AddressInfo;
  try {
    const h = await fetch("http://127.0.0.1:" + port + "/healthz");
    assert.equal(h.status, 200);
    const hj: any = await h.json();
    assert.equal(hj.ok, true);
    assert.equal(hj.service, "api");

    const c = await fetch("http://127.0.0.1:" + port + "/api/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Verified Record" }),
    });
    assert.equal(c.status, 201);
    const cj: any = await c.json();
    assert.equal(cj.ok, true);
    assert.equal(cj.item.title, "Verified Record");
  } finally {
    srv.close();
  }
});
