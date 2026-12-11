# Acesso às rodadas e publicações do CDL

> **Atualização da integração.** O código de acesso, o código de leitura, as sessões e os botões entre ambientes foram removidos. O Viewer fica em `/` e o CDL em `/cdl/`, e a única diferença é a rota. O servidor ainda recusa ao Viewer as rotas `/api/cdl/*`, os arquivos do CDL e a publicação, mas essa separação é **demonstrativa e não protege nada**: quem abre `/cdl/` entra no CDL. As seções "Proteções no protótipo" e "Executar localmente" abaixo descrevem o comportamento anterior, com login, e permanecem como referência para a implementação futura.

Este ambiente demonstra o fluxo do P02 e P08. As rodadas Alfa e Beta, suas versões Gold e suas aprovações são simuladas. Nenhuma operação altera a aplicação definitiva ou publica uma pesquisa real.

## Fluxo demonstrado

| Etapa | Viewer | CDL autorizado |
| --- | --- | --- |
| Estado inicial | Estudo de Carreiras em Tecnologia · edição 2026 | Edição vigente, arquivo legado e candidatas Alfa e Beta com duas versões Gold cada |
| Candidata em análise ou aprovada | Continua com a edição vigente | Consulta a candidata e pode pré-visualizá-la com a interface Viewer em uma sessão autorizada |
| Publicação de Alfa | Recebe Alfa com marcação de simulação; sem setas porque a publicação anterior é de outra metodologia | Mantém os dados e a versão da publicação anterior |
| Publicação de Beta após Alfa | Recebe Beta e os agregados de variação em relação a Alfa | Mantém as publicações anteriores e pode comparar versões no P08 |

Cada aprovação se aplica à **versão Gold associada à linha da rodada**. O servidor confere a permissão de aprovação/publicação e impede trocar a versão aprovada por outra na hora de publicar. O histórico é acrescentado ao registro, e a publicação mais recente é a vigente. A simulação impede republicar a mesma rodada ou sobrescrever seu registro. A prévia CDL não altera a vigência.

Para testar setas, aprove e publique **Alfa · gold-1**, depois **Beta · gold-1**. A participação de Desenvolvimento de Software sobe 2 p.p., Infraestrutura e Suporte cai 2 p.p. e Testes e Controle de Qualidade fica estável. O total aumenta em 1.000 vagas hipotéticas. As setas são calculadas somente para volume analisado, área, inglês e soft skills com definição comparável na simulação. A referência é a publicação imediatamente anterior. Quando a definição ou a unidade é incompatível, a variação não aparece.

## Proteções no protótipo

- `GET /api/publication/current` resolve a publicação no servidor. A rota rejeita parâmetros, inclusive IDs de rodada ou versão. O cliente público recebe os valores vigentes e as variações agregadas pertinentes. O payload público não contém snapshots anteriores, identificador da versão Gold, catálogo de rodadas ou link ao histórico.
- `/api/cdl/*` e os arquivos administrativos são autorizados no servidor a cada requisição. O código da simulação fica no ambiente do servidor. Após o login, a sessão é identificada por cookie opaco, HttpOnly e SameSite. Há um código opcional de acesso somente à leitura, que permite consultar rodadas, versões e prévias, mas recebe 403 ao tentar aprovar ou publicar.
- Links anônimos do P02 para gestão e comparação histórica retornam à publicação vigente. Seletores de edição, rodada ou Gold nas URLs públicas são descartados. Requisições diretas aos arquivos de dados e ZIPs históricos retornam 403 sem sessão CDL. O Viewer atualiza a edição ao retornar à aba ou em até alguns segundos quando a página está visível e o servidor responde.
- A prévia de uma candidata é uma **sessão CDL autorizada** exibindo a composição do Viewer. O mesmo endereço sem sessão CDL abre a publicação vigente. Toda resposta usa `Cache-Control: private, no-store`.
- A simulação é local, com autenticação por código de demonstração e arquivo de estado. Não constitui autorização institucional. Conteúdo já carregado e preservado voluntariamente pelo usuário não pode ser apagado retroativamente.

## Segurança na implementação futura

1. **Autenticação e autorização.** Usar o provedor institucional e consultar as permissões de cada usuário no backend. Separar Viewer, leitura CDL, aprovação e publicação. Verificar autorização independentemente em toda requisição, incluindo prévias, exportação e arquivos. Nunca confiar em persona declarada pelo navegador, IDs opacos, sessão armazenada em JavaScript ou elementos ocultos de UI.
2. **API pública por escopo.** Criar uma rota dedicada à vigência sem parâmetro de rodada ou versão. A consulta funciona com o identificador da publicação ativa resolvido no backend. Gatear rotas de histórico e consultas arbitrárias por permissão, inclusive quando o solicitante já conhece uma URL ou um identificador de rodada. Não usar a mesma consulta Gold parametrizada para ambos os papéis.
3. **Dados privados e agregados públicos.** Armazenar snapshots e datasets históricos em área privada, com acesso limitado a serviços autorizados. Materializar separadamente a projeção pública da publicação vigente com apenas campos permitidos. Calcular setas, magnitudes e unidade contra a publicação anterior após verificar a comparabilidade por indicador. Entregar a variação agregada e a mensagem metodológica pertinente, sem devolver a série anterior completa. Aplicar regras de supressão e cobertura quando necessário.
4. **Publicação auditável.** Aprovar uma versão exata, persistir ator, instante, justificativa e resultado, gerar a projeção validada e trocar o ponteiro da vigência em transação. Conservar as versões antigas e o registro de aprovação de modo imutável. Uma falha de validação ou publicação mantém a vigência anterior. Separar aprovação e publicação por permissões explícitas e proteger contra CSRF, concorrência e repetições.
5. **Distribuição e testes.** Evitar dados antigos em caches públicos, bundles, arquivos estáticos, logs, mensagens de erro e mecanismos de busca. Invalidar a projeção pública ao mudar a vigência. Exercitar chamadas diretas, links manipulados, parâmetros duplicados, tentativas de prévia sem sessão, Viewer com versão anterior conhecida e permissões revogadas.

## Executar localmente

Requer Python 3 e Node.js. Na pasta que contém o `index.html`, execute com um código de teste escolhido por você:

```sh
read -rs CDL_DEMO_CODE
export CDL_DEMO_CODE
python3 prototipo/server.py --port 3000 --state /tmp/cdl-demo-local.json
```

Abra `http://localhost:3000/` e use **Acesso CDL**. Quem abre a página sem sessão CDL vê a publicação vigente. Opcionalmente, defina também `CDL_READ_CODE` com um código diferente para validar a permissão de leitura. Use o servidor de prototipação. Um servidor estático genérico não aplica estes controles nem fornece a API.

`tests/publicacao.cjs` roda contra um servidor separado iniciado com estado vazio em porta 3100. O teste requer os dois códigos no ambiente e Playwright com Chromium. Configure `P02_URL` para outra origem ou `P02_SCREENSHOTS` para salvar capturas.

No preview HTTPS, a sessão usa um cookie HttpOnly, Secure e particionado para funcionar também quando o preview está incorporado. O servidor mantém a autorização, a expiração da sessão e a validação de origem nas operações de escrita. Em HTTP local, o cookie mantém SameSite=Strict.
