# ADR 0002 — Google Drive como armazenamento central das pesquisas

Status: **decidido, migração planejada e ainda não implementada**.

## Decisão

O Google Drive será o armazenamento central dos arquivos das pesquisas, incluindo os CSVs de todas as fases do pipeline (Bronze, Silver, Gold e enriquecimento).

## Relação com o ADR 0001

Esta decisão muda a premissa "R2 guarda artefatos privados" do [ADR 0001](0001-v4-boundaries.md). O restante do 0001 permanece: o Worker coordena e autoriza, os agentes Python executam Playwright e ETL, e o Postgres guarda somente controle e catálogo.

## Situação atual

Nenhuma parte da V4 foi alterada por esta decisão. Continuam como estão:

- Cloudflare R2 e Workers.
- Supabase e suas migrations.
- Os agentes Python e os contratos de dados.
- Qualquer integração com Google Drive ou Rclone, que ainda não existe.

## Fora do escopo desta etapa

A migração será tratada em uma etapa independente. Ela deverá definir, no mínimo:

- Como os agentes gravam e leem no Drive, e que mecanismo de sincronização será usado.
- Como o aceite de artefatos e a imutabilidade do Bronze, hoje garantidos pelo R2, serão preservados.
- Como o acesso privado e a separação entre dados brutos e agregados públicos serão mantidos.
- O que acontece com os artefatos já existentes no R2 e com os contratos de dados que referenciam suas chaves.

## Impacto no protótipo CDL/Viewer

Nenhum. O protótipo em `versao4/design/prototype/` não acessa R2, Drive nem API. Ele lê fixtures e agregados locais, e a troca da fonte de dados será feita pela camada de acesso descrita em `design/prototype/docs/FIXTURES-E-DADOS.md`.
