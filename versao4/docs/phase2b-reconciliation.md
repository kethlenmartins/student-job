# Fase 2B — reconciliação e testes

Cálculos independentes com `csv.DictReader` sobre cada Gold `scp_03.csv`, sem reutilizar as coortes materializadas:

| Pesquisa | Linhas | IA=1 | IA em Desenvolvimento / vagas da área | IA em Júnior / vagas do nível | IA em Desenvolvimento+Júnior / vagas | `sk_ingles=1` | Inglês com IA=1 | Faixas salariais válidas |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2025 snapshot-10 | 19.293 | 1.523 | 313 / 6.998 | 175 / 5.200 | 29 / 1.553 | 3.673 | 402 | 2.494 |
| Julho/2026 | 15.514 | 3.837 | 1.065 / 4.758 | 400 / 3.431 | 103 / 865 | 2.901 | 771 | 0 |
| Novembro/2026 | 11.502 | 3.334 | 962 / 3.493 | 338 / 2.642 | 90 / 698 | 2.098 | 677 | 0 |

Faixas 2025, por contagem independente: `|- 2`: 42; `2 |- 5`: 1.636; `5 |- 10`: 591; `10 |- 30`: 169; `30 |-`: 56. Soma: 2.494. A planilha `analise_salario_por_nivel.xlsx` tem quantidades 933, 386, 1.044 e 131 (também 2.494), mas seus valores centrais são derivados de faixas e não são publicados como salários observados.

Fórmulas: P(IA|área)=IA=1 na área / flags IA válidas na área; P(área|IA)=IA=1 na área / todas as IA=1 no filtro. Inglês segue `sk_ingles=1 / sk_ingles∈{0,1}`. Diferença de competência = P(skill|IA=1)−P(skill|IA=0), em pontos percentuais; lift = razão dessas prevalências. Qui-quadrado de Pearson usa tabela 2×2 de flag skill × flag IA, sem Yates, apenas com frequências esperadas ≥5; V de Cramér = √(χ²/N) para 2×2. Flags inválidas saem só da base correspondente; não viram zero. Filtro IA não restringe a base da própria prevalência geral de IA.

Baseline antes de editar: 19 testes Python, `npm test`, build e `pnpm check` passaram. `npm run test:browser` falhou antes das asserções com `listen EPERM 127.0.0.1`, como na Fase 2A; esta execução não aprova Playwright. Após as mudanças, testes Python, JavaScript, build e tipos foram repetidos. As asserções Playwright foram ampliadas para IA, inglês, salário e setor, mas dependem de execução em ambiente que permita servidor e Chromium. O Viewer e os testes de regressão das fases anteriores permanecem na suíte.
