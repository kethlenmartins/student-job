# Catálogo de regras dos notebooks históricos

Referência: células **1-based na ordem do JSON** dos notebooks em [`webscrapping/versao3/analytics/`](../../webscrapping/versao3/analytics/); inspeção estática, sem execução. As versões originais de 2025 ficam em [Drive/notebooks](https://drive.google.com/drive/folders/1xIDwvCiTXdrtf-mi1BCEV0Q7_FnbN_8k). A [matriz de linhagem](https://drive.google.com/file/d/18dT1mjq3J5cuiEWQhRoTpGgCuvVi2hlS/view) confirma que os notebooks V3 do Git não são arquivos byte a byte idênticos aos originais de 2025; as referências abaixo descrevem a implementação V3, não uma reexecução histórica.

| Notebook/célula | Entrada → saída | Regra observada | Denominador/risco |
| --- | --- | --- | --- |
| `scp_01` 4, 7, 11–14 | `vagas_enriquecidas.csv` → `scp_01.csv` | seleciona/renomeia `Empresa`, `Funcao`→`Cargo`, `Localização`→`Local`, salário e skills; regex de títulos tech | resultado é população filtrada, não toda Silver; URL é descartada |
| `scp_02` 4–5, 9–10, 13–15 | `scp_01.csv` + `criterios.xlsx` → `scp_02.csv` | classificação de área, tipo, nível, localidade e faixa salarial por listas ordenadas/prioridade; remove títulos conforme regex | `n/f`/`n/e` explícitos; 2025 e 2026 usam critérios diferentes |
| `scp_03` 4–5, 9, 11, 13–14 | `scp_02.csv` + critérios de skills/IA → `scp_03.csv` | regex e sinônimos por skill geram flags `sk_*`; `IA` começa em 0 e vira 1 quando regra casa | denominador para prevalência deve ser população elegível com texto; flags não medem intensidade |
| `scp_comparativo` 4, 6 | `scp_02` 2025/2026 | área e nível: `value_counts()/len(df)` | ausentes precisam aparecer; comparação de taxonomias exige gate |
| `scp_comparativo` 8, 10 | `scp_02` 2025/2026 | top UF sem `n/f`; modalidade só nacional/remoto/híbrido, percentual sobre soma das categorias aceitas | cobertura e categoria híbrida mudam; não comparar automaticamente |
| `scp_comparativo` 12, 14, 16 | `scp_03` 2025/2026 | soma de flags hard/soft; interseção de colunas de skills; por área divide pelo total da área | múltiplas skills/vaga; percentuais não são partições; `sk_*` equivalente só após dicionário |
| `scp_comparativo` 18 | planilha salarial 2025 + `scp_01` 2026 | salário de 2026 classificado por nível; fonte 2025 é planilha | planilha salarial `Paulo` não foi localizada; snapshot-10 tem homônima sem identidade provada |
| `scp_comparativo` 20, 22 | `scp_03` 2025/2026 | `sum(IA)/len(sk)` e flags de idiomas `sum()/len(sk)` | IA e menção a idioma, não exigência de inglês |
| `scp_04` 1, 6–12, 15 | `scp_03` + critérios | ranking por área/nível, domínios e skills; `sum(sk_*)/N` | algumas células usam `id_vaga` temporário por linha; não é chave do CSV |
| `scp_04` 13–14, 26 | `scp_03`/`scp_02` | recorte júnior, termos de cargo e frequência de títulos por área | não equivale a taxonomia de cargo canônico revisada |
| `scp_04` 17–24 | `scp_02/03` e 2025 externo | termos LLM, IA/ML e coocorrência | regras adicionais não persistidas nos CSVs; exige versionar derivação |
| `scp_analise_softskills` 6–10, 14 | `scp_02` | amostras e análise salarial por ponto médio de faixa | amostra não é população; ponto médio não é salário observado individual |

## Fórmulas candidatas, sujeitas à população e versão

`N_area = count(linhas scp_02 onde Area=a)`; `participacao_area = N_area/N_scp02`. `N_skill = sum(sk_x=1)`; `prevalencia_skill = N_skill/N_elegivel_com_texto`. `N_IA = sum(IA=1)`; `prevalencia_IA = N_IA/N_scp03` se o critério daquela versão assim define elegibilidade. `variação_pp = p_atual − p_anterior`; `variação_relativa = (atual − anterior)/anterior`, indefinida se anterior é zero. Salário requer unidade homogênea, amostra válida e política de faixa; não usar mediana ou boxplot de pontos médios como se fossem observações.

O [catálogo V4](04-metrics-visualization-catalog.md) e [`metrics.py`](../agents/python/student_job_agent/metrics.py) definem métricas futuras por `job_id` distinto e denominadores explícitos. Os notebooks históricos em geral contam linhas; essa equivalência só é segura após confirmar uma vaga por linha e identidade dentro de cada snapshot. A matriz detalhada está em [visualization-data-mapping.csv](visualization-data-mapping.csv).
