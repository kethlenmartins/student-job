# Fase 4D.1 — Homologação visual local

## Ambiente inspecionado

- SO: Ubuntu 24.04 / Linux 7.0.
- Node.js 22.23.5; Python 3.12.3.
- Dependências do monorepo já estão instaladas.
- `apps/web/.env` e `apps/api/.dev.vars` existem; seus valores não são exibidos neste documento.
- Google Chrome 155 e Playwright 1.38 estão instalados.
- Não há Supabase, R2 ou Worker local em execução nesta sessão. O frontend pode usar as URLs configuradas, mas não foram feitas mutações, migrations, coleta ou publicação.

## Servidor em execução

- URL nesta sessão: `http://127.0.0.1:5173/`
- Comando executado: `cd versao4/apps/web && ./node_modules/.bin/vite --host 127.0.0.1 --port 5173`
- Reiniciar: encerre o processo e repita o comando acima.
- Encerrar: `Ctrl+C` no terminal que executa Vite.

O endereço é local ao ambiente de execução isolado; ele pode não ser alcançável diretamente do navegador da pessoa revisora. Para reproduzir em outra máquina, copie o repositório, configure `apps/web/.env` com ambiente de desenvolvimento autorizado e execute o mesmo comando.

## Perfis e rotas

O login real exige sessão Supabase. Não foram criadas sessões falsas, bypass de autenticação ou modo demo, pois o modo de demonstração ainda não existe e criá-lo com fixtures completas de T01–T14/A01–A09/V01 exigiria uma entrega própria sem risco de confusão com produção.

Após login com usuário autorizado, as rotas seguem o RBAC existente:

- Admin/Operator: `/operacao` e suas telas técnicas.
- Analyst: `/inteligencia`, A01–A09.
- Viewer: `/pesquisa`.

## Evidência visual disponível

Chrome headless capturou a tela de login com sucesso em `/tmp/student-job-login.png`. A tela apresentou tipografia, formulário, foco visual e hierarquia sem erro de carregamento. Não foram produzidos screenshots autenticados por não usar credenciais reais.

## Limitações e checklist manual

- Navegar login, gestão técnica, CDL e Viewer com contas de homologação autorizadas.
- Verificar seleção explícita de execução/versão no CDL quando existirem múltiplas versões.
- Validar filtros Gold, exportação contextualizada e estados indisponíveis.
- Conferir responsividade em 1440, 1024, 768, 390 e 320 px.
- Executar Playwright/axe autenticado somente após disponibilizar fixtures ou uma conta de homologação segura.
- Não foram instaladas dependências, aplicadas migrations ou usados dados reais.

## Problemas identificados

- O comando global `pnpm` tenta consultar o registry por Corepack em ambiente sem DNS; os binários locais do workspace funcionam.
- A configuração Playwright existente inicia Vite por `pnpm`, portanto precisa ser ajustada para o binário local ou executada em ambiente com pnpm funcional.
- A ausência de dados/sessão de homologação impede percorrer telas autenticadas nesta sessão.
# Atualização: onboarding dos agentes

- T05/T06 agora incluem provisionamento e ações de rotação/revogação no código local.
- Migration local M8 necessária para renew fenced e credenciais; não aplicada remotamente.
- Testes sem navegador cobrem a lógica unitária do executor. Screenshots/Playwright de onboarding ainda não foram executados nesta continuação.
- Não registrar nem capturar token de agente em evidências.
