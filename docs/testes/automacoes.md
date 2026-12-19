# Da referência privada à reabertura

Use dados inventados. A suíte padrão não precisa de instalação, autorização do GitHub, PEM, webhook ou porta pública. Em 18/12/2026, o vínculo real de laboratório estava revogado e o webhook da App de código estava desligado. Mantenha essa configuração ao repetir as provas locais.

## Prova automática em Docker

1. Na raiz do aplicativo, siga a [verificação completa](../../README.md#verificar-a-entrega). Escolha um nome de projeto Compose exclusivo. Deixe os complementos de login, acesso ao GitHub e eventos fora deste ensaio.
2. Para investigar uma falha, após a construção das imagens use os filtros abaixo. Eles usam somente o ambiente de teste. As duas últimas linhas constroem e executam o front com API simulada no Chromium.

```sh
docker compose -p uaitatu-prova build back
docker compose -p uaitatu-prova run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~PullReferenceTests|FullyQualifiedName~AutomationTests|FullyQualifiedName~Delivery|FullyQualifiedName~MigrationIs|FullyQualifiedName~TargetSelection|FullyQualifiedName~RevertingCodeKeepsBothTasksClosedUntilOneIsReopened|FullyQualifiedName~CapacityTests' --logger 'console;verbosity=detailed'
docker compose -p uaitatu-prova-ui -f compose.ui.yaml build ui
docker compose -p uaitatu-prova-ui -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'rascunho|encerramento|fluxo|guia público|acompanha as revisões|merge recuperado|tela baixa|reversão no código' kanban.test.mjs
```

| Condição | Evidência a buscar |
| --- | --- |
| [Referência recusada ou fork](../../back/tests/UaiTatu.Tests/DeliveryTests.cs) | Zero leituras da árvore e zero edições do PR. Uma edição de outro parágrafo não concede a indicação recusada. |
| PR interno autorizado | Um único PATCH preserva o modelo e inclui apenas a referência com marcação vazia. A App de código só recebe escrita de PR no projeto selecionado. O commit usa outra App, a referência da branch de dados e a revisão esperada. |
| Permissão reduzida, dependência ou proteção da coluna | [Cartão preservado](../../back/tests/UaiTatu.Tests/AutomationTests.cs). Um aviso pode ser dispensado. Impedir movimentos e impedir encerramento são controles independentes. |
| Revisão posterior ao merge | Compare o último commit sobre o caminho do cartão nas duas revisões. Outra tarefa pode mudar. Se o próprio cartão mudou, peça confirmação. |
| Repetição e reabertura | Recarregue o registro de eventos entre chamadas. Compare os cenários `lostPatch`, `lostCommit` e `history` para distinguir perda da resposta e histórico indisponível. Confira um único resultado. O [Git local](../../back/tests/UaiTatu.Tests/AutomationTests.cs) permite recuperar o mesmo identificador depois de encerrar. |
| Alteração durante a pendência | Os casos `pending-edit` e `pending-concurrent-edit` preservam o novo Markdown. `pending-read` pede confirmação. `pending-disconnect` descarta a entrega sem escrever. |
| Recuperação em dois quadros | Compare `recover-two-boards` e `recover-after-reopen`. Releia o diário após cada falha e confira que o segundo commit continua sendo o último da automação. O Chromium verifica a reabertura e a dispensa em uma nova leitura. |
| Reversão da entrega | O [teste com dois repositórios locais](../../back/tests/UaiTatu.Tests/WorkspaceTests.cs) executa `git revert` do merge, repete o comando antigo e reaplica o evento. A [aula 32](../curso/32-reversao.md) verifica também a escolha da tarefa no navegador. |
| Migração | A [prévia](../../back/tests/UaiTatu.Tests/RemoteMigrationTests.cs) não escreve. Troca de sigla ou revisão, perda de administração e proteção da branch impedem o commit. |
| Acesso e rascunhos | O [Chromium](../../front/tests/browser/kanban.test.mjs) verifica a preferência inicial, a recusa após revogação e o descarte após salvar. A recuperação não registra alteração no Git. |

## Ensaio manual do Kanban

1. Abra uma instância descartável pelo [teste local isolado](../../MANUTENCAO.md#teste-local-isolado). No menu **Ações do quadro**, abra **Automações e proteções**. Selecione a coluna padrão de reabertura, bloqueie apenas o encerramento automático em uma coluna e ative a exigência de dependências. Salve e confirme a leitura de `fluxo.json` com `git show` na cópia de treinamento.
2. Escolha dois cartões numerados. Em **Detalhes → Dependências**, faça o primeiro depender do segundo. Confira a indicação nos dois sentidos. Experimente criar o ciclo inverso. O servidor deve rejeitá-lo sem commit. Tente concluir o primeiro e depois cancele o segundo. O bloqueio continua. Remova a referência ou substitua-a por uma tarefa concluída. Repita indicando uma duplicata que provocaria um ciclo.
3. Encerre o primeiro cartão, confira o motivo em **Encerradas** e leia a versão anterior conforme o [guia público](../../FORMATO.md#regras-e-tarefas-encerradas). Selecione outra coluna e reabra. Compare referência, descrição, campos desconhecidos e posição. Repita com teclado, leitor de tela, tela estreita, dois temas e redução de movimento. Procure foco perdido e conteúdo cortado. Registre o que dependia de percepção humana.
4. Para o modo individual, depois da autorização para usar um laboratório, repita o [roteiro de rascunhos](../../MANUTENCAO.md#teste-de-recuperação-de-rascunhos). Inclua dois perfis e duas abas. Desative a preferência e cancele a exclusão, depois confirme e confira que só as cópias da conta atual foram removidas. A preferência vale para a edição de cartões já gravados. Um perfil compartilhado permite ler o armazenamento do navegador fora do app.
5. Em um clone de treinamento compatível sem índice, abra **Repositório e acesso → Adicionar numeração ao workspace**. Confira a revisão, faça backup, gere a prévia, adie e confira que a revisão permaneceu igual. Gere outra prévia e faça uma alteração separada no clone remoto. A confirmação antiga deve falhar. Atualize, revise a proposta atual e só aprove no destino autorizado. Compare o diff com a prévia. Siga a [recuperação de migração](../../MANUTENCAO.md#validação-e-recuperação-de-migrações) em caso de desvio.

## Ensaio externo com duas Apps

Primeiro valide a [entrada local](ensaio-local.md#entrada-do-webhook-em-loopback) com assinatura descartável. Esse roteiro mantém a API privada e não configura o GitHub.

É possível verificar o transporte separadamente com o [túnel descartável](ensaio-local.md#túnel-temporário-com-dados-fictícios). Envie somente os exemplos gerados pelo script. Nunca cadastre esse endereço na App. A etapa abaixo usa infraestrutura própria e exige outra configuração.

**Transporte conferido em 18/12/2026.** O [webhook de um repositório público](tls-local.md) recebeu um `ping` e um `push` de teste com 202. Essa configuração já foi removida. O consumidor consulta o histórico da própria App. Entregas registradas no repositório ficam fora desse histórico.

**Validado com um titular.** O [roteiro de branch, PR e merge](eventos-reais.md) inclui o verificador para seis estados dos dados. A [exceção do par privado](../../DECISOES.md#exceção-para-eventos-do-par-privado-de-treinamento) já terminou. O [ensaio seguinte](revisoes.md) confirmou as revisões com duas contas e o fechamento sem merge. Também validamos a [retirada da escrita antes do commit](revogacao-pr.md). A [recuperação de merge](recuperacao-merge.md) usou dois quadros e duas falhas locais com commits reais. A [reversão de entrega](reversao.md) manteve os dois cartões encerrados até a escolha manual. Ainda faltam variantes com outros destinos no GitHub.

**Pré-requisitos de cada execução.** O ensaio exige autorização para receber eventos por HTTPS, trocar assinaturas da App de código, ativar o vínculo, escrever nos dois repositórios e fazer merges de treinamento. Um webhook da App pode abranger várias instalações. Confira toda a seleção antes de ativar. Não encaminhe eventos privados a um serviço de terceiros. Use uma instância única, HTTPS controlado pela equipe e um par dedicado de repositórios fictícios, com mesma visibilidade e titular.

1. Siga o [manual dos vínculos](vinculos.md). Registre separadamente as configurações iniciais, as revisões e a lista de instalações. Preserve as chaves existentes. Prepare um segredo aleatório exclusivo de pelo menos 32 bytes, em arquivo externo restrito. Aponte `UAITATU_HOOK_FILE` para esse arquivo. Confira que o usuário da API consegue lê-lo. O Compose monta apenas o arquivo indicado.
2. Parta da [configuração de vínculos](../../README.md#projetos-vinculados) do laboratório. Acrescente `-f compose.automacoes.yaml -f compose.ingresso.yaml` por último para usar a entrada local restrita. Valide a composição com `config --quiet`. Inicie a API, confira a saúde e o início do diário, sem exportar seus dados. Encaminhe apenas `POST /api/github/events` para a API pelo proxy HTTPS. Não exponha o Vite, portas de desenvolvimento ou a API inteira.
3. Na App de código configure o endereço HTTPS, segredo idêntico, JSON, verificação TLS e eventos **Create**, **Delete**, **Pull request** e **Pull request review**. Mantenha as permissões dos vínculos. Confira o ping assinado e o 202. Uma assinatura alterada deve receber 401. O 202 confirma somente o recebimento. Verifique o resultado em cada repositório.
4. Aprove o par, crie três cartões novos e feche a aba. Use uma branch como `fix/FIN-1` com alteração fictícia mínima. Espere a consulta periódica. Confira a atribuição e o movimento. Abra PR rascunho com `UaiTatu FIN-1 FIN-2` em linha própria, marque como pronto e use duas contas para pedir ajustes e aprovar. Verifique apenas dois checkboxes, a prioridade dos PRs e as permissões por evento. Edite a lista e reenvie a entrega original pelo GitHub. Confira que não duplicou o bloco.
5. Repita os [casos privados](../../MANUTENCAO.md#teste-de-referências-privadas-em-prs), de [fork](../../MANUTENCAO.md#teste-de-origem-do-pr), de [destino](../../MANUTENCAO.md#teste-da-branch-de-destino-do-pr) e de [permissão](../../MANUTENCAO.md#teste-de-permissão-no-merge). Marque apenas uma tarefa, faça merge e compare a árvore. Reverta o código em novo PR sem indicação. A tarefa só retorna por reabertura manual.
6. Para a [falha temporária](../../MANUTENCAO.md#teste-de-merge-recuperado-após-falha), pare o consumidor após a marcação e antes do merge. Grave uma mudança e desfaça-a em um cartão. Religue mantendo o volume. O cartão alterado deve exigir confirmação. Confira o outro separadamente. Durante outro intervalo revogue o vínculo. Aprovar outra vez não deve recuperar entregas da versão anterior.
7. Se houver divergência, pare o consumidor e preserve o diário e os dois históricos. Confira o PR e o Git antes de repetir. Desative a assinatura temporária, remova o complemento de eventos e restaure os estados anteriores do laboratório. Revogue vínculos e acessos temporários. Não apague históricos nem recrie credenciais. Registre somente os resultados técnicos, sem corpos de eventos ou IDs privados.

## Limites para liberar vagas

Siga o [manual de carga e recuperação](capacidade.md) e repita a [medição de capacidade](../../MANUTENCAO.md#validação-da-infraestrutura-do-beta) no ambiente candidato com custos excedentes bloqueados. Refaça a [simulação de suporte](../operacao/suporte.md#teste-de-privacidade-para-o-beta) com uma segunda pessoa. Verifique o guia sem sessão no domínio de entrega, a integridade do backup e o consumo de API por instalação. Não use os tempos de Docker local para dimensionar o grupo.

## Diagnóstico e privacidade

### Sem conta nem HTTPS

1. Execute os [comandos de regressão](../../README.md#verificar-a-entrega). Para uma execução menor no Chromium, use o filtro `diagnóstico|link do PR|dados opcionais|fila antes`. A [prova das entregas](../../back/tests/UaiTatu.Tests/DeliveryRecoveryTests.cs) usa duas páginas com uma entrega comum. A partir do ID 1 devem restar exatamente os IDs de 2 a 199. Uma página vazia com continuação, origem estranha, ciclo ou interrupção antes da posição esperada deve manter o diário intacto. Confira também a expiração com e sem validação recente.
2. Confira o reconhecimento do corpo exato em `WebhookAcknowledgesOnlyExactSignedBytesWithoutActingOnThePayload`. Sem assinatura, com bytes trocados ou com assinaturas duplicadas espere 401. A assinatura correta produz 202 sem criar arquivos de eventos.
3. Compare `DeliveryReplayUsesBothAppsAndCurrentAuthorization` nos casos `ok`, `details` e `later`. Somente o segundo pode incluir título e link fictícios. O diário deve continuar sem o título. No [teste do marcador](../../back/tests/UaiTatu.Tests/PullReferenceTests.cs), uma linha alterada perde o direito de encerrar.
4. Compare os cenários de renomeação com a dispensa da revisão em [DeliveryRecoveryTests](../../back/tests/UaiTatu.Tests/DeliveryRecoveryTests.cs). O texto autorizado permanece quando a branch muda. A permissão de mover é de quem dispensou a revisão. Um pedido mais novo da mesma pessoa continua válido.
5. Para testar uma reabertura sem origem, use `BundleRestoresClosedLegacyCardWithoutAccessToOrigin` em [WorkspaceTests](../../back/tests/UaiTatu.Tests/WorkspaceTests.cs). Compare o Markdown antes da migração e após a restauração pelo bundle. A tarefa deve manter o identificador e o campo YAML externo.

### Com uma instância autorizada

- Na lista de vínculos de um workspace ativo, abra **Processamento de eventos**. Sem o complemento de eventos, confira a mensagem de processamento desativado. Na outra conta, com administração apenas do código, o diagnóstico deve estar ausente. Teste **Atualizar diagnóstico** com Enter, zoom e leitor de tela. A operação consulta o estado atual e não dispara um lote. Verifique a remoção do painel se a administração for retirada.
- No [laboratório HTTPS](#ensaio-externo-com-duas-apps), faça a revisão pelo workspace. Comece sem título nem link. Com permissão explícita para compartilhar dados fictícios, ative primeiro um campo, depois o outro e depois ambos, sempre em PRs novos. O título deve aparecer como texto literal. O link deve exigir login e leitura atual. Reabra o link após entrar. Teste também com uma conta sem leitura e com uma tarefa encerrada. Confira o texto anterior após desativar. Um PR antigo pode conservar dados publicados.
- Com dois revisores, peça mudanças duas vezes, dispense a revisão antiga e confira que a nova continua valendo. Dispense a vigente. Compare com uma aprovação da outra conta. Faça um novo envio de código e confira a volta à revisão. Confira a exigência de escrita da pessoa que disparou cada movimento.
- Para a troca de origem, use uma referência exclusiva na branch e outra na descrição. Observe quais eventos o GitHub realmente disponibiliza ao trocar ou remover a branch. Sem criação autorizada para a nova origem, valide que a marcação antiga não encerra a tarefa. Verifique o próximo evento do PR aberto, a limpeza da linha antiga e a preservação da indicação independente. Se o GitHub fechar o PR, não o reescreva. Registre a diferença e reproduza o caso alternativo na simulação.
- Se a consulta indicar lacuna, suspenda a execução e siga a [recuperação do diário](../../MANUTENCAO.md#processamento-das-entregas). Não provoque esgotamento real da franquia para testar a mensagem de limite. Repita a falha em provedor simulado. Encerre conforme a etapa 7 do ensaio externo.
