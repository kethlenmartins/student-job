# Frontend — Fase 1

## Política de workspaces

`/operacao` é reservado a Admin/Operator; `/inteligencia`, ao Analista CDL; e
`/pesquisa`, ao Viewer autenticado. O frontend apenas orienta a navegação: a
API continua sendo a autoridade de autorização. T12 permanece uma visão técnica
de acompanhamento; a aprovação/publicação passa a ser apresentada no CDL,
conforme a migration M5. Nenhuma tela T11/T12 completa foi criada nesta fase.

## Componentes implementados

| ID | Componente | Caminho | Base | Uso atual |
|---|---|---|---|---|
| CMP-001 | Button | `components/ui/button.tsx` | CVA + HTML | foundation, pronto para migração gradual |
| CMP-016 | StatusBadge | `components/ui/status-badge.tsx` | HTML | foundation |
| CMP-019 | PageHeader | `components/layout/page-header.tsx` | React | foundation |
| CMP-086–089,091–092 | Estados de feedback | `components/feedback/states.tsx` | React | foundation |

Inputs, textarea e badges legados permanecem no fluxo existente para evitar
regressão. CMP-002, 003, 007, 011, 013–015 e 094–095 são a próxima entrega de
primitives, com consumidores migrados no mesmo PR.

## Tokens e infraestrutura

`design-system/tokens.css` concentra cores, tipografia, escala de espaços,
raios, foco, semântica e cores de gráficos. Manrope é a fonte principal e
Space Mono é complementar. Títulos usam fallback Manrope até validação de
Azurio/Platypi. Purple sobre Coral não é usado para texto normal.

React Router é montado em `main.tsx`; a aplicação redireciona o perfil ao
workspace permitido. O cliente HTTP foi extraído para `services/api/client.ts`.
Vitest e Testing Library foram configurados para caracterização progressiva.
