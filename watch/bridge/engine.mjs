import { readFileSync, mkdirSync, writeFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import { createSimulator, initialLibrary } from "./simulator.mjs";
export { machines, check, validPackage, emptyDock } from "./simulator.mjs";

export function createEngine(folder) {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const path = join(folder, "library.json");
  let library;
  try {
    library = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    library = initialLibrary();
  }
  function persist(data) {
    writeFileSync(path + ".tmp", JSON.stringify(data, null, 2), {
      mode: 0o600,
    });
    renameSync(path + ".tmp", path);
  }
  return createSimulator(library, persist, "Desktop bridge started");
}
