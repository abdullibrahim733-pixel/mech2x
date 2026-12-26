// Run from repository root. Renders exact CAD poses in Chromium, no external services.
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
const out = resolve("watch/hardware/custom/docs"),
  dir = resolve(".tools/poses");
mkdirSync(dir, { recursive: true });
const vite = await createServer({
  root: resolve("watch/console"),
  server: { port: 5196, host: "127.0.0.1" },
  logLevel: "error",
});
await vite.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  p.on("pageerror", console.error);
  await p.goto(vite.resolvedUrls.local[0]);
  await p.evaluate(async () => {
    const { setup } = await import("/src/viewer.ts");
    document.body.innerHTML =
      '<div id="studio" style="width:920px;height:810px"></div>';
    let ready;
    const done = new Promise((ok) => (ready = ok));
    const studio = setup(
      document.querySelector("#studio"),
      [],
      () => {},
      ready,
    );
    await done;
    await document.fonts.ready;
    const frame = document.createElement("canvas");
    frame.width = 1440;
    frame.height = 810;
    const logo = new Image();
    logo.src = "/mark.svg";
    await logo.decode();
    const g = frame.getContext("2d");
    window.draw = ({
      mode,
      spacing = 100,
      step = 0,
      isolate = "",
      az,
      elev,
      zoom,
      title,
      sub,
      number,
      u,
    }) => {
      studio.set({ mode, spacing, step, isolate, selected: "board" });
      studio.frame(az, elev, zoom);
      const model = document.querySelector("#studio canvas");
      if (!title) return model.toDataURL("image/png").split(",")[1];
      const bg = g.createRadialGradient(957, 315, 20, 960, 397, 970);
      bg.addColorStop(0, "#ffffff");
      bg.addColorStop(1, "#efefeb");
      g.fillStyle = bg;
      g.fillRect(0, 0, 1440, 810);
      g.drawImage(model, 514, 0);
      g.fillStyle = "#17191b";
      g.drawImage(logo, 68, 50, 47, 35);
      g.font = 'bold 24px "Space Grotesk Variable",sans-serif';
      g.fillText("MECH2X", 127, 77);
      g.fillStyle = "#e55a20";
      g.font = '600 16px "Inter Variable", sans-serif';
      g.letterSpacing = "2px";
      g.fillText("0" + number + "    /    ORBIT ONE     C1", 72, 249);
      g.letterSpacing = "-3px";
      g.fillStyle = "#161819";
      g.font = '560 67px "Inter Variable",sans-serif';
      title.split("|").forEach((str, i) => g.fillText(str, 68, 338 + 73 * i));
      g.fillStyle = "#545653";
      g.letterSpacing = "-.4px";
      g.font = '400 24px "Inter Variable",sans-serif';
      sub.split("|").forEach((str, i) => g.fillText(str, 72, 485 + 35 * i));
      g.font = '500 15px "Space Grotesk Variable",sans-serif';
      g.letterSpacing = "1px";
      g.fillText("DIMENSIONAL STUDY     /     MILLIMETRES", 72, 741);
      g.fillStyle = "#d5d6d1";
      g.fillRect(72, 683, 375, 3);
      g.fillStyle = "#f25c22";
      g.fillRect(72, 683, 375 * u, 3);
      return frame.toDataURL("image/jpeg", 0.94).split(",")[1];
    };
  });
  async function capture(name, params) {
    const result = await p.evaluate((params) => window.draw(params), params);
    writeFileSync(name, Buffer.from(result, "base64"));
  }
  const shots = [
    ["assembly", "Assembled", 29, 58, 1.02, 0, ""],
    ["explode", "Exploded", 28, 16, 0.99, 0, ""],
    ["pcb", "Exploded", 15, 64, 1.12, 0, "board"],
    ["reverse", "Contacts", 163, -62, 1.45, 0, ""],
    ["lift", "Transfer", 14, 35, 0.91, 2, ""],
    ["landing", "Transfer", 14, 35, 0.91, 3, ""],
    ["locked", "Transfer", 14, 40, 0.91, 5, ""],
  ];
  for (const [file, mode, az, elev, zoom, step, isolate] of shots)
    await capture(dir + "/" + file + ".png", {
      mode,
      az,
      elev,
      zoom,
      step,
      isolate,
    });
  const fps = 24,
    seconds = 22,
    total = fps * seconds;
  const ease = (t) => {
    const f = Math.min(1, Math.max(0, t));
    return f * f * (3 - 2 * f);
  };
  if (process.argv.includes("--stills")) process.exitCode = 0;
  else {
    for (let i = 0; i < total; i++) {
      const t = i / fps,
        u = i / (total - 1);
      let shot;
      if (t < 3)
        shot = [
          "Assembled",
          -22 + t * 14,
          55 + 3 * t,
          1.04,
          "One removable|controller",
          "40 × 48 × 13.9 mm capsule|22 mm wrist strap",
          1,
        ];
      else if (t < 8)
        shot = [
          "Exploded",
          8 + (t - 3) * 5,
          38 - 22 * ease((t - 3) / 3),
          1.39 - 0.41 * ease((t - 3) / 3),
          "Inside the|capsule",
          "Cover glass, AMOLED, shell,|main board, cell and contact back.",
          2,
        ];
      else if (t < 11)
        shot = [
          "Exploded",
          -18 + (t - 8) * 14,
          54 + 8 * (t - 8),
          1.16,
          "The main|board",
          "35 × 41 mm placement study|ESP32-S3, audio and power.",
          3,
        ];
      else if (t < 14)
        shot = [
          "Contacts",
          145 + (t - 11) * 13,
          -58 - (t - 11) * 5,
          1.45,
          "Five live|contacts",
          "Two grounds, TX, RX and seat|detect. Three spare lands.",
          4,
        ];
      else {
        const k = (t - 14) / 1.4;
        const a =
          k < 1
            ? [
                "Withdraw the|orange fork",
                "Stop the program. Power down|the body and pull the fork 45 mm.",
              ]
            : k < 2
              ? [
                  "Lift the|capsule",
                  "The strap stays behind. The|battery travels with the core.",
                ]
              : k < 3
                ? [
                    "Align the|side key",
                    "The robot has a matching socket|and its own power supply.",
                  ]
                : k < 4
                  ? [
                      "Lower onto|spring pins",
                      "The socket floor supports the case.|The springs carry data only.",
                    ]
                  : [
                      "Lock, then|identify",
                      "Secure the fork. Confirm the MX1|body ID before a bench test.",
                    ];
        shot = [
          "Transfer",
          17 - (t - 14) * 1.5,
          35 + 1.5 * (t - 14),
          0.92,
          ...a,
          5,
        ];
      }
      const [mode, az, elev, zoom, title, sub, number] = shot;
      await capture(dir + "/" + String(i).padStart(4, "0") + ".jpg", {
        mode,
        az,
        elev,
        zoom,
        title,
        sub,
        number,
        u,
        step: Math.max(0, Math.min(5, (t - 14) / 1.4)),
        isolate: number === 3 ? "board" : "",
        spacing: 100 * ease((t - 3) / 3),
      });
      if (i % 48 === 0) console.log(i, new Date().toISOString());
    }
    const r = spawnSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-y",
        "-framerate",
        String(fps),
        "-i",
        dir + "/%04d.jpg",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "16",
        "-threads",
        "3",
        "-preset",
        "fast",
        "-movflags",
        "+faststart",
        out + "/Orbit-One-C1.mp4",
      ],
      { stdio: "inherit" },
    );
    if (r.status) throw Error("Film encoding failed");
  }
} finally {
  await browser.close();
  await vite.close();
}
