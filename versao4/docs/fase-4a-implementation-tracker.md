# Fase 4A — tracker de implementação

| Entrega | Estado | Arquivos | Evidência |
|---|---|---|---|
| Snapshot de critérios | concluída | `criteria.py`, CLI | XLSX preservado; JSON/schema/manifest com SHA-256 e abas ativas |
| Regras V3 | concluída inicialmente | `silver.py` | triagem, prioridade, área/tipo/nível, cidade/modalidade, salário, skills e IA |
| Integração executor | concluída | `pipeline.py`, `cli.py` | `transform --criteria-snapshot` usa regras explícitas |
| Enriquecimento distribuído | parcial | `enrichment.py` | plano estável por research/job, retry, retomada, consolidação idempotente e mock fetch; falta materialização de tarefas `enrich.*` no control plane pois `claim_collect_task` atual seleciona apenas `collect.glassdoor` |
| Linhagem/qualidade | concluída | `lineage.py`, `quality.py`, `pipeline.py` | DAG declarada e checks estruturais inseridos no manifesto Silver curado |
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

## Resultado da validação integrada

O cenário sintético cobre Bronze → deduplicação → triagem → classificação → Silver → quality checks e, isoladamente, plano de enriquecimento → falha temporária → retry → consolidação idempotente. A conexão deste plano à fila remota ainda é bloqueada por contrato: as tarefas atuais não carregam `job_id`/dataset Silver e a RPC de claim restringe o tipo a `collect.glassdoor`. A correção exige migration/RPC/API compatíveis; não foi simulada como concluída.
