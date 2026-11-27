import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import logoDark from "../assets/brand/eureka42-horizontal-escuro.svg";
import logoLight from "../assets/brand/eureka42-horizontal-claro.svg";
import symbolDark from "../assets/brand/eureka42-simbolo-luz.svg";
import symbolLight from "../assets/brand/eureka42-simbolo-teal.svg";
import { progress, sectionDef, type SectionId } from "../sections/registry";
import { useProjectApi, type ToastKind } from "../state/useProject";

export type View = "wiz" | "panel" | "map";

/* ---------- Theme ---------- */
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme === "claro" ? "claro" : "escuro");
  const toggle = useCallback(() => {
    const flip = () => {
      const next = document.documentElement.dataset.theme === "claro" ? "escuro" : "claro";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("ases-ui-theme", next); } catch { /* storage unavailable */ }
      setTheme(next);
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(flip); else flip();
  }, []);
  return { theme, toggle };
}
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return <button className={`btn sec themebtn ${className}`} onClick={toggle} aria-label="Alternar tema claro ou escuro">{theme === "claro" ? "☾" : "☀"}</button>;
}
// Both variants are rendered; CSS picks one from [data-theme], so every logo follows the toggle.
export function Logo({ className }: { className?: string }) {
  return <><img className={`${className ?? ""} only-dark`} src={logoDark} alt="Eureka42" /><img className={`${className ?? ""} only-light`} src={logoLight} alt="Eureka42" /></>;
}
export function Symbol({ size = 26 }: { size?: number }) {
  return <><img className="only-dark" src={symbolDark} width={size} height={size} alt="" /><img className="only-light" src={symbolLight} width={size} height={size} alt="" /></>;
}

/* ---------- Toasts (Sonner-style transitions) ---------- */
interface ToastItem { id: number; message: string; kind: ToastKind; phase: "pre" | "in" | "out" }
export function useToasts() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const push = useCallback((message: string, kind: ToastKind = "ok") => {
    const id = ++seq.current;
    setItems((l) => [...l, { id, message, kind, phase: "pre" }]);
    requestAnimationFrame(() => requestAnimationFrame(() => setItems((l) => l.map((t) => t.id === id ? { ...t, phase: "in" } : t))));
    setTimeout(() => { setItems((l) => l.map((t) => t.id === id ? { ...t, phase: "out" } : t)); setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 260); }, 4000);
  }, []);
  const node = <div id="toasts" aria-live="polite">{items.map((t) => <div key={t.id} className={`toast ${t.kind} ${t.phase === "in" ? "" : t.phase}`}><span className="ni">{t.kind === "err" ? "✕" : t.kind === "warn" ? "!" : "✓"}</span><div>{t.message}</div></div>)}</div>;
  return { push, node };
}

/* ---------- Drawer and modal ---------- */
export function Drawer({ open, title, onClose, children }: { open: boolean; title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>("button,input,textarea")?.focus(), 50);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    return () => { clearTimeout(t); removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, [open, onClose]);
  return <>
    <div className={`backdrop ${open ? "open" : ""}`} onClick={onClose} />
    <aside ref={ref} className={`drawer ${open ? "open" : ""}`} aria-hidden={!open} aria-label={title}>
      <div className="dh"><b>{title}</b><button className="btn ghost" onClick={onClose} aria-label="Fechar">Fechar <span className="kbd">Esc</span></button></div>
      <div className="db">{open && children}</div>
    </aside>
  </>;
}
export function Modal({ open, label, onClose, children }: { open: boolean; label: string; onClose(): void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return <>
    <div className={`backdrop mback ${open ? "open" : ""}`} />
    <div className={`modal ${open ? "open" : ""}`} role="dialog" aria-modal="true" aria-label={label}>{open && children}</div>
  </>;
}

/* ---------- Intro ---------- */
export function Intro({ name, onPick }: { name: string; onPick(v: View): void }) {
  const dots = [1, 2, 3, 4, 5];
  return <>
    <ThemeToggle className="intro-theme" />
    <div className="intro">
      <div className="keys" aria-hidden="true"><span className="key"><Symbol size={34} /></span><span className="key">4</span><span className="key">2</span></div>
      <Logo className="logo" />
      <h1>Como você quer montar o <em>{name}</em>?</h1>
      <p className="lead">O projeto é o mesmo nas três formas. Você pode trocar a qualquer momento pelo seletor no topo.</p>
      <div className="modes">
        <button className="mode" onClick={() => onPick("wiz")}>
          <div className="mini"><div style={{ display: "flex", gap: 6, marginBottom: 12 }}>{dots.map((n, i) => <i key={n} style={{ width: 18, height: 18, borderRadius: "50%", ...(i < 2 ? { background: "var(--luz)" } : i === 2 ? { boxShadow: "inset 0 0 0 2px var(--luz)", background: "none" } : {}) }} />)}</div><i style={{ height: 12, width: "70%", marginBottom: 8 }} /><i style={{ height: 30, marginBottom: 8 }} /><i style={{ height: 22, width: "34%", marginLeft: "auto", background: "var(--luz)", opacity: 0.8 }} /></div>
          <h3>Passo a passo</h3><p>Uma etapa por vez, na ordem certa. Ideal para a primeira vez com o framework.</p><span className="tag">estilo Spring Initializr</span>
        </button>
        <button className="mode" onClick={() => onPick("panel")}>
          <div className="mini" style={{ display: "flex", gap: 8 }}><div style={{ width: "34%", display: "grid", gap: 6, alignContent: "start" }}>{[1, 1, 0.5, 0, 0.5, 0].map((v, i) => <i key={i} style={{ height: 12, ...(v === 1 ? { background: "var(--luz)", opacity: 0.7 } : {}) }} />)}</div><div style={{ flex: 1, display: "grid", gap: 6, alignContent: "start" }}><i style={{ height: 14, width: "60%" }} /><i style={{ height: 40 }} /><i style={{ height: 40 }} /></div></div>
          <h3>Painel</h3><p>Todas as seções num menu lateral. Vá direto ao que precisa, em qualquer ordem.</p><span className="tag">estilo Vue UI</span>
        </button>
        <button className="mode" onClick={() => onPick("map")}>
          <div className="mini"><svg width="100%" height="100%" viewBox="0 0 200 100" style={{ position: "absolute", inset: 0 }}><g style={{ stroke: "var(--linha)" }} strokeWidth="1.5"><line x1="100" y1="50" x2="30" y2="20" /><line x1="100" y1="50" x2="170" y2="20" /><line x1="100" y1="50" x2="30" y2="82" /><line x1="100" y1="50" x2="170" y2="82" /></g><rect x="78" y="40" width="44" height="20" rx="5" fill="none" style={{ stroke: "var(--luz)" }} strokeWidth="2" />{[[30, 20], [170, 20], [30, 82], [170, 82]].map(([x, y]) => <rect key={`${x}${y}`} x={x! - 18} y={y! - 8} width="36" height="16" rx="4" style={{ fill: "var(--s2)" }} />)}</svg></div>
          <h3>Mapa</h3><p>O projeto como diagrama de blocos ligados. Bom para enxergar o todo.</p><span className="tag">visão de conjunto</span>
        </button>
      </div>
    </div>
  </>;
}

/* ---------- Top bar ---------- */
const VIEWS: Array<[View, string]> = [["wiz", "Passo a passo"], ["panel", "Painel"], ["map", "Mapa"]];
export function TopBar({ view, onView, onValidation }: { view: View; onView(v: View): void; onValidation(): void }) {
  const api = useProjectApi();
  const seg = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState({ x: 0, w: 0 });
  useLayoutEffect(() => {
    const place = () => { const b = seg.current?.querySelector<HTMLButtonElement>("[aria-pressed=true]"); if (b) setInd({ x: b.offsetLeft, w: b.offsetWidth }); };
    place(); addEventListener("resize", place); return () => removeEventListener("resize", place);
  }, [view]);
  const blocking = api.findings.filter((f) => f.severity !== "warn").length;
  const pc = progress(api);
  return <header className="top">
    <div className="brand"><Symbol /><span>ASES-CLI</span></div>
    <span className="proj">{api.answers.name}</span>
    <div className="spacer" />
    <div className="seg" role="group" aria-label="Visualização" ref={seg}>
      <span className="ind" style={{ width: ind.w, transform: `translateX(${ind.x}px)` }} />
      {VIEWS.map(([v, l]) => <button key={v} aria-pressed={view === v} onClick={() => onView(v)}>{l}</button>)}
    </div>
    <div className="spacer" />
    <div className="pill"><div className="bar"><i style={{ transform: `scaleX(${pc / 100})` }} /></div><span className="pct">{pc}%</span></div>
    <button className="btn sec valbtn" onClick={onValidation} aria-label="Validação">Validação<span className={`badge${blocking ? "" : " warn"}${api.findings.length ? "" : " zero"}`}>{blocking || api.findings.length}</span></button>
    <ThemeToggle />
    <span className="saved"><i /> salvo</span>
  </header>;
}

/* ---------- Validation panel ---------- */
export function ValidationList({ onJump }: { onJump(id: SectionId): void }) {
  const { findings } = useProjectApi();
  const groups: Array<[string, string]> = [["error", "Erros: corrija antes de confirmar"], ["block", "Bloqueiam a confirmação da SPEC"], ["warn", "Avisos"]];
  return <>
    <p className="muted" style={{ marginBottom: 18 }}>A ASES-CLI confere o plano enquanto você preenche. Nada é bloqueado: você pode seguir, e a SPEC fica como proposta até resolver.</p>
    {!findings.length && <div className="note ok"><span className="ni">✓</span><div>Nenhuma pendência. O plano está consistente.</div></div>}
    {groups.map(([sev, label]) => {
      const items = findings.filter((f) => f.severity === sev);
      if (!items.length) return null;
      return <div className="vgroup" key={sev}><h4>{label} · {items.length}</h4>{items.map((f) =>
        <button className="vitem" key={f.key} onClick={() => onJump(f.section as SectionId)}>
          <span style={{ fontWeight: 700, color: sev === "error" ? "var(--coral)" : "var(--ambar)" }}>{sev === "error" ? "✕" : sev === "block" ? "⏸" : "!"}</span>
          <div>{f.message}<small>{sectionDef(f.section as SectionId).title} · {f.ref}</small></div>
        </button>)}</div>;
    })}
  </>;
}

export function InlineFindings({ section }: { section: string }) {
  const { findings } = useProjectApi();
  return <div className="inline-val">{findings.filter((f) => f.section === section).map((f) =>
    <div key={f.key} className={`note ${f.severity === "error" ? "err" : ""}`}><span className="ni">{f.severity === "error" ? "✕" : f.severity === "block" ? "⏸" : "!"}</span><div>{f.message} <span className={`tag ${f.severity === "error" ? "c" : "a"}`}>{f.ref}</span></div></div>)}</div>;
}
