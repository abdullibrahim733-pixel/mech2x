import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { SerialPort } from "serialport";
import { body } from "../../modules/body.mjs";
import { createEngine } from "../bridge/engine.mjs";
import { links } from "../bridge/links.mjs";

test("body honors only addressed reads, including split frames", () => {
  const port = new EventEmitter();
  let reply = "";
  port.write = (s) => (reply += s);
  const end = body(port, "arm", () => 42);
  port.emit(
    "data",
    "MX1 READ dog tilt\nMX1 WRITE arm joints\nMX1 READ arm volts\nMX1 RE",
  );
  port.emit("data", "AD arm torque\r\n");
  end();
  assert.equal(reply, "MX1 VALUE arm torque 42\n");
});
async function until(f) {
  for (let i = 0; i < 100; i++) {
    if (f()) return;
    await delay(30);
  }
  assert.fail("Expected serial event did not arrive");
}
test(
  "bridge handshakes and dispatches USB commands over a real pseudo-terminal",
  { skip: !!spawnSync("socat", ["-V"]).error },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "orbit-tty-"));
    const a = join(dir, "watch"),
      b = join(dir, "bridge");
    const p = spawn("socat", [
      "pty,raw,echo=0,link=" + a,
      "pty,raw,echo=0,link=" + b,
    ]);
    t.after(() => {
      p.kill();
      rmSync(dir, { force: true, recursive: true });
    });
    await until(() => existsSync(b));
    const engine = createEngine(dir);
    const io = links(engine, { ORBIT_USB: b });
    const port = new SerialPort({ path: a, baudRate: 115200 });
    t.after(() => {
      io.close();
      if (port.isOpen) port.close();
    });
    let out = "";
    port.on("data", (bytes) => (out += bytes.toString()));
    await until(() => port.isOpen);
    port.write("ORBIT1 body=arm\n");
    await until(() => engine.state.usb.online);
    io.wire({ op: "load", id: "arm" });
    io.wire({ op: "pin", id: "review" });
    io.wire({ op: "RUN" });
    port.write("ACK Loop started\n");
    await until(
      () => out.includes("RUN\n") && engine.state.usb.note === "Loop started",
    );
    assert.match(
      out,
      /TIME \d+\nLOAD arm joints,torque,temp\nPROMPT Summarize/,
    );
    port.write("ASK codex\n");
    await until(() => out.includes("RESULT Live agents are off"));
    assert.equal(engine.state.job, null);
  },
);
