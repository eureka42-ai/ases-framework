import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("@eureka42/framework exposes eureka42-framework and runs the pinned CLI", () => {
  const pkg = JSON.parse(readFileSync(new URL("../packages/framework/package.json", import.meta.url), "utf8"));
  const cli = JSON.parse(readFileSync(new URL("../packages/cli/package.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(pkg.bin), ["eureka42-framework"]);
  assert.equal(pkg.dependencies["@eureka42/ases-cli"], cli.version);
  const out = execFileSync(process.execPath, [new URL("../packages/framework/bin.js", import.meta.url).pathname, "--version"], { encoding: "utf8" });
  assert.match(out, new RegExp(`^${cli.version.replaceAll(".", "\\.")}`));
});
