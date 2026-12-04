# Operar agentes Student Job V4

## Fluxo

Admin/Operator cadastra o agente em **Gestão Técnica → Agentes → Cadastrar agente**. O Worker cria a máquina, o agente e uma credencial aleatória; somente o hash SHA-256 da credencial é gravado em `agent_credentials.token_hash`. A resposta de provisionamento contém o token uma única vez. Guarde-o em cofre de segredos ou no arquivo de ambiente local com permissão `600`. Fechar o diálogo descarta o valor da memória da página. Se perder o token, provisione uma nova credencial por rotação (ainda não existe endpoint de revogação/rotação nesta versão).

O agente é um executor local: a plataforma não consegue iniciar processos em uma máquina sem que o serviço local tenha sido instalado e autorizado. Depois de iniciado, o comando `run` mantém o processo ativo, atualiza heartbeat, consulta a fila, respeita as capacidades anunciadas e executa tarefas compatíveis. O control plane continua decidindo leases e tentativas.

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

`run` consulta uma tarefa por vez, aguarda `--poll-seconds` (padrão 15) quando a fila está vazia, e repete após falhas transitórias. Ctrl+C encerra o loop. A sessão precisa permanecer ativa para tarefas que usam navegador.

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

O serviço é de usuário, não requer `sudo`, reinicia após falha e lê credenciais de `~/.config/student-job/agent.env`. Não configure `loginctl enable-linger` automaticamente: isso altera o comportamento da sessão do usuário. Em máquinas suspensas/desligadas o agente fica offline; execução do Chrome pode exigir sessão gráfica desbloqueada. Para parar/remover: `systemctl --user disable --now student-job-agent.service`, depois remova manualmente o serviço e o arquivo de credenciais quando tiver certeza de que não são mais necessários.

## Estados e limites

T05 atualiza a lista por polling. O primeiro heartbeat atualiza `last_seen_at`; `online` significa heartbeat recente (até 5 minutos), `stale` entre 5 e 15 minutos, `offline` depois de 15 minutos e `revoked` quando a credencial/agente foi revogado. Slots vêm da máquina e as tentativas com lease ativo ocupam slots. `accepting tasks` não é persistido como estado separado: depende de conectividade, slot livre, capacidade compatível e tarefas pendentes. Não há ação remota de iniciar/parar/reiniciar nem rotação/revogação de credencial exposta por API nesta entrega.

## Testes e suporte

`run` pode ser validado com mocks do executor e fila de teste; não execute tarefas Glassdoor reais em homologação. O Worker exige Supabase e binding R2 para as operações que armazenam artefatos. A disponibilidade local dessas dependências não prova integração real.
