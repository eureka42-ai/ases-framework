import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { defaultUiProject } from "./ui-model.js";
import { startUiServer } from "./ui-server.js";

const SOURCES = resolve("FONTES_ASES_PARA_DESKTOP_FRAMEWORK/markdown");

async function boot() {
  const parent = await mkdtemp(join(tmpdir(), "ases-ui-server-"));
  const workspace = join(parent, "pasta com espaço-ç");
  await mkdir(workspace);
  const staticDir = join(parent, "static");
  await mkdir(staticDir);
  await writeFile(join(staticDir, "index.html"), "<!doctype html><title>ases ui</title>");
  const server = await startUiServer({ workspace, staticDir, sourcesDir: SOURCES });
  const base = `http://127.0.0.1:${server.port}`;
  const api = (path: string, init: RequestInit = {}) => fetch(`${base}${path}${path.includes("?") ? "&" : "?"}key=${server.token}`, { ...init, headers: { "content-type": "application/json", origin: base, ...(init.headers ?? {}) } });
  return { server, workspace, base, api };
}

function rawGet(port: number, path: string, headers: Record<string, string>): Promise<number> {
  return new Promise((ok, fail) => { const r = request({ host: "127.0.0.1", port, path, headers }, (res) => { res.resume(); ok(res.statusCode ?? 0); }); r.on("error", fail); r.end(); });
}

test("requires the key and sets a strict cookie", async () => {
  const { server, base } = await boot();
  try {
    assert.equal((await fetch(`${base}/api/project`)).status, 401);
    const ok = await fetch(`${base}/?key=${server.token}`);
    assert.equal(ok.status, 200);
    const cookie = ok.headers.get("set-cookie") ?? "";
    assert.match(cookie, /HttpOnly/i); assert.match(cookie, /SameSite=Strict/i);
    assert.equal((await fetch(`${base}/api/project`, { headers: { cookie: cookie.split(";")[0]! } })).status, 200);
  } finally { await server.close(); }
});

test("rejects foreign Host and Origin and binds to loopback", async () => {
  const { server, api } = await boot();
  try {
    assert.equal(await rawGet(server.port, `/api/project?key=${server.token}`, { host: "evil.example" }), 403);
    assert.equal((await api("/api/project", { method: "PUT", headers: { origin: "http://evil.example" }, body: "{}" })).status, 403);
    assert.match(server.url, /^http:\/\/127\.0\.0\.1:\d+\/\?key=[0-9a-f]{64}$/);
  } finally { await server.close(); }
});

test("reads and plans without writing, in a path with spaces and accents", async () => {
  const { server, workspace, api } = await boot();
  try {
    assert.equal((await api("/api/project")).status, 200);
    assert.equal((await api("/api/plan", { method: "POST", body: JSON.stringify({ level: 1 }) })).status, 200);
    assert.deepEqual(await readdir(workspace), []);
  } finally { await server.close(); }
});

test("stale revision is 409 and invalid file is 422 then restorable", async () => {
  const { server, workspace, api } = await boot();
  try {
    const first = await api("/api/project", { method: "PUT", body: JSON.stringify({ project: defaultUiProject(), revision: "none" }) });
    assert.equal(first.status, 200);
    assert.equal((await api("/api/project", { method: "PUT", body: JSON.stringify({ project: defaultUiProject(), revision: "none" }) })).status, 409);
    await writeFile(join(workspace, ".ases", "project.json"), "{ quebrado");
    assert.equal((await api("/api/project")).status, 422);
    assert.equal((await api("/api/project/restore", { method: "POST", body: "{}" })).status, 200);
    assert.equal((await api("/api/project")).status, 200);
  } finally { await server.close(); }
});

test("imports the bundled catalog and requires a reason for N/A", async () => {
  const { server, workspace, api } = await boot();
  try {
    const imported = await (await api("/api/catalog/import", { method: "POST", body: JSON.stringify({ source: "bundled" }) })).json() as { count: number; hash: string };
    assert.equal(imported.count, 300);
    assert.equal(imported.hash, "22e439ea514e1f365d3611a8644aac861f8c739054f8c35084a0e94e30302314");
    assert.equal((await api("/api/requirements/REQ-002", { method: "POST", body: JSON.stringify({ state: "N_A" }) })).status, 400);
    assert.equal((await api("/api/requirements/REQ-002", { method: "POST", body: JSON.stringify({ state: "N_A", reason: "fora do escopo" }) })).status, 200);
    const catalog = JSON.parse(await readFile(join(workspace, ".ases", "catalogs", "ases-300.json"), "utf8")) as { requirements: Array<{ id: string; status: string }> };
    assert.equal(catalog.requirements.find((r) => r.id === "REQ-002")?.status, "N_A");
    const rows = await (await api("/api/requirements")).json() as unknown[];
    assert.equal(rows.length, 300);
  } finally { await server.close(); }
});

test("apply with a wrong hash is 409 and unknown routes serve the app", async () => {
  const { server, api } = await boot();
  try {
    assert.equal((await api("/api/apply", { method: "POST", body: JSON.stringify({ level: 1, hash: "x" }) })).status, 409);
    const page = await api("/qualquer/rota");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /ases ui/);
  } finally { await server.close(); }
});

test("odd keys and malformed bodies get JSON errors, and the cookie is scoped to the port", async () => {
  const { server, base, api } = await boot();
  try {
    const odd = await fetch(`${base}/api/project?key=${encodeURIComponent("é".repeat(64))}`);
    assert.equal(odd.status, 401);
    assert.match(odd.headers.get("content-type") ?? "", /json/);
    const bad = await api("/api/project", { method: "PUT", body: "{ quebrado" });
    assert.equal(bad.status, 400);
    assert.match(bad.headers.get("content-type") ?? "", /json/);
    const ok = await fetch(`${base}/?key=${server.token}`);
    assert.match(ok.headers.get("set-cookie") ?? "", new RegExp(`^ases_ui_${server.port}=`));
  } finally { await server.close(); }
});
