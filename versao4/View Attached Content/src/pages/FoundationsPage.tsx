import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleCheck,
  Code2,
  Copy,
  Grid2X2,
  Info,
  Layers,
  LayoutTemplate,
  Menu,
  Monitor,
  Palette,
  PanelLeft,
  Ruler,
  Search,
  ShieldCheck,
  Smartphone,
  Tablet,
  Type,
  X,
} from "lucide-react";
import { Control, Section, Text } from "../components/FoundationUI";
import { contrast, palette, spacing } from "../design-system/tokens";

const navigation = [
  { id: "overview", title: "Visão geral", icon: Grid2X2 },
  { id: "colors", title: "Cores", icon: Palette },
  { id: "typography", title: "Tipografia", icon: Type },
  { id: "spacing", title: "Espaçamento", icon: Ruler },
  { id: "shape", title: "Raios e bordas", icon: Circle },
  { id: "grid", title: "Grid e responsividade", icon: LayoutTemplate },
  { id: "accessibility", title: "Acessibilidade", icon: ShieldCheck },
];
const devices = [
  { label: "Desktop", width: 1440, icon: Monitor },
  { label: "Tablet", width: 768, icon: Tablet },
  { label: "Mobile", width: 390, icon: Smartphone },
  { label: "320 px", width: 320, icon: Smartphone },
];

export default function FoundationsPage() {
  const [active, setActive] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [device, setDevice] = useState(1440);
  const [density, setDensity] = useState("default");
  const [colorMode, setColorMode] = useState("brand");
  const [toast, setToast] = useState("");
  const [copied, setCopied] = useState("");
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-15% 0px -65% 0px" },
    );
    document
      .querySelectorAll("main section[id], #overview")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (showSearch) searchRef.current?.focus();
  }, [showSearch]);
  useEffect(() => {
    if (!mobileOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileOpen]);

  function navigate(id: string) {
    setActive(id);
    setMobileOpen(false);
    setShowSearch(false);
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
  }
  async function copy(value: string, name: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(name);
      setToast(`${name} copiado para a área de transferência.`);
    } catch {
      setToast("Não foi possível copiar. Selecione o valor exibido e copie manualmente.");
    }
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Pular para o conteúdo
      </a>
      <header className="mobile-header">
        <button
          ref={menuRef}
          className="icon-control"
          aria-label="Abrir navegação"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          <Menu />
        </button>
        <span>
          Student Job <small>Design System</small>
        </span>
        <span className="version-badge">v1.0</span>
      </header>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => {
            setMobileOpen(false);
            menuRef.current?.focus();
          }}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`} aria-label="Biblioteca de design">
        <div className="brand">
          <div className="brand-name">
            Student Job
            <span className="brand-dot" />
          </div>
          <div className="brand-subtitle">
            DESIGN SYSTEM <span>V1.0</span>
          </div>
        </div>
        <div className="library-selector">
          <span className="library-icon">
            <Layers size={17} />
          </span>
          <div>
            <strong>Biblioteca de interface</strong>
            <small>Estudo de Carreiras em Tecnologia</small>
          </div>
          <ChevronDown size={14} />
        </div>
        <div className="sidebar-scroll">
          <div className="nav-label">CONSTRUIR COM CONSISTÊNCIA</div>
          <div className="nav-family">
            <span>
              <Layers size={17} /> Foundations
            </span>
            <ChevronDown size={14} />
          </div>
          <nav aria-label="Seções de foundations">
            {navigation.map(({ id, title, icon: Icon }) => (
              <Control
                key={id}
                className="nav-item"
                active={active === id}
                aria-current={active === id ? "location" : undefined}
                onClick={() => navigate(id)}
              >
                <Icon size={16} />
                <span>{title}</span>
                {active === id && <span className="active-dot" />}
              </Control>
            ))}
          </nav>
          <div className="upcoming">
            <div className="nav-label">PRÓXIMAS ETAPAS</div>
            <div>
              <PanelLeft size={16} /> Primitivos e navegação <span>02</span>
            </div>
            <div>
              <Grid2X2 size={16} /> Dados e filtros <span>03</span>
            </div>
            <div>
              <Layers size={16} /> Domínio e feedback <span>04</span>
            </div>
            <div>
              <LayoutTemplate size={16} /> Templates <span>05</span>
            </div>
          </div>
          <div className="sidebar-note">
            <BookOpen size={18} />
            <Text>
              Uma linguagem comum.
              <br />
              <strong>Infinitas possibilidades.</strong>
            </Text>
            <span>Referência interna · Etapa 01</span>
          </div>
        </div>
        <div className="sidebar-footer">
          <span className="workspace-avatar">SJ</span>
          <div>
            <strong>Student Job</strong>
            <small>Projeto Inteli</small>
          </div>
          <span className="internal-dot" title="Ambiente interno" />
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Biblioteca de interface</span>
            <ChevronRight size={14} />
            <strong>Foundations</strong>
          </div>
          <div className="topbar-actions">
            <span className="internal-label">
              <span /> Ambiente interno
            </span>
            <Control
              className="search-trigger"
              aria-label="Buscar seção"
              onClick={() => setShowSearch(!showSearch)}
            >
              <Search size={17} />
            </Control>
            <span className="topbar-divider" />
            <span className="profile">SJ</span>
          </div>
        </header>
        {showSearch && (
          <div className="search-panel">
            <div className="search-field">
              <Search size={18} />
              <input
                ref={searchRef}
                value={search}
                placeholder="Buscar nas foundations…"
                aria-label="Buscar nas foundations"
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setShowSearch(false);
                }}
              />
              <Control aria-label="Fechar busca" onClick={() => setShowSearch(false)}>
                <X size={18} />
              </Control>
            </div>
            {navigation
              .filter((item) =>
                item.title.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
              )
              .map((item) => (
                <Control key={item.id} onClick={() => navigate(item.id)}>
                  {item.title}
                  <ArrowUpRight size={15} />
                </Control>
              ))}
            {!navigation.some((item) =>
              item.title.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
            ) && <Text className="search-empty">Nenhuma seção encontrada.</Text>}
          </div>
        )}
        <main id="main">
          <div id="overview" className="overview">
            <div className="page-eyebrow">
              <span className="eyebrow-line" /> A BASE DE TODA EXPERIÊNCIA
            </div>
            <div className="page-title-row">
              <Text as="h1">
                Foundations<span>.</span>
              </Text>
              <span className="stage-badge">
                <span /> Etapa 01 <span className="badge-divider" /> Biblioteca V1
              </span>
            </div>
            <Text className="page-intro">
              Decisões essenciais que conectam a nossa identidade a cada interface.
              <br className="desktop-break" /> Uma base acessível, consistente e feita para evoluir.
            </Text>
            <div className="hero-panel">
              <div className="hero-copy">
                <span className="hero-kicker">STUDENT JOB / DESIGN PRINCIPLES</span>
                <Text as="h2">
                  Clareza para explorar.
                  <br />
                  Consistência para construir.
                </Text>
                <Text>
                  Da leitura editorial à operação técnica, uma mesma
                  <br className="desktop-break" /> linguagem visual coloca a informação em primeiro
                  lugar.
                </Text>
                <Control className="hero-link" onClick={() => navigate("colors")}>
                  Explore os fundamentos <ArrowDown size={15} />
                </Control>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="art-grid" />
                <div className="art-circle" />
                <div className="art-lavender">
                  <span>Aa</span>
                </div>
                <div className="art-mint">
                  <ArrowUpRight />
                </div>
                <div className="art-coral" />
                <span className="art-caption">FORMA + FUNÇÃO</span>
                <span className="art-cross">+</span>
              </div>
            </div>
            <div className="principle-row">
              {[
                {
                  icon: Palette,
                  title: "Identidade com propósito",
                  description: "Tokens, não decisões isoladas.",
                },
                {
                  icon: ShieldCheck,
                  title: "Acessível desde a base",
                  description: "Contraste, foco e leitura para todos.",
                },
                {
                  icon: LayoutTemplate,
                  title: "Consistência em cada escala",
                  description: "Do desktop ao menor viewport.",
                },
              ].map(({ icon: Icon, title, description }) => (
                <div className="principle" key={title}>
                  <span className="principle-icon">
                    <Icon size={19} />
                  </span>
                  <div>
                    <Text as="h3">{title}</Text>
                    <Text>{description}</Text>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Section
            id="colors"
            number="01"
            title="Cores"
            description="Uma paleta expressiva. Papéis bem definidos."
            action={<span className="section-meta">09 CORES PRIMITIVAS</span>}
          >
            <div className="section-toolbar">
              <div className="tabs" aria-label="Família de cores">
                {[
                  { id: "brand", label: "Paleta institucional" },
                  { id: "semantic", label: "Tokens semânticos" },
                ].map((tab) => (
                  <Control
                    key={tab.id}
                    active={colorMode === tab.id}
                    aria-pressed={colorMode === tab.id}
                    onClick={() => setColorMode(tab.id)}
                  >
                    {tab.label}
                  </Control>
                ))}
              </div>
              <span className="copy-hint">
                <Copy size={13} /> Clique para copiar
              </span>
            </div>
            {colorMode === "brand" ? (
              <>
                <div className="brand-palette">
                  {palette.slice(0, 5).map((color) => (
                    <Control
                      key={color.name}
                      className={`color-card color-${color.token}`}
                      onClick={() => copy(color.value, color.name)}
                      aria-label={`Copiar ${color.name}, ${color.value}`}
                    >
                      <span className="swatch">
                        <span className="swatch-aa">Aa</span>
                        <span className="swatch-contrast">
                          {contrast(color.value, color.foreground).toFixed(2)}:1{" "}
                          {contrast(color.value, color.foreground) >= 4.5 ? (
                            <Check size={11} />
                          ) : (
                            <Info size={11} />
                          )}
                        </span>
                        <span className="swatch-copy">
                          {copied === color.name ? <Check size={15} /> : <Copy size={15} />}
                        </span>
                      </span>
                      <span className="swatch-details">
                        <strong>{color.name}</strong>
                        <code>{color.value}</code>
                        <small>{color.role}</small>
                      </span>
                    </Control>
                  ))}
                </div>
                <div className="neutral-palette">
                  {palette.slice(5).map((color) => (
                    <Control
                      key={color.name}
                      className={`neutral-card color-${color.token}`}
                      onClick={() => copy(color.value, color.name)}
                      aria-label={`Copiar ${color.name}, ${color.value}`}
                    >
                      <span className="neutral-swatch" />
                      <span>
                        <strong>{color.name}</strong>
                        <code>{color.value}</code>
                      </span>
                      <Copy size={14} />
                    </Control>
                  ))}
                </div>
              </>
            ) : (
              <div className="semantic-grid">
                {[
                  {
                    name: "background",
                    value: "#FFFFFF",
                    role: "Superfície principal",
                    token: "white",
                  },
                  {
                    name: "foreground / primary",
                    value: "#2E2640",
                    role: "Conteúdo e ações",
                    token: "purple",
                  },
                  {
                    name: "muted-foreground",
                    value: "#5F6573",
                    role: "Texto secundário",
                    token: "muted",
                  },
                  {
                    name: "ring / success",
                    value: "#066D73",
                    role: "Foco e sucesso",
                    token: "teal",
                  },
                  { name: "warning", value: "#946200", role: "Atenção", token: "warning" },
                  {
                    name: "destructive",
                    value: "#B42318",
                    role: "Falha ou ação destrutiva",
                    token: "destructive",
                  },
                ].map((color) => (
                  <Control
                    className={`semantic-card color-${color.token}`}
                    key={color.name}
                    onClick={() =>
                      copy(`--${color.name.split(" / ")[0]}: ${color.value};`, color.name)
                    }
                  >
                    <span className="neutral-swatch" />
                    <span>
                      <strong>{color.name}</strong>
                      <small>{color.role}</small>
                    </span>
                    <code>{color.value}</code>
                    <Copy size={14} />
                  </Control>
                ))}
              </div>
            )}
            <div className="inline-note">
              <Info size={16} />
              <Text>
                <strong>Cor com responsabilidade.</strong> Purple sobre coral: 4,22:1, apenas para
                texto grande ou elementos gráficos. Para texto normal, use purple sobre lavender,
                mint ou branco. Branco sobre coral também não atende AA para texto normal.
              </Text>
              <Control onClick={() => navigate("accessibility")}>
                Ver contrastes <ArrowRight size={14} />
              </Control>
            </div>
          </Section>

          <Section
            id="typography"
            number="02"
            title="Tipografia"
            description="Personalidade na expressão. Precisão na informação."
            action={<span className="section-meta">MANROPE + SPACE MONO</span>}
          >
            <div className="type-feature">
              <div className="type-feature-main">
                <span className="overline">FONTE PRINCIPAL</span>
                <div className="font-name">
                  Manrope<span>Aa</span>
                </div>
                <Text>
                  Uma voz clara, humana e versátil.
                  <br />
                  Da primeira descoberta ao detalhe dos dados.
                </Text>
                <div className="font-weights">
                  <span>Regular 400</span>
                  <span>Medium 500</span>
                  <span>Semibold 600</span>
                  <span>Bold 700</span>
                </div>
              </div>
              <div className="type-feature-mono">
                <span className="overline">FONTE COMPLEMENTAR</span>
                <div className="mono-name">Space Mono</div>
                <Text className="mono-sample">
                  0123456789
                  <br />
                  {'{ dados: "clareza" }'}
                </Text>
                <span className="mono-footnote">IDs, versões, tokens e contexto técnico.</span>
              </div>
            </div>
            <div className="type-scale">
              {[
                {
                  name: "Display",
                  token: "display",
                  spec: "56 / 64 · 500",
                  sample: "O futuro se constrói.",
                },
                {
                  name: "Heading 1",
                  token: "h1",
                  spec: "36 / 44 · 500",
                  sample: "Conhecimento que conecta.",
                },
                {
                  name: "Heading 2",
                  token: "h2",
                  spec: "24 / 32 · 700",
                  sample: "Perspectivas para novas carreiras",
                },
                {
                  name: "Heading 3",
                  token: "h3",
                  spec: "18 / 26 · 600",
                  sample: "Explore as possibilidades da tecnologia",
                },
                {
                  name: "Heading 4",
                  token: "h4",
                  spec: "16 / 24 · 600",
                  sample: "Informações que orientam cada escolha.",
                },
                {
                  name: "Body",
                  token: "body",
                  spec: "16 / 24 · 400",
                  sample: "Dados bem apresentados abrem espaço para boas perguntas.",
                },
                {
                  name: "Small / label",
                  token: "small",
                  spec: "14 / 20 · 400",
                  sample: "Cada detalhe faz parte de uma experiência consistente.",
                },
                {
                  name: "Caption",
                  token: "caption",
                  spec: "12 / 18 · 400",
                  sample: "Referência interna · Exemplo de tipografia · Sem dados de pesquisa",
                },
                { name: "Metric", token: "metric", spec: "40 / 48 · 700", sample: "0123456789" },
              ].map((row) => (
                <div className="type-row" key={row.token}>
                  <div>
                    <strong>{row.name}</strong>
                    <code>{row.spec}</code>
                  </div>
                  <Text className={`type-${row.token}`}>{row.sample}</Text>
                  <Control
                    className="token-copy"
                    aria-label={`Copiar token ${row.name}`}
                    onClick={() => copy(`var(--text-${row.token})`, row.name)}
                  >
                    <Copy size={14} />
                  </Control>
                </div>
              ))}
            </div>
            <div className="inline-note">
              <Info size={16} />
              <Text>
                Manrope aplicada também aos títulos nesta versão. Azurio e o uso público de Platypi
                dependem de validação institucional.
              </Text>
            </div>
          </Section>

          <Section
            id="spacing"
            number="03"
            title="Espaçamento e densidade"
            description="Ritmo visual baseado em múltiplos de 4. Espaço para a informação respirar."
          >
            <div className="spacing-panel">
              <div className="spacing-ruler">
                {spacing.map((value) => (
                  <div key={value}>
                    <span className={`space-bar space-${value}`} />
                    <strong>{value}</strong>
                    <code>{value / 4}</code>
                  </div>
                ))}
              </div>
              <div className="panel-caption">
                <span>PIXELS / UNIDADE BASE</span>
                <span>Base de 4 px</span>
              </div>
            </div>
            <div className="density-panel">
              <div>
                <Text as="h3">A densidade certa para cada contexto</Text>
                <Text>O conteúdo permanece. O ritmo se adapta.</Text>
                <div className="segmented density-toggle">
                  {[
                    { value: "comfortable", label: "Confortável" },
                    { value: "default", label: "Padrão" },
                    { value: "compact", label: "Compacta" },
                  ].map((item) => (
                    <Control
                      key={item.value}
                      active={density === item.value}
                      aria-pressed={density === item.value}
                      onClick={() => setDensity(item.value)}
                    >
                      {item.label}
                    </Control>
                  ))}
                </div>
                <code>
                  Altura da linha:{" "}
                  {density === "comfortable" ? 48 : density === "compact" ? 32 : 40} px · desktop
                </code>
              </div>
              <div className={`density-demo density-${density}`}>
                <div className="demo-table-heading">
                  <span>Token</span>
                  <span>Valor</span>
                </div>
                {[
                  ["background", "#FFFFFF"],
                  ["foreground", "#2E2640"],
                  ["border", "#CACED6"],
                ].map(([name, value]) => (
                  <div className="demo-table-row" key={name}>
                    <span>{name}</span>
                    <code>{value}</code>
                  </div>
                ))}
                <span className="demo-label">Demonstração de densidade · sem dados reais</span>
              </div>
            </div>
          </Section>

          <Section
            id="shape"
            number="04"
            title="Raios e bordas"
            description="Formas simples. Hierarquia sem ruído visual."
          >
            <div className="radius-grid">
              {[0, 4, 8, 12, 9999].map((radius) => (
                <Control
                  key={radius}
                  onClick={() =>
                    copy(
                      `var(--radius-${radius === 9999 ? "full" : radius})`,
                      `Raio ${radius === 9999 ? "pill" : radius}`,
                    )
                  }
                  className="radius-card"
                >
                  <span className={`radius-example radius-${radius}`}>
                    <span />
                  </span>
                  <strong>{radius === 9999 ? "Pill" : `${radius} px`}</strong>
                  <code>radius-{radius === 9999 ? "full" : radius}</code>
                </Control>
              ))}
            </div>
            <div className="shape-footer">
              <span>
                <span className="border-sample" /> Bordas de 1 px
              </span>
              <span>
                <Layers size={16} /> Sombras apenas em overlays
              </span>
              <span>
                <Check size={16} /> Superfícies sem elevação desnecessária
              </span>
            </div>
          </Section>

          <Section
            id="grid"
            number="05"
            title="Grid e responsividade"
            description="Uma estrutura flexível, sem esconder informações essenciais."
            action={<span className="section-meta">4 / 8 / 12 COLUNAS</span>}
          >
            <div className="responsive-toolbar">
              <div className="segmented device-controls">
                {devices.map(({ label, width, icon: Icon }) => (
                  <Control
                    key={width}
                    active={device === width}
                    aria-pressed={device === width}
                    onClick={() => setDevice(width)}
                  >
                    <Icon size={15} />
                    <span>{label}</span>
                  </Control>
                ))}
              </div>
              <code>
                {device} px · {device >= 1024 ? 12 : device >= 640 ? 8 : 4} colunas
              </code>
            </div>
            <div className="viewport-stage">
              <div className={`viewport-preview viewport-${device}`}>
                <div className="viewport-chrome">
                  <div>
                    <span />
                    <span />
                    <span />
                  </div>
                  <span>STUDENT JOB / LAYOUT</span>
                  <ArrowUpRight size={13} />
                </div>
                <div
                  className={`preview-grid columns-${device >= 1024 ? 12 : device >= 640 ? 8 : 4}`}
                >
                  {Array.from(
                    { length: device >= 1024 ? 12 : device >= 640 ? 8 : 4 },
                    (_, index) => (
                      <span key={index}>{String(index + 1).padStart(2, "0")}</span>
                    ),
                  )}
                </div>
                <div className="preview-content">
                  <span className="overline">CONTEÚDO DEMONSTRATIVO</span>
                  <Text as="h3">Consistência em qualquer tela.</Text>
                  <Text>O layout se adapta. A clareza permanece.</Text>
                  <div className="preview-cards">
                    <div />
                    <div />
                    <div />
                  </div>
                </div>
                <div className="preview-footer">
                  <span>Margens e espaçamento preservados</span>
                  <Check size={14} />
                </div>
              </div>
            </div>
            <Text className="preview-disclaimer">
              Prévia ilustrativa de composição, limitada à largura disponível. As medidas indicam o
              breakpoint de referência, não uma emulação exata do dispositivo.
            </Text>
            <div className="breakpoint-grid">
              {[
                { title: "Mobile", range: "320–639 px", columns: "4 colunas", icon: Smartphone },
                { title: "Tablet", range: "640–1023 px", columns: "8 colunas", icon: Tablet },
                {
                  title: "Desktop",
                  range: "1024 px ou mais",
                  columns: "12 colunas",
                  icon: Monitor,
                },
              ].map(({ title, range, columns, icon: Icon }) => (
                <div key={title}>
                  <Icon size={19} />
                  <strong>{title}</strong>
                  <span>{range}</span>
                  <code>{columns}</code>
                </div>
              ))}
            </div>
          </Section>

          <Section
            id="accessibility"
            number="06"
            title="Acessibilidade"
            description="Não é uma camada extra. É parte da fundação."
            action={
              <span className="accessibility-badge">
                <ShieldCheck size={14} /> Referência WCAG 2.2 AA
              </span>
            }
          >
            <div className="contrast-grid">
              {[
                {
                  name: "Purple sobre branco",
                  foreground: "#2E2640",
                  background: "#FFFFFF",
                  className: "contrast-purple",
                },
                {
                  name: "Branco sobre teal",
                  foreground: "#FFFFFF",
                  background: "#066D73",
                  className: "contrast-teal",
                },
                {
                  name: "Purple sobre coral",
                  foreground: "#2E2640",
                  background: "#FF4545",
                  className: "contrast-coral",
                },
                {
                  name: "Branco sobre coral",
                  foreground: "#FFFFFF",
                  background: "#FF4545",
                  className: "contrast-incorrect",
                },
              ].map((pair) => {
                const ratio = contrast(pair.foreground, pair.background);
                return (
                  <div className={`contrast-card ${pair.className}`} key={pair.name}>
                    <div className="contrast-example">
                      Aa<span>{ratio.toFixed(2)}:1</span>
                    </div>
                    <div className="contrast-detail">
                      <strong>{pair.name}</strong>
                      <span className={ratio >= 4.5 ? "contrast-pass" : "contrast-fail"}>
                        {ratio >= 4.5 ? <CircleCheck size={14} /> : <X size={14} />}
                        {ratio >= 4.5 ? "AA · Texto normal" : "Evitar · Texto normal"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="accessibility-bottom">
              <div className="focus-demo">
                <span className="overline">FOCO VISÍVEL</span>
                <Text as="h3">Experimente navegar com Tab.</Text>
                <div>
                  <Control
                    className="sample-primary"
                    onClick={() =>
                      setToast("Ação de demonstração realizada. O foco continua no botão.")
                    }
                  >
                    Ação de exemplo <ArrowRight size={15} />
                  </Control>
                  <Control className="sample-secondary" disabled>
                    Desabilitado
                  </Control>
                </div>
                <Text>Anel teal com afastamento. Não remova o outline.</Text>
              </div>
              <div className="a11y-checklist">
                <div>
                  <Check size={16} />
                  <span>4,5:1 para texto normal; 3:1 para texto grande</span>
                </div>
                <div>
                  <Check size={16} />
                  <span>Alvos de toque de, no mínimo, 44 × 44 px</span>
                </div>
                <div>
                  <Check size={16} />
                  <span>Estados comunicados com texto, não só cor</span>
                </div>
                <div>
                  <Check size={16} />
                  <span>Reflow a 320 px e respeito a movimento reduzido</span>
                </div>
              </div>
            </div>
          </Section>
          <div className="handoff-panel">
            <div className="handoff-icon">
              <Code2 size={23} />
            </div>
            <div>
              <Text as="h3">Uma fonte de verdade. Pronta para construir.</Text>
              <Text>Tokens semânticos em CSS, organizados para evoluir com o produto.</Text>
            </div>
            <Control onClick={() => setCodeOpen(!codeOpen)} aria-expanded={codeOpen}>
              {codeOpen ? "Fechar tokens" : "Consultar tokens"} <Code2 size={16} />
            </Control>
          </div>
          {codeOpen && (
            <div className="code-panel">
              <div>
                <code>src/index.css · tokens semânticos</code>
                <Control
                  onClick={() =>
                    copy(
                      ":root {\n  --background: #FFFFFF;\n  --foreground: #2E2640;\n  --primary: #2E2640;\n  --border: #CACED6;\n  --ring: #066D73;\n  --success: #066D73;\n  --warning: #946200;\n  --destructive: #B42318;\n}",
                      "Tokens semânticos",
                    )
                  }
                >
                  <Copy size={14} /> Copiar
                </Control>
              </div>
              <pre>{`:root {\n  --background: #FFFFFF;\n  --foreground: #2E2640;\n  --primary: #2E2640;\n  --border: #CACED6;\n  --ring: #066D73;\n  --success: #066D73;\n  --warning: #946200;\n  --destructive: #B42318;\n}`}</pre>
            </div>
          )}
          <footer className="main-footer">
            <span>
              Student Job <span className="footer-separator">/</span> Design System V1
            </span>
            <span>Feito para conectar conhecimento e possibilidades.</span>
            <Control onClick={() => navigate("overview")}>
              Voltar ao topo <ArrowUpRight size={14} />
            </Control>
          </footer>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <CircleCheck size={18} />
          <span>{toast}</span>
          <Control onClick={() => setToast("")} aria-label="Fechar notificação">
            <X size={16} />
          </Control>
        </div>
      )}
    </div>
  );
}
