# Aula 28 — Da branch ao cartão encerrado

Na [aula 27](27-https-local.md) o GitHub confirmou o recebimento de uma mensagem. Agora Ana quer fechar o navegador, trabalhar no código e voltar ao quadro para conferir o que aconteceu. Um pedido de revisão, chamado *pull request* ou PR, pode envolver duas tarefas e concluir apenas uma delas.

**Desafio.** FIN-1 e FIN-2 aparecem na descrição do PR. FIN-1 também está no nome da branch. FIN-3 não aparece em nenhum dos dois lugares. Preveja quantas caixas a App vai acrescentar ao PR e quais tarefas vão permanecer abertas se Ana marcar só FIN-1 antes de integrar o código.

## Reconstrua o caminho

Use a versão 2 do índice, o quadro **Ensaio de eventos** com as colunas padrão e os conceitos das aulas [20](20-eventos.md), [21](21-encerramento.md) e [24](24-recuperar-eventos.md). Comece pela suíte sem rede. A prova externa, opcional, exige um laboratório próprio.

1. A **UaiTatu Dev** acessa os dados e a **UaiTatu Automations** acompanha o código. Confira o [vínculo](../../back/src/UaiTatu.Core/ProjectLinks.cs) entre os dois. Cada repositório tem sua própria autorização. O vínculo precisa existir antes de gerar o evento.
2. Abra [DeliveryWorker](../../back/src/UaiTatu.Api/DeliveryWorker.cs). O método `Ack` confere a assinatura do corpo e responde 202. O método `ExecuteAsync` continua funcionando com o Kanban fechado. A cada ciclo, uma consulta autenticada busca o que o GitHub registrou para a App.
3. Em [DeliveryStore](../../back/src/UaiTatu.Infrastructure/DeliveryStore.cs), acompanhe o diário. Ele guarda até onde o servidor avançou e qual versão do vínculo aceitou a associação. Em [Delivery](../../back/src/UaiTatu.Infrastructure/Delivery.cs), veja como uma branch, uma descrição e uma revisão alteram esse estado. Um comentário simples não aprova o código.
4. Em [PullReferences](../../back/src/UaiTatu.Core/PullReferences.cs), observe por que FIN-1 aparece uma única vez mesmo vindo de duas fontes. O marcador técnico acompanha a referência para reconhecer a caixa emitida pela App. A ordem das linhas não identifica a tarefa.
5. Em [Automation](../../back/src/UaiTatu.Core/Automation.cs), siga a atribuição, o movimento e a decisão de encerrar. Depois abra [AutomationGitHub](../../back/src/UaiTatu.Infrastructure/AutomationGitHub.cs). Localize a conferência de acesso, do destino do merge e da revisão dos arquivos. O commit nos dados e a edição do PR são operações independentes. Confira as duas.

## Faça a experiência sem conta

Na raiz, execute os testes com Python 3. Para reproduzir o consumidor, use também os [testes .NET no Docker](../testes/automacoes.md#prova-automática-em-docker).

```sh
python3 -B -m unittest discover -s scripts -p 'test_verificar_eventos.py' -v
```

Nos [exemplos fictícios](../../scripts/test_verificar_eventos.py), compare um PR com as linhas invertidas e outro com duas caixas da mesma tarefa. O [verificador](../../scripts/verificar_eventos.py) deve aceitar o primeiro e recusar o segundo. No teste do merge, troque o identificador do cartão encerrado ou o texto do aviso. O verificador deve recusar as duas alterações. Depois observe um cartão que permaneceu em **A fazer** enquanto os vizinhos saíram. O número que ordena a lista pode mudar mesmo que o título, a descrição, a coluna e o responsável continuem iguais.

## Confira a previsão

| Evento confirmado no laboratório | FIN-1 | FIN-2 | FIN-3 |
| --- | --- | --- | --- |
| Criação da branch | Em andamento, atribuída | A fazer | A fazer |
| PR rascunho | Em andamento | Em andamento | A fazer |
| PR pronto | Em revisão | Em revisão | A fazer |
| Reenvio da abertura e comentário neutro | Em revisão | Em revisão | A fazer |
| Merge com FIN-1 marcada | Encerrada | Em andamento, com aviso | A fazer |
| Exclusão da branch integrada | Encerrada | Em andamento, com aviso | A fazer |

**Resultado.** Duas referências distintas geraram duas caixas. O merge encerrou uma única tarefa. A segunda recebeu uma pergunta para decisão humana. Ao reabrir o quadro, Ana encontra o aviso e pode decidir depois. O [registro real](../../MANUTENCAO.md#automações-reais-de-branch-pr-e-merge) mostra como confirmar os quatro commits automáticos.

**Falha e recuperação.** Se o GitHub registrar 202 e o cartão continuar parado, confira a última consulta, o vínculo vigente na entrega, a escrita da pessoa, o destino e o histórico do cartão. Não apague o diário. Se a entrada falhar antes de chegar ao GitHub, consulte a [regressão do formulário](03-login-github.md#quando-o-teste-http-passa-e-o-botão-falha).

**Variação.** Faça a revisão simulada pedir ajustes e depois aprovar. Explique por que o comentário neutro da prova real não cobre essas transições. A [aula 29](29-revisoes.md) acompanha os pareceres de uma segunda conta. A recuperação após falha segue o [manual das automações](../testes/automacoes.md#ensaio-externo-com-duas-apps). Para repetir o caso de uma conta, siga o [roteiro de preparação e encerramento](../testes/eventos-reais.md). Termine com o vínculo revogado, as assinaturas desligadas e os volumes preservados.
