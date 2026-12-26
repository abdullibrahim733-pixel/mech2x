import { verifyLaunchFilm } from "./film.mjs";
import { chromium } from "playwright";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { bridge } from "../bridge/server.mjs";

const folder = mkdtempSync(join(tmpdir(), "orbit-ui-"));
const server = bridge({ ORBIT_DATA: folder });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  await verifyLaunchFilm(browser, url);
  const desktop = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  for (const p of [desktop, phone]) {
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(6500);
    await p.goto(url);
    await p.waitForSelector(".clock");
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    );
  }
  const click = (name, p = desktop) =>
    p.getByRole("button", { name, exact: true }).click();
  await click("Core");
  await click("Back");
  await desktop.waitForSelector('img[src="/back.png"]');
  await click("Wrist");
  await click("Watch apps");
  await click("Files");
  await click("Orbit field notes.md");
  await desktop.getByText(/Bench checklist/).waitFor();
  await click("Home");
  await click("Attach");
  await click("Deploy");
  await click("Run", phone);
  await desktop.waitForSelector(
    '.feature small:text-matches("joints|torque|temp")',
  );
  await click("Stop", desktop);
  await click("Detach");
  await click("Modules");
  assert.equal(await desktop.locator("article").count(), 5);
  await click("Library");
  await click("New");
  await desktop.getByLabel("File name").fill("Test file");
  await desktop.locator("textarea").fill("# Orbit test");
  await click("Save");
  await click("Test file Markdown");
  await desktop.getByRole("heading", { name: "Orbit test" }).waitFor();
  await click("Close");
  await click("Overview");
  await click("Codex");
  assert.ok(
    await desktop
      .getByRole("button", { name: "Run", exact: true })
      .isDisabled(),
  );
  await click("Close");
  await click("Timer");
  await desktop.getByText("Calculate a time interval").click();
  await desktop.getByLabel("Start time").fill("23:50");
  await desktop.getByLabel("End time").fill("00:10");
  await desktop.getByText("0h 20m · overnight").waitFor();
  await click("Use duration");
  await desktop.getByText("00:20:00").waitFor();
  await click("1 min");
  await click("Start timer");
  await phone
    .getByText(/00:0[01]:\d\d/)
    .first()
    .waitFor();
  await click("Voice memo");
  await click("Start recording");
  await click("Stop recording");
  await desktop.waitForSelector("audio");
  await click("Close");
  await click("Activity");
  await desktop.getByText("Timer started").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Passed desktop, mobile, cross-client, module, Markdown, timer and audio checks",
  );
} finally {
  await browser.close();
  server.close();
  rmSync(folder, { recursive: true, force: true });
}
