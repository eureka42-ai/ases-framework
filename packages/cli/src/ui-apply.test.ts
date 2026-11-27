import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { checkArchitectureContracts } from "./architecture-contracts.js";
import { defaultUiProject, type UiProject } from "./ui-model.js";
import { UiApplyError, applyUiPlan, buildUiPlan, setAdrStatus } from "./ui-apply.js";
import { loadUiState, saveUiAnswers, saveUiProject } from "./ui-project.js";

async function listAll(root: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (dir: string) => { for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) await walk(p); else out.push(relative(root, p)); } };
  await walk(root);
  return out.sort();
}

async function setup(project: Partial<UiProject> = {}, language = "Python", framework = "FastAPI") {
  const root = await mkdtemp(join(tmpdir(), "ases-ui-apply-"));
  const { revision } = await saveUiProject(root, { ...defaultUiProject(), framework, ...project }, "none");
  await saveUiAnswers(root, { name: "Clínica", applicationType: "api", language, database: "PostgreSQL", hosting: "Cloudflare", expectedScale: "small", sensitiveData: false }, revision);
  return root;
}

test("level 1 plan lists spec, config and ADRs without writing", async () => {
  const root = await setup();
  const before = await listAll(root);
  const plan = await buildUiPlan(root, 1);
  for (const f of [".ases/config.json", ".ases/interview.json", ".ases/SPEC.md"]) assert.ok(plan.create.includes(f), f);
  assert.ok(plan.create.some((f) => /^docs\/adr\/ADR-001-.+\.md$/.test(f)));
  assert.deepEqual(plan.conflicts, []);
  assert.deepEqual(await listAll(root), before);
});

test("applying level 1 creates exactly the planned files", async () => {
  const root = await setup();
  const before = await listAll(root);
  const plan = await buildUiPlan(root, 1);
  await applyUiPlan(root, 1, plan.hash);
  const created = (await listAll(root)).filter((f) => !before.includes(f));
  assert.deepEqual(created.sort(), [...plan.create].sort());
  assert.match(await readFile(join(root, plan.create.find((f) => f.startsWith("docs/adr/ADR-001"))!), "utf8"), /^# ADR-001 — .+\n\nStatus: PROPOSED\n/);
});

test("a stale plan hash is rejected", async () => {
  const root = await setup();
  const plan = await buildUiPlan(root, 1);
  await assert.rejects(applyUiPlan(root, 2, plan.hash), (e: unknown) => e instanceof UiApplyError && e.code === "PLAN_CHANGED");
});

test("an existing AGENTS.md conflicts and nothing is written", async () => {
  const root = await setup();
  await writeFile(join(root, "AGENTS.md"), "# Minhas regras\n");
  const before = await listAll(root);
  const plan = await buildUiPlan(root, 2);
  assert.ok(plan.conflicts.some((c) => c.path === "AGENTS.md"), JSON.stringify(plan.conflicts));
  await assert.rejects(applyUiPlan(root, 2, plan.hash), (e: unknown) => e instanceof UiApplyError && e.code === "PLAN_CONFLICT");
  assert.deepEqual(await listAll(root), before);
});

test("level 3 without a template is unavailable", async () => {
  const root = await setup({}, "Java", "Spring Boot");
  await assert.rejects(buildUiPlan(root, 3), (e: unknown) => e instanceof UiApplyError && e.code === "TEMPLATE_UNAVAILABLE");
});

test("level 3 puts the skeleton in app/", async () => {
  const root = await setup();
  const plan = await buildUiPlan(root, 3);
  assert.ok(plan.create.includes("app/pyproject.toml") || plan.create.some((f) => f.startsWith("app/")));
});

test("accepting an ADR is seen by the architecture check", async () => {
  const root = await setup();
  const plan = await buildUiPlan(root, 1);
  await applyUiPlan(root, 1, plan.hash);
  const adr = (await loadUiState(root)).adrs[0]!;
  await setAdrStatus(root, adr.id, "ACCEPTED");
  await mkdir(join(root, "docs", "architecture"), { recursive: true });
  await writeFile(join(root, "docs", "architecture", "contracts.json"), JSON.stringify({ schemaVersion: "1", contracts: [{ id: "adr-check", adrId: adr.id, adrPath: adr.path, assertions: [{ id: "schema-version", kind: "json-pointer-equals", path: ".ases/project.json", pointer: "/schemaVersion", expected: "1" }] }] }));
  const report = await checkArchitectureContracts(root);
  assert.equal(report.contracts[0]?.adrStatus, "ACCEPTED");
});

test("re-planning an applied level 2 creates nothing and re-applying is a no-op", async () => {
  const root = await setup();
  const first = await buildUiPlan(root, 2);
  await applyUiPlan(root, 2, first.hash);
  const again = await buildUiPlan(root, 2);
  assert.deepEqual(again.create, [], JSON.stringify(again.create));
  const before = await listAll(root);
  await applyUiPlan(root, 2, again.hash);
  assert.deepEqual(await listAll(root), before);
});
