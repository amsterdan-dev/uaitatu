# Aula 32 — O código voltou. Qual tarefa deve voltar?

Na [aula 31](31-recuperacao-merge.md), uma falha deixou o servidor em dúvida sobre a gravação. Aqui a entrega foi concluída e o Git confirmou o resultado. Mais tarde a equipe decidiu desmanchar a mudança de código.

Imagine que Ana entregou uma tela e um roteiro de testes no mesmo PR. A equipe precisa corrigir a tela. O roteiro continua útil. Se o aplicativo reabrisse as duas tarefas automaticamente, o quadro indicaria um trabalho que ninguém precisa refazer.

**Desafio.** Desfaça a entrega no projeto de código, prove que o quadro continuou igual e reabra só a tarefa da tela. Mostre que repetir o merge original no processamento do quadro não encerra a tarefa de novo.

## Prática com dois repositórios locais

Use Docker Compose e Python 3 na raiz do aplicativo. O teste C# cria dois repositórios descartáveis com Git. O teste de navegador usa o front compilado, Playwright, Chromium e respostas HTTP simuladas. Nenhum dos dois exige uma conta GitHub.

```sh
docker compose -p uaitatu-aula32 build back
docker compose -p uaitatu-aula32 run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~RevertingCodeKeepsBothTasksClosedUntilOneIsReopened'
docker compose -p uaitatu-aula32-ui -f compose.ui.yaml build ui
docker compose -p uaitatu-aula32-ui -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'reversão no código' kanban.test.mjs
python3 -B -m unittest discover -s scripts -p 'test_verificar_reversao.py'
docker compose -p uaitatu-aula32 down
```

Procure `RevertingCodeKeepsBothTasksClosedUntilOneIsReopened` em [WorkspaceTests.cs](../../back/tests/UaiTatu.Tests/WorkspaceTests.cs). Reconstrua a experiência a partir da gravação local da [aula 21](21-encerramento.md).

1. Separe um diretório para o código. Crie um commit inicial, uma branch e um arquivo fictício. Integre a branch com `git merge --no-ff`. O commit de merge tem dois pais. Neste teste o primeiro aponta para o estado anterior de `main` e o segundo para a branch integrada.
2. Nos dados, crie duas tarefas numeradas no mesmo quadro. Guarde a revisão. Aplique o mesmo evento de merge às duas referências e grave as alterações juntas. Em [Automation.Apply](../../back/src/UaiTatu.Core/Automation.cs), encontre a chave formada por projeto, PR e tarefa. Cada tarefa recebe a sua.
3. No repositório de código descartável, o teste executa `git revert --no-edit -m 1 HEAD`. Aqui `HEAD` ainda é o merge. O argumento `-m 1` escolhe o primeiro pai para calcular o que desfazer. A reversão cria um commit novo. Compare o identificador da árvore com o do início. A árvore representa os arquivos e seus caminhos. Dois commits diferentes podem guardar a mesma árvore.
4. Releia o workspace. A revisão dos dados deve ser exatamente a mesma de depois do encerramento. Envie `card.reopen` para a primeira tarefa, escolhendo **Em andamento**. A [camada de serviço](../../back/src/UaiTatu.Core/WorkspaceService.cs) recupera o Markdown histórico. [Workspace.Reopen](../../back/src/UaiTatu.Core/Workflow.cs) confere o identificador e a referência antes de retirar o registro escolhido de **Encerradas**.
5. Repita o pedido de reabertura com a revisão antiga. O serviço recusa a gravação. Reaplique o evento original às duas referências. A chave já presente impede novo encerramento. Confira o mesmo Markdown, o mesmo índice e o registro completo da segunda tarefa.

| Etapa | Código | Dados |
| --- | --- | --- |
| PR integrado e tarefas concluídas | Um arquivo novo | Duas encerradas no mesmo commit |
| Reversão | Mesma árvore anterior à entrega | Mesma revisão das duas encerradas |
| Reabertura manual | Sem alteração | Primeira em andamento e segunda encerrada |
| Repetição | Sem alteração | Nenhuma gravação nova |

## Confira a escolha na tela

No [teste do Chromium](../../front/tests/browser/kanban.test.mjs), a API devolve a segunda tarefa antes da primeira. Localize o grupo de cada referência em [Closed](../../front/src/Workflow.tsx). Mude **Reabrir em** no grupo de FIN-8 e confira que o destino de FIN-9 continua igual. Após reabrir FIN-8 e recarregar, conte uma tarefa em andamento e uma em **Encerradas**. O teste confere também qual ID saiu do navegador.

**Exercício.** Se a interface mostrar uma tarefa aberta e uma encerrada, isso basta para provar o resultado? Leia o [caso de reabertura incorreta](../../scripts/test_verificar_reversao.py). Trocar os arquivos das tarefas preservaria a contagem. O [verificador](../../scripts/verificar_reversao.py) confere também caminho, conteúdo, registro de encerramento e chaves de processamento.

**Prova externa.** O [manual de reversão](../testes/reversao.md) usa dois PRs no GitHub. O segundo integra o inverso exato da adição. A [evidência de manutenção](../../MANUTENCAO.md#teste-de-reversão-de-uma-entrega) separa a rejeição de um reenvio sinalizado pelo GitHub da reaplicação direta no teste C#. Se o histórico estiver inacessível, preserve as referências e confira a revisão original antes de qualquer intervenção.

A próxima atividade é conferir os [critérios do primeiro grupo](../../BETA.md#como-validar-o-primeiro-beta) e distinguir testes locais, verificações reais e medições que ainda dependem do ambiente de entrega.
