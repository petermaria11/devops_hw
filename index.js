const http = require("node:http");

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Hello World!\n");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Szerver fut: http://127.0.0.1:${PORT}`);
});