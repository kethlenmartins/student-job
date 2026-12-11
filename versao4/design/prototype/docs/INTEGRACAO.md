# Integração do protótipo CDL e Viewer

Protótipo desenvolvido no Codex Cloud, exportado como `P02` e incorporado aqui sem recriação de stack. O README original (`../README.md`) foi preservado. Esta pasta registra a integração.

Outros documentos: [Fixtures e origem dos dados](FIXTURES-E-DADOS.md) · [Relatório de validação](VALIDACAO.md) · [ADR 0002, armazenamento no Google Drive](../../../docs/adr/0002-armazenamento-google-drive.md).

## Executar localmente

Requer Node.js 22 ou superior e Python 3. O protótipo **não faz parte** do workspace pnpm da V4 e usa npm próprio.

```sh
cd versao4/design/prototype
npm ci
npm start
```

- **Viewer:** `http://127.0.0.1:3000/`
- **CDL:** `http://127.0.0.1:3000/cdl/`

Não há login nem código de acesso, e nenhum botão leva de um ambiente ao outro: a única diferença é a rota. Quem digita `/cdl/` entra no CDL, e a separação é demonstrativa.

- Outra porta: `npm start -- --port 3100`.
- O estado das publicações simuladas fica em `.local/publicacoes.json`, ignorado pelo Git.
- `npm run build` gera `dist/`. `npm test` roda os testes de modelo.

### Testes no navegador

A suíte padrão usa o Chromium do Playwright (`npx playwright install chromium`). Com Chrome instalado, ela também aceita conexão por CDP, sem alterar código:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new \
  --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-p02 about:blank &
CHROMIUM_CDP=http://127.0.0.1:9222 npm run test:browser
```

Use um perfil temporário em `--user-data-dir`, nunca o seu perfil do Chrome.

## Inventário de funcionalidades

### Viewer (`/`)

| Funcionalidade | Onde |
| --- | --- |
| Estudo de Carreiras em Tecnologia, publicação vigente apenas | `/#/prototipo` |
| Barra de navegação própria, só com "Estudo" (sem Comparação histórica nem Publicações) | `app.js`, `publicacao.js` |
| Sem seletor de rodadas, edições ou versões; parâmetros de rodada na URL são descartados | servidor + `app.js` |
| Treemap de áreas, senioridade por área, inglês, IA, hard e soft skills, setores | `/#/prototipo` |
| Variação histórica (setas) entre publicações comparáveis | publicação simulada |
| Página de área com cargos, competências e grafo | `/#/prototipo/area/dados` |

### CDL (`/cdl/`)

| Funcionalidade | Onde |
| --- | --- |
| Seleção global de rodadas e versões | P08 e barra de contexto |
| Exploração analítica com filtros contextuais | `/cdl/#/prototipo` |
| Alternância "Visão da rodada" × "Evolução histórica" | visualizações pertinentes |
| Comparação histórica consolidada (13 seções) | `/cdl/experimentos/#/p08` |
| Histórico integrado | `/cdl/experimentos/#/lab-historico` |
| Gestão demonstrativa de publicações, revisão Gold, aprovação e publicação simuladas | `/cdl/#/publicacoes` |
| Pré-visualização como Viewer, aberta em **outra aba** (`target=_blank`), com a barra do Viewer e link "Voltar ao CDL" | gestão de publicações |
| Knowledge graph e grafos radial e hierárquico | catálogo de visualizações |

### Laboratório

| Funcionalidade | Onde |
| --- | --- |
| Visualizações, 34 tipos de gráfico no catálogo | `/cdl/experimentos/#/lab-01` |
| Filtros | `/cdl/experimentos/#/lab-02` |
| Interações | `/cdl/experimentos/#/lab-03` |
| Composição de dashboards | `/cdl/experimentos/#/lab-04` |
| Visualizações históricas, alternativas gráficas | `/cdl/experimentos/#/lab-historico` |
| Laboratório P02 e wireframes | `/cdl/#/laboratorio`, `/cdl/#/wireframes` |

## Arquivos modificados em relação ao export

Todo o resto é cópia idêntica do ZIP, verificada com `diff -rq`.

| Arquivo | Alteração | Motivo |
| --- | --- | --- |
| `experimentos/data.js` | Rodada Delta em `rounds` e cenário de composição em `jobs` | Quarta rodada comparável |
| `experimentos/tests/model.test.mjs` | Esperado 1.020 vagas e 4 rodadas; mensagem final | Acompanha a Delta |
| `experimentos/tests/browser.cjs` | `720 de 720` → `1.020 de 1.020` | Acompanha a Delta |
| `index.html`, `experimentos/index.html` | `<link rel="icon" href="data:,">`; logotipo de `experimentos/` passa a caminho relativo | Elimina 403 de `/favicon.ico` e mantém os links dentro de `/cdl/` |
| `app.js`, `publicacao.js`, `experimentos/studio.js` | Papel definido pelo prefixo da rota (`base`); removidos login, logout, botão "Acesso CDL" e "Encerrar sessão CDL" | Pedido: ambientes só por rota, sem código e sem botões entre eles |
| `prototipo/server.py`, `scripts/start.mjs` | Prefixo `/cdl/` reescrito para a raiz e tratado como CDL; removidos cookie, sessões e códigos | Idem |
| `tests/*.cjs`, `experimentos/tests/browser.cjs`, `scripts/test-browser.mjs` | Contextos CDL navegam em `/cdl/`; `acesso-cdl.cjs` reescrito para validar a separação por rota | Acompanham a mudança |
| `README.md`, `GOVERNANCA.md` | Execução e rotas atualizadas; nota de atualização na governança | Documentação alinhada |
| `docs/` (3 arquivos), `homologacao/screenshots/` | Novos | Entregáveis desta etapa |
| `../../docs/adr/0002-armazenamento-google-drive.md` | Novo | Decisão de armazenamento |

Não houve alteração em `versao4/apps/web`, API, Workers, Supabase, agentes Python, contratos, migrations ou dados do pipeline. Nenhum scraping foi executado.

## Problemas encontrados

| # | Problema | Situação |
| --- | --- | --- |
| 1 | `GET /favicon.ico` responde 403 (fora da allowlist) e aparece como erro de console no Viewer | **Corrigido** com ícone vazio |
| 2 | Só três rodadas sintéticas no conjunto do CDL, e o pedido era no mínimo quatro | **Corrigido** com a Delta |
| 3 | Testes fixavam 720 vagas e 3 rodadas | **Corrigido** |
| 4 | Dois conjuntos reais para "2026" (estudo publicado, Dev 35,7%; relatório V3, Dev 30,7%) podem ser confundidos como uma série | Documentado na matriz; sem alteração de código |
| 5 | Dados espalhados em cinco módulos, sem camada única de acesso | Pendente (próxima etapa) |
| 6 | Alfa e Beta, e só eles, existem na gestão de publicações; Gama e Delta estão só no P08 e nos laboratórios | Comportamento herdado do export |
| 7 | `mercado.js` declara ser transcrição do relatório preliminar, mas não foi conferido linha a linha | Pendente |
| 8 | A pasta inclui a fonte Platypi, que a auditoria do export diz não usar | Mantida; remover exige decisão de design |
| 9 | O export não trazia capturas nem relatórios de execução | Gerados aqui |
| 10 | `npm ci` avisa que `fsevents` tem script de instalação ainda não aprovado em `allowScripts` | Inofensivo; não bloqueou nada |
| 11 | A Playwright do protótipo é 1.57.0, enquanto `apps/web` usa ^1.65.2 | Sem conflito (workspaces separados); alinhar se o protótipo for unificado |
| 12 | Sem código de acesso, qualquer pessoa que digite `/cdl/` entra no CDL e pode aprovar e publicar na simulação. O Viewer continua sem acesso às rotas e arquivos do CDL, mas isso não é segurança | Decisão do pedido; autenticação real fica para a implementação definitiva (ver `GOVERNANCA.md`) |
| 13 | A pré-visualização abre em outra aba, dentro de `/cdl/` (`/cdl/?preview=1&round=…`), e mantém o link "Voltar ao CDL" no rodapé | Funcionalidade pedida; não há link entre `/` e `/cdl/` |

## Próximas etapas propostas

1. **Camada única de acesso a dados** (`data/` com um módulo de entrada), mantendo as fixtures atrás dela e rotulando a origem de cada série.
2. Conferir `mercado.js` contra o relatório e decidir como tratar as duas fontes de 2026 (problema 4).
3. Levar Gama e Delta ao fluxo de publicações, se for desejável testar mais de uma transição.
4. Decidir o destino de `design/prototype/` em relação a `apps/web`: manter como referência de design ou portar componentes para React com os mesmos tokens (já idênticos).
5. Migração de armazenamento para o Google Drive (ADR 0002), em etapa independente.
6. Integrar a suíte do protótipo ao CI da V4, separada do `pnpm check`.
