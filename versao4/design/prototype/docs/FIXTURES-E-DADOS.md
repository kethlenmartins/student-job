# Fixtures e origem dos dados

O protótipo não usa API. Todos os dados vêm de módulos locais. Dados reais e sintéticos têm origens separadas e rótulos distintos na interface ("Dados sintéticos", "Fixture sintética · protótipo P02", `synthetic: true` nas publicações simuladas).

## Matriz de origem e disponibilidade

| Conjunto | Arquivo | Origem | Natureza | Verificação |
| --- | --- | --- | --- | --- |
| Áreas, níveis, competências por área do estudo publicado | `fontes.js` | Índice de Vagas · Inteli, coleta de abril a junho de 2025, edição 2026 (Dev 35,7%) | Real, publicado | Cita a fonte em cada bloco. Coincide com `site/areas-section-init.js`. |
| Setores e prioridades, mercado de skills, inglês, salário por IA | `mercado.js` | Transcrição do relatório preliminar | Real, transcrito | Origem declarada no arquivo. Não conferido linha a linha nesta etapa. |
| Panorama, áreas, senioridade, geografia, modalidade 2025 × 2026 | `experimentos/legacy.js` | Relatório de Mercado Tech Brasil 2026 (V3, julho de 2026) | Real, transcrito | Áreas 2026 conferidas com `relatorio_2026.md` seção 2.2: 30,7 / 21,6 / 20,5 / 15,8 / 7,1 / 2,4 / 1,8. |
| Médias salariais de referência | `fontes.js`, `mercado.js` | Guia Salarial Robert Half 2026 (externo) | Real, de terceiros | Rotulado como referência externa e com outra definição que a remuneração observada. |
| Perfis de cargo, títulos alternativos, hard e soft por cargo, relações do grafo, amostra do boxplot | `fixtures.js` | Criado para o protótipo | **Sintético** | Declarado na metodologia do Viewer. |
| Rodadas Alfa, Beta, Gama e Delta (vagas) | `experimentos/data.js` → `jobs`, `rounds` | Gerador determinístico | **Sintético** | `source:'Sintético'` em cada vaga. |
| Histórico de 4 e 12 rodadas | `experimentos/data.js` → `historicalRounds`, `historicalJobs` | Gerador determinístico | **Sintético** | Seletor de fonte rotula "4 rodadas sintéticas" e "12 rodadas sintéticas". |
| Publicações Alfa e Beta com Gold 1 e 2 | `prototipo/snapshots.mjs` | Derivadas da base publicada com deslocamentos fixos | **Sintético** (`synthetic:true`) | Fluxo de aprovação e publicação simulados. |
| Edições "Estudo 2026" e "Rodada 2025 · legado" no CDL | `prototipo/snapshots.mjs` | `baseline` e `legacy` | Real (`synthetic:false`) | Rotuladas separadamente das simuladas. |

### Atenção: duas fontes reais para 2026

O Viewer exibe o **estudo publicado** (Índice de Vagas, coleta de 2025, Dev 35,7%). O relatório técnico V3 de julho de 2026 é outra coleta, com Dev 30,7%. Ambas são reais e ficam em séries distintas. Não devem ser tratadas como a mesma série nem comparadas como evolução sem a decisão metodológica correspondente.

### Não há mistura

- Nenhum dado sintético foi atribuído a rodada real. Alfa a Delta e `h1`–`h12` são hipotéticas.
- As séries históricas reais e as sintéticas são selecionadas por fonte (`real`, `fixture`, `stress`) e não são combinadas no mesmo gráfico.

## Inventário de fixtures

| Fixture | Conteúdo | Tamanho |
| --- | --- | --- |
| Rodadas `a` a `d` | Vagas com área, cargo, título, senioridade, UF, cidade, modalidade, setor, inglês, IA, salário, faixa, experiência, hard skills, soft skills e categoria | 210 + 240 + 270 + 300 = **1.020 vagas**, duas versões Gold por rodada (a primeira omite cada nono registro) |
| `historicalRounds` | Mesma estrutura, geradas com tendência (Dev cai, Dados e IA sobem) | **12 rodadas**; o modo "4 rodadas" usa as quatro primeiras; a rodada `h7` usa método B (não comparável) |
| `titulos` | 15 cargos em 7 áreas, com variantes, senioridade, hard e soft | 7 áreas |
| `amostraSalarial` | Amostra do boxplot por nível | 3 níveis |
| Publicações | Alfa e Beta, Gold 1 e 2, com setas ↑ ↓ → calculadas contra a publicação anterior | 4 versões |

### Cobertura dos requisitos

| Requisito | Atendimento |
| --- | --- |
| Pelo menos quatro rodadas | Quatro no CDL (Alfa, Beta, Gama, Delta) e doze no histórico. |
| Consistência entre áreas, cargos, competências e senioridades | Os cargos e competências de cada vaga vêm de `fixtures.js` pela área. |
| Filtros e cruzamentos | 15 dimensões em `dimensions`. |
| Evolução histórica | Delta inclina a composição (Dev 14,1% → 11,0%; Dados 14,4% → 19,7%; inglês 28,9% → 42,0%; IA 33,3% → 46,0%, em relação a Gama). Visível no P08. |
| Simular novas publicações | Fluxo Alfa → Beta com aprovação e publicação simuladas. |
| Dados ausentes | Cerca de 1 em 6 vagas sem salário e senioridade "Não informado". |
| Indicadores não comparáveis | Rodada `h7` com método B; Indústrias aparece como "Indisponível" no P08 Alfa × Beta; variação de Pleno e Sênior indisponível por agrupamento histórico. |

### Rodada Delta

Adicionada nesta etapa em `experimentos/data.js`. Usa o mesmo gerador e a mesma metodologia das demais, então é **comparável** com Alfa, Beta e Gama em todas as dimensões. A única diferença é uma inclinação de composição para que as visualizações de comparação mostrem variação. Delta existe apenas no P08 e nos laboratórios. A gestão de publicações continua com Alfa e Beta, como no export original.

## Camada de acesso aos dados

Hoje os dados são importados diretamente por `app.js`, `experimentos/*.js` e `prototipo/snapshots.mjs` a partir de `fixtures.js`, `fontes.js`, `mercado.js`, `experimentos/data.js` e `experimentos/legacy.js`. A camada central única para facilitar a troca das fixtures por dados reais **não foi criada nesta etapa**: ela moveria imports em vários módulos já homologados e exigiria uma nova rodada de validação. Fica como primeira tarefa da próxima etapa (ver `INTEGRACAO.md`).

## Fixtures da bancada de revisão e do grafo

Todas sintéticas e determinísticas (semente fixa), rotuladas como tal na interface.

| Conjunto | Arquivo | Conteúdo | Tamanho |
| --- | --- | --- | --- |
| Silver da Rodada Alfa e da Beta | `experimentos/review/silver.js` | As vagas da rodada (`experimentos/data.js`) mais registros que só existem na Silver: fora do escopo tech, no exterior, sem descrição, inconsistentes e com título ainda sem cargo. Empresas e descrições sintéticas | Alfa 254 registros (Gold 192 em gold-1 e 216 em gold-2); Beta 290 (Gold 220 em gold-1) |
| Termos candidatos a competência | `silver.js` | 17 termos: possíveis sinônimos, ambíguos, candidatos novos e rejeitados, com frequência calculada sobre as vagas e contexto sintético | 17 |
| Palavras-chave da coleta | `silver.js` | Termos de busca por área; contagem de registros calculada | 7 áreas |
| Estado de curadoria | `prototipo/server.py` (`work`) | Por `rodada:versão`: mapeamento de títulos, cargos canônicos, decisões sobre termos, revisão e status. Separado das publicações | Dinâmico |
| Grafo da área e de todas as áreas | `grafo/data.js` | Relações área → cargo → competência derivadas de `fixtures.js`; pesos ilustrativos | 11 e 58 nós |
| Redes sintéticas | `experimentos/graph-lab.js` | Cargos, áreas e competências com nomes genéricos ("Cargo 001", "Hard 0001"), geradas por semente; todos os nós ligados | 150, 600 e 1.500 nós |
| Grafo histórico por rodada | `graph-lab.js` | Pesos de cada relação calculados a partir das vagas de duas rodadas; variação aumentou, diminuiu, nova, removida ou estável | Por área |

### Silver × Gold

A Silver preserva todos os registros, inclusive os excluídos. A Gold é derivada: vagas elegíveis, com cargo canônico e área tratada. Registros excluídos e títulos sem cargo ficam fora da Gold até serem resolvidos, e o CSV Gold exporta apenas a Gold.

### Não há mistura

Nenhum dado sintético foi atribuído a rodada real. A bancada só abre as rodadas hipotéticas Alfa e Beta. Comparar a candidata sintética com a publicação vigente real é mostrado como "Não comparável".
