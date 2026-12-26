import { build } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const result = await build({
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    lib: { entry: "src/view.js", name: "W1", formats: ["iife"] },
  },
});
const code = [result].flat()[0].output.find((o) => o.type === "chunk").code;
const html = readFileSync("src/view.html", "utf-8")
  .replace("MODEL_BASE64", readFileSync("cad/Orbit-W1.glb", "base64"))
  .replace("ENTRY_SCRIPT", () => code.replaceAll("</script", "<\\/script"));
writeFileSync("Orbit-W1.html", html);
writeFileSync(
  "../../console/public/W1-schematic.pdf",
  readFileSync("docs/Schematic.pdf"),
);
// The bridge only allows executable scripts from its own origin.
const web =
  html.slice(0, html.indexOf("<script>")) +
  '<script src="./W1-view.js"></script></body></html>';
writeFileSync(
  "../../console/public/waveshare.html",
  web
    .replace("docs/Schematic.pdf", "./W1-schematic.pdf")
    .replace("<head>", '<head><link rel="icon" href="./mark.svg">'),
);
writeFileSync("../../console/public/W1-view.js", code);
