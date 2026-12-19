# Aula 8 — O que acontece quando só uma pessoa perde acesso?

**Desafio.** Bia e Ana abriram o mesmo quadro privado. Ana perde o acesso enquanto o servidor lê o histórico. Ela ainda pode abrir o cartão, salvar uma edição preparada ou consultar sua conta? E se, em vez de remover a colaboração, o GitHub invalidar a credencial da sessão? Escreva sua previsão para as duas pessoas antes de executar os testes.

**Início.** Retome a [prova de escrita](07-escrita-individual.md) e a [autorização por operação](06-kanban-individual.md). Use o quadro fictício sem índice, Docker Compose e os arquivos de versões do monorepo. A prática local dispensa contas e credenciais. A atividade externa é opcional e exige um ambiente dedicado.

## Reconstruir o cenário

1. Em [GitHubLoginTests](../../back/tests/UaiTatu.Tests/GitHubLoginTests.cs), dê à segunda sessão um ID e token fictícios próprios. Faça a instalação aparecer para essa pessoa apenas enquanto ela tiver um papel. Confira na [consulta da aula 4](04-permissoes.md) que o ID e o login em `viewer` correspondem ao token da sessão e que o papel vem de `viewerPermission`. Mantenha o acesso da primeira conta durante todo o teste.
2. Em [IndividualWorkspaceTests](../../back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs), crie dois clientes independentes. Ative uma vez com a primeira conta. Faça a outra abrir o quadro como leitora e, num segundo caso, como editora. Compare os dados. Tente enviar a prova de leitura de uma sessão pela outra. A revisão é igual. Por que o comando precisa falhar?
3. Em `IndividualRevocationAffectsOnlyTheSecondAccount`, retire a instalação da lista da segunda pessoa durante a leitura do histórico. Siga a conferência final em [IndividualRepository](../../back/src/UaiTatu.Infrastructure/IndividualRepository.cs). Em `IndividualRevocationBlocksPreviousWriterBeforeCommit`, repita durante uma edição e conte quantas mutações chegaram ao GitHub simulado.
4. No [simulador do front](../../front/tests/browser/fixture.mjs), separe a segunda sessão com uma identidade fictícia de teste. No [Chromium](../../front/tests/browser/kanban.test.mjs), use dois contextos de navegador. Comece com a segunda pessoa autenticada, sem o destino na lista. Simule a concessão de leitura, use **Atualizar instalações** na mesma sessão e confira que o destino aparece sem administração. No primeiro caso, retire a leitura diretamente. Nos demais, conceda escrita antes de retirar o acesso ou invalidar a sessão. Confira o quadro da primeira após a recusa da segunda.

## Executar sem GitHub

```sh
(
  set -e
  export COMPOSE_PROJECT_NAME="uaitatu-aula8-$(date +%s)"
  docker compose build back
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~GitHubLoginTests.Individual"
  docker compose down
)
docker compose -p uaitatu-ui-aula -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula -f compose.ui.yaml run --rm --no-deps ui
```

Na entrega desta aula em 18/12/2026 passaram 26 casos do filtro e sete de navegador. A [aula 9](09-branch-de-dados.md) amplia a suíte de navegador para onze. A revisão de 18/12/2026 preserva os cinco cenários de revogação da API e amplia de dois para três os casos com perfis separados. A API recebe pedidos de leitura e de edição com provas antigas. O navegador testa a reação da interface.

| Mudança simulada | Ana na próxima operação | Bia |
| --- | --- | --- |
| Só leitura | Consulta o quadro. A API recusa escrita com 403. | Continua com escrita. |
| Perda da colaboração | O quadro devolve 403 sem conteúdo. O destino some da lista, a sessão continua válida. | Pode atualizar o quadro. |
| Token recusado pelo GitHub | A API encerra a sessão com 401. A tela volta à entrada. | A sessão permanece válida. |
| Remoção durante leitura ou antes da gravação | A resposta não entrega cartões. Nenhuma mutação segue para o GitHub. | Continua com acesso. |

## Prática — separar login e acesso

Antes de simular a concessão de leitura, preveja o resultado de **Consultar instalações** no segundo perfil. No [teste dos dois perfis](../../front/tests/browser/kanban.test.mjs), acompanhe a transição de `removed` para `read`. Abra o diálogo de acesso e confirme que a visitante não pode baixar o backup. A primeira consulta deve mostrar a saudação da visitante sem o botão do repositório. Ao atualizar a lista após a concessão, ela consegue abrir o quadro sem novo login. O simulador não envia convites.

Com a imagem da aula já construída, execute apenas os três casos de revogação pelo filtro abaixo. A [aula 17](17-escrita-dupla.md) acrescenta o caso de escrita em dupla com outro filtro.

```sh
docker compose -p uaitatu-ui-aula -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'dois perfis' kanban.test.mjs
```

**Critério de conclusão.** Mostre a diferença entre ausência de acesso antes da concessão, perda da colaboração após uma leitura e expiração do token. A lista vazia só comprova a revogação se o acesso intermediário ao mesmo destino foi demonstrado e a sessão continua válida. Compare com o [roteiro externo](../testes/revogacao.md#prova-b--retirar-o-acesso-de-uma-pessoa).

**Da simulação à prova real.** Compare `read → removed` com a [prova C](../testes/revogacao.md#prova-c--retirar-a-leitura-mantendo-a-participação-na-organização). Anote quatro observações em ordem. Primeiro a conta entra sem ver o destino. Após a concessão ela vê o mesmo cartão em leitura. A retirada bloqueia a atualização e a nova tentativa. Por fim, a saudação permanece, mas o catálogo volta a ficar vazio. Por que remover o membro da organização antes da nova consulta confundiria o resultado? Na [validação real](../../MANUTENCAO.md#revogação-de-token-e-de-acesso-ao-repositório), a conta continuou como membro até o fim da prova. O titular abriu o quadro antes e depois, em sequência. A simulação permite comparar também sessões simultâneas.

## Diagnosticar e repetir

Em cópia descartável do simulador, troque apenas a condição de acesso da visitante para permitir leitura depois de `removed`. Recompile e repita. O teste deve falhar porque a recusa esperada não aparece. Restaure a condição e rode de novo. Explique por que verificar só o desaparecimento do botão de criar deixaria uma leitura indevida passar.

**Variação.** Simule uma falha de rede só para a visitante. O conteúdo anterior deve desaparecer, mas a falha sozinha não comprova revogação. Determine qual consulta permite distinguir acesso restaurado de sessão encerrada. Compare com a [prova externa e seus limites](../../MANUTENCAO.md#revogação-de-token-e-de-acesso-ao-repositório).

**Passagem adiante.** O [manual](../testes/revogacao.md) ensina a repetir cada prova externa e desligar o ambiente. Na [aula 9](09-branch-de-dados.md), mantenha a autorização de leitura e altere a proteção da branch. Na etapa do backup, investigue por que uma pessoa que consegue ler o quadro ainda precisa de administração para exportar pelo serviço.
