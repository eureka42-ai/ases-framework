import { useCallback, useMemo, useState } from "react";
import { createLocalStore } from "./data/localStore";
import { SectionView } from "./sections";
import { REVIEW_EVENT } from "./sections/Outcome";
import { sectionDef, type SectionId } from "./sections/registry";
import { Drawer, Intro, TopBar, ValidationList, useToasts, type View } from "./shell/Shell";
import { ProjectContext, useProject } from "./state/useProject";
import { MapView, PanelView, WizardView } from "./views/Views";

export function App() {
  const store = useMemo(() => createLocalStore(), []);
  const toasts = useToasts();
  const { api, error } = useProject(store, toasts.push);
  const [section, setSection] = useState<SectionId>("visao");
  const [drawer, setDrawer] = useState<SectionId | "validacao" | null>(null);
  const [swap, setSwap] = useState(false);
  const close = useCallback(() => setDrawer(null), []);

  if (error?.kind === "invalid") return <div className="intro">
    <h1>Arquivo de projeto inválido</h1>
    <p className="lead">O arquivo <span className="mono">.ases/project.json</span> não segue o formato esperado, então nada foi gravado por cima dele.</p>
    <pre className="plan" style={{ maxWidth: 720, textAlign: "left", marginTop: 18 }}>{JSON.stringify(error.details ?? error.message, null, 2)}</pre>
    <button className="btn" style={{ marginTop: 18 }} onClick={async () => { await store.restore(); location.reload(); }}>Restaurar padrão (o arquivo atual é guardado como .invalid)</button>
  </div>;
  if (error) return <div className="intro"><h1>Não foi possível abrir o projeto</h1><p className="lead">{error.message}</p></div>;
  if (!api) return <div className="intro"><p className="lead">Carregando…</p></div>;

  const view = api.project.view;
  const pick = (v: View) => {
    if (!view) { api.update({ view: v }); return; }
    if (v === view) return;
    setSwap(true);
    setTimeout(() => { api.update({ view: v }); setSwap(false); }, 200);
  };
  const go = (id: SectionId) => { if (view === "map" && id !== "visao") setDrawer(id); else { if (view === "map") api.update({ view: "panel" }); setSection(id); setDrawer(null); } };

  return <ProjectContext.Provider value={api}>
    {!view ? <Intro name={api.answers.name} onPick={pick} /> : <>
      <TopBar view={view} onView={pick} onValidation={() => setDrawer("validacao")} />
      <div id="view" className={swap ? "swap" : ""}>
        {view === "panel" && <PanelView section={section} onGo={go} />}
        {view === "wiz" && <WizardView section={section} onGo={go} onFinish={() => dispatchEvent(new Event(REVIEW_EVENT))} />}
        {view === "map" && <MapView onOpen={(id) => setDrawer(id)} onOverview={() => { api.update({ view: "panel" }); setSection("visao"); }} />}
      </div>
    </>}
    <Drawer open={drawer !== null} title={drawer === "validacao" ? "Validação" : drawer ? sectionDef(drawer).title : ""} onClose={close}>
      {drawer === "validacao" ? <ValidationList onJump={(id) => { setDrawer(null); setTimeout(() => go(id), view === "map" ? 420 : 0); }} /> : drawer ? <SectionView id={drawer} onGo={go} /> : null}
    </Drawer>
    {toasts.node}
  </ProjectContext.Provider>;
}
