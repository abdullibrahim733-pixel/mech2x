import { createSimulator, initialLibrary } from "../../bridge/simulator.mjs";
import type { Action, State } from "./model";

const storageKey = "mech2x.orbit.demo.v1";
function loadLibrary() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (Array.isArray(saved?.files) && saved?.packages?.length) return saved;
  } catch {
    // A visitor can still run the simulator if storage is unavailable.
  }
  return initialLibrary();
}
const engine = createSimulator(
  loadLibrary(),
  (library: unknown) =>
    sessionStorage.setItem(storageKey, JSON.stringify(library)),
  "Browser simulator started",
);
window.setInterval(engine.tick, 1000);
export function simulate(action?: Action): State {
  if (action) engine.action(action);
  return structuredClone({
    ...engine.state,
    host: "Browser demo",
    phone: false,
    agents: false,
    origin: "",
    vps: "",
    usb: { configured: false, online: false, status: "", note: "" },
  });
}
