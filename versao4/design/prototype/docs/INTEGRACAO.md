# Integração do protótipo CDL e Viewer

Protótipo desenvolvido no Codex Cloud, exportado como `P02` e incorporado aqui sem recriação de stack. O README original (`../README.md`) foi preservado. Esta pasta registra a integração.

Outros documentos: [Fixtures e origem dos dados](FIXTURES-E-DADOS.md) · [Relatório de validação](VALIDACAO.md) · [ADR 0002, armazenamento no Google Drive](../../../docs/adr/0002-armazenamento-google-drive.md).

## Executar localmente

Requer Node.js 22 ou superior e Python 3. O protótipo **não faz parte** do workspace pnpm da V4 e usa npm próprio.

```sh
cd versao4/design/prototype
npm ci
npm start                    # http://127.0.0.1:3000/ (Viewer)
```

- Para o CDL, abra `http://127.0.0.1:3000/?acesso=cdl`. O terminal mostra dois códigos temporários: o de leitura consulta e revisa; o CDL também aprova e publica de forma simulada.
- Outra porta: `npm start -- --port 3100`. Para definir os códigos, use `CDL_DEMO_CODE` e `CDL_READ_CODE`.
- O estado das publicações simuladas fica em `.local/publicacoes.json`, ignorado pelo Git.
- `npm run build` gera `dist/`. `npm test` roda os testes de modelo.

### Testes no navegador

A suíte padrão usa o Chromium do Playwright (`npx playwright install chromium`). Com Chrome instalado, ela também aceita conexão por CDP, sem alterar código:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new \
  --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-p02 about:blank &
CHROMIUM_CDP=http://127.0.0.1:9222 npm run test:browser
```

Use um perfil temporário em `--user-data-dir`, nunca o seu perfil do Chrome.

## Inventário de funcionalidades

### Viewer (sem sessão CDL)

| Funcionalidade | Onde |
| --- | --- |
| Estudo de Carreiras em Tecnologia, publicação vigente apenas | `/#/prototipo` |
| Sem seletor de rodadas, edições ou versões; parâmetros de rodada na URL são descartados | servidor + `app.js` |
| Treemap de áreas, senioridade por área, inglês, IA, hard e soft skills, setores | `/#/prototipo` |
| Variação histórica (setas) entre publicações comparáveis | publicação simulada |
| Página de área com cargos, competências e grafo | `/#/prototipo/area/dados` |

### CDL (com sessão)

| Funcionalidade | Onde |
| --- | --- |
| Seleção global de rodadas e versões | P08 e barra de contexto |
| Exploração analítica com filtros contextuais | `/?acesso=cdl` |
| Alternância "Visão da rodada" × "Evolução histórica" | visualizações pertinentes |
| Comparação histórica consolidada (13 seções) | `/?acesso=cdl&destino=p08` |
| Histórico integrado | `/?acesso=cdl&destino=historico` |
| Gestão demonstrativa de publicações, revisão Gold, aprovação e publicação simuladas | `/?acesso=cdl&destino=publicacoes` |
| Pré-visualização como Viewer | gestão de publicações |
| Knowledge graph e grafos radial e hierárquico | catálogo de visualizações |
| Código de leitura sem permissão de aprovar ou publicar (403) | servidor |

### Laboratório

| Funcionalidade | Onde |
| --- | --- |
| Visualizações, 34 tipos de gráfico no catálogo | `/experimentos/#/lab-01` |
| Filtros | `/experimentos/#/lab-02` |
| Interações | `/experimentos/#/lab-03` |
| Composição de dashboards | `/experimentos/#/lab-04` |
| Visualizações históricas, alternativas gráficas | `/?acesso=cdl&destino=historico` |
| Laboratório P02 e wireframes | `/#/laboratorio`, `/#/wireframes` |

## Arquivos modificados em relação ao export

Todo o resto é cópia idêntica do ZIP, verificada com `diff -rq`.

| Arquivo | Alteração | Motivo |
| --- | --- | --- |
| `experimentos/data.js` | Rodada Delta em `rounds` e cenário de composição em `jobs` | Quarta rodada comparável |
| `experimentos/tests/model.test.mjs` | Esperado 1.020 vagas e 4 rodadas; mensagem final | Acompanha a Delta |
| `experimentos/tests/browser.cjs` | `720 de 720` → `1.020 de 1.020` | Acompanha a Delta |
| `index.html`, `experimentos/index.html` | `<link rel="icon" href="data:,">` | Elimina 403 de `/favicon.ico` no console |
| `docs/` (3 arquivos), `homologacao/screenshots/` | Novos | Entregáveis desta etapa |
| `../../docs/adr/0002-armazenamento-google-drive.md` | Novo | Decisão de armazenamento |

Não houve alteração em `versao4/apps/web`, API, Workers, Supabase, agentes Python, contratos, migrations ou dados do pipeline. Nenhum scraping foi executado.

## Problemas encontrados

| # | Problema | Situação |
| --- | --- | --- |
| 1 | `GET /favicon.ico` responde 403 (fora da allowlist) e aparece como erro de console no Viewer | **Corrigido** com ícone vazio |
| 2 | Só três rodadas sintéticas no conjunto do CDL, e o pedido era no mínimo quatro | **Corrigido** com a Delta |
| 3 | Testes fixavam 720 vagas e 3 rodadas | **Corrigido** |
| 4 | Dois conjuntos reais para "2026" (estudo publicado, Dev 35,7%; relatório V3, Dev 30,7%) podem ser confundidos como uma série | Documentado na matriz; sem alteração de código |
| 5 | Dados espalhados em cinco módulos, sem camada única de acesso | Pendente (próxima etapa) |
| 6 | Alfa e Beta, e só eles, existem na gestão de publicações; Gama e Delta estão só no P08 e nos laboratórios | Comportamento herdado do export |
| 7 | `mercado.js` declara ser transcrição do relatório preliminar, mas não foi conferido linha a linha | Pendente |
| 8 | A pasta inclui a fonte Platypi, que a auditoria do export diz não usar | Mantida; remover exige decisão de design |
| 9 | O export não trazia capturas nem relatórios de execução | Gerados aqui |
| 10 | `npm ci` avisa que `fsevents` tem script de instalação ainda não aprovado em `allowScripts` | Inofensivo; não bloqueou nada |
| 11 | A Playwright do protótipo é 1.57.0, enquanto `apps/web` usa ^1.65.2 | Sem conflito (workspaces separados); alinhar se o protótipo for unificado |

## Próximas etapas propostas

1. **Camada única de acesso a dados** (`data/` com um módulo de entrada), mantendo as fixtures atrás dela e rotulando a origem de cada série.
2. Conferir `mercado.js` contra o relatório e decidir como tratar as duas fontes de 2026 (problema 4).
3. Levar Gama e Delta ao fluxo de publicações, se for desejável testar mais de uma transição.
4. Decidir o destino de `design/prototype/` em relação a `apps/web`: manter como referência de design ou portar componentes para React com os mesmos tokens (já idênticos).
5. Migração de armazenamento para o Google Drive (ADR 0002), em etapa independente.
6. Integrar a suíte do protótipo ao CI da V4, separada do `pnpm check`.
