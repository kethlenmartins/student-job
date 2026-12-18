# Operar agentes Student Job V4

## Fluxo

Admin/Operator cadastra o agente em **Gestão Técnica → Agentes → Cadastrar agente**. O Worker cria a máquina, o agente e uma credencial aleatória; somente o hash SHA-256 da credencial é gravado em `agent_credentials.token_hash`. A resposta de provisionamento contém o token uma única vez. Guarde-o em cofre de segredos ou no arquivo de ambiente local com permissão `600`. Fechar o diálogo descarta o valor da memória da página. Se perder o token, provisione uma nova credencial por rotação (ainda não existe endpoint de revogação/rotação nesta versão).

O agente é um executor local: a plataforma não consegue iniciar processos em uma máquina sem que o serviço local tenha sido instalado e autorizado. `run` mantém heartbeat periódico e renova cada lease ativa pelo endpoint autenticado de heartbeat da tentativa. Renovação rejeitada por expiração ou credencial inválida impede a consolidação; para coleta, o processo filho é encerrado.

## Ubuntu/Linux

Pré-requisitos: Python 3.10+, Git, Chrome/Chromium e sessão Glassdoor válida no perfil local do navegador. A coleta usa o script V3 já incluído no repositório. O modo de enriquecimento depende do adaptador de navegador implementado; sem adaptador configurado, falha de forma recuperável. Não use o modo de demonstração para coleta real.

No clone do repositório:

```bash
cd versao4/agents/python
python3 -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -e .
student-job-agent --help
```

Instale/configure Playwright apenas se a versão do coletor utilizada exigir: confira as instruções do coletor e então execute `python -m playwright install chromium` no ambiente virtual. O agente reutiliza uma sessão Chrome/Glassdoor do perfil local; autentique esse perfil manualmente antes de habilitar tarefas de coleta. Não compartilhe o diretório do perfil entre agentes simultâneos.

Crie diretório e arquivo de credenciais privados:

```bash
install -d -m 700 "$HOME/.config/student-job"
install -m 600 /dev/null "$HOME/.config/student-job/agent.env"
```

Edite `agent.env` com editor local e inclua `STUDENT_JOB_API_URL`, `STUDENT_JOB_AGENT_TOKEN`, `STUDENT_JOB_AGENT_CAPABILITIES=collect,enrich` e `STUDENT_JOB_CHROME_PROFILE` (caminho do perfil usado pelo coletor). Não cole o token em terminal compartilhado, ticket, chat ou logs.

Teste a conexão:

```bash
set -a
. "$HOME/.config/student-job/agent.env"
set +a
student-job-agent --machine-name coletor-01 heartbeat
```

Para executar continuamente no terminal:

```bash
set -a
. "$HOME/.config/student-job/agent.env"
set +a
student-job-agent --machine-name coletor-01 --profile "$STUDENT_JOB_CHROME_PROFILE" run
```

`run` supervisiona slots e continua consultando quando a fila está vazia. Parâmetros: `--slots` capacidade desejada, `--poll-seconds` (15), `--heartbeat-seconds` (30), `--lease-renew-seconds` (60). O Worker limita claims pela capacidade persistida da máquina. Como o coletor V3 usa um perfil Chrome persistente, o executor limita coleta a um slot efetivo por serviço até haver suporte a perfis autenticados isolados por slot; tarefas sem navegador podem usar os slots configurados. A contagem de slots registrada não significa que todos possam coletar simultaneamente. Ctrl+C encerra o supervisor; a sessão precisa permanecer ativa para tarefas com navegador.

## systemd de usuário (opcional)

O template está em `versao4/agents/systemd/student-job-agent.service`. Copie-o e ajuste somente o nome do agente:

```bash
mkdir -p "$HOME/.config/systemd/user"
cp versao4/agents/systemd/student-job-agent.service "$HOME/.config/systemd/user/student-job-agent.service"
systemctl --user daemon-reload
systemctl --user enable --now student-job-agent.service
systemctl --user status student-job-agent.service
journalctl --user -u student-job-agent.service -f
```

O template é um exemplo e precisa apontar para o caminho real do clone e para o ambiente virtual criado. Ele não instala nem inicia nada sozinho. Antes de copiar, ajuste `WorkingDirectory` e `ExecStart` para o caminho absoluto da sua máquina; não copie por cima de um serviço já existente. Serviço de usuário não requer `sudo`; lê credenciais de `~/.config/student-job/agent.env`. Não configure `loginctl enable-linger` automaticamente. Suspensão/desligamento interrompem heartbeats; Chrome pode exigir sessão gráfica ativa.

## Credenciais e estados

T05 atualiza a lista por polling. `online` significa heartbeat recente (até 5 minutos), `stale` entre 5 e 15 minutos, `offline` depois de 15 minutos e `revoked` para agente revogado. Rotação invalida atomicamente a credencial anterior; tarefas ativas podem continuar com o mesmo agente lógico. Revogação marca tentativas ativas como retryable e encerra o fencing, permitindo redistribuição. Apenas hash SHA-256 é persistido. A credencial nova é exibida uma vez no detalhe do agente. `accepting tasks` depende de conectividade, slot livre, capacidade compatível e fila. Não há controle remoto de pausa/início do processo local.

## Testes e suporte

Os testes Python simulam respostas HTTP do Worker; não comprovam atomicidade PostgreSQL nem integração real com Supabase/R2. Não execute tarefas Glassdoor reais em homologação. A migration M8 é local e precisa ser aplicada antes de usar endpoints de rotação/revogação e renew fenced.
