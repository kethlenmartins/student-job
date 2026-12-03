# Operação M4 — snapshots, qualidade e publicação

M4 registra os arquivos derivados já produzidos por um agente local. O Worker
não executa ETL: ele preserva o manifesto no R2, registra a linhagem e aplica
os gates de qualidade e publicação.

## Registrar uma versão

Envie `POST /api/v1/researches/{research_id}/datasets` como admin ou operator.
O corpo contém `layer` (`silver` ou `gold`), `dataset_name`, o manifesto do
contrato v1, `input_version_ids` e `quality_checks`. Cada objeto do manifesto
precisa estar sob `research/{research_id}/` e declarar tamanho e SHA-256.

O endpoint cria uma nova versão por `dataset_name`; não sobrescreve versões
anteriores. Os inputs devem pertencer à mesma pesquisa e são gravados em
`dataset_lineage`.

## Gate e publicação

1. Revise as checagens. `blocking/failed` impede aprovação.
2. Faça `POST .../datasets/{dataset_version_id}/approve` (opcionalmente com
   `{ "reason": "..." }`). A decisão é imutável e auditada.
3. Para Gold, faça `POST .../datasets/{dataset_version_id}/publish`.

O banco só publica Gold aprovada, troca o ponteiro vigente de forma
transacional e marca a publicação anterior como `superseded_at`. Silver nunca é
publicada para consumo.
