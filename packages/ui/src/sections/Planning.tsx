import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from "react";
import type { RequirementRow } from "../data/ProjectStore";
import { InlineFindings } from "../shell/Shell";
import { useProjectApi } from "../state/useProject";
import { PERMISSIONS, createInitialWorkflow, parseWorkflow, serializeWorkflow, topologicalOrder, workflowProblems, type EditorStep, type EditorWorkflow, type StepKind } from "../workflow/model";
import { Header, hostName } from "./registry";

/* ---------- Requisitos ---------- */
type ClassFilter = "Todos" | "CORE" | "CONDITIONAL";
type StateFilter = "Todos" | "Pendentes" | "Aplica" | "N/A";

function RequirementRowView({ r, onSet }: { r: RequirementRow; onSet(state: "READY" | "N_A" | "PENDING", reason?: string): Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [open, setOpen] = useState(false);
  const saved = (r.waiver as { justification?: string } | undefined)?.justification ?? "";
  const [reason, setReason] = useState(saved);
  const cls = r.status === "READY" ? "ap" : r.status === "N_A" ? "na" : "";
  const saveReason = () => { if (reason.trim()) void onSet("N_A", reason.trim()).then(() => setAsking(false)); else setAsking(false); };
  // The catalog already carries the didactic text ("O que significa / Por que importa / Exemplo de N/A").
  const sourceBody = r.sourceText?.trim().replace(/^Critério de aceite mínimo:\s*/i, "").trim() ?? "";
  const explanation = sourceBody && sourceBody !== r.acceptanceCriteria?.trim() ? r.sourceText!.trim() : "";
  const detailsId = `req-det-${r.id}`;
  return <div className={`req ${cls}`}>
    <span className="id">{r.id}</span>
    <button className="tt" style={{ all: "unset", cursor: "pointer", fontSize: 14 }} aria-expanded={open} aria-controls={detailsId} title="Ver o que significa" onClick={() => setOpen(!open)}>{r.title} <span className="muted" aria-hidden="true">{open ? "▾" : "▸"}</span></button>
    <span className={`tag ${r.priority === "CRITICAL" ? "c" : r.classification === "CORE" ? "" : "v"}`}>{(r.classification ?? "").replace("DOMAIN/", "")} · {r.priority}</span>
    <span className="acts">
      <button className={`mini-btn ${r.status === "READY" ? "on" : ""}`} aria-pressed={r.status === "READY"} onClick={() => void onSet(r.status === "READY" ? "PENDING" : "READY")}>Aplica</button>
      <button className={`mini-btn na ${r.status === "N_A" || asking ? "on" : ""}`} aria-pressed={r.status === "N_A"} onClick={() => r.status === "N_A" ? void onSet("PENDING") : setAsking(true)}>N/A</button>
    </span>
    {open && <div id={detailsId} className="why muted" style={{ display: "block", whiteSpace: "pre-line", fontSize: 13 }}>
      {r.acceptanceCriteria && !explanation.includes(r.acceptanceCriteria.trim()) && <div><b>Critério de aceite:</b> {r.acceptanceCriteria}</div>}
      {explanation && <div style={{ marginTop: 6 }}>{explanation}</div>}
      {!r.acceptanceCriteria && !explanation && <div>Sem explicação no catálogo para este requisito.</div>}
    </div>}
    {r.status === "N_A" && saved && !asking && <div className="why muted" style={{ fontSize: 13, alignItems: "center" }}><span>Motivo do N/A: {saved}</span><button className="mini-btn" onClick={() => { setReason(saved); setAsking(true); }}>Editar</button></div>}
    {asking && <div className="why"><input className="inp" style={{ padding: "6px 10px" }} autoFocus aria-label={`Motivo do N/A de ${r.id}`} placeholder="Por que não se aplica? (obrigatório) e Enter" value={reason} onChange={(e) => setReason(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveReason(); if (e.key === "Escape") setAsking(false); }} onBlur={saveReason} /></div>}
  </div>;
}

export function RequirementsSection() {
  const api = useProjectApi();
  const { store, state, project, update, toast, reload } = api;
  const [tab, setTab] = useState<"geral" | "dom">("geral");
  const [rows, setRows] = useState<RequirementRow[]>([]);
  const [q, setQ] = useState("");
  const [fc, setFc] = useState<ClassFilter>("Todos");
  const [fs, setFs] = useState<StateFilter>("Todos");
  const [busy, setBusy] = useState(false);
  const [path, setPath] = useState("");
  const [draft, setDraft] = useState("");

  const refresh = useCallback(async () => setRows(await store.requirements(false)), [store]);
  useEffect(() => { if (state.catalog.imported) void refresh(); }, [state.catalog.imported, refresh]);

  const set = async (id: string, s: "READY" | "N_A" | "PENDING", reason?: string) => {
    try { await store.setRequirement(id, s, reason); setRows((l) => l.map((r) => r.id === id ? { ...r, status: s, ...(s === "N_A" ? { waiver: { justification: reason } } : {}) } : r)); void reload(); }
    catch (e) { toast(e instanceof Error ? e.message : String(e), "err"); }
  };
  const importCatalog = async (source: { source: "bundled" } | { source: "path"; path: string }) => {
    setBusy(true);
    try { const r = await store.importCatalog(source); toast(`Catálogo importado: ${r.count} requisitos · SHA-256 ${r.hash.slice(0, 12)}…`); await reload(); }
    catch (e) { toast(e instanceof Error ? e.message : String(e), "err"); }
    finally { setBusy(false); }
  };
  const bulk = async () => {
    const pending = rows.filter((r) => r.classification === "CORE" && r.status === "PENDING");
    setBusy(true);
    for (const r of pending) await store.setRequirement(r.id, "READY").catch(() => undefined);
    setBusy(false); await refresh(); await reload();
    toast(`${pending.length} requisitos CORE marcados como "se aplica".`);
  };
  const filtered = useMemo(() => rows.filter((r) =>
    (fc === "Todos" || (r.classification ?? "").startsWith(fc)) &&
    (!q || r.title.toLowerCase().includes(q.toLowerCase()) || r.id.includes(q)) &&
    (fs === "Todos" || (fs === "Pendentes" && r.status === "PENDING") || (fs === "Aplica" && r.status === "READY") || (fs === "N/A" && r.status === "N_A"))), [rows, q, fc, fs]);
  const decided = rows.filter((r) => r.status !== "PENDING").length;
  const addDomain = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || !draft.trim()) return;
    const [title, acceptance = ""] = draft.split("::").map((x) => x.trim());
    if (!title) { toast("Escreva um título antes de \"::\".", "warn"); return; }
    const norm = (x: string) => x.trim().toLocaleLowerCase("pt-BR").replace(/\s+/g, " ");
    const same = project.productRequirements.findIndex((r) => norm(r.title) === norm(title));
    if (same >= 0) { toast(`Já existe um requisito com esse título (REQ-${301 + same}). Mude o título ou remova o antigo.`, "warn"); return; }
    update({ productRequirements: [...project.productRequirements, { title, acceptance }] });
    setDraft(""); toast(acceptance ? `REQ-${301 + project.productRequirements.length} adicionado. Ele entra no catálogo do produto no Gerar.` : `REQ-${301 + project.productRequirements.length} adicionado sem critério de aceite. Acrescente " :: como saber que ficou pronto" para conseguir comprovar depois.`, acceptance ? undefined : "warn");
  };

  const tabs = <div className="tabs" role="tablist">{([["geral", "ASES-300 · gerais"], ["dom", "Do produto · REQ-301+"]] as const).map(([v, l]) => <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)}>{l}</button>)}</div>;

  if (tab === "dom") return <>
    <Header eyebrow="5 · Requisitos" title="Requisitos específicos do seu sistema">Escreva cada requisito como <span className="mono">título :: critério de aceite</span>. Eles recebem números a partir de REQ-301.</Header>
    {tabs}
    <input className="inp" placeholder="Ex.: Agendar consulta :: paciente agenda em até 3 cliques e recebe confirmação" style={{ marginBottom: 14 }} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={addDomain} />
    <div className="reqlist">{project.productRequirements.length ? project.productRequirements.map((d, i) =>
      <div className="req ap" key={i}><span className="id">REQ-{301 + i}</span><span className="tt">{d.title}<br /><small className="muted">{d.acceptance || "sem critério de aceite"}</small></span><span className="tag t">{state.product ? "no catálogo" : "rascunho"}</span>
        <span className="acts"><button className="mini-btn" onClick={() => update({ productRequirements: project.productRequirements.filter((_, j) => j !== i) })}>remover</button></span></div>)
      : <div className="req"><span /><span className="muted">Nenhum ainda.</span></div>}</div>
    <InlineFindings section="requisitos" />
  </>;

  if (!state.catalog.imported) return <>
    <Header eyebrow="5 · Requisitos" title="ASES-300: o que se aplica ao seu projeto">Os 300 requisitos gerais vêm da fonte ASES-300, importada com SHA-256 conferido.</Header>
    {tabs}
    <div className="card" style={{ display: "grid", gap: 14 }}>
      <div className="row"><div style={{ flex: 1 }}><b>Importar catálogo ASES-300 (incluído no pacote)</b><div className="muted" style={{ fontSize: 13 }}>Fonte sem alterações, fora da Apache-2.0. O catálogo importado fica como <span className="tag a">IMPORTED_NOT_HOMOLOGATED</span>.</div></div><button className="btn" disabled={busy} onClick={() => void importCatalog({ source: "bundled" })}>Importar</button></div>
      <div className="row"><input className="inp" placeholder="Ou cole o caminho absoluto de outro arquivo .md" value={path} onChange={(e) => setPath(e.target.value)} /><button className="btn sec" style={{ whiteSpace: "nowrap", flexShrink: 0 }} disabled={busy || !path.trim()} onClick={() => void importCatalog({ source: "path", path: path.trim() })}>Usar este arquivo</button></div>
    </div>
  </>;

  return <>
    <Header eyebrow="5 · Requisitos" title="ASES-300: o que se aplica ao seu projeto">Marque se cada um se aplica. N/A precisa de um motivo. <span className="tag a">{state.catalog.status}</span></Header>
    {tabs}
    <div className="reqbar"><span className="counter">{decided}</span><span className="muted">de {rows.length} decididos</span><div className="spacer" />
      <input className="inp" placeholder="Buscar requisito" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips">{(["Todos", "CORE", "CONDITIONAL"] as const).map((c) => <button key={c} className="chip" aria-pressed={fc === c} onClick={() => setFc(c)}>{c}</button>)}</div>
      <div className="chips">{(["Todos", "Pendentes", "Aplica", "N/A"] as const).map((c) => <button key={c} className="chip" aria-pressed={fs === c} onClick={() => setFs(c)}>{c === "Todos" ? "Qualquer estado" : c}</button>)}</div>
      <button className="btn sec" disabled={busy} onClick={() => void bulk()}>Aplicar todos os CORE pendentes</button>
    </div>
    <div className="reqlist">{filtered.length ? filtered.map((r) => <RequirementRowView key={r.id} r={r} onSet={(s, reason) => set(r.id, s, reason)} />) : <div className="req"><span /><span className="muted">Nenhum requisito com esses filtros.</span></div>}</div>
    <InlineFindings section="requisitos" />
  </>;
}

/* ---------- Arquitetura ---------- */
export function ArchitectureSection() {
  const { state, answers: a, project: p, store, reload, toast } = useProjectApi();
  const pr = Object.entries(p.hosts).find(([, r]) => r === "Principal")?.[0];
  const upcoming = [
    a.language && { prefix: "Linguagem", value: `${a.language}${p.framework ? ` + ${p.framework}` : ""}` },
    a.database && { prefix: "Banco de dados", value: a.database },
    a.hosting && { prefix: "Hospedagem", value: a.hosting },
    pr && { prefix: "Harness", value: `${hostName(pr)} como IA principal` }
  ].filter((x): x is { prefix: string; value: string } => !!x && !state.adrs.some((d) => d.title.startsWith(`${x.prefix}:`)));
  const toggle = async (id: string, accepted: boolean) => {
    try { await store.setAdr(id, accepted ? "PROPOSED" : "ACCEPTED"); await reload(); if (!accepted) toast(`${id} aceito por você.`); }
    catch (e) { toast(e instanceof Error ? e.message : String(e), "err"); }
  };
  return <>
    <Header eyebrow="6 · Arquitetura" title="Decisões registradas">Cada escolha importante vira um ADR. Ele nasce como PROPOSED e só passa a ACCEPTED quando uma pessoa aprova. Depois disso, a ASES-CLI confere se o código respeita a decisão.</Header>
    <div style={{ display: "grid", gap: 10 }}>
      {state.adrs.map((d) => { const acc = d.status === "ACCEPTED"; return <div key={d.id} className="card row"><span className="mono muted" style={{ width: 76 }}>{d.id}</span><div style={{ flex: 1 }}><b>{d.title}</b><div className="muted mono" style={{ fontSize: 12 }}>{d.path}</div></div><span className={`tag ${acc ? "t" : "a"}`}>{d.status}</span><button className={`btn ${acc ? "ghost" : "sec"}`} onClick={() => void toggle(d.id, acc)}>{acc ? "Reabrir" : "Aceitar"}</button></div>; })}
      {upcoming.map((u) => <div key={u.prefix} className="card row" style={{ opacity: 0.75 }}><span className="mono muted" style={{ width: 76 }}>novo</span><div style={{ flex: 1 }}><b>{u.prefix}: {u.value}</b><div className="muted" style={{ fontSize: 13 }}>Será criado no Gerar, como PROPOSED.</div></div><span className="tag">rascunho</span></div>)}
      {!state.adrs.length && !upcoming.length && <div className="note"><span className="ni">!</span><div>Ainda não há decisões. Elas aparecem quando você define linguagem, banco, hospedagem e harness.</div></div>}
    </div>
    <InlineFindings section="arquitetura" />
  </>;
}

/* ---------- Workflows ---------- */
const KINDS: Array<[StepKind, string]> = [["agent", "Agente"], ["tool", "Ferramenta"], ["approval", "Aprovação"], ["condition", "Condição"]];

export function WorkflowsSection() {
  const { project, update, toast } = useProjectApi();
  const wf: EditorWorkflow = project.workflow ?? createInitialWorkflow();
  const [selected, setSelected] = useState(wf.steps[0]?.id ?? "");
  const problems = workflowProblems(wf);
  const problem = problems.length > 0;
  const order: string[] = problem ? [] : topologicalOrder(wf);
  const save = (next: EditorWorkflow) => update({ workflow: next });
  const setStep = (id: string, patch: Partial<EditorStep>) => save({ ...wf, steps: wf.steps.map((s) => s.id === id ? { ...s, ...patch } : s) });
  const step = wf.steps.find((s) => s.id === selected);
  const addStep = () => { let n = wf.steps.length + 1; while (wf.steps.some((s) => s.id === `step-${n}`)) n++; const id = `step-${n}`; save({ ...wf, steps: [...wf.steps, { id, name: "Nova etapa", kind: "agent", agentId: "development", dependsOn: step ? [step.id] : [], timeoutMinutes: 15, permissions: ["workspace.read"] }] }); setSelected(id); };
  const removeStep = (id: string) => { save({ ...wf, steps: wf.steps.filter((s) => s.id !== id).map((s) => ({ ...s, dependsOn: s.dependsOn.filter((d) => d !== id) })) }); setSelected(wf.steps[0]?.id ?? ""); };
  const exportJson = () => { try { const blob = new Blob([serializeWorkflow(wf)], { type: "application/json" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `${wf.id}.ases-workflow.json`; link.click(); URL.revokeObjectURL(url); } catch (e) { toast(e instanceof Error ? e.message : String(e), "err"); } };
  const importJson = async (file: File | undefined) => { if (!file) return; try { save(parseWorkflow(await file.text())); toast("Workflow importado."); } catch (e) { toast(e instanceof Error ? e.message : String(e), "err"); } };

  return <>
    <Header eyebrow="7 · Workflows" title="Como uma funcionalidade vai do pedido à evidência">Monte as etapas e as dependências. A ordem é validada na hora. Nada aqui executa agentes: a pré-visualização só confere a sequência.</Header>
    <div className="card"><div className="dag">{(order.length ? order : wf.steps.map((s) => s.id)).map((id, i) => { const s = wf.steps.find((x) => x.id === id)!; return <span key={id} style={{ display: "contents" }}>{i > 0 && <span className="ar">→</span>}<button className="dn" style={{ textAlign: "left", cursor: "pointer", boxShadow: selected === id ? "inset 0 0 0 2px var(--luz)" : undefined }} onClick={() => setSelected(id)}><b>{s.name}</b><small>{KINDS.find((k) => k[0] === s.kind)?.[1]} · {s.timeoutMinutes} min</small></button></span>; })}</div></div>
    {problem ? <div className="note err block" role="alert"><span className="ni">✕</span><div>{problems.length === 1 ? problems[0] : <ul style={{ margin: 0, paddingLeft: 18 }}>{problems.map((x) => <li key={x}>{x}</li>)}</ul>}</div></div> : <div className="note ok block"><span className="ni">✓</span><div>Ordem válida: {order.map((id) => wf.steps.find((s) => s.id === id)?.name ?? id).join(" → ")}. {wf.steps.some((s) => s.kind === "approval") ? "A etapa de aprovação é um gate: quem implementou não aprova o próprio trabalho." : "Dica: inclua uma etapa de Aprovação para que outra IA ou uma pessoa revise o trabalho."}</div></div>}
    {step && <div className="card block" style={{ display: "grid", gap: 12 }}>
      <div className="grid2">
        <div className="field"><label htmlFor="wf-name">Nome da etapa</label><input id="wf-name" className="inp" value={step.name} onChange={(e) => setStep(step.id, { name: e.target.value })} /></div>
        <div className="field"><label htmlFor="wf-time">Tempo limite (min)</label><input id="wf-time" className="inp" type="number" min={1} max={120} value={step.timeoutMinutes} onChange={(e) => setStep(step.id, { timeoutMinutes: Number(e.target.value) })} /></div>
      </div>
      <div className="field"><label>Tipo</label><div className="chips">{KINDS.map(([k, l]) => <button key={k} className="chip" aria-pressed={step.kind === k} onClick={() => setStep(step.id, { kind: k })}>{l}</button>)}</div></div>
      <div className="field"><label>Depende de</label><div className="chips">{wf.steps.filter((s) => s.id !== step.id).map((s) => <button key={s.id} className="chip" aria-pressed={step.dependsOn.includes(s.id)} onClick={() => setStep(step.id, { dependsOn: step.dependsOn.includes(s.id) ? step.dependsOn.filter((d) => d !== s.id) : [...step.dependsOn, s.id] })}>{s.name}</button>)}</div></div>
      <div className="field"><label>Permissões declaradas</label><div className="chips">{PERMISSIONS.map((perm) => <button key={perm.id} className="chip" aria-pressed={step.permissions.includes(perm.id)} onClick={() => setStep(step.id, { permissions: step.permissions.includes(perm.id) ? step.permissions.filter((x) => x !== perm.id) : [...step.permissions, perm.id] })}>{perm.label}</button>)}</div></div>
      <div className="row"><button className="btn ghost" onClick={() => removeStep(step.id)} disabled={wf.steps.length <= 1}>Remover etapa</button></div>
    </div>}
    <div className="row block"><button className="btn sec" onClick={addStep}>+ Etapa</button><button className="btn sec" onClick={exportJson} disabled={problem}>Exportar JSON</button><label className="btn sec" style={{ cursor: "pointer" }}>Importar JSON<input type="file" accept="application/json,.json" hidden onChange={(e) => void importJson(e.target.files?.[0])} /></label><button className="btn ghost" onClick={() => { save(createInitialWorkflow()); setSelected("analyze"); }}>Restaurar exemplo</button></div>
  </>;
}
