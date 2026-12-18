# Esquemas históricos e limites de uso — fase 0

Leitura somente, em 18/12/2026. Os CSVs de novembro e Silver de julho foram lidos localmente com `csv.DictReader`; os três ZIPs originais de 2025 foram lidos com `zipfile`; o [`scp_03` Gold de julho](https://drive.google.com/file/d/1o_VmspaQ8NHMzQFNnyp68P2670JhYcjR/view) foi lido integralmente do Drive com parser que respeita aspas. As demais contagens de julho são as do [relatório de linhagem](https://drive.google.com/file/d/18dT1mjq3J5cuiEWQhRoTpGgCuvVi2hlS/view) e do [acervo de recuperação](https://drive.google.com/file/d/161yGt8UL_gokFE3LV9BGuYgmVXHdg-SR/view). Pastas: [2025](https://drive.google.com/drive/folders/1kqBm12AJNHLnTXyMQkdzUzXQpVetOQrr), [Silver julho](https://drive.google.com/drive/folders/10zNwCi-528neiQdebEwSW2zXwhyJkIpM), [Gold julho](https://drive.google.com/drive/folders/1uhgGh6a1Hsy-wj2kFLT7EijRHkv7Cahp), [Silver novembro](https://drive.google.com/drive/folders/1c2QGMuTHSR3qFheMlJcBdJCjbXVlfncZ), [Gold novembro](https://drive.google.com/drive/folders/1IB0ewa5d1eB-kY3Jts-VmticN7E3Y4k6).

## Granularidade e cardinalidade

| Pesquisa/artefato | Linhas de dados | Colunas | Grão/identidade |
| --- | ---: | ---: | --- |
| 2025 `snapshot-01`: `scp_02`, `scp_03` | 19.482 cada | 8, 70 | linha analítica por vaga, sem chave estável preservada |
| 2025 `snapshot-paulo`: `scp_02`, `scp_03` | 19.293 cada | 8, 70 | idem; `scp_01` compartilhado com snapshot-10 |
| 2025 `snapshot-10`: `scp_02`, `scp_03` | 19.293 cada | 9, 141 | idem; preferência analítica do acervo, sem status de publicação oficial |
| Julho/2026 Silver `vagas_unicas` | 123.737 | 10 | URL distinta em todas as linhas inspecionadas localmente |
| Julho/2026 Gold histórica `scp_01/02/03` | 15.869 / 15.514 / 15.514 | 5 / 9 / 141 no cabeçalho `scp_03` | linha analítica; chave URL perdida após `scp_01` |
| Novembro/2026 Silver `vagas_unicas` | 82.910 | 10 | URL distinta em todas as linhas locais |
| Novembro/2026 Silver `vagas_enriquecidas` | 15.809 | 18 | URL distinta; acrescenta `queue_index`, `source_index`, triagem, versão de critérios, status |
| Novembro/2026 Gold histórica `scp_01/02/03` | 11.506 / 11.502 / 11.502 | 5 / 9 / 141 | linha analítica; chave URL perdida |

Os `scp_*` são **Gold histórica da pesquisa** por convenção do acervo, mas não datasets Gold oficiais publicados pela V4. `scp_02` reduz/transforma a saída de `scp_01`; `scp_03` adiciona flags de skills e IA. Contagens entre camadas são populações distintas e não devem ser usadas como denominadores intercambiáveis. Evidência: [README 2025](https://drive.google.com/file/d/1uhCd_1NObYMtVjssYFq0B6kP2BTXCX5e/view), [notebooks V3](../../webscrapping/versao3/analytics/).

## Colunas e tipos observados

| Camada | Colunas principais | Tipo lógico e ressalva |
| --- | --- | --- |
| Silver V3 deduplicada | `Palavra-chave`, `UF buscada`, `Local buscado`, `Funcao`, `Localização`, `Empresa`, `Data de Publicacao`, `Skills Necessarias`, `Média Salarial`, `URL` | texto CSV; `URL` é identidade de origem, não ID imutável entre pesquisas; data de publicação é texto relativo, não instante de coleta |
| Silver novembro enriquecida | dez acima + `queue_index`, `source_index`, `classe_triagem`, `termos_tech_encontrados`, `termos_blacklist_encontrados`, `versao_criterios`, `Status enriquecimento`, `motivo_pendencia` | índices locais da execução; não são ID de vaga global |
| `scp_01` | `Empresa`, `Cargo`, `Local`, `Salario`, `Skills` | texto de vaga transformado; URL, origem e descrição completa já não estão presentes |
| `scp_02` | `Cargo` (apenas snapshot-10 e 2026), `Skills`, `Area`, `Tipo`, `Nivel`, `Local Cidade`, `Local Estado`, `Local Tipo`, `Salario` | classificações textuais; salário é faixa ou sentinela, não valor mensal numérico |
| `scp_03` | `Cargo` (snapshot-10/2026), `area`, `tipo`, `nivel`, `estado`, `salario`, colunas `sk_*`, `IA` | `sk_*` e `IA`: flags 0/1; salário segue faixa/sentinela; 70 ou 141 colunas conforme snapshot |

Equivalências exigem mapeamento explícito: `Funcao` → `Cargo` apenas na transformação `scp_01`; `Area/Nivel/Tipo/Local Estado/Salario` de `scp_02` → `area/nivel/tipo/estado/salario` em `scp_03`. `Local Tipo` e cidade não sobrevivem ao `scp_03`. `sk_*` não equivale a uma ontologia de competências aprovada. Não há `job_id` persistente nos CSVs Gold; não fazer join por posição entre arquivos de pesquisas diferentes. O notebook `scp_04` usa índice interno `id_vaga` para análise, mas esse identificador não consta no cabeçalho preservado de `scp_03`.

## Ausência, taxonomia e divergência

Em CSVs, `n/f` e `n/e` são sentinelas, além do campo vazio; devem virar `null` com motivo, nunca zero. Em 2025 snapshot-10/Paulo, `scp_02` tem 16.799/19.293 salários ausentes, 2.882 níveis `n/f` e 3.471 estados não informados. Em snapshot-01, nível `n/f` sobe para 10.737/19.482 e a taxonomia usa `Outro nível`/`Nível inicial`; não é intercambiável com Júnior/Pleno/Liderança. Em julho, o `scp_03` tem 15.514/15.514 salários ausentes e 3.837 flags `IA=1`. Em novembro, `scp_02` tem 11.502/11.502 salários ausentes, 2.474 níveis `n/f` e 364 estados ausentes. Os 141 indicadores de `scp_03` incluem `IA` e 134 flags `sk_*` (141 menos seis campos de contexto e `IA`); o conjunto de 70 colunas de 2025 tem menos termos e nomes diferentes, como `sk_pos-graduacao` versus `sk_pos_graduacao`.

`Area` nas três séries usa sete áreas com rótulos próximos, mas a prioridade e os critérios mudaram. Em novembro, 3.493/11.502 linhas são Desenvolvimento, 2.434 Infra, 2.103 Projetos, 2.091 Dados, 725 Testes, 351 Segurança e 305 Automação. Em 2025 snapshot-10, são 6.998, 4.266, 2.693, 3.291, 1.030, 479 e 536 respectivamente. O notebook comparativo mostra `Local Tipo` de 2025 sem híbrido separado, enquanto novembro tem 738 híbridas. A flag IA varia entre snapshots de 2025: 3.081 no Paulo e 1.523 no snapshot-10, ambos com 19.293 linhas; isso exige escolha de versão e definição antes de comparar.

Critérios: [2025 por snapshot](https://drive.google.com/drive/folders/1SfRThLkjGtnhxqiFHUhRjAxA1Q-j-3Ou), [julho](https://drive.google.com/file/d/1KX3qQ0VvMhm4HOBUhmMESy0pE_XWR_3N/view), [2026 local](../../webscrapping/versao3/criterios-2026.xlsx). Inspeção direta das planilhas locais/ZIPs: snapshot-01 tem sete abas (`palavras_chave`, `tipo_cargo`, `nivel_cargo`, `cidades`, `salario`, `skills`, `IA`); Paulo tem dez; snapshot-10 tem 15, incluindo `vagas_juniores`, `skills_x` e `tipo_formacao`; a planilha 2026 local tem 14. A visualização textual do arquivo de julho no Drive mostra critérios de `Cargo`/`Prioridade` para as sete áreas; não demonstra igualdade byte a byte ou cobertura das demais abas com a planilha local. `scp_02.ipynb` lê abas `nivel_cargo` e `salario`, aplica prioridade e regex; `scp_03.ipynb` lê a aba `IA` e critérios de skills. A planilha `distribuicao_area_junior.xlsx` de 2025 contém só cabeçalho, conforme auditoria de linhagem; não é evidência de distribuição.

## Regra de interpretação

Cada valor servido deve carregar `research_id`, snapshot/versão, população, definição de métrica, numerador, denominador, unidade, cobertura e estado de comparabilidade. Os 19.655 registros do estudo Inteli transcrito em `fontes.js` e os 15.514 de julho são estudos/coletas diferentes; nenhum CSV encontrado prova que o primeiro seja uma publicação das três séries históricas. Os CSVs não trazem setor/indústria, inglês **exigido** (flag `sk_ingles` é menção), perfis canônicos aprovados nem relações de grafo curadas. Esses campos não devem ser preenchidos por fixtures.
