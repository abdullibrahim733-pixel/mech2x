import { chromium } from "playwright";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { bridge } from "../bridge/server.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
const dir = mkdtempSync(tmpdir() + "/orbit-system-");
const server = bridge({ ORBIT_DATA: dir });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(13000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (name) => p.getByRole("button", { name, exact: true });
  for (const target of [
    url,
    pathToFileURL(resolve("watch/hardware/custom/Orbit-One.html")).href,
  ]) {
    await p.goto(target);
    if (target === url) await btn("Hardware").click();
    await p.waitForSelector(".canvasHolder canvas");
    await p.waitForSelector(".loading3", { state: "hidden" });
    assert.equal(await p.locator(".stackList button").count(), 7);
    await btn("Isolate part").click();
    await btn("Show components").click();
    await p.getByText("ESP32-S3-WROOM-1U").waitFor();
    await p.locator(".deskControls button").click();
    await btn("Transfer").click();
    await btn("Play transfer").click();
    await btn("Pause transfer").click();
    await p.getByText("Lock and identify", { exact: true }).first().click();
    await btn("Inspect contacts").click();
    assert.equal(await p.locator(".pinList>div").count(), 8);
    await btn("Assembled").click();
    await p.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.setViewportSize({ width: 1440, height: 900 });
    console.log("Interactive model verified:", target);
  }
  const doc = await fetch(url + "/orbit-c1.pdf");
  assert.equal(doc.headers.get("content-type"), "application/pdf");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
  rmSync(dir, { recursive: true });
}
