import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const cache = "watch/launch/assets/";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({
  viewport: { width: 1280, height: 868 },
  deviceScaleFactor: 2,
});
const frames = [];
try {
  await p.goto("https://abdullibrahim733-pixel.github.io/mech2x/");
  await p.waitForSelector(".clock");
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(850);
  for (let name of ["Attach", "Deploy", "Run", "Stop"]) {
    const selector = p.getByRole("button", { name, exact: true });
    await selector.waitFor();
    if (name === "Stop")
      await p.waitForSelector(
        '.feature small:text-matches("joints|temp|torque")',
      );
    await p.evaluate(async () => {
      await Promise.all([...document.images].map((i) => i.decode()));
      await document.fonts.ready;
    });
    const rect = await selector.boundingBox();
    const bounds = await p.locator(".feature").boundingBox();
    console.log(name, rect, bounds);
    frames.push({ name, rect, bounds });
    await p.screenshot({ path: cache + name + ".png", animations: "disabled" });
    await selector.click();
    await p.mouse.move(0, 0);
    await p.waitForTimeout(name === "Attach" ? 4350 : 240);
  }
  writeFileSync(cache + "screen.json", JSON.stringify(frames));
} finally {
  await browser.close();
}
