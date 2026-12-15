# Integração do protótipo CDL e Viewer

Protótipo desenvolvido no Codex Cloud, exportado como `P02` e incorporado sem recriar a stack, e depois evoluído aqui. O README original (`../README.md`) foi atualizado; esta pasta registra a integração.

Documentos: [Decisões e limitações](DECISOES-REVISAO-E-GRAFO.md) · [Fixtures e origem dos dados](FIXTURES-E-DADOS.md) · [Relatório de validação](VALIDACAO.md) · [ADR 0002, armazenamento no Google Drive](../../../docs/adr/0002-armazenamento-google-drive.md).

## Executar localmente

Requer Node.js 22 ou superior e Python 3. O protótipo **não faz parte** do workspace pnpm da V4 e usa npm próprio.

```sh
cd versao4/design/prototype
npm ci
npm start
```

- **Viewer:** `http://127.0.0.1:3000/`
- **CDL:** `http://127.0.0.1:3000/cdl/`

O Viewer e o CDL são separados só pela rota: sem login, sem código e sem botões entre eles (a separação é demonstrativa). Outra porta: `npm start -- --port 3100`.

**Atenção:** o servidor Python não recarrega sozinho. Depois de atualizar o código, pare o servidor (Ctrl+C) e rode `npm start` de novo; um servidor antigo responde 403 em `/cdl/`.

| Comando | Faz |
| --- | --- |
| `npm test` | Testes de modelo |
| `npm run test:browser` | Sete especificações de navegador (Chromium do Playwright, ou `CHROMIUM_CDP=http://127.0.0.1:9222` com um Chrome) |
| `npm run build` | Gera `dist/` |
| `npm run vendor` | Recopia a Cytoscape e as extensões de `node_modules` para `vendor/` |

## Funcionalidades

### Viewer (`/`)

| Funcionalidade | Onde |
| --- | --- |
| Estudo de Carreiras em Tecnologia, só a publicação vigente | `/#/prototipo` |
| Barra própria só com "Estudo"; sem seletor de rodadas, histórico, curadoria nem versões candidatas | `app.js` |
| Treemap, senioridade por área, inglês, IA, hard e soft skills, setores, variação histórica | `/#/prototipo` |
| Página de área com cargos e **Knowledge Graph simplificado** (busca, redução à vizinhança, tela cheia, tabela) | `/#/prototipo/area/dados` |

### CDL (`/cdl/`)

| Funcionalidade | Onde |
| --- | --- |
| Exploração analítica, seleção de rodadas e versões, filtros contextuais, visão da rodada × evolução histórica | `/cdl/#/prototipo` |
| Comparação histórica consolidada | `/cdl/experimentos/#/p08` |
| Gestão de publicações, com o status de cada versão | `/cdl/#/publicacoes` |
| **Bancada de revisão** (abaixo) | `/cdl/#/publicacoes/revisao/alfa` |
| Pré-visualização como Viewer, em outra aba | gestão de publicações |
| **Knowledge Graph completo**: arrastar nós, fixar, layouts, filtros, restaurar | página de área |

### Bancada de revisão

| Módulo | O que faz |
| --- | --- |
| Visão geral | Rodada, versão, status, período, Silver, elegíveis, excluídos, Gold, cargos, pendências, cobertura, vagas por área; as pendências levam direto ao módulo |
| Base de vagas | Busca, ordenação, paginação, filtros, seleção de colunas e registros, exportação, painel de inspeção com atributos originais e tratados |
| Cargos | Aprovar sugestões, alterar o cargo canônico, agrupar títulos, criar cargo canônico, revisar área, em lote e individualmente |
| Competências | Palavras-chave da coleta × competências identificadas; aprovar, rejeitar, associar e criar |
| Qualidade | Cobertura, exclusões, duplicidades, inconsistências, geografia, salário; bloqueadores separados de informativos; cada indicador leva aos registros |
| Comparação | Candidata × publicação vigente ou outra rodada, com as regras de comparabilidade |
| Aprovação | Em revisão → Revisada → Aprovada → Publicada, com resumo antes de aprovar, reabertura e invalidação por alterações |

### Laboratório

| Funcionalidade | Onde |
| --- | --- |
| Visualizações, filtros, interações e composição de dashboards | `/cdl/experimentos/#/lab-01` a `lab-04` |
| **Laboratório de grafos**: layouts, densidade, tamanho dos nós, rótulos, espessura por peso, expansão, fixação, comparação histórica e desempenho; conjuntos de 150, 600 e 1.500 nós | `/cdl/experimentos/#/lab-03` |
| Visualizações históricas | `/cdl/experimentos/#/lab-historico` |
| Laboratório P02 e wireframes | `/cdl/#/laboratorio`, `/cdl/#/wireframes` |

## Arquivos modificados nesta etapa

Em relação ao estado anterior à evolução (commit `fe028f3`); 28 arquivos de código e documentação alterados, mais `vendor/` e os screenshots.

| Área | Arquivos |
| --- | --- |
| Grafo (novo) | `grafo/knowledge-graph.js`, `grafo/data.js`, `grafo/graph.css`, `experimentos/graph-lab.js` |
| Bancada (novo) | `experimentos/review/silver.js`, `curation.js`, `workbench.js`, `review.css`, `experimentos/comparison-bars.js` |
| Bibliotecas | `vendor/` (Cytoscape 3.35.1, fCoSE, Dagre e dependências, com as licenças), `scripts/vendor.mjs`, `package.json`, `package-lock.json` |
| Alterados | `app.js`, `prototipo/server.py`, `experimentos/studio.js`, `integrated-history.js`, `history.js`, `charts.js`, `style.css`, `experimentos/lab.css`, `index.html`, `experimentos/index.html`, `build.config.mjs` |
| Removido | `experimentos/publication-review.js` (substituído pela bancada) |
| Testes | `tests/grafo.cjs` e `tests/revisao.cjs` (novos); `tests/publicacao.cjs`, `tests/check-iteracao-2.cjs`, `scripts/test-browser.mjs` (adaptados) |
| Documentação | Esta pasta, `README.md`, `GOVERNANCA.md`, ADR 0002 |

Nada em `versao4/apps`, API, Workers, Supabase, agentes Python, contratos, migrations ou dados do pipeline foi alterado, e nenhum scraping foi executado.

## Problemas encontrados

| # | Problema | Situação |
| --- | --- | --- |
| 1 | `GET /favicon.ico` respondia 403 e aparecia no console | Corrigido |
| 2 | Só três rodadas sintéticas no CDL | Corrigido (Delta) |
| 3 | Dois conjuntos reais para "2026" (estudo publicado, Dev 35,7%; relatório V3, Dev 30,7%) podem ser lidos como uma série | Documentado; sem alteração |
| 4 | Dados em vários módulos, sem camada única de acesso | Pendente |
| 5 | Estouro horizontal em 320 px (colunas `1fr` e um `select`) | Corrigido |
| 6 | Cache de posição do contêiner da Cytoscape errava os cliques | Corrigido |
| 7 | Busca do grafo disparava duas vezes; animações sobrescreviam o ajuste | Corrigido |
| 8 | Servidor Python antigo continua respondendo 403 em `/cdl/` depois de uma atualização | Documentado: reiniciar o servidor |
| 9 | Projeção pública simulada não reflete a curadoria | Limitação documentada |
| 10 | `mercado.js` não foi conferido linha a linha | Pendente |
| 11 | Playwright 1.57 no protótipo e ^1.65 em `apps/web` | Sem conflito; alinhar se unificar |

## Próximas etapas propostas

1. Camada única de acesso a dados, para trocar as fixtures sem tocar nas telas.
2. Derivar a projeção pública do estado curado (hoje ela é fixa) e mover o cálculo de bloqueadores para o servidor.
3. Conferir os campos da Silver e da Gold com o documento de contratos de dados.
4. Trilha de auditoria e desfazer na curadoria; decisão sobre concorrência entre pessoas revisoras.
5. Navegação por teclado no grafo e teste com leitor de tela e dispositivo real.
6. Decidir o destino de `design/prototype/` em relação a `apps/web` (referência de design ou porte para React com os mesmos tokens).
7. Migração de armazenamento para o Google Drive (ADR 0002), em etapa independente.
8. Integrar a suíte do protótipo ao CI da V4, separada do `pnpm check`.
