import assert from "node:assert/strict";

export async function verifyLaunchFilm(browser, url) {
  for (const mobile of [false, true]) {
    const viewport = mobile
      ? { width: 390, height: 844 }
      : { width: 1280, height: 800 };
    const page = await browser.newPage({
      viewport,
      isMobile: mobile,
      hasTouch: mobile,
    });
    const films = new Set();
    page.on("request", (r) => {
      if (r.url().endsWith(".mp4")) films.add(r.url());
    });
    try {
      await page.goto(url);
      const trigger = page.getByRole("button", { name: "Watch film" });
      await trigger.waitFor();
      assert.equal(films.size, 0, "Do not preload video on the overview");
      assert.ok((await trigger.boundingBox()).y < viewport.height);
      await trigger.click();
      await page.waitForFunction(
        () => document.querySelector("video")?.currentTime > 0.1,
      );
      const player = page.locator("video");
      const clip = await player.evaluate((v) => {
        v.pause();
        v.textTracks[0].mode = "hidden";
        return [
          v.duration,
          v.videoWidth,
          v.videoHeight,
          v.playsInline,
          v.currentSrc,
        ];
      });
      const src = clip.pop();
      assert.deepEqual(
        clip,
        mobile ? [20.5, 1080, 1920, true] : [48, 1920, 1080, true],
      );
      await page.waitForFunction(
        () => document.querySelector("video").textTracks[0].cues?.length,
      );
      assert.equal(
        await player.evaluate((v) => v.textTracks[0].cues.length),
        mobile ? 8 : 20,
      );
      await player.evaluate((v) => {
        v.currentTime = v.duration - 2;
      });
      await page.waitForFunction(() => {
        const v = document.querySelector("video");
        return (
          !v.seeking && v.readyState >= 2 && v.currentTime >= v.duration - 2.1
        );
      });
      // Changing orientation during playback should not start the other edit.
      await page.setViewportSize({
        width: viewport.height,
        height: viewport.width,
      });
      assert.equal(await player.evaluate((v) => v.currentSrc), src);
      assert.deepEqual([...films], [src]);
      if (mobile)
        await page.getByRole("button", { name: "Close film" }).click();
      else await page.keyboard.press("Escape");
      await player.waitFor({ state: "detached" });
      assert.equal(new URL(page.url()).hash, "");
      await page.setViewportSize(viewport);
      await page.goto("about:blank");
      await page.goto(url.split("#")[0] + "#film");
      await player.waitFor();
      assert.equal(await player.evaluate((v) => v.src), src);
      await page.getByRole("button", { name: "Close film" }).click();
      await player.waitFor({ state: "detached" });
      await trigger.waitFor();
      assert.equal(new URL(page.url()).hash, "");
    } finally {
      await page.close();
    }
  }
  console.log(
    "Launch films passed playback, captions, seeking, orientation and direct link checks at",
    url,
  );
}
