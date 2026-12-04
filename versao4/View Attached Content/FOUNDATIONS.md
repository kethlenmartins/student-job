# Student Job — etapa 01

Página interna de demonstração de foundations; não é uma rota de produto nem um dashboard.

## Entrega

- Tokens CSS de cores primitivas e semânticas, tipografia, espaçamento, raios, densidade e foco.
- Manrope e Space Mono por Google Fonts, com fallback local.
- Paleta copiável, busca de seções, navegação por âncoras, exemplos tipográficos, seletor de densidade e grids ilustrativos.
- Contrastes calculados pela fórmula de luminância relativa WCAG. Purple sobre coral (4,22:1) não atende AA para texto normal. Nenhuma alteração à paleta institucional.
- Componentes locais `Text`, `Control` e `Section`, usados como base da demonstração. Não representam a implementação dos CMP-001–100.
- Ícones Lucide. Nenhum logotipo institucional inventado.

## Arquivos

`src/App.tsx`, `src/index.css`, `src/components/FoundationUI.tsx`, `src/design-system/tokens.ts`, `package.json`, `pnpm-lock.yaml`, `FOUNDATIONS.md`.

## Verificação executada

- `pnpm exec oxfmt src/App.tsx src/components/FoundationUI.tsx src/design-system/tokens.ts src/index.css`
- `pnpm build`
- `pnpm exec tsc --noEmit`
- Cálculo independente de seis pares de contraste com Node.js.

## Limitações e pendências

- Sem validação visual no navegador, teste E2E, axe, Storybook ou homologação WCAG integral.
- Breakpoints responsivos implementados; prévias de 1440, 768, 390 e 320 px são composições ilustrativas limitadas à área disponível, não emulação de viewport nem evidência de testes nessas resoluções.
- Revisão institucional da marca e autorização de Azurio/Platypi pendentes. Não foram utilizadas.
- Não há biblioteca shadcn/ui pré-existente; não foi instalada nesta etapa de foundations.
- Sem backend, autenticação, publicação, métricas de pesquisa ou serviços reais.
- Copiar requer permissão de clipboard do navegador; falhas recebem aviso.
- Etapas 02–05 e as 33 telas de produto não foram iniciadas, conforme a orientação de não avançar automaticamente.

## Etapas 00–05 integradas

A biblioteca interna agora possui um portal navegável por hash (`#stage-00` a `#stage-05`):

- **00 — Contexto:** contratos permanentes, workspaces Viewer/CDL/Técnico, segurança e cobertura.
- **01 — Foundations:** página original preservada com tokens, tipografia, espaçamento, densidade, grid e acessibilidade.
- **02 — Primitivos e navegação:** registro CMP-001–026, estados de controles, loading, disabled, navegação ativa e demos de PublicLayout, AnalystLayout e TechnicalLayout.
- **03 — Dados e filtros:** registro CMP-027–051, 13 VIZ, filtros globais/locais, Top N, unidade, gráfico/tabela, zero, ausência, amostra insuficiente e comparação inválida.
- **04 — Domínio e feedback:** registro CMP-052–100, agente online sem aceitar tarefas, seis slots dinâmicos, tarefa retryable, DAG, qualidade bloqueante, candidata impedida de publicar e seis estados de feedback.
- **05 — Templates:** TPL-001–014 com previews responsivos, aplicações V/A/T e slots compartilhados.

### Arquivos adicionais

- `src/App.tsx` — shell integrado e navegação 00–05.
- `src/pages/FoundationsPage.tsx` — página da etapa 01 preservada.
- `src/pages/CatalogPage.tsx` — páginas das etapas 00, 02, 03, 04 e 05.
- `src/components/CatalogPieces.tsx` — demonstrações interativas e composições.
- `src/catalogs/library.ts` — fonte local de IDs CMP, VIZ e TPL.

### Verificação desta expansão

- `pnpm exec oxfmt` nos arquivos alterados.
- `pnpm exec tsc --noEmit`.
- `pnpm build`.
- Busca estática nos arquivos produzidos para controles HTML brutos, estilos inline e tokens de cor manuais em JSX/TSX: nenhuma ocorrência.
- Contagem do catálogo: 100 componentes, 13 visualizações e 14 templates.

### Limitações mantidas

- É uma biblioteca/protótipo de referência, não implementação de backend nem execução das 33 telas finais.
- Componentes são demonstrados por contratos visuais e exemplos representativos; não há dependências shadcn/Radix, Recharts ou ECharts instaladas no projeto.
- Não há Storybook, Vitest, Testing Library, axe ou Playwright configurados. A verificação visual em browser não foi executada.
- O build emite aviso não bloqueante de bundle acima de 500 kB; o app compila com sucesso. Divisão por rota pode ser aplicada quando houver rotas de produto reais.
- Nenhum dado, permissão, endpoint, credencial ou fluxo de publicação real foi criado.
