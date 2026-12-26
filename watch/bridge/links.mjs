import { spawn } from "node:child_process";
import { hostname } from "node:os";
import { SerialPort } from "serialport";
import { check, validPackage } from "./engine.mjs";

const cli = {
  codex: [
    "codex",
    "exec",
    "--sandbox",
    "read-only",
    "--skip-git-repo-check",
    "--ephemeral",
    "--ignore-user-config",
    "-",
  ],
  claude: [
    "claude",
    "--print",
    "--tools",
    "",
    "--no-session-persistence",
    "--permission-mode",
    "dontAsk",
  ],
};
export function commandFor(target, tool, alias) {
  check(
    ["desktop", "vps"].includes(target) && Object.hasOwn(cli, tool),
    "Unknown target or tool",
  );
  const command = cli[tool];
  if (target === "desktop") return command;
  return remote(alias, command.map((w) => w || "''").join(" "));
}
function remote(alias, command) {
  check(
    typeof alias === "string" &&
      /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,100}$/.test(alias),
    "Set ORBIT_VPS to a trusted SSH alias",
  );
  return [
    "ssh",
    "-oBatchMode=yes",
    "-oConnectTimeout=6",
    "-oStrictHostKeyChecking=yes",
    "-oClearAllForwardings=yes",
    alias,
    command,
  ];
}

export function links({ state, log }, config) {
  const alias = config.ORBIT_VPS;
  Object.assign(state, {
    host: hostname(),
    vps: alias || "",
    agents: config.ORBIT_AGENTS === "1",
    origin: config.ORBIT_ORIGIN || "",
    usb: {
      configured: !!config.ORBIT_USB,
      online: false,
      status: "",
      note: "",
    },
  });
  let active = null;
  function stop() {
    if (!active) return;
    const task = active;
    task.job.status = "stopping";
    function kill(signal) {
      if (!task.child.pid || task !== active) return;
      try {
        process.kill(-task.child.pid, signal);
      } catch {}
    }
    kill("SIGTERM");
    setTimeout(() => kill("SIGKILL"), 1500).unref();
  }
  function start({ target, tool, prompt }) {
    check(!active, "A job is already running");
    const probe = tool === "probe",
      backup = tool === "backup";
    if (backup || probe) target = "vps";
    check(
      probe || backup || state.agents,
      "Live agents are off. Start with ORBIT_AGENTS=1 to enable them.",
    );
    check(
      probe ||
        backup ||
        (typeof prompt === "string" && prompt.trim() && prompt.length <= 16000),
      "Enter a prompt",
    );
    const backupCommand =
      'umask 077 && mkdir -p "$HOME/.mech2x" && cd "$HOME/.mech2x" && tmp=$(mktemp .orbit.XXXXXXXX) && cat > "$tmp" && mv "$tmp" library.json && echo "Saved ~/.mech2x/library.json"';
    const [file, ...args] = probe
      ? remote(alias, "hostname && uptime")
      : backup
        ? remote(alias, backupCommand)
        : commandFor(target, tool, alias);
    const job = (state.job = {
      target,
      tool,
      status: "running",
      output: "",
      at: Date.now(),
    });
    log("Started " + tool + " · " + job.target);
    const env = { ...process.env };
    for (const k of Object.keys(env)) if (k.startsWith("ORBIT_")) delete env[k];
    const child = spawn(file, args, {
      cwd: config.ORBIT_WORKSPACE || process.cwd(),
      env,
      detached: true,
    });
    active = { job, child };
    const timeout = setTimeout(stop, probe ? 15000 : 180000);
    function collect(data) {
      job.output = (job.output + data).slice(-16000);
    }
    child.stdout.on("data", collect);
    let errors = "";
    child.stderr.on("data", (data) => {
      errors = (errors + data).slice(-3000);
    });
    child.on("error", (e) => collect(e.message));
    child.stdin.on("error", () => {});
    child.stdin.end(
      probe
        ? ""
        : backup
          ? JSON.stringify({ files: state.files, packages: state.packages })
          : prompt,
    );
    child.on("close", (code) => {
      clearTimeout(timeout);
      job.status =
        job.status === "stopping"
          ? "stopped"
          : code === 0
            ? "complete"
            : "failed";
      if (code !== 0) collect(errors);
      log(tool + " · " + job.status);
      active = null;
      if (job.status === "complete") send("RESULT " + plain(job.output));
    });
  }

  const usb = state.usb;
  let port,
    last = 0,
    pending = "",
    clock = 0;
  const plain = (s) => s.replace(/[^ -~]/g, " ").slice(0, 768);
  function send(line) {
    if (port?.isOpen) port.write(line + "\n");
  }
  if (config.ORBIT_USB) {
    port = new SerialPort({ path: config.ORBIT_USB, baudRate: 115200 });
    port.on("error", (e) => {
      usb.online = false;
      log("USB error · " + e.message);
    });
    port.on("close", () => {
      usb.online = false;
      log("USB disconnected");
    });
    port.on("data", (chunk) => {
      pending += chunk.toString();
      const lines = pending.split("\n");
      pending = lines.pop().slice(-1024);
      for (const raw of lines) {
        const line = raw.trim();
        if (line.startsWith("ORBIT1 ")) {
          if (!usb.online) {
            clock = 0;
            log("USB watch connected");
          }
          last = Date.now();
          usb.online = true;
          usb.status = line.slice(7, 120);
          if (last - clock > 30000) {
            clock = last;
            send(
              "TIME " +
                Math.floor(last / 1000 - new Date().getTimezoneOffset() * 60),
            );
          }
        } else if (usb.online && line.startsWith("ACK ")) {
          usb.note = line.slice(4, 120);
          log("Watch · " + usb.note);
        } else if (usb.online && line === "CANCEL") stop();
        else if (usb.online && /^ASK (codex|claude)$/.test(line)) {
          const f = state.files.find(
            (f) => f.id === usb.pinned && f.kind === "Prompt",
          );
          try {
            check(f && plain(f.body) === usb.prompt, "Pin this prompt again");
            start({
              target: "desktop",
              tool: line.slice(4),
              prompt: usb.prompt,
            });
            send("RESULT Job started");
          } catch (e) {
            send("RESULT " + plain(e.message));
          }
        }
      }
    });
  }
  const poll = setInterval(() => {
    if (Date.now() - last > 3500) usb.online = false;
  }, 1000);
  return {
    start,
    stop,
    close() {
      clearInterval(poll);
      stop();
      if (port?.isOpen) port.close();
    },
    wire(a) {
      check(usb.online, "USB watch offline");
      if (a.op === "pin") {
        const f = state.files.find((f) => f.id === a.id);
        check(f, "File missing");
        check(
          f.kind !== "Prompt" || plain(f.body) === f.body,
          "USB prompts must be a single line of up to 768 printable ASCII characters",
        );
        usb.pinned = f.id;
        usb.prompt = plain(f.body);
        send((f.kind === "Prompt" ? "PROMPT " : "NOTE ") + usb.prompt);
      } else if (a.op === "load") {
        const p = validPackage(state.packages.find((p) => p.id === a.id));
        send("LOAD " + p.id + " " + p.steps.join(","));
      } else {
        check(["RUN", "STOP", "TEST"].includes(a.op), "Invalid USB request");
        send(a.op);
      }
      usb.note = "Awaiting watch acknowledgement";
    },
  };
}
