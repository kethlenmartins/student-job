# Matriz de completude funcional — CDL histórico

Comparação com `feat/cdl-viewer-prototype:versao4/design/prototype/app.js` e `experimentos/`, mais `frontend-inventory.md` e `visualization-data-mapping.csv`. Estado da branch após Fase 2B; cada linha considera as três pesquisas sem declarar comparabilidade temporal.

| Visualização prevista no protótipo | Fonte/indicador | Filtros necessários | Estado no CDL histórico | Motivo e viabilidade |
| --- | --- | --- | --- | --- |
| População, áreas, senioridade, títulos | Gold `scp_03`; MKT/AREA/LEVEL/TITLE | pesquisa, área | implementado Fase 1 | Contagens reais; título literal, sem cargo canônico |
| Hard/soft, competências por área e senioridade | 134 flags `sk_*`; SKILL-01/02 | pesquisa, área, nível, título, categoria, IA | implementado Fase 2A | Menção, não exigência; catálogo versionado |
| IA geral e por área | Gold `IA`; AI-01 | pesquisa, área | implementado Fase 2B | Mostra P(IA\|área) e P(área\|IA) separadamente |
| IA por senioridade, área×nível, título | Gold `IA` + dimensões Gold | pesquisa, área, nível, título | implementado Fase 2B | Títulos classificados por suporte ≥5; demais consultáveis |
| Competências com/sem IA e associação | `sk_*`, `IA` na mesma Gold | pesquisa, área, nível, título, categoria | implementado Fase 2B | Diferença, lift e V de Cramér com pressupostos; sem causalidade |
| Inglês exigido no original | `sk_ingles` é menção | pesquisa, área, nível, título, IA | implementado como **menção** Fase 2B | Exigência indisponível; flag não codifica requisito |
| Outros idiomas | flags com Tipo=`idioma` na aba `skills` | pesquisa, área, nível, título, IA | implementado Fase 2B | Oito idiomas disponíveis no catálogo |
| Salário por nível/área e boxplot | 2025 Gold tem faixas; 2026 Gold sem valores | pesquisa, área, nível, título, IA | faixas/cobertura 2025; cobertura zero 2026 | Média/mediana/boxplot não sustentados como observações individuais; Silver 2026 sem ligação Gold |
| Salário × IA do protótipo | 2025 Gold tem faixas + IA; 2026 não | pesquisa, área, nível, IA | faixas 2025 filtráveis por IA | Simulação do protótipo não usada |
| Setores e aplicações | `mercado.js` é transcrição, Empresa em Silver/`scp_01` | pesquisa, empresa/setor | diagnóstico Fase 2B, gráfico indisponível | Sem taxonomia setorial nem junção empresa–Gold comprovada; Fase 5 |
| Knowledge Graph | pesos ilustrativos em `grafo/data.js` | pesquisa, área, título, competência | indisponível | Relações curadas fora desta etapa; Fase 3 |
| UF/modalidade | UF parcial na Gold; modalidade ausente | pesquisa, área, nível, UF | não integrado | Falta contrato/normalização para vista histórica; modalidade não consta `scp_03` |
| Série histórica/variação | notebooks comparativos, `legacy.js` | pesquisa/período, método comparável | indisponível | Metodologias/snapshots não homologados para tendência |
| Revisão Silver/publicação | Silver + estado operacional simulado | status, fila, vaga | fora do modo histórico | Fluxo de curadoria distinto; publicação vigente preservada |
| Laboratório 15 filtros | `experimentos/data.js` sintético | dimensões variadas | laboratório existente, separado | Setor, salário numérico e outras dimensões não existem na Gold histórica |

Estado “indisponível” é reservado a falta de dado ou método: setor e grafo. IA, idiomas e faixas salariais 2025 tinham dados e receberam análise nesta etapa. Remuneração 2026 mostra cobertura específica e fonte inspecionada, sem usar fixture.
