# Auditoria visual e rastreabilidade do P02

Referência inspecionada no commit `5a2ad3a`. Os artefatos originais da V4 são referências de leitura.

- Arquitetura, hierarquia e pontos de entrada Viewer/CDL. [03-information-architecture.md](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/versao4/docs/03-information-architecture.md)
- Escalas, unidades, denominadores, fontes, tabelas e cobertura. [04-metrics-visualization-catalog.md](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/versao4/docs/04-metrics-visualization-catalog.md)
- Foundations, componentes, variantes, densidade e templates. [05-component-library.md](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/versao4/docs/05-component-library.md)
- Histórico dos filtros, contexto na URL e comportamento mobile. [06-user-flows-interactions.md](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/versao4/docs/06-user-flows-interactions.md)
- Sequência de design e tamanhos de avaliação. [07-figma-master-prompt.md](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/versao4/docs/07-figma-master-prompt.md)
- Foundations, primitives/navigation, data/filters, domain, templates e homologação. [figma-prompt-pack-v1](https://github.com/kethlenmartins/student-job/tree/5a2ad3a/versao4/figma-prompt-pack-v1)
- Portal demonstrativo 00–05, estilos e exemplos de navegação. [View Attached Content](https://github.com/kethlenmartins/student-job/tree/5a2ad3a/versao4/View%20Attached%20Content)
- Tokens e componentes usados pela aplicação atual. [apps/web](https://github.com/kethlenmartins/student-job/tree/5a2ad3a/versao4/apps/web)
- Tipografia editorial, dados das áreas e painéis do estudo. [Site preliminar](https://kethlenmartins.github.io/student-job/) · [HTML](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/site/relatorio-slide-layout.html) · [JavaScript](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/site/areas-section-init.js)

## Divergências registradas antes da implementação

| Assunto | Evidência | Decisão no P02 |
| --- | --- | --- |
| Brandbook e famílias | O arquivo do brandbook não foi localizado no repositório ou nas fontes públicas consultadas. A biblioteca V4 descreve Azurio como título e Platypi como substituta interna condicionada a revisão. O site preliminar e o P02 anterior usam Platypi. O portal de foundations e os tokens atuais usam Manrope para títulos. | Usar Manrope e Space Mono da aplicação V4. Validação institucional de fontes editoriais segue pendente. |
| Paleta e tema | Estudo preliminar usa fundo escuro #1E1B32, coral #E85D4A e periwinkle #7B8CDE. P02 anterior usa fundo marfim, órbitas decorativas e cores de gráfico fora da V4. A V4 propõe tema claro e tem paleta semântica implementada. | Usar o tema claro, retirar o grafismo e aplicar os tokens de app/web. Distinções de categoria usam texto e a sequência de gráfico existente, com repetição quando necessário. |
| Escala textual | Documentos sugerem H1 36/44 e Display 56/64 quando aprovados. CSS do app atual faz H1 fluido entre 36 e 64 px. Portal usa Manrope e metadados em Space Mono. | Aplicar a escala nominal da biblioteca aos cabeçalhos e à leitura de dados, com Manrope para H1. |
| Grid e controles | Documentos definem quatro, oito e doze colunas e referências em 320/390/768/1440. O app troca layout aos 760 px e usa controles de 44 px como base. O P02 anterior usava breakpoints e raios locais. | Seguir a especificação de grid nos limites 640 e 1024, max. 1200 px e alvos de 44 px no mobile. |
| Breadcrumb | A IA descreve breadcrumb no CDL. O portal demonstra separadores de navegação, mas seus exemplos não são a jornada real. O PageHeader atual não tem slot de breadcrumb. | Compor CMP-020 com PageHeader para CDL e Viewer conforme extensão solicitada, com links e página atual semântica. |
| Navegação de workspace | A V4 inclui PublicNavbar e AppSidebar com permissões. O P02 oferece os três modos e personas de demonstração. | Preservar navegação de modos e representar os pontos de entrada das duas personas com a mesma hierarquia. Sidebar e permissões ficam fora do escopo estático. |
| Gráfico e libs | Catálogo propõe Recharts/ECharts, shadcn, Radix e Lucide. Portal registra exemplos e não instala as bibliotecas de gráficos ou shadcn. | Reutilizar contratos visuais e tokens. Manter DOM estático e repetir apenas os símbolos utilitários correspondentes. Eixo percentual de participação parte de zero e termina em 100%. O P02 reúne as referências e a metodologia no panorama, preservando unidade, escala e rótulos de dado simulado e remuneração externa nas visualizações. |

## Padrões auditados e matriz

**Reutilizado** indica reaproveitamento direto de uma definição. **Adaptado** indica implementação estática de um padrão existente. Itens marcados **Novo** e **Pendente de validação** são propostas do P02.

| Elemento do protótipo | Referência existente | Componente reutilizado | Adaptação necessária | Justificativa |
| --- | --- | --- | --- | --- |
| Design tokens e cores semânticas | apps/web/src/design-system/tokens.css, etapa 01 | **Reutilizado** · tokens V4 | Cópia local literal | Purple #2E2640 primário, coral #FF4545 acento, lavender #90A5E5 e mint #89CEA5 apoio, teal #066D73 sucesso e foco. Superfície branca e sutil #F5F6F7, texto secundário #5F6573, borda #CACED6, alerta #946200, erro #B42318. |
| Tipografia e hierarquia | Doc 05, tokens do app, Foundations | **Reutilizado** · Manrope / Space Mono | Servir arquivos locais | H1 36/44, H2 24/32 peso 700, H3 18/26 peso 600, corpo 16/24 peso 400, rótulo 14/20 peso 600, legenda e mono 12/18, métricas 24/32 e 32/40 peso 700. |
| Grid, espaçamento, borda, raio, elevação | Docs 03/05/07, tokens | **Reutilizado** · Foundations | Slots de gráficos responsivos | Escala de espaçamento 4–96 px, borda 1 px, raios 4/8/12 e pill, sombras para overlay, grid 4/8/12. |
| Iconografia | Doc 05, portal Foundations | **Adaptado** · símbolos utilitários | Chevron e seta em CSS; ícones decorativos removidos | Preserva sentido, reduz dependências, rótulo textual nas ações. |
| Navegação global e abas | CMP-017/018/021/024 | **Adaptado** · PublicNavbar, Tabs, WorkspaceSwitcher | Barra global de demonstração e persona; links para cada modo | Os modos e as abas representam níveis distintos. |
| Cabeçalho e breadcrumb | CMP-019/020, PageHeader, demo-breadcrumb | **Adaptado** · PageHeader, Breadcrumb | Separador, tons secundários, atual com peso e aria-current; wrap mobile | Dá acesso a todos os ancestrais e preserva contexto. |
| Botões e inputs | CMP-001/002/003/004/010 | **Adaptado** · botão outline/primary, busca, select, checkbox, ToggleGroup | HTML nativo e foco V4 | Controles previsíveis com teclado e sem defaults de biblioteca. |
| Filtros e seletor de edição | CMP-043/045/046/051 e fluxo 06 | **Adaptado** · FilterBar, EditionSelector, DataContextBar | URL para edição e contexto; controles inline compactos no mobile | Dois filtros simples preservam acesso direto. Drawer completo fica para múltiplas dimensões. |
| Cards de indicador e áreas | CMP-027/053 e TPL-004 | **Adaptado** · MetricCard, AreaCard | Cobertura e navegação de sete áreas | Suporta métrica, rótulo, fonte e contexto. |
| Containers de gráfico | CMP-029, ChartCard atual | **Adaptado** · ChartCard | Controles, plot, fonte e alternativa tabular | Aplicação consistente nos dois modos. |
| Barras, heatmap e boxplot | CMP-030/033/036/037, doc 04 | **Adaptado** · renderizadores V4 | Visualizações DOM e fixtures | Mantém escalas explícitas e leitura textual. |
| Tabelas e legendas | CMP-041, doc 04, etapa 03 | **Adaptado** · DataTable, legenda de ChartCard | Cabeçalhos com escopo, tabelas compactas e rolagem localizada | Leitura sem dependência exclusiva de cor. |
| Tooltips | CMP-014, doc 04 | **Adaptado** · Tooltip | Título nativo como apoio; valores também em texto ou tabela | Preserva o dado ao usar toque ou teclado. |
| Estados vazios, erro, indisponível e carregamento | CMP-086–092, feedback/states.tsx | **Adaptado** · EmptyState, ErrorState, UnavailableState, Alert | Mensagem distinta para busca vazia, edição indisponível e rota inválida; loading registrado sem simulação de consulta | A edição e os filtros são resolvidos localmente. |
| Acessibilidade | Docs 03/05/07, Foundations | **Adaptado** · foco, skip link, alvo touch, contraste | Links reais, navegação por teclado, wrap, cabeçalhos de tabela e status de aviso | Sem depender apenas de cor. |
| Treemap e pontos de médias salariais | CMP-029, doc 04 | **Novo** · visualizações experimentais | Ancorar em ChartCard, fonte e escala textual | Testar densidade sem estender catálogo definitivo. |
| Matriz cargo × competência e filtros multidimensionais | CMP-036/041/043/045 | **Pendente de validação** · extensão | Matriz sintética e filtros de tipo no grafo; definir dimensões reais e combinações válidas | Requer cobertura e contrato analítico antes de ampliar. |
| Catálogo e perfil de cargo | CMP-053 e TPL-008/009 | **Novo** · adaptação de domínio | Perfil sintetizado, contexto, busca e títulos simulados | Validar normalização e apresentação antes de promover ao DS. |
| Knowledge graph e painel de entidade | CMP-029/041/065, TPL-009 | **Novo** · exploração de relações | Grafo radial/hierárquico, tabela, filtros, seleção roteável, sliders de zoom por botão | PipelineGraph informa composição, mas tem semântica operacional distinta. |
| Marca editorial | Brandbook citado no doc 05 | **Pendente de validação** · Azurio/Platypi | Sem aplicação no P02 | Verificar brandbook oficial e autorização antes de publicar com essas fontes. |

## Extensões em avaliação

- **Visualização** — testar treemap, pontos e matriz quanto a escala, leitura de rótulos, comparação e cobertura. Permanecem no laboratório ou nos contextos explicitamente experimentais.
- **Filtros multidimensionais** — validar escopo de cada dimensão, compatibilidade entre edição e população, resumo dos filtros e uso de drawer. Hoje a busca de cargo é local à lista, o recorte júnior pertence ao panorama e os tipos de entidade pertencem ao grafo.
- **Exploração de cargos** — validar hierarquia área → cargo, taxonomia, variações com evidência e separação entre salário externo e observação.
- **Grafo** — validar relevância das arestas, ordenação e densidade, navegação por teclado e paridade tabular antes de definir um componente definitivo.

Nenhuma extensão modifica o catálogo da V4. Wireframe e alta fidelidade compartilham renderizadores, rotas, navegação, filtros e definições dos dados. O wireframe troca apenas a camada de cor e acabamento.

## Aplicações observadas na versão homologada

| Elemento | Referência V4 | Classificação | Aplicação atual |
| --- | --- | --- | --- |
| Distribuição no panorama | CMP-029 ChartCard e CMP-053 AreaCard | Adaptado | Treemap e ranking interativos no mesmo container, com empilhamento mobile e filtro comum. |
| Senioridade no panorama | CMP-033 StackedBarChart | Adaptado | Barras empilhadas com legenda e valores por segmento. Heatmap disponível no laboratório. |
| Metodologia | CMP-055 MethodologyNote e padrões de card da V4 | Adaptado | Quatro cards baseados na metodologia do estudo, com tipografia e superfícies da V4. Fontes concentradas na seção do panorama e notas do P02 sob expansão. |
