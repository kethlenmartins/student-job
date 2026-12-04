# Fase 3 — tracker de implementação

| ID | Tela | Estado | Dados/contratos | Evidência e bloqueadores |
|---|---|---|---|---|
| F3-00 | baseline e desempenho | concluída com homologação pendente | tracker F2, build, Playwright | Chromium continua indisponível por DNS; React.lazy aplicado por workspace/rota |
| F3-01 | contratos operacionais | concluída | `OperationalAgent`, `OperationalTask`, `TaskAttempt`, `PipelineRun`, `OperationalSummary`, `DatasetDetail`, `AuditEvent` | aditivos compatíveis com agentes existentes |
| F3-02 | T05/T06 agentes | implementada com homologação pendente | `/agents`, `/agents/:id`, `/agents/:id/tasks` | leitura Admin/Operator, sem tokens; conectividade derivada de heartbeat |
| F3-03 | T07/T08 tarefas | implementada com homologação pendente | `/tasks`, detalhe e tentativas | paginação por offset; sem mutações inseguras |
| F3-04 | T01/T04 monitoramento | implementada com homologação pendente | `/operations/summary` | métricas somente de tabelas persistidas; sem ETA/throughput inventado |
| F3-05 | T09 pipeline | implementada com homologação pendente | `/pipeline-runs` | sem editor de pipeline |
| F3-06 | T10 datasets/linhagem | implementada com homologação pendente | `/datasets/:id` | manifestos/URLs privadas não expostos |
| F3-07 | T11 qualidade | implementada com homologação pendente | `/quality-checks` | somente registros reais |
| F3-08 | T12 publicação | implementada com homologação pendente | tela técnica + `/publications` | histórico de Gold publicado/substituído; leitura técnica, M5 preservada |
| F3-09 | T13 auditoria | implementada com homologação pendente | `/audit-events` | metadados sensíveis redigidos |
| F3-10 | T14 configurações | parcialmente implementada | estado explícito de indisponibilidade | política de parâmetros globais/usuários não definida; não foram criadas mutações |

## M6 local

`infra/supabase/migrations/20261203000000_m6_operational_read_indexes.sql` adiciona somente índices de leitura para as consultas humanas. Não foi aplicada remotamente. Para aplicar com segurança: execute primeiro em Supabase local, valide `pnpm check` e as consultas sob perfis Admin/Operator, faça backup/registro da versão da base e então solicite autorização explícita antes de qualquer ambiente remoto.

## Segurança e autorização verificada em código

- Todos os novos endpoints operacionais exigem Admin/Operator (`canIngest`).
- Analyst e Viewer recebem 403 em agentes, tarefas, runs, qualidade operacional, linhagem e auditoria.
- A rota de publicação permanece somente leitura para Gestão Técnica; nenhum endpoint novo aprova ou publica.
- Tokens de agentes, hashes de lease, URLs de R2 e metadados com nomes sensíveis são omitidos/redigidos.

## Evidências finais

- `pnpm check`: contratos, API e frontend aprovados.
- `pnpm --filter @student-job/web test`: 11 testes em 4 arquivos aprovados.
- `pnpm --filter @student-job/web build`: aprovado; o chunk inicial passou de 158,44 kB gzip (F2) para 97,05 kB gzip. O total distribuído permanece maior porque páginas operacionais, CDL e Viewer são carregadas sob demanda. Chunks de rota: operações 38,70 kB, CDL 14,66 kB e monitoramento 2,25 kB gzip, além de dependências compartilhadas.
- Playwright permanece configurado, mas o download de Chromium não foi possível por falha DNS em `cdn.playwright.dev`; screenshots e axe continuam pendentes, sem alegação de homologação visual.
