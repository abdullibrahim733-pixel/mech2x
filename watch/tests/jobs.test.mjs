import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { links } from "../bridge/links.mjs";
import { createEngine } from "../bridge/engine.mjs";

test("local CLI and simulated remote job lifecycle, without contacting a provider", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "orbit-jobs-"));
  const { PATH, HOME } = process.env;
  process.env.PATH = dir + ":/usr/bin:/bin";
  process.env.HOME = dir;
  t.after(() => {
    process.env.PATH = PATH;
    process.env.HOME = HOME;
    rmSync(dir, { recursive: true, force: true });
  });
  const fake = (name, body) =>
    writeFileSync(join(dir, name), "#!/bin/sh\n" + body + "\n", {
      mode: 0o700,
    });
  fake("codex", "cat");
  fake("claude", "sleep 60");
  // Simulate the SSH account in this temporary HOME. Only the bridge's
  // constant library-copy command gets executed here.
  fake(
    "ssh",
    'for last do :; done\ncase "$last" in "umask 077 "*) /bin/sh -c "$last";; *) echo "$last"; cat;; esac',
  );
  const engine = createEngine(dir),
    { state } = engine;
  const io = links(engine, {
    ORBIT_WORKSPACE: dir,
    ORBIT_AGENTS: "1",
    ORBIT_VPS: "test-box",
  });
  t.after(() => io.close());
  async function finish() {
    for (
      let i = 0;
      i < 100 && ["running", "stopping"].includes(state.job.status);
      i++
    )
      await delay(30);
    return state.job.status;
  }
  const prompt = "hello '+' --flag";
  io.start({ target: "desktop", tool: "codex", prompt });
  assert.equal(await finish(), "complete");
  assert.equal(state.job.output, prompt);
  io.start({ target: "desktop", tool: "claude", prompt });
  assert.throws(() => io.start({ target: "desktop", tool: "codex", prompt }));
  io.stop();
  assert.equal(await finish(), "stopped");
  io.start({ tool: "backup" });
  assert.equal(await finish(), "complete");
  const file = JSON.parse(readFileSync(join(dir, ".mech2x", "library.json")));
  assert.deepEqual(file, { packages: state.packages, files: state.files });
  io.start({ target: "vps", tool: "claude", prompt });
  assert.equal(await finish(), "complete");
  assert.ok(state.job.output.startsWith("claude --print"));
  assert.ok(state.job.output.endsWith(prompt));
});
