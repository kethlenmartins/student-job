# Figma Design Master Prompt V1

Use os documentos 03–06 como contexto obrigatório e os contratos 01–02 como autoridade técnica. Gere design de alta fidelidade para Student Job, Estudo de Carreiras em Tecnologia do Inteli. Não invente dados, endpoints, funcionalidades, permissões ou métricas. Use fixtures claramente marcadas. Referências de linguagem editorial: https://pesquisa.codigofonte.com.br/2026 ; https://brasscom.org.br/pdfs/monitor-de-empregos-e-salarios-agosto-de-2026/ ; https://www.inteli.edu.br/ . Não copie layouts ou marcas de terceiros.

Crie primeiro Foundations e componentes reutilizáveis compatíveis com shadcn/ui, depois 14 templates, depois 33 telas conforme IDs. Use Figma Variables, Auto Layout, component sets, propriedades e instâncias; não desenhe controles independentes por tela. Identidade Inteli: paleta e tipografia do documento 05, validar brandbook e uso público de fonte. Tema claro, editorial no Viewer, analítico no CDL, compacto no Técnico. Desktop 1440, tablet 768, mobile 390; verificar reflow 320. Não esconder informações essenciais. Gráficos com escala, unidade, denominador, fonte, versão, legenda e tabela alternativa. Estados loading/empty/error/unavailable/insufficient-sample/forbidden. Ações críticas com confirmação e permissões. Use conteúdo em português brasileiro.

## Prompts por onda
1. Foundations: crie collections de tokens, exemplos de contraste, grid, tipografia, espaçamento e densidade. Documente uso correto e incorreto.
2. Primitives e navegação: gere CMP-001–026, variantes, estados, sidebar e navbar responsivas, foco e toque.
3. Dados e filtros: CMP-027–051, renderizadores do catálogo, tabela, filtros e contexto; demonstre zero, ausência e comparação inválida.
4. Domínio: CMP-052–100, cards editoriais, operação, governança e feedback. Não simule publicação real.
5. Templates e telas: instancie TPL-001–014 e cada V/A/T do inventário. Gere desktop e mobile, tablet para layouts críticos. Nomeie frames `V01 / Desktop` etc. Vincule fluxos UF-01–11.
6. Handoff: anote props, tokens, comportamento, estados, acessibilidade, dependências e IDs. Revise instâncias desconectadas, overflow, contraste e navegação.

Se a IA não criar componentes/variables nativos, trate o resultado como referência visual e reconstrua a biblioteca nativamente antes de multiplicar telas. Não assumir que código gerado substitui implementação React ou testes.
