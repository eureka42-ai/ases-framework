import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./index.js";

const BIN = join(dirname(fileURLToPath(import.meta.url)), "bin.js");

function start(args: string[]) {
  const child = spawn(process.execPath, [BIN, "ui", ...args], { stdio: ["ignore", "pipe", "pipe"] });
  let out = "", err = "";
  child.stdout.on("data", (d) => { out += d; });
  child.stderr.on("data", (d) => { err += d; });
  const firstLine = new Promise<string>((ok, fail) => {
    child.stdout.on("data", () => { if (out.includes("\n")) ok(out.split("\n")[0]!); });
    child.on("exit", () => fail(new Error(`saiu: ${err}`)));
  });
  firstLine.catch(() => {}); // only awaited by tests that expect a running server
  const exit = new Promise<number | null>((ok) => child.on("exit", (code) => ok(code)));
  return { child, firstLine, exit, stderr: () => err };
}

test("ases ui --json prints the url and serves the api", async () => {
  const ws = await mkdtemp(join(tmpdir(), "ases-ui-cmd-"));
  const proc = start([ws, "--no-open", "--json"]);
  try {
    const info = JSON.parse(await proc.firstLine) as { url: string; port: number; workspace: string };
    assert.match(info.url, /^http:\/\/127\.0\.0\.1:\d+\/\?key=/);
    const key = new URL(info.url).searchParams.get("key");
    assert.equal((await fetch(`http://127.0.0.1:${info.port}/api/validation?key=${key}`)).status, 200);
  } finally { proc.child.kill(); await proc.exit; }
});

test("a busy port exits with code 2 and a clear message", async () => {
  const ws = await mkdtemp(join(tmpdir(), "ases-ui-cmd-"));
  const blocker = createServer();
  await new Promise<void>((ok) => blocker.listen(0, "127.0.0.1", ok));
  const port = (blocker.address() as { port: number }).port;
  try {
    const proc = start([ws, "--no-open", "--port", String(port)]);
    assert.equal(await proc.exit, 2);
    assert.match(proc.stderr(), new RegExp(`A porta ${port} está em uso`));
  } finally { blocker.close(); }
});

test("help lists the ui command", async () => {
  assert.match((await run(["help"])).output, /ui \[workspace\]/);
});
