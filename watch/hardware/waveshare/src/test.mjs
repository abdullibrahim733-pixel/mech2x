import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1280, height: 840 } });
const errors = [];
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e.message);
});
p.on("console", (v) => {
  if (v.type() === "error") console.log(v.text());
});
await p.goto(
  process.argv[2] || new URL("../Orbit-W1.html", import.meta.url).href,
  { waitUntil: "commit", timeout: 60000 },
);
await p.waitForSelector("nav button", { timeout: 90000 });
for (const s of ["Transfer", "Wrist", "Exploded", "Contacts", "Robot"]) {
  await p.getByRole("button", { name: s, exact: true }).click();
  await p.waitForTimeout(200);
  if (process.env.SNAP)
    await p.screenshot({ path: process.env.SNAP + s + ".png" });
}
await p.getByText("Transfer", { exact: true }).first().click();
await p.getByText("Play", { exact: true }).click();
await p.waitForFunction(
  () => document.querySelector("#progress").textContent === "100%",
  null,
  { timeout: 70000 },
);
await p.setViewportSize({ width: 390, height: 860 });
await p.getByRole("button", { name: "Contacts", exact: true }).click();
await p.waitForTimeout(250);
if (process.env.SNAP)
  await p.screenshot({ path: process.env.SNAP + "mobile.png" });
if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth))
  errors.push("page overflow");
await b.close();
if (errors.length) throw new Error(errors.join("\n"));
console.log("All five views loaded. Playback finished. Mobile layout fits.");
