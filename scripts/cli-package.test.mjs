import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cliDir = fileURLToPath(new URL("../packages/cli/", import.meta.url));

// packages/cli lists its dist files one by one, so a new module can be built and tested
// locally yet be missing from the published tarball. Pack (dry run) and check that every
// relative import of a packed module is packed too.
test("@eureka42/ases-cli tarball contains every module its code imports", () => {
  const output = execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: cliDir, encoding: "utf8", shell: process.platform === "win32", stdio: ["ignore", "pipe", "pipe"] });
  const packed = new Set(JSON.parse(output)[0].files.map((file) => file.path.replaceAll("\\", "/")));
  const pkg = JSON.parse(readFileSync(new URL("../packages/cli/package.json", import.meta.url), "utf8"));
  for (const bin of Object.values(pkg.bin)) assert.ok(packed.has(bin), `bin ausente do pacote: ${bin}`);
  const missing = [];
  for (const file of packed) {
    if (!/^dist\/[^/]+\.js$/.test(file)) continue;
    const source = readFileSync(new URL(`../packages/cli/${file}`, import.meta.url), "utf8");
    for (const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*)["'](\.{1,2}\/[^"']+)["']/g)) {
      const target = posix.normalize(posix.join(posix.dirname(file), match[1]));
      if (!packed.has(target)) missing.push(`${file} -> ${target}`);
    }
  }
  assert.deepEqual(missing, [], "adicione os arquivos ao campo files de packages/cli/package.json");
});
