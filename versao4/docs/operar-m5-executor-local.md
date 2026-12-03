# Operação M5 — executor local Silver/Gold

O executor não acessa o navegador, não altera Bronze e usa somente a biblioteca
padrão do Python. Ele materializa CSVs canônicos e manifestos com hashes:

```bash
cd versao4/agents/python
python -m student_job_agent.cli transform \
  --research-id SEU_UUID \
  --input-dir ../../webscrapping/versao3/data/runs/SEU_RUN/bronze \
  --output-dir /tmp/student-job-output
```

O resultado contém `silver/`, `gold/` e um manifesto ao lado de cada partição.
Por padrão, a triagem e skills usam regras internas mínimas identificadas como
`builtin-v1`. Para uma rodada publicável, forneça `--rules regras.json`; o hash
do arquivo entra em todos os manifestos. Exemplo:

```json
{"tech_terms":["python","analista de dados"],"blacklist_terms":["vendas"],"skills":{"python":"linguagem","sql":"banco_de_dados"}}
```

O executor preserva todos os links observação→vaga, deduplica por
`jobListingId` quando disponível e pelo fallback título+empresa+localização.
Triagem ambígua fica como `ambigua`; classificação que não é sustentada pelas
regras continua `unknown`, em vez de ser inferida.

## Enviar e registrar automaticamente

Provisione o agente com a capability `transform` (ela pode coexistir com
`collect`) e configure `STUDENT_JOB_API_URL` e `STUDENT_JOB_AGENT_TOKEN`. Então
adicione `--register` ao comando. Para cada partição, o agente envia o CSV para
o bucket privado, o Worker recalcula o SHA-256 e só então registra o snapshot
como `validated` junto das checagens de qualidade. O token do agente não pode
aprovar nem publicar: essas ações continuam exclusivas da Gestão Técnica.
