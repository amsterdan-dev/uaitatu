# Aula 9 — A branch ficou protegida durante o arraste

**Desafio.** Ana tem escrita e arrasta um cartão de **A fazer** para **Concluído**. A tela mostra a posição nova. Imagine dois finais. No primeiro, a equipe ativa a proteção antes do commit. No segundo, o GitHub aceita o commit e a resposta se perde. Antes de ler a solução, preveja em qual coluna o cartão deve aparecer depois da consulta e quantos comandos o navegador deve enviar.

**Ponto de partida.** Retome a [aula 8](08-revogacao.md) com o quadro fictício de duas colunas, a sessão ativa, a revisão e a prova de origem. Use Docker Compose na raiz do aplicativo. A prática dispensa conta e credenciais. O [controle com metadados públicos](../testes/branch-de-dados.md#controle-positivo-com-metadados-públicos) é opcional.

## Construir a partir da autorização por operação

1. Em [BranchAsync](../../back/src/UaiTatu.Infrastructure/GitHubActivation.cs), localize o repositório de dados e a branch padrão, depois confira nome, revisão e campo `protected`. Em [WorkspaceAccess](../../back/src/UaiTatu.Core/WorkspaceAccess.cs), combine leitura, escrita da conta e da App e proteção. A versão atual mantém toda branch sinalizada como protegida em leitura. Uma resposta incompleta impede confirmar a operação.
2. Acompanhe [IndividualRepository](../../back/src/UaiTatu.Infrastructure/IndividualRepository.cs) desde a leitura até a verificação anterior ao commit. A revisão pode permanecer idêntica enquanto a regra muda. Em [GitHubRepository](../../back/src/UaiTatu.Infrastructure/GitHubRepository.cs), só trate como disputa de revisão uma lista de erros composta exclusivamente por `STALE_DATA`. Um erro de permissão junto dele também impede repetir a criação.
3. No [provedor fictício](../../back/tests/UaiTatu.Tests/ActivationTests.cs), separe a contagem de tentativas do estado gravado. Faça a proteção surgir durante a leitura ou na chamada GraphQL. No cenário de resposta perdida, aplique o movimento e só depois interrompa a resposta. Compare a revisão e o cartão devolvidos por uma leitura nova em [BranchProtectionTests](../../back/tests/UaiTatu.Tests/BranchProtectionTests.cs).
4. Em [apply e reconcileMove](../../front/src/routes/index.tsx), retire a prévia se faltar confirmação, confira novamente o acesso e compare a origem. Exiba a posição da leitura autorizada. Se não confirmar a identidade, o acesso ou a branch, mantenha os dados ocultos. Não envie o comando outra vez.
5. Em [kanban.test.mjs](../../front/tests/browser/kanban.test.mjs), segure a resposta até observar a prévia em **Concluído**. Solte a resposta simulando a proteção. Confira a volta à origem, o histórico, o bloqueio pelo teclado e a volta dos controles após revalidar. Teste também a resposta perdida e a troca de branch.

## Executar e interpretar

```sh
(
  set -e
  export COMPOSE_PROJECT_NAME="uaitatu-aula9-$(date +%s)"
  docker compose build back
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~BranchProtection"
  docker compose down
)
docker compose -p uaitatu-ui-aula -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula -f compose.ui.yaml run --rm --no-deps ui
```

**Referência de 18/12/2026.** Dez casos no filtro e onze na suíte completa de navegador. Na tabela, conte apenas as tentativas de movimento que chegam à mutação no GitHub simulado. O navegador envia um único comando de movimento em cada cenário.

| Momento da falha | Tentativas de commit | Resultado da nova leitura |
| --- | --- | --- |
| Proteção antes da operação ou durante a leitura | Zero | Cartão na origem, quadro em leitura |
| Recusa na mutação do GitHub | Uma, recusada | Cartão na origem, mesma revisão |
| Resposta perdida após gravar | Uma, aceita | Cartão no destino, nova revisão |
| Perda da leitura | Depende de quando ocorreu | Dados ocultos até nova autorização |

## Investigar uma regressão

Em cópia descartável, remova a chamada de `reconcileMove` do ramo que recebe o resultado sem estado em `apply`. Recompile a imagem de navegador e repita os casos de arraste e resposta perdida. O teste precisa detectar a falta da posição confirmada ou do aviso. Restaure a chamada, reconstrua e confira os onze casos. Se o contêiner falhar antes de iniciar, confira primeiro a compilação e a versão do navegador.

**Variação.** Simule a retirada da proteção com Ana em leitura e Bia com escrita. Mostre por que só Bia pode voltar a editar e por que uma regra de outro repositório não decide o resultado. Compare com o [manual do ensaio externo](../testes/branch-de-dados.md).

**Passagem adiante.** Na [aula 10 sobre backup](10-backup.md), diferencie administração, permissão de leitura e possibilidade de gravar na branch. Preserve os testes do modo protegido ao implementar a exportação.
