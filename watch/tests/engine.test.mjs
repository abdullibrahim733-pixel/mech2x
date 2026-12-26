import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createEngine, machines, validPackage } from "../bridge/engine.mjs";
import { bridge } from "../bridge/server.mjs";
import { commandFor } from "../bridge/links.mjs";
function folder(t) {
  const dir = mkdtempSync(join(tmpdir(), "orbit-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test("native firmware parser, timeouts, hot swap, wraparound and catalog parity", (t) => {
  const bin = join(folder(t), "loop");
  execFileSync("c++", [
    "-std=c++17",
    "-Wall",
    "-Werror",
    "watch/tests/loop.cpp",
    "-o",
    bin,
  ]);
  const lines = execFileSync(bin, { encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(
    lines,
    Array.from(machines.values(), (p) => p.id + " " + p.steps.join(",")),
  );
});
test("all five machines attach, deploy, run, repeat, stop, and detach safely", (t) => {
  const { state, action, tick } = createEngine(folder(t));
  for (const [id] of machines) {
    action({ type: "attach", id });
    assert.throws(() => action({ type: "run", id }));
    assert.throws(() => action({ type: "deploy", id: "fake" }));
    action({ type: "deploy", id });
    action({ type: "run", id });
    tick();
    const first = state.dock.sample;
    tick();
    tick();
    tick();
    assert.equal(state.dock.sample, first);
    action({ type: "stop" });
    tick();
    assert.equal(state.dock.ticks, 4);
    action({ type: "run", id });
    action({ type: "detach" });
    tick();
    assert.equal(state.dock.running, false);
    assert.equal(state.dock.id, null);
  }
});
test("local file and program edits persist while running state does not", (t) => {
  const dir = folder(t);
  const { state, action } = createEngine(dir);
  const p = { ...state.packages[0], steps: ["temp"] };
  action({ type: "package", profile: p });
  for (const steps of [["shell"], ["range"], [], Array(9).fill("temp")])
    assert.throws(() => validPackage({ ...p, steps }));
  const file = { title: "note", kind: "Prompt", body: "test" };
  action({ type: "save", file });
  assert.throws(() =>
    action({ type: "save", file: { ...file, body: "a".repeat(16001) } }),
  );
  action({ type: "attach", id: "arm" });
  const again = createEngine(dir);
  assert.equal(again.state.files[0].body, "test");
  assert.deepEqual(again.state.packages[0].steps, ["temp"]);
  assert.equal(again.state.dock.id, null);
});
test("agent targets and executable arguments are fixed", () => {
  assert.throws(() => commandFor("desktop", "toString"));
  assert.throws(() => commandFor("vps", "claude", "-oProxyCommand"));
  assert.throws(() => commandFor("vps", "codex", "remote && false"));
  assert.equal(commandFor("vps", "claude", "my-box")[0], "ssh");
  assert.ok(commandFor("desktop", "codex").includes("read-only"));
});
test("token, origin, transport and default job boundaries", async (t) => {
  const dir = folder(t);
  const origin = "https://orbit.example.com";
  assert.throws(() => bridge({ ORBIT_DATA: dir, ORBIT_ORIGIN: origin }));
  const token = "test-token-".repeat(4);
  const server = bridge({
    ORBIT_DATA: dir,
    ORBIT_ORIGIN: origin,
    ORBIT_TOKEN: token,
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/api/";
  const headers = { "X-Orbit": "1", authorization: "Bearer " + token, origin };
  assert.equal((await fetch(url + "state")).status, 403);
  assert.equal(
    (await fetch(url + "state", { headers: { "X-Orbit": "1" } })).status,
    401,
  );
  assert.equal(
    (
      await fetch(url + "state", {
        headers: { ...headers, origin: "https://untrusted.example" },
      })
    ).status,
    403,
  );
  assert.equal((await fetch(url + "state", { headers })).status, 200);
  const post = (data) =>
    fetch(url + "action", {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });
  assert.equal(
    (
      await post({
        type: "job",
        tool: "codex",
        target: "desktop",
        prompt: "test",
      })
    ).status,
    400,
  );
  assert.equal((await post({ type: "usb", op: "RUN" })).status, 400);
  assert.equal((await post({ type: "timer", seconds: 0.5 })).status, 400);
  assert.equal((await post({ type: "timer", seconds: 30 })).status, 200);
  assert.ok(
    (await (await fetch(url + "state", { headers })).json()).timer > Date.now(),
  );
});
