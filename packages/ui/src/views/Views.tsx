import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SectionView } from "../sections";
import { SECTIONS, STEPS, progress, type SectionId, type Status } from "../sections/registry";
import { useProjectApi } from "../state/useProject";

function StatusDot({ id }: { id: SectionId }) {
  const api = useProjectApi();
  const def = SECTIONS.find((s) => s.id === id)!;
  const st: Status = def.status(api);
  const err = api.findings.some((f) => f.section === id && f.severity === "error");
  return <span className={`st ${err ? "err" : st}`}>{err ? "!" : st === "done" ? "✓" : st === "part" ? "◐" : ""}</span>;
}

/* ---------- Painel ---------- */
export function PanelView({ section, onGo }: { section: SectionId; onGo(id: SectionId): void }) {
  const api = useProjectApi();
  const list = useRef<HTMLDivElement>(null);
  const [y, setY] = useState(0);
  useLayoutEffect(() => { const el = list.current?.querySelector<HTMLElement>("[aria-current=page]"); if (el) setY(el.offsetTop); }, [section]);
  useEffect(() => { scrollTo({ top: 0 }); api.markVisited(section); }, [section]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="panel">
    <nav className="side" aria-label="Seções"><div className="navlist" ref={list}>
      <span className="hl" style={{ transform: `translateY(${y}px)` }} />
      {SECTIONS.map((s) => <button key={s.id} className="nav" aria-current={section === s.id ? "page" : undefined} onClick={() => onGo(s.id)}>
        {s.id === "visao" ? <span className="st" style={{ boxShadow: "none", color: "var(--luz)" }}>◎</span> : <StatusDot id={s.id} />}
        <span><b>{s.title}</b><small>{s.summary(api)}</small></span>
      </button>)}
    </div></nav>
    <main className="main"><div key={section} className="sec-enter"><SectionView id={section} onGo={onGo} /></div></main>
  </div>;
}

/* ---------- Passo a passo ---------- */
export function WizardView({ section, onGo, onFinish }: { section: SectionId; onGo(id: SectionId): void; onFinish(): void }) {
  const api = useProjectApi();
  const current = STEPS.some((s) => s.id === section) ? section : "escopo";
  const i = STEPS.findIndex((s) => s.id === current);
  const prev = useRef(i);
  const dir = i < prev.current ? "slide-b" : "slide-f";
  useEffect(() => { prev.current = i; scrollTo({ top: 0 }); api.markVisited(current); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <div className="wiz">
      <div className="stepper">
        <div className="line"><i style={{ transform: `scaleX(${i / (STEPS.length - 1)})` }} /></div>
        {STEPS.map((s, j) => { const done = j !== i && (j < i || s.status(api) === "done"); return <button key={s.id} className={`step ${done ? "done" : ""} ${j === i ? "cur" : ""}`} onClick={() => onGo(s.id)}><span className="dot">{done ? "✓" : j + 1}</span>{s.title.split(" ")[0]}</button>; })}
      </div>
      <div className="wiz-body"><div key={current} className={dir}><SectionView id={current} onGo={onGo} /></div></div>
    </div>
    <div className="wiz-foot"><div className="in">
      <button className="btn sec" disabled={i === 0} onClick={() => onGo(STEPS[Math.max(0, i - 1)]!.id)}>← Voltar</button>
      <span className="muted" style={{ fontSize: 13 }}>Etapa {i + 1} de {STEPS.length}</span>
      {i < STEPS.length - 1 ? <button className="btn" onClick={() => onGo(STEPS[i + 1]!.id)}>Próximo →</button> : <button className="btn" onClick={onFinish}>Revisar e aplicar</button>}
    </div></div>
  </>;
}

/* ---------- Mapa ---------- */
export function MapView({ onOpen, onOverview }: { onOpen(id: SectionId): void; onOverview(): void }) {
  const api = useProjectApi();
  const [size, setSize] = useState({ w: innerWidth, h: Math.max(560, innerHeight - 57) });
  useEffect(() => { const r = () => setSize({ w: innerWidth, h: Math.max(560, innerHeight - 57) }); addEventListener("resize", r); return () => removeEventListener("resize", r); }, []);
  const cx = size.w / 2, cy = size.h / 2, rx = Math.min(size.w * 0.36, 520), ry = Math.min(size.h * 0.36, 260);
  const nodes = STEPS.map((s, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / STEPS.length; return { s, i, x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }; });
  return <div className="map">
    <svg className="links">{nodes.map(({ s, x, y }) => <line key={s.id} x1={cx} y1={cy} x2={x} y2={y} className={s.status(api) === "done" ? "ok" : ""} />)}</svg>
    <button className="node center" style={{ left: cx, top: cy }} onClick={onOverview}><div className="big">{progress(api)}%</div><b>{api.answers.name}</b><small>Visão geral e validação</small></button>
    {nodes.map(({ s, i, x, y }) => <button key={s.id} className="node" style={{ left: x, top: y, animationDelay: `${80 + i * 45}ms` }} onClick={() => onOpen(s.id)}>
      <div className="row"><b>{s.title}</b><StatusDot id={s.id} /></div><small>{s.summary(api)}</small>
    </button>)}
    <p className="maphint">Clique num bloco para editar. As linhas ficam teal quando a seção está completa.</p>
  </div>;
}
