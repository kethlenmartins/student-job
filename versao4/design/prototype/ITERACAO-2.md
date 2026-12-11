# P02 · Segunda iteração

A exploração principal usa duas páginas. Biblioteca, dados publicados e componentes da primeira iteração foram reaproveitados. O [pacote de homologação anterior](homologacao/) continua disponível como referência da versão inicial.

## Mapa de navegação

| Rota | Experiência |
| --- | --- |
| `/`, `/#/prototipo` | Panorama do mercado. Contexto → áreas → senioridade → inglês e IA → setores → competências → metodologia. |
| `/#/prototipo/area/<id>` | Área em página contínua. Indicadores → senioridade → cargos → hard e soft skills → remuneração → inglês e IA → setores → relações → metodologia. |
| `/#/wireframes` e `/#/wireframes/area/<id>` | Mesma arquitetura com acabamento de wireframe. |
| `/#/laboratorio` | Seis comparações experimentais preservadas. |
| `/#/<modo>/area/<id>/<0–5>` | Compatibilidade com links legados. Abre a página contínua e posiciona na seção correspondente. |
| `/#/<modo>/cargo/<área>/<cargo>` | Compatibilidade com links legados. Abre o popup de cargo sobre a página da área. |

IDs de área: `dev`, `infra`, `dados`, `projetos`, `testes`, `seg`, `auto`. As âncoras de seção são expressas em `?sec=`, por exemplo `/#/prototipo/area/dados?sec=cargos`. Também é possível abrir o perfil por `?sec=cargos&perfil=2`. A abertura por clique usa a sobreposição diretamente e mantém o endereço da página. O breadcrumb representa a hierarquia Panorama → Área. Viewer e CDL compartilham as rotas. CDL acrescenta busca por títulos, detalhamento e filtros analíticos onde há dados, além do CSV.

## Matriz de filtros

| Escopo | Filtros implementados | O que muda | Limite |
| --- | --- | --- | --- |
| Contexto da pesquisa | Edição | Conjunto publicado em 2026 ou estado sem cobertura | Pesquisa única. Coleta e versão são metadados. A versão não foi publicada. |
| Áreas | Participação júnior e nível predominante em CDL | Áreas nos cards, ranking, treemap, ampliação e CSV | Participação sobre as 19.655 vagas permanece fixa. O espaço fora do recorte fica visível no treemap. |
| Senioridade no panorama | Área | Linhas do gráfico e da tabela | Cruzamento observado por cargo indisponível. Modos empilhado e heatmap independentes do filtro de áreas. |
| Inglês no panorama | Senioridade | Exigência de inglês no nível selecionado | Sem filtros por área, cargo ou faixa salarial, pois faltam dados. |
| IA no panorama | Faixa salarial | Linhas com e sem IA | Percentual total, área, senioridade e cargos especializados indisponíveis. |
| Setores | Seleção direta por botão | Atualiza o painel na página | Classificações qualitativas. Categoria padronizada e distribuição de vagas por setor indisponíveis. |
| Competências transversais | Categoria e Top N em CDL | Grupos de hard e soft skills. Valores publicados no hover, foco ou popup | Área, cargo e senioridade são cruzamentos indisponíveis. Top N usa a ordem publicada. |
| Cargos da área | Nome/título em CDL | Lista de perfis simulados | Sem volumes observados. |
| Hard skills da área | Senioridade | Exemplos técnicos do nível selecionado | Sem frequência observada por nível ou cargo. |
| Remuneração da área | Senioridade e referência por cargo em CDL | Prévia das médias externas e popup da listagem completa | Modalidade contratual, faixas observadas e denominador por cargo indisponíveis. |
| Relações | Tipos de nó e busca | Nós, arestas, tabela e entidade selecionada | Busca nos nós visíveis. Expansão revela relações simuladas por cargo. |
| Comparações | Duas áreas ou dois cargos | Linhas das tabelas | Cargos comparados são fixtures. |

Cada seção com filtros oferece limpeza local. O filtro de áreas pertence ao panorama, mas permanece na URL quando se visita uma área para permitir o retorno. Os filtros locais são independentes. O recorte de edição prevalece sobre filtros incompatíveis. Seleções de comparação são locais ao navegador.

## Sobreposições e detalhes

| Elemento | Componente V4 de referência | Uso |
| --- | --- | --- |
| Popup de cargo | CMP-094 Dialog | Perfil, descrição, área, variações, senioridade, competências, remuneração externa quando há correspondência, indicadores simulados de inglês e IA e acesso às relações. |
| Popup de competência | CMP-094 Dialog | Categoria, frequência disponível, áreas com o termo, senioridade dos exemplos e cargos simulados relacionados. Sinônimos e coocorrências sem cobertura. |
| Painel de setor | Seleção segmentada e região de conteúdo | Aplicações e competências na página, com classificação qualitativa em CDL. |
| Modal de distribuição e tabela de senioridade | CMP-094 Dialog, CMP-029 ChartCard, CMP-041 DataTable | Amplia ou mostra os dados da seção no recorte atual. |
| Comparação de áreas e cargos | CMP-094 Dialog e CMP-028 MetricComparison | Duas seleções, sem navegação de página. |
| Modal de relações | CMP-094 Dialog e CMP-041 DataTable | Zoom, arraste, centralização, layouts, busca, expansão, filtros, legenda e detalhes. |
| Notas e tooltips | CMP-055 MethodologyNote, CMP-014 Tooltip | Popup para explicações e tooltip no hover/foco das competências. Clique ou toque abre o detalhe completo. |

O HTML usa um único `dialog` nativo, com título acessível, Escape, foco confinado e retorno ao acionador. Trocar o conteúdo de uma sobreposição usa o mesmo diálogo. Popups de detalhe são centralizados em desktop e mobile. No mobile, os modais amplos de grafo e comparações ocupam a tela. As capturas de sobreposições enquadram o viewport; as capturas das páginas principais são completas.

## Matriz de disponibilidade e origem

| Indicador | Fonte e base | Disponível | Limites |
| --- | --- | --- | --- |
| Universo do estudo | Índice de Vagas, Inteli 2026 | 72,7 mil coletadas; 19.655 de tecnologia após deduplicação; abril a junho de 2025 | Versão do dataset não publicada. |
| Área e senioridade | Seção de áreas do estudo | Sete participações e três níveis publicados por área | Totais variam de 96% a 101%; a seção de áreas diverge do painel geral para Automação e Segurança. Nenhum residual foi rotulado como “Não informado”. |
| Exigência de inglês | Painel geral do Índice de Vagas | Júnior 6,6%; pleno/sênior 8,7%; liderança 7,7%. Destaque qualitativo de R$ 5–10 mil | Sem base por nível, cruzamentos por área e cargo ou série salarial completa com/sem inglês no material consultado. |
| IA e salário | Painel geral do Índice de Vagas | Cinco faixas salariais, com e sem IA, nas vagas com salário divulgado | Bases por grupo, participação total, distinção operacional menção/exigência, distribuição por área e nível e vagas especializadas indisponíveis. Sem inferência causal. |
| Competências transversais | Índice de Vagas publicado | Conceitos, sistemas, linguagens, ferramentas e percentuais de menções comportamentais | Contagem exata de Excel e contagens de Power BI e Docker indisponíveis. Machine Learning tem 2.200 menções publicadas como conceito; sem ranking completo específico de IA. |
| Competências da área | Seção de áreas | Exemplos técnicos por senioridade e percentuais comportamentais | Contagens e bases analíticas detalhadas indisponíveis. |
| Setores | Sonda Tech e Estudo de Carreiras em Tecnologia | Oito conjuntos de competências e contextos, com classificações qualitativas | Sem frequência de vaga, associação setor × área ou cruzamento por categoria de competência. |
| Remuneração | Guia Salarial Robert Half 2026 | Médias externas por cargo e nível, e correspondência nominal em alguns perfis | Não são salários observados nas vagas. Modalidade e população salarial das vagas indisponíveis. |
| Perfis, títulos, senioridade do cargo, marcadores, grafo e boxplot | Fixtures P02 | Exemplos rotulados individualmente como simulados | Sem volume, participação observada, causalidade ou progressão real. |

## Rastreabilidade e decisões

- **Reutilizado** — `tokens-v4.css` permanece igual ao de `apps/web/src/design-system/tokens.css`; Manrope e Space Mono locais. Mantidos PageHeader, Breadcrumb, superfícies, raios e controles existentes. [Auditoria da primeira iteração](AUDITORIA-V4.md)
- **Adaptado** — DataContextBar (CMP-051), FilterBar (CMP-043), ChartCard (CMP-029), MetricCard (CMP-027), DataTable (CMP-041) e metodologia (CMP-055) compõem as duas páginas. SectionNavigation (CMP-023) substitui Tabs como navegação principal da área. [Biblioteca da V4](https://github.com/kethlenmartins/student-job/blob/main/versao4/docs/05-component-library.md)
- **Novo em avaliação** — treemap com área proporcional ao universo total, detalhe de competência e grafo explorável em modal. O mecanismo já existente de zoom, arraste, seleção e expansão foi reaproveitado. Os componentes experimentais permanecem no P02.
- A escala empilhada usa o mesmo máximo de 101% para todos os registros por área e mostra os valores originais. Perfis simulados com total de 100% continuam em escala de 100%.
- A edição tem controle funcional. Pesquisa, período e versão aparecem como contexto, porque o protótipo cobre uma única pesquisa e período e não dispõe de um identificador de versão.
- Fontes e notas continuam concentradas na metodologia. Setores e remuneração trazem rótulos próximos ao conteúdo para distinguir pesquisa qualitativa e referências externas.
- Foram consultados os documentos V4 03–07, os pacotes Figma 00–05, o portal View Attached Content, os tokens/componentes de apps/web e os dois arquivos do relatório preliminar. O protótipo usa HTML/CSS/JS local e não modifica a V4.

## Requisitos Gold pendentes

1. Identificadores de pesquisa, publicação, versão e período; trilha de fonte, população, denominadores e regras para arredondamento e categorias ausentes.
2. Fatos por vaga com área, cargo normalizado, nível, setor, deduplicação, títulos originais auditáveis e cobertura. Agregados reproduzíveis por dimensão.
3. Marcadores distintos de menção à IA, competência exigida, função especializada e exigência de inglês. Critérios de extração e denominadores por recorte.
4. Catálogo de competências, taxonomia e sinônimos, contagens, coocorrências e regras de comparação por área, cargo e nível.
5. Salário publicado por vaga com unidade, modalidade, faixa e cobertura; referências externas versionadas com fonte independente.
6. Relações tipadas com evidência, versões e contagens; vínculos entre área e setor com origem e granularidade apropriadas.
7. Critérios de supressão para amostras pequenas e regras de exportação para dados observados.

## Evidências

As capturas da revisão de popups estão em `screenshots-popups/`. O teste independente da interface está em `tests/check-iteracao-2.cjs` e o resultado da execução em `tests/resultado.txt`. A homologação da primeira versão é um artefato histórico.
