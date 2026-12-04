# Prompt 10 — Homologação
Revise as 33 rotas, 14 templates e 100 IDs CMP. Teste UF-01–11, links, filtros, back/forward, estados, teclado, contraste, 320/390/768/1440 px. Verifique escala, denominador, zero/null, comparabilidade, gates e ausência de segredos. Corrija somente divergências verificadas, preserve arquitetura. Liste resultados por ID como aprovado, falhou ou não testado; não declare testes não executados. Gere handoff de componentes, props, tokens e dependências.
# User Flows & Interaction Specification V1

Proposta de fechamento para revisão. Backend é autoridade para permissões, estados e elegibilidade. Todas as mutações críticas exigem autorização, idempotência quando aplicável, feedback e auditoria.

## Jornadas
| Fluxo | Sequência | Alternativas e recuperação |
|---|---|---|
| UF-01 Viewer | V01 → V02 → V03/V04–V08 → V10 | Sem publicação: informar indisponibilidade; filtro vazio: limpar; metodologia acessível em cada gráfico |
| UF-02 Histórico | V09/A08 → selecionar duas edições → verificar comparabilidade → comparar | Incompatível: bloquear delta; limitada: mostrar ressalva; referência zero: delta relativo indisponível |
| UF-03 CDL | Login → A01 → A02–A08 → A09 | Sessão expirada: autenticar novamente e preservar rota segura; sem permissão: negar; exportação falha: retry |
| UF-04 Pesquisa | T02 → T03 → configurar → revisar → confirmar → T04 | Validação por etapa; duplicidade: conflito; sem agentes: pesquisa aguardando; falha: manter rascunho quando possível |
| UF-05 Agentes | T05 → registrar → T06 → heartbeat → receber tarefas | Credencial exibida somente no provisionamento conforme contrato; offline/stale: informar; revogação confirmada |
| UF-06 Tarefas | T07 → T08 → inspecionar tentativa → retry/cancelar autorizado | Lease vencida: backend reatribui; tentativa antiga não pode sobrescrever resultado; conflito: atualizar estado |
| UF-07 Pipeline | T04 → T09 → etapa → entradas/saídas/logs → T10 | Dependência falha: bloquear descendentes; retry gera tentativa; reprocessamento gera versão nova |
| UF-08 Qualidade | T10 → T11 → checagens → corrigir/reprocessar | Falha bloqueante: impedir publicação; warning: apresentar limitação; não alterar resultado manualmente |
| UF-09 Publicação | T11 → T12 → preview → revisar gates → aprovar → publicar | Sem permissão: leitura apenas; versão mudou: invalidar revisão; erro: não declarar publicada; sucesso: nova publicação imutável |
| UF-10 Auditoria | T13 → filtrar → inspecionar evento → entidade relacionada | Entidade indisponível: manter evento; ocultar segredos; paginação server-side |
| UF-11 Configuração | T14 → editar → validar → confirmar | Mudança de capacidade não encerra tarefa ativa implicitamente; conflito: recarregar; registrar auditoria |

## Permissões propostas
| Ação | Viewer | CDL | Operador | Gestão autorizada |
|---|---|---|---|---|
| Ler Gold publicada | Sim, público autorizado | Sim | Conforme acesso | Sim |
| Exportar Gold | Conforme política | Conforme permissão | Conforme acesso | Conforme acesso |
| Inspecionar operação/Silver | Não | Não | Conforme permissão | Sim |
| Criar/iniciar pesquisa, retry/cancelar | Não | Não | Conforme permissão | Conforme permissão |
| Registrar/revogar agente | Não | Não | Conforme permissão | Conforme permissão |
| Aprovar/publicar | Não | Não | Não por padrão | `research.publish` |
| Gerenciar usuários/configuração | Não | Não | Não por padrão | Permissão administrativa específica |

Não inferir permissão apenas pelo nome do papel. RLS/API validam cada ação. Viewer público versus autenticado depende da política de publicação.

## Estados e interações
Tarefa: pending → leased → running → uploading → validating → succeeded; alternativas retryable, failed, cancelled, blocked conforme backend. UI mostra estado original traduzido, tentativa e timestamps. Conectividade do agente independente de acceptingTasks. Progresso por etapa com numerador/denominador. Publicação candidata → gates → aprovação → publicada; não oferecer bypass de falha bloqueante. Confirmar cancelamento, revogação e publicação com nome do alvo, versão, impacto e botão explícito. Evitar optimistic update em operações críticas; refetch após confirmação do servidor.

Filtros globais em URL (edição/publicação), filtros de página compartilháveis, filtros de gráfico locais. Não persistir credenciais nem dados sensíveis na URL. Ao trocar edição, remover filtros incompatíveis com aviso. Back/forward restaura recorte. Mobile: drawer com aplicar/limpar, preservar seleção ao fechar; foco retorna ao gatilho. Consultas canceláveis, cache por contexto e permissão, polling sem piscar, indicação de dado desatualizado. Exportação registra recorte e versão; não promete formatos não implementados.

## Aceitação
Testar cada jornada em desktop e mobile; acesso direto sem permissão; zero/null/vazio; sessão expirada; perda de rede; dupla submissão; conflito de versão; lease vencida; publicação bloqueada; comparação incompatível; navegação teclado; retorno de foco. Não confundir protótipo com execução real.
