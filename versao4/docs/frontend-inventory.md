# Inventário do frontend CDL/Viewer — fase 0

Auditoria estática de `design/prototype/` na branch `feat/cdl-viewer-prototype`, 18/12/2026. O protótipo é a referência visual e funcional; os arquivos `apps/web` não substituem suas telas. Evidências principais: [README do protótipo](../design/prototype/README.md), [integração](../design/prototype/docs/INTEGRACAO.md), [fixtures](../design/prototype/docs/FIXTURES-E-DADOS.md). Os arquivos `vendor/`, fontes, CSS, testes e capturas foram inspecionados como recursos de apresentação/validação; não fornecem dados de pesquisa.

## Rotas e composição

| Entrada | Rota hash | Tela/função responsável | Observação |
| --- | --- | --- | --- |
| Viewer `/` | `#/prototipo` | `app.js:render/overview` | Publicação vigente, sem seletor de rodada |
| Viewer `/` | `#/prototipo/area/:id` e `?sec=`, `?perfil=` | `app.js:detail/rolePanel/graph` | Área, cargos, skills, grafo simplificado |
| CDL `/cdl/` | `#/prototipo`, `#/prototipo/area/:id` | mesmas funções, estado de persona CDL | Seleção de rodada/Gold, filtros, grafo completo |
| CDL | `#/wireframes`, `#/laboratorio` | `app.js:render/laboratory` | Mesmos dados e renderizadores, acabamento diferente/experimentos P02 |
| CDL | `#/publicacoes` | `app.js:publicationManagement` | Catálogo, status, prévia Viewer |
| CDL | `#/publicacoes/revisao/:alfa|beta` | `app.js:mountReview` → `review/workbench.js` | Bancada de revisão |
| CDL `/cdl/experimentos/` | `#/p08`, `#/lab-01`…`#/lab-04`, `#/lab-historico` | `experimentos/studio.js` | Histórico, visualizações, filtros, grafo e composição |

`publicacao.js:base/publicationApi` escolhe o prefixo `/cdl` e chama `/api/*` do servidor Python. `app.js` e `studio.js` fazem roteamento hash. `prototipo/server.py` simula persona pela URL; não autentica usuários. Rotas inválidas mostram alerta em `app.js:render`. A bancada usa `ui.loading`, mensagens de erro e tabelas vazias em `workbench.js`; não existe contrato de carregamento remoto paginado.

## Telas, visualizações e alimentação

| Módulo | Visualização/indicador/filtros | Código de apresentação | Fonte atual |
| --- | --- | --- | --- |
| Estudo/panorama | população, áreas, treemap/tabela, senioridade, inglês, IA, setores, skills, histórico, exportação de seleção | `app.js:overview/areaList/seniority/aiMarket/sectorMarket/marketSkills`; `app.js` evento `data-export` | payload `publication/current` de `snapshots.mjs`; `fontes.js`, `mercado.js`; `legacy.js` no histórico |
| Área e cargo | senioridade por área, skills por categoria, matriz cargo × competência, médias salariais externas, boxplot ilustrativo, perfis e busca | `app.js:detail/roleList/roleResults/rolePanel/matrix/boxplot` | `fontes.js`, `mercado.js`, `fixtures.js`, `publication/current` |
| Knowledge Graph | área → cargo → skill; busca, foco, vizinhança, tabela, layout, fixação e modo expandido CDL | `app.js:graph/mountGraphs`; `grafo/knowledge-graph.js:createKnowledgeGraph` | `grafo/data.js:areaGraph/allAreasGraph` → `fixtures.js:titulos`; pesos ilustrativos |
| Publicações | versões, status, comparação com vigente, prévia, aprovar/publicar | `app.js:publicationManagement/selectRound`; `server.py` GET/POST `/api/cdl/*` | `snapshots.mjs`, estado JSON local de `server.py` |
| Revisão: geral | Silver, elegibilidade, Gold, cobertura, bloqueadores e áreas | `workbench.js:visao`; `curation.js:buildContext/indicators` | `review/silver.js:silverFor`, curadoria local |
| Revisão: vagas | busca, ordenação, paginação, colunas, filtros status/motivo/área/nível/UF/modalidade/flag; inspeção; CSV | `workbench.js:vagas/filteredRows` | `silver.js`, `curation.js` |
| Revisão: cargos | aprovar/alterar/agrupar títulos, área e cargo canônico, em lote | `workbench.js:cargos`; `curation.js:ops` | sugestões de `silver.js`, `fixtures.js` |
| Revisão: competências | termos, frequência, contexto, aprovar/rejeitar/associar/criar | `workbench.js:competencias`; `curation.js:ops` | catálogo e exemplos de `silver.js` |
| Revisão: qualidade/comparação | cobertura, exclusões, duplicidade, inconsistência; candidata × publicação | `workbench.js:qualidade/comparacao` | indicadores de `curation.js`, `history.js` |
| P08/histórico | áreas, cargos, níveis, hard/soft, inglês, IA, remuneração, UF, modalidade, variação e ranking | `studio.js:p08/historySection`; `integrated-history.js:historyDataset/renderHistoricalChart` | `legacy.js` para agregado real transcrito; `data.js` para 4/12 rodadas sintéticas |
| Laboratórios | cartas, gráficos, filtros multidimensionais e exportação de avaliações; grafos 150/600/1500 nós | `studio.js:labOne/labTwo/labThree/labFour`; `model.js:labData`; `charts.js:draw`; `graph-lab.js` | `data.js` e `fixtures.js`, salvo modo de agregado legado |

`experimentos/charts.js` oferece barras, linhas, heatmap, boxplot, mapas e relações; `integrated-history.js` implementa linha, área empilhada, barras agrupadas, pequenos múltiplos, ranking, quartis, mapas e tabelas. A alternativa tabular está em `charts.js` e `integrated-history.js`. Os 15 filtros de `data.js:dimensions` são área, cargo normalizado, título original, senioridade, hard skill, soft skill, categoria de competência, UF, cidade, modalidade, indústria, inglês, IA, faixa salarial e período. O laboratório cruza dimensões primária/secundária em `model.js:aggregate/labData`; a Silver/Gold histórica não contém todas essas dimensões.

## Proveniência dos nove módulos solicitados

| Módulo | Consumidores diretos/efeito | Classificação |
| --- | --- | --- |
| `fixtures.js` | `app.js`, `grafo/data.js`, `experimentos/data.js`, `review/silver.js` | perfis, títulos, skills e amostra salarial sintéticos |
| `fontes.js` | `snapshots.mjs`, `experimentos/data.js`, `app.js` via payload | agregado real publicado do estudo Inteli; salários de referência externa |
| `mercado.js` | `snapshots.mjs`, `studio.js`, `app.js` via payload | agregado real transcrito, sem conferência célula a célula; simulação salarial fica em `snapshots.mjs` |
| `experimentos/data.js` | `studio.js`, `model.js`, `integrated-history.js`, `review/silver.js`, `snapshots.mjs` | vagas, rodadas e tendência sintéticas |
| `experimentos/legacy.js` | `history.js`, `snapshots.mjs` | agregado real transcrito do relatório técnico 2025 × julho/2026; sem linhas de vaga |
| `grafo/data.js` | `app.js`, `knowledge-graph.js` indiretamente | arestas derivadas de perfis sintéticos e pesos ilustrativos |
| `experimentos/review/silver.js` | `curation.js`, `workbench.js` | Silver e termos sintéticos, inclusive exclusões fictícias |
| `prototipo/snapshots.mjs` | `server.py:VERSIONS` | baseline publicado/transcrito; arquivo legado transcrito; Alfa/Beta derivadas sintéticas |
| `prototipo/server.py` | `publicationApi`, `workbench.js`, `studio.js` | estado operacional simulado, persistido em JSON local; separação por rota, não RBAC |

Estados: `app.js:empty` e `hasStudyData` tratam edição sem detalhes, filtros sem resultado e rota inválida; `workbench.js:render` mostra carregamento e mensagens de falha; `integrated-history.js` e `history.js` distinguem valor ausente, indisponível e não comparável. Não há tratamento uniforme de erro de rede/autorização entre todas as telas. Evidência: [código do protótipo](../design/prototype/app.js), [bancada](../design/prototype/experimentos/review/workbench.js), [histórico](../design/prototype/experimentos/integrated-history.js).
