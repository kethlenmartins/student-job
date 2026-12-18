# Fase 1 — reconciliação dos indicadores

Fonte: Gold histórica `scp_03.csv` de cada pesquisa, lida por [`historical.py`](../agents/python/student_job_agent/historical.py). O produto versionado guarda metadados de cada métrica, incluindo numerador, denominador, população, versão, cobertura, comparabilidade `not_comparable` e SHA-256. As contagens foram calculadas, não inseridas como valores de tela. O construtor apenas usa as contagens esperadas como gate de integridade.

| Pesquisa | Registros CSV | Soma por área | Júnior | Pleno/Sênior | Liderança | Não informado | SHA-256 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 2025 snapshot-10 | 19.293 | 19.293 | 5.200 | 9.671 | 1.540 | 2.882 | `6f18a802387723f69c8431f57d2283de1c6f4ef536cebc8e637597a795fddda5` |
| 2026-07 | 15.514 | 15.514 | 3.431 | 7.357 | 1.573 | 3.153 | `c8025fbfe8eccfc12e5a155bbe640cd5b7ccd948b8230ece5c7cf2d91429476a` |
| 2026-11 | 11.502 | 11.502 | 2.642 | 5.350 | 1.036 | 2.474 | `045d1e603c33e5c5967cb5cd216a8a6b30b8e666c44fa2abc50b7dc9c305201e` |

Fórmulas: população = linhas do snapshot; `AREA-01` = linhas por `area`; `AREA-02` = `AREA-01 / população × 100`; `LEVEL-01` = linhas por nível, incluindo `n/f` como Não informado; `AREA-03` = linhas por nível dentro da área; `TITLE-01` = frequência literal de `Cargo` na área; `COV-01` = linhas com valor conhecido / população. Referências: [`scp_comparativo.ipynb` células 4 e 6](../../webscrapping/versao3/analytics/scp_comparativo.ipynb), [`scp_04.ipynb` célula 26](../../webscrapping/versao3/analytics/scp_04.ipynb) e [catálogo auditado](notebook-metric-catalog.md). A referência de célula é ordinal 1-based no JSON do notebook.

`n/f`, `n/e` e vazio permanecem ausentes; nunca são zero. Para senioridade, o ausente recebe categoria visual própria e continua no denominador. Um valor não reconhecido recebe a categoria distinta `Categoria desconhecida`, preservando o texto original. Títulos são **observados literalmente**, sem inferir cargo canônico. Não há join Silver–Gold, comparação automática entre pesquisas, salário observado mensal ou grafo real. Snapshot-10 não foi declarado publicação oficial.
