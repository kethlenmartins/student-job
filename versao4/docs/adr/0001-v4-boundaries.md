# ADR 0001 — Limites da V4

## Decisão

O Worker coordena e autoriza; agentes Python locais executam Playwright e ETL;
R2 guarda artefatos privados; Postgres guarda somente controle e catálogo.

## Consequências

- Nenhum CSV completo é armazenado no Postgres.
- O navegador não é executado no Worker.
- Bronze é imutável e o agente só conclui uma tarefa depois do aceite do artefato.
- Identidade global usa `job_id`/`observation_id`, nunca índices locais da V3.
