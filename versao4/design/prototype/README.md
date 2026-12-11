# P02 · Explorador do mercado e das áreas

Exportação da implementação atual do protótipo CDL Inteli. O conteúdo, os componentes e os dados são servidos localmente. O navegador carrega JavaScript em módulos nativos, o servidor usa a biblioteca padrão do Python e Node.js monta os snapshots de dados locais na inicialização.

## Executar localmente

Pré-requisitos: **Node.js 22+** com npm e **Python 3**. Na pasta do protótipo:

```sh
npm ci
npm start
```

O Viewer e o CDL são separados **apenas pela rota**. Não há login, código de acesso nem botões que levem de um ambiente ao outro.

| Ambiente | Endereço |
| --- | --- |
| Viewer | `http://127.0.0.1:3000/` |
| CDL | `http://127.0.0.1:3000/cdl/` |

Para escolher outra porta, use `npm start -- --port 3100`. Para alternar o arquivo de estado, use `--state caminho.json`. Por padrão, o estado é criado em `.local/publicacoes.json` quando uma ação de escrita ocorre, e preserva as publicações da simulação. O servidor aceita `PYTHON` como variável de ambiente opcional.

A separação por rota é demonstrativa: qualquer pessoa que digite `/cdl/` acessa o CDL. Veja [GOVERNANCA.md](GOVERNANCA.md).

## Rotas

| Tela | Viewer | CDL |
| --- | --- | --- |
| Estudo | `/#/prototipo` | `/cdl/#/prototipo` |
| Área de atuação, com o Knowledge Graph | `/#/prototipo/area/dados` | `/cdl/#/prototipo/area/dados` |
| Comparação histórica (P08) | | `/cdl/experimentos/#/p08` |
| Laboratório histórico | | `/cdl/experimentos/#/lab-historico` |
| Laboratórios (LAB-03 inclui o laboratório de grafos) | | `/cdl/experimentos/#/lab-01` a `lab-04` |
| Laboratório P02 e wireframes | | `/cdl/#/laboratorio` e `/cdl/#/wireframes` |
| Gestão de publicações | | `/cdl/#/publicacoes` |
| Bancada de revisão da rodada Alfa ou Beta | | `/cdl/#/publicacoes/revisao/alfa` |

## Build e testes

```sh
npm run build
```

`npm run vendor` recopia a Cytoscape e as extensões de `node_modules` para `vendor/`. O build usa `build.config.mjs` para copiar a aplicação executável para `dist/`, incluindo o servidor e seus dados. Depois do build, `npm --prefix dist start` inicia essa cópia. O código-fonte também roda diretamente com `npm start`.

```sh
npm test
npm ci
npx playwright install chromium
npm run test:browser
```

No Linux, se faltarem bibliotecas de sistema para o navegador, use `npx playwright install --with-deps chromium`. Os testes no navegador abrem um servidor separado, com estado descartável, e exercitam Viewer, CDL, histórico, laboratórios, revisão, exportação e publicação simulada.

## Estrutura e decisões

- `index.html`, `app.js` e `publicacao.js` contêm as rotas, a navegação e os componentes do estudo, da revisão e das publicações.
- `grafo/` e `vendor/` contêm o componente de Knowledge Graph e a Cytoscape. `experimentos/review/` contém a bancada de revisão. A documentação da integração e das decisões está em [docs/](docs/INTEGRACAO.md).
- `experimentos/` contém o P08, os laboratórios, os componentes históricos, os renderizadores, a base cartográfica e os testes dos modelos.
- `prototipo/` contém o servidor de simulação de governança e os snapshots. `fixtures.js` e `experimentos/data.js` contêm os dados de exemplo. `fontes.js` e `mercado.js` contêm os agregados e referências usados no estudo.
- `tokens-v4.css`, `style.css`, os estilos dos experimentos e `fonts/` concentram a apresentação. As licenças das fontes e da base cartográfica acompanham o código.
- [Decisões do histórico, Gold e comparabilidade](HISTORICO-INTEGRADO.md).
- [Decisões de navegação e design](ITERACAO-2.md) · [Auditoria V4](AUDITORIA-V4.md) · [Matriz de design system](homologacao/MATRIZ-DESIGN-SYSTEM-V4.md).
- [Governança](GOVERNANCA.md) · [Catálogo de visualizações](experimentos/CATALOGO.md) · [Documentação dos laboratórios](experimentos/ENTREGA.md).

O ZIP reúne o código e sua documentação. As capturas e relatórios de execução referidos em documentos históricos pertencem aos pacotes anteriores.
