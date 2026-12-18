# Fase 1 — execução local do CDL histórico

## Iniciar

Requisitos: Python 3.12+, Node 22+, npm. No diretório `versao4/design/prototype`:

```sh
npm ci
npm start
```

Abrir `http://127.0.0.1:3000/cdl/#/historico`. O seletor contém `2025`, `2026-07` e `2026-11`. As páginas de área são abertas pelo treemap. O Viewer continua em `/` com sua publicação anterior. O laboratório sintético permanece em `/cdl/experimentos/`.

O produto analítico pequeno e o [manifesto](../design/prototype/prototipo/historical-manifest.json) estão versionados; os CSVs originais **não** estão no Git. O navegador lê somente endpoints locais do CDL, não acessa Drive nem recebe credenciais. O servidor Python é demonstrativo: `/cdl/` define a persona local e **não é autenticação de produção**. A implantação autenticada pela V4 e o provedor V4 completo ficam para outra etapa. O endpoint de leitura local é `/cdl/api/cdl/historical/researches` e `/cdl/api/cdl/historical/study?research_id=...`; o Viewer recebe 403.

## Reproduzir os produtos a partir dos CSVs preservados

O script [`build_historical.py`](../design/prototype/prototipo/build_historical.py) lê apenas `scp_03.csv`, sem executar notebooks ou modificar arquivos de origem. Padrões neste computador:

- 2025: `Códigos Webscrapping (10).zip` na raiz; o script extrai uma **cópia** para `.local/historical/2025/`.
- Julho: `.local/historical/2026-07/scp_03.csv`, obtido do [Drive Gold julho](https://drive.google.com/file/d/1o_VmspaQ8NHMzQFNnyp68P2670JhYcjR/view) por meio de download autenticado.
- Novembro: `webscrapping/versao3/data/runs/2026-nova/analytics/scp_03.csv`.

```sh
cd versao4/design/prototype
python3 prototipo/build_historical.py --zip-2025 /caminho/para/snapshot-10.zip --july /caminho/para/julho/scp_03.csv --november /caminho/para/novembro/scp_03.csv
```

O script exige contagem e SHA-256 exatos, rejeita colunas ausentes, gera `prototipo/historical-products.json` e `prototipo/historical-manifest.json` e não cria publicação. Outros snapshots 2025 permanecem intactos. A fonte de novembro local é uma cópia preservada; a referência Drive está no manifesto. Para outro computador, baixar cada fonte pelo Drive conforme as permissões do projeto e passar os caminhos; não versionar os CSVs.

## Verificação

```sh
PYTHONPATH=versao4/agents/python python3 -m unittest versao4/agents/python/tests/test_historical.py
cd versao4/design/prototype
npm test
npm run build
npm run test:browser
```

A suíte de navegador existente apresentou um timeout no tooltip do laboratório no baseline e, na repetição final, um `Failed to fetch` em `tests/check-iteracao-2.cjs:216`. A especificação nova `tests/historical.cjs` passou isoladamente com o servidor atualizado: `P02_URL=http://127.0.0.1:3000/ node tests/historical.cjs`. As [capturas de baseline e resultado](phase1-screenshots/) cobrem desktop e mobile. A reconciliação numérica está em [phase1-reconciliation.md](phase1-reconciliation.md).
