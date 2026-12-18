# Student Job — Contratos de dados v1

**Estado:** proposta para implementação · **Fonte:** `webscrapping/versao3` do repositório `kethlenmartins/student-job` (main, consultado em 18/11/2026).

## 0. Decisões arquiteturais

- Bronze: evidência imutável do Glassdoor. Silver: fonte de verdade dos registros deduplicados, triados, enriquecidos e classificados. Gold: **exclusivamente consumo analítico**, não contém lógica primária de classificação.
- Controle operacional (`control.*`) é separado do modelo Medallion.
- A gestão técnica aprova a publicação Gold. O CDL consulta apenas versões publicadas.
- O contrato lógico canônico é independente de CSV, Parquet ou tabelas SQL; a implementação pode materializar diferentes formatos.
- A classificação por planilha é o mecanismo `rules_v1`; futuramente NLP (`nlp_v2`) deverá cumprir a mesma interface e produzir versões Silver novas, preservando o histórico.
- O fluxo histórico de 2026 enriqueceu antes da filtragem dos notebooks; o **fluxo recomendado e já implementado para a próxima rodada** executa `filtrar_tech.py` após deduplicação e antes de `enriquecer_paralelo.py`.

## 1. Convenções gerais

**Campos transversais de datasets derivados (propostos):** `research_id` (string), `dataset_version_id` (string), `pipeline_run_id` (string), `source_artifact_ids` (array/string ref), `schema_version` (string), `created_at` (UTC), `ruleset_version` (nullable string). Campos de auditoria são gerados pelo pipeline e **não** acrescentados retroativamente aos arquivos Bronze originais.

**Chaves:** `observation_id` identifica a linha bruta; `job_id` identifica uma vaga canônica **dentro da pesquisa**; `source_job_id` guarda o ID da fonte, se existir. A chave legada de deduplicação prioriza `jobListingId` da URL; fallback é título + empresa + localização normalizados. A migração deve preservar a chave usada e registrar sua versão, pois o fallback pode gerar colisões e a primeira ocorrência nem sempre é a mais completa.

**Valores ausentes:** os scripts atuais usam `NF` em `Skills Necessarias` e `Média Salarial`. A camada canônica usa `null` e status explícito; preserva `NF` apenas no payload legado. Strings vazias e `NF` não são valores válidos de salário ou descrição.

**Linhagem:** `job_observation_link(job_id, observation_id, match_rule)` é necessário para rastrear todas as aparições de uma vaga, mesmo quando a deduplicação escolhe uma única linha.

## 2. Bronze

### `bronze.collection_artifacts` (metadados; 1 linha por arquivo)

| Campo | Tipo | Obrigatoriedade / regra |
|---|---|---|
| `artifact_id` | uuid/string | PK |
| `research_id` | string | obrigatório |
| `collection_task_id` | string | obrigatório |
| `source` | enum | `glassdoor` na V1 |
| `keyword` | string | obrigatório |
| `searched_uf` | char(2) | obrigatório, UF válida |
| `machine_id`, `worker_id` | string | obrigatórios |
| `collected_at`, `uploaded_at` | timestamp UTC | obrigatórios |
| `object_uri` | string | obrigatório, objeto imutável |
| `sha256` | char(64) | obrigatório |
| `row_count` | integer | >=0; zero é resultado válido se a busca foi concluída |
| `schema_version` | string | obrigatório |
| `validation_status` | enum | `pending`, `valid`, `invalid` |

### `bronze.job_observations` (1 linha por card coletado)

**Schema legado confirmado em `coleta_glassdoor.py`:** `Palavra-chave`, `UF buscada`, `Local buscado`, `Funcao`, `Localização`, `Empresa`, `Data de Publicacao`, `Skills Necessarias`, `Média Salarial`, `URL`.

| Campo canônico | Origem | Tipo |
|---|---|---|
| `observation_id` | gerado, estável por artefato+linha | string PK |
| `artifact_id`, `row_number` | proveniência | string, integer |
| `keyword`, `searched_uf`, `searched_location` | 3 campos de busca | string |
| `title_raw`, `location_raw`, `company_raw` | `Funcao`, `Localização`, `Empresa` | string nullable |
| `posted_at_raw` | `Data de Publicacao` | string nullable |
| `description_raw` | `Skills Necessarias` | string nullable, pode ser `NF` |
| `salary_raw` | `Média Salarial` | string nullable, pode ser `NF` |
| `source_url` | `URL` | string nullable |

**Invariantes:** Bronze não elimina duplicatas nem altera o payload original; parse falho é registrado sem descartar o arquivo; um arquivo vazio não significa erro automaticamente; uma tarefa não é concluída até integridade, schema e contagem serem confirmados.

## 3. Silver

### `silver.jobs_unique`

| Campo | Tipo | Regra |
|---|---|---|
| `research_id`, `job_id` | string | PK composta |
| `source_job_id` | string nullable | ID Glassdoor da URL |
| `dedup_key`, `dedup_method`, `dedup_ruleset_version` | string | obrigatórios |
| `representative_observation_id` | string | FK Bronze |
| `title_raw`, `company_raw`, `location_raw`, `source_url` | string nullable | valores escolhidos |
| `source_observation_count` | integer | >=1 |
| `dataset_version_id` | string | obrigatório |

**Compatibilidade:** `deduplicar.py` escreve `vagas_unicas.csv`, prioriza `jobListingId` e usa título+empresa+local como fallback. A versão canônica deve adicionar um relacionamento `silver.job_observation_links` (`job_id`, `observation_id`) para não perder ocorrências descartadas. Validar unicidade `(research_id, job_id)` e `(research_id, dedup_key)` por versão.

### `silver.tech_triage`

| Campo | Tipo | Regra |
|---|---|---|
| `research_id`, `job_id`, `classification_run_id` | string | chave lógica |
| `triage_class` | enum | `tech`, `ambigua`, `nao_tech` |
| `matched_tech_terms`, `matched_blacklist_terms` | array[string] | podem ser vazios |
| `ruleset_version` | string | SHA-256 da planilha na V1 |
| `classifier_kind` | enum | `rules`, `nlp`, `human` |
| `model_version` | string nullable | exigido para NLP |
| `confidence` | float nullable | somente se calibrada; não inferir da coluna Prioridade |
| `review_status` | enum | `not_required`, `pending`, `approved`, `overridden` |
| `review_reason` | string nullable | evidência/justificativa |
| `source_index` | integer nullable | índice legado, não é ID global |

**Arquivos existentes:** `fila_tech.csv`, `fila_ambigua.csv`, `fila_nao_tech.csv`, `relatorio_triagem.json`. `filtrar_tech.py` acrescenta `source_index`, `classe_triagem`, `termos_tech_encontrados`, `termos_blacklist_encontrados`, `versao_criterios`. A classe `ambigua` significa termos Tech **e** blacklist, não baixa confiança probabilística. Não eliminar `nao_tech`; manter fila para auditoria/reclassificação.

### `silver.job_enrichment` (1 resultado por job e tentativa/execução)

| Campo | Tipo | Regra |
|---|---|---|
| `research_id`, `job_id`, `enrichment_run_id` | string | identificam resultado |
| `attempt_id` | string | PK técnica/idempotência |
| `queue_index`, `source_index` | integer nullable | índices legados de fila, **não** chaves globais |
| `source_url` | string nullable | URL consultada |
| `description_text` | string nullable | conteúdo de `Skills Necessarias` |
| `enrichment_status` | enum | `ok`, `sem_descricao`, `sem_url`, `ja_preenchida`, `erro` |
| `error_code`, `error_message` | string nullable | quando aplicável |
| `processed_at` | timestamp UTC | obrigatório |
| `artifact_id` | string | saída incremental auditável |

**Compatibilidade:** `enriquecer_paralelo.py` requer `URL`, `Skills Necessarias`, `Funcao`, escreve `queue_index`, `source_index`, `Status enriquecimento`, faz append incremental e retoma por índice. `mesclar.py` atualmente mantém a última ocorrência de `source_index`; a V1 deve consolidar por `(research_id, job_id, enrichment_run_id)` com prioridade explícita de status e evitar que tentativas tardias sobrescrevam resultados válidos. `ok` não implica descrição de qualidade suficiente: validar comprimento e completude separadamente.

### `silver.jobs_classified`

| Campo | Tipo | Regra |
|---|---|---|
| `research_id`, `job_id`, `classification_run_id` | string | chave lógica |
| `is_tech`, `area`, `role_type`, `seniority` | boolean/string nullable | classes normalizadas |
| `city`, `state`, `work_modality` | string nullable | localização normalizada |
| `salary_raw`, `salary_min`, `salary_max`, `salary_period`, `salary_currency` | string/decimal nullable | manter origem e unidade |
| `description_text` | string nullable | descrição enriquecida |
| `classification_status` | enum | `classified`, `unknown`, `review_required`, `failed` |
| `classifier_kind`, `ruleset_version`, `model_version` | string nullable | proveniência |

**Base:** `analytics/scp_01.ipynb` filtra Tech; `scp_02.ipynb` classifica área/tipo/nível/local/salário, aplica blacklist e exclusões internacionais. No contrato novo, essas transformações tornam-se jobs reproduzíveis, não execução manual obrigatória de notebook. Preservar valores originais e explicitar descartes.

### `silver.job_skills`

| Campo | Tipo | Regra |
|---|---|---|
| `research_id`, `job_id`, `skill_id`, `extraction_run_id` | string | chave lógica |
| `skill_name`, `skill_category` | string | vocabulário versionado |
| `detected` | boolean | obrigatório |
| `evidence_text`, `evidence_span` | string nullable | opcional na V1; desejável NLP |
| `classifier_kind`, `ruleset_version`, `model_version` | string nullable | proveniência |
| `confidence` | float nullable | apenas se calibrada |

**Base:** `scp_03.ipynb` produz colunas binárias `sk_*` com termos e sinônimos, além de flag `IA`. Preservar compatibilidade por exportação *wide*, mas usar relação normalizada como fonte Silver.

### `silver.jobs_curated`

Snapshot **versionado** das vagas Tech aprovadas, combinando `jobs_unique`, resultado de triagem/revisão, enriquecimento, classificação e skills. PK `(dataset_version_id, job_id)`. Deve registrar `eligibility_reason`, `quality_flags`, `classification_run_id`, `enrichment_run_id`. Não contém agregações de dashboard. Todas as vagas únicas continuam acessíveis nos datasets Silver anteriores.

## 4. Gold — somente consumo analítico

**Contrato comum de todo dataset Gold:** `research_id`, `publication_id`, `gold_version_id`, `silver_version_id`, `metric_definition_version`, `generated_at`, `dimensions`, `metric_value`, `denominator`, `quality_notes`, `comparability_status` (quando aplicável). Publicação é imutável.

| Produto | Grão | Medidas principais |
|---|---|---|
| `gold.market_overview` | pesquisa/publicação | vagas Tech, total elegível, cobertura e percentuais |
| `gold.area_seniority` | pesquisa × área × nível | contagem e participação |
| `gold.geography` | pesquisa × UF × modalidade × área | contagem e participação |
| `gold.skill_demand` | pesquisa × skill × área/nível | contagem de vagas com menção, denominador, percentual |
| `gold.ai_trends` | pesquisa × área × tecnologia/tema | menções e participação |
| `gold.salary_distribution` | pesquisa × área × nível × unidade salarial | N válido, mediana/quantis quando amostra suficiente |
| `gold.historical_metrics` | pesquisa × métrica × dimensão × versão metodológica | valor, denominador, status de comparabilidade |

**Regras:** não misturar contagem de vagas e contagem de menções; salário só entre registros com salário válido, indicando cobertura; indicadores históricos precisam de definição de métrica e base comparável. O explorador de vagas, se expuser registros individuais, deve usar um **produto Gold de consulta** derivado de `silver.jobs_curated` e publicado, não acessar Silver diretamente pelo CDL.

## 5. Controle operacional (fora do Medallion)

| Entidade | Campos mínimos |
|---|---|
| `control.researches` | `research_id`, escopo, keywords_version, UFs, estado |
| `control.machines` | `machine_id`, heartbeat, capacidade, estado |
| `control.workers` | `worker_id`, `machine_id`, slot, estado, última atividade |
| `control.tasks` | `task_id`, `research_id`, tipo, payload, lease, tentativas, status |
| `control.artifacts` | `artifact_id`, task_id, URI, hash, tamanho, linhas, validação |
| `control.pipeline_runs` | `pipeline_run_id`, etapa, input_version, output_version, status |
| `control.quality_checks` | versão, check, valor, limite, resultado, evidência |
| `control.approvals` | etapa, versão, decisor, timestamp, decisão, justificativa |
| `control.publications` | `publication_id`, gold_version, status, published_at, supersedes |

**Estados de tarefas propostos:** `queued`, `leased`, `running`, `uploading`, `verifying`, `completed`, `retryable_failed`, `terminal_failed`, `cancelled`. Lease expirado não significa automaticamente que um upload já confirmado deva ser refeito. Pausar distribuição não encerra tarefas em andamento.

## 6. Qualidade e gates

1. **Bronze completa:** toda combinação keyword×UF esperada tem resultado validado ou exceção formal aprovada; arquivo vazio pode ser legítimo. Verificar hash, parse, schema e contagem.
2. **Dedup íntegra:** chave única por versão, nenhum `job_id` duplicado, observações rastreáveis, contagens conciliadas (incluindo descartes inválidos).
3. **Triagem íntegra:** cada vaga única tem uma classe, termos/regras identificados e versão de critérios. Fila ambígua revisada ou explicitamente aceita como pendente para exclusão do enriquecimento.
4. **Enriquecimento completo:** cada vaga elegível tem resultado terminal (`ok`, `sem_descricao`, `sem_url`, `ja_preenchida`, `erro` após política de tentativas), sem lote faltante. Cobertura de descrição é métrica de qualidade, não aprovação automática arbitrária.
5. **Silver aprovada:** esquema, integridade, consistência de categorias e amostras de validação; aprovação técnica registrada.
6. **Gold publicável:** todas as agregações conciliadas com a Silver aprovada; denominadores explícitos, metadados metodológicos presentes, testes de comparabilidade, aprovação técnica explícita.

## 7. Versionamento e reprocessamento

- `research_id`: edição da pesquisa; `collection_run_id`: execução de coleta; `pipeline_run_id`: transformação; `dataset_version_id`: snapshot imutável; `ruleset_version`/`model_version`: método de classificação; `publication_id`: pacote Gold publicado.
- Cada dataset derivado registra versões de todos os inputs e hash do código/configuração quando viável.
- Reprocessar regras/NLP **não** exige recoletar Bronze nem reenriquecer vagas se os insumos persistidos forem suficientes.
- Nova publicação não sobrescreve a anterior: `supersedes` aponta a versão substituída; o CDL vê a vigente por padrão.
- Comparabilidade histórica: `comparable`, `qualified`, `not_comparable`, com justificativa. Mudanças de vocabulário, escopo, período e classificador são avaliadas por métrica.

## 8. Evolução planejada — NLP (V2)

**Interface estável do classificador:** entrada `{research_id, job_id, title, company?, location?, description?, taxonomy_version}`; saída `{job_id, class, area?, role_type?, seniority?, skills[], model_version, taxonomy_version, confidence?, evidence?, review_required, processed_at}`. Campos opcionais não devem ser fabricados.

**Estágios recomendados:**
1. Congelar planilha atual e exportar vocabulários/labels; formar dataset rotulado com amostras de `tech`, `ambigua`, `nao_tech`, incluindo casos difíceis.
2. Estabelecer baseline de regras com precisão, recall e F1 por classe e auditoria de falsos negativos; separar teste temporal e por pesquisa para evitar vazamento.
3. Executar NLP em *shadow mode*, sem alterar a publicação, armazenando resultados paralelos `rules` vs `nlp`.
4. Revisar discordâncias e calibrar confiança/abstenção; manter humano para casos ambíguos.
5. Promover NLP após gate de qualidade, versionar o modelo, reprocessar Silver e materializar nova Gold com comparabilidade documentada.

**Atenção:** título sozinho é suficiente para a triagem por regras existente, mas modelos que dependam de descrição só podem operar **após enriquecimento**. Uma estratégia de duas etapas preserva economia: classificador leve de título para roteamento; classificador completo de título+descrição para validação final, área, senioridade e skills. Isso não obriga enriquecer toda a base.

## 9. Riscos de migração identificados no código

- `mesclar.py` remove duplicatas por `source_index`, que é um índice da fila e não chave global; não usar como identidade de vaga entre pesquisas/lotes.
- `enriquecer_paralelo.py` usa `queue_index` para retomada incremental; a plataforma deve mapear para `job_id` e `task_id` estáveis.
- `deduplicar.py` guarda a primeira ocorrência, que pode não ser a mais completa; preservar linhagem e explicitar critério de escolha.
- Os notebooks ainda aplicam filtros e transformações adicionais depois do enriquecimento; migrar a lógica para jobs testáveis antes de declarar equivalência dos resultados.
- Documentação antiga usa `Gold` para base final Tech; no novo sistema a base classificada é **Silver** e Gold é **consumo analítico**.
- O README informa que `data/` e os arquivos completos não estão versionados no Git; validar contratos com amostras reais antes de congelar schemas físicos.

## 10. Critérios de aceite dos contratos

- [ ] Parser Bronze compatível com as dez colunas originais.
- [ ] Dedup reproduz contagens do script em amostra fixa e mantém todas as origens.
- [ ] Triagem reproduz `fila_tech`, `fila_ambigua`, `fila_nao_tech` com mesma planilha e hash.
- [ ] Enriquecimento incremental é idempotente por vaga/tentativa e não perde resultados confirmados.
- [ ] Jobs de classificação reproduzem notebooks em amostra congelada ou documentam diferenças.
- [ ] Silver permite recalcular Gold sem reabrir Glassdoor.
- [ ] Gold não contém dados operacionais nem lógica de classificação primária.
- [ ] CDL só enxerga publicações aprovadas; gestão técnica pode aprovar/superseder.
- [ ] Reprocessamento com nova ruleset/model_version gera novo snapshot sem sobrescrever anterior.
