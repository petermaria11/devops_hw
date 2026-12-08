const { test, before, after } = require("node:test");
const assert = require("node:assert");
const { server } = require("../index");

let base;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test("GET / Hello World-öt ad", async () => {
  const res = await fetch(`${base}/`);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(await res.text(), "Hello World!\n");
});

test("GET /health ok státuszt ad", async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), { status: "ok" });
});

test("ismeretlen útvonal 404", async () => {
  const res = await fetch(`${base}/nincs`);
  assert.strictEqual(res.status, 404);
});

test("/error 500-at ad", async () => {
  const res = await fetch(`${base}/error`);
  assert.strictEqual(res.status, 500);
});

test("/metrics Prometheus formátumban válaszol", async () => {
  await fetch(`${base}/`);
  const res = await fetch(`${base}/metrics`);
  assert.strictEqual(res.status, 200);
  const text = await res.text();
  assert.match(text, /http_request_duration_seconds_count\{[^}]*route="\/"/);
  assert.match(text, /process_cpu_seconds_total/);
});
