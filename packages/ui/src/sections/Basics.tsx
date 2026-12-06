import { useState, type KeyboardEvent } from "react";
import { InlineFindings } from "../shell/Shell";
import { useProjectApi } from "../state/useProject";
import { APPROVALS, APP_TYPES, DATABASES, HOSTINGS, HOST_IDS, INTEGRATIONS, LANGS, ROLES, SCALES, TEMPLATE_FRAMEWORKS } from "./catalog-data";
import { Header, hostName } from "./registry";

function Chip({ on, onClick, children }: { on: boolean; onClick(): void; children: string }) {
  return <button className="chip" aria-pressed={on} onClick={onClick}>{children}</button>;
}
function Switch({ on, label, onChange }: { on: boolean; label: string; onChange(v: boolean): void }) {
  return <button className="switch" role="switch" aria-label={label} aria-checked={on} onClick={() => onChange(!on)} />;
}

function ScopeList({ items, onChange, pressed }: { items: string[]; onChange(v: string[]): void; pressed: boolean }) {
  const [draft, setDraft] = useState("");
  const add = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter" && draft.trim()) { onChange([...items, draft.trim()]); setDraft(""); } };
  return <div className="chips">
    {items.map((x) => <button key={x} className="chip" aria-pressed={pressed} onClick={() => onChange(items.filter((y) => y !== x))} aria-label={`Remover ${x}`}>{x}<span className="x">×</span></button>)}
    <input className="inp" style={{ width: 220, padding: "6px 12px", borderRadius: 999 }} placeholder="+ adicionar e Enter" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={add} />
  </div>;
}

export function ScopeSection() {
  const { answers: a, project: p, update, updateAnswers } = useProjectApi();
  return <>
    <Header eyebrow="1 · Escopo" title="O que é o sistema e até onde ele vai">Estas respostas viram os primeiros requisitos (REQ-001 a REQ-009) e a base da SPEC.</Header>
    <div className="grid2">
      <div className="field"><label htmlFor="f-name">Nome oficial</label><input id="f-name" className="inp" value={a.name} onChange={(e) => updateAnswers({ name: e.target.value })} /><span className="hint">REQ-001 · aparece em toda a documentação</span></div>
      <div className="field"><label>Tipo de aplicação</label><div className="chips">{APP_TYPES.map(([v, l]) => <Chip key={v} on={a.applicationType === v} onClick={() => updateAnswers({ applicationType: v as typeof a.applicationType })}>{l}</Chip>)}</div></div>
      <div className="field"><label htmlFor="f-prob">Problema central</label><textarea id="f-prob" className="inp" value={p.problem} placeholder="Ex.: clínicas perdem consultas porque o agendamento é por telefone." onChange={(e) => update({ problem: e.target.value })} /><span className="hint">REQ-003</span></div>
      <div className="field"><label htmlFor="f-users">Quem vai usar</label><textarea id="f-users" className="inp" value={p.users} placeholder="Ex.: recepcionistas, médicos e pacientes." onChange={(e) => update({ users: e.target.value })} /><span className="hint">REQ-004 e REQ-005</span></div>
    </div>
    <div className="block"><h3>Dentro do escopo</h3><ScopeList items={p.inScope} pressed onChange={(inScope) => update({ inScope })} /></div>
    <div className="block"><h3>Fora do escopo</h3><ScopeList items={p.outScope} pressed={false} onChange={(outScope) => update({ outScope })} /></div>
    <div className="grid2 block">
      <div className="card row"><div style={{ flex: 1 }}><b>Dados pessoais ou sensíveis</b><div className="muted" style={{ fontSize: 13 }}>Saúde, documentos, finanças, menores…</div></div><Switch on={a.sensitiveData} label="Dados sensíveis" onChange={(sensitiveData) => updateAnswers({ sensitiveData })} /></div>
      <div className="card"><b>Escala esperada</b><div className="chips" style={{ marginTop: 8 }}>{SCALES.map(([v, l]) => <Chip key={v} on={a.expectedScale === v} onClick={() => updateAnswers({ expectedScale: v })}>{l}</Chip>)}</div></div>
    </div>
    <InlineFindings section="escopo" />
  </>;
}

export function StackSection() {
  const { answers: a, project: p, state, update, updateAnswers } = useProjectApi();
  const fws = a.language ? LANGS[a.language]?.fw ?? [] : [];
  const hint = state.context.language;
  return <>
    <Header eyebrow="2 · Linguagem e stack" title="Com que tecnologia o sistema será feito">Se você ainda não sabe, deixe em branco: a ASES-CLI propõe uma opção com justificativa, sempre como PROPOSED, nunca confirmada sozinha.</Header>
    {state.context.files.length > 0 && <div className="note ok" style={{ marginBottom: 18 }}><span className="ni">⌕</span><div>Encontrei <span className="mono">{state.context.files.join(", ")}</span> nesta pasta{hint ? <>, o que indica <b>{hint}</b></> : null}. É só uma pista; a escolha é sua.</div></div>}
    <div className="block"><h3>Linguagem</h3><div className="opts">{Object.entries(LANGS).map(([l, o]) =>
      <button key={l} className="opt" aria-label={`${l}: ${o.fw.join(", ")}`} aria-pressed={a.language === l} onClick={() => { updateAnswers({ language: l }); update({ framework: undefined }); }}><span className="ic" aria-hidden="true">{o.ic}</span><b>{l}</b><small>{o.fw.slice(0, 3).join(", ")}{o.fw.length > 3 ? "…" : ""}</small></button>)}</div></div>
    {a.language && <div className="block sec-enter"><h3>Framework</h3><div className="opts">{fws.map((f) =>
      <button key={f} className="opt" aria-label={`${f}, ${TEMPLATE_FRAMEWORKS[`${a.language}|${f}`] ? "tem modelo pronto" : "sem modelo ainda"}`} aria-pressed={p.framework === f} onClick={() => update({ framework: f })}><b>{f}</b><small>{TEMPLATE_FRAMEWORKS[`${a.language}|${f}`] ? "tem modelo pronto" : "sem modelo ainda"}</small></button>)}</div></div>}
    <div className="grid2 block">
      <div className="field"><label>Hospedagem</label><div className="chips">{HOSTINGS.map((h) => <Chip key={h} on={a.hosting === h} onClick={() => updateAnswers({ hosting: h })}>{h}</Chip>)}</div></div>
      <div className="field"><label>Banco de dados</label><div className="chips">{DATABASES.map((d) => <Chip key={d} on={a.database === d} onClick={() => updateAnswers({ database: d })}>{d}</Chip>)}</div></div>
    </div>
    <InlineFindings section="stack" />
  </>;
}

export function HarnessSection() {
  const { project: p, state, update } = useProjectApi();
  const setRole = (id: (typeof HOST_IDS)[number], role: (typeof ROLES)[number]) => {
    const hosts = { ...p.hosts };
    if (role === "Principal") for (const h of HOST_IDS) if (hosts[h] === "Principal") hosts[h] = "Executor";
    hosts[id] = role;
    update({ hosts });
  };
  return <>
    <Header eyebrow="3 · Harness" title="Quais IAs trabalham no projeto e com que regras">A IA principal implementa; o revisor confere de forma independente. Cada uma usa a própria conta e cota. A ASES-CLI nunca faz login por você.</Header>
    <div className="hosts">{HOST_IDS.map((id) => {
      const d = state.hosts.find((h) => h.id === id);
      return <div key={id} className={`host ${p.hosts[id] !== "Desligado" ? "on" : ""}`}>
        <div className="hn">{hostName(id)}{p.hosts[id] === "Principal" && <span className="tag t">principal</span>}</div>
        <div className="ver">{d?.detected ? `${d.version ?? "versão desconhecida"} · instalado` : "não encontrado"}{id === "gemini-cli" ? " · legado" : ""}</div>
        <div className="roles">{ROLES.map((r) => <Chip key={r} on={p.hosts[id] === r} onClick={() => setRole(id, r)}>{r}</Chip>)}</div>
        {!d?.detected && p.hosts[id] !== "Desligado" && <div className="hint" style={{ color: "var(--ambar)", marginTop: 8, fontSize: 12, lineHeight: 1.4 }} title="O Gerar (nível 2+) cria os arquivos de integração mesmo sem a IA instalada.">⚠ Não instalada aqui; os arquivos dela serão criados mesmo assim.</div>}
      </div>;
    })}</div>
    <div className="block card"><b>Quando as IAs podem gravar arquivos?</b><p className="muted" style={{ fontSize: 13, margin: "2px 0 10px" }}>A política é default-deny: o que não está permitido fica proibido.</p>
      <div className="chips">{APPROVALS.map((x) => <Chip key={x} on={p.approval === x} onClick={() => update({ approval: x })}>{x}</Chip>)}</div></div>
    <InlineFindings section="harness" />
  </>;
}

export function IntegrationsSection() {
  const { project: p, update } = useProjectApi();
  return <>
    <Header eyebrow="4 · Integrações" title="Com quais serviços o projeto conversa">Tudo começa desligado, exceto o MCP local. Nada faz chamadas de rede sem você ativar aqui.</Header>
    <div style={{ display: "grid", gap: 10 }}>{INTEGRATIONS.map((x) =>
      <div key={x.id} className="card row"><div style={{ flex: 1 }}><div className="row" style={{ gap: 8 }}><b>{x.name}</b>{x.tags.map((t) => <span key={t} className={`tag ${t.startsWith("requer") ? "a" : ""}`}>{t}</span>)}</div><div className="muted" style={{ fontSize: 13 }}>{x.desc}</div></div>
        <Switch on={p.integrations[x.id]} label={x.name} onChange={(v) => update({ integrations: { ...p.integrations, [x.id]: v } })} /></div>)}</div>
    <InlineFindings section="integracoes" />
  </>;
}
