# Supabase — ambiente `student-job-dev`

Project Ref: `hnntovwshqcoyjjadskv`.

Esta configuração cria somente o plano de controle: autenticação, perfis,
pesquisas, tarefas e auditoria. O R2 ainda não participa desta etapa.

## 1. Inicializar e vincular o CLI

No terminal, dentro de `versao4`, execute:

```bash
source /home/inteli/.nvm/nvm.sh
nvm use 22

pnpm dlx supabase@latest init --workdir infra
pnpm dlx supabase@latest login
pnpm dlx supabase@latest link --workdir infra --project-ref hnntovwshqcoyjjadskv
```

O último comando pode pedir a senha do banco definida ao criar o projeto. Ela
fica somente no terminal/gerenciador de credenciais local.

## 2. Conferir e aplicar a migration

Primeiro execute a simulação:

```bash
pnpm dlx supabase@latest db push --workdir infra --remote --dry-run
```

Ela deve listar a migration pendente `20261119001000_research_configuration.sql`
(e a `20261119000000_m1_control.sql` somente se o M1 ainda não tiver sido
aplicado). Se estiver correto, aplique:

```bash
pnpm dlx supabase@latest db push --workdir infra --remote
```

Não use `db reset --remote`: ele é destrutivo para o banco remoto.

## 3. Criar o primeiro usuário

No Dashboard do Supabase, acesse **Authentication → Users → Add user** e crie
o usuário com o e-mail que será usado em `BOOTSTRAP_ADMIN_EMAIL`. O primeiro
login desse e-mail pela interface V4 cria o perfil `admin` no plano de
controle. Outros usuários não recebem acesso automaticamente.

## 4. Variáveis locais

Crie os arquivos ignorados pelo Git:

```bash
cp apps/api/.env.example apps/api/.dev.vars
cp apps/web/.env.example apps/web/.env
```

Em **Settings → API Keys** do Supabase, preencha URL e a chave `publishable`
nos dois arquivos; somente em `apps/api/.dev.vars`, preencha também a chave
`secret`. Nunca copie essa última para o frontend, agentes ou Git.

Em `apps/web/.env`, use `http://127.0.0.1:8787` como `VITE_API_BASE_URL`. Em
`apps/api/.dev.vars`, use
`http://127.0.0.1:5173,http://127.0.0.1:5174` como `ALLOWED_ORIGIN`. Assim a
API aceita a porta alternativa escolhida pelo Vite se 5173 já estiver ocupada.

## 5. Rodar e testar

Em dois terminais:

```bash
pnpm dev:api
```

```bash
pnpm --filter @student-job/web dev --host 127.0.0.1
```

Abra `http://127.0.0.1:5173`, entre com o primeiro usuário e crie uma pesquisa
de teste. O Worker valida a sessão no Supabase e grava a pesquisa e o evento de
auditoria no banco.
