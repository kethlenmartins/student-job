# Auditoria de paridade metodológica V3 → V4

Data: 2026-12-03. Escopo: leitura comparativa; nenhum código, migration, RBAC ou dado operacional foi alterado.

## Conclusão executiva

A V4 preserva uma infraestrutura de execução, versionamento, R2, governança e consulta Gold, mas não reproduz a metodologia classificatória V3. A V3 contém uma planilha com 14 abas e regras explícitas para área, tipo, nível, localização, salário, competências e IA. A V4 usa regras embutidas reduzidas: duas áreas, senioridade/localização/modalidade/salário nulos e 13 competências padrão. Portanto, produtos Gold atuais são tecnicamente versionados, mas somente `market_overview`, `area_seniority`, `skill_demand` e `geography` têm materialização; seus resultados não têm paridade metodológica V3.

## 1. Inventário dos critérios V3

| Aba | Colunas observadas | Regras | Finalidade e consumidores | Precedência/ambiguidade |
|---|---|---:|---|---|
| `palavras_chave` | Cargo, Prioridade, 7 colunas de área | 535 | inclusão Tech; `filtrar_tech.py`, `scp_01`, `scp_02` | ordena por Prioridade; título normalizado; match de borda |
| `blacklist` | Termo | 14 | exclusão/conflito; `filtrar_tech.py`, `scp_02` | Tech + blacklist = `ambigua` no script; `scp_02` remove blacklist posterior |
| `tipo_cargo` | Cargo, Prioridade, Cargo inicial/gestão/técnico/Y/docente/acadêmico/banco talentos | 349 | tipo de cargo; `scp_02` | regra por prioridade; categorias em colunas booleanas |
| `nivel_cargo` | Cargo, Prioridade, Júnior, Pleno/Sênior, Liderança | 220 | senioridade; `scp_02`, `scp_04` | regra por prioridade; desconhecido mantido |
| `vagas_juniores` | cargo, sinonimo | 209 | detalhamento de entrada; notebooks | não é substituto do nível geral |
| `cidades` | Local, Local Cidade, Local Estado, Local Tipo | 868 | cidade/estado/tipo; `scp_02` | match exato, normalizado, fallback Cidade/Estado; remoto/híbrido só pela descrição sob condições |
| `salario` | Salario, hora/mês mín/máx/média, faixa | 446 | normalização salarial; `scp_02`, softskills, comparativo | lookup textual; unidade/faixa vem da planilha |
| `skills_mauricio` | Tipo, Skill | 264 | fonte auxiliar/legada | consumidor não confirmado no pipeline principal |
| `skills` | Tipo, Skill, Classe, Domínio, Sinônimos, Descrição | 134 | skills hard/soft, metadados; `scp_03`, `scp_04`, comparativo | principal + sinônimos; caso especial para `R` |
| `skills_x` | Tipo, Skill, Sinonimos, Descrição | 1.033 | expansão candidata | uso operacional não comprovado |
| `tipo_formacao` | Tipo, Skill, Sinônimos | 6 | formação | consumidor não confirmado |
| `IA` | Palavra | 219 | flag/mencões IA; `scp_03`, comparativo | vocabulário independente de skills |
| `cargo_area` | Cargo, Prioridade, 7 colunas de área | 97 | complemento de área | prioridade e colunas de área; uso deve ser confirmado na extração V3 |
| `sugestão chatgpt novos cargos` | lista livre de sugestões | 221 | insumo de curadoria, não regra ratificada | não deve ser promovida automaticamente |

As sete áreas efetivamente presentes nas colunas são: Infraestrutura e Suporte; Desenvolvimento de Software; Dados e Inteligência Artificial; Testes e Controle de Qualidade; Segurança da Informação; Automação de Processos e Sistemas; Projetos e Gerenciamento. Não há base para inventar uma oitava categoria.

## 2. Confirmação dos problemas revisados

| Achado | Evidência local | Situação |
|---|---|---|
| Áreas simplificadas | `pipeline.py`: somente `dados`, `software` ou `None` | confirmado |
| Tipo, senioridade, cidade, estado, modalidade e salário vazios | `jobs_classified` preenche esses campos com `None` | confirmado |
| Dicionário de 13 termos | `DEFAULT_SKILLS` em `pipeline.py` | confirmado |
| Enriquecimento incompleto | V4 usa `description_raw`; V3 navega URL, retries, login e merge | confirmado |
| UF de busca | V4 calcula `geography` por `searched_uf`; V3 tenta `Localização` | confirmado |
| Linhagem sequencial | V4 atualiza `input_versions` dentro do loop de datasets | confirmado |
| Qualidade metodológica | apenas `row_count_nonnegative` no manifesto V4 | confirmado |
| Gold mais recente | API analítica usa `order=created_at.desc&limit=1` | confirmado |
| Registro duplicado | `metrics.py` e `metricDefinitions` do Worker | confirmado |
| UI analítica incompleta | `analytics-pages.tsx` lista valores; não há renderizadores do catálogo | confirmado |
| A05/A07/A08 indisponíveis | rotas exibem `UnavailableAnalyticsPage` | confirmado |
| A09 contextual | apenas download CSV do dataset Gold; sem contexto métrico | confirmado |

Nenhuma correção posterior foi encontrada no checkout para esses itens.

## 3. Matriz de paridade por transformação

| Transformação | V3 | V4 | Impacto | Paridade / testes necessários |
|---|---|---|---|---|
| Deduplicação | `jobListingId`, fallback título+empresa+local; mantém primeira ocorrência | mesma prioridade lógica; escolhe representante mais preenchido e preserva links | possível diferença de representante e chave vazia | parcial; fixtures com duplicata, fallback e empate |
| Triagem Tech | 535 termos + blacklist, normalização e filas | termos embutidos reduzidos e blacklist reduzida | volume Tech e população F divergem | ausente; golden test nas três filas |
| Enriquecimento | navegação com selectors, retry, throttling, merge/retomada | aproveita coluna Bronze | cobertura de descrição e skills divergem | ausente; adapter com resultado/falha/sem URL |
| Área | taxonomia de sete áreas e prioridades | dados/software/unknown | rankings AREA inválidos para paridade | ausente; conflitos de área e unknown |
| Tipo de cargo | `tipo_cargo` | nulo | cortes por cargo indisponíveis | ausente |
| Senioridade | `nivel_cargo` e detalhamento júnior | nulo/unknown | AREA-03 e salário por nível indisponíveis | ausente |
| Localização/modalidade | cidades + descrição | UF buscada / unknown | GEO não mede localização efetiva | ausente |
| Salário | lookup em `salario`, faixas e análises posteriores | nulo | A05 bloqueada corretamente | ausente; exige política de unidade/amostra |
| Skills | 134 skills + sinônimos/metadados; soft skills | 13 termos sem sinônimo/metadado completo | SKL subcoberto; soft skills ausentes | ausente |
| IA | 219 palavras + indicador próprio | skills IA misturadas | AI-01/02 indisponíveis | ausente |
| Histórico | datasets 2025/2026 e comparativo | nenhum histórico Gold validado | A08 bloqueada corretamente | bloqueada por dados |

## 4. Arquitetura 4A proposta

Converter a planilha original, sem alterá-la, em um pacote versionado: `criteria_snapshot.json`, `criteria_schema.json` e `criteria_manifest.json` com SHA-256 do XLSX, data, abas, colunas, número de linhas e hash por aba. O executor recebe o manifesto imutável e escreve `ruleset_version` em cada Silver/Gold.

Módulos Python independentes: `criteria_loader`, `normalization`, `deduplication`, `tech_triage`, `enrichment_adapter`, `job_classification`, `location_normalization`, `salary_normalization`, `skill_extraction`, `ai_detection`, `quality` e `lineage`. Entradas/saídas devem ser CSV canônico ou Parquet futuro, com `job_id`, `research_id`, `dataset_version_id`, `pipeline_run_id`, `ruleset_version` e status explícito. Não introduzir NLP nesta subfase.

Precedência deve ser declarativa: ordenar regras pela coluna `Prioridade`, registrar todas as regras casadas, escolher a primeira aplicável segundo o contrato e preservar `unknown`/`review_required` quando houver conflito. Não converter a aba de sugestões em regra.

## 5. Linhagem e qualidade

Dependências esperadas: Bronze observações → `jobs_unique`/links → `tech_triage` → `job_enrichment` → `jobs_classified` + `job_skills`/IA → `jobs_curated` → cada Gold. Gold `area_seniority` depende de curated+classified; `skill_demand` de curated+skills; `geography` de curated+classificação local; salários de curated+salário normalizado; IA de curated+detecção IA; histórico de Gold publicados compatíveis.

A linhagem deve ser calculada como DAG por produto a partir dos IDs realmente consumidos, e não encadeada pela ordem de escrita. Quality checks mínimos: unicidade `(research_id, job_id)`; reconciliação Bronze/U/T/F/D/S; filas de triagem mutuamente exclusivas; cobertura de enriquecimento; categorias permitidas ou unknown; cidade/estado/modality válidos; salário com unidade; skill sem duplicata `(job_id, skill_id)`; IA com regra/versionamento; percentual igual a numerador/denominador; produto Gold com lineage completa.

## 6. Métricas e bloqueios

MKT-01 após triagem paritária; MKT-02 após enriquecimento; MKT-03 e SAL-01/02 após salário normalizado e aprovação de amostra mínima; AREA-01/02/03 após área/senioridade; SKL-01/02 após skills; GEO-01/02 após localização/modalidade; AI-01/02 após vocabulário IA; HIST-01/02/03 após importação Gold histórica e gate de comparabilidade. Percentuais de skill são multi-rótulo e não podem ser somados.

## 7. Plano de testes

Fixtures sintéticas pequenas: duplicatas por URL/fallback; cada fila Tech; prioridade/conflito; sete áreas; tipo/nível; local conhecido/desconhecido/remoto; salários válidos/inválidos; principal/sinônimo de skill e `R`; IA ambígua; descrição ausente; histórico incompatível. Golden tests com saídas V3 congeladas para o mesmo input, depois reconciliação por `job_id`, categoria e denominador. Dados históricos reais só entram após inventário/licença; não há resultado de paridade declarado por esta auditoria.

## 8. Backlog revisado

| Fase | Tarefas | Dependências | Aceite / bloqueador |
|---|---|---|---|
| 4A Silver | exportador versionado XLSX; triagem, enriquecimento, classificação, localização, salários, skills e IA; testes golden | planilha V3 e fixtures | saídas Silver reproduzíveis e reconciliadas; salário exige decisão de unidade |
| 4B Gold | DAG de lineage, quality checks, produtos Gold e manifests | 4A | Gold por produto com fonte/denominador/quality; histórico depende de dados |
| 4C API | seleção explícita de Gold/publicação, catálogo único de métricas, filtros compatíveis, exportação contextual | 4B | nunca escolher versão silenciosamente; auditoria de exportação conforme política |
| 4D CDL | A01–A09, charts acessíveis, filtros reais, tabelas alternativas | 4C | cada tela ligada a métrica permitida; A05/A07/A08 só após fonte |
| 4E histórico/homologação | inventário/importação histórica, comparabilidade, Playwright/axe | dados licenciados e Chromium | comparação qualificada ou bloqueada; screenshots reais |

## Decisões necessárias antes da implementação

1. Ratificar a política de normalização salarial, unidade e amostra mínima.
2. Ratificar se `cargo_area` complementa ou substitui `palavras_chave` para área.
3. Definir política para conflitos de múltiplas áreas/tipos/níveis.
4. Autorizar o snapshot versionado da planilha e seus artefatos derivados.
5. Inventariar e autorizar uso dos dados históricos 2025/2026.
