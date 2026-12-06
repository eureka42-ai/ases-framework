import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cliPath = fileURLToPath(new URL("../packages/cli/dist/bin.js", import.meta.url));
const invoke = (...args) => execFileSync(process.execPath, [cliPath, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const { version: cliVersion } = JSON.parse(await readFile(fileURLToPath(new URL("../packages/cli/package.json", import.meta.url)), "utf8"));
assert.equal(invoke("--version").trim(), cliVersion);
assert.match(invoke("welcome", "--no-color"), /EUREKA42/);
const workspace = await mkdtemp(join(tmpdir(), "ases-ci-smoke-"));
try {
  const result = JSON.parse(invoke("init", workspace, "--json"));
  assert.equal(result.status, "initialized");
  const config = JSON.parse(await readFile(join(workspace, ".ases", "config.json"), "utf8"));
  assert.equal(config.project.privacy, "local-only");
  process.stdout.write("PASS CLI smoke (version, brand, init)\n");
} finally {
  await rm(workspace, { recursive: true, force: true });
}

// ases ui: starts, serves the app with the session key, refuses requests without it, and stops.
const { spawn } = await import("node:child_process");
const uiWorkspace = await mkdtemp(join(tmpdir(), "ases-ui-smoke-"));
const ui = spawn(process.execPath, [cliPath, "ui", uiWorkspace, "--no-open", "--json"], { stdio: ["ignore", "pipe", "pipe"] });
try {
  const line = await new Promise((resolve, reject) => {
    let out = "";
    ui.stdout.on("data", (d) => { out += d; if (out.includes("\n")) resolve(out.split("\n")[0]); });
    ui.on("exit", (code) => reject(new Error(`ases ui exited early (${code})`)));
  });
  const { url, port } = JSON.parse(line);
  const page = await fetch(url);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /<div id="root">/);
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/project`)).status, 401);
  process.stdout.write("PASS ases ui smoke (serve with key, reject without key)\n");
} finally {
  ui.kill();
  await rm(uiWorkspace, { recursive: true, force: true });
}
