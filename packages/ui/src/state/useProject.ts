import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { SaveQueue } from "./saveQueue";
import { StoreError, type InterviewAnswers, type ProjectStore, type UiFinding, type UiProject, type UiState } from "../data/ProjectStore";

export type ToastKind = "ok" | "warn" | "err";
export interface ProjectApi {
  store: ProjectStore;
  state: UiState;
  project: UiProject;
  answers: InterviewAnswers;
  findings: UiFinding[];
  update(patch: Partial<UiProject>): void;
  updateAnswers(patch: Partial<InterviewAnswers>): void;
  reload(): Promise<void>;
  toast(message: string, kind?: ToastKind): void;
  visited: Set<string>;
  markVisited(id: string): void;
}
export type LoadError = { kind: "invalid"; message: string; details?: unknown } | { kind: "fatal"; message: string };

export const ProjectContext = createContext<ProjectApi | null>(null);
export function useProjectApi(): ProjectApi {
  const api = useContext(ProjectContext);
  if (!api) throw new Error("ProjectContext ausente");
  return api;
}

const fallbackAnswers = (s: UiState): InterviewAnswers => ({ name: s.workspace.split(/[\\/]/).pop() ?? "projeto", applicationType: "web", expectedScale: "small", sensitiveData: false });

export function useProject(store: ProjectStore, toast: (m: string, k?: ToastKind) => void) {
  const [state, setState] = useState<UiState | null>(null);
  const [project, setProject] = useState<UiProject | null>(null);
  const [answers, setAnswers] = useState<InterviewAnswers | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [visited, setVisited] = useState<Set<string>>(() => new Set());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hooks = useRef<{ apply(s: UiState, keepLocal: boolean): void; reload(): Promise<void> }>({ apply: () => {}, reload: async () => {} });
  const queue = useRef<SaveQueue<UiProject, InterviewAnswers, UiState> | null>(null);
  queue.current ??= new SaveQueue<UiProject, InterviewAnswers, UiState>({
    saveProject: (p, r) => store.save(p, r),
    saveAnswers: (a, r) => store.saveAnswers(a, r),
    load: () => store.load(),
    onLoaded: (s, keepLocal) => hooks.current.apply(s, keepLocal),
    onConflict: async () => { clearTimeout(timer.current); toast("O projeto mudou fora da interface. Recarreguei a versão atual.", "warn"); await hooks.current.reload(); },
    onError: (m) => toast(`Não foi possível salvar: ${m}. Suas alterações continuam na tela.`, "err")
  }, "none");
  const lastBlocking = useRef<Set<string> | null>(null);

  const apply = useCallback((s: UiState, keepLocal: boolean) => {
    queue.current!.revision = s.revision;
    setState(s);
    if (!keepLocal) { setProject(s.project); setAnswers(s.answers ?? fallbackAnswers(s)); }
    const blocking = new Set(s.findings.filter((f) => f.severity !== "warn").map((f) => f.key));
    if (lastBlocking.current) for (const f of s.findings) if (f.severity !== "warn" && !lastBlocking.current.has(f.key)) toast(f.message, f.severity === "error" ? "err" : "warn");
    lastBlocking.current = blocking;
  }, [toast]);

  const reload = useCallback(async () => {
    try { apply(await store.load(), false); setError(null); }
    catch (e) {
      if (e instanceof StoreError && e.status === 422) setError({ kind: "invalid", message: e.message, details: e.details });
      else setError({ kind: "fatal", message: e instanceof Error ? e.message : String(e) });
    }
  }, [apply, store]);

  hooks.current = { apply, reload };
  useEffect(() => { void reload(); }, [reload]);

  const flush = useCallback(() => { void queue.current!.flush(); }, []);

  const schedule = useCallback(() => { clearTimeout(timer.current); timer.current = setTimeout(flush, 400); }, [flush]);
  const update = useCallback((patch: Partial<UiProject>) => {
    setProject((cur) => { if (!cur) return cur; const next = { ...cur, ...patch }; queue.current!.setProject(next); return next; });
    schedule();
  }, [schedule]);
  const updateAnswers = useCallback((patch: Partial<InterviewAnswers>) => {
    setAnswers((cur) => { if (!cur) return cur; const next = { ...cur, ...patch } as InterviewAnswers; queue.current!.setAnswers(next); return next; });
    schedule();
  }, [schedule]);
  const markVisited = useCallback((id: string) => setVisited((v) => v.has(id) ? v : new Set(v).add(id)), []);

  const api: ProjectApi | null = state && project && answers
    ? { store, state, project, answers, findings: state.findings, update, updateAnswers, reload, toast, visited, markVisited }
    : null;
  return { api, error };
}
