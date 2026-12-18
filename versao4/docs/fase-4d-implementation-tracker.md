# Fase 4D — Dashboards CDL

| Tela | Métrica/Gold | Endpoint | Componentes/VIZ | Estado |
|---|---|---|---|---|
| A01 | panorama e curadoria | versões/datasets existentes | MetricCard, curadoria | parcial: cards existentes, composição ampla depende de versões Gold reais |
| A02 | métrica Gold selecionável | metrics, versions, query | seletor pesquisa/métrica, tabela, barras | implementada localmente |
| A03 | AREA-01 / area_seniority | query explícita | MetricCard, barras, tabela | implementada localmente |
| A04 | SKL-01 / skill_demand | query explícita | MetricCard, barras, tabela | implementada localmente; heatmap depende de seleção de dois eixos na API |
| A05 | SAL-01 / salary_distribution | query explícita | MetricCard, barras, tabela | implementada localmente; boxplot/histograma não são inferidos de quartis |
| A06 | GEO-01 / geography | query explícita | ranking, tabela | implementada localmente; mapa bloqueado sem geometria licenciada |
| A07 | AI-01 / ai_trends | query explícita | ranking, tabela | implementada localmente, limitado a menções V3 |
| A08 | historical_metrics | query explícita | estado de indisponibilidade | parcial por ausência de histórico Gold validado |
| A09 | CSV Gold e exportação analítica | analytics/export | download existente | parcial: endpoint integrado na API, seletor contextual dedicado fica pendente |

## Conclusão complementar — contexto e filtros

- P0 resolvido: não há mais `find()` usado como escolha de versão nas telas analíticas. O usuário seleciona execução quando há múltiplas e versão quando há múltiplas candidatas do mesmo produto; seleção automática ocorre apenas para única opção e nunca atravessa produtos.
- A associação métrica → produto vem de `dataset_name` do catálogo compartilhado retornado pela API, não de mapa manual do frontend.
- O Explorador exibe o primeiro filtro que o catálogo/API suporta, inclui esse filtro na chave TanStack Query, permite limpá-lo e o encaminha para consulta/exportação.
- A exportação contextualizada está disponível diretamente nas telas analíticas e usa `GET /api/v1/analytics/export`; não gera CSV no navegador.

## Contexto e limites

As telas sempre obtêm uma versão Gold autorizada por produto antes de consultar; não reutilizam a versão de outro produto e não escolhem a mais recente sem contexto. Barras CSS e tabela acessível são alternativas reais sem adicionar biblioteca de gráficos. Filtros avançados, heatmap, histogramas e boxplots exigem controles de consulta que a API atual ainda não expõe ao frontend; não foram simulados.

## Validação

`pnpm check`, 11 testes frontend, 12 Python, verificação do catálogo, build e `git diff --check` passaram. Build inicial: 97,51 kB gzip; chunk analítico: 2,37 kB gzip. Não houve screenshot/Playwright/axe porque Chromium continua indisponível. Homologação real de Supabase/R2/M7 permanece pendente. A cobertura unitária específica de contexto múltiplo/filtros/exportação continua uma pendência de homologação frontend: a infraestrutura Vitest atual não possui mocks de hooks/API analítica.
# Onboarding e executor distribuído — continuação

| Entrega | Estado | Evidência | Pendência |
|---|---|---|---|
| Lease renewal fenced | Implementado localmente | M8 cria `renew_agent_task_lease(attempt, agent, token)` e Worker encaminha identidade autenticada | Aplicar M8 apenas em banco local descartável e validar atomicidade PostgreSQL |
| Heartbeat/supervisor | Parcial | CLI separa heartbeat periódico, claim e renewal por tentativa; `run` usa pool concorrente | Interrupção de tarefa de enrichment após perda de lease e teste end-to-end com relógio controlado |
| Concorrência segura | Parcial | Pool limita slots; coleta limita um slot por serviço por compartilhar perfil persistente Chrome | Concorrência total multi-slot depende de perfis isolados autenticados |
| Rotação/revogação | Implementado em código local | API Admin/Operator; RPC transacional M8; auditoria sem segredos; revogação reabre tentativas | Homologar M8 localmente; endpoints dependem da migration |
| T05/T06 | Parcial | T05 provisiona; T06 rotaciona/revoga e apresenta token novo uma vez | Testes de componente/API e QA Playwright |
| Dois executores sintéticos | Pendente | Unit tests de slots e renewal | Cenário multi-executor completo contra control plane simulado/local |
