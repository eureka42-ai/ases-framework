import { createHash } from "node:crypto";
import { readFile, mkdir, realpath, rename, stat, lstat, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

export interface GeneralRequirement {
  id: string;
  title: string;
  sourceText: string;
  classification?: string;
  priority?: string;
  applicability?: string;
  acceptanceCriteria?: string;
  source: { path: string; sha256: string };
  status: "PENDING" | "READY" | "IN_PROGRESS" | "IMPLEMENTED" | "VERIFIED" | "FAILED" | "BLOCKED" | "N_A";
  evidence?: Array<{ id: string; kind: string; description: string; sha256?: string; createdAt: string; expiresAt?: string; context?: { runDescription: string; nodeVersion: string; platform: string; testRefs: string[] }; integrity?: "CURRENT" | "STALE" | "MISSING" | "EXPIRED" | "OUTSIDE_WORKSPACE" | "UNVERIFIABLE" }>;
  verificationEligibility?: { eligible: boolean; reason?: string };
  traceability?: { decisionRefs: string[]; testRefs: string[] };
  blocker?: { dependency: string; reason: string; createdAt: string };
  decision?: {
    status: "UNDECIDED" | "PROPOSED" | "ACCEPTED" | "REJECTED" | "SUPERSEDED";
    reference?: string;
    rationale?: string;
    history: Array<{ from: string; to: string; rationale?: string; at: string }>;
  };
  waiver?: { justification: string; createdAt: string };
  history?: Array<{ from: string; to: string; at: string }>;
}

export type CatalogFile = { schemaVersion: "1"; catalog: string; productId?: string; source: { path: string; sha256: string }; status: string; requirements: GeneralRequirement[] };

function catalogPath(workspace: string, productId?: string): string {
  if (!productId) return join(resolve(workspace), ".ases", "catalogs", "ases-300.json");
  if (!/^[a-z0-9][a-z0-9-]*$/.test(productId)) throw new Error("product-id deve usar letras minúsculas, números e hífens");
  return join(resolve(workspace), ".ases", "catalogs", "products", `${productId}.json`);
}

function parseRequirements(sourcePath: string, source: string, hash: string, allHeadings: RegExpMatchArray[], selected: RegExpMatchArray[]): GeneralRequirement[] {
  return selected.map((heading) => {
    const index = allHeadings.findIndex((item) => item.index === heading.index);
    const start = heading.index! + heading[0].length;
    const end = allHeadings[index + 1]?.index ?? source.length;
    const body = source.slice(start, end).trim();
    const value = (label: string) => body.match(new RegExp(`^${label}:\\s*([^\\n]+)`, "mi"))?.[1]?.trim();
    const classification = body.match(/^Classificação sugerida:\s*([A-Z_]+)/mi)?.[1];
    const priority = body.match(/Prioridade sugerida:\s*([A-Z_]+)/i)?.[1];
    const applicability = value("Aplicabilidade");
    const acceptanceCriteria = value("Critério de aceite mínimo");
    return {
      id: heading[1]!, title: heading[3]!.trim(), sourceText: body,
      ...(classification ? { classification } : {}), ...(priority ? { priority } : {}),
      ...(applicability ? { applicability } : {}), ...(acceptanceCriteria ? { acceptanceCriteria } : {}),
      source: { path: basename(sourcePath), sha256: hash }, status: "PENDING"
    };
  });
}

export interface OnlineMarksResult { applied: number; ignored?: "SHA_MISMATCH" }
type OnlineMark = { state: "READY" } | { state: "N_A"; reason: string };

// Marcas exportadas pela versão online do EUREKA42 Framework (.ases/online-marks.json). Validadas por inteiro antes de gravar.
async function readOnlineMarks(workspace: string): Promise<{ catalogSha256: string; marks: Map<string, OnlineMark> } | null> {
  const path = join(resolve(workspace), ".ases", "online-marks.json");
  const info = await lstat(path).catch(() => null);
  if (!info) return null;
  if (!info.isFile()) throw new Error("online-marks.json precisa ser um arquivo regular");
  const fail = (why: string): never => { throw new Error(`online-marks.json inválido: ${why}`); };
  let data: unknown;
  try { data = JSON.parse(await readFile(path, "utf8")); } catch { fail("JSON malformado"); }
  const file = data as { schemaVersion?: unknown; catalogSha256?: unknown; marks?: unknown };
  if (file.schemaVersion !== "1") fail("schemaVersion precisa ser \"1\"");
  if (typeof file.catalogSha256 !== "string" || !/^[0-9a-f]{64}$/.test(file.catalogSha256)) fail("catalogSha256 ausente");
  if (typeof file.marks !== "object" || file.marks === null || Array.isArray(file.marks)) fail("marks precisa ser um objeto");
  const marks = new Map<string, OnlineMark>();
  for (const [id, raw] of Object.entries(file.marks as Record<string, unknown>)) {
    const n = Number(/^REQ-(\d{3})$/.exec(id)?.[1]);
    if (!(n >= 1 && n <= 300)) fail(`ID fora de REQ-001..REQ-300: ${id}`);
    const mark = raw as { state?: unknown; reason?: unknown };
    if (mark?.state === "READY") marks.set(id, { state: "READY" });
    else if (mark?.state === "N_A" && typeof mark.reason === "string" && mark.reason.trim()) marks.set(id, { state: "N_A", reason: mark.reason.trim() });
    else fail(`${id} precisa ser READY, ou N_A com motivo`);
  }
  return { catalogSha256: file.catalogSha256 as string, marks };
}

export async function importAses300(sourcePath: string, workspace: string): Promise<{ count: number; hash: string; output: string; onlineMarks?: OnlineMarksResult }> {
  const source = await readFile(resolve(sourcePath), "utf8");
  const hash = createHash("sha256").update(source).digest("hex");
  const headings = [...source.matchAll(/^###\s+(REQ-(\d{3}))\s+[—-]\s+(.+)$/gm)];
  const requirements = parseRequirements(sourcePath, source, hash, headings, headings);
  const ids = new Set(requirements.map((item) => item.id));
  const missing = Array.from({ length: 300 }, (_, i) => `REQ-${String(i + 1).padStart(3, "0")}`).filter((id) => !ids.has(id));
  const duplicates = requirements.length - ids.size;
  if (requirements.length !== 300 || missing.length || duplicates) throw new Error(`Catálogo inválido: encontrados=${requirements.length}, ausentes=${missing.join(",") || "nenhum"}, duplicados=${duplicates}`);
  const online = await readOnlineMarks(workspace);
  let onlineMarks: OnlineMarksResult | undefined;
  if (online && online.catalogSha256 !== hash) onlineMarks = { applied: 0, ignored: "SHA_MISMATCH" };
  else if (online) {
    const at = new Date().toISOString();
    for (const requirement of requirements) {
      const mark = online.marks.get(requirement.id);
      if (!mark) continue;
      if (mark.state === "N_A") requirement.waiver = { justification: mark.reason, createdAt: at };
      requirement.history = [{ from: requirement.status, to: mark.state, at }];
      requirement.status = mark.state;
    }
    onlineMarks = { applied: online.marks.size };
  }
  const output = join(resolve(workspace), ".ases", "catalogs", "ases-300.json");
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, `${JSON.stringify({ schemaVersion: "1", catalog: "ases-300", source: { path: basename(sourcePath), sha256: hash }, status: "IMPORTED_NOT_HOMOLOGATED", requirements }, null, 2)}\n`, { flag: "wx" });
  return { count: requirements.length, hash, output, ...(onlineMarks ? { onlineMarks } : {}) };
}

export async function importProductRequirements(sourcePath: string, workspace: string, productId: string): Promise<{ count: number; hash: string; output: string }> {
  const source = await readFile(resolve(sourcePath), "utf8");
  const hash = createHash("sha256").update(source).digest("hex");
  const allHeadings = [...source.matchAll(/^###\s+(REQ-(\d{3}))\s+[—-]\s+(.+)$/gm)];
  const headings = allHeadings.filter((heading) => Number(heading[2]) >= 301 && Number(heading[2]) <= 500);
  const requirements = parseRequirements(sourcePath, source, hash, allHeadings, headings);
  const ids = new Set(requirements.map((item) => item.id));
  const missing = Array.from({ length: 200 }, (_, i) => `REQ-${String(i + 301).padStart(3, "0")}`).filter((id) => !ids.has(id));
  const duplicates = requirements.length - ids.size;
  if (requirements.length !== 200 || missing.length || duplicates) throw new Error(`Catálogo de produto inválido: encontrados=${requirements.length}, ausentes=${missing.join(",") || "nenhum"}, duplicados=${duplicates}`);
  const output = catalogPath(workspace, productId);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, `${JSON.stringify({ schemaVersion: "1", catalog: "product", productId, source: { path: basename(sourcePath), sha256: hash }, status: "IMPORTED_NOT_HOMOLOGATED", requirements }, null, 2)}\n`, { flag: "wx" });
  return { count: requirements.length, hash, output };
}

export function renderProductRequirementsMarkdown(items: Array<{ title: string; acceptance: string }>): string {
  return items.map((item, i) => `### REQ-${301 + i} — ${item.title.trim()}\n\nCritério de aceite mínimo: ${item.acceptance.trim()}\n`).join("\n");
}

export async function syncProductRequirements(sourcePath: string, workspace: string, productId: string): Promise<{ count: number; hash: string; output: string; added: string[]; kept: string[] }> {
  const source = await readFile(resolve(sourcePath), "utf8");
  const hash = createHash("sha256").update(source).digest("hex");
  const allHeadings = [...source.matchAll(/^###[ \t]+(REQ-(\d{3}))[ \t]+[—-][ \t]+(\S.*)$/gm)];
  const headings = allHeadings.filter((heading) => Number(heading[2]) >= 301 && Number(heading[2]) <= 500);
  const incoming = parseRequirements(sourcePath, source, hash, allHeadings, headings);
  const expected = incoming.map((_, i) => `REQ-${301 + i}`);
  if (!incoming.length || incoming.length > 200 || incoming.some((item, i) => item.id !== expected[i])) throw new Error(`Requisitos de produto inválidos: esperado REQ-301 em diante, contíguo, entre 1 e 200 itens`);
  const output = catalogPath(workspace, productId);
  let existing: GeneralRequirement[] = [];
  try { existing = (JSON.parse(await readFile(output, "utf8")) as CatalogFile).requirements; } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  const ids = new Set(incoming.map((item) => item.id));
  const dropped = existing.filter((item) => !ids.has(item.id) && (item.evidence?.length ?? 0) > 0);
  if (dropped.length) throw new Error(`Não é possível remover requisitos com evidência: ${dropped.map((item) => item.id).join(", ")}`);
  const previous = new Map(existing.map((item) => [item.id, item]));
  const keys = ["status", "evidence", "history", "traceability", "decision", "waiver", "blocker", "verificationEligibility"] as const;
  const requirements = incoming.map((item) => {
    const old = previous.get(item.id);
    if (!old) return item;
    const merged: GeneralRequirement = { ...item };
    for (const key of keys) if (old[key] !== undefined) (merged as unknown as Record<string, unknown>)[key] = old[key];
    return merged;
  });
  await mkdir(dirname(output), { recursive: true });
  const tmp = `${output}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify({ schemaVersion: "1", catalog: "product", productId, source: { path: basename(sourcePath), sha256: hash }, status: "IMPORTED_NOT_HOMOLOGATED", requirements }, null, 2)}\n`);
  await rename(tmp, output);
  return { count: requirements.length, hash, output, added: requirements.filter((item) => !previous.has(item.id)).map((item) => item.id), kept: requirements.filter((item) => previous.has(item.id)).map((item) => item.id) };
}

export async function readCatalog(workspace: string, productId?: string): Promise<CatalogFile> {
  const workspaceRoot = await realpath(resolve(workspace));
  const path = catalogPath(workspaceRoot, productId);
  const pathInfo = await lstat(path);
  if (!pathInfo.isFile() || pathInfo.isSymbolicLink()) throw new Error("O catálogo precisa ser um arquivo regular no workspace");
  const canonicalCatalogPath = await realpath(path);
  const catalogRelativePath = relative(workspaceRoot, canonicalCatalogPath);
  if (!catalogRelativePath || catalogRelativePath === ".." || catalogRelativePath.startsWith(`..${sep}`) || isAbsolute(catalogRelativePath)) throw new Error("O catálogo precisa permanecer dentro do workspace");
  const catalog = JSON.parse(await readFile(canonicalCatalogPath, "utf8")) as CatalogFile;
  for (const requirement of catalog.requirements) {
    for (const evidence of requirement.evidence ?? []) {
      if (!evidence.sha256 || evidence.kind !== "workspace-file") {
        evidence.integrity = "UNVERIFIABLE";
        continue;
      }
      try {
        const path = resolve(workspaceRoot, evidence.description);
        const canonicalPath = await realpath(path);
        const relativePath = relative(workspaceRoot, canonicalPath);
        if (isAbsolute(evidence.description) || !relativePath || relativePath === ".." || relativePath.startsWith(`..${sep}`) || isAbsolute(relativePath)) {
          evidence.integrity = "OUTSIDE_WORKSPACE";
          continue;
        }
        if (!(await stat(canonicalPath)).isFile()) {
          evidence.integrity = "UNVERIFIABLE";
          continue;
        }
        const currentHash = createHash("sha256").update(await readFile(canonicalPath)).digest("hex");
        if (currentHash !== evidence.sha256) evidence.integrity = "STALE";
        else if (evidence.expiresAt && (!Number.isFinite(Date.parse(evidence.expiresAt)) || Date.parse(evidence.expiresAt) <= Date.now())) evidence.integrity = "EXPIRED";
        else evidence.integrity = "CURRENT";
      } catch (error) {
        evidence.integrity = (error as NodeJS.ErrnoException).code === "ENOENT" ? "MISSING" : "UNVERIFIABLE";
      }
    }
    if (requirement.status === "VERIFIED") {
      const current = requirement.evidence?.find((evidence) => evidence.integrity === "CURRENT" && evidence.kind === "workspace-file" && Boolean(evidence.context?.runDescription.trim()));
      requirement.verificationEligibility = current ? { eligible: true } : {
        eligible: false,
        reason: !requirement.evidence?.length ? "evidence-required" : requirement.evidence.some((evidence) => evidence.integrity === "STALE") ? "evidence-stale" : requirement.evidence.some((evidence) => evidence.integrity === "EXPIRED") ? "evidence-expired" : requirement.evidence.some((evidence) => evidence.integrity === "MISSING") ? "evidence-missing" : "evidence-unverifiable-or-context-missing",
      };
    } else {
      requirement.verificationEligibility = { eligible: false, reason: "requirement-not-verified" };
    }
  }
  return catalog;
}

export async function updateRequirement(workspace: string, id: string, status: GeneralRequirement["status"], options: { evidence?: string; executionContext?: string; evidenceExpiresAt?: string; naReason?: string; decisionRefs?: string[]; testRefs?: string[]; blockedBy?: string; blockedReason?: string; productId?: string }): Promise<GeneralRequirement> {
  const path = catalogPath(workspace, options.productId);
  const catalog = JSON.parse(await readFile(path, "utf8")) as CatalogFile;
  const requirement = catalog.requirements.find((item) => item.id === id);
  if (!requirement) throw new Error(`Requisito inexistente: ${id}`);
  if (status === "VERIFIED" && !options.evidence?.trim()) throw new Error("VERIFIED exige --evidence com caminho de arquivo existente dentro do workspace");
  if (status === "VERIFIED" && !options.executionContext?.trim()) throw new Error("VERIFIED exige --execution-context para registrar como a evidência foi produzida");
  if (status === "VERIFIED" && options.evidenceExpiresAt && (!Number.isFinite(Date.parse(options.evidenceExpiresAt)) || Date.parse(options.evidenceExpiresAt) <= Date.now())) throw new Error("--evidence-expires-at precisa indicar uma data futura válida");
  if (status === "N_A" && !options.naReason?.trim()) throw new Error("N_A exige --na-reason");
  if (status === "BLOCKED" && (!options.blockedBy?.trim() || !options.blockedReason?.trim())) throw new Error("BLOCKED exige --blocked-by e --reason");
  if (status === "VERIFIED") {
    const workspaceRoot = await realpath(resolve(workspace));
    const evidencePath = resolve(workspaceRoot, options.evidence!.trim());
    if (isAbsolute(options.evidence!.trim())) throw new Error("A evidência precisa estar dentro do workspace");
    const canonicalEvidencePath = await realpath(evidencePath);
    const evidenceRelativePath = relative(workspaceRoot, canonicalEvidencePath);
    if (!evidenceRelativePath || evidenceRelativePath === ".." || evidenceRelativePath.startsWith(`..${sep}`) || isAbsolute(evidenceRelativePath)) {
      throw new Error("A evidência precisa estar dentro do workspace");
    }
    if (!(await stat(canonicalEvidencePath)).isFile()) throw new Error("A evidência precisa ser um arquivo regular");
    const evidenceBytes = await readFile(canonicalEvidencePath);
    requirement.evidence = [...(requirement.evidence ?? []), {
      id: `EVD-${Date.now()}`,
      kind: "workspace-file",
      description: options.evidence!.trim(),
      sha256: createHash("sha256").update(evidenceBytes).digest("hex"),
      createdAt: new Date().toISOString(),
      ...(options.evidenceExpiresAt ? { expiresAt: new Date(options.evidenceExpiresAt).toISOString() } : {}),
      context: { runDescription: options.executionContext!.trim(), nodeVersion: process.version, platform: `${process.platform}-${process.arch}`, testRefs: [...new Set((options.testRefs ?? []).map((ref) => ref.trim()).filter(Boolean))] },
      integrity: "CURRENT",
    }];
  }
  if (status === "N_A") requirement.waiver = { justification: options.naReason!.trim(), createdAt: new Date().toISOString() };
  if (status === "BLOCKED") requirement.blocker = { dependency: options.blockedBy!.trim(), reason: options.blockedReason!.trim(), createdAt: new Date().toISOString() };
  else delete requirement.blocker;
  if (options.decisionRefs?.length || options.testRefs?.length) {
    requirement.traceability = {
      decisionRefs: [...new Set([...(requirement.traceability?.decisionRefs ?? []), ...(options.decisionRefs ?? []).map((ref) => ref.trim()).filter(Boolean)])],
      testRefs: [...new Set([...(requirement.traceability?.testRefs ?? []), ...(options.testRefs ?? []).map((ref) => ref.trim()).filter(Boolean)])]
    };
  }
  requirement.history = [...(requirement.history ?? []), { from: requirement.status, to: status, at: new Date().toISOString() }];
  requirement.status = status;
  await writeFile(path, `${JSON.stringify(catalog, null, 2)}\n`);
  return requirement;
}

export async function updateDecision(workspace: string, id: string, status: NonNullable<GeneralRequirement["decision"]>["status"], options: { reference?: string; rationale?: string; productId?: string }): Promise<GeneralRequirement> {
  const path = catalogPath(workspace, options.productId);
  const catalog = JSON.parse(await readFile(path, "utf8")) as CatalogFile;
  const requirement = catalog.requirements.find((item) => item.id === id);
  if (!requirement) throw new Error(`Requisito inexistente: ${id}`);
  if (status !== "UNDECIDED" && !options.rationale?.trim()) throw new Error(`${status} exige --reason`);
  const previous = requirement.decision?.status ?? "UNDECIDED";
  const history = [...(requirement.decision?.history ?? []), { from: previous, to: status, ...(options.rationale?.trim() ? { rationale: options.rationale.trim() } : {}), at: new Date().toISOString() }];
  requirement.decision = {
    status,
    ...(options.reference?.trim() ? { reference: options.reference.trim() } : {}),
    ...(options.rationale?.trim() ? { rationale: options.rationale.trim() } : {}),
    history
  };
  await writeFile(path, `${JSON.stringify(catalog, null, 2)}\n`);
  return requirement;
}

