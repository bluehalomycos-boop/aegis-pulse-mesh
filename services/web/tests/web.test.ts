import test from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "net";
import { createWebServer } from "../src/server";

test("Web service /healthz and / render dashboard", async () => {
  const srv = createWebServer();
  await new Promise<void>((resolve) => srv.listen(0, "127.0.0.1", () => resolve()));
  const { port } = srv.address() as AddressInfo;
  try {
    const h = await fetch("http://127.0.0.1:" + port + "/healthz");
    assert.equal(h.status, 200);
    const hj: any = await h.json();
    assert.equal(hj.ok, true);
    assert.equal(hj.service, "web");

    const home = await fetch("http://127.0.0.1:" + port + "/");
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.match(html, /Computed Engineering Mathematics/);
  } finally {
    srv.close();
  }
});
