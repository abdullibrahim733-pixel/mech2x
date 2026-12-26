import { chromium } from "playwright";
import { createServer } from "vite";
import { writeFileSync, mkdirSync } from "node:fs";

const vertical = process.env.FILM_FORMAT === "vertical",
  duration = vertical ? 20.5 : 48;
const base = vertical ? ".tools/launch/vertical/" : ".tools/launch/",
  fps = 24;
for (let s of ["proof", "frames"]) mkdirSync(base + s, { recursive: true });
const proof = process.argv[2] === "proof";
const server = await createServer({
  configFile: false,
  root: process.cwd(),
  publicDir: false,
  server: {
    port: 5256,
    host: "127.0.0.1",
    hmr: false,
    fs: { allow: [process.cwd()] },
  },
  logLevel: "error",
  plugins: [
    {
      name: "local-film-writer",
      configureServer(server) {
        server.middlewares.use("/film/write", async (req, res) => {
          const n = Number(req.url.slice(1));
          if (!Number.isInteger(n) || n < 0 || n > 1152) {
            res.statusCode = 400;
            res.end();
            return;
          }
          const parts = [];
          for await (let buf of req) parts.push(buf);
          writeFileSync(
            base +
              (proof ? "proof/" : "frames/") +
              String(n).padStart(4, "0") +
              ".jpg",
            Buffer.concat(parts),
          );
          res.end("ok");
        });
        server.middlewares.use("/film/stage", (req, res) => {
          res.setHeader("Content-Type", "text/html");
          res.end(
            '<!doctype html><meta charset=utf-8><link rel="icon" href="data:,"><title>Orbit One film</title><style>body{margin:0}</style>',
          );
        });
      },
    },
  ],
});
await server.listen();
const prime = process.env.FILM_GPU === "nvidia";
const browser = await chromium.launch({
  channel: "chrome",
  env: prime
    ? {
        ...process.env,
        __NV_PRIME_RENDER_OFFLOAD: "1",
        __GLX_VENDOR_LIBRARY_NAME: "nvidia",
      }
    : process.env,
  args: [
    ...(prime
      ? [
          "--enable-gpu",
          "--use-gl=angle",
          "--use-angle=gl",
          "--ignore-gpu-blocklist",
          "--ozone-platform=x11",
        ]
      : ["--enable-unsafe-swiftshader"]),
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on("pageerror", (e) => console.log("Page error:", e.message));
  p.on("console", (m) => console.log(m.text().slice(0, 290)));
  p.on("response", (r) => {
    if (r.status() >= 400) console.log("Fetch failed", r.status(), r.url());
  });
  await p.goto(
    server.resolvedUrls.local[0] + "film/stage" + (vertical ? "?vertical" : ""),
  );
  await p.evaluate(async () => {
    await (await import("/watch/launch/src/film.js")).init();
  });
  let list = proof
    ? process.argv.slice(3).map((t) => Math.round(Number(t) * fps))
    : Array.from({ length: duration * fps }, (_, i) => i).filter(
        (i) =>
          i >= Number(process.argv[2] || 0) * fps &&
          i < Number(process.argv[3] || duration) * fps,
      );
  for (let i = 0; i < list.length; i += 24) {
    await p.evaluate(
      async (frames) => {
        for (const n of frames) {
          window.renderFrame(n / 24);
          const body = await new Promise((ok) =>
            window.frameCanvas.toBlob(ok, "image/jpeg", 0.965),
          );
          if (!(await fetch("/film/write/" + n, { method: "POST", body })).ok)
            throw Error("frame write failed");
        }
      },
      list.slice(i, i + 24),
    );
    console.log(
      new Date().toISOString(),
      list[i],
      Math.min(i + 24, list.length),
      "of",
      list.length,
    );
  }
} finally {
  await browser.close();
  await server.close();
}
