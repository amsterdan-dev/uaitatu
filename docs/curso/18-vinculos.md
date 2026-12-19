# Aula 18 — Quem pode ligar dois repositórios?

Na [aula 17](17-escrita-dupla.md), duas pessoas podiam alterar o mesmo quadro. Agora Ana administra o workspace e Bruno administra o código. A equipe quer associar FIN-1 ao projeto. Como impedir que uma cópia dos arquivos passe a controlar os PRs da equipe?

**Ponto de partida.** Use a revisão da etapa 2 com login individual, admissão local, índice de versão 2 e gravação individual por revisão. O laboratório requer Docker Compose e as versões de dependências já fixadas no monorepo. O provedor é fictício.

**Desafio.** Desenhe os estados de um pedido e preveja o que deve acontecer se duas abas confirmarem a mesma revisão juntas. Construa uma prova que conte os commits e mostre o resultado de cada aba. Explique também o que aconteceria se a aprovação fosse apenas um campo no arquivo versionado.

## Reconstrução

1. Retome o [registro de ativações](../../back/src/UaiTatu.Core/Activation.cs). Identifique cada repositório pelo ID estável do GitHub. Em [ProjectLinks](../../back/src/UaiTatu.Core/ProjectLinks.cs), represente os dois lados, instalação, titular, visibilidade e sigla. Recuse o próprio repositório, titulares ou visibilidades diferentes e a mesma sigla em outro workspace que compartilhe o projeto.
2. Em [LinkGitHub](../../back/src/UaiTatu.Infrastructure/LinkGitHub.cs), confira as instalações com chaves distintas. Peça um token para um repositório de cada vez. Compare ID e login de quem administra cada lado. Leia o índice na revisão do workspace e use a sessão individual de Ana para acrescentar [um arquivo com o ID](../../FORMATO.md#projetos-configurados). Uma cópia lembra a configuração.
3. Mantenha as aprovações em [AdmissionStore](../../back/src/UaiTatu.Infrastructure/AdmissionStore.cs). Em um pedido pendente, guarde quem aprovou para revalidar o papel. Ao ativar, descarte as identidades e conserve o par, a versão e o instante. Desconectar invalida a versão até para pedidos incompletos. Uma confirmação antiga perde a validade.
4. Siga o [endpoint](../../back/src/UaiTatu.Api/ProjectLinkEndpoints.cs) de revisão até a confirmação. O recibo protege a sessão, o lado, o par e a revisão. Consulte o GitHub novamente e serialize a decisão final com a fila de ativação. Ofereça a recusa e a revogação pela lista de cada lado. Confira que Bruno consegue revogar mesmo sem a App do workspace disponível.
5. Passe os comandos pela [função do servidor](../../front/src/server/functions.ts). No [painel](../../front/src/ProjectLinks.tsx), permita a entrada pelo projeto sem abrir o Kanban. Mostre a referência em comum e oculte o nome do outro repositório quando faltar leitura.

## Laboratório sem credenciais

Na raiz, use Docker Compose com o [ambiente de testes](../../README.md#verificar-a-entrega).

```sh
docker compose -p aula18 build back
docker compose -p aula18 run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~GitHubLoginTests.Link|FullyQualifiedName~SharedProjects'
docker compose -p aula18 -f compose.ui.yaml build ui
docker compose -p aula18 -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'vínculo' kanban.test.mjs
docker compose -p aula18 down
```

Compare os dois casos de `LinksRecheckBothAdminsBeforeActivationOnly` nos [testes da API](../../back/tests/UaiTatu.Tests/ProjectLinkTests.cs). Antes da segunda confirmação, preveja o estado com e sem a administração de Ana. Com as permissões preservadas, espere ativação imediata na segunda aprovação. Com a perda de acesso, espere um pedido pendente até a substituição da aprovação. Em ambos os casos, confira um único commit.

Depois, localize nos [testes das Apps](../../back/tests/UaiTatu.Tests/LinkGitHubTests.cs) o escopo solicitado e o ID gravado. Explique por que copiar esse JSON para outro repositório mantém a configuração sem reativar o vínculo. No [Chromium](../../front/tests/browser/kanban.test.mjs), confira a confirmação em outra sessão e o cancelamento da revogação. O [manual externo](../testes/vinculos.md) cobre as instalações e a autoria reais. Eventos, edição de PRs e movimento automático de cartões ficam para as próximas aulas.

## Falha e recuperação

Em `LinksRecoverIntentWithoutReusingApprovals`, localize `ConcurrentReads`. As duas solicitações esperam até terem lido a mesma árvore. Uma ganha a vez, grava a configuração e confirma o vínculo. A outra precisa detectar a mudança do registro antes de usar a árvore que já leu. Procure o teste de igualdade entre `selected` e `prior` no endpoint. O resultado esperado é um commit, uma ativação HTTP 200 e um conflito HTTP 409. Em uma aba real, volte à lista e confira o estado antes de repetir qualquer gravação.

**Variação.** Proponha outro workspace FIN para o mesmo projeto e depois para um projeto diferente. Demonstre em C# qual pedido fica bloqueado. A resposta deve impedir ambiguidade entre referências do primeiro projeto e permitir reutilizar a sigla no segundo. Confira `SharedProjectsReservePrefixesAndInvalidatePreviousEvents` depois de formular sua hipótese.

**Passagem adiante.** Na [aula 19](19-duas-instalacoes.md), confira o que mudou no Git com duas instalações reais. Preserve `LinkPair`, a versão da aprovação, a sigla e a referência FIN-1 para o estudo posterior das referências privadas. Mantenha os webhooks desligados. Uma regra isolada no núcleo ainda precisa de um consumidor que verifique o evento e as permissões atuais.
