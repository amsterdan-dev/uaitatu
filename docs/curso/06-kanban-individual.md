# Aula 6 — Como impedir que uma edição vá para o workspace errado?

**Desafio.** Bia abre dois workspaces e Ana entra como leitora. Os dois repositórios têm a mesma revisão porque um começou como cópia do outro. Bia ainda pode gravar no primeiro. O que deve acontecer se a tela enviar o comando dela ao segundo? E se Ana perder a leitura enquanto os arquivos estão chegando? Antes de executar os testes, anote em quais casos a resposta pode conter um título.

## De onde partir

Retome a [aula 5](05-ativacao.md) com o registro de ativação, a sessão individual e os arquivos do formato anterior ou da versão 2. Use Docker Compose e o [monorepo](../decisoes/0002-monorepo-dotnet.md) com .NET 10, Solid e os arquivos de versões existentes. A prática usa respostas fictícias, sem credenciais, conta real, porta publicada ou serviço pago.

## Construa a partir da ativação

1. Em [WorkspaceAccess](../../back/src/UaiTatu.Core/WorkspaceAccess.cs), combine ativação, leitura e escrita da pessoa e da instalação com a proteção da branch. Releia a regra de [identificação de quem editou](../../DECISOES.md#identificação-de-quem-editou-o-cartão-no-histórico-do-git). Quem administra autoriza a entrada do workspace uma vez. A equipe usa as permissões atuais.
2. Reutilize a leitura de [arquivos reconhecidos](../../back/src/UaiTatu.Infrastructure/GitHubActivation.cs) e implemente [IndividualRepository](../../back/src/UaiTatu.Infrastructure/IndividualRepository.cs) para uma única operação. Fixe a revisão ao ler a árvore e o histórico. Aplique o [mesmo serviço de comandos](../../back/src/UaiTatu.Core/WorkspaceService.cs) do Kanban local. Confira o acesso outra vez antes de gravar e antes de devolver o resultado, inclusive em conflito.
3. Em [IndividualWorkspace](../../back/src/UaiTatu.Api/IndividualWorkspace.cs), proteja a branch e a revisão no contexto da sessão, instalação e repositório. Devolva essa prova de origem com o quadro. Exija a mesma prova ao receber o comando. Uma assinatura válida diz qual versão foi aberta. Só a nova consulta ao GitHub diz se a pessoa ainda pode editá-la.
4. Acrescente o [transporte](../../front/src/server/functions.ts) e a ação de [abrir o Kanban](../../front/src/GitHubPermissions.tsx). Na [tela](../../front/src/routes/index.tsx), mantenha os dados individuais fora do carregamento inicial. Impeça edição, movimento por teclado e arraste no modo de leitura. Oculte o conteúdo ao sair da aba e confira o acesso antes de mostrá-lo de novo.

## Prove o isolamento

Na raiz, em Bash ou Zsh, execute o exercício abaixo. Ele encerra a rede de teste e conserva o volume.

```sh
(
  set -e
  export COMPOSE_PROJECT_NAME="uaitatu-aula6-$(date +%s)"
  docker compose build back
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~GitHubLoginTests.Individual"
  docker compose down
)
```

Os 21 casos originais passaram em 18/12/2026. A [aula 8](08-revogacao.md) ampliou este filtro para 26. Compare sua previsão com os [testes de integração](../../back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs).

- Em `IndividualIsolatesTwoActiveRepositoriesSessionsAndMatchingRevisions`, cada leitura mostra apenas o próprio cartão. Reaproveitar a prova em outra sessão ou outro destino devolve 403 sem corpo. O comando válido só atinge a referência do segundo repositório.
- Em `IndividualDeniesRevocationWithoutReturningCachedContent`, o provedor pode remover a instalação durante a leitura. A resposta não contém cartões. Para recuperar, restabeleça o acesso no simulador e leia novamente. Uma credencial rejeitada exige novo login.
- Em `IndividualChecksWriteImmediatelyBeforeCommitAndProtectsConflicts`, retire a escrita durante a operação. Confira que nenhuma mutação foi enviada. Com acesso válido e outra revisão, o conflito pode devolver o estado atualizado. Ao remover a leitura, nem essa resposta pode mostrar o quadro.
- Em `IndividualMoveReturnsTheNewRevisionAndPreservesMarkdown`, compare a pasta de origem, a de destino e o texto enviado. A mudança usa um commit e a resposta traz a revisão nova.

**Variação.** Simule a proteção da branch enquanto o cartão é movido. Prove que a API recusa a escrita, a leitura continua disponível e o histórico não muda. Explique por que esconder só o botão de salvar seria insuficiente.

**Passagem adiante.** Para concluir a prática, rode também a [verificação do front](../../README.md#verificar-a-entrega). Compare a prova local com os [limites do ensaio real](../../MANUTENCAO.md#teste-do-kanban-individual). Na [aula 7](07-escrita-individual.md), teste os controles do navegador e compare os commits de uma criação e um movimento. Na etapa de backup, reutilize a identificação do destino e a conferência final com a permissão administrativa exigida para exportação.
