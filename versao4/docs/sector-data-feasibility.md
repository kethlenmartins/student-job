# Viabilidade da dimensão empresa e setor

A Gold histórica `scp_03` não contém `Empresa` nem chave de vaga persistente. Os cabeçalhos Silver e `scp_01` contêm Empresa, mas nenhuma fonte inspecionada contém coluna setorial ou tabela de classificação empresa→setor. `mercado.js:sectors` transcreve aplicações por setor do estudo Inteli, sem classificação das empresas observadas nas três pesquisas. Não foi feito enriquecimento externo.

| Fonte | Empresa preenchida / população | Empresas distintas literais | Chaves após normalização exploratória | Chaves com variações literais |
| --- | ---: | ---: | ---: | ---: |
| 2025 snapshot-10 `scp_01` | 19.655 / 19.655 | 5.331 | 5.243 | 88 |
| Julho Silver `vagas_unicas` | 123.507 / 123.737 | 20.970 | 20.792 | 174 |
| Novembro Silver `vagas_unicas` | 82.783 / 82.910 | 15.407 | 15.323 | 82 |
| Novembro `scp_01` | 11.499 / 11.506 | 3.657 | 3.653 | 4 |

A normalização exploratória apenas remove acentos e pontuação, uniformiza caixa e espaços. Ela mostra variantes como `BWTECH`/`Bwtech` e `PROSEGUR`/`Prosegur`; **não** estabelece identidade empresarial. Nomes como `Confidencial`, subsidiárias, marcas e homônimos exigem curadoria. Os números da tabela não são categorias de setor.

Proposta para a Fase 5: versão de dimensão `company_observed` por pesquisa/fonte, com nome literal, normalização candidata, URL/ID da observação quando existir e decisão humana de identidade; tabela separada `company_sector_decision` com taxonomia, fonte, data, revisão e estado `unclassified|approved|rejected`. Publicar setores apenas depois de provar a ligação entre registro classificado e empresa, registrar cobertura e preservar empresas sem setor. O frontend CDL atual mostra a cobertura de Empresa por fonte e o motivo específico da indisponibilidade setorial; o Viewer vigente permanece inalterado.
