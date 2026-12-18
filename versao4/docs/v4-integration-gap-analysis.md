# Lacunas entre CDL/Viewer e infraestrutura V4

Base: [`apps/api/src/index.ts`](../apps/api/src/index.ts), [contratos](../packages/contracts/src/index.ts), [migrations](../infra/supabase/migrations/), [`metrics.py`](../agents/python/student_job_agent/metrics.py), [ADR 0001](adr/0001-v4-boundaries.md), [ADR 0002](adr/0002-armazenamento-google-drive.md). Auditoria de código e artefatos, sem consulta ao banco implantado: existência de rota/tabela não prova que as três pesquisas foram importadas ou publicadas.

| Requisito do protótipo | V4 hoje | Ação proposta |
| --- | --- | --- |
| Identidade e separação Viewer/CDL | Worker valida JWT Supabase e perfil `admin/operator/analyst/viewer`; protótipo infere persona por `/cdl/` em `server.py` | **Reutilizar** autenticação/RBAC V4; adaptar navegação e requisições. Prefixo visual não concede acesso |
| Catálogo, versões e publicação | `researches`, `dataset_versions`, `dataset_lineage`, `quality_checks`, `approvals`, `publications`, `audit_events`; rotas de listagem/approve/publish | **Reutilizar/adaptar** catálogo. Importação histórica precisa registrar snapshot, hash, período, método e estado `unpublished`; não publicar no registro |
| Métricas agregadas | `analytics/metrics`, `versions`, `query`, `export`; `AnalyticPoint` tem valor, unidade, denominador e status | **Adaptar** materialização e consulta a todos os indicadores do protótipo. `query` atualmente busca um objeto CSV por manifesto e devolve `comparability_status:"not_comparable"` fixo; não calcula séries nem grafo |
| Bancada Silver, curadoria e qualidade | Migrations têm checagens por dataset e aprovação de Gold; não há entidades de decisão por título/termo/vaga ou endpoints de Silver paginada | **Criar** modelo de revisão versionado e endpoints CDL; preservar vínculo com registro de origem e invalidação de aprovação após edição |
| Knowledge Graph | Não há contrato de nó/aresta ou endpoint; `grafo/data.js` gera pesos ilustrativos | **Criar** projeção de coocorrência de versão Gold validada e taxonomia aprovada, com contagem/proveniência e alternativa tabular |
| Séries históricas e comparabilidade | `metrics.py:historical_metrics()` devolve indisponível; `history.js` tem regras locais para 2025 × julho; V4 não materializa gates por par de versões | **Adaptar** catálogo de métricas e registrar decisões de comparabilidade por indicador/versão; nunca inferir continuidade da série |
| Salário | `metrics.py:salary_distribution` exige `BRL/month` numérico; CSVs históricos guardam faixa/sentinela; novembro Gold tem 100% salário ausente | **Manter indisponível/parcial** conforme edição, ou aprovar metodologia específica antes de exibir agregado novo. Referência externa continua separada |
| Filtros/cross tabs | `MetricDefinition.filters` limita filtros aceitos; CSVs de `scp_*` perderam URL e algumas dimensões | **Adaptar** apenas combinações materializadas e sustentadas por dados; informar indisponibilidade de setor, inglês exigido, faixa mensal e IDs de cargo aprovados |
| Exportação | `analytics/export` retorna métricas; `/datasets/:id/data` retorna CSV Gold bruto sob `canReadGold` | **Adaptar** exportação com contexto completo e autorização por operação. Viewer deve receber somente agregado publicado, nunca Silver ou Gold bruto |
| Ingestão histórica | Worker registra datasets com manifesto R2 e `pipeline_run`; agentes escrevem via R2; fluxo supõe execução V4 | **Criar** importação administrativa de artefatos preservados, sem executar notebooks/coletas e sem simular execução. Registrar proveniência, hashes e tipo de origem |
| Armazenamento | `Env.ARTIFACTS?: R2Bucket`, `manifest_key`, `objects[].key` e prefixo `research/{id}/gold/`; ADR 0002 decide Drive central, migração não implementada | **Reconciliar antes de integrar**: substituir/abstrair acesso a bytes por referência de objeto autorizada e imutável; manter Postgres como controle. Não mudar credenciais nesta fase |

## Riscos concretos do código atual

1. `app.js` e `studio.js` importam fixtures diretamente; trocar somente `/api/publication/current` deixa perfis, grafo, laboratório e bancada sintéticos.
2. `server.py` persiste `work`/histórico em JSON de processo e usa `LOCK` local; não fornece autenticação, trilha multiusuário ou integridade de edição concorrente. O estado não pode migrar como registro oficial.
3. O Worker consulta o primeiro `objects[0]` do manifesto e carrega CSV inteiro via `object.text()` em `analytics/query`. Isso não escala para Silver/Gold de dezenas de MB e não suporta paginação ou agregações arbitrárias; usar produtos agregados/materializados e consultas limitadas.
4. `AnalyticsPoint` não inclui numerador, embora os CSVs V4 possam trazê-lo. `comparability_status` fica fixo em `not_comparable`; `valid_sample_size` cai para denominador quando ausente. Essas semânticas precisam ser corrigidas antes de qualquer série pública.
5. `scp_02/03` perderam URL/ID de origem. A bancada não pode prometer navegação bidirecional Silver ↔ Gold histórica sem tabela de correspondência verificável. A ausência deve permanecer explícita.
6. A migration de dataset registra status e versões, mas não há importador de legado nem contrato para `snapshot-01/Paulo/10` ou decisões metodológicas. O [acervo 2025](https://drive.google.com/file/d/1uhCd_1NObYMtVjssYFq0B6kP2BTXCX5e/view) recomenda snapshot-10, sem declará-lo publicação oficial.

## Reutilizar, adaptar, substituir, remover

**Reutilizar:** JWT/perfis/RBAC, catálogos e RPCs de aprovação/publicação, checks, audit log, `MetricDefinition/AnalyticPoint`, agregadores Python com denominador explícito, layout/tokens/renderizadores do protótipo.

**Adaptar:** contrato de armazenamento, importação legada, métricas e filtros, paginação, status de comparabilidade, cliente HTTP, exportação e estados de falha. **Substituir na integração:** `server.py` e `snapshots.mjs` como backend operacional; fixtures em telas ligadas a pesquisas reais. **Remover apenas após paridade verificada:** chamadas e geração sintética do caminho de produção. Preservar dados sintéticos no laboratório identificado como demonstração, sem cruzamento com séries reais.

ADR 0002 é uma decisão de destino, não implementação concluída. O caminho de migração deve escolher como garantir hash, objeto imutável, escopo privado, leitura pelo Worker e rollback para artefatos já em R2. A API deve apontar para uma identidade lógica de artefato; `key` R2/ID Drive fica interno ao provedor. A mudança de armazenamento é uma etapa separada e não exige trocar o frontend visual.
