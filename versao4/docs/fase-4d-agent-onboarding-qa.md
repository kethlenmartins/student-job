# QA multiagente — onboarding

## Admin/Operator

- Abrir T05 e provisionar máquina/agente com capacidades e slots permitidos.
- Confirmar que a credencial aparece na resposta inicial e deixa de existir ao fechar o diálogo.
- Verificar instruções locais, primeiro heartbeat e atualização da conectividade.
- Confirmar que a mesma credencial não é retornada no GET de agente.

## Segurança

- Analyst/Viewer não devem acessar o endpoint de provisionamento (403).
- O banco armazena somente `token_hash`; o token não entra em query cache, storage do navegador ou URL.
- Credencial inválida deve ser rejeitada pelo heartbeat/claim. Revogação e rotação por interface aguardam endpoint dedicado; não estão simuladas.

## Teste sintético

Executar dois agentes simulados contra fixtures/mock do control plane, cada um com capacidades distintas. Verificar heartbeat, claim compatível, falha/release de lease e nova atribuição. Não utilizar Glassdoor, scraping ou publicação real. Registrar como teste com mocks, não como integração Supabase/R2.
