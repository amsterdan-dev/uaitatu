# Aula 14 — O tatu pode passear sem mexer no quadro?

**Desafio.** Bia quer distinguir colunas em uma tela ruim. Rui navega pelo teclado e prefere reduzir movimento. Faça o tatu surgir em um cartão e reaparecer em outro sem trocar a tarefa selecionada. Antes de programar, preveja como demonstrar que o efeito nunca altera arquivos nem captura o foco.

**Partida.** Retome a [aula 13](13-pr-obrigatorio.md), o simulador com dois destinos e os testes de edição e leitura. Use os [desenhos fornecidos](../../DESIGN.md#marca-e-ilustração), Solid, Kobalte, Motion e Docker Compose. O formato dos dados permanece igual.

## Construção

1. Abra o [símbolo](../../front/public/uaitatu.svg) e a [assinatura](../../front/public/uaitatu-assinatura.svg) em um navegador. Observe os contornos fechados e os vazios da figura. Guarde o símbolo em uma cor e aplique a cor do tema à máscara da marca. Dê nome acessível a uma única assinatura. Deixe a ilustração fora da árvore de acessibilidade.
2. No [CSS](../../front/src/style.css), comece pelo fundo, superfície, tinta, texto auxiliar, ação e foco. Troque os valores em `data-kb-theme`. Use o tom escolhido da coluna também nas demais visualizações. Desligue mentalmente a cor e confira se restam o nome da etapa, o ícone e a quantidade. Antes de testar, preveja por que um tom que funciona sobre branco pode falhar em cinza escuro.
3. No [desenho articulado](../../front/src/tatu.svg), separe cabeça, casco, quatro patas e cauda. Em [rig](../../front/src/mascot.ts), use uma mesma fase para o passo das patas opostas, a elevação e a rotação da cabeça. Os eixos usam as coordenadas do SVG. O deslocamento do corpo inteiro usa pixels da página.
4. Para entender a versão anterior, imagine que `cardVisitor` espera 420 ms de ponteiro parado ou foco. A visita também podia ocorrer após salvar um movimento. Na [nova decisão](../../DECISOES.md#passeio-do-mascote), remova esses gatilhos e a segunda cópia do desenho. Em [Serra](../../front/src/Tatu.tsx), monte um único elemento decorativo, com uma pose aberta e outra enrolada. Em [Workspace](../../front/src/routes/index.tsx), informe o quadro à paisagem apenas no Kanban. Uma gravação continua tendo seu aviso em `role="status"`.
5. No [controle do passeio](../../front/src/mascot.ts), escreva em papel a sequência caminhada, pausa, fechamento, giro, desaparecimento e abertura. Use o Motion para interpolar cada gesto. Durante a pausa basta um temporizador. Em `place`, transfira o mesmo elemento para o suporte do cartão. Mantenha-o fora do botão, sem foco e sem eventos de ponteiro. A geometria basta para escolher o destino.
6. Desligue a animação com a preferência do navegador e com a do sistema. Em `onCleanup`, acompanhe o cancelamento do quadro de animação, do temporizador e dos ouvintes. Compare o total de gravações antes e depois. Confira o contraste com o axe-core e a persistência de preferências ao reabrir a página.

## Exercício de percurso

Desenhe três colunas A, B e C da esquerda para a direita. Ponha dois cartões em A e um em cada uma das demais. Ao sair da serra, `nextStop` sorteia entre cartões. A tem duas chances em quatro. Em outro sorteio, um valor menor que 0,5 escolhe o canto esquerdo. Exatamente 0,5 já escolhe o direito.

1. Faça o tatu surgir à direita do cartão de B. Em `stroll`, veja como o dobro da distância entre os centros do cartão e do tatu leva a figura ao canto oposto. Para um cartão de 300 px, um tatu de 40 px e margens de 2 px, a caminhada tem 256 px. Ele para à esquerda. Qual é o único destino possível se C estiver visível? O que acontece se C sair da tela? Confira as coordenadas de cada coluna com `getBoundingClientRect`.
2. Se a bola de raio 10 px percorre 30 px para a direita, ela gira 3 radianos. Para a esquerda, o ângulo é −3. Em `depart`, acompanhe o sinal no deslocamento e na rotação. Mude o raio em uma cópia de estudo e observe como o número de voltas muda para o mesmo caminho.
3. Nos [testes do navegador](../../front/tests/browser/kanban.test.mjs), veja como `page.clock` avança até a pose esperada. Os valores 0,4999 e 0,5 exercitam a fronteira nos dois sentidos. O teste aguarda a mudança real de preferência do navegador antes de avançar o relógio novamente.
4. Retire A do exemplo. Se o tatu descansou à esquerda em B, rola até a ponta direita. Qual canto de C mantém o movimento para a direita quando ele surge? Em `nextStop`, compare `from.side` com o canto de repouso que `stroll` define ao terminar a caminhada. Acompanhe o retorno até B e veja quando `departed` é limpo.

## Exercício de foco no Kanban

O responsável decidiu [reunir as ações do quadro no cabeçalho](../../DECISOES.md#ações-de-criação-no-kanban). Cada coluna já conhece a etapa da tarefa que a pessoa quer criar. O botão principal agora trabalha com o quadro inteiro.

1. Em [Workspace](../../front/src/routes/index.tsx), reutilize o formulário de coluna no botão vermelho. Retire o botão inferior e preserve **Adicionar tarefa** em cada etapa. Compare o limite em [model.ts](../../front/src/model.ts) com a validação de [Workspace.cs](../../back/src/UaiTatu.Core/Workspace.cs). A API continua responsável por aceitar ou recusar a gravação.
2. Crie a última coluna em um quadro mais largo que a janela. Se apenas fechar o diálogo, o foco voltará para o botão que o abriu. Anote o destino depois de confirmar a resposta do servidor. Em `focusColumnOnClose`, acompanhe como o diálogo e o seletor de colunas entregam o foco ao título. Cancele com Escape e compare o destino do foco e o total de gravações.
3. No [simulador HTTP](../../front/tests/browser/fixture.mjs), faça a API devolver a coluna criada com um ID próprio. Use **Adicionar tarefa** nela e compare o ID enviado. Com tarefas encerradas, reduza a largura a 320 px e confira os limites da faixa de ações. Diferencie a rolagem do Kanban da rolagem indevida da página.
4. Compare `scrollWidth` (largura do conteúdo) com `clientWidth` (espaço visível) em `.kanban`. Na tela de 1920 px, passe de seis para sete colunas no simulador. A janela permanece igual, mas agora o seletor **Colunas** precisa aparecer. Em `mountBoard`, observe por que o Solid acompanha a quantidade de colunas além de observar o tamanho com `ResizeObserver`. Confira que ocultar a barra no CSS preserva o deslocamento com as setas.

## Verificar

```sh
docker compose -p uaitatu-ui-aula14 -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula14 -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'tema (light|dark)|mascote|preferência de movimento|Nova coluna no cabeçalho|ações de coluna|Kanban sem barra horizontal' kanban.test.mjs
docker compose -p uaitatu-ui-aula14 -f compose.ui.yaml down
```

**Solução comentada.** Os dez casos devem passar. Depois de descansar à esquerda de B, o tatu rola para a direita e entra pela esquerda de C. Sem A, ele volta pela direita de B e completa o passeio na serra. Se C já estiver fora de vista na primeira partida, ele volta direto à serra. O seletor permite chegar à sétima coluna sem gravar. Nos casos de criação, cancelar preserva o botão e o histórico, criar revela a etapa, a tarefa seguinte vai para ela e um quadro com 30 colunas impede nova criação. Na [verificação geral](../../README.md#verificar-a-entrega), o [teste da identidade](../../scripts/test_identidade.py) também confere as partes dos vetores e o contraste de pelo menos 4,5 para 1 entre os pares de texto e fundo opaco selecionados. No cenário com duas colunas, os três comandos são criação, movimento e nova criação. O tatu muda de posição sem um quarto comando. O foco permanece no cartão escolhido pelo teste. As verificações de tema incluem o fechamento por Escape a partir do modo de visualização.

**Falha e recuperação.** Em uma cópia descartável, retire a exceção que fecha o editor quando um grupo de botões já consumiu Escape. Abra uma tarefa pelo teclado. O grupo tenta limpar a seleção e o diálogo permanece aberto. Restaure o tratamento no diálogo e confirme que Escape volta ao cartão. Preserve a proteção contra fechamento durante a gravação.

**Variação sem receita.** Deixe uma só coluna visível e role enquanto o tatu aparece. Quais condições evitam que a animação termine em um cartão fora da tela? Mostre o mesmo fluxo com redução local e com redução do sistema. Confira o [roteiro manual](../testes/interface.md) antes de concluir.

**Passagem adiante.** Leve as verificações de foco, texto e movimento para os estados das automações. Uma animação sozinha nunca confirma uma alteração no Git.
