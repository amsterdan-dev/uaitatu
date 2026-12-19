# Aula 31 — O Git gravou, mas a resposta se perdeu

Na [aula 30](30-revogacao-pr.md), o servidor interrompeu a escrita por perda de permissão. Agora Ana mantém acesso. Ela integra um PR que pede o encerramento de duas tarefas. O servidor para antes de gravar. Enquanto isso, Ana move a segunda tarefa para outra coluna e a devolve.

**Desafio.** Os arquivos voltaram a ser iguais. Como descobrir qual tarefa mudou? E se o Git aceitar o próximo commit e a resposta se perder, como impedir que outra tentativa encerre de novo o que Ana acabou de reabrir?

## Monte a prova local

Use a raiz do aplicativo com Docker Compose e Python 3. Os testes simulam as chamadas ao GitHub e não usam credenciais. A suíte de navegador roda o front compilado com Playwright e uma API HTTP de teste.

```sh
docker compose -p uaitatu-aula31 build back
docker compose -p uaitatu-aula31 run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~DeliveryReplayUsesBothAppsAndCurrentAuthorization' --logger 'console;verbosity=detailed'
docker compose -p uaitatu-aula31-ui -f compose.ui.yaml build ui
docker compose -p uaitatu-aula31-ui -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'merge recuperado|tela baixa' kanban.test.mjs
python3 -B -m unittest discover -s scripts -p 'test_verificar_merge.py'
docker compose -p uaitatu-aula31 down
```

1. Comece pelo [simulador de entregas](../../back/tests/UaiTatu.Tests/DeliveryTests.cs) da aula anterior. Crie outro quadro e outra tarefa no mesmo workspace. Acrescente a segunda referência à descrição e marque as duas caixas geradas pelo aplicativo. Em `RecoverMerge`, observe que o primeiro commit do simulador já moveu as duas para revisão.
2. Faça a primeira chamada de escrita falhar antes de alterar os arquivos. Em [DeliveryStore](../../back/src/UaiTatu.Infrastructure/DeliveryStore.cs), localize o diário salvo no disco. `Last` identifica até onde o consumidor avançou e `Pending` identifica o trabalho interrompido. Construa outra instância a cada consulta para testar a recuperação pelo disco.
3. Simule dois commits externos. A árvore fica igual. Em [SameHistory](../../back/src/UaiTatu.Infrastructure/AutomationGitHub.cs), confira a ancestralidade e compare o último commit que tocou cada caminho em duas revisões. A primeira é a testemunha registrada com o PR ainda aberto. A segunda é a ponta dos dados na tentativa. O cartão que saiu e voltou tem outro último commit. Se faltar prova, a tarefa fica aberta para conferência.
4. Siga [Automation.Apply](../../back/src/UaiTatu.Core/Automation.cs). A chave junta o ID do projeto, o número do PR e a referência da tarefa. O Git recebe em um só commit os efeitos e as chaves em `processed` nos dois arquivos de fluxo. Agora faça o simulador perder a resposta depois de aplicar a escrita. Releia o diário e o Git separadamente.
5. Em `recover-two-boards`, deixe o consumidor repetir. Em `recover-after-reopen`, reabra a primeira e dispense o aviso da segunda antes de repetir. Compare os arquivos e a contagem de commits. Esse comportamento de repetir sem produzir efeitos em dobro se chama **idempotência**.

| Momento | Diário no simulador | Efeito observável |
| --- | --- | --- |
| Primeira falha | Última entrega 1, pendente 2 | Duas abertas em revisão |
| Resposta perdida | Última entrega 1, pendente 2 | Uma concluída e um aviso na outra |
| Recuperação comum | Última entrega 2, sem pendência | Mesmo commit e mesmo aviso |
| Variante com intervenção | Última entrega 2, sem pendência | Duas abertas e nenhum aviso |

**Variações.** Procure os quatro casos com prefixo `pending-`. Em `pending-edit`, altere o Markdown enquanto a entrega está pendente. Em `pending-concurrent-edit`, faça isso depois da prova de histórico e antes da última leitura da ponta. A primeira tentativa com a revisão antiga deve parar. Na retomada, o texto novo permanece e aparece um aviso. Em `pending-read`, a retirada da escrita exige confirmação. Em `pending-disconnect`, o vínculo deixa de valer e o cartão permanece intacto, sem aviso nem gravação.

## Confira na interface

No [teste do Chromium](../../front/tests/browser/kanban.test.mjs), procure “reler um merge recuperado”. A API apresenta uma tarefa encerrada e uma com aviso no mesmo quadro para testar os controles juntos. Reabra uma, dispense o aviso da outra e recarregue. A criação e as duas ações explícitas são as únicas escritas. O teste de tela baixa também verifica se o centro do botão de criar continua clicável durante o aviso de sucesso anterior.

**Exercício.** No [teste do verificador](../../scripts/test_verificar_merge.py), siga o caso de chave duplicada. Preveja se olhar apenas os Markdown detectaria o erro. Execute o teste. Ele passa porque o [verificador](../../scripts/verificar_merge.py) recusou o fluxo duplicado. O histórico de arquivos ativos sozinho não revela a repetição.

**Na prática.** O [consumidor](../../back/src/UaiTatu.Api/DeliveryWorker.cs) espera um minuto após cada tentativa. Um reenvio marcado pelo GitHub é filtrado em [Delivery](../../back/src/UaiTatu.Infrastructure/Delivery.cs). A retomada da entrega original pendente é que testa a escrita idempotente. Se houver dúvida, preserve o diário e compare os commits antes de agir. Consulte o [resultado real](../../MANUTENCAO.md#teste-de-merge-recuperado-após-falha) e o [manual externo](../testes/recuperacao-merge.md). Na [aula 32](32-reversao.md), investigue a reversão do código depois de uma conclusão legítima.
