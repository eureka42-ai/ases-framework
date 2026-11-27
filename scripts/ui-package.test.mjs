import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "packages", "cli", "dist");
const ASES300_SHA = "22e439ea514e1f365d3611a8644aac861f8c739054f8c35084a0e94e30302314";

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) out.push(...(e.isDirectory() ? await walk(join(dir, e.name)) : [join(dir, e.name)]));
  return out;
}

test("the built ui is copied into the cli and has no remote fonts", async () => {
  await stat(join(dist, "ui", "index.html"));
  for (const file of await walk(join(dist, "ui"))) {
    if (/\.(html|css|js)$/.test(file)) assert.ok(!(await readFile(file, "utf8")).includes("fonts.googleapis.com"), file);
  }
});

test("the bundled ASES-300 source keeps its hash", async () => {
  const content = await readFile(join(dist, "sources", "ASES-300_DOCUMENTACAO_INTEGRAL.md"));
  assert.equal(createHash("sha256").update(content).digest("hex"), ASES300_SHA);
});

test("the npm tarball ships the ui and ASES-300 but not ASES-500", () => {
  const [pack] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts", "./packages/cli"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  const paths = pack.files.map((f) => f.path);
  assert.ok(paths.includes("dist/ui/index.html"));
  assert.ok(paths.includes("dist/sources/ASES-300_DOCUMENTACAO_INTEGRAL.md"));
  assert.ok(paths.includes("dist/ui-server.js") && paths.includes("dist/open-browser.js"));
  assert.ok(!paths.some((p) => p.includes("ASES-500")));
});
