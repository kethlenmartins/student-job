# QA multiagente — onboarding

## Admin/Operator

- Abrir T05 e provisionar máquina/agente com capacidades e slots permitidos.
- Confirmar que a credencial aparece na resposta inicial e deixa de existir ao fechar o diálogo.
- Verificar instruções locais, primeiro heartbeat e atualização da conectividade.
- Rotacionar a credencial; confirmar que a anterior falha e a nova conecta.
- Revogar e confirmar que novas chamadas falham e tarefas ativas retornam à fila.
- Confirmar que a mesma credencial não é retornada no GET de agente.

## Segurança

- Analyst/Viewer não devem acessar o endpoint de provisionamento (403).
- O banco armazena somente `token_hash`; o token não entra em query cache, storage do navegador ou URL.
- Credencial inválida deve ser rejeitada pelo heartbeat/claim/renew/result. A migration M8 implementa rotação e revogação via RPC atômica; testar localmente após aplicar M8 em banco descartável.

## Teste sintético

Executar dois agentes simulados contra fixtures/mock do control plane, cada um com capacidades distintas. Verificar heartbeat, claim compatível, falha/release de lease e nova atribuição. Não utilizar Glassdoor, scraping ou publicação real. Os testes unitários atuais cobrem a decisão de concorrência, endpoint de renewal e resposta a expiração; a demonstração ponta a ponta com PostgreSQL local continua necessária para provar atomicidade e redistribuição.
