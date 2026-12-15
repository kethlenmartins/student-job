# Relatório de validação

Data: 11/12/2026. Branch `feat/cdl-viewer-prototype`. Ambiente: macOS, Node 26.3, Python 3.14.7, Chrome 158 headless conectado por CDP com perfil temporário (o Chromium do Playwright não foi instalado). Decisões e limitações: [DECISOES-REVISAO-E-GRAFO.md](DECISOES-REVISAO-E-GRAFO.md).

## Resultado

| Verificação | Resultado |
| --- | --- |
| `npm test` (modelo e histórico) | Passou: 1.020 vagas, 34 gráficos, 12 rodadas históricas |
| `npm run test:browser` | Passou, código 0, **7 especificações** |
| `npm run build` | Passou; todos os imports resolvem em `dist/` |
| Varredura de telas | **19 telas × 4 larguras (320, 390, 768, 1440 px) = 76 combinações**: 0 com estouro horizontal, 0 com erro de console, 0 com requisição falha |
| Acessibilidade (axe-core 4.14) | Bancada (6 módulos) e grafo: 16 a 21 regras WCAG 2.x A/AA aprovadas por tela, 0 violações |

### Especificações de navegador

| Especificação | Valida |
| --- | --- |
| `tests/acesso-cdl.cjs` | Viewer em `/` e CDL em `/cdl/`: sem login, sem botões entre ambientes, links do CDL sempre dentro de `/cdl/`, barra do Viewer só com "Estudo" |
| `tests/check-iteracao-2.cjs` | Filtros, treemap, comparações, CSV, popups, tooltips, foco, grafo na área e no laboratório, mobile |
| `tests/historico-integrado.cjs` | Viewer, seleção independente, filtros, laboratório, P08, CSV, mobile |
| `experimentos/tests/browser.cjs` | Rotas, seleções, exportação, duas rodadas, bloqueios, cascata, cross-filter, 390 px |
| `tests/grafo.cjs` | Veja abaixo |
| `tests/revisao.cjs` | Veja abaixo |
| `tests/publicacao.cjs` | Viewer sem acesso às rotas do CDL, prévia em nova aba, bloqueadores impedem a revisão, exportação do CSV Gold, curadoria, Revisada → Aprovada → Publicada (aprovar não publica), duas publicações com ↑ ↓ →, versão publicada somente leitura (409) |

## Cobertura do que foi pedido na validação

| Item | Como foi validado |
| --- | --- |
| Arraste de nós com mouse | `grafo.cjs`: só o nó arrastado muda de posição, no Viewer e no CDL |
| Arraste com toque | `grafo.cjs`: gesto de dedo por CDP (`touchStart`, `touchMove`, `touchEnd`) em contexto móvel; só o nó arrastado se move |
| Preservação de posições | `grafo.cjs`: selecionar nó e aresta, reduzir a vizinhança, restaurar o grafo completo, filtrar tipo, relação e peso, buscar e tela cheia não movem os nós |
| Filtros do grafo | Tipo de nó, relação e peso mínimo |
| Seleção e redução | Todas as entidades aparecem ao abrir; nó, aresta, redução à vizinhança direta e restauração; busca por entidade oculta pela redução restaura a vista completa |
| Fixar, layouts, restaurar | Nó fixo não se move, nem ao trocar o layout; Dagre, fCoSE, restaurar devolve o nó |
| Tabela acessível, tela cheia | `grafo.cjs` |
| Laboratório de grafos | Conjuntos de 150, 600 e 1.500 nós, densidade, tamanho dos nós, rótulos, medição de quadros, legenda de variação histórica |
| Curadoria individual e em lote | `revisao.cjs`: aprovar, alterar, agrupar, criar cargo, revisar área, aprovar e rejeitar termos, associar |
| Atualização dos indicadores | `revisao.cjs`: a Gold sobe, o contador de bloqueadores cai e a área tratada acompanha o cargo canônico |
| Separação candidata × vigente | `revisao.cjs`: a publicação vigente é idêntica antes e depois da curadoria; o Viewer recebe 403 no estado de trabalho e na bancada |
| Fluxo de aprovação e publicação | `revisao.cjs` e `publicacao.cjs`: bloqueadores, revisada, resumo, aprovada, publicada; alterar depois de revisar ou aprovar invalida; reabrir; o servidor recusa transições fora de ordem (409) |
| Responsividade 320, 390, 768, 1440 | Varredura das 19 telas; `grafo.cjs` e `revisao.cjs` repetem nas telas novas |
| Sem cortes horizontais | `scrollWidth − innerWidth ≤ 0` em todas as combinações |
| Acessibilidade | axe-core na bancada e no grafo |
| Ausência de regressões | As cinco especificações originais continuam verdes, adaptadas apenas onde a interface mudou de propósito (login por rota, revisão, grafo) |

## Ocorrências durante a validação

Os testes encontraram defeitos reais, todos corrigidos:

1. O cache de posição do contêiner da Cytoscape fazia os cliques errarem o alvo quando algo acima do canvas mudava de altura.
2. Enter na busca do grafo disparava a busca duas vezes e recentralizava depois de "Ajustar".
3. Animações de pan e zoom sobrescreviam o ajuste em curso.
4. O texto "Carregando…" removia, sem querer, a linha de status do grafo.
5. Estouro horizontal em 320 px, anterior a esta etapa (colunas `1fr` e um `select` de largura `max-content`).
6. Um aviso de "Método B" ficou recolhido na simplificação; avisos de comparabilidade só podem ser recolhidos quando a série é comparável.
7. `tests/grafo.cjs` mostrou um erro do próprio teste (comparar posições de nós ocultos); o critério correto é "nós que já estavam visíveis".

## Limites desta validação

- Só Chrome 158 headless. O toque é simulado por CDP, sem dispositivo real; sem Firefox, Safari nem leitor de tela.
- O axe-core é uma verificação automática de um subconjunto das regras e foi aplicado à bancada e ao grafo, não à página inteira.
- O fCoSE não foi medido em 1.500 nós. As medições de desempenho são desta máquina.
- A comparação com a versão exportada continua por identidade de arquivos (etapa anterior) e pela suíte original, sem comparação visual pixel a pixel.
- Revisei visualmente por imagem o grafo, a bancada e as telas das etapas anteriores citadas; as demais telas foram validadas por medidas e testes.
- A simplificação textual foi medida em palavras visíveis (−7% nas 13 telas existentes); a avaliação de qualidade é qualitativa.
- O servidor de demonstração na porta 3000 (iniciado por você antes das mudanças de rota) precisa ser reiniciado para refletir o código atual.

## Capturas

`../homologacao/screenshots/`: uma captura por tela em 390 px e em 1440 px (`390-*.png`, `1440-*.png`) para as 19 telas, mais recortes do grafo (`grafo-*`), da bancada (`revisao-*`) e `relatorio-validacao.json` com o resultado das 76 combinações.
