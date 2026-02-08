import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { createState, nextSnapshot } from "./simulator.js";

const __filename = fileURLToPath(import.meta.url);
const srcRoot = normalize(join(__filename, ".."));
const projectRoot = normalize(join(srcRoot, ".."));
const publicDir = join(projectRoot, "public");
const port = Number(process.env.PORT || 8084);

const state = createState();
let latest = nextSnapshot(state);
setInterval(() => {
  latest = nextSnapshot(state);
}, 2000);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

function resolveFile(pathname) {
  const requested = pathname === "/" ? "/index.html" : pathname;
  const resolved = normalize(join(publicDir, requested));
  return resolved.startsWith(publicDir) ? resolved : null;
}

function streamSnapshot(res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive"
  });

  const push = () => {
    res.write(`data: ${JSON.stringify(latest)}\n\n`);
  };

  push();
  const timer = setInterval(push, 2000);

  res.on("close", () => {
    clearInterval(timer);
  });
}

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/health") {
    sendJson(res, 200, { status: "ok", app: "sentinel-reliability-lab" });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/snapshot") {
    sendJson(res, 200, latest);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/incidents") {
    sendJson(res, 200, latest.incidents);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/stream") {
    streamSnapshot(res);
    return;
  }

  if (req.method === "GET") {
    const filePath = resolveFile(url.pathname);
    if (!filePath || !existsSync(filePath) || !statSync(filePath).isFile()) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    res.writeHead(200, {
      "Content-Type": mimeTypes[extname(filePath)] || "application/octet-stream"
    });
    createReadStream(filePath).pipe(res);
    return;
  }

  sendJson(res, 405, { error: "Method not allowed" });
});

server.listen(port, () => {
  console.log(`Sentinel Reliability Lab running on http://localhost:${port}`);
});
