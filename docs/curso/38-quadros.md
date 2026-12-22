# Aula 38 — Como copiar um quadro sem misturar os dados?

Uma turma precisa apenas de título e coluna. Uma casa quer colocar uma tabela de compras ao lado de uma tarefa. Como atender as duas sem abrir duas versões do aplicativo?

## Ponto de partida

Retome o [editor e o Kanban](14-interface.md), a [numeração](16-escrita-organizacao.md) e o [Git da aplicação](../../FORMATO.md). Antes de ler a solução, desenhe Janeiro e Fevereiro com uma tabela Mercado em cada mês. Se as duas usarem a mesma lista de linhas na memória, alterar o preço de uma compra poderá mudar os dois meses. O mesmo problema aparece se o Git receber duas vezes a mesma identidade de tarefa.

## Reconstrua por etapas

1. Em [BoardFeatures.cs](../../back/src/UaiTatu.Core/BoardFeatures.cs), separe as escolhas de um quadro novo (`Initial`) da leitura de um anterior (`Original`). Faça a opção de criação recusar tarefas e tabelas simultaneamente desligadas. Em [Model.cs](../../back/src/UaiTatu.Core/Model.cs), dê ao cartão uma tabela opcional. Sem ela o cartão é uma tarefa. Verifique nomes distintos, tipo, comprimento de cada linha e limites.
2. Em [Workspace.cs](../../back/src/UaiTatu.Core/Workspace.cs), aplique `board.configure` ao quadro indicado. Em `FromDraft`, recupere do cartão salvo os valores dos campos ocultos. Experimente editar o título com prioridade desligada e depois religá-la. No [processador de eventos](../../back/src/UaiTatu.Core/Automation.cs), respeite o fluxo avançado e o controle de responsável.
3. No [leitor e escritor](../../back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs), represente as duas estruturas como JSON dentro de textos do cabeçalho YAML. Preserve o Markdown e o arquivo original quando os valores forem iguais. Uma leitura pode produzir dois vetores diferentes com os mesmos textos. Por isso `SameValues` compara os valores de cada linha. Verifique com o [exemplo público](../../FORMATO.md#recursos-do-quadro-e-cartões-de-tabela).
4. Implemente `board.copy`. Gere outro identificador de quadro, replique a ordem das colunas e suas configurações. Colunas podem repetir identificadores em quadros diferentes porque cada quadro tem sua pasta. Crie listas novas e um fluxo sem histórico. Se houver conteúdo, copie cada linha e crie um identificador de cartão. Reserve números só para tarefas com o [contador do workspace](../../back/src/UaiTatu.Core/Numbering.cs). Salve em um único commit vinculado à revisão recebida.
5. Represente os comandos no [contrato Zod](../../front/src/model.ts). No [Solid](../../front/src/BoardSettings.tsx), use os controles de configuração, a cópia com inclusão desmarcada e o editor tabular. Nomeie cada célula com campo e linha. Normalize a vírgula decimal para ponto no arquivo. Some em centavos inteiros e formate com `Intl.NumberFormat` na tela. No [Kanban](../../front/src/routes/index.tsx), use as mesmas escolhas na criação, na busca, nos filtros, nas abas e na lista. A gravação continua passando pelo servidor.

## Experimento

Execute o [ensaio com Chromium, API e Git](../testes/quadros.md#provas-automáticas). A tabela Feira começa com R$ 14,25. Preveja o preço na origem depois de alterar a cópia para R$ 0,01. Consulte as asserções finais de [quadros.test.mjs](../../front/tests/browser/quadros.test.mjs). A origem mantém R$ 14,25 e a coluna inicial. A cópia tem R$ 0,01 em Concluído. A terceira versão conserva as opções com zero cartões.

Para exercitar uma falha, trabalhe apenas no [teste C#](../../back/tests/UaiTatu.Tests/BoardFeaturesTests.cs). Acrescente uma linha com menos valores que campos. A validação deve recusar a tabela antes da gravação. Em seguida, esconda um campo e confirme que o leitor ainda consegue recuperar o valor. Ocultar é uma escolha de apresentação. Quem tem acesso de leitura ao repositório continua com acesso aos dados.
