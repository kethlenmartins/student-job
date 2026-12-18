# Fase 2B — completude analítica do CDL histórico

Branch `feat/cdl-real-data-integration`, base `1a7d288`. Esta etapa continua as Fases 1 e 2A; não publica pesquisas nem altera o Viewer. A [matriz de completude](phase2b-visualization-matrix.md) compara a branch original `feat/cdl-viewer-prototype` com o CDL histórico. IA, idiomas e salário 2025 eram análises ausentes sobre dados já existentes; setor permanece sem classificação observada e Knowledge Graph fica para a Fase 3.

## Implementação

`historical.py` agrega as faixas salariais **observadas na Gold**, com área, nível, título e flag IA; valida o conjunto fixo de cinco faixas e separa valor válido, sentinela e inválido. `build_historical.py` acrescenta auditoria somente leitura de `scp_01` e Silver para mostrar cobertura salarial e empresarial sem uni-las à Gold. O produto continua regenerável das mesmas fontes e a origem inclui SHA-256. As faixas são classificações em R$ mil/mês conforme a planilha de critérios; não são salários individuais.

`historical-access.js` reutiliza o provedor, cache e coortes da Fase 2A. Fornece IA geral, por área, nível, área×nível e título; separa P(IA|área) de P(área|IA). Calcula hard/soft com e sem IA, diferença em pontos percentuais, razão de prevalências (lift), qui-quadrado de Pearson 2×2 e V de Cramér. Qui-quadrado e V só aparecem quando as quatro frequências esperadas são pelo menos 5; lift fica indefinido se a prevalência do grupo sem IA é zero. São associações descritivas, sem interpretação causal. O filtro IA seleciona vagas para competências e salários, mas a prevalência geral de IA usa a população **antes** desse filtro e a interface explica o recorte.

A mesma camada consulta as oito flags de idiomas, com inglês por área, nível, área×nível, título e IA, além dos oito idiomas nas vagas com e sem IA. O rótulo é sempre **menções ao inglês**. O módulo salarial mostra cobertura e faixas por área, nível e cruzamento apenas onde há Gold válida (2025); 2026 mostra cobertura zero na Gold e as contagens das fontes anteriores, com motivo de não junção. Setores exibem cobertura de Empresa na fonte e motivo específico de indisponibilidade. Só o Knowledge Graph conserva indisponibilidade visual nesta etapa.

A interface reaproveita painéis, métricas, tabelas e barras do protótipo; o mapa de calor adiciona cor às células com valor numérico e mantém a tabela acessível. Todos os novos resultados acompanham população, numerador, denominador, cobertura, disponibilidade, pesquisa, versão e proveniência, com recálculo após filtros suportados. Títulos com menos de cinco vagas permanecem consultáveis, mas não entram em rankings de prevalência.

## Produto e desempenho

O JSON materializado mede 6.560.153 bytes (994.362 bytes em gzip), contra 6.365.907 bytes na Fase 2A. Não há combinação cartesiana materializada: as novas faixas produzem apenas coortes com salário válido. Após somar contagens esparsas em uma passagem, a consulta de IA por pesquisa no Node levou aproximadamente 168–348 ms no ambiente local; idiomas 102–300 ms. O navegador não recebe CSV. Carregamento e responsividade reais dependem da validação Playwright em ambiente com servidor/Chromium permitidos.

## Limites

A Silver e `scp_01` de 2026 guardam salários textuais, mas não retêm na Gold URL/ID que prove correspondência linha a linha. O `scp_01/02` de julho não estava no checkout e a busca Drive desta sessão não localizou os CSVs; a população conhecida vem do relatório de linhagem. Médias, medianas, quartis e boxplots foram excluídos por dependerem de pontos médios ou normalização de unidades sem evidência por vaga. Nenhuma classificação setorial foi inventada. Não houve nova coleta, reclassificação, migração de armazenamento, deploy ou mudança da publicação vigente.

## Executar

Em `versao4/design/prototype`, rode `python3 prototipo/build_historical.py`, `npm test`, `npm run build` e `npm start`; abra `http://127.0.0.1:3000/cdl/#/historico`. Para a suíte de navegador, rode `npm run test:browser` em ambiente que permita servidor local e Chromium. O script de geração mantém os gates de hash e população das três Golds; as contagens de fontes complementares são opcionais e carregam o hash do arquivo efetivamente inspecionado.
