# Fase 2 — reconciliação

Os três produtos foram refeitos das Golds preservadas, com os hashes da Fase 1. A contagem independente abaixo percorreu cada CSV por `csv.DictReader`, sem reutilizar `historical.py`, e coincidiu com `SKILL-02` e `AI-01` materializados.

| Pesquisa | Linhas | IA=1 / IA válida | `sk_python=1` / flag válida | Python em Desenvolvimento + Júnior |
| --- | ---: | ---: | ---: | ---: |
| 2025 snapshot-10 | 19.293 | 1.523 / 19.293 | 3.535 / 19.293 | 190 |
| 2026-07 | 15.514 | 3.837 / 15.514 | 2.393 / 15.514 | 113 |
| 2026-11 | 11.502 | 3.334 / 11.502 | 2.031 / 11.502 | 79 |

`SKILL-01 = count(sk_x=1)`; `SKILL-02 = SKILL-01 / count(sk_x ∈ {0,1}) × 100`; `AI-01 = count(IA=1) / count(IA ∈ {0,1}) × 100`. Cada denominador é recontado após o filtro. Uma flag zero é negativa válida; vazio, inválido e coluna ausente não são zero. O teste unitário usa `1`, `0` e `invalid` para confirmar denominador 2/3 e bloqueio por coluna faltante. O teste JavaScript reconcilia rankings e IA das três pesquisas com os registros Python, população de perfis, filtros combinados e ausência de resultado. Os indicadores Fase 1 e seus totais não mudaram.

Referências metodológicas: `scp_03.ipynb` células 9–14 (regex, sinônimos, `sk_*` e IA), `scp_comparativo.ipynb` células 12–22 (somas/área, IA/inglês), `scp_04.ipynb` células 13–26 (títulos e IA/ML) e `scp_analise_softskills.ipynb` (soft skills). Os termos LLM adicionais de `scp_04` não sobrevivem como flag própria no Gold e não foram reconstruídos. Títulos são literais; o índice interno `id_vaga` do notebook não existe no CSV. A ordenação usa contagem decrescente e nome crescente em empate.

Baseline antes das mudanças: três testes históricos Python, `npm test` e `npm run build` passaram. `npm run test:browser` parou antes de iniciar em `listen EPERM 127.0.0.1`; nenhuma asserção do navegador foi executada neste ambiente. A tentativa isolada de iniciar o Chromium terminou em `FATAL:content/browser/sandbox_host_linux.cc:41 ... Operation not permitted`, mesmo com `--no-sandbox`. As falhas antigas em `experimentos/tests/browser.cjs:47` (timeout de tooltip) e `tests/check-iteracao-2.cjs:216` (`Failed to fetch`) constam do relatório Fase 1 antes desta implementação; não há evidência de regressão da Fase 2, mas sua causa exata não pôde ser reproduzida aqui. Após as mudanças passaram 19 testes Python, testes JavaScript do protótipo, reconciliação JavaScript de competências, build e `pnpm check`. O bloqueio do socket e do navegador impede uma conclusão para a suíte Playwright e para desktop/mobile em navegador real.
