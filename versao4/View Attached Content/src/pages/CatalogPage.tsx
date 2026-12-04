import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Component,
  Grid2X2,
  Layers3,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Control, Field, Text } from "../components/FoundationUI";
import {
  DemoCard,
  DomainShowcase,
  FilterAndCharts,
  NavigationShowcase,
  PrimitiveShowcase,
  TemplatePreview,
  VisualizationGallery,
} from "../components/CatalogPieces";
import { components, stageFamilies, templates, visualizations } from "../catalogs/library";

const stageCopy: Record<string, { eyebrow: string; title: string; description: string }> = {
  "00": {
    eyebrow: "CONTEXTO PERMANENTE",
    title: "Sistema Student Job",
    description: "Arquitetura de interface, contratos e princípios que orientam todas as etapas.",
  },
  "02": {
    eyebrow: "ETAPA 02",
    title: "Primitivos e navegação",
    description:
      "Controles acessíveis e estruturas de navegação para Viewer, CDL e operação técnica.",
  },
  "03": {
    eyebrow: "ETAPA 03",
    title: "Dados e filtros",
    description:
      "Métricas, visualizações e filtros com contexto, escala, fonte e alternativa tabular.",
  },
  "04": {
    eyebrow: "ETAPA 04",
    title: "Domínio e feedback",
    description: "Pesquisa, operação, governança e estados de sistema sem executar ações reais.",
  },
  "05": {
    eyebrow: "ETAPA 05",
    title: "Templates",
    description:
      "Quatorze composições responsivas com slots compartilhados e sem duplicação de navegação.",
  },
};

export default function CatalogPage({ stage }: { stage: string }) {
  const [query, setQuery] = useState("");
  const stageComponents = useMemo(
    () =>
      components
        .filter((item) => (stageFamilies[stage] ?? []).includes(item.family))
        .filter((item) => `${item.id} ${item.name}`.toLowerCase().includes(query.toLowerCase())),
    [query, stage],
  );
  const copy = stageCopy[stage];
  return (
    <div className="catalog-page">
      <div className="catalog-hero">
        <span>{copy.eyebrow}</span>
        <Text as="h1">
          {copy.title}
          <i>.</i>
        </Text>
        <Text>{copy.description}</Text>
        {stage !== "00" && stage !== "05" && (
          <div className="catalog-search">
            <Search size={16} />
            <Field
              label="Buscar no catálogo"
              aria-label="Buscar por nome ou ID"
              placeholder="Buscar por nome ou ID…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        )}
      </div>
      {stage === "00" && <Overview />}
      {stage === "02" && (
        <>
          <CatalogSection title="Controles fundamentais" count="CMP-001–016">
            <PrimitiveShowcase />
          </CatalogSection>
          <CatalogSection title="Navegação e layouts" count="CMP-017–026">
            <NavigationShowcase />
            <div className="layout-strip">
              {["PublicLayout", "AnalystLayout", "TechnicalLayout"].map((layout, index) => (
                <div key={layout}>
                  <span>0{index + 1}</span>
                  <strong>{layout}</strong>
                  <small>
                    {index === 0
                      ? "Navbar pública + seletor de edição"
                      : "Sidebar 248 / 64 px + Sheet mobile"}
                  </small>
                </div>
              ))}
            </div>
          </CatalogSection>
          <Registry items={stageComponents} />
        </>
      )}
      {stage === "03" && (
        <>
          <CatalogSection title="Contexto, filtros e métricas" count="CMP-027–051">
            <FilterAndCharts />
          </CatalogSection>
          <CatalogSection title="Galeria de visualizações" count="13 VIZ">
            <VisualizationGallery />
            <div className="viz-registry">
              {visualizations.map(([id, title, renderer]) => (
                <div key={id}>
                  <code>{id}</code>
                  <strong>{title}</strong>
                  <span>{renderer}</span>
                  <Check size={13} />
                </div>
              ))}
            </div>
          </CatalogSection>
          <Registry items={stageComponents} />
        </>
      )}
      {stage === "04" && (
        <>
          <CatalogSection title="Pesquisa, operação e governança" count="CMP-052–100">
            <DomainShowcase />
          </CatalogSection>
          <Registry items={stageComponents} />
        </>
      )}
      {stage === "05" && <Templates />}
    </div>
  );
}

function CatalogSection({
  title,
  count,
  children,
}: {
  title: string;
  count: string;
  children: React.ReactNode;
}) {
  return (
    <section className="catalog-section">
      <div className="catalog-section-heading">
        <div>
          <Text as="h2">{title}</Text>
          <Text>Fixtures locais identificadas como demonstração.</Text>
        </div>
        <code>{count}</code>
      </div>
      {children}
    </section>
  );
}

function Registry({ items }: { items: typeof components }) {
  return (
    <section className="catalog-section">
      <div className="catalog-section-heading">
        <div>
          <Text as="h2">Registro da etapa</Text>
          <Text>Inventário completo dos contratos cobertos nesta etapa.</Text>
        </div>
        <code>{items.length} componentes</code>
      </div>
      <div className="registry-grid">
        {items.map((item) => (
          <DemoCard key={item.id} id={item.id} name={item.name} description={item.family} />
        ))}
      </div>
      {items.length === 0 && (
        <div className="empty-catalog">
          <Search size={22} />
          <Text>Nenhum componente encontrado.</Text>
        </div>
      )}
    </section>
  );
}

function Overview() {
  const pillars = [
    [BookOpen, "Viewer", "Leitura editorial somente de Gold publicada.", "V01–V10"],
    [Grid2X2, "CDL", "Exploração e exportação conforme autorização.", "A01–A09"],
    [Layers3, "Técnico", "Execução, inspeção, qualidade e publicação.", "T01–T14"],
  ] as const;
  return (
    <>
      <section className="context-banner">
        <div>
          <Sparkles size={22} />
          <span>Protótipo React responsivo</span>
        </div>
        <Text as="h2">Uma linguagem comum para três espaços de trabalho.</Text>
        <Text>
          Nenhuma credencial, endpoint, scraping ou publicação real. Todos os valores apresentados
          são fixtures demonstrativas.
        </Text>
      </section>
      <div className="pillar-grid">
        {pillars.map(([Icon, title, description, range]) => (
          <div key={title}>
            <Icon size={21} />
            <code>{range}</code>
            <Text as="h3">{title}</Text>
            <Text>{description}</Text>
            <Control>
              Ver arquitetura <ArrowRight size={14} />
            </Control>
          </div>
        ))}
      </div>
      <CatalogSection title="Contratos permanentes" count="FONTE DE VERDADE">
        <div className="contract-grid">
          {[
            ["Gold publicada", "Única fonte analítica para Viewer e CDL."],
            ["Silver restrita", "Operação e dados intermediários não são públicos."],
            ["IDs preservados", "CMP, TPL, V/A/T, VIZ e UF permanecem rastreáveis."],
            ["Estados explícitos", "Zero, null, vazio, erro e acesso negado não se confundem."],
            ["Acessibilidade", "WCAG 2.2 AA, foco, teclado, reflow e alternativa tabular."],
            ["Fixtures locais", "Demonstrações não representam métricas ou serviços reais."],
          ].map(([title, description]) => (
            <div key={title}>
              <ShieldCheck size={17} />
              <strong>{title}</strong>
              <span>{description}</span>
            </div>
          ))}
        </div>
      </CatalogSection>
      <CatalogSection title="Cobertura da biblioteca" count="100 CMP · 13 VIZ · 14 TPL">
        <div className="coverage-track">
          {[
            "Foundations",
            "Primitivos",
            "Navegação",
            "Dados",
            "Filtros",
            "Pesquisa",
            "Operação",
            "Governança",
            "Feedback",
            "Templates",
          ].map((item, index) => (
            <div key={item}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <i />
              <strong>{item}</strong>
              <Check size={13} />
            </div>
          ))}
        </div>
      </CatalogSection>
    </>
  );
}

function Templates() {
  return (
    <section className="catalog-section template-section">
      <div className="catalog-section-heading">
        <div>
          <Text as="h2">Biblioteca de templates</Text>
          <Text>Slots compartilhados para conteúdo, ações, filtros, métricas e estados.</Text>
        </div>
        <code>14 composições</code>
      </div>
      <div className="template-grid">
        {templates.map(([id, name, screens]) => (
          <DemoCard key={id} id={id} name={name} description={`Aplicação: ${screens}`} featured>
            <TemplatePreview type={name} />
            <div className="template-slots">
              <span>Header</span>
              <span>Contexto</span>
              <span>Conteúdo</span>
              <span>Feedback</span>
            </div>
          </DemoCard>
        ))}
      </div>
      <div className="template-note">
        <Component size={19} />
        <div>
          <strong>Composição, não duplicação.</strong>
          <span>
            Os templates reutilizam os mesmos contratos de navegação e componentes das etapas
            anteriores. A troca de conteúdo acontece por slots.
          </span>
        </div>
      </div>
    </section>
  );
}
