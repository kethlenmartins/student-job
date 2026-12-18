# Auditoria salarial das pesquisas históricas

Inspeção somente leitura dos CSVs preservados, `Códigos Webscrapping (10).zip`, planilhas 2025, notebooks `scp_analise_softskills` e `scp_comparativo`, Silver local de julho e novembro, e `fontes.js`. Nenhuma coleta, classificação ou junção foi executada. `Preenchido` exclui vazio, `NF`, `n/f` e `n/e`. `R$ legível` indica somente padrão textual de moeda; não valida periodicidade nem uso analítico.

| Pesquisa / fonte | População | Preenchido | R$ legível | Horário explícito | Área + nível | Uso permitido |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| 2025 `scp_01.csv` snapshot-10 | 19.655 | 2.589 | 2.589 | 109 | não | Auditoria da origem bruta; não cruzar com Gold por posição |
| 2025 `scp_02.csv` | 19.293 | 2.494 faixas válidas | não se aplica | convertido no critério | sim | Faixas por área e senioridade |
| 2025 `scp_03.csv` | 19.293 | 2.494 faixas válidas | não se aplica | convertido no critério | sim | Faixas por área, senioridade, IA e título |
| Julho/2026 Silver `vagas_unicas.csv` | 123.737 | 32.758 | 32.758 | 514 | não | Cobertura bruta da Silver; sem junção provada com Gold |
| Julho/2026 `scp_01/02` | 15.869 / 15.514 segundo linhagem | não auditável localmente | não auditável | não auditável | `scp_02`: sim | Arquivos não disponíveis no checkout nem localizados pela conexão Drive nesta sessão |
| Julho/2026 `scp_03.csv` | 15.514 | 0 | não se aplica | não se aplica | sim | Cobertura zero, distribuição indisponível |
| Novembro/2026 Silver `vagas_unicas.csv` | 82.910 | 22.591 | 22.591 | 344 | não | Cobertura bruta, sem área/nível |
| Novembro/2026 Silver `vagas_enriquecidas.csv` | 15.809 | 2.393 | 2.393 | 64 | não | Cobertura da amostra enriquecida, sem área/nível |
| Novembro/2026 `scp_01.csv` | 11.506 | 1.572 | 1.572 | 47 | não | Cobertura anterior à redução para `scp_02` |
| Novembro/2026 `scp_02.csv` | 11.502 | 0 | não se aplica | não se aplica | sim | Cobertura zero |
| Novembro/2026 `scp_03.csv` | 11.502 | 0 | não se aplica | não se aplica | sim | Cobertura zero, distribuição indisponível |

Na Gold 2025, 16.799 valores são sentinelas (`n/e` ou `n/f`); as 2.494 faixas são `|- 2` (42), `2 |- 5` (1.636), `5 |- 10` (591), `10 |- 30` (169), `30 |-` (56), em **R$ mil/mês conforme a planilha de critérios**. Os 109 registros por hora em `scp_01` passaram pelo lookup da planilha; não há base para reinterpretar cada linha Gold como salário horário individual. Fora da Gold 2025, a periodicidade dos valores brutos sem “por hora” não é explicitada no texto; não os tratamos automaticamente como mensais. As fontes usam R$ textual, não há evidência de moeda estrangeira nas contagens auditadas.

A aba `salario` de `criterios.xlsx` contém colunas de mínimo/máximo por hora e por mês, média mensal e faixa. `analise_salario_por_nivel.xlsx` registra quatro níveis e quantidades 933, 386, 1.044 e 131 (soma 2.494), mas médias e medianas são derivadas de faixas/pontos médios nos notebooks. Não são salários individuais observados; por isso o CDL não publica média, mediana, quartil ou boxplot. O notebook `scp_comparativo` trata valores em R$ mil e aplica aproximações próprias para 2026, sem preservar correspondência com a Gold atual. `scp_analise_softskills` também extrai ponto médio textual. Essas fórmulas permanecem referência metodológica, não métricas homologadas desta etapa.

O estudo original transcrito em `fontes.js:salarios` fornece **referências externas por cargo**, separadas das três Golds; não têm população nem chave para serem anexadas como remuneração observada destas pesquisas. O protótipo também contém simulação de salários por IA; ela não entra no módulo histórico.

Silver tem URL, mas `scp_01`/`scp_02`/`scp_03` não preservam URL ou `job_id`. Título, empresa e ordem não provam identidade entre linhas. Para 2026, uma análise de salário por área/senioridade dependeria de uma ligação auditada ou de fonte classificada que retenha salário; não será inferida aqui.

As contagens de fontes complementares e SHA-256 de seus arquivos disponíveis são regeneradas em `build_historical.py` e aparecem no produto `historical-products.json` sob `salary.related_sources`. Quando uma fonte local não está disponível, o produto não inventa contagens. Os três hashes Gold seguem no manifesto da Fase 1.
