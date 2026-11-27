import { StoreError, type ProjectStore } from "./ProjectStore";

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/${path}`, { method, credentials: "same-origin", headers: body === undefined ? {} : { "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new StoreError(res.status, data.code ?? "ERROR", data.message ?? `Erro ${res.status}`, data.details);
  return data as T;
}

export function createLocalStore(): ProjectStore {
  return {
    load: () => call("GET", "project"),
    save: async (project, revision) => (await call<{ revision: string }>("PUT", "project", { project, revision })).revision,
    saveAnswers: async (answers, revision) => (await call<{ revision: string }>("PUT", "answers", { answers, revision })).revision,
    restore: async () => { await call("POST", "project/restore", {}); },
    importCatalog: (source) => call("POST", "catalog/import", source),
    requirements: (product) => call("GET", `requirements${product ? "?product=1" : ""}`),
    setRequirement: async (id, state, reason, product) => { await call("POST", `requirements/${id}`, { state, ...(reason ? { reason } : {}), ...(product ? { product: true } : {}) }); },
    plan: (level) => call("POST", "plan", { level }),
    apply: async (level, hash) => (await call<{ applied: string[] }>("POST", "apply", { level, hash })).applied,
    setAdr: async (id, status) => { await call("POST", `adr/${id}`, { status }); },
    tracking: () => call("GET", "tracking")
  };
}
