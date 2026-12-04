# Fase 4B — Camada analítica Gold

## Estado e evidências

| Entrega | Estado | Arquivos | Evidência / limite |
|---|---|---|---|
| Inventário V3 | concluída | notebooks V3, auditoria de paridade | `scp_01/02`: população, áreas, cargo, senioridade e geografia; `scp_03/04`: competências, IA e salário; soft skills é subconjunto de `skills`; comparativo depende de edições históricas |
| Catálogo semântico | concluída | `agents/python/student_job_agent/metrics.py` | `METRICS` é a fonte Python versionada `gold-v2-v3-methodology`; a reconciliação com o registro TypeScript pertence à F4C |
| Produtos Gold | concluída | `pipeline.py`, `metrics.py` | sete produtos materializados em CSV/manifests; sem dashboards ou endpoint novo |
| Linhagem | concluída | `lineage.py` | dependências declaradas por produto, não pela ordem de escrita |
| Qualidade Gold | concluída | `quality.py` | percentuais, unicidade de linhas, unidade e quartis de salário |
| Histórico | preparado, bloqueado por dados | `metrics.py` | `historical_metrics` retorna estado explícito; nenhum histórico real foi importado |
| Homologação 4A | pendente | M7 / R2 / Supabase | M7 não aplicada; integração real Supabase/R2/Glassdoor não foi alegada |

## Inventário das análises V3

| Fonte V3 | Reprodução Gold | População / fórmula | Situação |
|---|---|---|---|
| `scp_01` | `market_overview`, `area_seniority` | observações, vagas únicas e vagas Tech; agrupamentos por área | reproduzível com Silver |
| `scp_02` | `area_seniority`, `geography`, `salary_distribution` | vagas Tech por tipo, nível, localização e salário normalizado | reproduzível apenas para salário mensal mapeado |
| `scp_03` | `skill_demand`, `ai_trends` | vagas distintas por competência/termo sobre vagas Tech com descrição | reproduzível, multirrótulo |
| `scp_04` | `skill_demand`, `salary_distribution` | recortes de skills e salário por classificação | reproduzível onde houver denominador compatível |
| soft skills | `skill_demand` | `skill_type=hard skill/soft skill`, sem inferir proficiência | reproduzível quando a aba `skills` identifica a skill |
| comparativo | `historical_metrics` | somente edições Gold metodologicamente comparáveis | bloqueado até F4E |

## Produtos, grão e denominadores

| Produto | Grão | Fonte Silver | Métricas / restrições |
|---|---|---|---|
| `market_overview` | pesquisa × métrica | observações, únicas, triagem, classificados, curadas | populações explícitas; cobertura é numerador/denominador |
| `area_seniority` | área; área × senioridade; área × tipo | curadas + classificados | contagem distinta de vaga; `unknown` explícito |
| `skill_demand` | competência × tipo × área × senioridade | curadas + skills + classificados | uma vaga pode ter múltiplas skills; não somar percentuais |
| `salary_distribution` | área × senioridade | curadas + classificados | somente `BRL/month`; quartis de valores individuais, nunca de agregados |
| `geography` | estado × cidade × modalidade; modalidade | curadas + classificados | localização efetiva; não usa UF buscada como substituto |
| `ai_trends` | área × tipo de sinal × termo | curadas + classificados + termos IA | `ai_kind=mention`; não equivale a cargo de IA |
| `historical_metrics` | edição comparável | Gold histórico futuro | estado indisponível até importação autorizada |

Cada linha Gold inclui `research_id`, `pipeline_run_id`, `criteria_version`, `metric_definition_version`; o manifesto acrescenta versão do dataset, hashes, revisão de código, checks e dependências Silver efetivamente consumidas.

## Execução local

```bash
cd versao4
PYTHONPATH=agents/python python3 -m student_job_agent.cli transform \
  --input-dir /caminho/bronze --output-dir /tmp/student-job-gold \
  --research-id UUID --criteria-snapshot /tmp/student-job-criteria/criteria_snapshot.json
```

Os CSVs e manifests são gerados em `/tmp/student-job-gold/gold`. Não use `--register`, não aplique M7 e não publique datasets para validar esta fase.

## Testes e preparação F4C

`test_gold_metrics.py` cobre denominadores, multirrótulo, agrupamentos, localização efetiva, quartis, IA e checks Gold. `test_pipeline.py` cobre o fluxo Bronze sintético → Silver → sete Gold → manifests/checks. São fixtures matemáticas controladas; não são comparação integral contra saídas históricas V3.

F4C deverá versionar o catálogo Python para um artefato compartilhado/consumível no Worker, selecionar explicitamente pesquisa/versão/publicação e preservar os schemas Gold acima. Não deve copiar fórmulas para TypeScript.
