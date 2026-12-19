# Aula 25 — Uma reserva, uma equipe e um limite de capacidade

Ana se inscreve antes de criar o repositório. Bruno se inscreve depois. Antes de Ana escolher o destino, os dois reiniciam a aplicação. Como manter a ordem?

Use a fila da [aula 22](22-capacidade.md) e o [manual local](../testes/ensaio-local.md). As atividades automáticas usam apenas dados inventados.

1. Em [BetaQueue](../../back/src/UaiTatu.Core/Activation.cs), separe a consulta pessoal da inscrição. Crie a primeira posição com o ID numérico da conta. Repetir a inscrição deve localizar a mesma entrada. Ao pedir uma vaga para um destino livre, substitua a posição por uma entrada do repositório e descarte o ID pessoal.
2. No [registro de admissões](../../back/src/UaiTatu.Infrastructure/AdmissionStore.cs), serialize as confirmações e rejeite duas reservas livres para a mesma conta. Rode `PersonalReservationsKeepTheirOrderAcrossRestartAndNeverReplaceExistingWorkspaces`. Com capacidade zero e oito tentativas de Ana, Bruno deve estar em segundo. Ao liberar uma vaga, o pedido de Bruno passa ao primeiro lugar da espera.
3. Percorra [a API](../../back/src/UaiTatu.Api/AccessEndpoints.cs), o [transporte](../../front/src/server/functions.ts) e a [tela](../../front/src/GitHubPermissions.tsx). No [teste de navegador](../../front/tests/browser/kanban.test.mjs) procure `fila antes`. Observe consulta, inscrição e nova consulta sem listar instalações. A prova de API deve recusar a troca de identidade.
4. Compile os dois alvos de entrega e execute as [leituras em paralelo](../testes/ensaio-local.md#imagens-compiladas-e-carga-de-leitura). Anote percentil 95, maior duração e memória. Reinicie e repita. Compare o mesmo HEAD. Explique por que preservar um volume é diferente de ter um backup independente.

**Critério de saída.** A vaga acompanha o repositório uma única vez. A leitura concorrente conserva o histórico. O relatório distingue a carga local da cota das Apps, do armazenamento durável e dos custos de hospedagem. Termine com a [simulação de suporte](../operacao/suporte.md#teste-de-privacidade-para-o-beta) e o [roteiro de liberação](../../BETA.md#como-validar-o-primeiro-beta).
