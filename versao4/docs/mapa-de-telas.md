# Mapa atual de telas — V4

## Entrada

| Tela | Público | Estado atual |
|---|---|---|
| Configuração do ambiente | qualquer usuário local sem `.env` | Exibe instruções de conexão. |
| Login | todos os perfis humanos | Login por Supabase Auth. |

## Gestão Técnica

Disponível apenas para `admin` e `operator`.

| Área | Ações disponíveis |
|---|---|
| Catálogo de pesquisas | Criar e selecionar pesquisas. |
| Configuração da pesquisa | Versionar keywords, UFs e limites; preparar e iniciar coleta. |
| Pipeline | Consultar plano de tarefas e estado operacional. |
| Governança de datasets | Inspecionar Silver/Gold e seus estados; não aprova nem publica. |

Admin e Operator podem provisionar agentes. Agentes são identidades técnicas e
executam coleta/transformação; nunca recebem autorização para publicar.

## Inteligência de Carreiras — CDL

Disponível apenas para `analyst`.

| Área | Ações disponíveis |
|---|---|
| Runs e histórico | Lista pesquisas e todas as versões Gold dos runs. |
| Curadoria Gold | Baixa CSV Gold, aprova uma versão `validated` sem falha bloqueante e publica uma versão `approved`. |

Ao publicar, a versão vigente anterior é substituída logicamente, preservando
seu histórico.

## Consulta

Disponível para `viewer`.

| Área | Ações disponíveis |
|---|---|
| Pesquisas publicadas | Lista apenas pesquisas com estado `published`. |
| Dados Gold publicados | Lista e baixa somente datasets Gold com estado `published`. |

Viewer não recebe Bronze, Silver, Gold em revisão, configuração de pesquisa ou
metadados de runs internos.

## Rotas de acesso relevantes

| Rota | Admin/Operator | Analista CDL | Viewer |
|---|---:|---:|---:|
| `GET /researches` | todas | todas, para histórico Gold | somente publicadas |
| `POST /researches`, configuração e início | sim | não | não |
| `GET /researches/{id}/datasets` | Silver e Gold | Gold de todos os runs | Gold publicada |
| `POST .../approve`, `POST .../publish` | não | sim | não |
| `GET .../datasets/{id}/data` | não | Gold | Gold publicada |
