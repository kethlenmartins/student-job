# Decisões: revisão de rodada, Knowledge Graph e simplificação

Tudo aqui é demonstrativo. Nenhum backend, Supabase, Worker, agente Python, R2, contrato ou pipeline V3 foi alterado, e a integração com o Google Drive continua fora desta etapa (ADR 0002).

## Knowledge Graph

**Biblioteca.** Cytoscape.js 3.35.1, com as extensões fCoSE e Dagre. O protótipo não tem bundler, então as distribuições UMD (todas MIT) são copiadas para `vendor/` por `npm run vendor` e carregadas sob demanda, só quando um grafo aparece. Isso mantém a stack existente.

**Componente.** `grafo/knowledge-graph.js` é reutilizável. O mesmo código atende a página de área, o diálogo, o laboratório e a tela cheia, em três modos:

| Modo | Controles |
| --- | --- |
| Viewer | Busca, centralizar, ajustar, tela cheia, tabela, reduzir para a vizinhança e mostrar todas as entidades. Sem layouts, filtros nem fixação |
| CDL | Tudo do Viewer, mais layouts, filtros de tipo, de relação e de peso, fixar nós e restaurar layout |
| Laboratório | Tudo do CDL, mais conjuntos, densidade, tamanho dos nós, rótulos, espessura por peso e medição de desempenho |

**Posições preservadas.** Todas as entidades aparecem ao abrir o grafo. Selecionar, filtrar, reduzir para o nó e seus vizinhos diretos ou voltar ao grafo completo só alteram classes e visibilidade; nenhum layout roda. O layout executa na criação e ao trocar de layout. "Restaurar layout" devolve as posições do último layout. Nós fixos permanecem onde estão mesmo quando o layout é trocado. A mesma instância é reencaixada quando o app redesenha a página, por isso nada se perde.

**Layouts.** Concêntrico é o padrão para grafos com um centro (área → cargos → competências). Dagre e árvore atendem leitura hierárquica; fCoSE e CoSE atendem exploração por força. O fCoSE tem partida aleatória, então seu resultado varia entre execuções.

**Semântica visual.** Cor do nó por tipo (tokens existentes), traço da aresta por relação (sólido ou tracejado), espessura por peso, e cor da aresta por variação na comparação histórica (aumentou, diminuiu, nova, removida, estável), sempre com legenda.

**Dados.** As relações da área derivam das fixtures de perfis (`fixtures.js`); os pesos são ilustrativos e rotulados. Os conjuntos de 150, 600 e 1.500 nós são gerados de forma determinista (semente fixa, entidades nomeadas "Cargo 001", "Hard 0001") e rotulados como sintéticos. A comparação histórica usa os pesos reais das fixtures de cada rodada.

**Acessibilidade.** O canvas não é navegável por teclado. Em seu lugar há a tabela de entidades e relações (que acompanha filtros e redução), controles reais (botões, campos, selects) para todas as ações, e o painel de detalhes com vizinhos clicáveis.

**Defeitos reais encontrados e corrigidos pelos testes.**
1. A Cytoscape guarda em cache a posição do contêiner; abrir "Filtros" acima do canvas deslocava a página sem avisá-la e os cliques erravam o alvo por centenas de pixels. O cache agora é invalidado a cada interação.
2. Enter na busca disparava a busca duas vezes (Enter e o `change` ao sair do campo), recentralizando depois de um "Ajustar".
3. Animações de pan e zoom sobrescreviam o "Ajustar" em curso. Centralizar e ajustar passaram a ser instantâneos.
4. `cy.center` incluía o rótulo no cálculo e deslocava o nó do centro.
5. A linha de status do grafo era removida junto do texto "Carregando…".

## Revisão de rodada

**Estado de trabalho separado.** A curadoria de cada versão candidata (`rodada:versão`) fica no servidor de simulação, num registro próprio, sem relação com `history` (as publicações). Publicar acrescenta ao histórico e nunca altera publicações anteriores. Uma rodada publicada passa a ser somente leitura, e o servidor recusa edições com 409.

**Silver × Gold.** A Silver de cada rodada é a base das fixtures mais registros que existem só nela (fora do escopo tech, no exterior, sem descrição, com inconsistência e com título ainda sem cargo). A Gold é derivada: vagas elegíveis, com cargo canônico e área tratada. Na Alfa, a Silver tem 254 registros e a Gold 192 (gold-1) ou 216 (gold-2). Registros excluídos nunca entram na Gold, e o CSV Gold exporta só a Gold.

**Curadoria.**
- Cargos: aprovar sugestões, trocar o cargo canônico, agrupar títulos, criar cargo canônico e revisar a área. Individual e em lote. A sugestão vem de equivalência de título; **não há pontuação de confiança**, porque não existe modelo real por trás.
- Competências: as palavras-chave da coleta ficam separadas das competências identificadas nas descrições. Os termos candidatos podem ser aprovados como nova competência, associados a uma existente ou rejeitados.
- Cada ação recalcula Gold, área tratada, indicadores, bloqueadores, qualidade e comparação.

**Bloqueadores × informativos.** Bloqueiam a revisão: títulos sem cargo canônico, cargo canônico sem área e termos ambíguos sem decisão. São apenas informativos: salário ausente, senioridade não informada, possíveis duplicidades, inconsistências, vagas sem município e termos aguardando revisão. A ausência de salário nunca bloqueia.

**Fluxo.** Em revisão → Revisada → Aprovada → Publicada. O servidor impõe as transições: só se marca como revisada sem bloqueadores, só se aprova o que está revisado e só se publica o que está aprovado na mesma revisão. Qualquer alteração depois de revisar ou aprovar **invalida** a aprovação daquela versão (volta a Em revisão); a revisão pode ser reaberta. A aprovação mostra um resumo (alterações do CDL, efeito na Gold e pendências) e a publicação é uma ação explícita e separada, com confirmação.

**Comparação.** Reaproveita `historicalData` (que ganhou a opção de receber linhas injetadas) e `comparisonBars` (extraído do P08 para um módulo compartilhado), preservando as regras de comparabilidade. Comparar a candidata, que é sintética, com a publicação vigente real aparece como "Não comparável", como deve ser.

## Simplificação textual

Critério: manter unidades, fontes, cobertura, comparabilidade e a marcação de dados sintéticos; tirar tudo o que apenas descreve a tela ou ensina a usá-la.

Removido: descrições sob os títulos dos laboratórios, "Como interagir", "deslize o gráfico", "selecione um nó", parágrafos explicativos do LAB-02 e do LAB-04, dois parágrafos nos perfis de cargo. Recolhido em seções expansíveis: metodologia e cobertura, e o motivo de comparabilidade quando a série é comparável. Avisos de "não comparável", "com ressalvas" e "pendente" continuam visíveis.

Medido nas 13 telas existentes: 3.569 palavras visíveis, reduzidas para 3.318 (−7%). A queda é pequena porque a maior parte do texto é dado (nomes de categorias e valores); os parágrafos explicativos restantes são, em sua maioria, fonte, unidade e disponibilidade.

## Limitações

**Dados e fluxo**
- Silver, Gold, termos e empresas são sintéticos. Só a Rodada Alfa e a Beta têm bancada.
- A projeção pública simulada (o que o Viewer recebe ao publicar) continua vindo de snapshots fixos. A curadoria afeta a bancada e a comparação, mas não os números que o Viewer exibe após a publicação.
- O servidor confia no total de bloqueadores informado pelo navegador ao marcar como revisada. Num sistema real, esse cálculo teria que ser do servidor.
- Sem trilha de auditoria, sem histórico de desfazer (exceto nos termos), sem concorrência (a última gravação vale; há apenas um contador de revisão) e sem autenticação.
- Os campos de Silver e Gold da bancada são locais ao protótipo; não foram conferidos campo a campo com o documento de contratos de dados.

**Grafo**
- No celular, o canvas captura os gestos de toque; para rolar a página é preciso tocar fora dele.
- O canvas não é navegável por teclado (há a alternativa tabular).
- fCoSE não foi medido em 1.500 nós; o padrão desse conjunto é o concêntrico. As medições de desempenho são desta máquina.
- A biblioteca (cerca de 1,2 MB) é carregada na primeira vez que um grafo aparece, sem empacotamento.

**Validação**
- Só Chrome 158 headless. Toque simulado por CDP, sem dispositivo real. Sem Firefox, Safari nem leitor de tela.
- O axe-core cobre um subconjunto automático das regras WCAG 2.x A e AA, restrito à bancada e ao grafo; não substitui revisão manual.
- A redução de texto é pequena em volume; a avaliação de qualidade é qualitativa.

**Operação**
- O servidor Python não recarrega sozinho: depois de atualizar o código é preciso parar e iniciar `npm start` de novo, ou a rota `/cdl/` responde 403 do código antigo.
