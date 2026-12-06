import { createHash, randomBytes } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, rename, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import type { ZodType } from "zod";
import { assessInterview, type InterviewFinding } from "./assessment.js";
import { readCatalog } from "./catalog.js";
import { inspectWorkspaceContext, type WorkspaceContext } from "./interview.js";
import type { InterviewAnswers } from "./recommendations.js";
import { UiAnswersSchema, UiProjectSchema, defaultUiProject, type UiProject } from "./ui-model.js";
import { validateUiProject, type UiFinding } from "./ui-validation.js";

export class UiProjectError extends Error {
  constructor(public code: "INVALID" | "CONFLICT", message: string, public details?: unknown) { super(message); this.name = "UiProjectError"; }
}

export interface UiAdr { id: string; title: string; status: "PROPOSED" | "ACCEPTED"; path: string }
export interface UiState {
  workspace: string;
  revision: string;
  answers: InterviewAnswers | null;
  project: UiProject;
  context: WorkspaceContext;
  catalog: { imported: boolean; status?: string; sha256?: string; counts: Record<string, number> };
  product: { id: string; count: number } | null;
  adrs: UiAdr[];
  findings: UiFinding[];
  interviewFindings: InterviewFinding[];
  /** True once "Gerar" has written the SPEC: lets the interface show progress after a reload. */
  generated: boolean;
}

export function slugify(name: string): string {
  return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "projeto";
}

const readOptional = async (path: string) => { try { return await readFile(path, "utf8"); } catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return null; throw e; } };

async function asesDir(root: string, create: boolean): Promise<string> {
  const dir = join(root, ".ases");
  try {
    if ((await lstat(dir)).isSymbolicLink()) throw new Error(".ases não pode ser um link simbólico");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    if (create) await mkdir(dir);
  }
  return dir;
}

async function revisionOf(root: string): Promise<string> {
  const dir = join(root, ".ases");
  const project = await readOptional(join(dir, "project.json"));
  const answers = await readOptional(join(dir, "ui-answers.json"));
  if (project === null && answers === null) return "none";
  return createHash("sha256").update(`${project ?? ""}\n${answers ?? ""}`).digest("hex");
}

async function atomicWrite(path: string, content: string): Promise<void> {
  const tmp = `${path}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
  await writeFile(tmp, content);
  await rename(tmp, path);
}

// Serializes check-revision-then-write per workspace, so two interleaved saves cannot both pass the check.
const locks = new Map<string, Promise<unknown>>();
async function guardedSave(workspace: string, file: string, content: string, expectedRevision: string): Promise<{ revision: string }> {
  const root = await realpath(workspace);
  const previous = locks.get(root) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(() => unlockedSave(root, file, content, expectedRevision));
  locks.set(root, run);
  try { return await run; } finally { if (locks.get(root) === run) locks.delete(root); }
}
async function unlockedSave(root: string, file: string, content: string, expectedRevision: string): Promise<{ revision: string }> {
  if ((await revisionOf(root)) !== expectedRevision) throw new UiProjectError("CONFLICT", "O projeto mudou fora da interface");
  const dir = await asesDir(root, true);
  await atomicWrite(join(dir, file), content);
  return { revision: await revisionOf(root) };
}

export async function saveUiProject(workspace: string, project: UiProject, expectedRevision: string): Promise<{ revision: string }> {
  const parsed = UiProjectSchema.safeParse(project);
  if (!parsed.success) throw new UiProjectError("INVALID", "Projeto inválido", parsed.error.issues);
  return guardedSave(workspace, "project.json", `${JSON.stringify(parsed.data, null, 2)}\n`, expectedRevision);
}

export async function saveUiAnswers(workspace: string, answers: InterviewAnswers, expectedRevision: string): Promise<{ revision: string }> {
  const parsed = UiAnswersSchema.safeParse(answers);
  if (!parsed.success) throw new UiProjectError("INVALID", "Respostas inválidas", parsed.error.issues);
  return guardedSave(workspace, "ui-answers.json", `${JSON.stringify(parsed.data, null, 2)}\n`, expectedRevision);
}

function parseDraft<T>(raw: string, file: string, schema: ZodType<T>): T {
  let json: unknown;
  try { json = JSON.parse(raw); } catch (e) { throw new UiProjectError("INVALID", `.ases/${file} não é JSON válido`, [{ message: (e as Error).message }]); }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new UiProjectError("INVALID", `.ases/${file} não segue o schema`, parsed.error.issues);
  return parsed.data;
}

/** Moves aside whichever UI draft file (project.json, ui-answers.json) fails to parse. Returns the first new path, or "". */
export async function quarantineUiProject(workspace: string): Promise<string> {
  const root = await realpath(workspace);
  const stamp = new Date().toISOString().replace(/:/g, "");
  const moved: string[] = [];
  for (const [file, schema] of [["project.json", UiProjectSchema], ["ui-answers.json", UiAnswersSchema]] as const) {
    const from = join(root, ".ases", file);
    const raw = await readOptional(from);
    if (raw === null) continue;
    try { parseDraft(raw, file, schema as ZodType<unknown>); } catch { const to = `${from}.invalid-${stamp}`; await rename(from, to); moved.push(to); }
  }
  return moved[0] ?? "";
}

async function readAdrs(root: string): Promise<UiAdr[]> {
  const dir = join(root, "docs", "adr");
  let names: string[];
  try { names = await readdir(dir); } catch { return []; }
  const adrs: UiAdr[] = [];
  for (const name of names.filter((n) => /^ADR-\d{3}.*\.md$/.test(n)).sort()) {
    const lines = (await readFile(join(dir, name), "utf8")).split("\n");
    const status = lines[2]?.match(/^Status:\s*(ACCEPTED|PROPOSED)/)?.[1] === "ACCEPTED" ? "ACCEPTED" : "PROPOSED";
    const title = lines[0]?.replace(/^#\s*ADR-\d{3}\s*[—-]\s*/, "").trim() ?? name;
    adrs.push({ id: name.slice(0, 7), title, status, path: `docs/adr/${name}` });
  }
  return adrs;
}

export async function loadUiState(workspace: string): Promise<UiState> {
  const root = await realpath(workspace);
  const dir = await asesDir(root, false);
  const rawProject = await readOptional(join(dir, "project.json"));
  let project = defaultUiProject();
  if (rawProject !== null) project = parseDraft(rawProject, "project.json", UiProjectSchema);
  const draft = await readOptional(join(dir, "ui-answers.json"));
  const interview = await readOptional(join(dir, "interview.json"));
  const answers: InterviewAnswers | null = draft !== null ? parseDraft(draft, "ui-answers.json", UiAnswersSchema) as InterviewAnswers : interview ? (JSON.parse(interview) as { answers?: InterviewAnswers }).answers ?? null : null;
  const context = await inspectWorkspaceContext(root);

  const catalog: UiState["catalog"] = { imported: false, counts: {} };
  let requirements: Array<{ id: string; status: string; priority?: string; waiver?: unknown }> = [];
  try {
    const file = await readCatalog(root);
    catalog.imported = true; catalog.status = file.status; catalog.sha256 = file.source.sha256;
    for (const r of file.requirements) catalog.counts[r.status] = (catalog.counts[r.status] ?? 0) + 1;
    requirements = file.requirements.map((r) => ({ id: r.id, status: r.status, ...(r.priority ? { priority: r.priority } : {}), ...(r.waiver ? { waiver: r.waiver } : {}) }));
  } catch { /* catálogo ainda não importado */ }

  const effective: InterviewAnswers = answers ?? { name: basename(root), applicationType: "web", expectedScale: "small", sensitiveData: false };
  let product: UiState["product"] = null;
  const productId = slugify(effective.name);
  try { product = { id: productId, count: (await readCatalog(root, productId)).requirements.length }; } catch { /* sem catálogo de produto */ }

  const adrs = await readAdrs(root);
  const interviewFindings = assessInterview(effective, context);
  const findings = validateUiProject({ answers: effective, project, findings: interviewFindings, requirements, adrs });
  const generated = await lstat(join(root, ".ases", "SPEC.md")).then((s) => s.isFile(), () => false);
  return { workspace: root, revision: await revisionOf(root), answers, project, context, catalog, product, adrs, findings, interviewFindings, generated };
}
