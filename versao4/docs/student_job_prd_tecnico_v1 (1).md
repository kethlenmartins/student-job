# Student Job — PRD Técnico V1

**Versão:** 1.0 · **Data:** 18/11/2026 · **Estado:** especificação para implementação, sujeita a validação técnica de limites e segurança · **Projeto:** Pesquisa de Carreiras em Tecnologia / Inteligência de Carreiras (CDL)

## 0. Resumo executivo

Construir uma plataforma para **orquestrar a coleta distribuída de vagas do Glassdoor**, centralizar artefatos, executar e auditar o pipeline de engenharia de dados, produzir indicadores analíticos e disponibilizar pesquisas publicadas ao CDL. O produto terá dois espaços: **Gestão Técnica / Operação da Pesquisa** e **Inteligência de Carreiras**.

A V1 **reutiliza o pipeline baseado em regras** de `webscrapping/versao3` e cria infraestrutura para torná-lo distribuído, observável, reproduzível e governado. A futura substituição da planilha de critérios por NLP é **V2, fora do escopo**. O contrato de classificação será estável para permitir a troca posterior do motor.

### 0.1 Decisões aprovadas

| Tema | Decisão |
|---|---|
| Frontend | React + TypeScript + Vite; hospedagem estática, preferencialmente GitHub Pages |
| API | Cloudflare Workers (TypeScript) |
| Identidade humana | Supabase Auth |
| Metadados/controle | Supabase Postgres |
| Object storage | Cloudflare R2, bucket privado |
| Processamento | Agentes Python locais; API central apenas coordena |
| Concorrência | Até **4 slots de scraping por computador**; controle separado das abas de cada navegador |
| Arquitetura de dados | Bronze imutável → Silver tratada → Gold **exclusivamente analítica** |
| Publicação | Manual, exclusivamente por permissão da Gestão Técnica |
| Histórico | Importação de 2025/2026 **quando os artefatos estiverem disponíveis**, sem inventar dados ausentes |
| Fonte inicial | Glassdoor, usando os scripts existentes |
| Custo | Prioridade a serviços gratuitos; cotas e preços devem ser verificados antes do deploy |

### 0.2 Fontes de verdade e precedência

1. Este PRD: decisões de produto, orquestração, segurança e entregáveis V1.
2. `student_job_contratos_dados_v1.md`: contratos lógicos Bronze/Silver/Gold, chaves e qualidade; incorporar por referência, não duplicar divergências.
3. Código `webscrapping/versao3`: comportamento efetivamente implementado e formatos de entrada/saída legados.
4. `webscrapping/versao3/README.md` e `docs/`: operação recomendada e histórico. Distinguir a **rodada executada de 2026** do **fluxo otimizado para a próxima rodada**.

Se código e documentação divergirem, registrar a divergência em issue e testar antes de migrar; não presumir que uma recomendação já foi executada na rodada histórica.

## 1. Problema, objetivos e sucesso

### 1.1 Problema atual

- Coleta distribuída por várias máquinas/terminais, com divisão manual de palavras-chave e UFs.
- CSVs locais precisam ser copiados para uma máquina coordenadora.
- Interrupções, tentativas e cobertura são difíceis de observar globalmente.
- Enriquecimento e mesclagem dependem de partições e arquivos locais.
- Classificações e análises dependem de scripts/notebooks e planilha de critérios.
- Publicação e rastreabilidade das versões da pesquisa não são formalizadas na plataforma.

### 1.2 Objetivos V1

- Configurar uma pesquisa, gerar tarefas e monitorar execução em múltiplos PCs.
- Evitar duplicidade lógica de tarefas e perda de resultados confirmados em desconexões.
- Armazenar dados originais e derivados com manifestos, integridade e linhagem.
- Executar deduplicação → triagem Tech → enriquecimento → classificação/skills → Gold.
- Permitir revisão técnica de qualidade e publicação explícita de uma versão Gold.
- Oferecer dashboards de carreiras apenas sobre publicações aprovadas.
- Permitir reprocessar Silver/Gold sem recolher Bronze, quando as entradas necessárias existirem.

### 1.3 Não objetivos V1

- Treinar, hospedar ou avaliar modelos NLP/LLMs; classificador semântico é V2.
- Suportar outras fontes além de Glassdoor; contratos podem ser extensíveis, mas sem conectores adicionais.
- Executar Playwright em Cloudflare Workers.
- Streaming em tempo real, Kafka, Spark, Airflow, Kubernetes ou GPU.
- Scraping autônomo que contorne CAPTCHAs, bloqueios ou mecanismos de acesso; bloquear/pausar quando necessário.
- Reconstruir registros históricos não disponíveis ou declarar comparabilidade automática entre anos.

### 1.4 Indicadores de sucesso e critérios-alvo

| Métrica | Aceite V1 |
|---|---|
| Cobertura de tarefas | 100% das combinações planejadas possuem status terminal ou exceção explicitamente aprovada |
| Integridade | 100% dos artefatos aceitos com checksum, tamanho e origem registrados |
| Duplicidade operacional | Uma única tentativa com lease válido por tarefa; múltiplas tentativas históricas são permitidas |
| Recuperação | Desconectar um agente e recuperar tarefas não confirmadas sem perda dos artefatos já aceitos |
| Rastreabilidade | Todo dataset publicado referencia versão Silver, execução, critérios e fontes |
| Publicação | Usuário sem permissão `research.publish` não publica nem altera ponteiro vigente |
| Reprocessamento | Reexecutar transformação sobre entradas preservadas cria nova versão sem sobrescrever a anterior |
| Consumo | CDL só consulta publicações aprovadas; resultados não publicados são inacessíveis |

Os tempos de processamento, throughput, custos máximos e taxas mínimas de enriquecimento deverão ser medidos no piloto e então fixados como SLOs; não há base suficiente para prometer números absolutos agora.

## 2. Usuários, papéis e permissões

### 2.1 Perfis

- **Admin:** usuários, credenciais de agentes, configurações, pesquisas, execução, publicação e auditoria.
- **Operator / Gestão Técnica:** cria/edita pesquisas, inicia/pausa execuções, inspeciona artefatos, aprova gates e publica Gold. Permissão explícita `research.publish`.
- **Analyst / CDL:** explora, compara e exporta somente dados publicados.
- **Viewer:** consulta dashboards publicados, sem exportação detalhada quando restringida pela política.

Permissões são verificadas **no Worker**, nunca apenas pela UI. Papel e permissão devem ser distinguíveis para permitir concessões futuras. Acesso a dados não publicados fica limitado à Gestão Técnica.

### 2.2 Jornadas essenciais

1. Operador cria pesquisa, configura palavras-chave, UFs, fonte e versão de critérios; confirma plano e inicia coleta.
2. Agentes registram capacidade, recebem tarefas, coletam e enviam arquivos; operador acompanha cobertura, falhas e progresso.
3. Operador inicia/autoriza processamento Silver, revisa qualidade, resolve bloqueios e aprova a versão.
4. Sistema gera Gold, valida reconciliações; operador revisa e publica versão imutável.
5. CDL abre pesquisa publicada, explora indicadores, filtros e comparações metodologicamente válidas, exporta resultados autorizados.
6. Operador reprocessa uma etapa com nova versão de critérios/código, compara com a versão publicada e decide se publica substituição.

## 3. Arquitetura e limites dos componentes

```text
React/TS/Vite (Gestão Técnica | Inteligência de Carreiras)
                |
       HTTPS + JWT de usuário
                v
Cloudflare Workers — API / autorização / orquestração / catálogo
       |                              |
       v                              v
Supabase Auth + Postgres          Cloudflare R2 (privado)
       ^                              ^
       |                              |
       +--- Agentes Python locais ----+
           polling, leases, heartbeat,
           scraping, ETL, upload/download
```

### 3.1 Fronteiras

- **Worker:** autenticar, autorizar, validar payloads, fazer claim atômico, registrar progresso, emitir URLs temporárias, confirmar artefatos, gerir versões e publicação; sem tarefas longas de CPU ou navegador.
- **Postgres:** verdade transacional do controle, metadados, permissões, catálogo, publicações e auditoria. Não armazenar CSVs completos.
- **R2:** arquivos Bronze/Silver/Gold, manifestos, amostras e exports; bucket privado; versionamento lógico por chaves imutáveis.
- **Agentes:** baixar inputs, executar scripts Python, gerar artefatos, enviar progresso, retomar falhas e subir resultados.
- **Frontend:** somente consome API; não recebe service-role keys nem credenciais R2.

### 3.2 Implantação proposta

- Monorepo ou diretórios `apps/web`, `apps/api`, `agents/python`, `packages/contracts`, `pipelines`, `infra`, `docs`.
- Deploy de frontend estático via GitHub Actions / GitHub Pages; definir base path e fallback de rotas SPA.
- Deploy do Worker via Wrangler + CI/CD, ambientes `dev` e `prod` isolados.
- Supabase migrations SQL versionadas; bucket R2 por ambiente ou prefixos segregados com credenciais restritas.
- Segredos em gerenciadores do provedor e variáveis locais não commitadas.
- **A validar antes do deploy:** limites atuais de requisições, CPU, conexões, armazenamento, egress, operações R2, Supabase free, CORS, limites de tamanho de upload e geração de URLs assinadas. Se a integração Worker→Postgres direto não for viável no plano escolhido, usar interface HTTP/RPC segura do Supabase, sem abrir acesso público administrativo.

### 3.3 Disponibilidade e operação

Polling de agentes e da UI; WebSockets não são necessários. A indisponibilidade do Worker ou Postgres suspende novos claims, mas agentes podem preservar checkpoints locais e reenviar artefatos quando a API voltar. Falhas de storage não devem marcar tarefas como concluídas.

## 4. Modelo operacional e esquema físico proposto

### 4.1 Tabelas principais

| Tabela | Campos centrais | Constraints/índices mínimos |
|---|---|---|
| `profiles` | `user_id`, `role`, `status` | PK vinculada ao Auth; role validado |
| `permissions` / `role_permissions` | `role`, `permission` | Unique(role, permission) |
| `researches` | `id`, `slug`, `title`, `status`, `created_by`, timestamps | PK, slug unique |
| `research_configs` | `id`, `research_id`, `config_version`, `keywords`, `ufs`, `criteria_artifact_id`, `config_hash` | Unique(research_id, config_version); imutável após iniciar |
| `machines` | `id`, `name`, `status`, `max_scraping_slots`, `last_seen_at` | Slots entre 0 e 4 na V1 |
| `agents` | `id`, `machine_id`, `agent_version`, `capabilities`, `last_seen_at`, `revoked_at` | Credencial individual; índice por machine |
| `pipeline_runs` | `id`, `research_id`, `stage`, `status`, `input_version_ids`, `code_version`, timestamps | Índice research/stage/status |
| `tasks` | `id`, `research_id`, `pipeline_run_id`, `type`, `payload`, `status`, `priority`, `max_attempts`, `idempotency_key` | Unique(pipeline_run_id, idempotency_key) |
| `task_attempts` | `id`, `task_id`, `agent_id`, `lease_token_hash`, `lease_expires_at`, `status`, `started_at`, `ended_at`, `error_code` | Índices task/status/lease; no máximo 1 lease ativo válido por task |
| `task_progress` | `task_id`, `attempt_id`, `completed_units`, `total_units`, `updated_at` | Unique(task_id, attempt_id) |
| `artifacts` | `id`, `research_id`, `task_id`, `attempt_id`, `object_key`, `sha256`, `byte_size`, `row_count`, `schema_version`, `status` | Unique(object_key); índice task/status |
| `dataset_versions` | `id`, `research_id`, `layer`, `dataset_name`, `version`, `manifest_key`, `status`, `pipeline_run_id` | Unique(research_id, dataset_name, version) |
| `dataset_lineage` | `output_version_id`, `input_version_id` | Unique(output,input), FK |
| `quality_checks` | `id`, `dataset_version_id`, `check_code`, `severity`, `status`, `observed`, `threshold` | Índice version/status |
| `approvals` | `id`, `research_id`, `gate`, `version_id`, `decision`, `actor_id`, `reason`, `created_at` | Auditoria imutável |
| `publications` | `id`, `research_id`, `gold_version_id`, `approved_by`, `published_at`, `superseded_at` | FK Gold validada; uma vigente por pesquisa |
| `audit_events` | `id`, `actor_type`, `actor_id`, `action`, `entity_type`, `entity_id`, `metadata`, `created_at` | Append-only; índices por entidade/tempo |

**Separação física:** `control` pode ser um schema SQL próprio; Bronze/Silver/Gold são **datasets no R2**, com metadados no catálogo Postgres. Não criar uma tabela Postgres com todas as vagas por padrão. Views de consumo ou tabelas compactas Gold são opcionais e justificadas por performance.

### 4.2 Identidade de vagas e observações

- `observation_id`: ocorrência bruta em um arquivo de uma pesquisa, inclusive duplicatas de buscas.
- `job_id`: identidade canônica **dentro da pesquisa**; não elimina reaparições em outros anos.
- `source_job_id`: `jobListingId` do Glassdoor, quando extraível da URL.
- `job_observation_link(job_id, observation_id, match_rule)`: preserva todas as ocorrências e palavras-chave/UF de origem.
- Deduplicação atual: `jobListingId`, senão título+empresa+localização normalizados; registrar `dedup_rule_version` e colisões suspeitas. A escolha da primeira linha do script legado não implica que seja a mais completa.
- `source_index` e `queue_index` são **índices locais** de arquivo/fila, não IDs globais; nunca usá-los isoladamente como chave de merge distribuído.

### 4.3 Estados de pesquisa e pipeline

- Pesquisa: `draft → ready → collecting → processing → awaiting_review → published`, com `paused`, `failed`, `archived` e transições controladas.
- Pipeline stage: `pending → running → validating → succeeded`, ou `blocked`, `failed`, `cancelled`.
- Dataset: `building → validated → approved → published` (publicação somente Gold); `rejected`, `superseded`.
- O estado da pesquisa não substitui o estado individual de tarefas e datasets.

## 5. Contratos Bronze, Silver e Gold

O contrato detalhado de campos está em `student_job_contratos_dados_v1.md`; os requisitos a seguir são normativos para a implementação.

### 5.1 Bronze — evidência original

**Origem:** `coleta_glassdoor.py`. CSV de cards por palavra-chave × UF, preservado sem mutação. Colunas legadas observadas: `Palavra-chave`, `UF buscada`, `Local buscado`, `Funcao`, `Localização`, `Empresa`, `Data de Publicacao`, `Skills Necessarias`, `Média Salarial`, `URL`. Valores `NF` permanecem no arquivo bruto.

- Metadados externos: `research_id`, `collection_run_id`, `task_id`, `attempt_id`, `keyword`, `searched_uf`, `agent_id`, `collected_at`, `sha256`, `row_count`, `schema_version`.
- Um CSV vazio pode ser válido quando a busca foi concluída sem resultados; **não** confundir vazio legítimo com falha.
- Arquivo Bronze só entra no catálogo como `accepted` após upload, verificação e confirmação.
- Bronze nunca é sobrescrita; tentativas distintas usam chaves distintas.

### 5.2 Silver — dados tratados

| Dataset | Origem / função | Chave lógica |
|---|---|---|
| `silver.jobs_unique` | `deduplicar.py`; vagas únicas e links para observações | `(research_id, job_id)` |
| `silver.tech_triage` | `filtrar_tech.py`; `tech`, `ambigua`, `nao_tech`, termos encontrados, hash da planilha | `(dataset_version_id, job_id)` |
| `silver.job_enrichment` | `enriquecer_paralelo.py`; descrição, status, tentativa, tempos/erros | `(pipeline_run_id, job_id, attempt_id)` |
| `silver.jobs_classified` | Regras de `scp_01`/`scp_02`; Tech, área, tipo, senioridade, localidade, salário | `(dataset_version_id, job_id)` |
| `silver.job_skills` | Regras de `scp_03`; relação vaga×competência e IA | `(dataset_version_id, job_id, skill_id)` |
| `silver.jobs_curated` | Visão final de vagas Tech válidas, ainda **não agregada** | `(dataset_version_id, job_id)` |

**Triagem antes do enriquecimento:** `filtrar_tech.py` gera `fila_tech.csv`, `fila_ambigua.csv`, `fila_nao_tech.csv`, `relatorio_triagem.json`; preservar classificação, termos e `versao_criterios` SHA-256. `tech` vai ao enriquecimento; `ambigua` fica em fila auditável; `nao_tech` é preservada, não enriquecida por padrão.

**Enriquecimento:** aceitar `ok`, `sem_descricao`, `sem_url`, `ja_preenchida`, `erro` conforme o script; normalizar para status canônicos mantendo status original. `NF` vira `null` na representação canônica. Salário ausente não implica falha técnica.

**Classificação:** a planilha `criterios-2026.xlsx` é fonte versionada da V1; executar regras equivalentes às dos notebooks. A classificação de `scp_01` usada na pesquisa histórica não é evidência de que a pré-triagem foi usada naquela rodada; manter as duas proveniências distintas.

### 5.3 Gold — consumo analítico exclusivamente

| Dataset | Dimensões principais | Medidas / uso |
|---|---|---|
| `gold.market_overview` | pesquisa, versão, período | vagas Tech, totais, cobertura, participação |
| `gold.area_seniority` | área, nível, tipo | contagens e percentuais |
| `gold.geography` | UF, cidade, modalidade | distribuição regional e por trabalho |
| `gold.skill_demand` | skill, categoria, área, nível | frequência absoluta e relativa |
| `gold.ai_adoption` | área, nível, ferramenta/termo | menções de IA e tecnologias |
| `gold.salary` | área, nível, período salarial | cobertura e estatísticas de remuneração válidas |
| `gold.historical_metrics` | pesquisa, indicador, metodologia | evolução e comparabilidade entre versões/anos |

Toda métrica Gold deverá ter **definição, numerador, denominador, população, filtros, unidade, tratamento de ausentes, ruleset e versão**. Ex.: participação de skills = vagas Tech classificadas que mencionam skill / vagas Tech elegíveis com descrição válida; explicitar quando outro denominador for adotado. Não apresentar ausência de salário como salário zero.

**Gold não faz deduplicação, triagem Tech ou extração primária de skills.** Só agrega Silver validada. Publicação aponta para snapshot Gold imutável.

### 5.4 Layout de objetos R2

```text
research/{research_id}/
  bronze/{collection_run_id}/{task_id}/{attempt_id}/cards.csv
  silver/{dataset_version_id}/{dataset_name}/part-000.parquet
  silver/{dataset_version_id}/manifest.json
  gold/{dataset_version_id}/{dataset_name}/part-000.parquet
  gold/{dataset_version_id}/manifest.json
  exports/{export_id}/report.csv
```

O caminho é lógico; o banco guarda a chave exata. Não usar nomes de arquivo fornecidos pelo agente diretamente como caminhos. CSV legado é aceito como input/output intermediário; Parquet é preferencial para datasets canônicos, com esquema explícito e metadados versionados.

### 5.5 Manifesto obrigatório

```json
{
  "schema_version": "1.0",
  "research_id": "tech-br-2027",
  "dataset_version_id": "silver-2027-v1",
  "dataset_name": "jobs_curated",
  "layer": "silver",
  "pipeline_run_id": "run-123",
  "input_dataset_versions": ["silver-unique-v1", "silver-enriched-v1"],
  "code_revision": "git-sha",
  "ruleset_version": "sha256:...",
  "row_count": 0,
  "objects": [{"key": ".../part-000.parquet", "sha256": "...", "bytes": 0}],
  "quality_report_key": ".../quality.json",
  "created_at": "2027-01-15T12:00:00Z"
}
```

Exemplo ilustrativo; `row_count=0` e placeholders não são métricas reais.

## 6. Orquestrador e protocolo dos agentes

### 6.1 Modelo pull e capacidades

- Agente Python registra `agent_id`, `machine_id`, versão, sistema operacional, capacidades (`collect`, `enrich`, `transform`, `aggregate`) e limites.
- Cada máquina tem **4 slots máximos de scraping** compartilhados entre agentes/processos. Os `workers`/abas internos do `enriquecer_paralelo.py` são um segundo nível de concorrência: o controlador deve impor limite agregado de sessões/abas e permitir redução dinâmica; não presumir 4 processos × 4 abas.
- Tarefas CPU de deduplicação/classificação podem usar fila/capacidade distinta, sem consumir slot de scraping.
- Agentes iniciam conexão de saída HTTPS; nenhuma porta de entrada precisa ser exposta nos PCs.

### 6.2 Unidade de trabalho

- Coleta: uma combinação `(research_config_version, keyword, uf)` por tarefa; execução pode agrupar tarefas no mesmo processo para reduzir custo de inicialização, mas confirmação é individual.
- Deduplicação: job por snapshot de Bronze completo/explicitamente aprovado.
- Triagem: job por versão `jobs_unique` + versão de critérios.
- Enriquecimento: lotes de `job_id` com IDs estáveis; tamanho configurável, inicial de piloto a medir.
- Classificação/skills: lotes determinísticos ou job central designado; agregação final e validação antes de promover dataset.
- Gold: job por versão Silver validada e família de métricas, com commit conjunto do manifesto.

### 6.3 Estados de tarefa

`pending → leased → running → uploading → validating → succeeded`; alternativas `retryable`, `failed`, `blocked`, `cancelled`. Expiração de lease não significa sucesso; gera nova tentativa quando a política permitir. `paused` aplica-se à pesquisa/fila; tarefas em execução recebem sinal de pausa/cancelamento cooperativo.

### 6.4 Claim e leases

- Claim deve ocorrer em **transação atômica** no Postgres (por exemplo RPC SQL com `FOR UPDATE SKIP LOCKED` e atualização condicional), verificando dependências, prioridade, capacidades e slots da máquina.
- Criar `task_attempts` com `attempt_id` e token opaco, associado a prazo de expiração. O token é secreto e armazenado com hash quando apropriado.
- Proposta inicial **configurável** para piloto: heartbeat a cada 20 s; lease de 90 s; grace period de 30 s para falhas transitórias. Ajustar após testes reais; não confundir heartbeat com timeout de scraping.
- Só tentativa corrente com lease válido pode alterar progresso ou confirmar artefato. Tentativa tardia deve ser rejeitada/quarentenada, nunca substituir sucesso vigente.
- Exigir `Idempotency-Key` em claim/complete/upload-confirm e unicidade lógica no banco.
- Retry exponencial com jitter, limite por tipo e classificação de erro: transitório (rede), operacional (login/sessão), permanente (schema inválido), bloqueio da fonte (pausar e exigir ação).

### 6.5 Checkpoints e recuperação

- Coleta existente retoma buscas com CSV já presente; novo agente deve manter manifesto local por task e confirmar centralmente.
- Enriquecimento existente persiste `enriquecido_paralelo_*.csv` incremental e retoma linhas; converter fatias para jobs com IDs estáveis e registrar checkpoints por lote.
- Após falha do PC: lease expira, tarefa volta à fila, novo agente baixa entradas do R2 e executa apenas trabalho não confirmado.
- Arquivos locais podem permanecer para recuperação, mas não são a fonte de verdade após aceite central.
- Não considerar upload como sucesso antes de validar checksum, schema, número de registros e correspondência com task/attempt.

### 6.6 Upload seguro

1. Agente solicita `POST /artifacts/uploads` com tipo, task, attempt, tamanho e hash esperado.
2. Worker autoriza e emite URL assinada de curta duração, com chave predefinida pelo servidor.
3. Agente envia diretamente ao R2 (sem trafegar bytes grandes pelo Worker).
4. Agente solicita confirmação; backend verifica existência, tamanho e integridade do objeto por mecanismo apropriado. Não presumir que ETag de upload multipart é SHA-256; quando checksum não for verificável diretamente, executar validação por worker/agente de confiança antes do aceite.
5. Artefato entra em `accepted`; só então a tarefa pode concluir.

Objetos de tentativas expiradas ou inválidas entram em quarentena/limpeza posterior; nunca são promovidos automaticamente.

### 6.7 API de agentes — contratos exemplificativos

```http
POST /api/v1/agents/register
POST /api/v1/agents/heartbeat
POST /api/v1/agent/tasks/claim
POST /api/v1/tasks/{task_id}/start
POST /api/v1/tasks/{task_id}/progress
POST /api/v1/artifacts/uploads
POST /api/v1/artifacts/{artifact_id}/confirm
POST /api/v1/tasks/{task_id}/complete
POST /api/v1/tasks/{task_id}/fail
```

```json
{
  "task_id": "task-001",
  "attempt_id": "attempt-003",
  "research_id": "tech-br-2027",
  "task_type": "collect_glassdoor",
  "payload": {"keyword": "python", "uf": "SP"},
  "lease_expires_at": "2027-01-15T14:30:00Z",
  "schema_version": "1.0"
}
```

**Autenticação de agentes:** credenciais por máquina/agente provisionadas pela Gestão Técnica, com revogação e rotação; não usar sessão de usuário humano, service-role do Supabase nem token R2 permanente no agente. Toda operação exige escopo e validação do attempt.

## 7. Pipeline DAG e gates

```text
CONFIGURAÇÃO APROVADA
    ↓
B1 Coleta Bronze (keyword × UF, distribuída)
    ↓ [cobertura + integridade]
S1 Deduplicação (jobs_unique + observation links)
    ↓
S2 Triagem Tech (tech | ambigua | nao_tech)
    ↓ [revisão opcional de ambíguas; autorização operacional]
S3 Enriquecimento Tech (lotes distribuídos)
    ↓
S4 Merge + classificação + skills (Silver curada)
    ↓ [qualidade + aprovação técnica Silver]
G1 Materialização Gold
    ↓ [reconciliação + revisão técnica]
PUBLICAÇÃO MANUAL GOLD → CDL
```

**Gate de entrada:** somente datasets de entrada com manifesto e validação exigida podem alimentar a próxima etapa. Dependências são expressas no banco; o Worker não executa processamento. Uma falha em um lote não deve invalidar silenciosamente todo o dataset; etapa fica bloqueada até retry, correção ou exceção documentada.

### 7.1 Integração dos scripts existentes

| Script | Adaptação V1 | Observações |
|---|---|---|
| `coleta_glassdoor.py` | Adapter CLI para keyword×UF, diretório isolado por task, upload ao R2 | Preservar perfis Chrome exclusivos e retomada |
| `deduplicar.py` | Ler manifestos/arquivos Bronze, emitir IDs estáveis, links de proveniência e relatório | Hoje mantém primeira ocorrência; revisar colisões |
| `filtrar_tech.py` | Usar critérios versionados do R2; emitir três filas e relatório | Hash SHA-256 dos critérios já existe |
| `enriquecer_paralelo.py` | Aceitar lotes por `job_id`, produzir resultados incrementais com IDs globais | Hoje usa `source_index`/`queue_index` locais |
| `mesclar.py` | Merge por `(research_id, job_id, attempt_id)` e política de status, não índice local | Hoje deduplica por `source_index`; risco de colisão em múltiplas filas/versões |
| `analytics/scp_01..03.ipynb` | Extrair lógica para funções/scripts testáveis, entradas e saídas declaradas | Não depender de execução manual de notebook |
| `analytics/scp_04`, `scp_comparativo`, softskills | Transformar análises prioritárias em jobs Gold; amostras para revisão | Diferenciar análise exploratória de indicador publicado |
| `criterios-2026.xlsx` | Artefato versionado, hash e revisão; sem edição silenciosa | NLP somente na V2 |

### 7.2 Regra de classificação intercambiável

```python
class ClassificationResult:
    job_id: str
    is_tech: bool | None
    area: str | None
    role_type: str | None
    seniority: str | None
    skills: list[str]
    method: str              # rules_v1 na V1
    model_or_ruleset_version: str
    evidence: dict
    review_status: str
```

Interface conceitual, não implementação obrigatória de uma classe Python. `confidence` poderá ser nullable; **não inventar probabilidade para regras determinísticas**. V2 poderá produzir `nlp_v2` mantendo schema.

## 8. API pública, autenticação e autorização

### 8.1 Domínios e endpoints propostos

| Domínio | Endpoints | Permissão |
|---|---|---|
| Pesquisas | `GET/POST /api/v1/researches`, `GET/PATCH /api/v1/researches/{id}` | read/create/manage |
| Configuração | `POST /researches/{id}/configs`, `GET /researches/{id}/plan` | manage |
| Operação | `POST /researches/{id}/start`, `/pause`, `/resume`, `/cancel` | operate |
| Máquinas | `GET /machines`, `GET /agents`, `POST /agents/provision`, `POST /agents/{id}/revoke` | operate/admin |
| Tarefas | `GET /researches/{id}/tasks`, `GET /tasks/{id}/attempts`, `POST /tasks/{id}/retry` | operate |
| Artefatos | `GET /artifacts/{id}`, `POST /artifacts/{id}/download-url` | scoped read |
| Pipeline | `GET /researches/{id}/pipeline`, `POST /researches/{id}/pipeline-runs` | operate |
| Qualidade | `GET /dataset-versions/{id}/quality`, `POST /approvals` | review/approve |
| Publicação | `POST /publications`, `GET /publications`, `GET /researches/{id}/publications` | publish/read |
| Analytics | `GET /analytics/overview`, `/areas`, `/geography`, `/skills`, `/ai`, `/salary`, `/history` | published read |
| Exportação | `POST /exports`, `GET /exports/{id}` | export |
| Auditoria | `GET /audit-events` | audit read |

### 8.2 Convenções HTTP

- JSON `snake_case`, timestamps UTC ISO-8601, IDs opacos UUID/ULID.
- `Authorization: Bearer <token>` para humanos ou agente; validação de emissor, audiência, expiração e escopos.
- Paginação por cursor para tarefas, artefatos e logs; filtros validados no servidor.
- Erros padronizados `{code, message, details?, request_id}`; 400 validação, 401 não autenticado, 403 sem permissão, 404 ocultação de recurso, 409 conflito de estado, 422 regra de negócio, 429 limite, 5xx falha interna.
- Mutação exige idempotency key quando houver risco de repetição; transições usam versionamento otimista ou condição transacional.
- `GET /analytics/*` exige publicação vigente ou `publication_id` permitido; jamais aceitar `dataset_version_id` arbitrário de usuário CDL.
- Limites de paginação, tamanho de payload, rate limiting e logs sem segredos.

### 8.3 Segurança de dados

- R2 privado; URLs assinadas de vida curta e restritas ao objeto/ação; não incluir credenciais em logs.
- RLS ou políticas equivalentes no Supabase para acesso direto permitido; Worker continua responsável pela autorização das operações expostas.
- Separar segredos `dev`/`prod`; rotacionar tokens de agentes e permitir revogação imediata.
- CORS restrito aos domínios oficiais; TLS obrigatório; proteção de endpoints administrativos.
- Auditar `research.start`, `task.retry`, `dataset.approve`, `publication.create`, `agent.revoke`, alterações de critérios e permissões.
- Dados de vagas são coletados de terceiros: revisar termos de uso aplicáveis, retenção, redistribuição e tratamento de eventuais dados pessoais antes de publicar dados granulares.

## 9. Interfaces e UX

### 9.1 Gestão Técnica

| Tela | Funções e estados |
|---|---|
| Visão geral | Pesquisas, progresso, falhas, agentes online, última publicação |
| Criar pesquisa | Nome, período, fonte, keywords, UFs, limites, critérios, preview de tarefas |
| Detalhe da pesquisa | Timeline do DAG, percentuais por etapa, gates, versões, iniciar/pausar/retomar |
| Máquinas e agentes | Online/offline, 4 slots, tarefas atuais, heartbeat, versão, erros |
| Fila de tarefas | Tipo, prioridade, status, retries, lease, máquina, filtros, ações permitidas |
| Coleta Bronze | Matriz keyword×UF, cobertura, arquivos vazios, arquivos inválidos, download |
| Pipeline Silver | Deduplicação, filas Tech/ambígua/não Tech, enriquecimento, classificação, qualidade |
| Datasets e versões | Manifestos, regras, lineage, diff entre versões, relatórios de qualidade |
| Publicação | Prévia Gold, checklist, justificativa, confirmação e histórico de versões |
| Auditoria e configurações | Eventos, usuários, permissões, agentes e parâmetros operacionais |

### 9.2 Inteligência de Carreiras (CDL)

| Tela | Conteúdo mínimo |
|---|---|
| Panorama | Total de vagas Tech, distribuição por área, senioridade, modalidade, cobertura |
| Geografia | Distribuição por UF/cidade, filtros por área e modalidade |
| Áreas e carreiras | Ranking de áreas, tipos e níveis |
| Competências | Skills, hard/soft, frequência e recortes por área/nível |
| Tecnologias e IA | Termos de IA, linguagens, ferramentas e tendências presentes nos dados |
| Remuneração | Distribuições e cobertura salarial; avisos de ausência e unidade |
| Histórico | Comparação de pesquisas publicadas com estado de comparabilidade |
| Explorador/exportações | Tabelas filtráveis de dados publicados e downloads autorizados |
| Metodologia | Fonte, período, cobertura, versões, critérios, limitações e denominadores |

**Estados UI obrigatórios:** loading, vazio legítimo, sem permissão, falha recuperável, pesquisa não publicada, dado não comparável, exportação em andamento. Exibir `research_id`/nome, versão de publicação e data em toda página analítica. Atualizar operação por polling com intervalo configurável; sem WebSockets V1.

## 10. Qualidade, governança e publicação

### 10.1 Verificações automáticas

| Camada | Check | Falha / aviso |
|---|---|---|
| Bronze | arquivo legível, schema, checksum, keyword×UF, tarefa confirmada | Bloqueia arquivo inválido; busca vazia legítima é permitida |
| Bronze | cobertura de tarefas planejadas | Bloqueia fechamento, salvo exceção aprovada |
| Silver | unicidade `(research_id, job_id)` | Bloqueia |
| Silver | toda vaga única com vínculo a observação original | Bloqueia |
| Silver | soma Tech + ambígua + não Tech = vagas triadas | Bloqueia |
| Silver | enriquecimento com status para cada vaga elegível | Bloqueia ausência silenciosa; falhas terminais são reportadas |
| Silver | categorias, critérios e hashes válidos | Bloqueia inconsistência estrutural |
| Silver | cobertura de descrições/salários e classificações desconhecidas | Indicador/aviso; limiar metodológico a definir |
| Gold | totais conciliam com Silver elegível | Bloqueia |
| Gold | métrica com denominador, metodologia, versionamento | Bloqueia ausência |
| Histórico | comparabilidade entre pesquisas | Exibir `comparável`, `com ressalvas` ou `não comparável` |

### 10.2 Gates e aprovação

- Coleta concluída: cobertura completa ou exceções justificadas.
- Silver validada: checks estruturais aprovados, falhas de enriquecimento reportadas, revisão técnica.
- Gold validada: reconciliação e documentação metodológica.
- **Publicação:** exige `research.publish`, confirmação explícita e `approval` registrada. O backend verifica Gold validada, manifesto e linhagem; atualização do ponteiro de publicação é transacional.
- Publicações anteriores permanecem disponíveis para auditoria; a vigente é um ponteiro, não sobrescrita dos objetos.
- Reprocessamento cria `pipeline_run_id` e `dataset_version_id` novos; não altera versões publicadas.

### 10.3 Comparabilidade 2025/2026

Registrar fonte, janela, cobertura, critérios, classes, denominações, alterações de modalidade, regras de skills e limitações. Diferenças de metodologia não podem ser exibidas automaticamente como variações de mercado. Comparativos exigem metadado de comparabilidade por indicador.

## 11. Importação histórica

- Importar **somente artefatos realmente disponíveis** de 2025/2026, com proveniência, checksums e origem legada.
- Fazer inventário dos arquivos históricos e identificar lacunas antes de qualquer importação.
- Criar `legacy_import_run`, mapear colunas antigas para schema canônico e preservar arquivo original no R2.
- Não executar classificação retroativa silenciosa: preservar resultado histórico e, se reprocessar, criar versão paralela com regras atuais.
- Gold histórica pode ser parcial quando faltarem Bronze/Silver; declarar limites de lineage e comparabilidade.
- Importação não bloqueia a operação de novas pesquisas; é uma trilha independente da V1.

## 12. Requisitos funcionais priorizados

| ID | Requisito | Prioridade | Módulo |
|---|---|---|---|
| FR-01 | Autenticar usuários e aplicar RBAC/permissions | P0 | M1 |
| FR-02 | Criar, versionar e configurar pesquisa | P0 | M1 |
| FR-03 | Registrar e revogar agentes | P0 | M1/M2 |
| FR-04 | Gerar tarefas keyword×UF e DAG | P0 | M2 |
| FR-05 | Claim transacional, lease e heartbeat | P0 | M2 |
| FR-06 | Respeitar capacidade por máquina e concorrência de scraping | P0 | M2 |
| FR-07 | Retry, pausa, cancelamento cooperativo e recuperação | P0 | M2 |
| FR-08 | Upload direto, confirmação e catálogo de artefatos | P0 | M2 |
| FR-09 | Preservar Bronze imutável e cobertura | P0 | M2 |
| FR-10 | Deduplicar com lineage | P0 | M3 |
| FR-11 | Triar Tech/ambígua/não Tech com regras versionadas | P0 | M3 |
| FR-12 | Enriquecer vagas Tech em lotes distribuídos | P0 | M3 |
| FR-13 | Classificar área, nível, tipo, localidade, skills e IA | P0 | M3 |
| FR-14 | Gerar e validar Silver versionada | P0 | M3 |
| FR-15 | Materializar datasets Gold com métricas documentadas | P0 | M4 |
| FR-16 | Exibir dashboards e filtros CDL sobre Gold publicada | P0 | M4 |
| FR-17 | Publicar Gold somente com aprovação técnica | P0 | M5 |
| FR-18 | Auditar ações, tentativas, versões e publicações | P0 | M1–M5 |
| FR-19 | Reprocessar etapas sem sobrescrever versões | P0 | M3/M5 |
| FR-20 | Exportar tabelas/indicadores publicados | P1 | M4/M5 |
| FR-21 | Importar históricos 2025/2026 disponíveis | P1 | M5 |
| FR-22 | Comparar versões e pesquisas com ressalvas metodológicas | P1 | M4/M5 |
| FR-23 | Alertas operacionais in-app de falhas, bloqueios e leases | P1 | M5 |
| FR-24 | Interface para revisão manual de amostras ambíguas | P1 | M3/M5 |

P0 = necessário para ciclo completo de homologação; P1 = parte desejada da V1, implementável após fluxo principal. Se houver corte de escopo, registrar explicitamente as P1 adiadas.

## 13. Requisitos não funcionais

| ID | Requisito | Verificação |
|---|---|---|
| NFR-01 | TLS e tokens seguros | Testes de autorização e inspeção de configuração |
| NFR-02 | Isolamento de permissões e dados não publicados | Testes de acesso negado por perfil |
| NFR-03 | Integridade e idempotência de artefatos | Upload repetido, corrompido e tentativa expirada |
| NFR-04 | Recuperação de agentes offline | Kill/restart de processo e desconexão de PC |
| NFR-05 | Observabilidade | Logs estruturados com `request_id`, `task_id`, `attempt_id`, métricas e alertas |
| NFR-06 | Reprodutibilidade | Reexecutar job com mesmos inputs, código e critérios; manifestos consistentes |
| NFR-07 | Backups | Procedimento documentado e teste de restauração do Postgres |
| NFR-08 | Retenção | Política de ciclo de vida para temporários; nunca excluir versão publicada sem governança |
| NFR-09 | Acessibilidade | Navegação por teclado, rótulos e contraste adequados |
| NFR-10 | Custo | Painel/relatório de consumo e alerta próximo de limites gratuitos |
| NFR-11 | Performance | Paginação, filtros server-side e Gold pré-agregada; metas de latência medidas no piloto |
| NFR-12 | Compatibilidade | Agente Python 3.10+ em Windows/Linux/macOS conforme testes; Chrome e perfis separados |
| NFR-13 | Segurança de scraping | Respeitar acesso permitido, limites e bloqueios; sem bypass de proteção |

## 14. Testes e homologação

### 14.1 Estratégia

- **Unitários:** normalização de cargos, dedup, triagem, mapeamento de schemas, métricas, transições de estado.
- **Contratos:** validação JSON Schema/OpenAPI, manifests, schemas Parquet, compatibilidade de adapters legados.
- **Integração:** Worker↔Postgres (claim concorrente), Worker↔R2 (upload/confirm), Auth/RBAC.
- **E2E:** dois agentes em máquinas distintas, pesquisa piloto com poucas keywords/UFs, pipeline completo, publicação e consulta CDL.
- **Resiliência:** desconectar máquina, expirar lease, duplicar upload, retomar checkpoint, falha de storage, tentativa tardia, revogar credencial.
- **Dados:** reconciliar totais por etapa, checar chaves, lineage, schemas, denominadores e reprocessamento.
- **Segurança:** tentativa de ler dataset não publicado, acesso cruzado, token expirado, URL assinada expirada, replay de complete.

### 14.2 Cenários mínimos de aceite

1. Criar pesquisa com duas palavras-chave e duas UFs; plano gera quatro tarefas de coleta.
2. Registrar dois agentes, atribuir tarefas sem duplicidade ativa e respeitar limite da máquina.
3. Receber CSV Bronze válido e CSV vazio legítimo; rejeitar checksum inválido.
4. Desconectar agente durante coleta; tarefa não confirmada é retomada, resultados aceitos permanecem.
5. Deduplicar e verificar vínculos de observações; triar três classes com hash de critérios.
6. Enriquecer fila Tech, preservar status por vaga, consolidar sem colisões de índices.
7. Produzir Silver curada com classificação e skills, qualidade e manifesto.
8. Produzir Gold; conciliar totais com Silver e exibir métricas documentadas.
9. Usuário CDL não acessa Gold não publicada; operador publica após aprovação.
10. Criar nova Silver/Gold sem sobrescrever publicação anterior; selecionar versão vigente.
11. Exportar dados publicados quando autorizado e impedir exportação fora do escopo.
12. Importar amostra histórica disponível sem alegar comparabilidade indevida.

## 15. Plano de implementação em cinco módulos

### M1 — Fundações e contratos

**Escopo:** estrutura do repositório, ambientes, migrations, Supabase Auth, RBAC, Worker, R2, catálogo de pesquisas, configs imutáveis, registro/provisionamento de agentes, audit trail, OpenAPI e schemas compartilhados.

**Entregáveis:** login, criação/consulta de pesquisa, configuração validada, registro de máquina/agente, storage privado e pipelines CI básicos.

**Aceite:** usuário autorizado cria pesquisa; usuário não autorizado é bloqueado; migrations reproduzíveis; artefato teste registrado no R2 com hash e manifesto.

### M2 — Orquestração distribuída e Bronze

**Escopo:** task planner, claim atômico, leases, heartbeat, capacidade de máquinas, retries, cancelamento, adapter do `coleta_glassdoor.py`, uploads, monitoramento Bronze.

**Entregáveis:** agentes em dois PCs coletam keywords×UF, mostram progresso, salvam Bronze e retomam falhas.

**Aceite:** execução piloto distribuída, nenhuma duplicidade ativa, recuperação após desligar agente, CSVs confirmados e matriz de cobertura.

### M3 — Pipeline Silver

**Escopo:** adapters de `deduplicar.py`, `filtrar_tech.py`, `enriquecer_paralelo.py`, `mesclar.py`; extração de classificação/skills dos notebooks para scripts; contratos canônicos, lineage, qualidade e gates.

**Entregáveis:** datasets `jobs_unique`, `tech_triage`, `job_enrichment`, `jobs_classified`, `job_skills`, `jobs_curated` versionados.

**Aceite:** fluxo Bronze→Silver reproduzível, três filas preservadas, IDs estáveis, status por vaga, reprocessamento sem perda histórica.

### M4 — Gold e Inteligência de Carreiras

**Escopo:** catálogo de métricas, agregações, APIs analíticas, dashboards CDL, filtros, metodologia, comparabilidade e exportação autorizada.

**Entregáveis:** panorama, áreas/senioridade, geografia, skills, IA, salários, histórico com ressalvas, explorador.

**Aceite:** gráficos conciliam com Silver; dados não publicados não aparecem; filtros e exportações usam versão publicada e denominadores corretos.

### M5 — Governança, publicação e homologação

**Escopo:** gates de aprovação, workflow de publicação, auditoria avançada, alertas in-app, backups, importação histórica quando possível, documentação operacional, testes de resiliência e segurança.

**Entregáveis:** fluxo de publicação completo, rollback lógico de versão vigente, runbook, checklist de homologação e relatórios de qualidade.

**Aceite:** pesquisa piloto de ponta a ponta com aprovação técnica; reprocessamento e publicação de nova versão; teste de falha e recuperação; CDL acessa apenas versões publicadas.

**Dependências:** M1 → M2 → M3 → M4; controles essenciais de M5 (segurança, auditoria, qualidade) começam nos módulos anteriores. Não adiar segurança/publicação básica para o fim.

## 16. Sequência sugerida de issues / backlog inicial

1. Criar monorepo e convenções de schema/OpenAPI.
2. Provisionar ambientes, secrets, bucket privado e migrations.
3. Implementar Auth, papéis e permission middleware.
4. Implementar CRUD/versionamento de pesquisas e configuração.
5. Implementar provisionamento de máquinas/agentes e revogação.
6. Implementar task planner e claim transacional com teste concorrente.
7. Implementar heartbeat, lease, retries, capacidade e cancellation.
8. Implementar upload R2 direto, confirmação e manifesto.
9. Construir agente Python com adapter da coleta e checkpoint.
10. Construir dashboard operacional de coleta e agentes.
11. Adaptar deduplicação e vínculos de observação.
12. Adaptar triagem Tech e versionamento de critérios.
13. Adaptar enriquecimento por lotes e merge por IDs globais.
14. Extrair classificação/skills dos notebooks para jobs testáveis.
15. Implementar checks e aprovação Silver.
16. Implementar agregações e catálogo Gold.
17. Implementar APIs e dashboards CDL.
18. Implementar publicação, versionamento vigente e histórico.
19. Implementar importação histórica, exportações e comparabilidade.
20. Executar homologação, segurança, backups e runbook.

Cada issue deve conter: objetivo, entradas/saídas, contratos, critérios de aceite, testes, dependências e evidência de conclusão.

## 17. Riscos e mitigação

| Risco | Impacto | Mitigação |
|---|---|---|
| Bloqueios/login/CAPTCHA Glassdoor | Coleta interrompida | Pausa controlada, alertas, revisão humana; não contornar proteções |
| Cotas gratuitas insuficientes | Indisponibilidade/custos | Medir piloto, limitar polling, uploads diretos, alertas, plano de degradação |
| Perfil Chrome compartilhado | Locks e corrupção de sessão | Um perfil exclusivo por processo; limite global de slots/abas |
| `source_index` duplicado entre lotes | Perda/merge incorreto | IDs globais e merge por job/attempt; testes de colisão |
| Dedup fallback colide | Vagas distintas fundidas | Preservar observações, flags e revisão de casos suspeitos |
| Mudanças de regras entre anos | Comparações enganosas | Versionar critérios e marcar comparabilidade por indicador |
| Notebooks não reproduzíveis | Gold inconsistente | Refatorar em funções/scripts com testes e inputs fixos |
| Falha entre upload e commit | Artefatos órfãos/duplicação | Estados intermediários, idempotência, reconciliação e limpeza |
| Tokens expostos | Acesso indevido | Credenciais por agente, revogação, escopo mínimo, segredos fora do repo |
| Dados históricos incompletos | Comparação parcial | Inventário, importação por evidência, flags de limitação |
| Acúmulo de objetos e logs | Custos e operação | Retenção configurada para temporários e logs; preservar publicações |

## 18. Questões de engenharia ainda abertas (não bloqueiam o desenho lógico)

1. Confirmar limites e preços atuais dos planos Cloudflare/Supabase no momento do deploy.
2. Escolher mecanismo exato de acesso Worker→Supabase (HTTP/RPC ou conexão gerenciada) e validar segurança/performance.
3. Definir thresholds operacionais após piloto: lote de enriquecimento, polling, timeout, retries, throughput, SLOs.
4. Definir biblioteca de transformação (pandas/Polars/DuckDB) e contrato de escrita Parquet, conforme benchmark real.
5. Inventariar artefatos históricos 2025/2026 e confirmar disponibilidade/licença de redistribuição.
6. Mapear integralmente colunas e cálculos dos notebooks para o catálogo de métricas Gold, incluindo amostras de validação.
7. Validar no código adaptado o comportamento de falhas e retomadas em Windows/Linux/macOS.
8. Definir política de backup, retenção, restauração e eventual exclusão conforme requisitos institucionais.

As decisões pendentes devem virar ADRs curtos e testes de spike; nenhuma delas autoriza substituir unilateralmente as decisões aprovadas da seção 0.

## 19. Definição de pronto (Definition of Done)

Um módulo só é considerado entregue quando: contratos documentados e versionados; testes automatizados passando; segurança e permissões verificadas; logs e erros observáveis; migrations reproduzíveis; documentação de operação atualizada; demonstração funcional com dados de teste; critérios de aceite evidenciados; sem segredos no repositório.

A **V1** está concluída quando a pesquisa piloto percorre **configuração → coleta distribuída → Bronze → Silver → Gold → aprovação técnica → publicação → consulta CDL**, suporta falhas de agentes e reprocessamento versionado, e os dados publicados são auditáveis e reconciliáveis.

## Apêndice A — Referências do repositório

- `https://github.com/kethlenmartins/student-job/tree/main/webscrapping/versao3`
- `webscrapping/versao3/README.md`
- `webscrapping/versao3/docs/plano-pipeline-maquina-unica.md`
- `webscrapping/versao3/docs/operacao-3-computadores-8-terminais.md`
- `webscrapping/versao3/coleta_glassdoor.py`
- `webscrapping/versao3/deduplicar.py`
- `webscrapping/versao3/filtrar_tech.py`
- `webscrapping/versao3/enriquecer_paralelo.py`
- `webscrapping/versao3/mesclar.py`
- `webscrapping/versao3/analytics/scp_01.ipynb` a `scp_04.ipynb`, `scp_comparativo.ipynb`, `scp_analise_softskills.ipynb`
- `webscrapping/versao3/criterios-2026.xlsx`
- `student_job_contratos_dados_v1.md` (especificação complementar dos contratos)

## Apêndice B — V2 futura (somente preparação contratual)

A V2 poderá substituir regras por NLP em duas fases: triagem por título antes do enriquecimento e classificação semântica de título+descrição após enriquecimento. A V1 deve persistir `classification_method`, `ruleset_or_model_version`, evidências e status de revisão, mas **não implementará modelos NLP**. Migração futura requer dataset rotulado, baseline e avaliação de precisão/recall/F1, preservando Silver/Gold anteriores.
