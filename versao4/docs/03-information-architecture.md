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
