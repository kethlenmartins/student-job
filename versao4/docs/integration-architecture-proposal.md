# Proposta de arquitetura de integração — fase 0

## Invariantes

1. A interface de [`design/prototype/`](../design/prototype/) é a referência de experiência; cada componente recebe dados com origem e estado explícitos. Nenhuma fixture aparece em uma pesquisa real.
2. `research_id + dataset_version_id + metric_definition_version + filtros` identificam uma consulta. O Viewer vê somente publicação vigente autorizada; o CDL vê candidatos conforme RBAC. Importação e publicação são operações distintas.
3. `null`, indisponível, amostra insuficiente e não comparável são estados distintos. Cada percentual inclui numerador, denominador e população; exportações incluem os mesmos metadados.
4. O navegador não acessa Drive/R2 diretamente nem recebe credenciais de armazenamento. O Worker autoriza e serve agregados; dados por vaga exigem autorização CDL e paginação.

## Camada única de acesso

No protótipo, substituir imports de dados nos **pontos de composição** (`app.js`, `studio.js`, `workbench.js`, `grafo/data.js`) por um módulo de acesso com operações de domínio, por exemplo `listResearches`, `getPublication`, `getMetric`, `getSeries`, `listReviewJobs`, `getReviewSummary`, `getGraph`, `saveCuration`, `approve`, `publish`, `export`. O módulo valida payload, mapeia status V4 para os modelos de exibição e preserva a origem. `publicationApi` já concentra parte das chamadas, mas apenas para o servidor simulado e sem contratos de métrica/revisão. Não criar um adaptador genérico que retorne fixtures em falha de rede: a falha deve chegar à tela.

```mermaid
flowchart LR
  UI[CDL/Viewer P02] --> DA[Camada de acesso e modelos de exibição]
  DA --> API[Worker V4: JWT, RBAC, contratos]
  API --> DB[Supabase: catálogo, decisões, publicação]
  API --> AGG[Produtos agregados versionados]
  AGG --> STORE[Armazenamento de artefatos: Drive após reconciliação ADR 0002]
  HIST[CSVs históricos imutáveis] --> IMPORT[Importação administrativa com hashes e método]
  IMPORT --> DB
  IMPORT --> AGG
```

Contratos mínimos: `ResearchContext {researchId, edition, period, snapshotId, datasetVersionId, publicationId?, sourceKind, methodologyVersion, status}`; `MetricResult {metricId, dimensions, value|null, unit, numerator|null, denominator|null, validSampleSize|null, coverage|null, availability, comparability, qualityNotes}`; `ReviewJob {sourceId, original, treated?, eligibility, reason?}`; `Graph {nodes, edges[{source,target,jobCount,denominator,methodVersion}], table}`. IDs históricos sem chave de vaga devem ser opacos e limitados ao snapshot; ausência de correspondência Silver/Gold deve ser reportada.

O Worker serve uma versão materializada por combinação permitida de dimensões. Consultas ad hoc por vaga, se necessárias na bancada, usam paginação e filtros validados no servidor. Agregações e grafo são produzidos a partir de snapshots selecionados com notebook/regra versionados **em etapa futura**, sem alterar os CSVs históricos; nenhum cálculo novo deve ser chamado de número publicado antes de revisão metodológica. O catálogo e `quality_checks` guardam hashes, contagem, esquema, origem e resultado da validação. Os RPCs V4 continuam sendo o único caminho de aprovação/publicação.

## Integração com React: alternativas

| Alternativa | Esforço | Fidelidade visual | Reuso/manutenção | Teste/segurança/desempenho |
| --- | --- | --- | --- | --- |
| Servir o protótipo JS como aplicação separada sob `/viewer` e `/cdl` com cliente V4 | menor para primeiras fatias | máxima; CSS/DOM preservados | duas superfícies de frontend, mas sem retrabalho visual | testar contrato e RBAC no Worker; bundle separado; atenção a sessão/CSP |
| Incorporar o protótipo como ilha JS dentro de rotas React, mantendo renderizadores | médio | alta após testes de CSS/DOM | compartilha shell/autenticação; ciclo de vida e eventos exigem isolamento | testes de montagem/desmontagem; evitar fetch duplicado e vazamento de estado |
| Migrar telas gradualmente para componentes React com paridade visual | alto | depende de homologação por tela | maior convergência futura com `apps/web` | melhor composição de estado/testes, mas regressão visual e prazo maiores |

**Recomendação para a primeira integração, sujeita à homologação:** manter o protótipo como aplicação separada servida pela plataforma e substituir fontes via camada única. Isso entrega dados reais com menor alteração visual; React permanece responsável pelas telas operacionais já existentes. Não decidir agora pela reescrita. Após uma fatia vertical (panorama, área, histórico) e testes de fidelidade, medir custo de manutenção e decidir se ilha ou migração gradual compensa. A autenticação deve ser real em qualquer alternativa; a rota `/cdl/` isolada não é controle de acesso.

## Gatilhos de decisão antes da implementação

- Selecionar explicitamente o snapshot analítico 2025 (snapshot-10 é preferencial, não publicação oficial), versão de critérios e período de cada pesquisa.
- Aprovar matriz de comparabilidade por indicador para 2025, julho e novembro; bloquear série onde faltar decisão.
- Definir se acesso público ao Viewer pode expor agregados históricos e quais versões. Nenhuma publicação automática.
- Fechar reconciliação ADR 0002: cópia imutável/hash, catálogo de IDs Drive, autorização de leitura, compatibilidade com manifestos R2 existentes e rollback.

Essas decisões são gates de dados e governança, não pré-condições para preservar o frontend e construir o cliente de leitura. Referências: [mapeamento](visualization-data-mapping.csv), [lacunas V4](v4-integration-gap-analysis.md), [roadmap](refactoring-roadmap.md).
