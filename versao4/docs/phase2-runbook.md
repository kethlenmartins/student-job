# Fase 2 — execução e regeneração local

Requisitos e caminhos das três Gold: [runbook da Fase 1](phase1-runbook.md). Na raiz do repositório:

```sh
python3 versao4/design/prototype/prototipo/build_skill_catalog.py
cd versao4/design/prototype
python3 prototipo/build_historical.py
npm start
```

Abra `http://127.0.0.1:3000/cdl/#/historico` e selecione 2025, 2026-07 ou 2026-11. Use filtros de área, senioridade, título exato, categoria e IA. Os links da tabela abrem detalhes dos títulos mais frequentes; títulos com pouca ocorrência também podem ser consultados pelo campo de busca. O Viewer em `/` não recebe esses dados. O script rejeita mudança de hash/contagem das Golds e divergência entre cabeçalho e catálogo. Não reexecuta classificação nem altera CSVs.

Verificação:

```sh
PYTHONPATH=versao4/agents/python python3 -m unittest discover -s versao4/agents/python/tests
cd versao4/design/prototype
node tests/historical-skills.test.mjs
npm test
npm run build
npm run test:browser
cd ../..
pnpm check
```

A última linha deve ser executada em `versao4/`. Para gerar as seis capturas após iniciar o servidor, execute `PHASE2_SCREENSHOTS=../../docs/phase2-screenshots P02_URL=http://127.0.0.1:3000/ node tests/historical.cjs` em `versao4/design/prototype`. A suíte de navegador requer que o ambiente permita abrir `127.0.0.1`; neste ambiente restrito o servidor falhou com `EPERM` antes do Playwright. Não trate essa falha como aprovação visual. As capturas desktop/mobile devem ser geradas somente após abrir a aplicação real e validar os três estudos.
