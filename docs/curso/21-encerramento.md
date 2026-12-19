# Aula 21 — Como recuperar um merge sem perder uma edição?

O serviço parou depois de incluir dois checkboxes. Ana marcou ambos e fez o merge. Depois, Bruno moveu um dos cartões e o trouxe de volta. O conteúdo final parece idêntico. Qual tarefa o serviço pode encerrar sozinho?

**Objetivo.** Parta da [aula 20](20-eventos.md), com dois cartões fictícios da versão 2. Prove um encerramento e um pedido de confirmação. Reabra a concluída sem consumir um número novo. Use Docker, Git local e as respostas simuladas das duas Apps.

## Reconstrução

1. Em [Workflow](../../back/src/UaiTatu.Core/Workflow.cs), associe proteções aos IDs das colunas. Desenhe as setas das dependências. Uma visita que retorna ao caminho atual é um ciclo. Faça a transferência de duplicatas passar pela mesma verificação. Se falhar, restaure os vínculos anteriores.
2. Em [Automation](../../back/src/UaiTatu.Core/Automation.cs), calcule o destino pelos PRs ainda abertos. Preveja a coluna quando um PR está aprovado e o outro precisa de alterações. Desative só a movimentação e repita com um merge marcado.
3. Antes de encerrar, confira o destino final, a permissão atual de quem fez o merge, a coluna e o bloqueio por dependência. Em [Unchanged](../../back/src/UaiTatu.Infrastructure/AutomationGitHub.cs), compare a última alteração do caminho nas duas revisões. Comparar só o texto perderia o movimento desfeito.
4. Em [WorkspaceFiles](../../back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs), grave o motivo, a revisão anterior e o par de merge e referência no mesmo commit que retira o Markdown ativo. Use a revisão esperada. O [serviço](../../back/src/UaiTatu.Core/WorkspaceService.cs) só reabre depois de conferir o histórico. A [interface](../../front/src/Workflow.tsx) permite escolher outra coluna.
5. Para um quadro antigo, compare a [prévia de migração](../../front/src/NumberingPreview.tsx) ao plano recalculado pelo servidor. Para edições interrompidas, examine a [cópia opcional no navegador](../../front/src/Drafts.tsx). Identifique por que recuperar texto, aprovar o índice e reabrir uma tarefa são ações separadas.

## Atividade

Execute a [prova em Docker](../testes/automacoes.md#prova-automática-em-docker). Compare os cenários `changed` e `unrelated` de [DeliveryTests](../../back/tests/UaiTatu.Tests/DeliveryTests.cs). No primeiro, o cartão continua ativo com um aviso. No segundo, o último commit que tocou a tarefa é o mesmo e a revisão é descendente. Confira também `ReopenFromGitPreservesOriginalCardAndRejectsReplayedMerge` em [AutomationTests](../../back/tests/UaiTatu.Tests/AutomationTests.cs).

**Sem receita.** Provoque perda de escrita depois da abertura do PR e antes do merge. Confira que a equipe ainda pode decidir o destino do cartão. Simule a perda do histórico. A recuperação segura preserva o cartão e pede uma confirmação. Se a revisão já mudou, releia antes de decidir. Compare com o [procedimento manual](../testes/automacoes.md#ensaio-manual-do-kanban).

Deixe os eventos externos desligados e leve a revisão do aplicativo e os resultados agregados para a [aula 22](22-capacidade.md).
