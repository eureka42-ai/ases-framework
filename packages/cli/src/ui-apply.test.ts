import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { checkArchitectureContracts } from "./architecture-contracts.js";
import { HOSTS, createHostPlan, readHostAsset } from "./host-plan.js";
import { defaultUiProject, type UiProject } from "./ui-model.js";
import { UiApplyError, applyUiPlan, buildUiPlan, setAdrStatus } from "./ui-apply.js";
import { loadUiState, saveUiAnswers, saveUiProject } from "./ui-project.js";

async function listAll(root: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (dir: string) => { for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) await walk(p); else out.push(relative(root, p)); } };
  await walk(root);
  return out.map((p) => p.split(sep).join("/")).sort();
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
  const root = await setup({ hosts: { ...defaultUiProject().hosts, codex: "Revisor" } });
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

test("validation errors block apply before any write", async () => {
  const root = await mkdtemp(join(tmpdir(), "ases-ui-apply-"));
  const { revision } = await saveUiProject(root, defaultUiProject(), "none");
  await saveUiAnswers(root, { name: "", applicationType: "web", expectedScale: "small", sensitiveData: false }, revision);
  const before = await listAll(root);
  const plan = await buildUiPlan(root, 1);
  assert.ok(plan.conflicts.some((c) => c.path === "(validação)"), JSON.stringify(plan.conflicts));
  await assert.rejects(applyUiPlan(root, 1, plan.hash), (e: unknown) => e instanceof UiApplyError && e.code === "PLAN_CONFLICT");
  assert.deepEqual(await listAll(root), before);
});

test("removing a product requirement that would renumber a decided one is a conflict", async () => {
  const items = [{ title: "A", acceptance: "a" }, { title: "B", acceptance: "b" }, { title: "C", acceptance: "c" }];
  const root = await setup({ productRequirements: items });
  const first = await buildUiPlan(root, 1);
  await applyUiPlan(root, 1, first.hash);
  const { updateRequirement } = await import("./catalog.js");
  await updateRequirement(root, "REQ-303", "READY", { productId: "clinica" });
  const state = await loadUiState(root);
  await saveUiProject(root, { ...state.project, productRequirements: [items[0]!, items[2]!] }, state.revision);
  const md = await readFile(join(root, "docs", "requirements", "REQ-301-plus.md"), "utf8");
  const plan = await buildUiPlan(root, 1);
  assert.ok(plan.conflicts.some((c) => c.path.startsWith(".ases/catalogs/products/")), JSON.stringify(plan.conflicts));
  await assert.rejects(applyUiPlan(root, 1, plan.hash));
  assert.equal(await readFile(join(root, "docs", "requirements", "REQ-301-plus.md"), "utf8"), md);
});

test("a hand-edited REQ-301-plus.md is a conflict, not overwritten", async () => {
  const root = await setup({ productRequirements: [{ title: "A", acceptance: "a" }] });
  const first = await buildUiPlan(root, 1);
  await applyUiPlan(root, 1, first.hash);
  const path = join(root, "docs", "requirements", "REQ-301-plus.md");
  await writeFile(path, (await readFile(path, "utf8")) + "\nNota escrita à mão.\n");
  const plan = await buildUiPlan(root, 1);
  assert.ok(plan.conflicts.some((c) => c.path === "docs/requirements/REQ-301-plus.md"), JSON.stringify(plan.conflicts));
});

test("changing an ADR's content after the preview invalidates the plan", async () => {
  const root = await setup();
  const plan = await buildUiPlan(root, 1);
  const state = await loadUiState(root);
  await saveUiAnswers(root, { ...state.answers!, database: "MySQL" }, state.revision);
  await assert.rejects(applyUiPlan(root, 1, plan.hash), (e: unknown) => e instanceof UiApplyError && e.code === "PLAN_CHANGED");
});

test("an ambiguous ADR id is refused instead of editing an arbitrary file", async () => {
  const root = await setup();
  await mkdir(join(root, "docs", "adr"), { recursive: true });
  await writeFile(join(root, "docs", "adr", "ADR-001-a.md"), "# ADR-001 — A\n\nStatus: PROPOSED\n");
  await writeFile(join(root, "docs", "adr", "ADR-001-b.md"), "# ADR-001 — B\n\nStatus: PROPOSED\n");
  await assert.rejects(setAdrStatus(root, "ADR-001", "ACCEPTED"), /mais de um arquivo/);
});

test("host plans use POSIX paths on every platform and every host installs", async () => {
  const root = await setup();
  for (const host of HOSTS) {
    const plan = await createHostPlan(host, root);
    for (const file of plan.files) {
      assert.ok(!file.source.includes("\\") && file.source.startsWith(`${host}/`), `${host}: ${file.source}`);
      assert.ok(!file.target.includes("\\"), `${host}: ${file.target}`);
      await readHostAsset(host, file.source);
    }
  }
  // Manifests written by older builds on Windows may still carry backslashes.
  assert.ok((await readHostAsset("codex", "codex\\AGENTS.md")).length > 0);
  await assert.rejects(readHostAsset("codex", "codex\\..\\claude-code\\commands\\ases-start.md"), /Caminho de origem inválido/);
});

test("level 2 with every host enabled applies without errors", async () => {
  const hosts = Object.fromEntries(HOSTS.map((h, i) => [h, i === 0 ? "Principal" : "Revisor"])) as UiProject["hosts"];
  const root = await setup({ hosts });
  const plan = await buildUiPlan(root, 2);
  assert.ok(plan.create.every((f) => !f.includes("\\")), JSON.stringify(plan.create));
  await applyUiPlan(root, 2, plan.hash);
  for (const f of plan.create) assert.ok((await listAll(root)).includes(f), f);
});

test("the SPEC carries the scope written in the interface", async () => {
  const root = await setup({ problem: "Clínicas perdem consultas", users: "Recepcionistas e pacientes", inScope: ["Agendamento online"], outScope: ["Faturamento"], productRequirements: [{ title: "Agendar consulta", acceptance: "em até 3 cliques" }, { title: "Lembrete", acceptance: "" }] });
  const plan = await buildUiPlan(root, 1);
  await applyUiPlan(root, 1, plan.hash);
  const spec = await readFile(join(root, ".ases", "SPEC.md"), "utf8");
  for (const text of ["## Contexto", "Clínicas perdem consultas", "Recepcionistas e pacientes", "- Agendamento online", "- Faturamento", "REQ-301 — Agendar consulta**: em até 3 cliques", "REQ-302 — Lembrete**: _sem critério de aceite ainda_", "- Dados sensíveis: não\n"]) assert.ok(spec.includes(text), text);
});

test("a failure in the middle of apply rolls back every file it wrote", async () => {
  const root = await setup();
  // A regular file where the Claude Code integration needs a folder: passes the plan, fails only while installing.
  await writeFile(join(root, ".claude"), "not a folder\n");
  const before = await listAll(root);
  const beforeProject = await readFile(join(root, ".ases", "project.json"), "utf8");
  const plan = await buildUiPlan(root, 2);
  await assert.rejects(applyUiPlan(root, 2, plan.hash));
  assert.deepEqual(await listAll(root), before);
  assert.equal(await readFile(join(root, ".ases", "project.json"), "utf8"), beforeProject);
});

test("level 3 can be applied again: the generated skeleton is kept, never overwritten", async () => {
  const root = await setup();
  const before = await listAll(root);
  const first = await buildUiPlan(root, 3);
  await applyUiPlan(root, 3, first.hash);
  assert.deepEqual((await listAll(root)).filter((f) => !before.includes(f)).sort(), [...first.create].sort());
  const edited = join(root, "app", "README.md");
  await writeFile(edited, "minhas notas\n");
  const again = await buildUiPlan(root, 3);
  assert.deepEqual(again.conflicts, [], JSON.stringify(again.conflicts));
  assert.ok(again.keep.includes("app/"));
  assert.ok(!again.create.some((f) => f.startsWith("app/")));
  await applyUiPlan(root, 3, again.hash);
  assert.equal(await readFile(edited, "utf8"), "minhas notas\n");
});

test("an app/ folder the interface did not create is still a level 3 conflict", async () => {
  const root = await setup();
  await mkdir(join(root, "app"));
  await writeFile(join(root, "app", "main.py"), "print('meu código')\n");
  const plan = await buildUiPlan(root, 3);
  assert.ok(plan.conflicts.some((c) => c.path === "app/" && /não está registrada como gerada por esta interface/.test(c.reason)), JSON.stringify(plan.conflicts));
});
