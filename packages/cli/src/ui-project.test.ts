import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defaultUiProject } from "./ui-model.js";
import { UiProjectError, loadUiState, quarantineUiProject, saveUiAnswers, saveUiProject, slugify } from "./ui-project.js";

const ws = () => mkdtemp(join(tmpdir(), "ases-ui-project-"));

test("loading an empty workspace writes nothing", async () => {
  const root = await ws();
  const state = await loadUiState(root);
  assert.equal(state.revision, "none");
  assert.equal(state.catalog.imported, false);
  assert.deepEqual(await readdir(root), []);
});

test("save creates only project.json and rejects a stale revision", async () => {
  const root = await ws();
  const { revision } = await saveUiProject(root, defaultUiProject(), "none");
  assert.deepEqual(await readdir(join(root, ".ases")), ["project.json"]);
  await saveUiProject(root, { ...defaultUiProject(), problem: "a" }, revision);
  await assert.rejects(saveUiProject(root, defaultUiProject(), revision), (e: unknown) => e instanceof UiProjectError && e.code === "CONFLICT");
});

test("an external edit makes the previous revision stale", async () => {
  const root = await ws();
  const { revision } = await saveUiProject(root, defaultUiProject(), "none");
  await writeFile(join(root, ".ases", "project.json"), JSON.stringify({ ...defaultUiProject(), users: "cli" }));
  await assert.rejects(saveUiProject(root, defaultUiProject(), revision), (e: unknown) => e instanceof UiProjectError && e.code === "CONFLICT");
});

test("an invalid project file is reported and left untouched", async () => {
  const root = await ws();
  await mkdir(join(root, ".ases"));
  const raw = '{"schemaVersion":"9"}';
  await writeFile(join(root, ".ases", "project.json"), raw);
  await assert.rejects(loadUiState(root), (e: unknown) => e instanceof UiProjectError && e.code === "INVALID" && Array.isArray(e.details));
  assert.equal(await readFile(join(root, ".ases", "project.json"), "utf8"), raw);
  const moved = await quarantineUiProject(root);
  assert.match(moved, /project\.json\.invalid-/);
  assert.equal((await loadUiState(root)).project.level, 2);
});

test("ADR status is read from line 3", async () => {
  const root = await ws();
  await mkdir(join(root, "docs", "adr"), { recursive: true });
  await writeFile(join(root, "docs", "adr", "ADR-001-linguagem.md"), "# ADR-001 — Linguagem: Python\n\nStatus: ACCEPTED\n");
  const state = await loadUiState(root);
  assert.deepEqual(state.adrs.map((a) => [a.id, a.status, a.title]), [["ADR-001", "ACCEPTED", "Linguagem: Python"]]);
});

test("answers draft wins over interview.json and changes the revision", async () => {
  const root = await ws();
  await mkdir(join(root, ".ases"));
  await writeFile(join(root, ".ases", "interview.json"), JSON.stringify({ answers: { name: "antigo", applicationType: "web", expectedScale: "small", sensitiveData: false } }));
  const first = await saveUiProject(root, defaultUiProject(), "none");
  const second = await saveUiAnswers(root, { name: "novo", applicationType: "api", expectedScale: "small", sensitiveData: false }, first.revision);
  assert.notEqual(second.revision, first.revision);
  assert.equal((await loadUiState(root)).answers?.name, "novo");
  await assert.rejects(saveUiProject(root, defaultUiProject(), first.revision), (e: unknown) => e instanceof UiProjectError && e.code === "CONFLICT");
});

test("slugify strips accents and spaces", () => {
  assert.equal(slugify("Clínica São José 2"), "clinica-sao-jose-2");
});

test("invalid answers are rejected and an invalid answers file is reported then restorable", async () => {
  const root = await ws();
  await assert.rejects(saveUiAnswers(root, undefined as unknown as never, "none"), (e: unknown) => e instanceof UiProjectError && e.code === "INVALID");
  await assert.rejects(saveUiAnswers(root, { name: 1 } as unknown as never, "none"), (e: unknown) => e instanceof UiProjectError && e.code === "INVALID");
  await mkdir(join(root, ".ases"));
  await writeFile(join(root, ".ases", "ui-answers.json"), "undefined");
  await assert.rejects(loadUiState(root), (e: unknown) => e instanceof UiProjectError && e.code === "INVALID");
  await quarantineUiProject(root);
  assert.equal((await loadUiState(root)).answers, null);
});

test("concurrent saves with the same revision: exactly one wins", async () => {
  const root = await ws();
  const results = await Promise.allSettled([saveUiProject(root, { ...defaultUiProject(), problem: "a" }, "none"), saveUiProject(root, { ...defaultUiProject(), problem: "b" }, "none")]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
  assert.ok(rejected.reason instanceof UiProjectError && rejected.reason.code === "CONFLICT");
});
