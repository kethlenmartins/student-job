# Operação M2 — tarefas de coleta

Antes de usar o M2, aplique a migration
`20261120000000_m2_collection_execution.sql` com o fluxo descrito em
`configurar-supabase-dev.md`.

## 1. Provisionar um agente

Um admin autenticado deve chamar a API. O token retornado aparece uma única vez;
guarde-o na máquina do agente, nunca no Git ou no frontend.

```bash
curl -X POST "$API_URL/api/v1/agents" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"machine_name":"coletor-01","agent_version":"0.1.0","capabilities":["collect"],"max_scraping_slots":4}'
```

Defina os valores retornados/necessários no computador coletor:

```bash
export STUDENT_JOB_API_URL=https://sua-api.example
export STUDENT_JOB_AGENT_TOKEN='token-retornado-no-provisionamento'
```

## 2. Iniciar e distribuir uma coleta

Na Gestão Técnica, uma pesquisa `ready` mostra o botão **Iniciar coleta e gerar
tarefas**. Essa ação cria uma execução e uma tarefa `collect.glassdoor` para cada
combinação de palavra-chave e UF, e muda a pesquisa para `collecting`.

No computador provisionado, valide a conexão e reserve uma tarefa:

```bash
student-job-agent --machine-name coletor-01 heartbeat
student-job-agent --machine-name coletor-01 claim
```

O retorno de `claim` contém o payload da tarefa, `attempt_id`, `lease_token` e a
expiração. Nesta etapa, o agente somente reserva a tarefa; a adaptação do scraper
V3, upload de Bronze e confirmação de conclusão pertencem ao próximo marco.

## Garantias M2

- O início da coleta é transacional e materializa as tarefas de forma atômica.
- Cada agente usa uma credencial individual cujo hash é o único valor persistido.
- Um claim usa bloqueio no banco e concede um lease de cinco minutos.
- Leases expirados voltam a `retryable` quando outro agente busca trabalho.
- O lease pode ser renovado por `POST /api/v1/agents/claims/{attempt_id}/heartbeat`
  com `{ "lease_token": "..." }`.
