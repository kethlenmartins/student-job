# Fase 1 — relatório de implementação

## Entregue

- Branch `feat/cdl-real-data-integration` derivada de `0f58fe56a86a53f8b75aeb40dde0919adf137da3`; os quatro ZIPs locais não rastreados foram preservados e não serão commitados.
- Catálogo de três pesquisas com snapshot, período, camada, origem, Drive ID, SHA-256, registros, esquema, método, estado `unpublished` e limitações em [`historical-manifest.json`](../design/prototype/prototipo/historical-manifest.json).
- Adaptador e motor Python em [`historical.py`](../agents/python/student_job_agent/historical.py); leitura de Gold histórica preservada, valores ausentes explícitos e métricas por população/área/nível/título/cobertura. [`build_historical.py`](../design/prototype/prototipo/build_historical.py) reproduz os produtos com gates de contagem e hash.
- Camada única de acesso em [`historical-access.js`](../design/prototype/historical-access.js), com contrato de provedor de catálogo e estudo. O provedor local está ativo por HTTP no servidor Python; não há fallback sintético. A integração HTTP com Worker V4 ainda não entrega esses contratos e **não foi declarada funcional**.
- Contexto histórico exclusivo do CDL em [`app.js`](../design/prototype/app.js): seleção independente, treemap, senioridade geral e por área, página de área, ranking de títulos, cobertura e proveniência. Seções sem dados reais mostram indisponibilidade. Viewer, publicação vigente, revisões e laboratório mantêm seus fluxos anteriores.
- Testes Python em [`test_historical.py`](../agents/python/tests/test_historical.py) e Playwright em [`historical.cjs`](../design/prototype/tests/historical.cjs). Capturas [antes/depois](phase1-screenshots/) em 1440 e 390 px.

## Arquivos da entrega

Criados: `agents/python/student_job_agent/historical.py`, `agents/python/tests/test_historical.py`, `design/prototype/prototipo/build_historical.py`, `design/prototype/prototipo/historical-manifest.json`, `design/prototype/prototipo/historical-products.json`, `design/prototype/historical-access.js`, `design/prototype/tests/historical.cjs`, os três documentos `docs/phase1-*.md` e as 12 capturas em `docs/phase1-screenshots/`. Modificados: `design/prototype/app.js`, `build.config.mjs`, `prototipo/server.py`, `publicacao.js`, `scripts/test-browser.mjs` e `style.css`.

## Verificação final

Passaram: testes Python históricos (3), `npm test`, `npm run build`, `pnpm check`, `git diff --check` e o Playwright histórico nas três pesquisas em desktop e mobile, incluindo erros de rede e a restrição de acesso aos CSVs locais. No servidor atualizado, o catálogo CDL respondeu 200; as rotas do Viewer para dados históricos e as rotas `.local` de ambos os ambientes responderam 403. O teste visual histórico foi repetido após a última alteração e passou.

`npm run test:browser` segue instável fora do fluxo novo: antes da implementação, houve timeout no tooltip de `experimentos/tests/browser.cjs:47`; na repetição final, `tests/check-iteracao-2.cjs:216` falhou por `Failed to fetch`. A especificação histórica foi executada isoladamente e passou. A suíte ampla termina na primeira falha, então não há resultado final completo para os testes posteriores a ela.

## Baseline e decisões

Antes de alterar código: `npm test` e `pnpm check` passaram. `npm run test:browser` exigiu `npm ci` e, após instalar as dependências, parou em um timeout preexistente do tooltip em `experimentos/tests/browser.cjs:47`; os testes anteriores dessa suíte passaram. A aplicação foi iniciada localmente e foram salvas capturas do Viewer e do CDL. A nova tela reutiliza shell, tokens, cards, tipografia, geometria do treemap e classes de gráficos do P02; não reescreve em React.

O produto analítico pequeno é versionado para que a aplicação abra sem depender de acesso ao Drive em tempo de execução. Os CSVs grandes continuam fora do Git. A escolha conserva a origem verificável por SHA e permite reconstrução controlada sem reexecutar classificação. Não foram alterados Worker, Supabase, credenciais, armazenamento de produção ou CSVs históricos.

## Limitações e Fase 2

- O servidor local usa prefixo `/cdl/` como persona demonstrativa, não JWT/RBAC. A autenticação V4 ainda precisa envolver a leitura histórica em uma implantação futura.
- O Worker V4 ainda não expõe o contrato de estudo completo nem `TITLE-01`; o provedor local é o único ativo.
- Skills, salários, IA, inglês exigido, setor, grafo e comparabilidade histórica seguem indisponíveis na nova tela; seus módulos visuais permanecem no protótipo original e não são preenchidos com fixtures reais.
- O ranking é de títulos literais, não de cargos canônicos. Os primeiros 30 títulos por área são materializados; a interface mostra os primeiros 20.
- O catálogo Gold histórico não equivale a publicação V4. Nenhuma pesquisa foi publicada automaticamente.

Documentos operacionais: [execução](phase1-runbook.md) e [reconciliação](phase1-reconciliation.md). Não houve merge na main nem avanço de escopo para a Fase 2.
