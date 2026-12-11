# Relatório de validação

Data: 11/12/2026. Branch `feat/cdl-viewer-prototype`. Ambiente: macOS, Node 26.3, Python 3.14.7, Chrome 158 headless conectado por CDP com perfil temporário (o Chromium do Playwright não foi instalado).

## Resultado

| Verificação | Resultado |
| --- | --- |
| Integridade da exportação | Pasta `P02` idêntica ao ZIP (`diff -rq`). Cópia em `design/prototype/` idêntica antes das alterações. |
| `npm ci` | Passou, 0 vulnerabilidades. |
| `npm run build` | Passou (`dist/`). |
| `npm test` (modelo e histórico) | Passou: 1.020 vagas, 34 gráficos, 12 rodadas históricas. |
| `npm run test:browser` | Passou, código 0, 5 especificações (abaixo). A execução final foi feita com todas as alterações aplicadas. |
| Telas capturadas | 12 rotas em desktop (1440 px) e mobile (390 px), 24 capturas. |
| Overflow horizontal | Nenhum em nenhuma tela. |
| Erros e avisos de console, falhas de rede, HTTP ≥ 400 | Nenhum após a correção do favicon. |

### Cobertura da suíte de navegador

| Especificação | Valida |
| --- | --- |
| `tests/acesso-cdl.cjs` | Viewer em `/` e CDL em `/cdl/`: sem login, sem botões entre ambientes, links do CDL sempre dentro de `/cdl/`, Viewer sem acesso a `/api/cdl/*`, desktop e 390 px |
| `tests/check-iteracao-2.cjs` | Filtros independentes, treemap proporcional, dados indisponíveis, comparações, CSV, âncoras, popups, tooltips, foco, Escape, rolagem, grafo, mobile |
| `tests/historico-integrado.cjs` | Viewer, seleção independente, filtros preservados, laboratório, P08, CSV, mobile |
| `experimentos/tests/browser.cjs` | Rotas, seleções, exportação local, duas rodadas, bloqueios, cascata, cross-filter, 390 px |
| `tests/publicacao.cjs` | Viewer sem acesso às rotas do CDL, prévia, duas publicações com ↑ ↓ →, dados antigos preservados |

### Itens do pedido

| Item | Como foi validado |
| --- | --- |
| Instalação, build, rotas, navegação | Passos acima e captura das 11 rotas |
| Renderização dos gráficos | Capturas e suíte (treemap, barras, mapa, grafo, boxplot) |
| Filtros e alternância histórica | Suítes `check-iteracao-2` e `historico-integrado` |
| Seleção de rodadas no CDL | Suíte e sondagem: o P08 lista Alfa, Beta, Gama e Delta |
| Restrições do Viewer | Sem seletor de rodadas; 403 em `/api/cdl/*` e nos arquivos do CDL; prévia sem alterar a vigência |
| Fluxo de publicação simulado | `publicacao.cjs` |
| Responsividade | 390 px em todas as rotas, sem overflow |
| Erros de console | Coletados em todas as capturas |
| Delta comparável | P08 Gama × Delta: vagas 270 → 300; Dados +5,2 pp; inglês +13,1 pp; IA +12,7 pp |

## Mudança posterior: ambientes só por rota

Depois da primeira validação, o login por código e os botões entre Viewer e CDL foram removidos (Viewer em `/`, CDL em `/cdl/`). O servidor, o cliente e os cinco testes foram adaptados, o `acesso-cdl.cjs` foi reescrito e **a suíte, os testes de modelo e as capturas foram refeitos**: código 0 e 24 capturas sem overflow nem erros de console. O novo teste de rota apontou um link que escapava de `/cdl/` (logotipo de `experimentos/index.html`), já corrigido.

Em seguida, a pré-visualização passou a abrir em outra aba (confirmado com clique real: a aba original permanece em `/cdl/#/publicacoes`) e o Viewer ganhou uma barra própria só com "Estudo". Suíte completa e 24 capturas refeitas, sem erros.

## Ocorrências durante a validação

1. A primeira execução da suíte falhou em `browser.cjs`, que esperava `720 de 720`. Era consequência esperada da Delta (agora 1.020). Expectativa atualizada, aplicação sem defeito.
2. O Viewer em desktop registrava um erro de console por `GET /favicon.ico` (403). Corrigido (ver `INTEGRACAO.md`, problema 1).
3. Em uma execução apareceu `BrokenPipeError` no log do servidor Python, quando o navegador cancela uma requisição. Não se repetiu na execução seguinte e não afetou resultado.

## Limites desta validação

- **Comparação com a versão exportada:** foi por identidade de arquivos (`diff`) e pela mesma suíte de testes. Não houve comparação visual pixel a pixel entre uma instância do export e a integrada.
- **Navegador:** só Chrome 158 headless. Sem Firefox, WebKit nem Chrome com janela visível.
- **Verificação visual:** inspecionei por imagem apenas a captura do P08. As demais foram validadas por texto, medidas e testes, não por revisão visual individual.
- **Rota `/cdl/#/laboratorio`:** capturada com o título correto, mas o conteúdo não foi examinado visualmente.
- **Dados:** `mercado.js` não foi conferido linha a linha (ver `FIXTURES-E-DADOS.md`).
- **Segurança:** não há mais autenticação. A separação entre Viewer e CDL é só por rota e não protege nada; o protótipo é demonstrativo.

## Capturas

`../homologacao/screenshots/`: `desktop-*.png` e `mobile-*.png` para `viewer-estudo`, `viewer-area-dados`, `cdl-estudo`, `lab-p02`, `cdl-comparacao-p08`, `cdl-historico`, `cdl-publicacoes`, `cdl-revisao-alfa` e `lab-01` a `lab-04`, mais `desktop-cdl-comparacao-gama-delta.png` e `relatorio-captura.json` (overflow, erros e título por tela).
