import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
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
  const revision = useRef("none");
  const pending = useRef<{ project?: UiProject; answers?: InterviewAnswers }>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const lastBlocking = useRef<Set<string> | null>(null);

  const apply = useCallback((s: UiState, keepLocal: boolean) => {
    revision.current = s.revision;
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

  useEffect(() => { void reload(); }, [reload]);

  const flush = useCallback(() => {
    chain.current = chain.current.then(async () => {
      const { project: p, answers: a } = pending.current;
      pending.current = {};
      try {
        if (p) revision.current = await store.save(p, revision.current);
        if (a) revision.current = await store.saveAnswers(a, revision.current);
        const s = await store.load();
        apply(s, Object.keys(pending.current).length > 0);
      } catch (e) {
        if (e instanceof StoreError && e.status === 409) { pending.current = {}; clearTimeout(timer.current); toast("O projeto mudou fora da interface. Recarreguei a versão atual.", "warn"); await reload(); }
        else {
          // Keep the unsaved edits (newer edits win); they are sent again with the next change.
          pending.current = { ...(p ? { project: p } : {}), ...(a ? { answers: a } : {}), ...pending.current };
          toast(`Não foi possível salvar: ${e instanceof Error ? e.message : String(e)}. Suas alterações continuam na tela.`, "err");
        }
      }
    });
  }, [apply, reload, store, toast]);

  const schedule = useCallback(() => { clearTimeout(timer.current); timer.current = setTimeout(flush, 400); }, [flush]);
  const update = useCallback((patch: Partial<UiProject>) => {
    setProject((cur) => { if (!cur) return cur; const next = { ...cur, ...patch }; pending.current.project = next; return next; });
    schedule();
  }, [schedule]);
  const updateAnswers = useCallback((patch: Partial<InterviewAnswers>) => {
    setAnswers((cur) => { if (!cur) return cur; const next = { ...cur, ...patch } as InterviewAnswers; pending.current.answers = next; return next; });
    schedule();
  }, [schedule]);
  const markVisited = useCallback((id: string) => setVisited((v) => v.has(id) ? v : new Set(v).add(id)), []);

  const api: ProjectApi | null = state && project && answers
    ? { store, state, project, answers, findings: state.findings, update, updateAnswers, reload, toast, visited, markVisited }
    : null;
  return { api, error };
}
