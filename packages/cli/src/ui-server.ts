import { randomBytes, timingSafeEqual } from "node:crypto";
import { lstat, realpath } from "node:fs/promises";
import { createServer } from "node:http";
import { isAbsolute, join } from "node:path";
import express, { type NextFunction, type Request, type Response } from "express";
import { checkArchitectureContracts } from "./architecture-contracts.js";
import { importAses300, readCatalog, updateRequirement } from "./catalog.js";
import { run } from "./index.js";
import { UiApplyError, applyUiPlan, buildUiPlan, setAdrStatus, type UiLevel } from "./ui-apply.js";
import { UiProjectError, loadUiState, quarantineUiProject, saveUiAnswers, saveUiProject, slugify } from "./ui-project.js";
import { CLI_NAME } from "./cli-name.js";

export const BUNDLED_ASES300 = "ASES-300_DOCUMENTACAO_INTEGRAL.md";
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'";

class HttpError extends Error { constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message); } }

function sameToken(a: string | undefined, token: string): boolean {
  if (!a) return false;
  const given = Buffer.from(a), expected = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
// Port-scoped cookie: two ases ui sessions on the same machine do not log each other out.
const cookieName = (port: number) => `ases_ui_${port}`;
const cookieToken = (req: Request, port: number) => req.headers.cookie?.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${cookieName(port)}=`))?.slice(cookieName(port).length + 1);
const level = (value: unknown): UiLevel => { if (value === 1 || value === 2 || value === 3) return value; throw new HttpError(400, "BAD_LEVEL", "Nível precisa ser 1, 2 ou 3"); };

export async function startUiServer(options: { workspace: string; port?: number; staticDir: string; sourcesDir: string }): Promise<{ url: string; port: number; token: string; close(): Promise<void> }> {
  const workspace = await realpath(options.workspace);
  const token = randomBytes(32).toString("hex");
  let port = 0;
  let hostsCache: Promise<unknown> | undefined;
  const hosts = () => (hostsCache ??= run(["host", "list", "--json"]).then((r) => (JSON.parse(r.output) as { hosts: unknown }).hosts).catch(() => []));
  const productId = async () => slugify((await loadUiState(workspace)).answers?.name ?? workspace.split(/[\\/]/).pop() ?? "projeto");

  const app = express();
  app.disable("x-powered-by");
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Content-Security-Policy", CSP);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    const allowed = [`127.0.0.1:${port}`, `localhost:${port}`];
    if (!allowed.includes(req.headers.host ?? "")) return void res.status(403).json({ code: "BAD_HOST", message: "Host não permitido" });
    const key = typeof req.query["key"] === "string" ? req.query["key"] : undefined;
    if (sameToken(key, token)) res.setHeader("Set-Cookie", `${cookieName(port)}=${token}; HttpOnly; SameSite=Strict; Path=/`);
    else if (!sameToken(cookieToken(req, port), token)) return void res.status(401).json({ code: "NO_KEY", message: `Abra a URL completa impressa pelo comando ${CLI_NAME} ui` });
    if (req.method !== "GET" && req.method !== "HEAD" && !allowed.map((h) => `http://${h}`).includes(req.headers.origin ?? "")) return void res.status(403).json({ code: "BAD_ORIGIN", message: "Origem não permitida" });
    next();
  });
  app.use(express.json({ limit: "1mb" }));

  const route = (fn: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
    try { res.json(await fn(req)); } catch (e) {
      if (e instanceof HttpError) return void res.status(e.status).json({ code: e.code, message: e.message, ...(e.details ? { details: e.details } : {}) });
      if (e instanceof UiProjectError) return void res.status(e.code === "CONFLICT" ? 409 : 422).json({ code: e.code, message: e.message, details: e.details });
      if (e instanceof UiApplyError) return void res.status(e.code === "TEMPLATE_UNAVAILABLE" ? 400 : 409).json({ code: e.code, message: e.message });
      if ((e as NodeJS.ErrnoException).code === "EEXIST") return void res.status(409).json({ code: "EXISTS", message: "O arquivo já existe e não foi sobrescrito" });
      res.status(500).json({ code: "ERROR", message: e instanceof Error ? e.message : String(e) });
    }
  };

  app.get("/api/project", route(async () => ({ ...(await loadUiState(workspace)), hosts: await hosts() })));
  app.put("/api/project", route(async (req) => saveUiProject(workspace, req.body?.project, String(req.body?.revision ?? ""))));
  app.put("/api/answers", route(async (req) => saveUiAnswers(workspace, req.body?.answers, String(req.body?.revision ?? ""))));
  app.post("/api/project/restore", route(async () => ({ movedTo: await quarantineUiProject(workspace) })));
  app.get("/api/validation", route(async () => (await loadUiState(workspace)).findings));

  app.post("/api/catalog/import", route(async (req) => {
    let source: string;
    if (req.body?.source === "bundled") source = join(options.sourcesDir, BUNDLED_ASES300);
    else if (req.body?.source === "path" && typeof req.body.path === "string" && isAbsolute(req.body.path)) source = req.body.path;
    else throw new HttpError(400, "BAD_SOURCE", "Informe source: bundled, ou source: path com caminho absoluto");
    const info = await lstat(source).catch(() => null);
    if (!info?.isFile()) throw new HttpError(400, "BAD_SOURCE", "A fonte precisa ser um arquivo regular");
    const { count, hash, onlineMarks } = await importAses300(source, workspace);
    return { count, hash, ...(onlineMarks ? { onlineMarks } : {}) };
  }));
  app.get("/api/requirements", route(async (req) => {
    const catalog = await readCatalog(workspace, req.query["product"] === "1" ? await productId() : undefined).catch(() => ({ requirements: [] }));
    return catalog.requirements.map((r) => ({ id: r.id, title: r.title, classification: r.classification, priority: r.priority, status: r.status, waiver: r.waiver, acceptanceCriteria: r.acceptanceCriteria, sourceText: r.sourceText }));
  }));
  app.post("/api/requirements/:id", route(async (req) => {
    const id = String(req.params["id"]);
    if (!/^REQ-\d{3}$/.test(id)) throw new HttpError(400, "BAD_ID", "ID de requisito inválido");
    const state = req.body?.state;
    if (!["READY", "N_A", "PENDING"].includes(state)) throw new HttpError(400, "BAD_STATE", "Estado precisa ser READY, N_A ou PENDING");
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    if (state === "N_A" && !reason) throw new HttpError(400, "NA_REASON", "N/A exige um motivo");
    const product = req.body?.product === true ? { productId: await productId() } : {};
    await updateRequirement(workspace, id, state, { ...product, ...(state === "N_A" ? { naReason: reason } : {}) });
    return { ok: true };
  }));

  app.post("/api/plan", route(async (req) => buildUiPlan(workspace, level(req.body?.level))));
  app.post("/api/apply", route(async (req) => applyUiPlan(workspace, level(req.body?.level), String(req.body?.hash ?? ""))));
  app.post("/api/adr/:id", route(async (req) => {
    const status = req.body?.status;
    if (status !== "ACCEPTED" && status !== "PROPOSED") throw new HttpError(400, "BAD_STATUS", "Status precisa ser ACCEPTED ou PROPOSED");
    await setAdrStatus(workspace, String(req.params["id"]), status);
    return { ok: true };
  }));
  app.get("/api/tracking", route(async () => {
    const requirements = await readCatalog(workspace).then((c) => c.requirements.map((r) => ({ id: r.id, title: r.title, status: r.status, integrity: r.evidence?.map((e) => e.integrity ?? "UNVERIFIABLE") ?? [] }))).catch(() => []);
    const architecture = await checkArchitectureContracts(workspace).catch(() => null);
    return { requirements, architecture, hosts: await hosts() };
  }));
  app.use("/api", (_req: Request, res: Response) => void res.status(404).json({ code: "NOT_FOUND", message: "Rota inexistente" }));

  app.use(express.static(options.staticDir, { index: "index.html" }));
  app.use((_req: Request, res: Response) => res.sendFile(join(options.staticDir, "index.html")));
  // Last resort: malformed JSON bodies and unexpected errors answer in JSON, never with an HTML stack page.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status = typeof (err as { status?: unknown }).status === "number" ? (err as { status: number }).status : 500;
    const known: Record<number, [string, string]> = { 400: ["BAD_REQUEST", "Corpo da requisição inválido"], 413: ["PAYLOAD_TOO_LARGE", "Conteúdo grande demais para salvar (limite de 1 MB). Encurte os textos e tente de novo."] };
    const [code, message] = known[status] ?? ["ERROR", "Erro interno"];
    res.status(status).json({ code, message });
  });

  const server = createServer(app);
  await new Promise<void>((ok, fail) => { server.once("error", fail); server.listen(options.port ?? 0, "127.0.0.1", () => { server.removeListener("error", fail); ok(); }); });
  const address = server.address();
  if (!address || typeof address === "string") { server.close(); throw new Error("Falha ao abrir a porta local"); }
  port = address.port;
  return { url: `http://127.0.0.1:${port}/?key=${token}`, port, token, close: () => new Promise((ok) => { server.closeAllConnections(); server.close(() => ok()); }) };
}
