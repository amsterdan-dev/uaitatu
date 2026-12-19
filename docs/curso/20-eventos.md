# Aula 20 — Quem pode ligar uma tarefa ao PR?

Depois da [aula 19](19-duas-instalacoes.md), um projeto de código pode atender dois workspaces. Bruno só pode ler o Comercial. Ele escreve `UaiTatu FIN-322 COM-120` e Ana, administradora dos dois, corrige uma vírgula no parágrafo seguinte. Como evitar que Bruno descubra se a tarefa do Financeiro existe?

**Desafio.** Faça o PR ganhar um único checkbox. Nem o título nem o link de uma tarefa privada podem sair do workspace. Prove que a edição de Ana e a repetição da entrega não autorizam a indicação de Bruno.

## Construção

Parta dos vínculos com aprovação ativa e do índice de versão 2. Use o Docker na raiz do aplicativo e o provedor de testes. Deixe as duas Apps reais desligadas.

1. Em [PullReferences](../../back/src/UaiTatu.Core/PullReferences.cs), reconheça referências completas na branch e linhas próprias na descrição. Separe os conjuntos. Retire exemplos citados, cercas de código e comentários antes de interpretar a linha. Antes de consultar o cartão, confirme o repositório de origem, a instalação e o acesso de quem indicou a tarefa.
2. Em [Delivery](../../back/src/UaiTatu.Infrastructure/Delivery.cs), mantenha as indicações permitidas por versão do vínculo e PR. Compare a descrição anterior com a atual. Preveja o resultado de Ana retirar a linha e acrescentar explicitamente `FIN-322` numa edição posterior.
3. Em [AutomationGitHub](../../back/src/UaiTatu.Infrastructure/AutomationGitHub.cs), filtre tarefas ativas e acrescente só o checkbox identificado por um marcador próprio. Preserve escolhas existentes e texto da equipe. Um checkbox escrito à mão não tem o marcador emitido para aquela associação.
4. Compare a [assinatura do recebimento](../../back/src/UaiTatu.Api/DeliveryWorker.cs) com a consulta autenticada do [diário de entregas](../../back/src/UaiTatu.Infrastructure/DeliveryStore.cs). Quem enviou o POST não escolhe a tarefa a alterar. Uma instância verifica as entregas no GitHub e grava o progresso independentemente da aba.

## Prova e recuperação

Rode os [filtros da prova isolada](../testes/automacoes.md#prova-automática-em-docker). Localize `DeniedSourcesCannotBorrowReadFromALaterEditorOrMerger` em [PullReferenceTests](../../back/tests/UaiTatu.Tests/PullReferenceTests.cs) e os casos `none` e `fork` em [DeliveryTests](../../back/tests/UaiTatu.Tests/DeliveryTests.cs). O contador de leituras da árvore deve ficar zerado nos casos recusados. Só uma nova indicação permitida de Ana valida a referência privada.

**Variação.** Troque a origem por um fork com o mesmo nome de branch. Repita com uma tarefa ausente. A prova passa quando o projeto não recebe pista que diferencie existência de recusa. Se houver alteração indevida, pause o consumidor, preserve o diário, corrija o filtro anterior à leitura e reproduza em dados novos. Não publique uma descrição de teste real.

Na [aula 21](21-encerramento.md), use o mesmo provedor para distinguir leitura, movimento e encerramento.
