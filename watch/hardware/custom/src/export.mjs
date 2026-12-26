import { build } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const folder = "watch/hardware/custom";
const res = await build({
  configFile: false,
  publicDir: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    write: false,
    lib: {
      entry: resolve(folder + "/src/standalone.tsx"),
      name: "OrbitOne",
      formats: ["iife"],
    },
  },
});
const files = [res].flat().flatMap((r) => r.output);
const css = files
  .filter((f) => f.fileName.endsWith(".css"))
  .map((f) => f.source)
  .join("");
const code = files.find((f) => f.type === "chunk").code;
const logo = readFileSync("watch/console/public/mark.svg", "base64");
const model = readFileSync("watch/console/public/orbit-c1.json", "utf8");
const file =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Orbit One · Mechanical study</title><style>' +
  css +
  '</style><div id="root"></div><script id="orbit-model" type="application/json">' +
  model +
  "</script><script>" +
  code
    .replaceAll("/mark.svg", "data:image/svg+xml;base64," + logo)
    .replaceAll("</script", "<\\/script") +
  "</script></html>";
writeFileSync(folder + "/Orbit-One.html", file);
