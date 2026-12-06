import { useEffect, useRef, useState } from "react";
import { StoreError, type TrackingData, type UiLevel, type UiPlan } from "../data/ProjectStore";
import { Modal } from "../shell/Shell";
import { useProjectApi } from "../state/useProject";
import { TEMPLATE_FRAMEWORKS } from "./catalog-data";
import { Header, STEPS, progress, sectionDef, type SectionId } from "./registry";

/* ---------- Gerar ---------- */
const LEVELS: Array<[UiLevel, string, string]> = [
  [1, "Só a especificação", "Grava SPEC, requisitos, decisões e configuração no .ases/."],
  [2, "+ Configurar o ambiente", "Também instala os plugins nas IAs escolhidas."],
  [3, "+ Gerar o esqueleto", "Também cria a estrutura inicial do código em app/."]
];

/** Fired by the wizard footer on the last step so its "Revisar e aplicar" does the same as the button in the section. */
export const REVIEW_EVENT = "ases:review-plan";

const CONFLICT_HINT = "Renomeie ou remova o arquivo indicado (a ASES-CLI nunca sobrescreve) e volte a esta tela.";

export function GenerateSection() {
  const api = useProjectApi();
  const { store, project, answers, state, update, reload, toast, markVisited } = api;
  const template = TEMPLATE_FRAMEWORKS[`${answers.language}|${project.framework}`];
  const level: UiLevel = project.level === 3 && !template ? 2 : project.level;
  const [plan, setPlan] = useState<UiPlan | null>(null);
  const [planError, setPlanError] = useState("");
  const [applyError, setApplyError] = useState("");
  const [modal, setModal] = useState<"closed" | "confirm" | "running" | "done">("closed");
  const [ticks, setTicks] = useState(0);
  const [nonce, setNonce] = useState(0);
  // Files may change outside the UI (e.g. a conflicting file removed in the editor): recompute on focus.
  useEffect(() => { const f = () => setNonce((n) => n + 1); addEventListener("focus", f); return () => removeEventListener("focus", f); }, []);

  useEffect(() => {
    let live = true;
    setPlanError("");
    store.plan(level).then((p) => live && setPlan(p), (e: unknown) => live && (setPlan(null), setPlanError(e instanceof Error ? e.message : String(e))));
    return () => { live = false; };
  }, [store, level, state.revision, nonce]);

  // The list on screen may be stale (files changed on disk without touching the project): always review a fresh plan.
  const review = async () => {
    setApplyError("");
    try {
      const fresh = await store.plan(level);
      setPlan(fresh); setPlanError("");
      if (fresh.conflicts.length) toast(`Há ${fresh.conflicts.length} conflito(s) na lista. ${CONFLICT_HINT}`, "warn");
      else setModal("confirm");
    } catch (e) { setPlan(null); setPlanError(e instanceof Error ? e.message : String(e)); }
  };
  const reviewRef = useRef(review);
  reviewRef.current = review;
  useEffect(() => { const f = () => void reviewRef.current(); addEventListener(REVIEW_EVENT, f); return () => removeEventListener(REVIEW_EVENT, f); }, []);

  const steps = ["Gravando a especificação", "Registrando requisitos e decisões", ...(level >= 2 ? ["Instalando plugins nas IAs"] : []), ...(level === 3 ? ["Criando o esqueleto do código"] : []), "Conferindo o resultado"];
  const run = async () => {
    if (!plan) return;
    setModal("running"); setTicks(0); setApplyError("");
    const timer = setInterval(() => setTicks((t) => Math.min(t + 1, steps.length - 1)), 380);
    try {
      await store.apply(level, plan.hash);
      clearInterval(timer); setTicks(steps.length); setModal("done"); markVisited("gerado");
      toast(`Nível ${level} aplicado.`); await reload();
    } catch (e) {
      clearInterval(timer); setModal("closed");
      // Any 409 means the plan on screen no longer matches the disk: recompute it, or the user loops on a stale list.
      if (e instanceof StoreError && e.status === 409) {
        setNonce((n) => n + 1); await reload();
        toast(e.code === "PLAN_CHANGED" ? "O plano mudou desde que você abriu. A lista foi atualizada; confira antes de aplicar." : `${e.message} ${CONFLICT_HINT}`, "warn");
      } else {
        setNonce((n) => n + 1); await reload();
        setApplyError(e instanceof Error ? e.message : String(e));
      }
    }
  };
  const blocking = api.findings.filter((f) => f.severity !== "warn").length;

  return <>
    <Header eyebrow="8 · Gerar" title="Até onde você quer ir agora?">Você pode começar pelo nível 1 e subir depois, sem refazer nada. Antes de gravar, a ASES-CLI mostra exatamente o que vai mudar.</Header>
    <div className="levels">{LEVELS.map(([n, t, d]) => { const dis = n === 3 && !template; return <button key={n} className="level" aria-pressed={level === n} aria-disabled={dis} onClick={() => !dis && update({ level: n })}>
      <div className="n">{n}</div><h3>{t}</h3><p>{d}</p>
      {dis ? <p style={{ marginTop: 8, color: "var(--ambar)" }}>Sem modelo para {[answers.language, project.framework].filter(Boolean).join(" + ") || "esta stack"} ainda.</p> : n === 3 ? <p style={{ marginTop: 8 }} className="mono">modelo: {template}</p> : null}
    </button>; })}</div>
    <div className="block"><h3>O que vai mudar</h3>
      {planError ? <div className="note err"><span className="ni">✕</span><div>{planError}</div></div> :
        <div className="plan">{!plan ? <div className="keep">calculando…</div> : <>
          {plan.conflicts.map((c) => <div key={c.path} style={{ color: "var(--coral)" }}>✕ {c.path} — {c.reason}</div>)}
          {plan.create.map((f) => <div key={f} className="add">+ {f}</div>)}
          {plan.update.map((f) => <div key={f} style={{ color: "var(--ambar)" }}>~ {f} (atualizar)</div>)}
          <div className="keep">  arquivos existentes não são sobrescritos</div>
        </>}</div>}
    </div>
    <div className="block row">
      <button className="btn" disabled={!plan || plan.conflicts.length > 0} onClick={() => void review()}>Revisar e aplicar</button>
      <span className="muted" style={{ fontSize: 13 }}>{plan?.conflicts.length ? `Resolva os conflitos acima: nada é gravado enquanto houver algum. ${CONFLICT_HINT}` : blocking ? "Há pendências na validação. Você pode aplicar mesmo assim; a SPEC continua como proposta." : "Tudo certo para aplicar."}</span>
    </div>
    {applyError && <div className="note err block" role="alert"><span className="ni">✕</span><div><b>Não foi possível aplicar o nível {level}.</b><br />Nada foi gravado: a ASES-CLI confere tudo antes de escrever o primeiro arquivo.<br /><span className="mono">{applyError}</span><br />Tente o nível 1 ou desligue no Harness a IA citada na mensagem; se o erro continuar, abra uma issue com o texto acima.</div></div>}
    <Modal open={modal !== "closed"} label={`Aplicar nível ${level}`} onClose={() => modal !== "running" && setModal("closed")}>
      {modal === "confirm" && plan ? <>
        <h2 style={{ fontSize: "1.4rem" }}>Aplicar nível {level}</h2>
        <p className="muted" style={{ margin: "6px 0 14px" }}>Confira a lista. Nenhum arquivo existente será sobrescrito; se algum destino mudar antes da gravação, nada é gravado.</p>
        <div className="plan">{plan.create.map((f) => <div key={f} className="add">+ {f}</div>)}{plan.update.map((f) => <div key={f} style={{ color: "var(--ambar)" }}>~ {f}</div>)}</div>
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 18 }}><button className="btn sec" onClick={() => setModal("closed")}>Cancelar</button><button className="btn" autoFocus onClick={() => void run()}>Confirmar e aplicar</button></div>
      </> : <>
        <h2 style={{ fontSize: "1.4rem" }}>{modal === "done" ? "Pronto" : "Aplicando…"}</h2>
        <div style={{ marginTop: 14 }}>{steps.map((s, i) => <div key={s} className={`check ${i < ticks || modal === "done" ? "on" : ""}`}><span className="ck">{i < ticks || modal === "done" ? "✓" : ""}</span>{s}</div>)}</div>
        {modal === "done" && <div className="row" style={{ justifyContent: "flex-end", marginTop: 18 }}><button className="btn sec" onClick={() => setModal("closed")}>Fechar</button></div>}
      </>}
    </Modal>
  </>;
}

/* ---------- Visão geral + Acompanhamento ---------- */
function light(status: string, integrity: string[]): [string, string] {
  if (status === "FAILED" || integrity.includes("MISSING")) return ["r", status];
  if (integrity.some((i) => i === "STALE" || i === "EXPIRED")) return ["y", status];
  if (status === "VERIFIED" && integrity.every((i) => i === "CURRENT")) return ["g", status];
  if (status === "PENDING" || status === "N_A") return ["n", status];
  return ["y", status];
}

function Tracking() {
  const { store } = useProjectApi();
  const [data, setData] = useState<TrackingData | null>(null);
  useEffect(() => { void store.tracking().then(setData); }, [store]);
  if (!data) return <p className="muted">Carregando…</p>;
  const reqs = data.requirements.filter((r) => r.status !== "PENDING" && r.status !== "N_A");
  return <>
    {!reqs.length ? <div className="note"><span className="ni">i</span><div>Nenhum requisito em andamento ainda. Quando você marcar requisitos como "Aplica" e o projeto começar a ser construído, cada um ganha uma luz aqui conforme a evidência registrada (comando <span className="mono">requirements set-status</span> da CLI).</div></div> :
      <div className="card" style={{ padding: 0, overflow: "hidden" }}><table className="track"><thead><tr><th>REQUISITO</th><th>ESTADO</th><th>EVIDÊNCIA</th></tr></thead><tbody>
        {reqs.slice(0, 200).map((r) => { const [c, s] = light(r.status, r.integrity); return <tr key={r.id}><td><span className="mono muted">{r.id}</span> {r.title}</td><td><span className={`light ${c}`} />{s}</td><td>{r.integrity.length ? r.integrity.map((i) => <span key={i} className={`tag ${i === "CURRENT" ? "t" : i === "MISSING" ? "c" : "a"}`}>{i}</span>) : <span className="tag">sem evidência</span>}</td></tr>; })}
      </tbody></table></div>}
    <div className="grid2 block">
      {data.architecture ? <div className={`note ${data.architecture.status === "DRIFT" ? "err" : "ok"}`}><span className="ni">{data.architecture.status === "DRIFT" ? "✕" : "✓"}</span><div><b>Arquitetura · {data.architecture.status}</b><br />{data.architecture.contracts.length} contrato(s) conferidos contra os ADRs.</div></div>
        : <div className="note"><span className="ni">i</span><div><b>Arquitetura</b><br />Sem <span className="mono">docs/architecture/contracts.json</span>: nada para conferir ainda.</div></div>}
      <div className="note ok"><span className="ni">⌕</span><div><b>IAs instaladas</b><br />{data.hosts.filter((h) => h.detected).map((h) => `${h.id} ${h.version ?? ""}`).join(" · ") || "nenhuma encontrada"}</div></div>
    </div>
  </>;
}

export function OverviewSection({ onGo }: { onGo(id: SectionId): void }) {
  const api = useProjectApi();
  const [tab, setTab] = useState<"resumo" | "acomp">("resumo");
  const [offset, setOffset] = useState<number | null>(null);
  const pc = progress(api), C = 2 * Math.PI * 88;
  useEffect(() => { const r = requestAnimationFrame(() => setOffset(C * (1 - pc / 100))); return () => cancelAnimationFrame(r); }, [pc, C]);
  const firstErr = api.findings.find((f) => f.severity === "error");
  const firstOpen = STEPS.find((s) => s.status(api) !== "done");
  const next = firstErr ? { id: firstErr.section as SectionId, m: firstErr.message } : firstOpen ? { id: firstOpen.id, m: `Continue por ${firstOpen.title}: ${firstOpen.description.toLowerCase()}.` } : { id: "gerar" as SectionId, m: "Tudo definido. Gere o projeto." };
  const tabs = <div className="tabs" role="tablist">{([["resumo", "Resumo"], ["acomp", "Acompanhamento"]] as const).map(([v, l]) => <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)}>{l}</button>)}</div>;
  if (tab === "acomp") return <><Header eyebrow="Visão geral" title="Acompanhamento da construção">A ASES-CLI compara o que está sendo construído com o plano. Cada requisito acende uma luz conforme a evidência registrada.</Header>{tabs}<Tracking /></>;
  return <>
    <Header eyebrow="Visão geral" title={api.answers.name}>Tudo o que define o projeto, com o que já está pronto e o que falta. Clique numa seção para editar.</Header>
    {tabs}
    <div className="ov">
      <div className="card" style={{ display: "grid", placeItems: "center", padding: 24 }}>
        <div className="ring"><svg width="200" height="200"><circle className="bg" cx="100" cy="100" r="88" /><circle className="fg" cx="100" cy="100" r="88" strokeDasharray={C} strokeDashoffset={offset ?? C} /></svg>
          <div className="lbl"><div><b>{pc}%</b><small>definido</small></div></div></div>
        <p className="muted" style={{ fontSize: 13, marginTop: 12, textAlign: "center" }}>{api.findings.filter((f) => f.severity === "error").length} erro(s) · {api.findings.filter((f) => f.severity === "block").length} bloqueio(s) · {api.findings.filter((f) => f.severity === "warn").length} aviso(s)</p>
      </div>
      <div className="secgrid">{STEPS.map((s) => { const st = s.status(api); return <button key={s.id} className="seccard" onClick={() => onGo(s.id)}><div className="row"><b>{s.title}</b><span className={`st ${st}`}>{st === "done" ? "✓" : st === "part" ? "◐" : ""}</span></div><small>{s.summary(api)}</small></button>; })}</div>
    </div>
    <div className="block"><h3>Próximo passo sugerido</h3><button className="vitem" onClick={() => onGo(next.id)}><span style={{ color: "var(--luz)", fontWeight: 700 }}>→</span><div>{next.m}<small>{sectionDef(next.id).title}</small></div></button></div>
  </>;
}
