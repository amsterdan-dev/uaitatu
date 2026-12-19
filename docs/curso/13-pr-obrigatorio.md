# Aula 13 — Por que quem administra só pode ler o quadro?

**Desafio.** Bia administra dois repositórios com o mesmo cartão. A consulta de permissões informa escrita nos dois. Em um deles, a branch dos dados exige uma aprovação antes do merge. Preveja onde ela pode criar uma coluna, ler o histórico e baixar um backup. Como demonstrar que um cliente que ignore os botões também será barrado?

**Ponto de partida.** Retome a [proteção durante o arraste](09-branch-de-dados.md), o [backup administrativo](10-backup.md) e o [simulador de dois destinos](12-escrita-restaurada.md). Use Git, Docker Compose e Python 3. A prática local dispensa conta e acesso ao GitHub.

## Construir a prova

1. Antes de abrir o segundo quadro, marque apenas a branch dele como protegida. Em [Activation](../../back/src/UaiTatu.Core/Activation.cs), compare um quadro existente com um repositório que exigiria criar o índice. Identifique qual dos dois depende de uma gravação.
2. Em [WorkspaceAccess](../../back/src/UaiTatu.Core/WorkspaceAccess.cs), derive a edição da permissão de escrita e da ausência de proteção. Calcule a exportação separadamente. Siga a [rota individual](../../back/src/UaiTatu.Api/IndividualWorkspace.cs) até a [checagem antes de escrever](../../back/src/UaiTatu.Infrastructure/IndividualRepository.cs).
3. Nos [testes de proteção](../../back/tests/UaiTatu.Tests/BranchProtectionTests.cs), use uma conta administradora com escrita. Abra o workspace, guarde o vínculo e a revisão e envie comandos de quadro, coluna e cartão à API simulada. Para cada recusa, confira 403 e corpo vazio. Releia o estado e conte as escritas recebidas pelo provedor. Repita com visibilidade pública e privada.
4. No [simulador da interface](../../front/tests/browser/fixture.mjs), separe a visibilidade, a proteção e o estado de cada destino. No [Chromium](../../front/tests/browser/kanban.test.mjs), crie uma tarefa no primeiro. Ative o segundo, verificando o aceite público em [GitHubPermissions](../../front/src/GitHubPermissions.tsx). Confira leitura da descrição, teclado, histórico e atualização em duas larguras. Tente arrastar na tela larga. Volte ao primeiro e confira se ainda oferece criação. Conte os comandos enviados.
5. No [verificador](../../scripts/verificar_pr_obrigatorio.py), separe duas perguntas. O indicador de proteção é suficiente para bloquear a escrita no UaiTatu? Qual resposta da API comprova que existe uma revisão obrigatória inclusive para administradores? Nos [testes do verificador](../../scripts/test_verificar_pr_obrigatorio.py), mantenha a proteção ativa e remova apenas a obrigação de revisão.

## Executar sem credenciais

Na raiz do monorepo, execute em Bash ou Zsh. A primeira construção das imagens pode baixar dependências.

```sh
python3 -B -m unittest discover -s scripts -p 'test_verificar_pr_obrigatorio.py'
(
  set -e
  export COMPOSE_PROJECT_NAME="uaitatu-aula13-$(date +%s)"
  docker compose build back
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~BranchProtection"
  docker compose down
)
docker compose -p uaitatu-ui-aula13 -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula13 -f compose.ui.yaml run --rm --no-deps ui
docker compose -p uaitatu-ui-aula13 -f compose.ui.yaml down
```

**Resultado em 18/12/2026.** Passaram quatro testes do verificador, doze casos .NET no filtro e 24 testes de interface. Os dois novos cenários de ativação usam larguras de 1360 e 390 pixels.

## Conferir a previsão

| Operação de Bia em um workspace existente | Branch livre | Branch com PR obrigatório |
| --- | --- | --- |
| Criar coluna | Disponível | Recusada pela API |
| Consultar histórico | Disponível | Disponível |
| Baixar backup como administradora | Disponível | Disponível |

A consulta inicial descreve a permissão geral. O Kanban aplica também a proteção da branch de dados. No navegador simulado, o único comando de alteração deve ser a criação na origem. Na API, cada uma das doze tentativas por visibilidade termina antes do envio ao GitHub. O histórico inicial se mantém. A leitura permite exportar quando a pessoa também cumpre os [requisitos do backup](../../MANUTENCAO.md#teste-de-acesso-ao-backup).

**Variação sem receita.** Simule uma regra que deixa administradores dispensados da revisão. Preveja qual evidência falha e por que o Kanban ainda pode exibir somente leitura. Depois simule uma proteção apenas no repositório de código. Qual branch deve decidir a edição do cartão?

**Conferência externa e recuperação.** Siga o [manual com GitHub e navegador](../testes/pr-obrigatorio.md). Compare o resultado com a [prova registrada](../../MANUTENCAO.md#kanban-com-pr-obrigatório). Diante de mudança de revisão, preserve o registro inicial e investigue o histórico antes de repetir. Na etapa de automações, use a mesma distinção para testar o que acontece quando um evento chega e a gravação do cartão é recusada.
