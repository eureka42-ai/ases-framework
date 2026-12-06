import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// fileURLToPath, not .pathname: on Windows .pathname gives "/C:/..." and node cannot find the file.
const bin = fileURLToPath(new URL("../packages/framework/bin.js", import.meta.url));
const pkg = JSON.parse(readFileSync(new URL("../packages/framework/package.json", import.meta.url), "utf8"));
const cli = JSON.parse(readFileSync(new URL("../packages/cli/package.json", import.meta.url), "utf8"));
const env = { ...process.env, EUREKA42_HOME: mkdtempSync(join(tmpdir(), "e42-")) };

test("@eureka42/framework exposes eureka42-framework and pins the CLI runtime", () => {
  assert.deepEqual(Object.keys(pkg.bin), ["eureka42-framework"]);
  assert.equal(pkg.dependencies["@eureka42/ases-cli"], cli.version);
  assert.ok(pkg.files.includes("update.js"));
  assert.equal(execFileSync(process.execPath, [bin, "--version"], { encoding: "utf8", env }).trim(), pkg.version);
  assert.match(execFileSync(process.execPath, [bin, "help"], { encoding: "utf8", env }), /EUREKA42/);
});

test("self-update compares stable versions and honors opt-outs", async () => {
  const { isNewer, updatesDisabled } = await import("../packages/framework/update.js");
  assert.equal(isNewer("1.2.0", "1.1.9"), true);
  assert.equal(isNewer("1.10.0", "1.9.0"), true);
  assert.equal(isNewer("1.1.0", "1.1.0"), false);
  assert.equal(isNewer("1.0.9", "1.1.0"), false);
  assert.equal(isNewer("2.0.0-beta.1", "1.1.0"), false);
  assert.equal(updatesDisabled({ EUREKA42_NO_UPDATE: "1" }), true);
  assert.equal(updatesDisabled({ CI: "true" }), true);
  assert.equal(updatesDisabled({}), false);
});
