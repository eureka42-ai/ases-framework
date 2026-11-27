import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { access, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { importAses300, readCatalog, renderProductRequirementsMarkdown, syncProductRequirements, updateRequirement } from "./catalog.js";

async function setup(items: Array<{ title: string; acceptance: string }>) {
  const root = await mkdtemp(join(tmpdir(), "ases-sync-"));
  const source = join(root, "REQ-301-plus.md");
  await writeFile(source, renderProductRequirementsMarkdown(items));
  return { root, source };
}

test("sync creates a product catalog with any count from REQ-301", async () => {
  const { root, source } = await setup([{ title: "Agendar consulta", acceptance: "3 cliques" }, { title: "Cancelar", acceptance: "até 24h" }]);
  const result = await syncProductRequirements(source, root, "clinica");
  assert.equal(result.count, 2);
  const catalog = await readCatalog(root, "clinica");
  assert.deepEqual(catalog.requirements.map((r) => [r.id, r.title, r.acceptanceCriteria]), [["REQ-301", "Agendar consulta", "3 cliques"], ["REQ-302", "Cancelar", "até 24h"]]);
});

test("sync keeps state of existing ids and reports added ones", async () => {
  const items = [{ title: "A", acceptance: "a" }, { title: "B", acceptance: "b" }];
  const { root, source } = await setup(items);
  await syncProductRequirements(source, root, "p");
  await updateRequirement(root, "REQ-301", "READY", { productId: "p" });
  await writeFile(source, renderProductRequirementsMarkdown([...items, { title: "C", acceptance: "c" }]));
  const result = await syncProductRequirements(source, root, "p");
  assert.deepEqual(result.added, ["REQ-303"]);
  assert.equal((await readCatalog(root, "p")).requirements.find((r) => r.id === "REQ-301")?.status, "READY");
});

test("sync refuses to drop an id that has evidence", async () => {
  const { root, source } = await setup([{ title: "A", acceptance: "a" }, { title: "B", acceptance: "b" }]);
  await syncProductRequirements(source, root, "p");
  await writeFile(join(root, "ev.txt"), "ok");
  await updateRequirement(root, "REQ-302", "VERIFIED", { productId: "p", evidence: "ev.txt", executionContext: "teste" });
  const before = await readFile(join(root, ".ases", "catalogs", "products", "p.json"), "utf8");
  await writeFile(source, renderProductRequirementsMarkdown([{ title: "A", acceptance: "a" }]));
  await assert.rejects(syncProductRequirements(source, root, "p"));
  assert.equal(await readFile(join(root, ".ases", "catalogs", "products", "p.json"), "utf8"), before);
});

const ASES300 = resolve("FONTES_ASES_PARA_DESKTOP_FRAMEWORK/markdown/ASES-300_DOCUMENTACAO_INTEGRAL.md");
async function withOnlineMarks(marks: unknown, sha?: string) {
  const root = await mkdtemp(join(tmpdir(), "ases-online-"));
  const hash = sha ?? createHash("sha256").update(await readFile(ASES300)).digest("hex");
  await mkdir(join(root, ".ases"));
  await writeFile(join(root, ".ases", "online-marks.json"), JSON.stringify({ schemaVersion: "1", source: "eureka42-online", catalogSha256: hash, marks }));
  return root;
}

test("import applies marks exported by the online version when the source hash matches", async () => {
  const root = await withOnlineMarks({ "REQ-001": { state: "READY" }, "REQ-002": { state: "N_A", reason: "sem interface" } });
  const result = await importAses300(ASES300, root);
  assert.deepEqual(result.onlineMarks, { applied: 2 });
  const catalog = await readCatalog(root);
  const byId = new Map(catalog.requirements.map((r) => [r.id, r]));
  assert.equal(byId.get("REQ-001")?.status, "READY");
  assert.equal(byId.get("REQ-002")?.status, "N_A");
  assert.equal(byId.get("REQ-002")?.waiver?.justification, "sem interface");
  assert.equal(byId.get("REQ-003")?.status, "PENDING");
});

test("import ignores online marks made against another version of the source", async () => {
  const root = await withOnlineMarks({ "REQ-001": { state: "READY" } }, "0".repeat(64));
  const result = await importAses300(ASES300, root);
  assert.deepEqual(result.onlineMarks, { applied: 0, ignored: "SHA_MISMATCH" });
  const catalog = await readCatalog(root);
  assert.ok(catalog.requirements.every((r) => r.status === "PENDING"));
});

test("invalid online marks fail the import without writing the catalog", async () => {
  for (const marks of [{ "REQ-999": { state: "READY" } }, { "REQ-002": { state: "N_A", reason: "  " } }, { "REQ-002": { state: "VERIFIED" } }]) {
    const root = await withOnlineMarks(marks);
    await assert.rejects(importAses300(ASES300, root), /online-marks/);
    await assert.rejects(access(join(root, ".ases", "catalogs", "ases-300.json")));
  }
});

test("import without online marks keeps working as before", async () => {
  const root = await mkdtemp(join(tmpdir(), "ases-plain-"));
  const result = await importAses300(ASES300, root);
  assert.equal(result.count, 300);
  assert.equal(result.onlineMarks, undefined);
});
