# Aula 29 — Quem pode mover o cartão ao revisar um PR?

Ana administra o código e o quadro. Bia recebeu acesso ao código para revisar uma mudança. Ela encontra um erro de acentuação e pede uma correção. O GitHub aceita o pedido, mas a tarefa permanece em **Em revisão**.

**Desafio.** Preveja o que acontecerá se Ana der escrita a Bia no quadro. Depois imagine que Bia faça outro pedido, Ana corrija o arquivo e Bia aprove. Quantas vezes a tarefa vai mudar de coluna? E se Ana fechar o PR sem integrar?

## Do evento até o arquivo

Parta da [aula 28](28-automacoes-reais.md), com índice de versão 2 e vínculo aprovado. Na prática local use o repositório do aplicativo com Docker Compose e Python 3. Não conecte o GitHub. Cada teste cria seu próprio exemplo fictício. A suíte .NET usa FIN-1 e o roteiro externo continua a numeração com FIN-4.

1. Em [Delivery.Parse](../../back/src/UaiTatu.Infrastructure/Delivery.cs), localize `pull_request_review`. Um evento `submitted` informa quem enviou o parecer, o identificador da revisão e sua decisão. Confira a coincidência entre remetente e autor da revisão. Um comentário comum não aprova nem pede ajustes.
2. Siga [ProcessAsync](../../back/src/UaiTatu.Infrastructure/AutomationGitHub.cs) até [RoleAsync](../../back/src/UaiTatu.Infrastructure/LinkGitHub.cs). A integração lê a permissão de **Bia nos dados**. A permissão de Ana não é transferida. Observe a nova consulta antes do commit e o limite de escrita registrado para uma tentativa pendente.
3. Volte a `EventState.Receive` em [Delivery.cs](../../back/src/UaiTatu.Infrastructure/Delivery.cs). Um pedido de mudança continua vigente quando chega o novo commit. Uma aprovação de Bia substitui o pedido dela. Se outra pessoa também pediu alterações, ainda há trabalho a fazer.
4. Em [Automation.Apply](../../back/src/UaiTatu.Core/Automation.cs), encontre o retorno quando falta escrita. Compare com [DeliveryStore](../../back/src/UaiTatu.Infrastructure/DeliveryStore.cs), que registra o avanço da leitura mesmo quando a tarefa não muda de lugar. Dar escrita depois da conclusão desse evento não executa o pedido antigo de novo.

## Experiência sem rede externa durante os testes

Na raiz do aplicativo construa as imagens. A construção pode baixar dependências. O ambiente do Chromium usa rede desativada.

```sh
docker compose -p uaitatu-aula29 build back
docker compose -p uaitatu-aula29 run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~DeliveryReplayUsesBothAppsAndCurrentAuthorization'
docker compose -p uaitatu-aula29-ui -f compose.ui.yaml build ui
docker compose -p uaitatu-aula29-ui -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'acompanha as revisões' kanban.test.mjs
python3 -B -m unittest discover -s scripts -p 'test_verificar_revisoes.py' -v
```

O filtro .NET executou 16 casos nesta entrega. O filtro de navegador selecionou um caso e o Python executou sete.

Nos [testes de integração](../../back/tests/UaiTatu.Tests/DeliveryTests.cs), compare `review-none`, `review-read` e `review-missing`. O provedor responde sem acesso, com leitura ou com 404. Procure as chamadas repetidas a `Poll`. Confira que nem a nova consulta nem uma aprovação sem escrita produzem um commit extra. No [Chromium](../../front/tests/browser/kanban.test.mjs), localize “acompanha as revisões”. A API simulada muda a fotografia do quadro. A pessoa só atualiza a tela. Verifique a presença de um cartão e a ausência de um comando manual de movimento.

Nos [testes Python](../../scripts/test_verificar_revisoes.py), compare o campo `order` no cabeçalho e uma linha com o mesmo nome na descrição. O [verificador](../../scripts/verificar_revisoes.py) calcula a posição final contando os vizinhos. Alterar o texto da descrição precisa falhar, mesmo quando ele parece um campo técnico.

## Confira a previsão

A partir de **Em revisão**, o primeiro pedido e a concessão de escrita não geram movimento. O **novo pedido** leva a tarefa para **Em andamento**. O commit de correção a mantém ali até a **aprovação**, que a coloca em **Aguardando merge**. O **fechamento sem merge** devolve a tarefa para **Em andamento**. São três movimentos a partir do desafio e cinco contando a abertura como rascunho e a passagem para revisão.

**Diagnóstico.** No [ensaio real](../../MANUTENCAO.md#revisões-reais-com-duas-contas), o formulário indicou falha de conexão após o primeiro envio. A revisão já constava no GitHub. Confira a autoria, o commit revisado e o estado da entrega antes de repetir. Um cartão parado também pode ser o resultado correto da autorização.

**Variação.** Acrescente ao simulador um pedido de uma terceira conta. Faça Bia aprovar e justifique por que ainda falta resolver outro parecer. Compare com o [teste de dispensa de revisão](../../back/tests/UaiTatu.Tests/DeliveryRecoveryTests.cs). Na [aula 30](30-revogacao-pr.md), retire a permissão entre o cálculo da mudança e a gravação. Guarde a sequência de commits para estudar a recuperação de falhas. A [prova externa opcional](../testes/revisoes.md) exige autorização própria e termina com a retirada de acessos, vínculo, webhook e túnel.
