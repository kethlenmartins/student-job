# Fase 4 — tracker de implementação

| ID | Tela/entrega | Estado | Evidência e bloqueador |
|---|---|---|---|
| F4-00 | baseline | em andamento | F2/F3 preservadas; Chromium ainda indisponível por DNS |
| F4-01 | auditoria metodológica | concluída | matriz abaixo baseada em `pipeline.py` e contratos v1 |
| F4-02 | camada semântica | concluída | `student_job_agent/metrics.py` e contratos compartilhados |
| F4-03 | produtos Gold | parcial | pipeline materializa market_overview, area_seniority, geography e skill_demand; salário/IA/histórico sem fonte válida |
| F4-05 | API analítica | implementada com homologação pendente | `GET /api/v1/analytics/metrics` e `GET /api/v1/analytics/query` | allowlist explícita, somente Gold; CSV Gold agregado lido no Worker |
| F4-08–14 | A02/A03/A04/A06 | implementadas com homologação pendente | rotas analíticas e `ChartCard` | consulta somente a produtos Gold existentes |
| F4-08 | A01 visão geral | implementada com homologação pendente | métrica MKT-01 e curadoria Gold coexistem | demais cards dependem de produtos ainda ausentes |
| F4-12 | A05 salários | bloqueada por decisão metodológica | rota com estado explícito | faltam unidade normalizada e limiar de amostra |
| F4-14 | A07 IA | bloqueada por transformação | rota com estado explícito | `gold.ai_trends` não é produzido |
| F4-15 | A08 histórico | bloqueada por dados | rota com estado explícito | não há Gold histórico validado/comparável |

## Contratos e autorização

- `MetricDefinition`, `AnalyticPoint` e `AnalyticQueryResult` foram adicionados a `@student-job/contracts`.
- Analyst consulta versões Gold elegíveis; Viewer exige versão publicada. Admin/Operator não recebem acesso analítico pela API.
- A consulta exige `metric_id` e `research_id`, escolhe apenas produto Gold correspondente e não aceita SQL, nomes de tabela arbitrários ou arquivos Bronze/Silver.
- Filtros analíticos adicionais só serão habilitados quando houver produto Gold com granularidade compatível; não há filtros decorativos nesta entrega.

## Matriz metodológica atual

| Métrica | Fonte Gold | Fórmula/população | Estado | Limitação |
|---|---|---|---|---|
| MKT-01 | market_overview | vagas Tech curadas | disponível | triagem rules v1 |
| AREA-01/02/03 | area_seniority | vagas Tech por área/senioridade | disponível | senioridade hoje é `unknown` |
| SKL-01/02 | skill_demand | vagas Tech com menção / Tech | disponível | menções, não proficiência |
| GEO-01/02 | geography | vagas Tech por UF/modalidade | disponível com ressalva | UF é de busca, não localização efetiva; modalidade unknown |
| MKT-02/03 | market_overview | cobertura descrição/salário | dependente de transformação | salary canônico ainda não é preenchido |
| SAL-01/02 | salary_distribution | quantis de salários comparáveis | bloqueada por decisão metodológica | não há normalização/unidade nem limiar de amostra aprovado |
| AI-01/02 | ai_trends | critério IA / população elegível | dependente de transformação | regras existentes detectam skills IA, mas produto separado não é materializado |
| HIST-01/02/03 | historical_metrics | comparação entre edições comparáveis | bloqueada por dados | históricos Gold validados inexistentes |
