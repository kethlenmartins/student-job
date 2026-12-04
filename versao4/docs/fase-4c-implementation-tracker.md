# Fase 4C — API analítica

## Implementado

- Catálogo TypeScript versionado em `packages/contracts/src/analytics-catalog.ts`, derivado metodologicamente de `agents/python/student_job_agent/metrics.py`; o Worker importa o catálogo compartilhado e não mantém definições locais.
- `GET /api/v1/analytics/metrics` lista métricas permitidas.
- `GET /api/v1/analytics/versions?research_id=` lista versões Gold autorizadas; Viewer recebe somente publicadas, Analyst recebe candidatas autorizadas.
- `GET /api/v1/analytics/query` exige `metric_id`, `research_id` e `dataset_version_id`. Não seleciona a Gold mais recente. Rejeita produto incompatível, versão de outra pesquisa, versão não autorizada e filtros não previstos no catálogo.
- `GET /api/v1/analytics/export` usa exatamente a mesma consulta/autorização e serializa CSV com contexto, escaping RFC-compatível e prefixo anti-formula injection.
- A resposta preserva versão Gold, publicação, execução, dimensões, denominador, cobertura, status e `null` distinto de zero.
- O consumidor existente passou a selecionar uma versão autorizada antes da consulta. Não foram criados dashboards.

## Filtros e produtos

Os filtros aceitos são os campos `filters` do catálogo: área/senioridade para área e salário; skill/tipo/área/senioridade para competências; estado/cidade/modalidade para geografia; área/tipo de sinal/termo para IA. Consultas não recalculam agregações no Worker; apenas filtram linhas do produto Gold selecionado. Histórico permanece explicitamente indisponível até F4E.

## Geração e verificação do catálogo

`metrics.py` é a fonte metodológica única. Execute `pnpm analytics:catalog` para regenerar `packages/contracts/src/analytics-catalog.ts`; execute `pnpm analytics:catalog:check` em CI/local para rejeitar divergência. O teste Python `test_typescript_catalog_is_generated_from_python` também compara o artefato integralmente.

## Preparação A01–A09

| Tela | Produto/métricas | Filtros reais | Visualização possível | Limitação |
|---|---|---|---|---|
| A01 | market overview | nenhum | cards | composição fica para 4D |
| A02 | todos os produtos selecionáveis | catálogo por métrica | tabela/gráfico | sem cruzamentos fora do Gold |
| A03 | AREA-01–03 | área, senioridade | barras/grupos | somente grãos existentes |
| A04 | SKL-01–02 | skill, tipo, área, senioridade | ranking/heatmap | skills multirrótulo |
| A05 | SAL-01–02 | área, senioridade | boxplot/histograma | somente BRL/mês válido |
| A06 | GEO-01–02 | estado, cidade, modalidade | mapa/tabela | localização desconhecida explícita |
| A07 | AI-01–02 | área, tipo de sinal, termo | barras | somente menção V3 |
| A08 | HIST-* | nenhum | indisponível | depende da F4E |
| A09 | qualquer métrica autorizada | mesmos da consulta | CSV | PDF/XLSX fora de escopo |

## Segurança e limites

O Worker confere pesquisa, dataset, nome do produto, papel e status da versão antes de ler R2. Não aceita SQL, caminhos R2 ou nomes de datasets enviados pelo cliente. A exportação contextualizada ainda depende do endpoint de download Gold da Fase 2; uma rota dedicada de CSV analítico requer testes de Worker/R2 locais e fica pendente.

## Validação

`pnpm analytics:catalog:check`, `pnpm check`, 11 testes Vitest, 12 testes Python, build e `git diff --check` passaram. Não houve teste de integração real do Worker, Supabase ou R2: o ambiente não possui banco/worker local. Permanecem pendentes a homologação M7 e integrações reais da Fase 4A. Os testes de Worker com mocks continuam pendentes por não haver harness Worker pré-existente; os testes atuais cobrem catálogo e produtos Gold diretamente.
