import { createHash } from "node:crypto";
import { access, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { isAbsolute, join, relative } from "node:path";
import { readCatalog, renderProductRequirementsMarkdown, syncProductRequirements } from "./catalog.js";
import { applyHostIntegration } from "./host-install.js";
import { createHostPlan, readHostAsset, toPosixPath, type HostId } from "./host-plan.js";
import { initProject } from "./index.js";
import { runInterview, type SpecContext } from "./interview.js";
import type { InterviewAnswers } from "./recommendations.js";
import { applyProjectTemplate } from "./templates.js";
import { loadUiState, slugify, type UiState } from "./ui-project.js";

export type UiLevel = 1 | 2 | 3;
export interface UiPlan { level: UiLevel; create: string[]; update: string[]; keep: string[]; conflicts: Array<{ path: string; reason: string }>; hash: string }
export class UiApplyError extends Error {
  constructor(public code: "PLAN_CHANGED" | "PLAN_CONFLICT" | "TEMPLATE_UNAVAILABLE", message: string) { super(message); this.name = "UiApplyError"; }
}

const TEMPLATES: Record<string, string> = { "typescript|react": "react-vite-ts", "typescript|node.js (api)": "node-ts-api", "python|fastapi": "python-fastapi" };
const ADR_TOPICS = [
  { prefix: "Linguagem", value: (a: InterviewAnswers, s: UiState) => a.language ? `${a.language}${s.project.framework ? ` + ${s.project.framework}` : ""}` : undefined, why: "Escolha registrada na seção Linguagem e stack." },
  { prefix: "Banco de dados", value: (a: InterviewAnswers) => a.database, why: "Afeta modelagem, migrações e backup." },
  { prefix: "Hospedagem", value: (a: InterviewAnswers) => a.hosting, why: "Define ambiente, custos e observabilidade." },
  { prefix: "Harness", value: (_a: InterviewAnswers, s: UiState) => { const p = Object.entries(s.project.hosts).find(([, r]) => r === "Principal"); return p ? `${p[0]} como IA principal` : undefined; }, why: "Define quem implementa e quem revisa." }
] as const;

const PRODUCT_MD = "docs/requirements/REQ-301-plus.md";
const GENERATED = ".ases/ui-generated.json";
const APP_MARKER = "app/";
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
async function generatedHashes(root: string): Promise<Record<string, string>> {
  try { return JSON.parse(await readFile(join(root, GENERATED), "utf8")) as Record<string, string>; } catch { return {}; }
}

/** Product requirement ids are positional; refuse a change that would move a decided requirement to another title. */
async function productRenumberConflicts(root: string, state: UiState, productId: string): Promise<UiPlan["conflicts"]> {
  let existing: Array<{ id: string; title: string; status: string; evidence?: unknown[] }> = [];
  try { existing = (await readCatalog(root, productId)).requirements; } catch { return []; }
  const items = state.project.productRequirements;
  const out: UiPlan["conflicts"] = [];
  for (const req of existing) {
    const index = Number(req.id.slice(4)) - 301;
    const decided = req.status !== "PENDING" || (req.evidence?.length ?? 0) > 0;
    const next = items[index];
    if (decided && (!next || next.title.trim() !== req.title)) out.push({ path: `.ases/catalogs/products/${productId}.json`, reason: `${req.id} (${req.status}) seria removido ou passaria a ser "${next?.title ?? "—"}". Remova ou reordene só requisitos ainda PENDING.` });
  }
  return out;
}

const exists = async (path: string) => { try { await access(path); return true; } catch { return false; } };
const answersOf = (s: UiState): InterviewAnswers => s.answers ?? { name: s.workspace.split(/[\\/]/).pop() ?? "projeto", applicationType: "web", expectedScale: "small", sensitiveData: false };

export function templateFor(language: string | undefined, framework: string | undefined): string | undefined {
  return TEMPLATES[`${(language ?? "").toLowerCase()}|${(framework ?? "").toLowerCase()}`];
}

function pendingAdrs(state: UiState): Array<{ id: string; path: string; title: string; why: string }> {
  const answers = answersOf(state);
  let next = Math.max(0, ...state.adrs.map((a) => Number(a.id.slice(4)))) + 1;
  const out: Array<{ id: string; path: string; title: string; why: string }> = [];
  for (const topic of ADR_TOPICS) {
    const value = topic.value(answers, state);
    if (!value || state.adrs.some((a) => a.title.startsWith(`${topic.prefix}:`))) continue;
    const id = `ADR-${String(next++).padStart(3, "0")}`;
    out.push({ id, path: `docs/adr/${id}-${slugify(topic.prefix)}.md`, title: `${topic.prefix}: ${value}`, why: topic.why });
  }
  return out;
}

async function hostsToInstall(root: string, state: UiState): Promise<HostId[]> {
  const out: HostId[] = [];
  for (const host of activeHosts(state)) {
    const plan = await createHostPlan(host, root);
    const manifest = await exists(join(root, ".ases", `host-install-${host}.json`));
    if (!manifest || plan.files.some((file) => file.action !== "UNCHANGED")) out.push(host);
  }
  return out;
}

const activeHosts = (state: UiState) => (Object.entries(state.project.hosts) as Array<[HostId, string]>).filter(([, role]) => role !== "Desligado").map(([id]) => id);

export async function buildUiPlan(workspace: string, level: UiLevel): Promise<UiPlan> {
  const root = await realpath(workspace);
  const state = await loadUiState(root);
  const create: string[] = [], update: string[] = [], keep: string[] = [], conflicts: UiPlan["conflicts"] = [];
  const add = async (path: string, ownedUpdate = false) => {
    if (!(await exists(join(root, path)))) create.push(path);
    else if (ownedUpdate) update.push(path);
    else conflicts.push({ path, reason: "O arquivo já existe e não será sobrescrito." });
  };

  for (const finding of state.findings.filter((f) => f.severity === "error")) conflicts.push({ path: "(validação)", reason: finding.message });
  const initFiles = [".ases/config.json", ".ases/STATUS.md", "NEXT_STEPS.md", ".ases/install-manifest.json"];
  if (await exists(join(root, ".ases", "config.json"))) keep.push(...initFiles);
  else for (const f of initFiles) await add(f);
  for (const f of [".ases/interview.json", ".ases/SPEC.md"]) await add(f, true);
  if (state.project.productRequirements.length) {
    const productId = slugify(answersOf(state).name);
    const current = await readFile(join(root, PRODUCT_MD), "utf8").catch(() => null);
    if (current !== null && (await generatedHashes(root))[PRODUCT_MD] !== sha(current)) conflicts.push({ path: PRODUCT_MD, reason: "O arquivo foi editado fora da interface e não será sobrescrito." });
    else await add(PRODUCT_MD, true);
    await add(`.ases/catalogs/products/${productId}.json`, true);
    await add(GENERATED, true);
    conflicts.push(...await productRenumberConflicts(root, state, productId));
  }
  for (const adr of pendingAdrs(state)) await add(adr.path);

  if (level >= 2) {
    const install = await hostsToInstall(root, state);
    for (const host of activeHosts(state)) {
      const plan = await createHostPlan(host, root);
      if (!install.includes(host)) { keep.push(...plan.files.map((file) => toPosixPath(isAbsolute(file.target) ? relative(root, file.target) : file.target)), `.ases/host-install-${host}.json`); continue; }
      for (const file of plan.files) {
        const path = toPosixPath(isAbsolute(file.target) ? relative(root, file.target) : file.target);
        if (file.action === "CONFLICT") conflicts.push({ path, reason: `Conteúdo diferente do esperado pela integração ${host}.` });
        else if (file.action === "UNCHANGED") keep.push(path);
        else if (!create.includes(path)) create.push(path);
      }
      create.push(`.ases/host-install-${host}.json`);
    }
  }
  if (level === 3) {
    const answers = answersOf(state);
    const id = templateFor(answers.language, state.project.framework);
    if (!id) throw new UiApplyError("TEMPLATE_UNAVAILABLE", `Sem modelo para ${[answers.language, state.project.framework].filter(Boolean).join(" + ") || "esta stack"} ainda.`);
    // A skeleton this interface generated earlier is kept as is (never overwritten), so level 3 can be
    // applied again to refresh the SPEC; any other existing app/ folder is still a conflict.
    if (await exists(join(root, "app"))) {
      if ((await generatedHashes(root))[APP_MARKER]) keep.push("app/");
      else conflicts.push({ path: "app/", reason: "A pasta app/ já existe e não está registrada como gerada por esta interface, então não será tocada. Para só atualizar a especificação, use o nível 2; para gerar um esqueleto novo, renomeie a pasta." });
    } else {
      for (const f of (await applyProjectTemplate(id, join(root, "app"), answers.name, false)).files) create.push(`app/${f}`);
      if (!create.includes(GENERATED) && !update.includes(GENERATED)) await add(GENERATED, true);
    }
  }
  const adrs = pendingAdrs(state).map((a) => [a.path, a.title]);
  const hash = createHash("sha256").update(JSON.stringify({ level, create, update, conflicts, adrs })).digest("hex");
  return { level, create, update, keep, conflicts, hash };
}

export async function applyUiPlan(workspace: string, level: UiLevel, expectedHash: string): Promise<{ applied: string[] }> {
  const root = await realpath(workspace);
  const plan = await buildUiPlan(root, level);
  if (plan.hash !== expectedHash) throw new UiApplyError("PLAN_CHANGED", "O plano mudou desde que você abriu. Confira a lista nova.");
  if (plan.conflicts.length) throw new UiApplyError("PLAN_CONFLICT", `Há ${plan.conflicts.length} conflito(s); nada foi gravado.`);
  const state = await loadUiState(root);
  const answers = answersOf(state);
  const hosts = level >= 2 ? await hostsToInstall(root, state) : [];

  // Preflight: everything that can fail without touching the disk fails here, before the first write.
  for (const host of hosts) {
    for (const file of (await createHostPlan(host, root)).files) if (file.action !== "UNCHANGED") await readHostAsset(host, file.source);
  }
  if (level === 3 && !templateFor(answers.language, state.project.framework)) throw new UiApplyError("TEMPLATE_UNAVAILABLE", "Sem modelo para esta stack ainda.");

  // Rollback: if a later step still fails, put back what this run changed so the workspace is never left half-applied.
  const previous = new Map<string, Buffer | null>();
  for (const path of [...plan.create, ...plan.update]) previous.set(path, await readFile(join(root, path)).catch(() => null));
  const appExisted = await exists(join(root, "app"));
  try {
    await writeAppliedPlan(root, level, state, answers, hosts);
  } catch (error) {
    for (const [path, before] of previous) {
      const target = join(root, path);
      if (before === null) await rm(target, { force: true }).catch(() => undefined);
      else await writeFile(target, before).catch(() => undefined);
    }
    if (level === 3 && !appExisted) await rm(join(root, "app"), { recursive: true, force: true }).catch(() => undefined);
    throw error;
  }
  return { applied: [...plan.create, ...plan.update] };
}

async function writeAppliedPlan(root: string, level: UiLevel, state: UiState, answers: InterviewAnswers, hosts: HostId[]): Promise<void> {
  if (!(await exists(join(root, ".ases", "config.json")))) {
    const result = await initProject(root, false, true, answers.name);
    if (JSON.parse(result.output).status !== "initialized") throw new Error("Falha ao inicializar o workspace");
  }
  await runInterview({ root, answers, context: specContextOf(state), resume: await exists(join(root, ".ases", "interview.json")), dryRun: false });
  if (state.project.productRequirements.length) {
    const source = join(root, "docs", "requirements", "REQ-301-plus.md");
    await mkdir(join(root, "docs", "requirements"), { recursive: true });
    const markdown = renderProductRequirementsMarkdown(state.project.productRequirements);
    await writeFile(source, markdown);
    await syncProductRequirements(source, root, slugify(answers.name));
    await writeFile(join(root, GENERATED), `${JSON.stringify({ ...(await generatedHashes(root)), [PRODUCT_MD]: sha(markdown) }, null, 2)}\n`);
  }
  for (const adr of pendingAdrs(state)) {
    await mkdir(join(root, "docs", "adr"), { recursive: true });
    await writeFile(join(root, adr.path), `# ${adr.id} — ${adr.title}\n\nStatus: PROPOSED\n\n## Contexto\n\n${adr.why}\n\n## Decisão\n\n${adr.title}.\n\n## Consequências\n\nRevisar e aceitar explicitamente antes de tratar como decisão vigente.\n`, { flag: "wx" });
  }
  for (const host of hosts) await applyHostIntegration(host, root, true);
  if (level === 3 && !(await exists(join(root, "app")))) {
    const id = templateFor(answers.language, state.project.framework)!;
    await applyProjectTemplate(id, join(root, "app"), answers.name, true);
    await writeFile(join(root, GENERATED), `${JSON.stringify({ ...(await generatedHashes(root)), [APP_MARKER]: `template:${id}` }, null, 2)}\n`);
  }
}

/** What the person wrote in Escopo: the SPEC must carry it, or an AI reading the SPEC does not know what the system is. */
function specContextOf(state: UiState): SpecContext {
  const p = state.project;
  return { problem: p.problem, users: p.users, inScope: p.inScope, outScope: p.outScope, productRequirements: p.productRequirements };
}

export async function setAdrStatus(workspace: string, id: string, status: "PROPOSED" | "ACCEPTED"): Promise<void> {
  const state = await loadUiState(workspace);
  const matches = state.adrs.filter((a) => a.id === id);
  if (matches.length > 1) throw new Error(`${id} tem mais de um arquivo (${matches.map((a) => a.path).join(", ")}); renomeie um deles antes.`);
  const adr = matches[0];
  if (!adr) throw new Error(`ADR inexistente: ${id}`);
  const path = join(state.workspace, adr.path);
  const lines = (await readFile(path, "utf8")).split("\n");
  if (!/^Status:/.test(lines[2] ?? "")) throw new Error(`${adr.path}: a linha 3 precisa ser "Status: ..."`);
  lines[2] = `Status: ${status}`;
  await writeFile(path, lines.join("\n"));
}
