# Student Job — V4

Fundação da plataforma descrita em `student_job_prd_tecnico_v1.md`. Esta pasta
é independente da V3: não move, modifica nem executa os artefatos legados.

## Estrutura

```text
versao4/
├── apps/
│   ├── api/          # Cloudflare Worker: API, autorização e orquestração
│   └── web/          # React/Vite: Gestão Técnica e Inteligência de Carreiras
├── agents/python/    # Agente local, sem navegador no Worker
├── infra/supabase/   # Migrations e políticas do plano de controle
├── packages/contracts/ # Contratos TypeScript compartilhados
└── docs/             # ADRs e guia de desenvolvimento
```

## Estado inicial (M1)

- Contratos canônicos para pesquisa, tarefa, tentativa, artefato e dataset.
- Migration inicial para Auth/RBAC, pesquisas, agentes, tarefas, artefatos,
  versões, aprovações e auditoria.
- Worker que valida sessão Supabase, aplica perfil de acesso e persiste/lista pesquisas.
- Configurações imutáveis de coleta (keywords, UFs e limites), preview de
  tarefas e transição controlada de `draft` para `ready`.
- Dashboard React com login, catálogo, criação e configuração de pesquisa.
- Planner transacional de coleta, credenciais individuais de agentes, heartbeat
  e claim atômico com lease renovável.
- Executor local Bronze que adapta o coletor V3 para uma tarefa keyword × UF e
  produz manifesto SHA-256 recuperável antes do upload.
- Catálogo imutável de snapshots Silver/Gold, com linhagem, checagens de
  qualidade, aprovação técnica e publicação Gold auditável.

Nenhuma credencial, bucket, pesquisa real ou dado da V3 é copiado para esta
pasta. Configure os serviços externos antes de ativar agentes.

O projeto de desenvolvimento Supabase é `student-job-dev`
(`hnntovwshqcoyjjadskv`). O roteiro completo para vincular o CLI, aplicar a
migration e iniciar a interface está em [Configurar Supabase dev](docs/configurar-supabase-dev.md).

## Desenvolvimento local

```bash
cd versao4
pnpm install
pnpm dev:web
pnpm dev:api
```

Use Node.js 22.12 ou superior para o Worker/Wrangler. O frontend também compila
em Node 20, mas o Wrangler atual não executa nessa versão.

Copie os arquivos `.env.example` de cada app para `.env`. No Worker, configure
`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` e
`BOOTSTRAP_ADMIN_EMAIL`; no frontend, use somente URL, chave anônima e a URL
da API. Nunca use `SUPABASE_SECRET_KEY` no frontend ou nos agentes.

## Próximos passos

1. Configurar o Supabase dev e criar o primeiro usuário administrador.
2. Provisionar R2/Cloudflare por ambiente quando a conta estiver habilitada.
3. Provisionar o primeiro agente e testar o fluxo descrito em
   [Operação M2](docs/operar-m2-coleta.md).
4. Criar o bucket privado R2 configurado em `apps/api/wrangler.toml`, aplicar a
   migration M3 e testar o fluxo completo descrito em
   [Operação M3](docs/operar-m3-coleta-local.md).
5. Aplicar a migration M4 antes de registrar snapshots processados. Uma versão
   só pode ser aprovada sem checagens bloqueantes falhas, e somente Gold
   aprovada pode ser publicada.
