# Aula 22 — Quantas vagas podemos liberar?

Oito leituras simultâneas e um backup passaram na máquina de desenvolvimento. Isso basta para anunciar oito vagas? Explique quais recursos ainda faltam medir e como testar a fila sem expor dados de atendimento.

**Ponto de partida.** Use as provas da [aula 21](21-encerramento.md), a fila local, um volume temporário de demonstração e o Git do contêiner. Dispense credenciais reais.

1. Leia [CapacityTests](../../back/tests/UaiTatu.Tests/CapacityTests.cs). Construa um workspace fictício com dez cartões, registre quatro pedidos, libere dois e ative o primeiro. Preveja as posições após pausar novas liberações.
2. Dispare a geração do bundle local e oito consultas em paralelo. Use o relógio somente para medir duração. As condições de sucesso são a integridade da cópia, a mesma revisão em todas as consultas e posições estáveis. Execute os [filtros do laboratório](../testes/automacoes.md#prova-automática-em-docker) e anote a linha com `8 consultas`.
3. Confirme um ativo, uma vaga já liberada e a fila nas posições um e dois. Repita sob outra carga. A latência varia. A revisão e a posição de cada pedido devem permanecer iguais.
4. Em [ApiTests](../../back/tests/UaiTatu.Tests/ApiTests.cs), envie uma gravação com base antiga e outra com identificador inválido. Confira `UT-CONFLICT` e `UT-INPUT`. Para o atendimento, compartilhe apenas a categoria e a operação fictícia. Faça a [simulação em dupla](../operacao/suporte.md#teste-de-privacidade-para-o-beta).

**Critério.** Explique por que o ensaio não mede latência do GitHub, franquia das instalações, duração do processamento em segundo plano ou custos de disco persistente. Se o provedor reiniciar, como verificar o diário e a fila antes de retomar? Repita a [validação de infraestrutura](../../MANUTENCAO.md#validação-da-infraestrutura-do-beta) no candidato autorizado. Enquanto houver dúvida sobre cobrança ou perda de estado, mantenha novas vagas pausadas. Essa é a entrada para a etapa de produção do curso.

**Continuação.** Na [aula 33](33-capacidade-beta.md), o mesmo teste também exercita dezesseis leitores, cem cartões e restauração do bundle. Compare os dois cenários e separe a duração local do custo no GitHub.
