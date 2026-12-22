# Aula 16 — A primeira tarefa de uma organização

**Reprodução atual.** Com a [aula 38](38-quadros.md), um quadro novo começa com três colunas e mantém a numeração no Git mesmo que a referência esteja oculta na tela. Para a primeira escrita, use o [manual da organização](../testes/escrita-organizacao.md). Para a escrita com duas pessoas, prepare antes a coluna de revisão conforme o [manual em dupla](../testes/escrita-dupla.md). Os resultados históricos abaixo usam a configuração da época.

**Desafio.** Um workspace acaba de receber o índice `FIN`. Crie o quadro Entregas, registre uma tarefa e mova-a para Concluído. Mostre que o número e o Markdown sobreviveram à mudança de pasta. Como descobrir se a tarefa foi copiada ou se outra pessoa assinou a gravação?

## Ponto de partida

Use o código da etapa 2 de 18/12/2026 após a [aula 15](15-criacao-guiada.md). Reaproveite a [escrita individual](07-escrita-individual.md) e o [índice versão 2](../../FORMATO.md#como-localizar-o-número-de-uma-tarefa). Aqui a organização é titular, a pessoa é autora e o contador começa em zero. Os exercícios usam Docker Compose, Python 3.9+ e dados fictícios. A instalação real é tratada no [manual externo](../testes/escrita-organizacao.md).

## Reconstrua a prova

1. Em [FormatTests.cs](../../back/tests/UaiTatu.Tests/FormatTests.cs), comece só com `WorkspaceFiles.IndexText(Numbering.Create("FIN", []))`. Para cada comando, leia os arquivos, aplique a ação e use [WorkspaceFiles.Write](../../back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs) para obter inclusões e exclusões. Aplique as diferenças ao dicionário antes de reler. Preveja em qual comando o contador deve mudar.
2. Siga [Workspace.Apply](../../back/src/UaiTatu.Core/Workspace.cs) e [Numbering.Assign](../../back/src/UaiTatu.Core/Numbering.cs). Use o UUID da criação como nome do arquivo. A chave `entregas/<uuid>` não contém a coluna. Com destino vazio, a posição continua zero. Uma mudança de ordem em uma coluna ocupada poderia exigir reescrever arquivos.
3. No [simulador HTTP](../../front/tests/browser/fixture.mjs) comece pelo destino ativo sem quadros. Devolva o ID do primeiro quadro criado e represente a primeira referência do servidor. No [teste do Chromium](../../front/tests/browser/kanban.test.mjs), confirme os três comandos, o mesmo UUID e a posição após reabrir. O simulador só representa a primeira tarefa. O teste C# exercita o cálculo real.
4. Construa o [verificador](../../scripts/verificar_escrita_organizacao.py) sobre as leituras das aulas 7 e 15. Registre os IDs de pessoa, titular e destino separadamente. Parta da ponta e siga o único pai de cada commit até a base. Compare o autor informado pelo GitHub e a [regra da mensagem](../../back/src/UaiTatu.Core/WorkspaceAccess.cs). Uma mensagem com um login, sozinha, não comprova autoria.

## Execute na raiz

```sh
docker compose -p uaitatu-aula16 build back
docker compose -p uaitatu-aula16 run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~FirstNumberedCard"
docker compose -p uaitatu-aula16 down
docker compose -p uaitatu-ui-aula16 -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula16 -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'organização cria' kanban.test.mjs
docker compose -p uaitatu-ui-aula16 -f compose.ui.yaml down
python3 -B -m unittest discover -s scripts -p 'test_verificar_escrita_organizacao.py'
```

**Solução comentada.** Espere um caso .NET, um no Chromium e oito em Python, incluindo a prova de seis colunas. No ensaio histórico eram sete. Compare as previsões com a [prova real](../../MANUTENCAO.md#escrita-individual-na-organização).

| Ação | O que muda na árvore | Contador | Texto adicional na mensagem privada |
| --- | --- | --- | --- |
| Criar quadro | Um manifesto e seis marcadores (cinco no ensaio original) | 0 | Nenhum |
| Criar tarefa | Um Markdown e o índice no mesmo commit | 1 | Login da pessoa |
| Mover tarefa | Sai o caminho antigo e entra o novo com o mesmo conteúdo | 1 | Login da pessoa |

**Falha e recuperação.** Nos [testes em Python](../../scripts/test_verificar_escrita_organizacao.py), localize o caso que mantém o arquivo de origem ao mover. Mesmo que a interface mostre uma única tarefa no destino, a árvore contém uma cópia. O verificador deve recusar a revisão. Em uma operação real de resultado incerto, releia o histórico antes de qualquer repetição.

**Variação.** Simule um arquivo adicional no commit do quadro. Mostre qual comparação detecta a diferença e por que contar commits não basta. Conclua quando conseguir distinguir identidade da conta, número da tarefa e conteúdo do arquivo. Preserve os casos para a [aula 17](17-escrita-dupla.md), que retoma a [revogação entre contas](08-revogacao.md), e encerre os projetos isolados sem apagar volumes.
