const http = require("node:http");
const client = require("prom-client");

const PORT = process.env.PORT || 3000;
// Dockerben 0.0.0.0-n kell hallgatni, különben a konténeren kívülről nem érhető el
const HOST = process.env.HOST || "0.0.0.0";
const SLOW_MS = Number(process.env.SLOW_MS || 3000);
const SHUTDOWN_TIMEOUT_MS = 5000;

// --- Metrikák (Prometheus) ---
const register = new client.Registry();
client.collectDefaultMetrics({ register }); // CPU, memória, event loop, GC stb.

const httpDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP kérések időtartama másodpercben",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
  registers: [register],
});

// Csak az ismert útvonalak kerülnek a címkébe (különben végtelen sok címke jöhetne létre)
const KNOWN_ROUTES = new Set(["/", "/health", "/metrics", "/error", "/slow"]);

// Egyszerű strukturált (JSON) log
function log(level, msg, extra = {}) {
  console.log(JSON.stringify({ level, time: new Date().toISOString(), msg, ...extra }));
}

const server = http.createServer(async (req, res) => {
  const start = process.hrtime.bigint();
  const path = req.url.split("?")[0];

  res.on("finish", () => {
    const seconds = Number(process.hrtime.bigint() - start) / 1e9;
    httpDuration.observe(
      {
        method: req.method,
        route: KNOWN_ROUTES.has(path) ? path : "unmatched",
        status_code: res.statusCode,
      },
      seconds,
    );
    log("info", "request", {
      method: req.method,
      path,
      status: res.statusCode,
      durationMs: Math.round(seconds * 1000),
    });
  });

  if (req.method !== "GET") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Method not allowed\n");
  }

  switch (path) {
    case "/":
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Hello World!\n");

    case "/health":
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ status: "ok" }));

    case "/metrics":
      res.writeHead(200, { "Content-Type": register.contentType });
      return res.end(await register.metrics());

    // Demó végpontok az alertek és a dashboard kipróbálásához
    case "/error":
      log("error", "Szándékos demó hiba");
      res.writeHead(500, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ error: "Szándékos hiba (demó)" }));

    case "/slow":
      return setTimeout(() => {
        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Lassú válasz\n");
      }, SLOW_MS);

    default:
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not found\n");
  }
});

// Graceful shutdown: SIGTERM (Docker) és SIGINT (Ctrl+C)
let shuttingDown = false;
function shutDown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  log("info", `${signal} érkezett, leállás`);

  server.close(() => {
    log("info", "Minden kapcsolat lezárult, kilépés");
    process.exit(0);
  });
  setTimeout(() => {
    log("error", "A leállás időtúllépés miatt kényszerített");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();
}

// Csak közvetlen indításkor fut (a tesztek require-rel töltik be)
if (require.main === module) {
  server.on("error", (err) => {
    log("fatal", "Szerverhiba", { error: err.message });
    process.exit(1);
  });
  server.listen(PORT, HOST, () => log("info", `Szerver fut: http://${HOST}:${PORT}`));
  process.on("SIGTERM", () => shutDown("SIGTERM"));
  process.on("SIGINT", () => shutDown("SIGINT"));
}

module.exports = { server };
