# Homologação automatizada do CDL histórico

O workflow [CDL historical CI](../../.github/workflows/cdl-historical-ci.yml) roda no Ubuntu em push das branches `feat/cdl-real-data-integration` e `feat/cdl-beta-deployment`, em pull requests que alterem o código relevante e manualmente por `workflow_dispatch`. Não executa deploy nem altera a publicação vigente.

Etapas: Node 22, Python 3.12, `npm ci`, `pnpm install --frozen-lockfile`, 19 testes Python, `npm test`, build do protótipo, `pnpm check`, instalação do Chromium com dependências do sistema e `npm run test:browser`. O último comando escolhe uma porta local, inicia o servidor Python com estado temporário, executa `tests/historical.cjs` nas três pesquisas em desktop/mobile e percorre os demais testes de regressão. Continua após uma falha para registrar o resultado das especificações seguintes; retorna código de erro ao final se qualquer especificação falhar.

A suíte usa `prototipo/historical-products.json` versionado. Não roda `build_historical.py` no CI e não precisa dos CSVs históricos, ZIPs privados nem credenciais Drive. O estado operacional é criado em diretório temporário. Em falha, o workflow envia `browser-suite.log`, capturas e traces Playwright como artefato `cdl-playwright-<run_id>` por 14 dias. Os traces são abertos com `npx playwright show-trace arquivo.zip`. Logs completos também ficam na execução Actions.

A execução local neste sandbox continua bloqueada por `listen EPERM 127.0.0.1` antes do Playwright, portanto não equivale à homologação no runner Ubuntu. Após publicar o workflow, verificar o status do job `historical` na branch e investigar qualquer asserção real reprovada antes de declarar a beta pronta.
