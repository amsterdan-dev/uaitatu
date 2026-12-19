# Aula 14 — O tatu pode passear sem mexer no quadro?

**Desafio.** Bia quer distinguir colunas em uma tela ruim. Rui navega pelo teclado e prefere reduzir movimento. Faça o tatu surgir em um cartão e reaparecer em outro sem trocar a tarefa selecionada. Antes de programar, preveja como demonstrar que o efeito nunca altera arquivos nem captura o foco.

**Partida.** Retome a [aula 13](13-pr-obrigatorio.md), o simulador com dois destinos e os testes de edição e leitura. Use os [desenhos fornecidos](../../DESIGN.md#marca-e-ilustração), Solid, Kobalte, Motion e Docker Compose. O formato dos dados permanece igual.

## Construção

1. Abra o [símbolo](../../front/public/uaitatu.svg) e a [assinatura](../../front/public/uaitatu-assinatura.svg) em um navegador. Observe os contornos fechados e os vazios da figura. Guarde o símbolo em uma cor e aplique a cor do tema à máscara da marca. Dê nome acessível a uma única assinatura. Deixe a ilustração fora da árvore de acessibilidade.
2. No [CSS](../../front/src/style.css), comece pelo fundo, superfície, tinta, texto auxiliar, ação e foco. Troque os valores em `data-kb-theme`. Use o tom escolhido da coluna também nas demais visualizações. Desligue mentalmente a cor e confira se restam o nome da etapa, o ícone e a quantidade. Antes de testar, preveja por que um tom que funciona sobre branco pode falhar em cinza escuro.
3. No [desenho articulado](../../front/src/tatu.svg), separe cabeça, casco, quatro patas e cauda. Em [Tatu.tsx](../../front/src/Tatu.tsx), use um mesmo progresso para o passo das patas opostas, a elevação e a rotação da cabeça. O eixo de cada articulação usa o sistema de coordenadas do SVG. O movimento horizontal da figura inteira é independente desse sistema.
4. Em `cardVisitor`, meça a borda com `getBoundingClientRect`. Recorte a figura ao longo dessa borda e use a parte oculta do percurso para trocar o destino. Desative a captura de ponteiro. Interrompa a visita ao rolar, digitar, arrastar ou sair do quadro. O visitante precisa de geometria. Não passe a descrição ou o título da tarefa para o desenho.
5. Observe em [index.tsx](../../front/src/routes/index.tsx) onde uma mudança confirmada pode iniciar uma visita. Não use a animação para decidir se a escrita funcionou. Compare com o aviso em `role="status"` e a recuperação da posição. A preferência de movimento precisa funcionar mesmo com animações desligadas no sistema e sem armazenamento local disponível.
6. Nos [testes de interface](../../front/tests/browser/kanban.test.mjs), conte os comandos de preparação, mantenha o foco na primeira tarefa e espere a mudança de posição da figura. Confira foco e contagem novamente. Emule redução durante o percurso. Repita a verificação de contraste com o axe-core e a persistência de preferências em outra visita.

## Exercício de foco no Kanban

O responsável decidiu [reunir as ações do quadro no cabeçalho](../../DECISOES.md#ações-de-criação-no-kanban). Cada coluna já conhece a etapa da tarefa que a pessoa quer criar. O botão principal agora trabalha com o quadro inteiro.

1. Em [Workspace](../../front/src/routes/index.tsx), reutilize o formulário de coluna no botão vermelho. Retire o botão inferior e preserve **Adicionar tarefa** em cada etapa. Compare o limite em [model.ts](../../front/src/model.ts) com a validação de [Workspace.cs](../../back/src/UaiTatu.Core/Workspace.cs). A API continua responsável por aceitar ou recusar a gravação.
2. Crie a última coluna em um quadro mais largo que a janela. Se apenas fechar o diálogo, o foco voltará para o botão que o abriu. Anote o destino depois de confirmar a resposta do servidor. Em `focusColumnOnClose`, acompanhe como o diálogo e o seletor de colunas entregam o foco ao título. Cancele com Escape e compare o destino do foco e o total de gravações.
3. No [simulador HTTP](../../front/tests/browser/fixture.mjs), faça a API devolver a coluna criada com um ID próprio. Use **Adicionar tarefa** nela e compare o ID enviado. Com tarefas encerradas, reduza a largura a 320 px e confira os limites da faixa de ações. Diferencie a rolagem do Kanban da rolagem indevida da página.

## Verificar

```sh
docker compose -p uaitatu-ui-aula14 -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula14 -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'tema (light|dark)|o tatu atravessa|preferência de movimento|Nova coluna no cabeçalho|ações de coluna' kanban.test.mjs
docker compose -p uaitatu-ui-aula14 -f compose.ui.yaml down
```

**Solução comentada.** Os seis casos devem passar. Nos dois casos de coluna, cancelar preserva o botão e o histórico, criar revela a etapa, a tarefa seguinte vai para ela e um quadro com 30 colunas impede nova criação. Na [verificação geral](../../README.md#verificar-a-entrega), o [teste da identidade](../../scripts/test_identidade.py) também confere as partes dos vetores e o contraste de pelo menos 4,5 para 1 entre os pares de texto e fundo opaco selecionados. No cenário com duas colunas, os três comandos são criação, movimento e nova criação. O tatu muda de posição sem um quarto comando. O foco permanece no botão. As verificações de tema incluem o fechamento por Escape a partir do modo de visualização.

**Falha e recuperação.** Em uma cópia descartável, retire a exceção que fecha o editor quando um grupo de botões já consumiu Escape. Abra uma tarefa pelo teclado. O grupo tenta limpar a seleção e o diálogo permanece aberto. Restaure o tratamento no diálogo e confirme que Escape volta ao cartão. Preserve a proteção contra fechamento durante a gravação.

**Variação sem receita.** Deixe uma só coluna visível e role enquanto o tatu aparece. Quais condições evitam que a animação termine em um cartão fora da tela? Mostre o mesmo fluxo com redução local e com redução do sistema. Confira o [roteiro manual](../testes/interface.md) antes de concluir.

**Passagem adiante.** Leve as verificações de foco, texto e movimento para os estados das automações. Uma animação sozinha nunca confirma uma alteração no Git.
