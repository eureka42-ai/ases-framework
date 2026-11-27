import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readCatalog, renderProductRequirementsMarkdown, syncProductRequirements, updateRequirement } from "./catalog.js";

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
