# Aula 36 — O servidor mudou no meio do merge

**Desafio.** O GitHub recebeu a conclusão de FIN-1, mas a conexão caiu antes de o servidor receber a confirmação. A equipe agora precisa mudar da hospedagem gratuita para uma VPS, um computador virtual administrado por ela. Duas pessoas aguardam uma vaga. Como preservar a ordem delas e garantir que o novo servidor termine o trabalho uma única vez?

## Partida

Comece na [aula 35](35-hospedagem.md), revisão de implementação iniciada em `dd0ad19d`. Mantenha o formato atual dos cartões e as mesmas duas Apps fictícias. Use Linux, Python 3.10+ e Docker Compose. Toda a prática local dispensa conta de provedor. A mudança real fica no [manual](../testes/mudanca-servidor.md#ensaio-entre-máquinas).

Na aula anterior, recriamos os processos usando os mesmos discos. Agora o destino começa sem arquivos. A imagem Docker traz o programa. Os cartões estão no GitHub. A ordem das reservas, as aprovações e a última entrega ficam com a instância. Recuperar apenas o repositório de tarefas deixa essa parte de fora.

## Construa a prova

1. Encontre os nomes dos dois arquivos em [AdmissionStore](../../back/src/UaiTatu.Infrastructure/AdmissionStore.cs) e [DeliveryStore](../../back/src/UaiTatu.Infrastructure/DeliveryStore.cs). Na [inicialização da API](../../back/src/UaiTatu.Api/Program.cs), localize a pasta `beta` e o registro do consumidor de eventos. Explique por que criar uma nova pasta vazia pode parecer uma instalação saudável.
2. No [teste de mudança](../../back/tests/UaiTatu.Tests/ServerMoveTests.cs), reutilize o GitHub simulado da [recuperação de merge](31-recuperacao-merge.md). Ative um workspace, vincule um projeto e coloque duas pessoas na fila. Abra um PR. Simule uma falha antes do commit e, em um segundo teste, perca apenas a resposta de sucesso. Antes de continuar, preveja quantos commits o GitHub conhece em cada caso.
3. Encerre o primeiro consumidor e copie os dois arquivos juntos para uma pasta nova. Recrie os serviços com capacidade zero, o mesmo provedor simulado e as chaves de treino fora da pasta transferida. Consulte as entregas duas vezes. Compare a versão do vínculo, a ordem da fila, a tarefa, o diário e os bytes da origem.
4. Use o [verificador](../../scripts/estado_servidor.py) para comparar cópias e o [ensaio de volumes](../../scripts/ensaio_mudanca.py) para verificar a gravação no destino. Execute o [bloco de comandos da prova descartável](../testes/mudanca-servidor.md#prova-descartável). A comparação de bytes deve ocorrer antes de ligar a segunda instância. Assim que o consumidor trabalhar, o diário pode mudar legitimamente.

## Solução e variação

Antes da troca, o primeiro caso tem um commit de revisão. O segundo já tem dois commits, revisão e conclusão. Ambos deixam a entrega 2 pendente. Depois da recuperação, os dois terminam com dois commits, um único encerramento, duas pessoas nas mesmas posições e nenhum evento pendente. O Git permite distinguir uma resposta perdida de uma gravação ausente.

Agora troque o diário de destino por outra versão em uma pasta de teste. O [teste de divergência](../../scripts/test_estado_servidor.py) mostra o resultado esperado. Recuse a mudança, mantenha o novo servidor parado e refaça a cópia do par no mesmo instante. Explique por que dois arquivos iguais aos de ontem podem passar na comparação e ainda estar desatualizados.

**Para concluir**, descreva como voltar depois que o novo servidor já processou outra entrega. A resposta deve apontar a cópia mais recente, manter apenas um escritor e explicar quando interromper por falta de histórico. Confira a [revisão final e os limites da simulação](../../MANUTENCAO.md#ensaio-de-mudança-de-servidor). A [aula 37](37-cloud-run.md) usa PostgreSQL e uma cópia cifrada no laboratório. A prova externa ainda precisa de duas máquinas independentes e restauração de uma cópia protegida.
