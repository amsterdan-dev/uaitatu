# Aula 24 — Onde retomar depois de uma interrupção?

O último evento confirmado tinha ID 1. A primeira página contém os IDs de 199 a 100 e a segunda traz de 100 a 1. Qual entrega aparece duas vezes? O que fazer se a segunda página faltar?

Parta dos marcadores da [aula 20](20-eventos.md) e do encerramento da [aula 21](21-encerramento.md). Trabalhe com a [prova automática](../testes/automacoes.md#sem-conta-nem-https).

1. Em [AutomationGitHub](../../back/src/UaiTatu.Infrastructure/AutomationGitHub.cs), extraia o cursor da próxima página e reconstrua a chamada no host fixo. Monte o conjunto por ID. Confira o ponto de retomada antes de processar o lote em [DeliveryStore](../../back/src/UaiTatu.Infrastructure/DeliveryStore.cs).
2. Em [Delivery](../../back/src/UaiTatu.Infrastructure/Delivery.cs), registre a origem de cada indicação. Retire uma branch, mantenha uma linha independente na descrição e confira quais marcadores perderam a validade. Relacione cada revisão ao autor e ao ID. Compare o autor com a pessoa que a dispensou.
3. Em [PullReferences](../../back/src/UaiTatu.Core/PullReferences.cs) emita primeiro a linha mínima e depois uma com os detalhes autorizados. Altere uma letra após a emissão, marque a tarefa e confira que a linha adulterada é recusada. Procure o título no diário e explique por que o link não concede acesso.
4. Siga o retorno de [DeliveryWorker](../../back/src/UaiTatu.Api/DeliveryWorker.cs) até o [painel de administração](../../front/src/ProjectLinks.tsx). Simule uma lacuna e uma recuperação. Navegue por teclado e peça nova consulta. Compare com a administração do código.

5. Execute o [teste da entrada local](../testes/ensaio-local.md#entrada-do-webhook-em-loopback). Compare 202 e 401, depois tente GET no mesmo caminho. Explique por que um 202 e um consumidor pausado podem ocorrer ao mesmo tempo.

**Resultado observável.** Há 198 entregas novas em ordem crescente. A falha de continuidade conserva a última posição. A revisão antiga perde efeito sobre a nova. O painel comunica categoria e horário sem listar repositórios de outras equipes.

**Desafio.** Compare dois períodos de inatividade em `AgedOutIdRequiresRecentVerifiedEmptyWindow`. Explique qual evidência distingue um diário sem novidades de uma interrupção longa. Recupere então uma tarefa encerrada usando apenas o bundle. A [aula 25](25-fila-ensaio.md) mede uma instância com recursos limitados.
