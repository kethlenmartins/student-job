# Operação M3 — executor local Bronze

O agente executa uma tarefa `collect.glassdoor` como uma única combinação de
keyword × UF. Ele reutiliza o coletor V3 sem alterar a coleta histórica:

```bash
student-job-agent --machine-name coletor-01 --profile chrome-profile-coletor run
```

O perfil Chrome é exclusivo por agente e precisa ter uma sessão Glassdoor ativa.
O comando cria o CSV em `webscrapping/versao3/data/runs/<task_id>/bronze/` e um
manifesto com tamanho, SHA-256, quantidade de linhas, tarefa e tentativa.

Com o binding privado `ARTIFACTS` configurado no Worker, o agente envia o CSV ao
endpoint Bronze. O Worker preserva o objeto no R2, recalcula seu SHA-256,
registra o catálogo e aceita a tentativa transacionalmente. Sem o binding, o
agente falha sem concluir a tarefa; o CSV e manifesto locais permanecem para
reenvio.
