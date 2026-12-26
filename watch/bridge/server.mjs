import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { extname } from "node:path";
import { timingSafeEqual } from "node:crypto";
import { createEngine, check } from "./engine.mjs";
import { links } from "./links.mjs";

const dist = new URL("../console/dist/", import.meta.url);
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".mp4": "video/mp4",
  ".vtt": "text/vtt; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".pdf": "application/pdf",
};
// Safari probes a small byte range before playback. Support seeking without
// loading the entire film into memory for each request.
async function serveFilm(req, res, file) {
  const { size } = await stat(file);
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  let start = 0;
  let end = size - 1;
  res.setHeader("Accept-Ranges", "bytes");
  if (range) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + size });
      return res.end();
    }
    res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  res.writeHead(range ? 206 : 200, {
    "Content-Type": mime[".mp4"],
    "Content-Length": end - start + 1,
  });
  if (req.method === "HEAD") return res.end();
  await pipeline(createReadStream(file, { start, end }), res);
}
export function bridge(config = process.env) {
  const origin = config.ORBIT_ORIGIN;
  const secret = config.ORBIT_TOKEN;
  if (origin)
    check(
      new URL(origin).origin === origin &&
        origin.startsWith("https://") &&
        secret?.length >= 32,
      "Use an HTTPS origin and ORBIT_TOKEN of at least 32 characters",
    );
  const engine = createEngine(
    config.ORBIT_DATA ||
      fileURLToPath(new URL("../../.mech2x/", import.meta.url)),
  );
  const { state } = engine;
  const io = links(engine, config);
  const timer = setInterval(engine.tick, 1000);
  let mobileSeen = 0;
  const server = createServer(async (req, res) => {
    const host = req.headers.host;
    const h = req.headers;
    const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; connect-src 'self'; img-src 'self' data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    function reply(status, data) {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    }
    if (!(local || (origin && host === new URL(origin).host)))
      return reply(403, { error: "Invalid host" });
    const path = req.url.split("?")[0];
    if (!path.startsWith("/api/")) {
      const asset = path === "/" ? "index.html" : path.slice(1);
      if (!/^(assets\/)?[\w.-]+$/.test(asset) || !mime[extname(asset)])
        return reply(404, { error: "Missing resource" });
      try {
        const file = new URL(asset, dist);
        if (extname(asset) === ".mp4") return await serveFilm(req, res, file);
        const bytes = await readFile(file);
        res.writeHead(200, { "Content-Type": mime[extname(asset)] });
        return res.end(bytes);
      } catch {
        if (res.headersSent) return res.destroy();
        return reply(404, { error: "Run npm run build" });
      }
    }
    if (
      h["x-orbit"] !== "1" ||
      (h.origin && h.origin !== "http://" + host && h.origin !== origin)
    )
      return reply(403, { error: "Origin rejected" });
    if (secret) {
      const expected = Buffer.from("Bearer " + secret),
        given = Buffer.from(h.authorization || "");
      if (expected.length !== given.length || !timingSafeEqual(expected, given))
        return reply(401, { error: "Pair this console" });
    }
    try {
      if (path === "/api/action" && req.method === "POST") {
        let data = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          data += chunk;
          check(data.length <= 100000, "Request too large");
        }
        const a = JSON.parse(data);
        if (a.type === "job") io.start(a);
        else if (a.type === "cancel") io.stop();
        else if (a.type === "usb") io.wire(a);
        else engine.action(a);
      } else
        check(path === "/api/state" && req.method === "GET", "Unknown request");
      if (h["x-orbit-client"] === "mobile") mobileSeen = Date.now();
      reply(200, { ...state, phone: Date.now() - mobileSeen < 8000 });
    } catch (e) {
      reply(400, { error: e.message });
    }
  });
  server.on("close", () => {
    clearInterval(timer);
    io.close();
  });
  return server;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const server = bridge();
  const port = Number(process.env.PORT || 4173);
  server.listen(port, "127.0.0.1", () =>
    console.log("Orbit One  http://127.0.0.1:" + port),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => server.close());
}
