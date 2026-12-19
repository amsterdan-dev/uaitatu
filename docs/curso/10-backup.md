# Aula 10 — Quem pode levar o histórico do workspace?

**Desafio.** O quadro de Compras parece vazio. Um cartão encerrado foi removido há dois commits, antes do último backup. Hoje a equipe perdeu o acesso à origem. Mostre como ler o texto antigo a partir de um único arquivo guardado ontem. Depois prove que uma pessoa que perdeu a administração durante a geração não recebe esse arquivo. Antes de consultar a solução, preveja se uma branch protegida deve impedir o download.

**Ponto de partida.** Retome a [aula 9](09-branch-de-dados.md) com sessão, revisão, vínculo de leitura e verificação da branch. Use a raiz do monorepo e o Docker Compose. O exercício usa Git no contêiner, dois quadros fictícios e o [índice de versão 2](../../FORMATO.md). Dispensa conta real. Um commit identifica uma versão. Uma branch ou uma tag aponta para uma parte do histórico. Um bundle reúne referências e os objetos Git necessários para recuperar suas versões.

## Construir em cinco passos

1. No [núcleo](../../back/src/UaiTatu.Core/WorkspaceAccess.cs), derive `CanBackup` da ativação, da leitura e da administração do repositório de dados privado ou público. Mantenha a condição de escrita separada. Declare [IWorkspaceBackup](../../back/src/UaiTatu.Core/IWorkspaceBackup.cs) para que o núcleo dispense detalhes de rede e de Git.
2. Reaproveite o [vínculo da leitura](../../back/src/UaiTatu.Api/IndividualWorkspace.cs) com a sessão e os IDs. Registre o adaptador e uma vaga de geração por processo em [Program.cs](../../back/src/UaiTatu.Api/Program.cs). Ligue o POST em [AccessEndpoints](../../back/src/UaiTatu.Api/AccessEndpoints.cs) à [operação de backup](../../back/src/UaiTatu.Api/WorkspaceBackup.cs). Recuse uma revisão antiga. Antes de escrever a resposta, pergunte o que aconteceria se a conta passasse de administração para leitura enquanto o Git trabalha.
3. Implemente o [adaptador](../../back/src/UaiTatu.Infrastructure/GitBundleBackup.cs) em pasta privada de memória do [Compose de login](../../compose.login.yaml). Clone um espelho sem corte, confira a branch e use `git bundle create ARQUIVO --all`. Um ZIP da árvore atual perderia o cartão removido. Clone o arquivo sem consultar a origem, execute `fsck` e compare as referências. Remova a pasta em `finally`. Na API, repita a consulta de acesso e revisão antes de responder com os bytes.
4. Acrescente `canBackup` ao [modelo](../../front/src/model.ts). Na [função do servidor](../../front/src/server/functions.ts), encaminhe a identidade e valide a resposta binária sem serializar o arquivo como JSON. Na [tela](../../front/src/routes/index.tsx), mostre o risco do histórico, aguarde a cópia completa e libere o endereço temporário. Ocultar o botão é uma decisão de interface. A autorização pertence à API.
5. No [provedor de teste](../../back/tests/UaiTatu.Tests/GitHubLoginTests.cs), injete o gerador controlável da [suíte de backup](../../back/tests/UaiTatu.Tests/BackupTests.cs). Faça o papel mudar depois de produzir os bytes. No [Chromium](../../front/tests/browser/kanban.test.mjs), use a [API fictícia](../../front/tests/browser/fixture.mjs) para conferir o aviso, a entrega binária e a saída em outra janela.

## Executar a prova

```sh
(
  set -e
  export COMPOSE_PROJECT_NAME="uaitatu-aula10-$(date +%s)"
  docker compose build back
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~GitHubLoginTests.Backup"
  docker compose down
)
docker compose -p uaitatu-ui-aula10 -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula10 -f compose.ui.yaml run --rm --no-deps ui
docker compose -p uaitatu-ui-aula10 -f compose.ui.yaml down
```

**Solução comentada.** Na primeira versão da aula, em 18/12/2026, passaram 15 casos do filtro e 18 da interface completa. Em `BackupRestoresOfflineFromHttpAndDiscardsTemporaryFiles`, acompanhe o cartão de Infraestrutura desde o commit inicial. A tag anotada e a segunda branch apontam para a versão antiga. O arquivo desaparece de `main`. A primeira tentativa termina em 403 após a perda de administração, sem arquivo temporário. A segunda fornece o corpo HTTP. O teste move a origem para fora do caminho, recupera a cópia e envia as referências a um destino local vazio. O conteúdo antigo permanece legível pelo commit original. O anexo, os dois quadros e a revisão final coincidem. A proteção da branch permite a leitura autorizada.

**Falha e recuperação.** Procure a chamada com limite de um byte. Ela reproduz o excesso de tamanho sem criar um repositório grande. A pasta deve voltar a ficar vazia. Se a autorização mudar, espere recusa e volte à conta. Se a revisão mudar, espere 409 e releia o quadro. Se falhar a recuperação, preserve o original e recomece com outra duplicata em pasta vazia. Siga o [guia independente](../../FORMATO.md#como-abrir-o-backup-do-site).

**Variação sem receita.** Refaça o caso de Compras com um arquivo cuja única versão esteja em uma branch secundária. Prove que é possível lê-lo após retirar a origem e que o identificador da branch principal não mudou. Mostre também que uma conta com escrita sem administração não inicia a geração. A prova exige conferir o conteúdo, a revisão e a ausência de arquivos temporários.

## Prática — perder apenas a administração

**Problema.** Bia mantém a administração de um repositório privado. Ana também administra e pede um backup. Durante a preparação, Bia reduz o papel de Ana para leitura. Preveja três resultados. O arquivo chega a Ana? Ela consegue recuperar o quadro? Bia consegue iniciar outra geração?

1. Parta da [aula 8](08-revogacao.md). Em [BackupRevokedAdminKeepsReadAccessWithoutReceivingTheArchive](../../back/tests/UaiTatu.Tests/BackupTests.cs), use dois clientes e duas provas de leitura. Dê a Ana administração e faça o gerador simulado reduzir seu papel. Bia tenta exportar enquanto a vaga está ocupada. Confira o código 429.
2. Entregue os bytes fictícios ao servidor e siga a segunda chamada de `AuthorizeAsync` em [WorkspaceBackup](../../back/src/UaiTatu.Api/WorkspaceBackup.cs). Confira que a recusa de Ana não tem corpo nem anexo e impede cache. Repita com a prova anterior e com outra leitura. O contador de gerações deve permanecer em um até o pedido seguinte de Bia.
3. No [simulador](../../front/tests/browser/fixture.mjs), consulte o papel novamente depois de `beforeBackup`. Em [dois perfis de navegador](../../front/tests/browser/kanban.test.mjs), pause o pedido até aparecer **Gerando backup…**. Reduza o papel, libere a espera e registre qualquer evento de download como falha. O aviso deve aparecer sem o cartão e o diálogo. **Tentar de novo** deve recuperar o mesmo cartão sem os botões de criação ou backup.
4. Compare com a [prova real](../../MANUTENCAO.md#revogação-administrativa-durante-o-backup). A [pausa do laboratório](../../scripts/pausar-backup.sh) ocorre com o arquivo já criado e verificado. A restauração de conferência e a decisão de entrega ainda estão pendentes. Explique por que uma recusa anterior à criação não comprova a segunda verificação.

Com a imagem de interface já construída pelos comandos acima, execute só os casos de backup.

```sh
docker compose -p uaitatu-ui-aula10 -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'backup' kanban.test.mjs
```

**Conferência de 18/12/2026.** Na revisão desta prática passaram os 16 casos do filtro .NET e 11 no filtro do Chromium. Ana recebe 403, recupera a leitura e não pode pedir outro arquivo. Bia pode exportar após a liberação da vaga. O navegador também descarta uma resposta JSON com status 200 em vez do bundle, trata sessão vencida, recusa, destino ausente, revisão divergente, excesso de tamanho, limite de operações e indisponibilidade.

**Variação.** Em uma cópia fictícia, faça a segunda consulta do simulador reutilizar o papel anterior. Preveja qual asserção acusa o problema. Restaure a consulta atual e repita até não ocorrer download. Para a prova externa, use apenas o [manual com autorização e limpeza](../testes/revogacao-backup.md). Não altere a autorização do servidor para reproduzir a falha.

**Passagem adiante.** Guarde os testes e a comparação de referências para a [reconexão em outro destino na aula 11](11-restauracao.md). O [manual externo](../testes/backup.md) cobre o Chrome, a conta real, o fim das sessões e os limites da simulação. A nova vaga e as aprovações de vínculos são independentes da cópia Git.
