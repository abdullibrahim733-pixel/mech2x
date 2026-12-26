import { verifyLaunchFilm } from "./film.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { resolve } from "node:path";

// Use a project subdirectory even in local tests so root-relative assets fail.
const published = process.argv[2];
const server = published
  ? null
  : await preview({
      root: resolve("watch/console"),
      base: "/mech2x/",
      build: { outDir: "dist-pages" },
      preview: { port: 4277, strictPort: false, host: "127.0.0.1" },
    });
const url = published || server.resolvedUrls.local[0];
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  await verifyLaunchFilm(browser, url);
  const p = await browser.newPage({ viewport: { width: 1190, height: 810 } });
  p.setDefaultTimeout(65000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  p.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api/"))
      errors.push("Unexpected bridge request: " + r.url());
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(url);
  await p.waitForSelector(".clock");
  await btn("Browser demo").waitFor();
  await btn("Attach").click();
  await btn("Deploy").click();
  await btn("Run").click();
  await p.waitForSelector('.feature small:text-matches("joints|torque|temp")');
  await btn("Stop").click();
  await btn("Detach").click();
  await btn("Library").click();
  await btn("New").click();
  await p.getByLabel("File name").fill("Demo tab");
  await p.locator("textarea").fill("Local test note");
  await btn("Save").click();
  await btn("Demo tab Markdown").waitFor();
  await p.reload();
  await btn("Library").click();
  await btn("Demo tab Markdown").waitFor();
  console.log("Simulator loop and tab storage passed at", url);
  await btn("Hardware").click();
  await p.waitForSelector(".canvasHolder canvas");
  await p.waitForSelector(".loading3", { state: "hidden" });
  assert.equal(await p.locator(".stackList button").count(), 7);
  await btn("Transfer").click();
  await btn("Play transfer").click();
  await btn("Pause transfer").click();
  await p.getByRole("link", { name: /Waveshare retrofit/ }).click();
  await p.waitForSelector("nav button", { timeout: 90000 });
  await btn("Contacts").click();
  assert.equal(await p.locator("h1").innerText(), "Four contacts");
  assert.ok(await p.locator("canvas").isVisible());
  const schematic = await p
    .getByRole("link", { name: /KiCad schematic/ })
    .getAttribute("href");
  const res = await p.request.get(new URL(schematic, p.url()).href);
  assert.ok((await res.body()).subarray(0, 4).equals(Buffer.from("%PDF")));
  assert.deepEqual(errors, []);
  console.log(
    "Both 3D viewers, contact view and PDF passed. No bridge requests.",
  );
} finally {
  await browser.close();
  await server?.close();
}
