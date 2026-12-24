# ADR 0002 — Backend em ASP.NET Core e monorepo com Docker

**Aceita em 17/12/2026.** O responsável escolheu C#, ASP.NET Core, Docker para desenvolvimento e um monorepo com `back/` e `front/`. A versão .NET 10, a divisão em projetos, o transporte HTTP e o desenho do ambiente local foram escolhidos por delegação. O ponto de partida foi o servidor TypeScript da revisão `e84c7f0`. A escolha mantém o Git do titular como origem dos dados.

## Por que separar os projetos

O navegador precisa prever a nova posição do cartão imediatamente. Só o servidor pode verificar a revisão que ainda está na branch, guardar credenciais e autorizar o commit. Na implementação anterior, a mesma aplicação JavaScript atendia as duas necessidades. Ao mudar de linguagem, manter duas implementações de escrita criaria duas regras de concorrência e dois caminhos para os segredos.

Adotamos um backend único, com limites de dependência verificados pelo compilador, seguindo os [princípios de arquitetura da Microsoft](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures). Um único commit muda contador e cartão juntos. Dividir essa operação entre microsserviços acrescentaria comunicação e recuperação de falhas sem uma necessidade de escala demonstrada.

```text
Navegador ── HTTP local ──► front/ (Solid + TanStack Start)
                             │ chamadas do servidor, cookie de sessão
                             ▼
                          back:8080 (ASP.NET Core)
                             │
                          WorkspaceService ───► IWorkspaceRepository
                             │                      │
                          Workspace             Git local ou GitHub
                             │
                          IWorkspaceCodec ───► Markdown, YAML e JSON
```

| Limite | Onde estudar | Regra |
| --- | --- | --- |
| Interface | [Tela](../../front/src/routes/index.tsx), [dados](../../front/src/model.ts) e [transporte](../../front/src/server/functions.ts) | A [função de servidor do TanStack](https://tanstack.com/start/latest/docs/framework/solid/guide/server-functions) atende a renderização inicial e a navegação. Encaminha somente as rotas previstas e o cookie do app. Não lê o Git nem conhece o PEM. |
| API | [Program](../../back/src/UaiTatu.Api/Program.cs) e [endpoints](../../back/src/UaiTatu.Api/WorkspaceEndpoints.cs) | As [Minimal APIs](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/apis?view=aspnetcore-10.0) interpretam HTTP e montam as dependências. O serviço de aplicação dura uma requisição. |
| Núcleo | [Workspace](../../back/src/UaiTatu.Core/Workspace.cs), [numeração](../../back/src/UaiTatu.Core/Numbering.cs) e [serviço](../../back/src/UaiTatu.Core/WorkspaceService.cs) | Decide quais comandos são válidos, qual a ordem, quando reler e quando interromper. As interfaces pertencem ao núcleo, sem dependência de ASP.NET, Git ou bibliotecas de YAML. |
| Infraestrutura | [Arquivos](../../back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs), [Git local](../../back/src/UaiTatu.Infrastructure/LocalGitRepository.cs) e [GitHub](../../back/src/UaiTatu.Infrastructure/GitHubRepository.cs) | Implementa as interfaces. Traduz os arquivos e publica uma alteração condicionada à revisão esperada. |

O [projeto da API](../../back/src/UaiTatu.Api/UaiTatu.Api.csproj) referencia o núcleo e a infraestrutura para configurar a injeção de dependências. A infraestrutura referencia apenas o núcleo entre os nossos projetos. A [solução](../../back/UaiTatu.slnx) também reúne os testes. As [opções do compilador](../../back/Directory.Build.props) habilitam tipos anuláveis e tratam avisos como erros. O [catálogo NuGet](../../back/Directory.Packages.props) centraliza versões. Os arquivos `packages.lock.json` e `package-lock.json` devem acompanhar mudanças de dependências. As imagens exigem restauração bloqueada e `npm ci`.

## Como uma ação atravessa a aplicação

O servidor do front usa `UAITATU_API_URL`. A API fica na rede interna do [Compose](../../compose.yaml). O [controle de inicialização](https://docs.docker.com/compose/how-tos/startup-order/) aguarda a resposta do processo em `GET /health`. No perfil local, esse caminho mede a disponibilidade do processo. No Railway, consulte a [matriz de saúde por serviço](../testes/railway.md#saúde-dos-serviços). Para conferir acesso aos dados, abra um quadro de teste.

| Método e rota interna | Contrato |
| --- | --- |
| `GET /health/live` | Responde `200` com `ok` pelo processo atual, sem consultar dependências. |
| `GET /health/ready` | Testa o estado operacional quando há PostgreSQL. O front consulta esta rota da API. Responde `200` com `ok` ou `503` sem detalhes. |
| `GET /health` | Preserva o comportamento anterior por perfil. No Railway acompanha a prontidão. |
| `GET /api/session` | Retorna `individual` e `login`. O login é nulo sem sessão individual válida. |
| `POST /auth/github/start` | No modo individual, valida a origem e inicia o fluxo web no GitHub. |
| `GET /auth/github/callback` | A [rota do front](../../front/src/routes/auth.github.$action.ts) encaminha o retorno à [API](../../back/src/UaiTatu.Api/GitHubLogin.cs). Sucesso volta à raiz com cookie de sessão. Falha volta a `/?login=erro`. |
| `POST /api/session` | Fora do modo individual. Recebe `{"key":"valor-ficticio"}`. Devolve 204 e, quando o acesso está protegido, um [cookie do ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/cookie?view=aspnetcore-10.0). O front solicita o estado inicial com esse cookie. |
| `DELETE /api/session` | Expira o cookie e indica se o usuário precisa entrar outra vez. |
| `POST /api/github/waitlist` | Recebe `login` e `action` com `status` ou `join`. Confere a identidade e devolve `login` e `admission` da própria conta. A ação `register` da ativação associa a reserva pessoal ao destino disponível. |
| `GET /api/github/installations` | Somente na sessão individual. Devolve `login` e `installations` com titular, acesso a conteúdo e repositórios. Os IDs são strings decimais para preservar a precisão no navegador. |
| `POST /api/github/installations/{installationId}/repositories/{repositoryId}/activation` | Recebe `login` para detectar troca de conta e `action` com `register`, `preview`, `confirm`, `disconnect` ou `reconnect`. As duas últimas exigem administração atual e alternam entre `active` e `disconnected` sem consumir vaga. O resultado inclui os mesmos campos da consulta. A prévia acrescenta `preview` com `branch`, `protected`, `format`, `boards` e `receipt`. A confirmação devolve o recibo à API com `acceptsPublic` e, apenas para criação, `prefix`. Veja [estados e erros](../../MANUTENCAO.md#teste-da-primeira-ativação). |
| `POST /api/github/events` | Opcional. O [front de implantação](../../front/src/routes/api.github.events.ts) encaminha os bytes com `UAITATU_EVENTS=1`. Valida HMAC SHA-256 dos bytes recebidos. Responde 202 ou 401. A execução usa entregas consultadas pela App. |
| `POST /api/github/links` | A ação `list` inclui `processing` com `state` e `checkedAt` apenas para administração de workspace ativo. Os estados são `disabled`, `starting`, `ok`, `limited`, `paused`, `gap` e `delayed`. A ação `details` exige revisão vigente do vínculo ativo pelo workspace e dois booleanos em `details`, `title` e `link`. A ação `targets` requer revisão ativa pelo lado dos dados e lista `targets` de até vinte destinos. Lista vazia restaura o padrão. Sessão individual. Recebe `login`, `side` (workspace ou project), `repository` (nome completo) e `action`. Consulta por `list`, `configuration` ou `review`. O pedido inicial usa `peer` e, sem leitura, `projectId` decimal em texto. Pedidos existentes usam `key`. Para `workspace`, `project` e `both`, envie o `receipt` da revisão. Para `reject` ou `revoke`, use o recibo da linha na lista. Retorna `login` e `links` com estado e campos do [painel](../../front/src/model.ts). Ver [operação](../../MANUTENCAO.md#vínculos-entre-dados-e-código). |
| `GET /api/github/installations/{installationId}/repositories/{repositoryId}` | Valida o par de IDs na sessão e devolve `login` e `access` com `read`, `write` e `admin`, além de `account`, `name`, `visibility` e `admission` (estado e posição opcional). Sem confirmação, não há autorização reutilizável. Consulte os [estados de erro](../../MANUTENCAO.md#consulta-de-instalações-e-permissões). |
| `GET /api/github/installations/{installationId}/repositories/{repositoryId}/workspace` | Somente com sessão e workspace ativo. Retorna `login`, `state`, `workspaceAccess` com `canWrite`, `branchProtected` e `canBackup`, e `binding` protegido para editar ou exportar essa revisão. |
| `POST /api/github/installations/{installationId}/repositories/{repositoryId}/workspace/commands` | Recebe `binding`, `revision` e `command`. Em sucesso ou conflito autorizado, retorna os campos da leitura, `board` e `error` quando aplicáveis. Consulte [falhas e isolamento](../../MANUTENCAO.md#teste-do-kanban-individual). |
| `POST /api/github/installations/{installationId}/repositories/{repositoryId}/workspace/migration` | Administração com escrita direta. Recebe `binding`, `revision` e `prefix`. Devolve `migration` com arquivo, conteúdo, revisão e comprovante. Mesma chamada com o `receipt` confirma a prévia após nova autorização. |
| `POST /api/github/installations/{installationId}/repositories/{repositoryId}/workspace/backup` | Recebe apenas `binding` e `revision`. Revalida administração e ativação duas vezes. Retorna 200 com `application/octet-stream`, `Content-Disposition: attachment`, nome `uaitatu-<revisão>.bundle` e `Cache-Control: no-store`. Um 409 do backup vem sem estado. Veja [limites e recusas](../../MANUTENCAO.md#teste-de-acesso-ao-backup). |
| `GET /api/workspace` | Retorna `state` com revisão, quadros, origem, histórico, sigla e conflitos de referência. |
| `POST /api/workspace/commands` | Recebe `revision` e `command`. Retorna o estado confirmado, com o quadro afetado quando aplicável. |

Desde 18/12/2026 o quadro pode incluir `flow`. A sessão individual devolve `draftOwner` derivado do ID verificado para separar as cópias locais. Os comandos `flow.set`, `card.dependencies`, `card.close`, `card.ignore` e `card.reopen` passam pela autorização normal de escrita. Consulte os [tipos da interface](../../front/src/model.ts) e as [regras do núcleo](../../back/src/UaiTatu.Core/Workflow.cs). O cabeçalho técnico `X-UaiTatu-Code` segue o [guia de suporte](../operacao/suporte.md).

Para estudar, troque a revisão ilustrativa abaixo pelo valor recebido na leitura da demonstração.

```json
{
  "revision": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "command": {
    "type": "card.move", "board": "infraestrutura",
    "column": "a-fazer", "card": "backups", "destination": "em-andamento"
  }
}
```

O código 401 pede autenticação. Nos comandos do quadro, um 409 traz `state` e `error` para revisar uma gravação concorrente. Um 422 indica uma operação inválida ou um problema reconhecido no workspace. O limite de entrada retorna 429. Em 503 ou perda da conexão, confira a branch antes de repetir. O commit pode ter sido publicado antes da falha de leitura da resposta.

A checagem inicial da revisão deixa uma janela até o momento da gravação. No armazenamento local, cada operação usa seu próprio índice Git. [`git update-ref`](https://git-scm.com/docs/git-update-ref) recebe o novo commit e o hash anterior esperado. No GitHub, `createCommitOnBranch` recebe `expectedHeadOid`. Só uma lista de erros composta exclusivamente por `STALE_DATA` sinaliza conflito de revisão na resposta GraphQL. Uma criação com `requestId` estável pode reler e tentar novamente, até quatro tentativas ao todo. O usuário decide o que fazer com uma edição ou movimento desatualizado. Veja a [aula prática](../curso/02-concorrencia.md).

## Custos e limites

- Há dois ambientes de execução e um contrato JSON entre C# e TypeScript, com uma resposta binária para o [backup](../../back/src/UaiTatu.Api/WorkspaceBackup.cs). Ao mudar o contrato, atualize os dois modelos, o [teste de integração HTTP](../../back/tests/UaiTatu.Tests/ApiTests.cs) com [WebApplicationFactory](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests?view=aspnetcore-10.0) e os [testes de navegador](../../front/tests/browser/kanban.test.mjs), incluindo o [simulador do contrato](../../front/tests/browser/fixture.mjs). Preserve os [roteiros manuais](../testes/README.md). O Docker evita instalações locais de SDKs e mantém as versões reproduzíveis.
- O backend local inicia Git como subprocesso em Linux e mantém o repositório em volume. A API remota usa Octokit.NET para consultar a instalação, obter um [token temporário](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation) e ler por REST. `HttpClient` envia a mutação GraphQL. Há [testes simulados](../../back/tests/UaiTatu.Tests/GitHubTests.cs) para a escrita. Uma [instalação privada em conta pessoal](../../MANUTENCAO.md#ensaio-de-movimentação-no-github) confirmou a leitura, a criação e o movimento de um cartão. A [prova de proteção da branch](../../MANUTENCAO.md#teste-da-branch-de-dados) cobre o bloqueio simulado e a leitura de metadados públicos. Em 18/12/2026, o [ensaio com PR obrigatório](../../MANUTENCAO.md#kanban-com-pr-obrigatório) confirmou a leitura restrita no Kanban. No acesso individual, [GitHubAccess](../../back/src/UaiTatu.Infrastructure/GitHubAccess.cs) usa o token da pessoa para listar instalações e repositórios por REST e consultar o papel por GraphQL. A [prova com duas contas reais](../../MANUTENCAO.md#revogação-de-token-e-de-acesso-ao-repositório) confirmou a retirada da leitura na operação seguinte. A [escrita com duas contas](../../MANUTENCAO.md#escrita-em-dupla-na-organização) confirmou o autor da criação e do movimento em cada revisão. Ainda é preciso medir o consumo.
- Nos modos local e com chave compartilhada, cada instância atende um repositório fixo. No modo com chave compartilhada a sessão vale 12 horas, tem chave criptográfica efêmera e termina ao reiniciar o back. A limitação de dez entradas por minuto é por endereço visto pela API, que no Compose pode ser compartilhado pelo front. Esse limite não distingue pessoas.
- No [modo de login individual](../../MANUTENCAO.md#ensaio-isolado-do-login), cada sessão vive no processo por até oito horas. A demonstração usa um diretório temporário próprio. A API mantém o token de usuário protegido na sessão para consultar permissões, sem renovação. O [adaptador de ativação](../../back/src/UaiTatu.Infrastructure/GitHubActivation.cs) lê arquivos para validação e pode criar o índice inicial. O [adaptador individual](../../back/src/UaiTatu.Infrastructure/IndividualRepository.cs) vive durante uma operação, usa o token da pessoa e revalida o acesso. Nesse modo as duas rotas curtas `/api/workspace` e `/api/workspace/commands` atendem exclusivamente à demonstração.
- O Compose padrão usa imagens de desenvolvimento. O [Compose da VPS](../../compose.vps.yaml) usa os alvos `release`, Caddy, PostgreSQL e o [consumidor interno da API](../../back/src/UaiTatu.Api/DeliveryWorker.cs). A [ordem do beta](../../BETA.md#ordem-de-implementação) exige acesso individual e isolamento antes de habilitar automações. Dimensionamento, identidade, autorização, operação da hospedagem e implantação de produção exigem novas verificações.

## Como reverter com segurança

A mudança de código não migra o repositório de dados. Preserve o volume, as credenciais e a cópia independente do Git. Para ensaiar o retorno a uma versão anterior, use outro projeto do Compose e uma cópia de teste. Um servidor antigo pode ignorar o índice de numeração ou perder extensões ao regravar YAML. Valide leitura e gravação numa cópia e concilie as mudanças posteriores antes de reabrir o acesso. Consulte [migração e recuperação](../../MANUTENCAO.md#validação-e-recuperação-de-migrações).
