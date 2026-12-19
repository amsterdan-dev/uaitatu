# Aula 12 — Em qual repositório o cartão foi salvo?

**Desafio.** Bia abriu o quadro original e uma cópia restaurada. As duas abas mostram a mesma branch, a mesma revisão e os mesmos cartões. Ela cria uma tarefa na cópia. Prove que só um arquivo foi acrescentado e que a origem continua intacta. Antes de começar, preveja se comparar apenas os títulos das tarefas ou o último hash seria suficiente.

**Ponto de partida.** Retome a [reconexão da aula 11](11-restauracao.md), a [escrita da aula 7](07-escrita-individual.md) e a autorização por operação da [aula 6](06-kanban-individual.md). Use o monorepo com Python 3, Git e Docker Compose. Os testes usam duas identidades de repositório, uma conta fictícia e um quadro sem índice. O exercício dispensa conta real e credenciais.

## Construir a prova

1. Em [RestorationTests](../../back/tests/UaiTatu.Tests/RestorationTests.cs), mantenha a revisão e o conteúdo iniciais iguais. Varie a operação para `card.create`. Envie primeiro o vínculo da cópia para a rota da origem. Espere 403. Depois use a rota correta. Confira o ID da referência enviada ao GitHub, a revisão de partida, a mensagem privada e uma única adição, sem exclusões.
2. Siga o [vínculo da sessão com a instalação e o repositório](../../back/src/UaiTatu.Api/IndividualWorkspace.cs) e a [resolução da referência no GitHub](../../back/src/UaiTatu.Infrastructure/IndividualRepository.cs). A revisão identifica o commit. O ID da referência identifica qual branch daquele repositório receberá a mudança.
3. No [simulador HTTP](../../front/tests/browser/fixture.mjs), separe o estado dos dois repositórios com uma cópia profunda. Imagine a falha se ambos usassem a mesma lista de cartões. No [teste do navegador](../../front/tests/browser/kanban.test.mjs), crie uma vez na cópia, releia, abra a origem, examine o histórico e volte à cópia. Confira uma solicitação ao destino e nenhuma ativação adicional.
4. No [verificador de escrita](../../scripts/verificar_escrita.py), compare os IDs e as referências iniciais. Registre a base antes da criação. Depois confira o pai do commit, a associação do autor ao ID da conta e a mensagem. Compare os caminhos, modos e identificadores dos arquivos. O conjunto anterior inteiro precisa continuar presente. Só pode sobrar o novo Markdown no caminho esperado.
5. Nos [testes com respostas fictícias](../../scripts/test_verificar_escrita.py), altere apenas uma proteção ou uma tag da origem. Repita com a mensagem correta e outro autor. Confira por que cada caso deve falhar mesmo quando o cartão aparece na coluna certa.

## Executar sem acesso ao GitHub

```sh
python3 -B -m unittest discover -s scripts -p 'test_verificar_escrita.py'
(
  set -e
  export COMPOSE_PROJECT_NAME="uaitatu-aula12-$(date +%s)"
  docker compose build back
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~GitHubLoginTests.Restoration"
  docker compose down
)
docker compose -p uaitatu-ui-aula12 -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula12 -f compose.ui.yaml run --rm --no-deps ui
docker compose -p uaitatu-ui-aula12 -f compose.ui.yaml down
```

**Resultado em 18/12/2026.** Passaram os dez testes do verificador de escrita, os três casos do filtro .NET e os 22 testes da suíte de interface. Confira também o [resultado no GitHub](../../MANUTENCAO.md#escrita-no-workspace-restaurado).

**Solução comentada.** O histórico da cópia ganha um filho direto da revisão inicial. A origem conserva as referências. Ao abrir o destino novamente, o cartão aparece uma vez. O teste de isolamento falha se o comando chega à rota errada ou se os dois quadros compartilham a lista de cartões. A comparação exata com o backup anterior servia antes da escrita. Após a criação, compare a diferença autorizada.

**Falha e recuperação.** Simule uma resposta perdida. Antes de clicar novamente, releia o quadro e confira o histórico com o registro inicial. Se houver uma criação confirmada, preserve-a. Em caso de dúvida, interrompa a tentativa e investigue sem alterar o histórico. A [prova real e seu encerramento](../testes/escrita-restaurada.md) exigem uma cópia de treino autorizada.

**Variação sem receita.** Faça a origem avançar com um commit que mantém a árvore idêntica. Mostre que a comparação das revisões recusa o ensaio mesmo que as duas telas pareçam corretas. Depois troque apenas o identificador da referência enviada para a escrita. Indique qual teste detecta a troca.

**Passagem adiante.** Guarde o simulador de dois destinos e a verificação independente de autoria. Na [aula 13](13-pr-obrigatorio.md), proteja apenas um dos destinos simulados e verifique a leitura desde a ativação. Na validação com pessoas diferentes, separe a identidade de quem gravou da conta que administra a instalação.
