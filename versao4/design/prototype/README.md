# P02 · Explorador do mercado e das áreas

Exportação da implementação atual do protótipo CDL Inteli. O conteúdo, os componentes e os dados são servidos localmente. O navegador carrega JavaScript em módulos nativos, o servidor usa a biblioteca padrão do Python e Node.js monta os snapshots de dados locais na inicialização.

## Executar localmente

Pré-requisitos: **Node.js 22+** com npm e **Python 3**. Extraia o ZIP e abra um terminal na pasta `P02`.

```sh
npm start
```

Abra `http://127.0.0.1:3000/` para o Viewer. Para o CDL, abra `http://127.0.0.1:3000/?acesso=cdl` ou use **Acesso CDL** no rodapé. O terminal mostra dois códigos temporários gerados para a sessão local. O código de leitura dá acesso à análise e revisão. O código CDL permite testar aprovação e publicação simuladas.

A execução do site funciona com os arquivos extraídos e os dois runtimes. O Playwright é uma dependência de desenvolvimento para os testes no navegador. Para escolher outra porta, use `npm start -- --port 3100`. Para alternar o arquivo de estado, use `--state caminho.json`. Por padrão, o estado é criado em `.local/publicacoes.json` quando uma ação de escrita ocorre. A chave de sessão é gerada para cada execução, e o arquivo local preserva as publicações da simulação. O servidor aceita `PYTHON`, `CDL_DEMO_CODE` e `CDL_READ_CODE` como variáveis de ambiente opcionais.

## Rotas

| Tela | Caminho |
| --- | --- |
| Estudo e Viewer | `/#/prototipo` |
| Área de atuação | `/#/prototipo/area/dados` |
| Comparação histórica CDL | `/?acesso=cdl&destino=p08` |
| Laboratório histórico CDL | `/?acesso=cdl&destino=historico` |
| Laboratórios CDL | `/experimentos/#/lab-01` a `/experimentos/#/lab-04` |
| Laboratório P02 e wireframes | `/#/laboratorio` e `/#/wireframes` |
| Gestão de publicações | `/?acesso=cdl&destino=publicacoes` |
| Revisão da rodada Alfa | `/#/publicacoes/revisao/alfa` |

## Build e testes

```sh
npm run build
```

O build usa `build.config.mjs` para copiar a aplicação executável para `dist/`, incluindo o servidor e seus dados. Depois do build, `npm --prefix dist start` inicia essa cópia. O código-fonte também roda diretamente com `npm start`.

```sh
npm test
npm ci
npx playwright install chromium
npm run test:browser
```

No Linux, se faltarem bibliotecas de sistema para o navegador, use `npx playwright install --with-deps chromium`. Os testes no navegador abrem um servidor separado, com códigos temporários e estado descartável, e exercitam Viewer, CDL, histórico, laboratórios, revisão, exportação e publicação simulada.

## Estrutura e decisões

- `index.html`, `app.js` e `publicacao.js` contêm as rotas, a navegação e os componentes do estudo, da revisão e das publicações.
- `experimentos/` contém o P08, os laboratórios, os componentes históricos, os renderizadores, a base cartográfica e os testes dos modelos.
- `prototipo/` contém o servidor de simulação de governança e os snapshots. `fixtures.js` e `experimentos/data.js` contêm os dados de exemplo. `fontes.js` e `mercado.js` contêm os agregados e referências usados no estudo.
- `tokens-v4.css`, `style.css`, os estilos dos experimentos e `fonts/` concentram a apresentação. As licenças das fontes e da base cartográfica acompanham o código.
- [Decisões do histórico, Gold e comparabilidade](HISTORICO-INTEGRADO.md).
- [Decisões de navegação e design](ITERACAO-2.md) · [Auditoria V4](AUDITORIA-V4.md) · [Matriz de design system](homologacao/MATRIZ-DESIGN-SYSTEM-V4.md).
- [Governança](GOVERNANCA.md) · [Catálogo de visualizações](experimentos/CATALOGO.md) · [Documentação dos laboratórios](experimentos/ENTREGA.md).

O ZIP reúne o código e sua documentação. As capturas e relatórios de execução referidos em documentos históricos pertencem aos pacotes anteriores.
