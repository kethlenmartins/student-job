# P02 e P08 · Histórico integrado às visualizações

## Como explorar

O cabeçalho do Viewer exibe a marca Inteli e o acesso CDL fica no rodapé. O CDL compartilha as visualizações iniciais do estudo e apresenta os filtros no lugar dos destaques. Sua barra superior é compartilhada entre o estudo, o P08, as ferramentas e a gestão de publicações. **Publicações** abre o histórico, com prévia como Viewer em cada linha e uma rodada aguardando tratativa quando disponível. A ação **Revisar rodada** abre a página restrita ao CDL com o resumo Silver → Gold, a normalização de cargos, palavras-chave, UFs e a visualização e o download do CSV completo da amostra. As contagens da amostra são independentes dos agregados da publicação. Os laboratórios e wireframes seguem pelas rotas de prototipação.

[Entrada no ambiente CDL](./?acesso=cdl#/prototipo?sec=areas) · [Entrada no P08](./?acesso=cdl&destino=p08) · [Entrada no laboratório](./?acesso=cdl&destino=historico). O formulário solicita o código caso a sessão ainda não esteja ativa.

- No P02, entre com acesso CDL e abra **Histórico** dentro de uma seção. **Visão da rodada** é o modo inicial e continua usando a rodada selecionada e sua versão de referência. O histórico do estudo abre com quatro rodadas sintéticas e mostra apenas a seleção de rodadas por checkbox. Os cenários sintéticos usam a versão Gold 2 automaticamente. Os agregados do arquivo técnico e as opções avançadas estão no P08 e nas ferramentas de prototipação.
- Nas páginas de área, a participação conserva o denominador do mercado. Senioridade, cargos, competências, remuneração, inglês, IA e relações mantêm a área como recorte. A navegação existente e os filtros da rodada permanecem ao voltar à visualização corrente.
- Em **LAB · Visualizações históricas**, selecione um indicador e duas alternativas. Ambas recebem exatamente o mesmo conjunto de dados. Troque entre quatro e doze rodadas e selecione categorias individualmente.
- No laboratório, use **Fonte e cobertura** para identificar as bases e versões. O hover no gráfico mostra o valor da marca. A tabela oferece os valores e status por rodada também no teclado e em telas de toque. Há ampliação e CSV local. No P08, escolha duas rodadas da mesma origem. Em cada seção, **Ordenar por** combina o critério — ordem alfabética, delta absoluto ou delta relativo — com a direção ascendente ou descendente. Os valores de delta indisponíveis ficam no fim da ordenação numérica. Os dropdowns de categorias permitem múltipla seleção. Em Hard skills, escolha entre Conceitos, Linguagens, Sistemas e Ferramentas para limitar o gráfico e a lista de categorias a um tipo por vez. A comparação mostra as barras de cada categoria na mesma linha que o delta absoluto e o relativo, em uma área rolável. Ao passar o mouse ou focar uma barra, aparecem categoria, rodada e valor. Em Geografia, o mapa usa cores para aumento, queda e estabilidade, com cinza quando o delta está indisponível. Cada estado mostra os percentuais das duas rodadas e os deltas ao passar o mouse, focar ou tocar. Os ícones ao lado de **Configure sua comparação** invertem as rodadas e exportam o CSV com valores, versões, denominadores, status e justificativas.
- Setores econômicos continuam qualitativos. O Viewer continua usando exclusivamente a publicação vigente e as variações agregadas elegíveis disponibilizadas pelo servidor.

Rotas do CDL: `/#/prototipo?sec=areas`, `/#/prototipo/area/dados?sec=senioridade`, `/#/wireframes`, `/experimentos/#/p08` e `/experimentos/#/lab-historico?indicador=cargos`. O parâmetro `sec` navega pela página existente. A seleção histórica fica na sessão corrente de navegação e reinicia após recarregar.

## Inventário das fontes

| Registro | Período identificado | Cobertura e uso |
| --- | --- | --- |
| Estudo de Carreiras em Tecnologia, edição 2026 | Abril a junho de 2025 | 72,7 mil vagas coletadas e 19.655 vagas de tecnologia após o recorte do estudo. É a publicação institucional vigente de partida no protótipo. |
| Pipeline legado Paulo, rotulado 2025 no relatório | Fevereiro de 2025, dias exatos indisponíveis no artefato | 19.293 vagas classificadas. Agregados transcritos da seção 3 do relatório técnico. |
| Pipeline V3, rotulado 2026 no relatório | Julho de 2026, dias exatos indisponíveis no artefato | 15.514 vagas classificadas. Agregados técnicos, com regras de classificação e cobertura distintas do legado e da publicação institucional. |
| Guia Salarial Robert Half 2026 | Edição 2026 | Médias mensais de referência externa por cargo e senioridade nas páginas de área. |
| Alfa, Beta e Gama | Períodos hipotéticos | Cenários de teste já presentes no P08 e nos fluxos de governança. |
| R1–R12 | Janeiro a março de ciclos hipotéticos | Fixtures independentes, duas versões Gold por ciclo, taxonomia simulada, método alternativo em R7 e lacunas seletivas em R9. R1–R4 são o recorte inicial do laboratório. |

O material acessível permite comprovar os dois pipelines do comparativo técnico e a publicação institucional. Ficou pendente o acesso a um inventário interno do CDL que confirme outras rodadas, seus limites temporais, suas versões Gold e os indicadores comparáveis. A projeção pública do protótipo mantém sua política de publicação anterior comparável. Fontes consultadas no acervo existente, sem nova coleta. [Estudo institucional](https://www.inteli.edu.br/estudo-de-carreiras-em-tecnologia-2026/) · [Relatório técnico V3, seção 3](https://github.com/kethlenmartins/student-job/blob/5a2ad3a/webscrapping/versao3/analytics/relatorio_2026.md#3-comparativo-2025-vs-2026)

## Pares de visualizações e disponibilidade

| Indicador | Visão da rodada | Alternativas históricas no CDL | Evidência real e limite |
| --- | --- | --- | --- |
| Áreas | Treemap existente | Linhas, área empilhada, barras por rodada | Os percentuais do arquivo aparecem na tabela. As regras de classificação entre pipelines ainda precisam ser harmonizadas. |
| Senioridade | Barras e seleção de áreas | Linhas por área e nível, pequenos múltiplos por área, barras empilhadas por rodada, mapa de calor | O arquivo compara a composição geral. A cobertura e a categoria sem identificação impedem traçar a evolução real recortada. |
| Cargos | Lista de perfis normalizados de exemplo | Evolução do ranking, linhas de participação e mapa de calor | Falta catálogo real versionado com correspondência de cargos entre ciclos. |
| Hard skills | Treemap por categoria e exemplos na área | Linhas, evolução do ranking, mapa de calor e pequenos múltiplos | O relatório compara um universo de 134 termos com ressalvas. A categoria e os cruzamentos publicados no P02 não estão harmonizados com esse universo. O termo R no relatório legado tem variação bloqueada. |
| Soft skills | Ranking e competências da área | Linhas, evolução do ranking, mapa de calor e pequenos múltiplos | O arquivo traz menções com taxonomia, sinônimos e base ainda pendentes de validação conjunta. |
| Inglês | Percentuais publicados por senioridade | Linhas por área ou nível, barras por rodada e pequenos múltiplos | O arquivo oferece a linha de idioma. A série de **exigência** por área ou nível depende de definição e denominadores auditáveis. |
| IA | Distribuição salarial e indicador por área, com as respectivas fontes | Linhas por área ou nível, barras por rodada e pequenos múltiplos | Foco em IA, menção, exigência e distribuição salarial condicionada são medidas distintas. A série comparável é demonstrada com a definição sintética de menção. |
| Remuneração | Pontos com médias mensais da referência externa | Linhas de medianas, boxplots por rodada, pequenos múltiplos por cargo e comparação de quartis | Salários observados são simulados para as alternativas. O arquivo real tem parsing e cobertura diferentes. A contagem salarial e Q1/Q3 aparecem na tabela. |
| Geografia | Indisponibilidade de distribuição por UF na visão vigente | Pequenos múltiplos dos mapas, linhas por UF ou região e mapa de calor | A cobertura e o tratamento de remoto mudaram. Os mapas sintéticos usam as UFs presentes nas fixtures. |
| Modalidade | Indisponibilidade de série auditável na visão vigente | Área empilhada, linhas e mapa de calor | A categoria remota do legado incluía parte do trabalho híbrido. |
| Setores | Seletor com exemplos qualitativos | Série indisponível | Aguardando classificação quantitativa comparável entre ciclos. |
| Relações | Grafo área → cargo → skill | Hierarquia por rodada com relações novas na comparação, persistentes e não observadas | Vínculos simulados. Ausência de observação vale para a base e o recorte da rodada. |

As linhas favorecem seguir trajetórias. O ranking ordena disputas de posição e perde a noção de magnitude; os valores continuam na tabela. As barras agrupadas ficam mais densas com muitas categorias. As áreas empilhadas mostram composição e interrompem a série onde há lacunas. Os pequenos múltiplos separam trajetórias por categoria, cargo ou área; o mapa de calor oferece mais densidade com 12 rodadas. Os mapas mostram distribuição espacial e os boxplots dão contexto às medianas. Em telas estreitas, gráficos e tabelas extensos podem ser rolados dentro da seção. A seleção de categorias reduz sobreposições.

## Regras das fixtures e comparabilidade

- Participação da área usa o total de vagas elegíveis no mercado. Senioridade usa as vagas da área, com categoria explícita de senioridade não informada. Cargos e competências usam proporção de vagas no recorte com a categoria, independentemente de quantas menções a vaga contém. Nesse caso, não se comparam diretamente os percentuais calculados sobre menções na publicação institucional.
- Inglês e IA usam, respectivamente, exigência e menção dentro do grupo. Na distribuição salarial da edição, a porcentagem é calculada dentro dos grupos com e sem IA. A interface sinaliza a diferença de denominador no histórico condicionado à faixa.
- Salários sintéticos são valores mensais informados pelas fixtures, em R$ mil, com mediana e quartis calculados sobre salários válidos. A tabela exibe também o total de vagas no recorte. Os níveis separados de Pleno e Sênior da referência externa ficam indisponíveis na série sintética da categoria agrupada.
- A diferença metodológica de R7 bloqueia a representação comparativa no gráfico. Em R9, parte dos indicadores apresenta ausência induzida de cobertura. Rodadas omitidas entre pontos também quebram a linha. Valores brutos ficam identificados na tabela. Zero observado, fora do filtro, ausência de observação e indisponibilidade têm status distintos.
- Relações novas e persistentes são classificadas em relação à rodada sintética adjacente elegível selecionada. O painel indica quando uma relação foi observada sem referência. A ausência é descrita como “não observada”.
- O P08 compara duas rodadas da mesma origem. A versão é definida automaticamente a partir da publicação ou da versão mais recente disponível. O laboratório mantém as alternativas de visualização. As fixtures R1–R12 ficam no laboratório histórico e nos cards e não são candidatas à publicação.

## Requisitos para Gold

1. Identificar rodada, período exato de coleta, edição, origem, hash da versão imutável, estado de publicação e data de processamento. Definir janelas comparáveis ou marcar a divergência.
2. Versionar a taxonomia de áreas, cargos, skills, níveis e modalidades. Registrar mapeamentos entre versões, sinônimos, categorias desconhecidas, mudanças de coleta e deduplicação.
3. Materializar numerador, denominador do indicador, quantidade coberta e total elegível por recorte. Distinguir zero, ausência, supressão e falta de cobertura. Registrar definição de “exigência de inglês”, “menção de IA”, “foco em IA” e critérios salariais.
4. Publicar séries com unidade, método, status, justificativa e versão. Para salários, preservar tamanho amostral, mediana, quartis, limites e unidade monetária. Distinguir observações de vagas e referências externas. Para o grafo, preservar proveniência das arestas e cobertura das entidades.
5. Autorizar cada leitura histórica no servidor. O endpoint público da publicação deve aceitar apenas a publicação vigente, recusar seletores de rodada e carregar variações agregadas aprovadas a partir da rodada publicada anterior, quando comparáveis. Registrar aprovação e manter histórico imutável para o CDL.

## Verificação e capturas

- Modelo: `node experimentos/tests/integrated-history.test.mjs` e `node experimentos/tests/model.test.mjs`.
- Navegador: `node tests/historico-integrado.cjs`, `node tests/check-iteracao-2.cjs` e `node experimentos/tests/browser.cjs` com servidor de prototipação e Chromium. O teste integrado valida Viewer, autorização, rolagem, filtros, Gold, ampliação, exportação, telas de área, P08 e 390 px. O código CDL de teste é fornecido em variável de ambiente.
- [Capturas desktop e mobile](screenshots-historico/index.html).
