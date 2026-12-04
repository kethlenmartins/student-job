# Contexto permanente — Student Job V1
Você é product designer e frontend prototyper. Trabalhe no mesmo projeto Figma Make, em português brasileiro, preservando os arquivos, componentes, rotas e interações já aprovados. Construa um protótipo React/TypeScript responsivo, não um backend real. Use shadcn/ui, Tailwind, Lucide, Recharts e ECharts conforme disponibilidade; não simule instalação bem-sucedida. Use fixtures locais claramente identificadas como demonstração. Nunca envie credenciais, faça scraping, publique dados ou conecte serviços reais. Não invente métricas, permissões ou endpoints. Gold publicada é a única fonte analítica de Viewer/CDL; operação e Silver são restritas. Não assuma acesso público irrestrito. Preserve IDs CMP, TPL, V/A/T, VIZ e UF. Se houver conflito, pare e descreva a divergência.

# Figma Design Master Prompt V1

Use os documentos 03–06 como contexto obrigatório e os contratos 01–02 como autoridade técnica. Gere design de alta fidelidade para Student Job, Estudo de Carreiras em Tecnologia do Inteli. Não invente dados, endpoints, funcionalidades, permissões ou métricas. Use fixtures claramente marcadas. Referências de linguagem editorial: https://pesquisa.codigofonte.com.br/2026 ; https://brasscom.org.br/pdfs/monitor-de-empregos-e-salarios-agosto-de-2026/ ; https://www.inteli.edu.br/ . Não copie layouts ou marcas de terceiros.

Crie primeiro Foundations e componentes reutilizáveis compatíveis com shadcn/ui, depois 14 templates, depois 33 telas conforme IDs. Use Figma Variables, Auto Layout, component sets, propriedades e instâncias; não desenhe controles independentes por tela. Identidade Inteli: paleta e tipografia do documento 05, validar brandbook e uso público de fonte. Tema claro, editorial no Viewer, analítico no CDL, compacto no Técnico. Desktop 1440, tablet 768, mobile 390; verificar reflow 320. Não esconder informações essenciais. Gráficos com escala, unidade, denominador, fonte, versão, legenda e tabela alternativa. Estados loading/empty/error/unavailable/insufficient-sample/forbidden. Ações críticas com confirmação e permissões. Use conteúdo em português brasileiro.

## Prompts por onda
1. Foundations: crie collections de tokens, exemplos de contraste, grid, tipografia, espaçamento e densidade. Documente uso correto e incorreto.
2. Primitives e navegação: gere CMP-001–026, variantes, estados, sidebar e navbar responsivas, foco e toque.
3. Dados e filtros: CMP-027–051, renderizadores do catálogo, tabela, filtros e contexto; demonstre zero, ausência e comparação inválida.
4. Domínio: CMP-052–100, cards editoriais, operação, governança e feedback. Não simule publicação real.
5. Templates e telas: instancie TPL-001–014 e cada V/A/T do inventário. Gere desktop e mobile, tablet para layouts críticos. Nomeie frames `V01 / Desktop` etc. Vincule fluxos UF-01–11.
6. Handoff: anote props, tokens, comportamento, estados, acessibilidade, dependências e IDs. Revise instâncias desconectadas, overflow, contraste e navegação.

Se a IA não criar componentes/variables nativos, trate o resultado como referência visual e reconstrua a biblioteca nativamente antes de multiplicar telas. Não assumir que código gerado substitui implementação React ou testes.


## Referências normativas
# Information Architecture V1

Estado: consolidação de design, 03/12/2026. Rotas e nomes abaixo são propostas de reconciliação, não inventário verificado do código.

Viewer: leitura editorial de Gold publicada; CDL: exploração de Gold publicada e exportação autorizada; Técnico: execução, inspeção, qualidade e publicação. Autenticação e erros globais são transversais, fora das 33 telas. Viewer não recebe Silver nem dados operacionais.

| ID | Tela | Rota proposta | Template | Família de métricas |
|---|---|---|---|---|
| V01 | Landing | `/pesquisa` | TPL-001 | MKT |
| V02 | Panorama | `/pesquisa/panorama` | TPL-002 | MKT AREA |
| V03 | Catálogo de áreas | `/pesquisa/areas` | TPL-004 | AREA |
| V04 | Áreas e senioridade | `/pesquisa/areas-senioridade` | TPL-002 | AREA |
| V05 | Competências | `/pesquisa/competencias` | TPL-002 | SKL |
| V06 | Salários | `/pesquisa/salarios` | TPL-002 | SAL |
| V07 | Geografia | `/pesquisa/geografia` | TPL-002 | GEO |
| V08 | Inteligência artificial | `/pesquisa/ia` | TPL-002 | AI |
| V09 | Comparação histórica | `/pesquisa/historico` | TPL-005 | HIST |
| V10 | Metodologia | `/pesquisa/metodologia` | TPL-006 | MKT |
| A01 | Visão geral | `/inteligencia` | TPL-002 | MKT AREA |
| A02 | Explorador | `/inteligencia/explorador` | TPL-007 | AREA SKL SAL GEO AI |
| A03 | Áreas e senioridade | `/inteligencia/areas` | TPL-002 | AREA |
| A04 | Competências | `/inteligencia/competencias` | TPL-002 | SKL |
| A05 | Salários | `/inteligencia/salarios` | TPL-002 | SAL |
| A06 | Geografia | `/inteligencia/geografia` | TPL-002 | GEO |
| A07 | Inteligência artificial | `/inteligencia/ia` | TPL-002 | AI |
| A08 | Comparador histórico | `/inteligencia/historico` | TPL-005 | HIST |
| A09 | Exportações | `/inteligencia/exportacoes` | TPL-008 | todos autorizados |
| T01 | Central de operação | `/operacao` | TPL-003 | OPS DQ |
| T02 | Pesquisas | `/operacao/pesquisas` | TPL-008 | OPS |
| T03 | Nova pesquisa | `/operacao/pesquisas/nova` | TPL-010 | OPS |
| T04 | Monitor da pesquisa | `/operacao/pesquisas/:id` | TPL-003 | OPS |
| T05 | Agentes | `/operacao/agentes` | TPL-008 | OPS |
| T06 | Detalhe do agente | `/operacao/agentes/:id` | TPL-009 | OPS |
| T07 | Tarefas | `/operacao/tarefas` | TPL-008 | OPS |
| T08 | Detalhe da tarefa | `/operacao/tarefas/:id` | TPL-009 | OPS |
| T09 | Pipeline | `/operacao/pipeline` | TPL-011 | OPS DQ |
| T10 | Datasets | `/operacao/datasets` | TPL-008 | DQ |
| T11 | Qualidade | `/operacao/qualidade` | TPL-012 | DQ |
| T12 | Publicação | `/operacao/publicacao` | TPL-013 | DQ |
| T13 | Auditoria | `/operacao/auditoria` | TPL-008 | OPS |
| T14 | Configurações | `/operacao/configuracoes` | TPL-014 | OPS |

## Estrutura e navegação

Viewer usa PublicNavbar, seletor de edição, navegação temática, rodapé e metodologia. CDL e Técnico usam AppSidebar, PageHeader, breadcrumb e WorkspaceSwitcher conforme autorização. Deep links preservam edição/publicação e filtros compatíveis; links inválidos exibem erro recuperável. Não misturar contexto candidato com publicado.

## Composição por tela
- **V01 — Landing:** HeroSection, MetricCard, InsightCard, TopicCard; CTA para panorama.
- **V02 — Panorama:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **V03 — Catálogo de áreas:** AreaCard, filtros e links temáticos.
- **V04 — Áreas e senioridade:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **V05 — Competências:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **V06 — Salários:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **V07 — Geografia:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **V08 — Inteligência artificial:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **V09 — Comparação histórica:** EditionSelector, MetricComparison, ComparabilityIndicator, ChartCard e tabela.
- **V10 — Metodologia:** ChapterHeader, MethodologyNote, GlossaryTerm e ReportDownloadCard.
- **A01 — Visão geral:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **A02 — Explorador:** FilterBar, MetricSelector, DataTable e ExportDialog; registros individuais somente se produto Gold autorizado existir.
- **A03 — Áreas e senioridade:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **A04 — Competências:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **A05 — Salários:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **A06 — Geografia:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **A07 — Inteligência artificial:** PageHeader, FilterBar, DataContextBar, MetricCard, ChartCard, DataTable e MethodologyNote.
- **A08 — Comparador histórico:** EditionSelector, MetricComparison, ComparabilityIndicator, ChartCard e tabela.
- **A09 — Exportações:** PageHeader, filtros, DataTable, paginação e ações autorizadas.
- **T01 — Central de operação:** PageHeader, OperationalAlert, MetricCard, ResearchCard, PipelineGraph, AgentCard e DataTable.
- **T02 — Pesquisas:** PageHeader, filtros, DataTable, paginação e ações autorizadas.
- **T03 — Nova pesquisa:** Stepper, formulário validado, revisão e confirmação.
- **T04 — Monitor da pesquisa:** PageHeader, OperationalAlert, MetricCard, ResearchCard, PipelineGraph, AgentCard e DataTable.
- **T05 — Agentes:** PageHeader, filtros, DataTable, paginação e ações autorizadas.
- **T06 — Detalhe do agente:** PageHeader, StatusBadge, metadados, histórico e ações autorizadas.
- **T07 — Tarefas:** PageHeader, filtros, DataTable, paginação e ações autorizadas.
- **T08 — Detalhe da tarefa:** PageHeader, StatusBadge, metadados, histórico e ações autorizadas.
- **T09 — Pipeline:** PipelineGraph, PipelineStep, ExecutionSummary e LogViewer.
- **T10 — Datasets:** PageHeader, filtros, DataTable, paginação e ações autorizadas.
- **T11 — Qualidade:** QualityCheck, DatasetLineage e SchemaViewer.
- **T12 — Publicação:** PublicationPreview, PublicationGate, ApprovalDialog e PublicationCard.
- **T13 — Auditoria:** PageHeader, filtros, DataTable, paginação e ações autorizadas.
- **T14 — Configurações:** Formulários, permissões e auditoria.

## Responsividade e estados
320–639: quatro colunas; 640–1023: oito; 1024+: doze. Sidebar vira Sheet; filtros viram Drawer; gráficos empilhados; tabelas com colunas prioritárias ou rolagem localizada. Preservar fonte, unidade, denominador e limitações. Cada tela contempla loading, sucesso, vazio, erro, indisponível e acesso negado quando aplicável. Zero válido não é ausência. Referências: catálogo, biblioteca e fluxos.

# Metrics & Visualization Catalog V1

Estado: consolidação; IDs abaixo são registro proposto quando não recuperados integralmente da discussão. O contrato de dados existente prevalece. Gold exclusivamente analítica.

## Populações
B = observações Bronze; U = vagas únicas Silver; T = triadas Tech; F = vagas Tech finais classificadas; D = população elegível com descrição válida; S = população elegível com salário válido. Sempre especificar recorte, edição, versão e unidade. D e S são subconjuntos da população explicitamente selecionada, não necessariamente de F em relatórios legados.

| ID | Indicador | Fórmula / unidade | Dataset |
|---|---|---|---|
| MKT-01 | Vagas Tech finais | distinct job_id em F | market_overview |
| MKT-02 | Cobertura descrição | D / população elegível | market_overview |
| MKT-03 | Cobertura salarial | S / população elegível | market_overview |
| AREA-01 | Vagas por área | distinct job_id por área | area_seniority |
| AREA-02 | Participação por área | AREA-01 / F no recorte | area_seniority |
| AREA-03 | Senioridade | distinct job_id por nível; incluir desconhecido | area_seniority |
| SKL-01 | Demanda por skill | vagas distintas com menção | skill_demand |
| SKL-02 | Participação skill | SKL-01 / população elegível à extração | skill_demand |
| SAL-01 | Mediana salarial | mediana de S, mesma unidade | salary_distribution |
| SAL-02 | Quantis salariais | Q1, Q3 e N válido | salary_distribution |
| GEO-01 | Vagas por UF | distinct job_id por UF | geography |
| GEO-02 | Modalidade | vagas por modalidade, desconhecido explícito | geography |
| AI-01 | Vagas com menção IA | distinct job_id com critério IA | ai_trends |
| AI-02 | Participação IA | AI-01 / população elegível | ai_trends |
| HIST-01 | Variação absoluta | atual − anterior | historical_metrics |
| HIST-02 | Variação relativa | (atual − anterior) / anterior | historical_metrics |
| HIST-03 | Pontos percentuais | diferença entre percentuais | historical_metrics |
| OPS-01 | Progresso etapa | tarefas concluídas / tarefas previstas | controle |
| OPS-02 | Utilização | slots ocupados / capacidade disponível | controle |
| OPS-03 | Throughput | conclusões por janela de tempo | controle |
| OPS-04 | Falhas | tarefas por estado e tentativas separadas | controle |
| DQ-01 | Resultado validação | passed/warning/failed/pending/not-applicable | controle |
| DQ-14 | Reconciliação | diferença observado − esperado | controle |

## Visualizações
| ID | Visualização | Renderizador | Escala e interação |
|---|---|---|---|
| VIZ-AREA-01 | Ranking áreas | HorizontalBarChart | zero, quantidade ou 0–100%, ordenar |
| VIZ-AREA-02 | Área × nível | StackedBarChart | contagem ou 100% com denominador |
| VIZ-SKL-01 | Ranking skills | HorizontalBarChart | zero, Top N, não somar percentuais multi-rótulo |
| VIZ-SKL-02 | Skill × área | HeatmapChart | escala sequencial comum, célula ausente distinta de zero |
| VIZ-SAL-01 | Salário por área | BoxPlotChart | BRL/unidade homogênea, N válido |
| VIZ-SAL-02 | Distribuição salário | HistogramChart | bins fixos em comparação |
| VIZ-GEO-01 | UF | ChoroplethChart | escala sequencial, legenda, tabela alternativa |
| VIZ-AI-01 | IA por área | GroupedBarChart | zero, denominador por grupo |
| VIZ-HIST-01 | Comparação edições | GroupedBarChart | escala compartilhada, gate comparabilidade |
| VIZ-HIST-02 | Variação | DivergingBarChart | zero central, unidade explícita |
| VIZ-HIST-03 | Ranking histórico | SlopeChart | posições ordinais, empates explícitos |
| VIZ-OPS-01 | Throughput | TimeSeriesChart | janela e unidade, lacunas sem interpolação enganosa |
| VIZ-OPS-02 | Cobertura keyword × UF | HeatmapChart | estados discretos e legenda |

## Contrato de apresentação
`metricId`, `visualizationId`, `researchId`, `publicationId`, `datasetVersionIds`, `metricDefinitionVersion`, `dimensions`, `value`, `unit`, `denominator`, `validSampleSize`, `coverage`, `comparabilityStatus`, `qualityNotes`, `status`. O frontend formata, não redefine a métrica. ChartCard contém título, contexto, controles, plot, legenda, fonte e alternativa tabular.

Barras começam em zero; percentuais de participação usam 0–100%; comparações usam mesma escala e unidade; não usar eixo duplo ou 3D. Top N não altera denominador original; Outros somente quando categorias são mutuamente exclusivas. Não inferir zero de null. Variação relativa com referência zero é indefinida. Amostra mínima salarial e política de supressão dependem de aprovação metodológica; não inventar limiar. Comparações históricas bloqueadas quando incompatíveis. Dados de 2025/2026 somente quando importados e validados. Exportar contexto, filtros, unidade e versão.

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

# User Flows & Interaction Specification V1

Proposta de fechamento para revisão. Backend é autoridade para permissões, estados e elegibilidade. Todas as mutações críticas exigem autorização, idempotência quando aplicável, feedback e auditoria.

## Jornadas
| Fluxo | Sequência | Alternativas e recuperação |
|---|---|---|
| UF-01 Viewer | V01 → V02 → V03/V04–V08 → V10 | Sem publicação: informar indisponibilidade; filtro vazio: limpar; metodologia acessível em cada gráfico |
| UF-02 Histórico | V09/A08 → selecionar duas edições → verificar comparabilidade → comparar | Incompatível: bloquear delta; limitada: mostrar ressalva; referência zero: delta relativo indisponível |
| UF-03 CDL | Login → A01 → A02–A08 → A09 | Sessão expirada: autenticar novamente e preservar rota segura; sem permissão: negar; exportação falha: retry |
| UF-04 Pesquisa | T02 → T03 → configurar → revisar → confirmar → T04 | Validação por etapa; duplicidade: conflito; sem agentes: pesquisa aguardando; falha: manter rascunho quando possível |
| UF-05 Agentes | T05 → registrar → T06 → heartbeat → receber tarefas | Credencial exibida somente no provisionamento conforme contrato; offline/stale: informar; revogação confirmada |
| UF-06 Tarefas | T07 → T08 → inspecionar tentativa → retry/cancelar autorizado | Lease vencida: backend reatribui; tentativa antiga não pode sobrescrever resultado; conflito: atualizar estado |
| UF-07 Pipeline | T04 → T09 → etapa → entradas/saídas/logs → T10 | Dependência falha: bloquear descendentes; retry gera tentativa; reprocessamento gera versão nova |
| UF-08 Qualidade | T10 → T11 → checagens → corrigir/reprocessar | Falha bloqueante: impedir publicação; warning: apresentar limitação; não alterar resultado manualmente |
| UF-09 Publicação | T11 → T12 → preview → revisar gates → aprovar → publicar | Sem permissão: leitura apenas; versão mudou: invalidar revisão; erro: não declarar publicada; sucesso: nova publicação imutável |
| UF-10 Auditoria | T13 → filtrar → inspecionar evento → entidade relacionada | Entidade indisponível: manter evento; ocultar segredos; paginação server-side |
| UF-11 Configuração | T14 → editar → validar → confirmar | Mudança de capacidade não encerra tarefa ativa implicitamente; conflito: recarregar; registrar auditoria |

## Permissões propostas
| Ação | Viewer | CDL | Operador | Gestão autorizada |
|---|---|---|---|---|
| Ler Gold publicada | Sim, público autorizado | Sim | Conforme acesso | Sim |
| Exportar Gold | Conforme política | Conforme permissão | Conforme acesso | Conforme acesso |
| Inspecionar operação/Silver | Não | Não | Conforme permissão | Sim |
| Criar/iniciar pesquisa, retry/cancelar | Não | Não | Conforme permissão | Conforme permissão |
| Registrar/revogar agente | Não | Não | Conforme permissão | Conforme permissão |
| Aprovar/publicar | Não | Não | Não por padrão | `research.publish` |
| Gerenciar usuários/configuração | Não | Não | Não por padrão | Permissão administrativa específica |

Não inferir permissão apenas pelo nome do papel. RLS/API validam cada ação. Viewer público versus autenticado depende da política de publicação.

## Estados e interações
Tarefa: pending → leased → running → uploading → validating → succeeded; alternativas retryable, failed, cancelled, blocked conforme backend. UI mostra estado original traduzido, tentativa e timestamps. Conectividade do agente independente de acceptingTasks. Progresso por etapa com numerador/denominador. Publicação candidata → gates → aprovação → publicada; não oferecer bypass de falha bloqueante. Confirmar cancelamento, revogação e publicação com nome do alvo, versão, impacto e botão explícito. Evitar optimistic update em operações críticas; refetch após confirmação do servidor.

Filtros globais em URL (edição/publicação), filtros de página compartilháveis, filtros de gráfico locais. Não persistir credenciais nem dados sensíveis na URL. Ao trocar edição, remover filtros incompatíveis com aviso. Back/forward restaura recorte. Mobile: drawer com aplicar/limpar, preservar seleção ao fechar; foco retorna ao gatilho. Consultas canceláveis, cache por contexto e permissão, polling sem piscar, indicação de dado desatualizado. Exportação registra recorte e versão; não promete formatos não implementados.

## Aceitação
Testar cada jornada em desktop e mobile; acesso direto sem permissão; zero/null/vazio; sessão expirada; perda de rede; dupla submissão; conflito de versão; lease vencida; publicação bloqueada; comparação incompatível; navegação teclado; retorno de foco. Não confundir protótipo com execução real.
