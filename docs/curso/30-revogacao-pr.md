# Aula 30 — A permissão mudou antes do commit

Na [aula 29](29-revisoes.md), Bia já não podia escrever quando o UaiTatu consultou o GitHub. Agora ela começa com escrita. O servidor prepara o movimento e Ana tira essa permissão enquanto o pedido está sendo processado.

**Desafio.** O GitHub aceita o pedido de alterações. A gravação no quadro é interrompida. Se Ana devolver a escrita antes da próxima consulta, o pedido antigo deve mover a tarefa? Como provar que o servidor continuou funcionando?

## Reconstrua a falha

Parta do monorepo da aula anterior, do índice versão 2 e dos [testes de entregas](../../back/tests/UaiTatu.Tests/DeliveryTests.cs). Use Docker Compose, .NET 10 no contêiner e Python 3. Os exercícios locais dispensam contas, chaves e túnel.

1. No simulador, procure `RevokeOnCheck`. Bia aparece com escrita na primeira consulta. Na segunda, o servidor vai aplicar a regra. Na terceira, já calculou os arquivos que seriam gravados. Faça a API simulada responder 404 ou somente leitura em uma dessas duas últimas consultas.
2. Em [AutomationGitHub.cs](../../back/src/UaiTatu.Infrastructure/AutomationGitHub.cs), siga `ProcessAsync`. Antes de calcular o movimento ele salva `Pending`, `Read` e `Write`. O primeiro campo identifica a entrega em curso. Os outros limitam as ações dela nas tentativas seguintes.
3. Faça uma previsão para o código anterior. Ele comparava os acessos, interrompia a operação e deixava no diário a escrita observada no início. Se a pessoa recuperasse o acesso logo depois, o histórico ainda autorizaria executar a entrega antiga. Três casos reproduziram um segundo commit quando o único esperado era o da abertura.
4. Acompanhe a correção. `VerifyRole` informa a mudança ao [DeliveryStore](../../back/src/UaiTatu.Infrastructure/DeliveryStore.cs). Ele relê o último registro salvo, verifica a versão do vínculo e a entrega pendente, reduz as permissões e grava o diário antes de interromper a tentativa. Salvar diretamente o objeto em memória também poderia salvar um parecer que ainda estava em preparação.
5. Na nova consulta, compare a escrita atual com o limite já gravado. Em C#, `saved.Write &= changed.Access?.Write == true` só deixa a escrita ativa se os dois lados forem verdadeiros. Uma permissão devolvida vale para novos eventos. A entrega anterior pode terminar com um parecer registrado e nenhum movimento.

## Faça a experiência

Na raiz do projeto, execute as suítes com os complementos de GitHub desligados. A construção das imagens pode baixar dependências.

```sh
docker compose -p uaitatu-aula30 build back
docker compose -p uaitatu-aula30 run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~DeliveryReplayUsesBothAppsAndCurrentAuthorization'
docker compose -p uaitatu-aula30-ui -f compose.ui.yaml build ui
docker compose -p uaitatu-aula30-ui -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'acompanha as revisões|diagnóstico de eventos' kanban.test.mjs
python3 -B -m unittest discover -s scripts -p 'test_verificar_revogacao_pr.py' -v
```

Compare os quatro casos `revoke-` em C#. Eles mudam o instante da revogação, simulam redução para leitura e distinguem a perda persistente da devolução de escrita antes de tentar novamente. Cada consulta reabre o diário. Observe que o pedido antigo não cria outro commit. Uma aprovação nova e autorizada move a tarefa para **Aguardando merge**.

Nos [testes do verificador](../../scripts/test_verificar_revogacao_pr.py), mude o ID pendente no exemplo fictício ou mantenha a escrita após a recusa. O [verificador](../../scripts/verificar_revogacao_pr.py) deve identificar a incompatibilidade. No [Chromium](../../front/tests/browser/kanban.test.mjs), confira a leitura da mesma revisão sem duplicar ou mover o cartão e as mensagens do diagnóstico. O navegador usa uma API simulada.

## Compare com o GitHub real

| Momento | O que o diário mostrou | FIN-5 |
| --- | --- | --- |
| Operação pausada no laboratório | Entrega pendente com escrita | Em revisão |
| Acesso retirado e tentativa interrompida | Mesma pendência sem escrita | Em revisão |
| Consulta seguinte concluída | Parecer registrado e pendência encerrada | Em revisão |
| Titular fecha o PR sem integrar | Novo evento autorizado | Em andamento |

O [registro de manutenção](../../MANUTENCAO.md#revogação-durante-o-processamento-de-uma-revisão) explica a diferença entre os dois últimos eventos. Na prova real, a conta permaneceu sem acesso aos dados. A devolução antecipada da escrita foi testada no simulador.

**Falha e recuperação.** Se a consulta terminou e o cartão ficou parado, compare o SHA dos dados, a permissão e a entrega antes de tentar outra operação. Um 202 comprova o recebimento. O histórico do Git revela se houve escrita. Preserve o diário ao investigar.

**Variação.** Imagine que a revogação ocorra depois da última consulta ao GitHub. Por que o teste não comprova o bloqueio nesse intervalo? A verificação de permissão e o commit são chamadas distintas. Use o [manual externo](../testes/revogacao-pr.md) somente com autorização própria. Desligue a pausa, os eventos e o túnel ao terminar. Na [aula 31](31-recuperacao-merge.md), use os mesmos arquivos para distinguir uma tentativa interrompida de um commit confirmado cuja resposta se perdeu.
