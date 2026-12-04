# Prompt 01-foundations

Crie somente foundations e uma página de demonstração interna, não uma nova rota de produto. Implemente tokens CSS semânticos, paleta institucional, tipografia, espaçamento, raios, foco, densidade e grid. Use Manrope; Azurio somente se disponível e autorizada, Platypi público pendente de validação. Não invente logotipo. Mostre combinações de contraste, estados e amostras em 1440, 768, 390 e 320 px.

Use o contexto permanente 00 como autoridade. Ao terminar, liste componentes criados/reutilizados, arquivos alterados, testes realmente executados, limitações e itens pendentes. Não avance para a próxima etapa.

## Registro de referência
# Component Library Specification V1

100 componentes, oito famílias, 14 templates. React/TS, shadcn/ui + Radix, Tailwind, Lucide, CVA; Recharts para gráficos convencionais, ECharts para avançados; TanStack Table/Query/Virtual, React Hook Form + Zod, React Flow opcional, Storybook. Reutilizar antes de construir. Dependências propostas, verificar instalação real.

## Foundations
Paleta de referência: purple #2E2640, coral #FF4545, lavender #90A5E5, mint #89CEA5, teal #066D73, white #FFFFFF, gray400 #B2B6BF, gray300 #CACED6, gray100 #E6EAEB. Tokens funcionais: background #FFFFFF, subtle #F5F6F7, foreground/primary #2E2640, secondary/muted #E6EAEB, muted-foreground #5F6573, border #CACED6, ring/success #066D73, warning #946200, destructive #B42318. Validar contraste de cada par. Brandbook indica Azurio como título e Platypi como substituição para uso interno: uso público de Platypi depende de validação institucional/licença de Azurio. Manrope prioritária, Space Mono complementar.

| Tipo | Fonte | px / line height | Peso |
|---|---|---|---|
| Display | Azurio ou Platypi autorizada | 56/64 | 500 |
| H1 | Azurio ou Platypi autorizada | 36/44 | 500 |
| H2 | Manrope | 24/32 | 700 |
| H3 | Manrope | 18/26 | 600 |
| H4 | Manrope | 16/24 | 600 |
| Body | Manrope | 16/24 | 400 |
| Small/label | Manrope | 14/20 | 400/600 |
| Caption | Manrope | 12/18 | 400 |
| Metric | Manrope | 40/48,32/40,24/32 | 700 |
| Mono | Space Mono | 12/18 | 400 |

Espaçamento 0,4,8,12,16,20,24,32,40,48,64,80,96 px. Raios 0,4,8,12,9999; borda 1 px; sombras apenas overlays. Densidade comfortable/default/compact, linhas 48/40/32 px no desktop. Alvos touch 44 px. Tema claro V1 proposto.

## Registro de componentes
### Primitives

- CMP-001 — `Button`
- CMP-002 — `Input`
- CMP-003 — `Select`
- CMP-004 — `Checkbox`
- CMP-005 — `RadioGroup`
- CMP-006 — `Switch`
- CMP-007 — `Textarea`
- CMP-008 — `DatePicker`
- CMP-009 — `Slider`
- CMP-010 — `ToggleGroup`
- CMP-011 — `Badge`
- CMP-012 — `Avatar`
- CMP-013 — `Separator`
- CMP-014 — `Tooltip`
- CMP-015 — `IconButton`
- CMP-016 — `StatusBadge`

### Navigation

- CMP-017 — `PublicNavbar`
- CMP-018 — `AppSidebar`
- CMP-019 — `PageHeader`
- CMP-020 — `Breadcrumb`
- CMP-021 — `Tabs`
- CMP-022 — `Pagination`
- CMP-023 — `SectionNavigation`
- CMP-024 — `WorkspaceSwitcher`
- CMP-025 — `UserMenu`
- CMP-026 — `Stepper`

### Data Display

- CMP-027 — `MetricCard`
- CMP-028 — `MetricComparison`
- CMP-029 — `ChartCard`
- CMP-030 — `HorizontalBarChart`
- CMP-031 — `VerticalBarChart`
- CMP-032 — `GroupedBarChart`
- CMP-033 — `StackedBarChart`
- CMP-034 — `TimeSeriesChart`
- CMP-035 — `DivergingBarChart`
- CMP-036 — `HeatmapChart`
- CMP-037 — `BoxPlotChart`
- CMP-038 — `HistogramChart`
- CMP-039 — `ChoroplethChart`
- CMP-040 — `SlopeChart`
- CMP-041 — `DataTable`
- CMP-042 — `ProgressIndicator`

### Filters

- CMP-043 — `FilterBar`
- CMP-044 — `FilterDrawer`
- CMP-045 — `ActiveFilterChip`
- CMP-046 — `EditionSelector`
- CMP-047 — `VersionSelector`
- CMP-048 — `MetricSelector`
- CMP-049 — `UnitToggle`
- CMP-050 — `TopNSelector`
- CMP-051 — `DataContextBar`

### Research

- CMP-052 — `HeroSection`
- CMP-053 — `AreaCard`
- CMP-054 — `InsightCard`
- CMP-055 — `MethodologyNote`
- CMP-056 — `ChapterHeader`
- CMP-057 — `TopicCard`
- CMP-058 — `GlossaryTerm`
- CMP-059 — `ReportDownloadCard`

### Operations

- CMP-060 — `AgentCard`
- CMP-061 — `SlotGrid`
- CMP-062 — `ResearchCard`
- CMP-063 — `TaskCard`
- CMP-064 — `PipelineStep`
- CMP-065 — `PipelineGraph`
- CMP-066 — `TaskAttemptTimeline`
- CMP-067 — `LogViewer`
- CMP-068 — `HeartbeatIndicator`
- CMP-069 — `OperationalAlert`
- CMP-070 — `ResourceUsageCard`
- CMP-071 — `CollectionCoverageMatrix`
- CMP-072 — `ExecutionSummary`
- CMP-073 — `ResearchConfigSummary`
- CMP-074 — `AgentRegistrationDialog`

### Governance

- CMP-075 — `DatasetCard`
- CMP-076 — `QualityCheck`
- CMP-077 — `PublicationGate`
- CMP-078 — `PublicationCard`
- CMP-079 — `PublicationPreview`
- CMP-080 — `DatasetLineage`
- CMP-081 — `SchemaViewer`
- CMP-082 — `ManifestViewer`
- CMP-083 — `AuditEventRow`
- CMP-084 — `ComparabilityIndicator`
- CMP-085 — `ApprovalDialog`

### Feedback

- CMP-086 — `LoadingState`
- CMP-087 — `EmptyState`
- CMP-088 — `ErrorState`
- CMP-089 — `UnavailableState`
- CMP-090 — `InsufficientSample`
- CMP-091 — `ForbiddenState`
- CMP-092 — `Alert`
- CMP-093 — `Toast`
- CMP-094 — `Dialog`
- CMP-095 — `ConfirmDialog`
- CMP-096 — `Drawer`
- CMP-097 — `Popover`
- CMP-098 — `ActionMenu`
- CMP-099 — `ExportDialog`
- CMP-100 — `RefreshIndicator`

## Contratos e comportamento
- Button: primary/secondary/outline/accent/destructive/ghost/link; sm32/md40/lg48/icon40; hover/focus/pressed/disabled/loading; bloquear duplicação.
- Input: label, description, error, required; text/number/email/password/search/url; readonly distinto de disabled. Select/Combobox: seleção simples/múltipla, busca, resumo de seleções extensas.
- StatusBadge: registro central por entidade; texto+ícone; nunca cor isolada. AgentCard: connectivity online/stale/offline/unknown, acceptingTasks independente, capacidade dinâmica, slots, heartbeat, versão, permissões.
- AppSidebar: 248/64 px, Sheet mobile; activeRoute, workspace, permissions. PageHeader: editorial/dashboard/detail/form; breadcrumb, contexto, ações.
- MetricCard: metricId, label, value nullable, unit, denominator, comparison, methodology, status, size, variant default/comparison/coverage/progress/operational. MetricComparison: side-by-side/inline/delta-only; comparabilidade e referência zero.
- ChartCard: título, contexto, controles, plot, legenda, fonte, ações; renderizadores puros recebem escala e dados tipados. Alternativa tabular obrigatória; ver catálogo.
- DataTable: columns, data, sorting, pagination, filters, columnVisibility, rowSelection, rowActions, density, mobileMode; paginação server-side para grandes volumes.
- ProgressIndicator: execution/coverage/capacity/determinate/indeterminate; não misturar cobertura e execução.
- FilterBar: escopo global/workspace/page/chart/table; chips removíveis, limpar, aplicar para consultas complexas; dimensões suportadas pela API; Drawer mobile. DataContextBar: edição, publicação, população, recorte.
- HeroSection: landing/chapter/compact; AreaCard: areaId, nome, descrição, ícone, métricas, publicação e href; InsightCard: finding/methodological-note/comparison/editorial, versionado e aprovado. MethodologyNote: inline/accordion/popover/full; denominador essencial sempre visível.
- SlotGrid: livre/ocupado/reservado/indisponível/desconhecido; sem hardcode de quatro. ResearchCard: summary/active/historical, progresso por etapa. TaskCard: alternativa mobile; ID, tipo, estado, agente, tentativas, erro. PipelineStep: entradas, saídas, dependências, estado, progresso; PipelineGraph organiza DAG. LogViewer: busca, severidade, paginação, sem segredos.
- DatasetCard: nome técnico/amigável, camada, versão, registros, tamanho, integridade; imutável. QualityCheck: result separado de severity, expected/observed, ruleVersion, datasetVersionId, recommendation. PublicationGate: elegibilidade backend, aprovação manual autorizada; preview reutiliza dashboards.
- LoadingState: skeleton preserva layout; polling mantém dados anteriores com timestamp. Empty/Error/Unavailable/InsufficientSample/Forbidden distintos; zero válido. Alert persistente, Toast temporário. ConfirmDialog informa impacto, alvo e ação explícita. ExportDialog preserva recorte e versão.

## Templates
- TPL-001 — EditorialLanding: V01
- TPL-002 — AnalyticalDashboard: V02, V04, V05, V06, V07, V08, A01, A03, A04, A05, A06, A07
- TPL-003 — OperationalDashboard: T01, T04
- TPL-004 — AreaCatalog: V03
- TPL-005 — HistoricalComparison: V09, A08
- TPL-006 — MethodologyPage: V10
- TPL-007 — DataExplorer: A02
- TPL-008 — EntityList: A09, T02, T05, T07, T10, T13
- TPL-009 — EntityDetail: T06, T08
- TPL-010 — FormWizard: T03
- TPL-011 — PipelineMonitor: T09
- TPL-012 — QualityReview: T11
- TPL-013 — PublicationReview: T12
- TPL-014 — SettingsLayout: T14

## Implementação
`components/ui`, `navigation`, `data-display`, `charts/renderers`, `filters`, `research`, `operations`, `governance`, `feedback`; `layouts`, `features`, `design-system/tokens`, `catalogs`, `hooks`, `services`, `types`, `schemas`. Componentes puros não consultam API; features/hooks coordenam TanStack Query. Tipos compartilhados: Workspace viewer/analyst/technical; DataStatus loading/success/empty/error/unavailable/insufficient-sample/forbidden; Density comfortable/default/compact; MetricUnit count/percent/pp/brl/duration/bytes/rate; DataContext researchId, edition, publicationId, datasetVersionIds, filters, populationSize.

## Figma e homologação
Collections Primitive Colors, Semantic Colors, Chart Colors, Spacing, Typography, Layout, Density. Auto Layout, Component Sets, propriedades de texto/ícone/slot, variants sem explosão combinatória. Páginas Foundations, Primitives, Navigation, Data Display, Filters, Research, Operations, Governance, Feedback, Templates, Viewer, CDL, Technical, Authentication, Responsive, Prototypes, Handoff.

WCAG 2.2 AA: contraste normal 4.5:1, grande e elementos gráficos essenciais 3:1; teclado, foco visível, labels, alternativa tabular, reduced motion, reflow 320 px. Storybook por componente com anatomy, props, variants, states, responsive, accessibility, examples, do/don't e Figma. Vitest, Testing Library, axe, Playwright visual e E2E. DoD: tokens, tipos, estados, responsividade, testes, revisão visual e vínculo às telas. Ondas: foundations → navegação → dados → operação/governança → telas → homologação.
