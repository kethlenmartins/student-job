import { useEffect, useState } from "react";
import {
  BookOpen,
  ChevronRight,
  Component,
  Database,
  Grid2X2,
  Layers3,
  LayoutTemplate,
  Menu,
  Palette,
  X,
} from "lucide-react";
import { Control, Text } from "./components/FoundationUI";
import CatalogPage from "./pages/CatalogPage";
import FoundationsPage from "./pages/FoundationsPage";

const stages = [
  { id: "00", label: "Contexto", detail: "Contratos permanentes", icon: BookOpen },
  { id: "01", label: "Foundations", detail: "Tokens e fundamentos", icon: Palette },
  { id: "02", label: "Primitivos", detail: "Controles e navegação", icon: Component },
  { id: "03", label: "Dados", detail: "Visualização e filtros", icon: Database },
  { id: "04", label: "Domínio", detail: "Operação e feedback", icon: Layers3 },
  { id: "05", label: "Templates", detail: "14 composições", icon: LayoutTemplate },
] as const;

function getInitialStage() {
  const hash = window.location.hash.replace("#stage-", "");
  return stages.some((stage) => stage.id === hash) ? hash : "00";
}

export default function App() {
  const [stage, setStage] = useState(getInitialStage);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    window.history.replaceState(null, "", `#stage-${stage}`);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [stage]);
  if (stage === "01")
    return (
      <div className="foundation-route">
        <Control className="return-catalog" onClick={() => setStage("00")}>
          <Grid2X2 size={15} /> Todas as etapas
        </Control>
        <FoundationsPage />
      </div>
    );
  return (
    <div className="portal-shell">
      <header className="portal-mobile-header">
        <Control aria-label="Abrir menu de etapas" onClick={() => setOpen(true)}>
          <Menu size={20} />
        </Control>
        <strong>Student Job</strong>
        <span>DS V1</span>
      </header>
      {open && <div className="portal-backdrop" onClick={() => setOpen(false)} />}
      <aside className={`portal-sidebar ${open ? "open" : ""}`}>
        <div className="portal-brand">
          <Text as="h2">
            Student Job<span>.</span>
          </Text>
          <small>DESIGN SYSTEM · V1</small>
          <Control aria-label="Fechar menu" onClick={() => setOpen(false)}>
            <X size={18} />
          </Control>
        </div>
        <div className="portal-project">
          <span>SJ</span>
          <div>
            <strong>Biblioteca de interface</strong>
            <small>Estudo de Carreiras em Tecnologia</small>
          </div>
        </div>
        <nav aria-label="Etapas da biblioteca">
          <span>ETAPAS 00–05</span>
          {stages.map(({ id, label, detail, icon: Icon }) => (
            <Control
              key={id}
              active={stage === id}
              aria-current={stage === id ? "page" : undefined}
              onClick={() => {
                setStage(id);
                setOpen(false);
              }}
            >
              <code>{id}</code>
              <Icon size={17} />
              <span>
                <strong>{label}</strong>
                <small>{detail}</small>
              </span>
              <ChevronRight size={14} />
            </Control>
          ))}
        </nav>
        <div className="portal-sidebar-footer">
          <span className="portal-live" /> <span>Protótipo local</span>
          <code>SEM BACKEND</code>
        </div>
      </aside>
      <div className="portal-main">
        <header className="portal-topbar">
          <div>
            <span>Biblioteca</span>
            <ChevronRight size={13} />
            <strong>Etapa {stage}</strong>
          </div>
          <span className="demo-pill">Fixtures de demonstração</span>
        </header>
        <main>
          <CatalogPage stage={stage} />
        </main>
      </div>
    </div>
  );
}
