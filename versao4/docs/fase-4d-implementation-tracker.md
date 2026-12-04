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

## Contexto e limites

As telas sempre obtêm uma versão Gold autorizada por produto antes de consultar; não reutilizam a versão de outro produto e não escolhem a mais recente sem contexto. Barras CSS e tabela acessível são alternativas reais sem adicionar biblioteca de gráficos. Filtros avançados, heatmap, histogramas e boxplots exigem controles de consulta que a API atual ainda não expõe ao frontend; não foram simulados.

## Validação

`pnpm check`, 11 testes frontend, build e `git diff --check` passaram. Build inicial: 97,50 kB gzip; chunk analítico: 1,93 kB gzip. Não houve screenshot/Playwright/axe porque Chromium continua indisponível. Homologação real de Supabase/R2/M7 permanece pendente.
