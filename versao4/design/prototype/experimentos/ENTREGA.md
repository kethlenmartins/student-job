# Plataforma de Dados CDL · Ambiente de experimentação

## Executar e navegar

Na raiz do pacote, inicie o servidor conforme o [guia de governança](../GOVERNANCA.md) e autentique-se em **Acesso CDL**. O ambiente está em `http://localhost:3000/experimentos/`. O baseline P02 permanece em `/`. Os arquivos dos experimentos são locais. Nenhum backend ou serviço de armazenamento participa da navegação.

| Rota | Conteúdo |
| --- | --- |
| `/` | P02 · Explorador de áreas preservado |
| `/experimentos/#/p08` | Contexto de duas ou três rodadas e 13 seções; `?sec=hist-geografia` é um exemplo de âncora |
| `/experimentos/#/lab-01` | Configuração de duas ou três visualizações com a mesma base |
| `/experimentos/#/lab-02` | Organização e comportamento de filtros |
| `/experimentos/#/lab-03` | Drill-down e retorno, gráfico, rede, tabela e sobreposições |
| `/experimentos/#/lab-04` | Seis composições com os mesmos gráficos e recortes |

O ambiente é reservado ao CDL na simulação de governança. O CDL pode pré-visualizar a interface Viewer do estudo. O P08 usa rótulos mais densos nos gráficos em CDL. O LAB-04 oferece composições próprias para testar ambas as personas. O contexto permanece na sessão da página durante a navegação pelos laboratórios. As rotas e âncoras podem ser compartilhadas, enquanto a configuração de cada experimento fica local.

## Catálogo e compatibilidade

[CATALOGO.md](CATALOGO.md) contém as 34 alternativas, suas perguntas, dados, granularidade, vantagens, limitações, riscos, adequação, referência V4 e cobertura Gold. A mesma ficha aparece na interface. As avaliações usam armazenamento local do navegador e exportação JSON. O LAB-01 limita opções de gráfico ao cruzamento compatível com a pergunta, a fonte e a dimensão escolhidas.

- Composição usa categorias exclusivas. Top N preserva o total no denominador e indica a superfície fora da seleção. Waffle aproxima cada célula a um ponto percentual.
- Histograma usa oito intervalos fixos de R$ 2 mil a R$ 20 mil. Boxplot usa quartis lineares e bigodes de mínimo a máximo. Violin suaviza por kernel gaussiano com largura de banda compartilhada e largura visual reescalada por grupo. ECDF usa passos empíricos. A dispersão exige salário e experiência na mesma vaga.
- Mapa coroplético trabalha com UF. Mapa de pontos usa centros aproximados de cidades e tamanho por volume. Nenhum mapa usa endereços de empresas ou candidatos.
- Coocorrência conta pares de competências na mesma vaga hipotética. O grafo hierárquico seleciona conexões fortes como estrutura visual. Arestas e posições não representam causalidade ou progressão.
- Slope e dumbbell comparam duas rodadas. Linhas, bump e small multiples temporais ficam disponíveis a partir de três. Há tratamento explícito de lacunas e empates. Barras divergentes usam p.p. para participação e unidade original para valores absolutos.

## Matriz de filtros e interações

| Contexto | Controles | Escopo e comportamento |
| --- | --- | --- |
| LAB-01 | Fonte, pergunta, dimensões, métrica, unidade, agrupamento, ordem, Top N, rodada, modalidade, gráfico e exibição | Todos os gráficos compartilham o recorte; apenas controles compatíveis aparecem. Métricas sintéticas de inglês e IA condicionam a população ao marcador escolhido. Agrupamento sem subgrupos resume o recorte inteiro. |
| LAB-02 · global | Pesquisa, edição, período | Pesquisa restringe a população antes dos filtros locais. Edição e mês aplicam-se aos registros disponíveis. Alterar pesquisa em cascata remove a edição incompatível. |
| LAB-02 · área e cargos | Select, busca hierárquica, autocomplete | Área restringe os cargos e cargo restringe os títulos em cascata. Em modo independente, cruzamentos incompatíveis podem retornar zero resultados. |
| LAB-02 · senioridade | Multiselect | OR dentro da dimensão; AND/OR entre dimensões locais. Inclui “Não informado”. |
| LAB-02 · competências | Selects de hard e soft skills e checkbox multisseleção de categoria | Seleciona presença no registro e mantém sinalização do recorte. |
| LAB-02 · geografia e indústria | Selects de UF, cidade e indústria; clique/Enter no mapa | UF restringe as cidades no modo cascata. A seleção visual é aplicada em conjunto com filtros globais e locais. |
| LAB-02 · modalidade, inglês e IA | Segmented control, rádio e select | Cada controle altera as vagas com o respectivo campo. |
| LAB-02 · remuneração | Faixa salarial e slider de teto em reais | O teto usa apenas salários válidos. A faixa inclui categoria não informada. |
| LAB-02 · organização | Barra, painel lateral, seção, popover, modal ou cross-filter | Os padrões mudam onde o controle aparece. Em “Por seção”, o mapa mantém a população global como contraste. Botão Aplicar usa um rascunho independente. Chips limpam um filtro ativo; “Limpar todos” restaura a base. |
| LAB-03 | Área → cargo → senioridade, nós e tipo de competência | Seleção muda os gráficos e a rede em conjunto. Drill-up mantém o recorte ancestral. Modal, painel lateral, tabela, ampliação e comparação usam o mesmo recorte. |
| LAB-04 | Composição e modalidade | Os gráficos compartilham o mesmo snapshot. Grid, vertical, âncoras, lateral, editorial e denso mudam a composição e a densidade. |
| P08 | Conjunto, referência, comparação, terceira rodada, versão, edição, período e recorte por seção | Versão e edição são explícitas. Trocar rodada limpa seus identificadores. Fevereiro de 2025 e julho de 2026 são identificados no notebook, sem dias exatos. Os recortes mensais são selecionáveis nas fixtures. Inversão troca a configuração inteira dos lados. Os recortes de seção preservam denominadores e rankings originais. |

Na interface, seleção múltipla usa OR dentro da dimensão. Os filtros locais podem ser unidos por AND ou OR. Em laboratório, a seleção por marca cruza com o resultado dessa expressão. A consulta retorna estado vazio em incompatibilidades. Cruzamentos que exigiriam dados Gold reais ficam explicitamente fora da base sintética.

## Matriz de comparabilidade P08

| Indicador | Legado 2025/2026 | Fixtures Alfa/Beta/Gama |
| --- | --- | --- |
| Panorama e volumes | Não comparável. Coletas, fontes operacionais e triagens não equivalentes. | Comparável para teste. |
| Áreas e senioridade | Pendente. Reconciliar palavras-chave, deduplicação, critérios de classificação, taxonomia e não classificados. | Comparável para teste. |
| Cargos normalizados | Pendente. Série agregada equivalente indisponível. | Comparável para teste. |
| Hard skills | Comparável com ressalvas para a lista harmonizada de 134 habilidades, com variações sobre os percentuais transcritos. R é bloqueado por erro de extração de 2025. | Comparável para teste. |
| Soft skills e inglês | Pendente. Auditar definições, cobertura de descrição, amostra e sinônimos. A linha publicada de idioma não é rotulada como exigência na fonte legada. | Comparável para teste. |
| IA | Pendente. Harmonizar foco, menção e requisito. | Comparável para teste. |
| Remuneração | Não comparável. Cobertura, parsing e uso de estimativas devem ser reconciliados. | Com ressalvas. Média com N salarial válido explícito. |
| Geografia e modalidade | Não comparável. Mudaram cobertura, rótulos e regras de extração. | Comparável para teste. |
| Indústrias | Pendente. Sem série legada publicada nesta fonte. | Pendente por desenho para exercitar o bloqueio com valores disponíveis. |

Recortes mensais hipotéticos diferentes acrescentam ressalva. Variações são suprimidas nos estados pendente ou não comparável. Sem observação e indisponível são tratados como estados distintos. Zero observado é exibido e pode ter diferença absoluta, mas o cálculo relativo fica vazio quando a referência é zero. Nenhum intervalo entre duas rodadas é tratado como tendência consolidada. A ênfase dos recortes legados não substitui auditoria de versões ou cobertura.

## Origem e disponibilidade Gold

| Família | Dado real transcrito | Recalculado nesta entrega | Referência externa | Fixture | Situação Gold |
| --- | --- | --- | --- | --- | --- |
| Mercado e áreas | P02/estudo institucional com coleta em 2025 e edição 2026; comparativo V3 usa populações de 19.293 e 15.514 | Formatação e cálculos metodologicamente liberados sobre valores publicados | — | Sim | `market_overview` e `area_seniority` materializados com paridade pendente na auditoria V4 |
| Competências | Tabelas comparativas V3 e base do P02 | Diferenças para hard skills liberadas com ressalvas, sem microdados | — | Sim | `skill_demand` materializado sem paridade; pares ainda não validados |
| Salário | Médias do comparativo V3 com interpretação bloqueada | Estatísticas experimentais apenas sobre fixtures | Guia Robert Half permanece como referência externa no P02 | Sim | `salary_distribution` não validado com paridade |
| Geografia/modalidade | Agregados V3 com interpretação bloqueada | Agregação e mapa só na fixture | Geometria cartográfica estática | Sim | `geography` sem paridade; série comparável não validada |
| Inglês, IA e indústrias | Inglês e IA legados sob avaliação; contextos qualitativos no P02 | Nenhuma conclusão real a partir da diferença | — | Sim | `ai_trends`, cruzamentos de inglês e indústria não validados |
| Histórico, cargo e relações | Série legada limitada aos agregados documentados | Deltas permitidos derivados dos valores transcritos; sem recomputação de microdados reais | — | Sim | `historical_metrics` e série por cargo ainda sem cobertura publicada validada |

### Problemas e requisitos ainda pendentes

- Identificar janela, publicação, ID de versão, hashes e trilha auditável das versões metodológicas. As chaves `paulo-artefato` e `v3-relatorio` identificam as cópias usadas pelo protótipo e não IDs oficiais de dataset.
- Harmonizar taxonomias, regras de localização, modalidades, parsing salarial, coocorrência e extração de marcadores.
- Entregar denominadores e coberturas por célula, bases de elegibilidade, status de comparabilidade publicados e critérios de supressão. A auditoria V4 não declara paridade histórica.

## Fixtures

`data.js` gera deterministicamente **720 vagas hipotéticas**, distribuídas em três rodadas de 210, 240 e 270 registros. Um registro representa uma vaga. Cada rodada tem duas versões. A primeira omite cada nono registro; a segunda inclui todos. Reabrir a página não muda as fixtures.

Área condiciona o conjunto de cargos e títulos. UF condiciona cidade. Senioridade condiciona salário e experiência. Competências são vetores multi-rótulo associados ao cargo e variam entre os registros. Salário pode ser nulo. “Não informado” é um nível explícito; inglês e IA usam marcadores sintéticos. Período, modalidade, indústria e categoria permitem cenários de filtros. Os locais geográficos de referência são brasileiros; os registros continuam hipotéticos.

As rodadas Alfa, Beta e Gama, as versões a1–c2, e todas as comparações rotuladas “Dados sintéticos” são ficcionais. Não representam pesquisas reais.

## Decisões de design

- O ambiente fica em `experimentos/`. A partir da navegação global ele aponta para o P02 original. Os arquivos de implementação do P02 e o repositório da V4 foram preservados.
- Reuso direto de tokens, fontes e CSS do P02, com extensões locais para ChartCard (CMP-029), FilterBar (CMP-043), DataContextBar (CMP-051), DataTable (CMP-041), SectionNavigation, Dialog (CMP-094) e Drawer (CMP-096).
- Gráficos usam SVG e tabelas HTML. O laboratório diferencia controle de configuração, resultado e ficha de avaliação. A comparação histórica exige selecionar versões e edições e mantém o status junto à leitura.
- O LAB-03 conserva o painel lateral como alternativa experimental. O P02 mantém seus próprios popups centralizados.
- Foco retorna ao acionador depois de fechar sobreposições. Escape fecha o diálogo ou popover. As marcas interativas reagem a Enter e Espaço.

## Referências verificadas

- [Estudo de Carreiras em Tecnologia 2026](https://www.inteli.edu.br/estudo-de-carreiras-em-tecnologia-2026/)
- [Relatório técnico V3, seção 3, e comparativo Paulo 2025](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/webscrapping/versao3/analytics/relatorio_2026.md)
- [Notebook comparativo no repositório](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/webscrapping/versao3/analytics/scp_comparativo.ipynb)
- [Auditoria V4 de paridade](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/versao4/docs/auditoria-paridade-metodologica-v3-v4.md)
- [Inclui documentação V4 03–07](https://github.com/kethlenmartins/student-job/tree/5a2ad3a/versao4/docs)
- [Pacote Figma](https://github.com/kethlenmartins/student-job/tree/5a2ad3a/versao4/figma-prompt-pack-v1) · [Portal de foundations](https://github.com/kethlenmartins/student-job/tree/5a2ad3a/versao4/View%20Attached%20Content) · [Implementação web](https://github.com/kethlenmartins/student-job/tree/5a2ad3a/versao4/apps/web)
- [HTML do estudo](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/site/relatorio-slide-layout.html) · [Dados de áreas](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/site/areas-section-init.js)
- [Geometria de estados Click That ’Hood](https://github.com/codeforgermany/click_that_hood/blob/main/public/data/brazil-states.geojson). Simplificação e projeção locais. [Licença incluída](LICENSE-CARTOGRAFIA.txt)

## Evidências e testes

`capturas/` reúne os estados desktop de 1440 px e as cinco rotas mobile de 390 px. `node tests/model.test.mjs` valida os cenários analíticos. `node tests/browser.cjs` valida a interface com Playwright e Chromium. Execute este último com o servidor iniciado. Ele aceita `EXPERIMENTOS_URL`, `PLAYWRIGHT_MODULE`, `CHROMIUM_CDP` e `CAPTURAS`. As bibliotecas de teste não fazem parte do runtime nem do ZIP.
