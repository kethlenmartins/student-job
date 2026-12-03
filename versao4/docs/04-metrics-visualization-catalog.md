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
