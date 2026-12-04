import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleCheck,
  Clock3,
  Download,
  Filter,
  Info,
  LoaderCircle,
  LockKeyhole,
  MoreHorizontal,
  RefreshCw,
  Search,
  Server,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Control, Field, SelectField, Text, TextAreaField } from "./FoundationUI";

export function DemoCard({
  id,
  name,
  description,
  children,
  featured = false,
}: {
  id: string;
  name: string;
  description?: string;
  children?: ReactNode;
  featured?: boolean;
}) {
  return (
    <article className={`catalog-card ${featured ? "catalog-card-featured" : ""}`}>
      <div className="catalog-card-heading">
        <div>
          <code>{id}</code>
          <Text as="h3">{name}</Text>
        </div>
        <span className="catalog-status">
          <CircleCheck size={13} /> Disponível
        </span>
      </div>
      {description && <Text className="catalog-card-description">{description}</Text>}
      {children && <div className="catalog-demo">{children}</div>}
    </article>
  );
}

export function PrimitiveShowcase() {
  const [checked, setChecked] = useState(true);
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("Padrão");
  return (
    <div className="showcase-stack">
      <div className="showcase-row">
        <Control className="ds-button primary">Primário</Control>
        <Control className="ds-button secondary">Secundário</Control>
        <Control className="ds-button outline">Outline</Control>
        <Control className="ds-button accent">Acento</Control>
        <Control
          className="ds-button primary"
          disabled={loading}
          onClick={() => {
            setLoading(true);
            window.setTimeout(() => setLoading(false), 900);
          }}
        >
          {loading ? <LoaderCircle className="spin" size={15} /> : <Download size={15} />}
          {loading ? "Preparando…" : "Testar loading"}
        </Control>
      </div>
      <div className="form-grid">
        <Field
          label="Nome da pesquisa"
          placeholder="Ex.: Carreiras em tecnologia"
          description="Campo demonstrativo"
        />
        <SelectField label="Edição" options={["Demonstração 2026", "Demonstração 2025"]} />
        <Field label="E-mail" defaultValue="formato-inválido" error="Informe um e-mail válido." />
        <TextAreaField label="Observações" placeholder="Escreva uma nota interna…" rows={3} />
      </div>
      <div className="showcase-row">
        <Control
          className={`check-control ${checked ? "selected" : ""}`}
          aria-pressed={checked}
          onClick={() => setChecked(!checked)}
        >
          <span>{checked && <Check size={13} />}</span> Incluir desconhecidos
        </Control>
        <Control
          className={`switch-control ${enabled ? "selected" : ""}`}
          aria-pressed={enabled}
          onClick={() => setEnabled(!enabled)}
        >
          <span />
        </Control>
        <span className="control-label">
          Atualização automática {enabled ? "ativada" : "desativada"}
        </span>
        <span className="ds-badge success">Publicado</span>
        <span className="ds-badge warning">Atenção</span>
        <span className="ds-badge neutral">Rascunho</span>
      </div>
      <div className="ds-tabs">
        {["Padrão", "Hover", "Foco", "Desabilitado"].map((item) => (
          <Control key={item} active={tab === item} onClick={() => setTab(item)}>
            {item}
          </Control>
        ))}
      </div>
    </div>
  );
}

export function NavigationShowcase() {
  const [current, setCurrent] = useState("Visão geral");
  return (
    <div className="navigation-demo">
      <div className="public-nav-demo">
        <strong>
          Student Job<span>.</span>
        </strong>
        <div>
          {["Panorama", "Áreas", "Competências", "Metodologia"].map((item) => (
            <Control key={item} active={current === item} onClick={() => setCurrent(item)}>
              {item}
            </Control>
          ))}
        </div>
        <SelectField
          label="Edição publicada"
          options={["Demonstração 2026", "Demonstração 2025"]}
        />
      </div>
      <div className="app-layout-demo">
        <aside>
          <span className="workspace-mark">SJ</span>
          {["Visão geral", "Explorador", "Exportações"].map((item) => (
            <Control key={item} active={current === item} onClick={() => setCurrent(item)}>
              {item}
            </Control>
          ))}
        </aside>
        <div>
          <div className="demo-breadcrumb">
            Inteligência <span>/</span> {current}
          </div>
          <Text as="h3">{current}</Text>
          <Text>Layout analítico demonstrativo com navegação ativa e permissões.</Text>
        </div>
      </div>
    </div>
  );
}

const chartData = [
  ["Engenharia de software", 82],
  ["Dados e IA", 67],
  ["Produto digital", 49],
  ["Infraestrutura", 36],
  ["Segurança", 22],
] as const;

export function FilterAndCharts() {
  const [top, setTop] = useState(5);
  const [unit, setUnit] = useState("Quantidade");
  const [table, setTable] = useState(false);
  const rows = chartData.slice(0, top);
  return (
    <div className="showcase-stack">
      <div className="filter-demo">
        <div>
          <Filter size={15} />
          <strong>Filtros globais</strong>
        </div>
        <SelectField label="Edição" options={["Demonstração 2026"]} />
        <SelectField label="UF" options={["Todas", "SP", "RJ", "MG"]} />
        <span className="filter-chip">
          Área: Tecnologia <X size={12} />
        </span>
        <Control className="ds-button outline">
          <SlidersHorizontal size={14} /> Mais filtros
        </Control>
      </div>
      <div className="data-context">
        <Info size={15} />
        <span>
          <strong>Fixture de demonstração</strong> · Gold publicada · publicação DEMO-PUB-001 ·
          população F · versão DEMO-v1
        </span>
      </div>
      <div className="metric-grid">
        <Metric label="Vagas Tech finais" value="12.480" id="MKT-01" note="F no recorte" />
        <Metric
          label="Cobertura de descrição"
          value="94,2%"
          id="MKT-02"
          note="D / população elegível"
        />
        <Metric
          label="Vagas sem ocorrência"
          value="0"
          id="AREA-01"
          note="Zero válido, não ausência"
        />
        <Metric
          label="Mediana salarial"
          value="—"
          id="SAL-01"
          note="Amostra insuficiente"
          warning
        />
      </div>
      <div className="chart-card-demo">
        <div className="chart-card-header">
          <div>
            <code>VIZ-AREA-01 · AREA-01</code>
            <Text as="h3">Ranking de áreas</Text>
            <Text>Quantidade de vagas distintas por área.</Text>
          </div>
          <div className="chart-controls">
            <SelectField
              label="Top N"
              value={String(top)}
              onChange={(event) => setTop(Number(event.target.value))}
              options={["3", "5"]}
            />
            <SelectField
              label="Unidade"
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              options={["Quantidade", "Participação"]}
            />
          </div>
        </div>
        {!table ? (
          <div className="bar-chart" role="img" aria-label="Ranking demonstrativo de áreas">
            {rows.map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <div>
                  <i className={`bar-value-${value}`} />
                  <strong>{unit === "Quantidade" ? value * 10 : `${value}%`}</strong>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="data-table">
            <div>
              <strong>Área</strong>
              <strong>{unit}</strong>
            </div>
            {rows.map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <span>{unit === "Quantidade" ? value * 10 : `${value}%`}</span>
              </div>
            ))}
          </div>
        )}
        <div className="chart-card-footer">
          <span>Fonte: fixture local DEMO-v1 · denominador original preservado</span>
          <Control onClick={() => setTable(!table)}>
            {table ? <BarChart3 size={14} /> : <Search size={14} />}
            {table ? "Ver gráfico" : "Tabela alternativa"}
          </Control>
        </div>
      </div>
      <div className="edge-state-grid">
        <StateMini title="Zero válido" value="0" status="success" />
        <StateMini title="Ausência" value="—" status="muted" />
        <StateMini title="Amostra insuficiente" value="Oculto" status="warning" />
        <StateMini title="Comparação inválida" value="Delta bloqueado" status="danger" />
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  id,
  note,
  warning,
}: {
  label: string;
  value: string;
  id: string;
  note: string;
  warning?: boolean;
}) {
  return (
    <div className={`metric-demo ${warning ? "warning" : ""}`}>
      <code>{id}</code>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

function StateMini({ title, value, status }: { title: string; value: string; status: string }) {
  return (
    <div className={`state-mini ${status}`}>
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function VisualizationGallery() {
  const demos = [
    { kind: "stacked", title: "Área × nível" },
    { kind: "heat", title: "Skill × área" },
    { kind: "box", title: "Salário por área" },
    { kind: "hist", title: "Distribuição salarial" },
    { kind: "map", title: "Vagas por UF" },
    { kind: "grouped", title: "IA por área" },
    { kind: "diverging", title: "Variação" },
    { kind: "slope", title: "Ranking histórico" },
    { kind: "line", title: "Throughput" },
  ];
  return (
    <div className="viz-gallery">
      {demos.map((item) => (
        <div className="viz-mini" key={item.kind}>
          <div className="viz-mini-heading">
            <strong>{item.title}</strong>
            <MoreHorizontal size={14} />
          </div>
          <div className={`viz-canvas viz-${item.kind}`}>
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <span>Fixture demonstrativa · escala e unidade explícitas</span>
        </div>
      ))}
    </div>
  );
}

export function DomainShowcase() {
  const [dialog, setDialog] = useState<"agent" | "publish" | null>(null);
  const [retrying, setRetrying] = useState(false);
  return (
    <div className="domain-grid">
      <div className="domain-card agent-card">
        <div className="domain-heading">
          <span className="domain-icon">
            <Server size={17} />
          </span>
          <div>
            <code>CMP-060 · AgentCard</code>
            <Text as="h3">Agente atlas-03</Text>
          </div>
          <span className="ds-badge success">Online</span>
        </div>
        <div className="domain-meta">
          <span>
            <strong>Não aceita tarefas</strong> Estado independente da conectividade
          </span>
          <span>Heartbeat há 18 s</span>
        </div>
        <div className="slot-grid" aria-label="Slots dinâmicos">
          <span className="busy">1</span>
          <span className="busy">2</span>
          <span>3</span>
          <span>4</span>
          <span>5</span>
          <span className="unavailable">6</span>
        </div>
        <Control className="ds-button outline" onClick={() => setDialog("agent")}>
          Ver registro demonstrativo
        </Control>
      </div>
      <div className="domain-card task-card">
        <div className="domain-heading">
          <span className="domain-icon warning">
            <RefreshCw size={17} />
          </span>
          <div>
            <code>CMP-063 · TaskCard</code>
            <Text as="h3">TASK-DEMO-042</Text>
          </div>
          <span className="ds-badge warning">Retryable</span>
        </div>
        <div className="domain-meta">
          <span>Extração · tentativa 2 de 3</span>
          <span>Falha transitória simulada · sem dados sensíveis</span>
        </div>
        <Control
          className="ds-button primary"
          disabled={retrying}
          onClick={() => {
            setRetrying(true);
            window.setTimeout(() => setRetrying(false), 1000);
          }}
        >
          {retrying ? <LoaderCircle className="spin" size={14} /> : <RefreshCw size={14} />}
          {retrying ? "Criando tentativa…" : "Simular retry"}
        </Control>
      </div>
      <div className="domain-card pipeline-card">
        <div className="domain-heading">
          <div>
            <code>CMP-065 · PipelineGraph</code>
            <Text as="h3">DAG da pesquisa</Text>
          </div>
          <span className="ds-badge neutral">Demonstração</span>
        </div>
        <div className="pipeline-graph">
          <span className="done">
            Coletar <Check size={12} />
          </span>
          <ArrowRight size={14} />
          <span className="done">
            Normalizar <Check size={12} />
          </span>
          <ArrowRight size={14} />
          <span className="running">
            Classificar <LoaderCircle size={12} />
          </span>
          <ArrowRight size={14} />
          <span className="blocked">
            Publicar <LockKeyhole size={12} />
          </span>
        </div>
      </div>
      <div className="domain-card quality-card">
        <div className="domain-heading">
          <span className="domain-icon danger">
            <AlertTriangle size={17} />
          </span>
          <div>
            <code>CMP-076 · QualityCheck</code>
            <Text as="h3">Reconciliação de registros</Text>
          </div>
          <span className="ds-badge danger">Falhou</span>
        </div>
        <div className="quality-comparison">
          <span>
            Esperado<strong>12.480</strong>
          </span>
          <span>
            Observado<strong>12.438</strong>
          </span>
          <span>
            Diferença<strong>−42</strong>
          </span>
        </div>
        <Text>
          Regra DEMO-DQ-14 · severidade bloqueante. Resultado não pode ser alterado manualmente.
        </Text>
      </div>
      <div className="domain-card publication-card">
        <div className="domain-heading">
          <span className="domain-icon">
            <Clock3 size={17} />
          </span>
          <div>
            <code>CMP-077–079 · Publicação</code>
            <Text as="h3">Candidata DEMO-PUB-002</Text>
          </div>
          <span className="ds-badge warning">Bloqueada</span>
        </div>
        <div className="publication-gates">
          <span className="pass">
            <Check size={13} /> Manifesto íntegro
          </span>
          <span className="fail">
            <X size={13} /> Qualidade bloqueante
          </span>
          <span>
            <Clock3 size={13} /> Aprovação pendente
          </span>
        </div>
        <Control className="ds-button primary" disabled>
          Publicar
        </Control>
        <Control className="ds-button outline" onClick={() => setDialog("publish")}>
          Ver preview seguro
        </Control>
      </div>
      <FeedbackGallery />
      {dialog && (
        <div className="demo-overlay" role="presentation">
          <div
            className="demo-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
          >
            <div>
              <Text as="h3" id="dialog-title">
                {dialog === "agent" ? "Registro demonstrativo" : "Preview da candidata"}
              </Text>
              <Control aria-label="Fechar" onClick={() => setDialog(null)}>
                <X size={17} />
              </Control>
            </div>
            <Text>
              {dialog === "agent"
                ? "Nenhuma credencial real é criada ou exibida. Este fluxo demonstra apenas o contrato visual."
                : "Preview baseado em fixtures locais. A falha bloqueante impede qualquer simulação de publicação."}
            </Text>
            <div className="dialog-actions">
              <Control className="ds-button outline" onClick={() => setDialog(null)}>
                Fechar
              </Control>
              <Control className="ds-button primary" disabled={dialog === "publish"}>
                {dialog === "publish" ? "Publicação bloqueada" : "Entendido"}
              </Control>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FeedbackGallery() {
  const states = [
    [LoaderCircle, "Carregando", "Skeleton preserva o layout"],
    [Search, "Vazio", "Nenhum resultado no recorte"],
    [AlertTriangle, "Erro", "Não foi possível carregar"],
    [Clock3, "Indisponível", "Produto não publicado"],
    [Info, "Amostra insuficiente", "Valor suprimido"],
    [LockKeyhole, "Acesso negado", "Permissão necessária"],
  ] as const;
  return (
    <div className="domain-card feedback-card">
      <div className="domain-heading">
        <div>
          <code>CMP-086–100 · Feedback</code>
          <Text as="h3">Estados claramente distintos</Text>
        </div>
      </div>
      <div className="feedback-grid">
        {states.map(([Icon, title, detail]) => (
          <div key={title}>
            <Icon size={17} />
            <strong>{title}</strong>
            <span>{detail}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TemplatePreview({ type }: { type: string }) {
  const compact = ["EntityList", "EntityDetail", "SettingsLayout"].includes(type);
  const operational = [
    "OperationalDashboard",
    "PipelineMonitor",
    "QualityReview",
    "PublicationReview",
  ].includes(type);
  const editorial = ["EditorialLanding", "AreaCatalog", "MethodologyPage"].includes(type);
  return (
    <div
      className={`template-preview ${compact ? "compact" : ""} ${operational ? "operational" : ""} ${editorial ? "editorial" : ""}`}
    >
      <div className="template-preview-nav">
        <i />
        <i />
        <i />
        <span />
      </div>
      <div className="template-preview-body">
        {!editorial && (
          <div className="template-preview-side">
            <i />
            <i />
            <i />
          </div>
        )}
        <div className="template-preview-main">
          <span />
          <strong />
          <div className="template-preview-metrics">
            <i />
            <i />
            <i />
          </div>
          <div className="template-preview-content">
            <i />
            <i />
          </div>
        </div>
      </div>
    </div>
  );
}
