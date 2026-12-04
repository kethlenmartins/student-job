# Fase 4A — tracker de implementação

| Entrega | Estado | Arquivos | Evidência |
|---|---|---|---|
| Snapshot de critérios | concluída | `criteria.py`, CLI | XLSX preservado; JSON/schema/manifest com SHA-256 e abas ativas |
| Regras V3 | concluída inicialmente | `silver.py` | triagem, prioridade, área/tipo/nível, cidade/modalidade, salário, skills e IA |
| Integração executor | concluída | `pipeline.py`, `cli.py` | `transform --criteria-snapshot` usa regras explícitas |
| Enriquecimento distribuído | concluída com integração local pendente | `enrichment.py`, `cli.py`, `index.ts`, M7 | tarefas em lote `enrich.glassdoor`, claim compatível com capability, lease/retry/reassign, aceite atômico e resultado idempotente; testes usam agentes e R2/Supabase mockados |
| Linhagem/qualidade | concluída | `lineage.py`, `quality.py`, `pipeline.py` | DAG declarada; checks de deduplicação, triagem, enriquecimento, skills e rastreabilidade inseridos no manifesto Silver curado |
| Golden tests | concluída para regras determinísticas | `tests/test_criteria_and_silver.py`, `test_enrichment_lineage_quality.py` | fixtures cobrem V3 rule baseline; comparação de artefatos históricos não alegada |

## Execução local

```bash
cd versao4
PYTHONPATH=agents/python python3 -m student_job_agent.cli snapshot-criteria \
  --criteria-workbook ../webscrapping/versao3/criterios-2026.xlsx \
  --output-dir /tmp/student-job-criteria

PYTHONPATH=agents/python python3 -m student_job_agent.cli transform \
  --input-dir /caminho/bronze --output-dir /tmp/student-job-output \
  --research-id UUID --criteria-snapshot /tmp/student-job-criteria/criteria_snapshot.json
```

Não use `--register` nem execute coleta para validar esta subfase.

## Extensão do control plane (M7)

`20261204000000_m7_enrichment_control_plane.sql` é uma migration local, aditiva e **não foi aplicada remotamente**. Ela preserva `claim_collect_task` para agentes antigos e adiciona:

- `claim_agent_task`, que reserva apenas `collect.glassdoor` para agentes com `collect` e `enrich.glassdoor` para agentes com `enrich`;
- `plan_enrichment_tasks`, que materializa lotes determinísticos de 1 a 100 vagas a partir de uma versão Silver e ignora descrições já válidas ou resultados aceitos;
- `enrichment_results`, com chave única por `research_id`, versão Silver e `job_id`, impedindo que resultado atrasado substitua o primeiro resultado aceito;
- `accept_enrichment_result`, que valida lease, tentativa, versão Silver, lote completo e jobs distintos antes de aceitar o artefato. Um resultado `retryable` devolve a tarefa à fila sem gravar um resultado vencedor.

O endpoint humano `POST /api/v1/researches/:id/enrichment/plan` exige Admin/Operator e recebe `silver_version_id`, `criteria_version`, `jobs` e `batch_size`. O Worker reaproveita a mesma execução de enriquecimento para a mesma versão Silver e critérios; a chave idempotente do lote impede duplicação. O endpoint de agente `POST /api/v1/agents/enrichment-results` exige a capability `enrich`, grava o payload sem token em R2 e chama a RPC de aceite.

O agente anuncia capabilities com `--capabilities` (padrão `collect,enrich`), identifica o discriminante da tarefa e despacha para coleta ou enriquecimento. Para teste seguro, `--enrichment-mock-file` recebe um JSON `URL -> descrição`; sem esse adapter o enriquecimento retorna erro recuperável e não inicia scraping.

## Execução local segura do enriquecimento

1. Aplique M1–M7 somente em um Supabase local descartável.
2. Registre uma versão Silver e faça `POST /api/v1/researches/:id/enrichment/plan` com jobs da versão Silver, URLs e a versão do snapshot de critérios.
3. Execute o agente com `--capabilities collect,enrich run --enrichment-mock-file /tmp/descriptions.json`.
4. A consolidação usa `merge_descriptions` antes de classificação/competências: mantém descrição pré-existente, aceita somente resultados vencedores e marca o estado de enriquecimento.

## Evidências e limitação de integração

O cenário sintético em `test_two_agents_retry_and_deterministic_silver_consolidation` cobre dois agentes, falha temporária, reatribuição, descrições preservadas e consolidação determinística. Os testes não sobem Supabase nem R2 e, portanto, não constituem integração real desses serviços. Também não executam o navegador/Glassdoor. Os golden tests de critérios continuam sendo fixtures determinísticas das regras V3; não comparam saídas históricas completas da V3.

## Resultado da validação integrada

O cenário sintético cobre Bronze → deduplicação → triagem → classificação → Silver → quality checks e plano de enriquecimento → falha temporária → retry → reatribuição → consolidação idempotente. A integração do control plane foi implementada em código e migration local; a execução contra Supabase/R2 permanece pendente de ambiente local configurado, sem alegação de integração remota.
