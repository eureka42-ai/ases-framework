import assert from "node:assert/strict";
import test from "node:test";
import { UiProjectSchema, defaultUiProject, type UiProject } from "./ui-model.js";
import { validateUiProject, type UiFinding } from "./ui-validation.js";
import type { InterviewAnswers } from "./recommendations.js";
import type { InterviewFinding } from "./assessment.js";

type Input = Parameters<typeof validateUiProject>[0];

function base(): Input {
  const project: UiProject = { ...defaultUiProject(), problem: "p", users: "u", hosts: { ...defaultUiProject().hosts, codex: "Revisor" } };
  const answers: InterviewAnswers = { name: "x", applicationType: "web", language: "TypeScript", expectedScale: "small", sensitiveData: false };
  return { answers, project, findings: [], requirements: [], adrs: [] };
}
const has = (list: UiFinding[], key: string, severity: UiFinding["severity"]) => list.some((f) => f.key === key && f.severity === severity);

test("valid base project has no findings", () => {
  assert.deepEqual(validateUiProject(base()), []);
});

test("default project passes schema and other versions do not", () => {
  assert.equal(UiProjectSchema.safeParse(defaultUiProject()).success, true);
  assert.equal(UiProjectSchema.safeParse({ schemaVersion: "2" }).success, false);
});

test("empty name is an error", () => {
  const i = base(); i.answers = { ...i.answers, name: "" };
  assert.ok(has(validateUiProject(i), "nome", "error"));
});

test("empty problem and users are warnings", () => {
  const i = base(); i.project = { ...i.project, problem: "", users: "" };
  const out = validateUiProject(i);
  assert.ok(has(out, "prob", "warn"));
  assert.ok(has(out, "users", "warn"));
});

test("sensitive data blocks confirmation", () => {
  const i = base(); i.answers = { ...i.answers, sensitiveData: true };
  assert.ok(has(validateUiProject(i), "lgpd", "block"));
});

test("large scale blocks confirmation", () => {
  const i = base(); i.answers = { ...i.answers, expectedScale: "large" };
  assert.ok(has(validateUiProject(i), "scale", "block"));
});

test("interview contradictions become stack warnings", () => {
  const i = base();
  const f: InterviewFinding = { code: "LANGUAGE_MISMATCH", kind: "CONTRADICTION", severity: "REVIEW_REQUIRED", field: "language", message: "Python vs package.json" };
  i.findings = [f];
  const out = validateUiProject(i);
  assert.ok(out.some((x) => x.key === "contra:LANGUAGE_MISMATCH" && x.severity === "warn" && x.section === "stack"));
});

test("missing language is a warning", () => {
  const i = base(); const { language: _drop, ...rest } = i.answers; i.answers = rest;
  assert.ok(has(validateUiProject(i), "lang", "warn"));
});

test("no principal and two principals are errors", () => {
  const none = base(); none.project = { ...none.project, hosts: { ...none.project.hosts, "claude-code": "Executor" } };
  assert.ok(has(validateUiProject(none), "pr", "error"));
  const two = base(); two.project = { ...two.project, hosts: { ...two.project.hosts, codex: "Principal" } };
  assert.ok(has(validateUiProject(two), "pr2", "error"));
});

test("no reviewer and automatic approval are warnings", () => {
  const i = base(); i.project = { ...i.project, hosts: { ...i.project.hosts, codex: "Desligado" }, approval: "Automático" };
  const out = validateUiProject(i);
  assert.ok(has(out, "rev", "warn"));
  assert.ok(has(out, "auto", "warn"));
});

test("remote MCP without OIDC and telemetry are warnings", () => {
  const i = base(); i.project = { ...i.project, integrations: { ...i.project.integrations, mcpHttp: true, otlp: true } };
  const out = validateUiProject(i);
  assert.ok(has(out, "oauth", "warn"));
  assert.ok(has(out, "otlp", "warn"));
});

test("N/A without waiver is an error and critical N/A is a warning", () => {
  const i = base();
  i.requirements = [{ id: "REQ-002", status: "N_A" }, { id: "REQ-300", status: "N_A", priority: "CRITICAL", waiver: { justification: "x" } }];
  const out = validateUiProject(i);
  assert.ok(has(out, "na", "error"));
  assert.ok(has(out, "crit", "warn"));
});

test("proposed ADRs are warnings", () => {
  const i = base(); i.adrs = [{ id: "ADR-001", status: "PROPOSED" }];
  assert.ok(has(validateUiProject(i), "adr", "warn"));
});

test("product requirement titles must be one non-empty line", () => {
  const bad = (title: string) => UiProjectSchema.safeParse({ ...defaultUiProject(), productRequirements: [{ title, acceptance: "x" }] }).success;
  assert.equal(bad(""), false);
  assert.equal(bad("a\n### REQ-399 — injetado"), false);
  assert.equal(bad("Agendar consulta"), true);
});

test("pending requirements, product requirements without criterion and duplicates are warnings", () => {
  const i = base();
  i.requirements = [{ id: "REQ-001", status: "PENDING" }, { id: "REQ-002", status: "READY" }];
  i.project = { ...i.project, productRequirements: [{ title: "Agendar consulta", acceptance: "3 cliques" }, { title: "agendar  Consulta", acceptance: "x" }, { title: "Lembrete", acceptance: " " }] };
  const out = validateUiProject(i);
  assert.ok(out.some((f) => f.key === "pend" && f.severity === "warn" && f.message.startsWith("1 ")));
  assert.ok(out.some((f) => f.key === "aceite" && f.message.includes("Lembrete")));
  assert.ok(out.some((f) => f.key === "dup" && f.message.includes("agendar  Consulta")));
});

test("a broken workflow draft is reported in the validation panel", () => {
  const step = { kind: "agent" as const, agentId: "development", timeoutMinutes: 15, permissions: [] };
  const i = base();
  i.project = { ...i.project, workflow: { id: "wf", title: "W", steps: [{ ...step, id: "a", name: "A", dependsOn: ["b"] }, { ...step, id: "b", name: "B", dependsOn: ["a"] }] } };
  assert.ok(validateUiProject(i).some((f) => f.key === "wf" && f.section === "workflows" && f.message.includes("ciclo")));
  i.project = { ...i.project, workflow: { id: "wf", title: "W", steps: [{ ...step, id: "a", name: "A", dependsOn: [], timeoutMinutes: -5 }] } };
  assert.ok(validateUiProject(i).some((f) => f.key === "wf" && f.message.includes("tempo limite")));
  i.project = { ...i.project, workflow: { id: "wf", title: "W", steps: [{ ...step, id: "a", name: "A", dependsOn: [] }] } };
  assert.ok(!validateUiProject(i).some((f) => f.key === "wf"));
});
