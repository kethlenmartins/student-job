# Catálogo de visualizações · LAB-01

## Matriz de compatibilidade

| Pergunta | Dimensões primárias | Secundárias | Unidade | Alternativas |
| --- | --- | --- | --- | --- |
| Como as vagas se distribuem? | area, role, level, mode, industry | — | count, pct | Barras horizontais, Barras verticais, Barras ordenadas, Lollipop, Dot plot, Treemap, Donut, Waffle chart |
| Como a composição varia entre grupos? | area, role, industry, uf | level, mode, english, ai | count, pct | Barras agrupadas, Barras empilhadas, Barras empilhadas em 100%, Sunburst, Heatmap, Matriz interativa, Small multiples |
| Como salários se distribuem? | area, level, mode | — | salary | Histograma, Boxplot, Violin plot, ECDF, Scatter plot |
| Quais competências aparecem juntas? | hard, soft | — | count | Knowledge graph, Grafo radial, Grafo hierárquico, Matriz de coocorrência, Chord diagram |
| Onde estão as vagas? | uf, city | — | count, pct | Mapa coroplético, Mapa de pontos, Ranking geográfico |
| O que difere entre duas rodadas? | area, level, mode, industry | — | count, pct | Barras agrupadas, Barras divergentes, Dumbbell chart, Slope chart |
| Como três rodadas se ordenam? | area, level, mode, industry | — | count, pct | Gráfico de linhas, Bump chart, Small multiples temporais |

A edição publicada suporta apenas participação por área. Mapa coroplético exige UF e mapa de pontos exige cidade. As opções de gráficos agrupados só aparecem quando a granularidade sustenta os subgrupos.

## Barras horizontais

- **Pergunta** — Como as vagas se distribuem?
- **Dados** — Agregado por categoria exclusiva.
- **Granularidade** — Área ou categoria, contagem ou participação e denominador.
- **Vantagem** — Compara categorias em escala comum.
- **Limitação** — Rótulos longos competem por espaço.
- **Risco** — Cortar o zero exagera diferenças.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Área × nível previsto; paridade V3 pendente.
- **Catálogo V4** — AREA-01/02 · VIZ-AREA-01

## Barras verticais

- **Pergunta** — Como as vagas se distribuem?
- **Dados** — Agregado por categoria exclusiva.
- **Granularidade** — Área ou categoria, contagem ou participação e denominador.
- **Vantagem** — Mostra diferenças de magnitude lado a lado.
- **Limitação** — Rótulos longos pedem abreviação.
- **Risco** — A ordem pode sugerir uma sequência temporal.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Área × nível previsto; paridade V3 pendente.
- **Catálogo V4** — AREA-01/02 · VIZ-AREA-01

## Barras agrupadas

- **Pergunta** — Como a composição varia entre grupos? / O que difere entre duas rodadas?
- **Dados** — Contagens ou percentuais por célula.
- **Granularidade** — Área × grupo; denominador do recorte ou da categoria para 100%.
- **Vantagem** — Compara subgrupos na mesma escala.
- **Limitação** — Muitas séries aumentam densidade.
- **Risco** — Participações com bases diferentes exigem denominadores.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Área × nível previsto; cruzamentos amplos e paridade pendentes.
- **Catálogo V4** — AREA-03 · VIZ-AREA-02 · VIZ-SKL-02

## Barras empilhadas

- **Pergunta** — Como a composição varia entre grupos?
- **Dados** — Contagens ou percentuais por célula.
- **Granularidade** — Área × grupo; denominador do recorte ou da categoria para 100%.
- **Vantagem** — Mostra composição e volume no mesmo gráfico.
- **Limitação** — Segmentos internos têm bases distintas.
- **Risco** — Categorias sobrepostas não devem ser somadas.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Área × nível previsto; cruzamentos amplos e paridade pendentes.
- **Catálogo V4** — AREA-03 · VIZ-AREA-02 · VIZ-SKL-02

## Barras empilhadas em 100%

- **Pergunta** — Como a composição varia entre grupos?
- **Dados** — Contagens ou percentuais por célula.
- **Granularidade** — Área × grupo; denominador do recorte ou da categoria para 100%.
- **Vantagem** — Compara proporção dentro de cada grupo.
- **Limitação** — Oculta diferenças de volume entre grupos.
- **Risco** — Células ausentes não são zero.
- **CDL** — Alta
- **Viewer** — Alta com N
- **Gold** — Área × nível previsto; cruzamentos amplos e paridade pendentes.
- **Catálogo V4** — AREA-03 · VIZ-AREA-02 · VIZ-SKL-02

## Treemap

- **Pergunta** — Como as vagas se distribuem?
- **Dados** — Agregado por categoria exclusiva.
- **Granularidade** — Área ou categoria, contagem ou participação e denominador.
- **Vantagem** — Mostra composição em espaço compacto.
- **Limitação** — Retângulos pequenos dificultam leitura.
- **Risco** — Top N precisa preservar o restante da base.
- **CDL** — Média
- **Viewer** — Alta
- **Gold** — Área × nível previsto; paridade V3 pendente.
- **Catálogo V4** — AREA-01/02 · VIZ-AREA-01

## Donut

- **Pergunta** — Como as vagas se distribuem?
- **Dados** — Agregado por categoria exclusiva.
- **Granularidade** — Área ou categoria, contagem ou participação e denominador.
- **Vantagem** — Apresenta partes de um todo.
- **Limitação** — Comparação de ângulos tem baixa precisão.
- **Risco** — Só usar categorias exclusivas de uma base comum.
- **CDL** — Média
- **Viewer** — Alta
- **Gold** — Área × nível previsto; paridade V3 pendente.
- **Catálogo V4** — AREA-01/02 · VIZ-AREA-01

## Waffle chart

- **Pergunta** — Como as vagas se distribuem?
- **Dados** — Agregado por categoria exclusiva.
- **Granularidade** — Área ou categoria, contagem ou participação e denominador.
- **Vantagem** — Dá referência visual de 100 unidades.
- **Limitação** — Arredondamento em pontos inteiros.
- **Risco** — Categorias pequenas podem desaparecer.
- **CDL** — Média
- **Viewer** — Alta
- **Gold** — Área × nível previsto; paridade V3 pendente.
- **Catálogo V4** — AREA-01/02 · VIZ-AREA-01

## Sunburst

- **Pergunta** — Como a composição varia entre grupos?
- **Dados** — Contagens ou percentuais por célula.
- **Granularidade** — Área × grupo; denominador do recorte ou da categoria para 100%.
- **Vantagem** — Mostra duas camadas aninhadas.
- **Limitação** — A ordem angular não é ranking.
- **Risco** — Só usar uma hierarquia com grupos exclusivos.
- **CDL** — Média
- **Viewer** — Média
- **Gold** — Área × nível previsto; cruzamentos amplos e paridade pendentes.
- **Catálogo V4** — AREA-03 · VIZ-AREA-02 · VIZ-SKL-02

## Lollipop

- **Pergunta** — Como as vagas se distribuem?
- **Dados** — Agregado por categoria exclusiva.
- **Granularidade** — Área ou categoria, contagem ou participação e denominador.
- **Vantagem** — Deixa rankings longos visualmente leves.
- **Limitação** — Área de clique pequena sem tabela.
- **Risco** — Diferenças pequenas dependem da escala.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Área × nível previsto; paridade V3 pendente.
- **Catálogo V4** — AREA-01/02 · VIZ-AREA-01

## Dot plot

- **Pergunta** — Como as vagas se distribuem?
- **Dados** — Agregado por categoria exclusiva.
- **Granularidade** — Área ou categoria, contagem ou participação e denominador.
- **Vantagem** — Destaca posições numa escala comum.
- **Limitação** — Menos familiar que barras.
- **Risco** — Comparar posições só na mesma unidade.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Área × nível previsto; paridade V3 pendente.
- **Catálogo V4** — AREA-01/02 · VIZ-AREA-01

## Barras ordenadas

- **Pergunta** — Como as vagas se distribuem?
- **Dados** — Agregado por categoria exclusiva.
- **Granularidade** — Área ou categoria, contagem ou participação e denominador.
- **Vantagem** — Expõe ordem e magnitude.
- **Limitação** — Empates precisam ficar visíveis.
- **Risco** — Ranking é descritivo e não recomendações.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Área × nível previsto; paridade V3 pendente.
- **Catálogo V4** — AREA-01/02 · VIZ-AREA-01

## Histograma

- **Pergunta** — Como salários se distribuem?
- **Dados** — Salário individual válido na mesma moeda e período.
- **Granularidade** — Vaga elegível com salário e grupo. Dispersão requer pares da mesma vaga.
- **Vantagem** — Mostra distribuição por intervalos iguais.
- **Limitação** — Sensível à divisão e limites dos bins.
- **Risco** — Comparações devem usar os mesmos bins.
- **CDL** — Alta
- **Viewer** — Alta com explicação
- **Gold** — Distribuição e quantis não materializados com paridade.
- **Catálogo V4** — SAL-01/02 · VIZ-SAL-01/02

## Boxplot

- **Pergunta** — Como salários se distribuem?
- **Dados** — Salário individual válido na mesma moeda e período.
- **Granularidade** — Vaga elegível com salário e grupo. Dispersão requer pares da mesma vaga.
- **Vantagem** — Compara mediana e dispersão.
- **Limitação** — Não revela multimodalidade.
- **Risco** — Bigodes neste protótipo são mínimo e máximo.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Distribuição e quantis não materializados com paridade.
- **Catálogo V4** — SAL-01/02 · VIZ-SAL-01/02

## Violin plot

- **Pergunta** — Como salários se distribuem?
- **Dados** — Salário individual válido na mesma moeda e período.
- **Granularidade** — Vaga elegível com salário e grupo. Dispersão requer pares da mesma vaga.
- **Vantagem** — Expõe forma e possíveis concentrações.
- **Limitação** — A suavização depende da largura de banda.
- **Risco** — A largura não representa contagem de vagas.
- **CDL** — Alta
- **Viewer** — Baixa
- **Gold** — Distribuição e quantis não materializados com paridade.
- **Catálogo V4** — SAL-01/02 · VIZ-SAL-01/02

## ECDF

- **Pergunta** — Como salários se distribuem?
- **Dados** — Salário individual válido na mesma moeda e período.
- **Granularidade** — Vaga elegível com salário e grupo. Dispersão requer pares da mesma vaga.
- **Vantagem** — Mostra a fração da amostra abaixo de um valor.
- **Limitação** — Leitura menos familiar.
- **Risco** — Bases pequenas geram degraus grandes.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Distribuição e quantis não materializados com paridade.
- **Catálogo V4** — SAL-01/02 · VIZ-SAL-01/02

## Scatter plot

- **Pergunta** — Como salários se distribuem?
- **Dados** — Salário individual válido na mesma moeda e período.
- **Granularidade** — Vaga elegível com salário e grupo. Dispersão requer pares da mesma vaga.
- **Vantagem** — Investiga a associação entre salário e experiência.
- **Limitação** — Pontos podem se sobrepor.
- **Risco** — Associação não demonstra causalidade.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Distribuição e quantis não materializados com paridade.
- **Catálogo V4** — SAL-01/02 · VIZ-SAL-01/02

## Heatmap

- **Pergunta** — Como a composição varia entre grupos?
- **Dados** — Contagens ou percentuais por célula.
- **Granularidade** — Área × grupo; denominador do recorte ou da categoria para 100%.
- **Vantagem** — Revela padrões em cruzamentos densos.
- **Limitação** — A cor tem resolução perceptual limitada.
- **Risco** — Sem denominador, intensidade não equivale a prevalência.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Área × nível previsto; cruzamentos amplos e paridade pendentes.
- **Catálogo V4** — AREA-03 · VIZ-AREA-02 · VIZ-SKL-02

## Matriz interativa

- **Pergunta** — Como a composição varia entre grupos?
- **Dados** — Contagens ou percentuais por célula.
- **Granularidade** — Área × grupo; denominador do recorte ou da categoria para 100%.
- **Vantagem** — Permite inspecionar células por linha e coluna.
- **Limitação** — Exige espaço ou rolagem.
- **Risco** — Distinguir combinação vazia de dado indisponível.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Área × nível previsto; cruzamentos amplos e paridade pendentes.
- **Catálogo V4** — AREA-03 · VIZ-AREA-02 · VIZ-SKL-02

## Small multiples

- **Pergunta** — Como a composição varia entre grupos?
- **Dados** — Contagens ou percentuais por célula.
- **Granularidade** — Área × grupo; denominador do recorte ou da categoria para 100%.
- **Vantagem** — Compara subgrupos sem sobrepor marcas.
- **Limitação** — Ocupa mais área.
- **Risco** — Painéis precisam de escalas comparáveis.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Área × nível previsto; cruzamentos amplos e paridade pendentes.
- **Catálogo V4** — AREA-03 · VIZ-AREA-02 · VIZ-SKL-02

## Knowledge graph

- **Pergunta** — Quais competências aparecem juntas?
- **Dados** — Ocorrências múltiplas por vaga.
- **Granularidade** — Vaga × competência; contagem de pares distintos.
- **Vantagem** — Mostra vínculos ponderados e permite inspecionar nós.
- **Limitação** — Pode ficar denso com muitas arestas.
- **Risco** — Proximidade visual não mede causalidade.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Arestas de coocorrência não validadas em Gold.
- **Catálogo V4** — SKL-01 · extensão experimental do VIZ-SKL-02

## Grafo radial

- **Pergunta** — Quais competências aparecem juntas?
- **Dados** — Ocorrências múltiplas por vaga.
- **Granularidade** — Vaga × competência; contagem de pares distintos.
- **Vantagem** — Distribui nós circularmente para localizar conexões.
- **Limitação** — Arestas se cruzam no centro.
- **Risco** — A posição angular é organizacional.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Arestas de coocorrência não validadas em Gold.
- **Catálogo V4** — SKL-01 · extensão experimental do VIZ-SKL-02

## Grafo hierárquico

- **Pergunta** — Quais competências aparecem juntas?
- **Dados** — Ocorrências múltiplas por vaga.
- **Granularidade** — Vaga × competência; contagem de pares distintos.
- **Vantagem** — Seleciona vínculos fortes em uma árvore de exploração.
- **Limitação** — Omite arestas secundárias da rede.
- **Risco** — A hierarquia é visual, sem progressão real.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Arestas de coocorrência não validadas em Gold.
- **Catálogo V4** — SKL-01 · extensão experimental do VIZ-SKL-02

## Matriz de coocorrência

- **Pergunta** — Quais competências aparecem juntas?
- **Dados** — Ocorrências múltiplas por vaga.
- **Granularidade** — Vaga × competência; contagem de pares distintos.
- **Vantagem** — Compara pares por contagem em escala comum.
- **Limitação** — A simetria repete células.
- **Risco** — Pares frequentes não provam dependência.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Arestas de coocorrência não validadas em Gold.
- **Catálogo V4** — SKL-01 · extensão experimental do VIZ-SKL-02

## Chord diagram

- **Pergunta** — Quais competências aparecem juntas?
- **Dados** — Ocorrências múltiplas por vaga.
- **Granularidade** — Vaga × competência; contagem de pares distintos.
- **Vantagem** — Destaca fluxos ponderados entre os pares.
- **Limitação** — Muitas cordas dificultam distinguir destinos.
- **Risco** — Largura representa coocorrência, sem direção.
- **CDL** — Média
- **Viewer** — Baixa
- **Gold** — Arestas de coocorrência não validadas em Gold.
- **Catálogo V4** — SKL-01 · extensão experimental do VIZ-SKL-02

## Mapa coroplético

- **Pergunta** — Onde estão as vagas?
- **Dados** — Contagem ou participação por unidade geográfica.
- **Granularidade** — UF para coroplético; cidade e centro aproximado para pontos.
- **Vantagem** — Posiciona a participação ou contagem por UF.
- **Limitação** — Estados maiores dominam a percepção.
- **Risco** — Área física não representa número de vagas.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Geografia materializada sem paridade metodológica; geocodificação pendente.
- **Catálogo V4** — GEO-01 · VIZ-GEO-01

## Mapa de pontos

- **Pergunta** — Onde estão as vagas?
- **Dados** — Contagem ou participação por unidade geográfica.
- **Granularidade** — UF para coroplético; cidade e centro aproximado para pontos.
- **Vantagem** — Mostra distribuição por centros aproximados de cidades.
- **Limitação** — Centros próximos podem sobrepor pontos.
- **Risco** — O ponto não mostra endereço de vaga.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Geografia materializada sem paridade metodológica; geocodificação pendente.
- **Catálogo V4** — GEO-01 · VIZ-GEO-01

## Ranking geográfico

- **Pergunta** — Onde estão as vagas?
- **Dados** — Contagem ou participação por unidade geográfica.
- **Granularidade** — UF para coroplético; cidade e centro aproximado para pontos.
- **Vantagem** — Compara UFs ou cidades com ordem explícita.
- **Limitação** — Não mostra vizinhança geográfica.
- **Risco** — Top N não redefine a base.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Geografia materializada sem paridade metodológica; geocodificação pendente.
- **Catálogo V4** — GEO-01 · VIZ-GEO-01

## Slope chart

- **Pergunta** — O que difere entre duas rodadas?
- **Dados** — Medida comum com status de comparabilidade por indicador.
- **Granularidade** — Categoria × rodada × versão; unidade, denominador e cobertura.
- **Vantagem** — Compara o valor em duas rodadas.
- **Limitação** — Muitas linhas se sobrepõem.
- **Risco** — Duas rodadas não consolidam tendência.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Histórico validado não disponível.
- **Catálogo V4** — HIST-01/02/03 · VIZ-HIST-01/02/03

## Dumbbell chart

- **Pergunta** — O que difere entre duas rodadas?
- **Dados** — Medida comum com status de comparabilidade por indicador.
- **Granularidade** — Categoria × rodada × versão; unidade, denominador e cobertura.
- **Vantagem** — Mostra distância e os dois níveis na mesma escala.
- **Limitação** — Muitas categorias tornam a leitura longa.
- **Risco** — Uma lacuna não equivale a zero.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Histórico validado não disponível.
- **Catálogo V4** — HIST-01/02/03 · VIZ-HIST-01/02/03

## Barras divergentes

- **Pergunta** — O que difere entre duas rodadas?
- **Dados** — Medida comum com status de comparabilidade por indicador.
- **Granularidade** — Categoria × rodada × versão; unidade, denominador e cobertura.
- **Vantagem** — Mostra sinal e magnitude de uma diferença válida.
- **Limitação** — Não mostra o nível de origem sozinho.
- **Risco** — Não calcular para bases incompatíveis.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Histórico validado não disponível.
- **Catálogo V4** — HIST-01/02/03 · VIZ-HIST-01/02/03

## Bump chart

- **Pergunta** — Como três rodadas se ordenam?
- **Dados** — Medida comum com status de comparabilidade por indicador.
- **Granularidade** — Categoria × rodada × versão; unidade, denominador e cobertura.
- **Vantagem** — Segue posições em pelo menos três rodadas.
- **Limitação** — Perde a magnitude do indicador.
- **Risco** — Empates compartilham posição.
- **CDL** — Alta
- **Viewer** — Média
- **Gold** — Histórico validado não disponível.
- **Catálogo V4** — HIST-01/02/03 · VIZ-HIST-01/02/03

## Gráfico de linhas

- **Pergunta** — Como três rodadas se ordenam?
- **Dados** — Medida comum com status de comparabilidade por indicador.
- **Granularidade** — Categoria × rodada × versão; unidade, denominador e cobertura.
- **Vantagem** — Compara três ou mais valores em ordem temporal.
- **Limitação** — Intervalos entre rodadas podem ser diferentes.
- **Risco** — Pontos não implicam observações entre rodadas.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Histórico validado não disponível.
- **Catálogo V4** — HIST-01/02/03 · VIZ-HIST-01/02/03

## Small multiples temporais

- **Pergunta** — Como três rodadas se ordenam?
- **Dados** — Medida comum com status de comparabilidade por indicador.
- **Granularidade** — Categoria × rodada × versão; unidade, denominador e cobertura.
- **Vantagem** — Separa trajetórias sem sobrepor rótulos.
- **Limitação** — Requer mais área de tela.
- **Risco** — Painéis usam uma escala comum.
- **CDL** — Alta
- **Viewer** — Alta
- **Gold** — Histórico validado não disponível.
- **Catálogo V4** — HIST-01/02/03 · VIZ-HIST-01/02/03
