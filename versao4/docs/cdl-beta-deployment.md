# Beta convidada do CDL histórico — preparação, sem deploy

A beta usa o protótipo CDL existente em `/cdl/#/historico`. Cloudflare Pages hospeda apenas HTML, JS, CSS e fontes; **Pages Functions (runtime Workers)** serve uma API somente leitura. Um bucket R2 privado contém `index.json` e os três estudos versionados. Cloudflare Access deve proteger **todo o hostname da beta**, inclusive assets e `/cdl/api/*`; a Function verifica de novo a assinatura, `iss`, `aud` e validade temporal do JWT Access. O Worker não aceita escrita, nomes de objeto R2 fornecidos pelo navegador ou seletor de publicação. O Viewer e a publicação oficial continuam separados.

## Exposição já existente

`prototipo/historical-products.json`, manifesto e catálogo já foram commitados no repositório público. O produto tem 6,56 MB e inclui coortes de títulos, áreas, senioridade, flags IA/competências e faixas salariais; algumas coortes têm uma única vaga. A autorização da API **não** os torna secretos no histórico do GitHub. O responsável pelo produto confirmou que os agregados podem permanecer públicos no GitHub. O build beta exclui o JSON do pacote Pages por redução de superfície e para controlar o acesso da aplicação, sem alegar confidencialidade retroativa.

## O que está pronto no código

- `npm run build:beta` gera `beta-site/` (608 KB no build local) e `beta-private/` (estudos e manifesto de upload R2); ambos são ignorados pelo Git. A lista de cópia é explícita e não inclui CSV, ZIP, servidor Python, `snapshots.mjs` ou `historical-products.json`.
- A Function `functions/cdl/api/[[path]].js` valida Cloudflare Access, verifica SHA-256 do estudo lido do R2, serve catálogo e estudo, e responde 405 para escrita. `session.beta` limita a navegação do frontend às pesquisas históricas. A montagem da Function foi compilada localmente pelo Wrangler; a rota gerada é `/cdl/api/*`.
- `npm run test:beta` verifica JWT válido/inválido, escrita negada, pesquisa fora da allowlist, hash R2 e ausência do produto no pacote estático. Não executa Cloudflare real.

## Recursos e configuração manuais antes de convidar

1. Aprovar conta/plano e limites de Pages, Functions, R2 e Access. Esta tarefa não cria recursos pagos, domínio ou DNS.
2. Criar um **projeto Pages exclusivo da beta**, com root `versao4/design/prototype`, comando `npm ci && npm run build:beta && npm run test:beta` e saída `beta-site`. Manter deploy automático desligado até passar o CI e a checagem de acesso. As Functions ficam em `functions/` do mesmo root.
3. Criar ou reservar um bucket **R2 privado só da beta** e vinculá-lo às Pages Functions como `ARTIFACTS`. A Function usa apenas operações de leitura; o binding não deve ser tratado como uma credencial R2 de permissão granular. Não habilitar `r2.dev` ou domínio público do bucket.
4. Executar `npm run build:beta` na mesma revisão commitada. `beta-private/upload-manifest.json` lista os quatro arquivos, SHA-256 e chaves imutáveis. Enviar os três estudos e, por último, o índice com Wrangler `r2 object put <bucket>/<key> --file <arquivo> --remote`, usando credencial de upload de escopo limitado. Não enviar `beta-private` ao Pages.
5. Definir variáveis Pages Functions: `BETA_INDEX_KEY` igual a `index_key` do manifesto; `ACCESS_ISSUER` no formato `https://<team>.cloudflareaccess.com`; `ACCESS_AUD` igual à audiência do aplicativo Access. São identificadores de configuração, não credenciais. O token de API Cloudflare usado para deploy/upload deve ficar em segredo de CI/cofre; não é enviado ao frontend. Não configurar `SUPABASE_SECRET_KEY` nesta beta.
6. Criar uma aplicação Cloudflare Access que cubra o hostname completo da beta, com política de **permitir somente os emails/grupo de testadores convidados**. Verificar que o serviço Pages escolhido suporta essa proteção no hostname fornecido. Se exigir DNS/custom domain ou plano pago, parar e pedir autorização antes de alterar infraestrutura.
7. Fazer deploy da branch `feat/cdl-beta-deployment` para o projeto Pages beta. Confirmar em janela anônima bloqueio sem convite; com convite, validar três pesquisas em desktop/mobile, filtros e ausência de controles de publicação. Confirmar `POST /cdl/api/...` = 405, `GET` sem JWT = 401 na Function, e `/cdl/prototipo/historical-products.json` não disponível. Conferir as três pesquisas e o CI antes do primeiro convite externo.

## Permissões mínimas e reversão

O operador de Pages precisa de permissão de deploy no projeto beta; o operador R2 precisa de escrita somente no bucket beta para upload; o administrador Access gerencia a lista de convidados. A Function recebe o binding exclusivo desse bucket e seu código só chama `get`. Não reutilizar token de produção nem expor credenciais no GitHub Actions. Revogar a política Access interrompe o acesso; o rollback de dados troca `BETA_INDEX_KEY` para um índice anterior imutável e o rollback visual redeploya uma versão Pages anterior. Não mover a publicação vigente nem fazer merge na `main`.

## Comandos locais de prova

```sh
cd versao4/design/prototype
npm ci
npm run build:beta
npm run test:beta
```

O CI histórico deve passar no runner Ubuntu antes do deploy. A beta permanece **preparada, não ativada** até configurar recursos e verificar autenticação fim a fim.
