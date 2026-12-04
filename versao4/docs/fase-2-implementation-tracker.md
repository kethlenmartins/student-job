# Fase 2 — tracker de implementação

| Entrega | Estado | Arquivos | Critério/evidência | Próximo passo / bloqueador |
|---|---|---|---|---|
| F2-01 Auth e sessão | concluída | `features/auth/*`, `app/router.tsx` | provider, login Supabase, recuperação da sessão, perfil remoto e limpeza do cache no logout | renovação de token depende do Supabase e não foi implementada no cliente |
| F2-02 Layouts/navegação | concluída | `components/layout/app-layout.tsx`, `app/router.tsx` | layouts por workspace, sidebar/drawer, deep links, 403, 404 e logout | validação manual assistida por navegador pendente |
| F2-03 Componentes | concluída para os consumidores F2 | `components/ui`, `components/feedback`, `components/layout` | Button/StatusBadge/PageHeader/ConfirmDialog e estados integrados às páginas | componentes sem consumidor permanecem para fase vertical futura |
| F2-04 T02 | concluída | `features/operations/pages.tsx` | catálogo independente, busca local, vazio/erro/loading e links de detalhe | — |
| F2-05 T03 | concluída | `features/operations/pages.tsx` | criação/configuração com RHF+Zod; não refaz criação após falha parcial | wizard visual completo será refinado na homologação UX |
| F2-06 T04 | concluída | `features/operations/pages.tsx`, `features/research/hooks.ts` | configuração, plano, preparar, iniciar e datasets; sem progresso fictício | — |
| F2-07 T10 | concluída | `features/operations/pages.tsx` | versões e metadados autorizados, sem conteúdo de dados | — |
| F2-08 T01 | concluída | `features/operations/pages.tsx` | entrada operacional com dados disponíveis e indisponibilidades explícitas | — |
| F2-09 A01 | concluída | `features/intelligence/pages.tsx` | curadoria Gold Analyst, confirmação, invalidação pós-resposta | quality checks dependem de endpoint ausente |
| F2-10 T12 | concluída | `features/operations/pages.tsx` | leitura técnica sem botões de aprovação/publicação | — |
| F2-11 A09 | concluída | `features/intelligence/pages.tsx` | download CSV Gold e estados de erro | formatos adicionais não suportados |
| F2-12 V01 | concluída | `features/viewer/pages.tsx` | rota autenticada, somente pesquisas/datasets retornados à persona viewer | sem dashboards ou métricas fictícias |
| F2-13 Arquitetura | concluída | `App.tsx`, `app/router.tsx`, `features/*` | `App.tsx` agora apenas compõe router; domínio extraído | — |
| F2-14 Homologação | parcial | `*.test.ts`, `e2e/setup.spec.ts`, scripts `check`, `test`, `build`, `test:e2e` | 11 testes unitários/API passando; TypeScript e build; Playwright configurado para 1440/1024/768/390/320 | Chromium não pôde ser baixado por falha DNS do ambiente (`cdn.playwright.dev`), portanto screenshots e axe não foram executados |
| F2-15 Documentação | concluída | este tracker, `docs/frontend-fase-1.md` | rastreabilidade de telas e componentes atualizada abaixo | — |

## Rastreabilidade desta entrega

| Tela | Rota | Template | Componentes principais | Endpoints humanos |
|---|---|---|---|---|
| T01 | `/operacao` | TPL-008 | CMP-019, CMP-027, CMP-088 | `GET /researches` |
| T02 | `/operacao/pesquisas` | TPL-008 | CMP-019, CMP-062, CMP-088 | `GET /researches` |
| T03 | `/operacao/pesquisas/nova` | TPL-010 | CMP-001, CMP-002, CMP-007, CMP-026 | `POST /researches`, `POST /configs` |
| T04 | `/operacao/pesquisas/:id` | TPL-009 | CMP-019, CMP-073, CMP-075 | configs, plan, ready, start, datasets |
| T10 | `/operacao/datasets` | TPL-008 | CMP-041, CMP-075 | `GET /researches/:id/datasets` |
| T12 | `/operacao/publicacao` | TPL-008 | CMP-075, CMP-016 | `GET /researches/:id/datasets` |
| A01 | `/inteligencia` | TPL-011 | CMP-075, CMP-077, CMP-085, CMP-095 | datasets, approve, publish |
| A09 | `/inteligencia/exportacoes` | TPL-011 | CMP-075, CMP-098 | `GET /datasets/:id/data` |
| V01 | `/pesquisa` | TPL-001 | CMP-017, CMP-075, CMP-089 | published researches/datasets/data |

## Fase 3 — endpoints necessários (não implementados)

| Necessidade | Telas | Dados | Permissões |
|---|---|---|---|
| Monitoramento de agentes/tarefas/runs | T05–T09, T11 | agentes, leases, tarefas, logs, progresso e falhas | Admin/Operator |
| Qualidade e lineage estruturados | T11, T12, A01 | regras, resultados, schema, lineage e cobertura | Admin/Operator leitura; Analyst leitura |
| Agregações Gold para indicadores | A02–A08, V02–V10 | métricas versionadas, denominadores e filtros | Analyst; Viewer somente publicação elegível |
| Histórico de exportações | A09 | auditoria de download e formatos suportados | Analyst |

## Evidências finais

- `pnpm --filter @student-job/web test`: 4 arquivos, 11 testes aprovados.
- `pnpm check`: contracts, API e web aprovados.
- `pnpm --filter @student-job/web build`: aprovado em 2026-12-03.
- Bundle de produção: JavaScript 158,44 kB gzip; CSS 3,99 kB gzip. A baseline da Fase 2 era 93,05 kB/3,35 kB. O aumento de JavaScript decorre principalmente de React Hook Form, Zod, Radix Dialog, Lucide e Playwright não entra no bundle. A divisão por rota é uma otimização recomendada antes de homologação de desempenho.
- Playwright e axe foram adicionados, mas a instalação do Chromium falhou por DNS para `cdn.playwright.dev`; não há screenshots nem resultado de axe a declarar.
