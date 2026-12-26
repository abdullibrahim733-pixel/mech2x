import profiles from "../../modules/profiles.json" with { type: "json" };

export const machines = new Map(profiles.map((p) => [p.id, p]));
const readings = {
  joints: "32° / 80° / 15°",
  torque: "0.0 Nm",
  temp: "23 °C",
  range: "2.6 m",
  speed: "0 m/s",
  battery: "86%",
  tilt: "1.2°",
  feet: "4 / 4",
  light: "640 lx",
  voltage: "5.0 V",
  current: "0.24 A",
  watts: "1.2 W",
};
export function check(ok, message) {
  if (!ok) throw new Error(message);
}
export function validPackage(p) {
  const machine = machines.get(p?.id);
  check(
    machine &&
      typeof p.program === "string" &&
      p.program.trim() &&
      /^[\w .-]{1,36}$/.test(p.program) &&
      typeof p.version === "string" &&
      /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(p.version) &&
      Array.isArray(p.steps) &&
      p.steps.length > 0 &&
      p.steps.length <= 8 &&
      p.steps.every((s) => machine.steps.includes(s)),
    "Invalid profile or unsupported sensor",
  );
  return {
    ...machine,
    program: p.program.trim(),
    version: p.version,
    steps: p.steps,
  };
}
export const emptyDock = () => ({
  id: null,
  loaded: false,
  running: false,
  ticks: 0,
  sample: "",
  package: null,
});
export function initialLibrary() {
  return {
    packages: profiles,
    files: [
      {
        id: "intro",
        title: "Orbit field notes.md",
        kind: "Markdown",
        body: "# Orbit One\n\nTap the time to open the timer. The crown opens apps.\n\n## Bench checklist\n\n- Confirm the body ID.\n- Deploy a matching program.\n- Run one sensor loop, then stop and detach.",
      },
      {
        id: "review",
        title: "Review a project",
        kind: "Prompt",
        body: "Summarize the project structure and list three useful checks before the next hardware test. Do not edit any files.",
      },
      {
        id: "log",
        title: "Bench log.txt",
        kind: "Text",
        body: "First test — check the USB clock, touch input and serial heartbeat.",
      },
    ],
  };
}

export function createSimulator(library, persist, started) {
  const state = {
    ...library,
    dock: emptyDock(),
    events: [],
    job: null,
    timer: null,
  };
  function log(message) {
    state.events.unshift({ id: crypto.randomUUID(), at: Date.now(), message });
    state.events.length = Math.min(state.events.length, 80);
  }
  function save(files, packages) {
    persist({ files, packages });
    Object.assign(state, { files, packages });
  }
  function action(a) {
    const d = state.dock;
    switch (a.type) {
      case "attach":
        check(machines.has(a.id) && !d.id, "Detach the current machine first");
        state.dock = { ...emptyDock(), id: a.id };
        log("Simulator identified " + machines.get(a.id).name);
        break;
      case "detach":
        state.dock = emptyDock();
        log("Simulator disconnected · loop stopped");
        break;
      case "deploy": {
        check(
          d.id === a.id && !d.running,
          "Stop the loop and check the body ID",
        );
        const p = validPackage(state.packages.find((p) => p.id === a.id));
        Object.assign(d, emptyDock(), { id: p.id, loaded: true, package: p });
        log("Deployed " + p.program + " to simulator");
        break;
      }
      case "run":
        check(
          d.loaded && d.id === a.id && !d.running,
          "Deploy a matching program first",
        );
        d.running = true;
        log("Simulator started " + d.package.program);
        break;
      case "stop":
        d.running = false;
        log("Simulator stopped");
        break;
      case "package": {
        const p = validPackage(a.profile);
        check(!d.running || p.id !== d.id, "Stop this loop first");
        save(
          state.files,
          state.packages.map((old) => (old.id === p.id ? p : old)),
        );
        if (d.id === p.id) state.dock = { ...emptyDock(), id: p.id };
        log("Installed " + p.program + " v" + p.version);
        break;
      }
      case "save": {
        const f = a.file;
        check(
          typeof f?.body === "string" &&
            f.body.length <= 16000 &&
            typeof f.title === "string" &&
            f.title.trim() &&
            f.title.length <= 90 &&
            ["Text", "Prompt", "Markdown"].includes(f.kind),
          "Check the title and body (16,000 characters max)",
        );
        const old = state.files.find((i) => i.id === f.id);
        check(old || state.files.length < 100, "Library full");
        const file = {
          id: old?.id ?? crypto.randomUUID(),
          title: f.title.trim(),
          kind: f.kind,
          body: f.body,
        };
        save(
          [file, ...state.files.filter((i) => i.id !== file.id)],
          state.packages,
        );
        log("Saved " + file.title);
        break;
      }
      case "delete":
        save(
          state.files.filter((i) => i.id !== a.id),
          state.packages,
        );
        log("Removed library entry");
        break;
      case "timer":
        check(
          Number.isInteger(a.seconds) && a.seconds >= 0 && a.seconds <= 86400,
          "Choose up to 24 hours",
        );
        state.timer = a.seconds ? Date.now() + a.seconds * 1000 : null;
        log(a.seconds ? "Timer started" : "Timer cleared");
        break;
      default:
        throw new Error("Unknown action");
    }
  }
  function tick() {
    const d = state.dock;
    if (!d.running) return;
    const steps = d.package.steps;
    const sensor = steps[d.ticks++ % steps.length];
    d.sample = sensor + " · " + readings[sensor];
  }
  log(started);
  return { state, log, action, tick };
}
