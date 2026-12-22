# Revisão de temas, movimento e acessibilidade

O [guia visual](../../DESIGN.md) explica o que comunicar com cor, texto e movimento. Use somente a [demonstração local isolada](../../MANUTENCAO.md#teste-local-isolado). Os [testes dos vetores e da paleta](../../scripts/test_identidade.py) verificam a estrutura dos três SVGs e o contraste de pares opacos. A [suíte automática](../../front/tests/browser/kanban.test.mjs) usa outro ambiente, uma API fictícia e o Chromium do contêiner. O [teste de entrada com recusa](../../MANUTENCAO.md#ensaio-isolado-do-login) também dispensa conta real.

## Repetir no Docker

Execute na raiz do monorepo. A imagem compila o front e instala o Playwright e o axe-core a partir dos arquivos de versões. Refaça a construção após alterar os arquivos. A execução usa rede externa desabilitada.

```sh
docker compose -p uaitatu-ui-revisao -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-revisao -f compose.ui.yaml run --rm --no-deps ui
docker compose -p uaitatu-ui-revisao -f compose.ui.yaml down
```

Confira a saída do executor antes de encerrar. O resultado esperado é zero falhas e nenhuma exceção de página. Os testes de tema usam as regras automáticas WCAG A e AA selecionadas no código. Eles cobrem entrada, consulta de acesso, criação, Kanban, Lista, Prazos e Histórico em claro a 1360 pixels e escuro a 390 pixels. Também verificam retorno de foco, persistência, ausência de rolagem horizontal da página e a travessia do tatu com duas colunas visíveis. O quadro permite rolagem interna. A prova de 320 pixels inclui configurações, cores forçadas e redução local. Os cenários de arraste e revogação verificam os limites da interação.

**Em falha**, identifique o primeiro cenário e a ação anterior. Para o axe-core, leia o nome da regra, o seletor e o motivo. Reproduza com dados sintéticos na mesma largura. Confira o estilo calculado do elemento e dos fundos sobrepostos. Corrija o componente ou a cor compartilhada, reconstrua a imagem e repita os dois temas. Um resultado automático limpo ainda exige as verificações abaixo.

## Criar colunas e tarefas

Use uma demonstração isolada com escrita, dados descartáveis e várias colunas. A gravação cria commits no Git local da demonstração. Nunca use um workspace de cliente. O [Chromium](../../front/tests/browser/kanban.test.mjs) simula a API. Para a prova manual, repita também com teclado físico, toque e leitor de tela.

1. Em Kanban, confirme **Nova coluna** no cabeçalho e **Adicionar tarefa** em cada etapa. Role até o fim e confirme a ausência de outra ação sob o quadro. Em Lista e Prazos, use o menu **Ações do quadro**.
2. Com Tab e Enter, abra **Nova coluna**. O foco deve chegar a **Nome**. Cancele com Escape, confira o retorno ao botão e a ausência de commit. Depois crie uma etapa de teste. Aguarde a confirmação. No Kanban, confira se a coluna criada ficou visível e se o leitor anuncia o título. Crie uma tarefa a partir dela, recarregue e confira a posição e o histórico.
3. Repita em uma tela estreita com uma tarefa encerrada. Confira **Encerradas**, o seletor **Colunas** e a ação principal, sem rolagem lateral da página. A rolagem horizontal dentro do quadro é esperada. Verifique que os avisos deixam os cliques chegarem aos controles e que o foco segue visível. O teste simulado cobre o limite de 30 colunas e o modo somente leitura sem usar uma conta real.
4. Se a posição, a autorização ou o histórico divergir, interrompa a escrita e releia o quadro antes de repetir. Preserve o volume para investigar. Registre somente condições do teste e resultados. Ao terminar, encerre a instância de teste sem remover volumes existentes.

## Navegar sem barra horizontal

Use o quadro de seis colunas da demonstração isolada. Este ensaio é de leitura. Anote o zoom original e evite arrastar cartões ou pressionar setas no título de uma coluna, pois essas ações podem alterar o quadro.

1. Com a janela a 1920 px e zoom de 100%, confira que as seis colunas aparecem por inteiro e não há barra sob o Kanban. Confira também com zoom de 80%.
2. Estreite a janela até a última coluna sair de vista. Com o mouse, abra **Colunas**, escolha a última etapa e confira se o título fica visível e recebe foco. Com Tab, leve o foco à região **Quadro Kanban** e use as setas para navegar. O histórico deve ficar intacto.
3. Em uma tela de toque, deslize dentro do quadro. Em um computador com touchpad, repita o gesto nos dois sentidos. Confira que ainda é possível rolar a página verticalmente.
4. Se alguma etapa ficar inacessível, pare, restaure o zoom e a largura iniciais e registre a largura problemática. Use **Lista** para consultar as tarefas enquanto verifica a [medição do quadro](../../MANUTENCAO.md#navegação-horizontal-no-kanban). Ao concluir, restaure as preferências do navegador.

## Passeio do mascote

Use uma demonstração local isolada com tarefas fictícias em pelo menos duas colunas visíveis. Anote as preferências de movimento e a última revisão do histórico. O ensaio é de leitura. Use uma tela larga com movimento permitido para começar.

1. Recarregue o Kanban e mantenha as mãos fora dos controles. Observe a caminhada na serra, a pausa, o fechamento do casco, a rotação, o desaparecimento e a chegada ao alto de um cartão. Só pode haver um tatu animado. Confira nos dois temas se as patas tocam a borda e se os textos continuam legíveis.
2. Observe em cartões largos e estreitos se o tatu cruza o meio andando, chega ao canto oposto sem ultrapassar a borda, vira e descansa antes de se enrolar. Confira se a bola alcança a outra ponta antes de sumir. Quando rola para a direita, deve surgir à esquerda em uma coluna à direita. Agora o tatu caminha até a direita, descansa e rola de volta para a esquerda. Confira a chegada pela direita em uma coluna à esquerda. Em um quadro com apenas dois cartões, um em cada coluna, acompanhe uma ida e volta completa e o retorno à serra. Se não houver destino no sentido da saída, ele pode voltar à serra antes. O primeiro canto de cada passeio é aleatório.
3. Passe o ponteiro por tarefas e mude o foco. Essas ações não devem convocar o tatu. Abra o cartão enquanto ele está ali, feche sem salvar, role o quadro, mude de aba e volte. O editor continua operável, sem visitas sobre a janela e sem acúmulo de animações ao voltar. Confira o histórico.
4. Em celular físico, verifique que a visita fica na parte visível e não desloca o quadro. Se a serra estiver oculta, a pausa de retorno ocorre fora de vista. Ative a redução local e a do sistema separadamente. Com qualquer uma ativa, o tatu deve ficar parado na serra ou oculto. Com leitor de tela, confira que a figura não é anunciada.
5. Se houver desconforto, sobreposição, salto de foco ou mudança do histórico, pare. Ative **Reduzir movimento neste navegador** em **Repositório e acesso**, releia o quadro e registre apenas navegador, tema, largura e etapa. Restaure as preferências iniciais ao concluir, se confortável.

## Roteiro de pessoa ou agente

1. Anote navegador, dispositivo, largura, zoom e preferências iniciais. Use um perfil de teste e comece com o tema claro do sistema. Confira a assinatura vermelha e o símbolo na aba. Troque o tema pelo botão de sol ou lua, recarregue e abra outra aba. Repita em escuro. Verifique menus, dicas, seletores, campos de data, filtros ativos, editor, Markdown, histórico, avisos, erros e estados desabilitados. A abertura de diálogos e a prévia de arraste também devem usar a paleta ativa.
2. Com Tab, use **Ir para o conteúdo**, abra **Quadros** e retorne com Escape. Percorra as visualizações com as setas e acione **Buscar tarefas** com Ctrl+K ou Command+K. Confirme que o foco está visível e que um resultado filtrado pode ser aberto sem mouse. Confira um termo sem resultado e recupere as tarefas com **Limpar busca e filtros**.
3. Abra uma tarefa existente. Em **Visualizar**, pressione Escape. Espere o foco no cartão que abriu a janela. Repita a partir do modo de edição, sem rascunho importante. Abra uma lista de opções no editor. O primeiro Escape fecha a lista e preserva o editor. Em tela estreita, confira **Descrição** e **Detalhes**. Compare **Mover tarefa** com o arraste. Confira a nova posição, o histórico e a releitura em dados descartáveis.
4. Faça o [ensaio do mascote](#passeio-do-mascote) e confira também a troca para Lista e Prazos. As visitas aos cartões devem cessar.
5. Em **Git local → Repositório e acesso** ou **GitHub → Repositório e acesso**, marque **Reduzir movimento neste navegador**. Reabra o quadro. A paisagem fica estática e as tarefas continuam operáveis. Desmarque e ative a redução de movimento do sistema. Repita inclusive na entrada. O sistema tem precedência. Confira que os avisos de salvamento e recusa continuam compreensíveis sem animação.
6. Com leitor de tela real, percorra títulos, regiões de coluna, botões, prioridade, responsável, contagem e detalhes. Confira que o leitor anuncia as mudanças e mensagens de erro, ignora a decoração e preserva o contexto ao fechar o diálogo. Registre combinações de navegador e leitor, por exemplo Firefox com NVDA ou Safari com VoiceOver. Evite publicar transcrições com conteúdo privado.
7. Verifique em tela física de baixo contraste, em tons de cinza e em alto contraste do sistema. Mesmo sem distinguir tons, confira etapas por nome, prioridades por texto, seleção, contagens, erros e foco. Aumente o zoom para 200% e 400% em uma janela de 1280 pixels. Procure conteúdo cortado, botões inacessíveis e sobreposição. Em celular real, teste giro, teclado virtual e rolagem lateral. Use **Colunas** para saltar até o destino sem arrastar.
8. Em uma janela de 1366 × 550, salve uma tarefa fictícia e abra outra enquanto a confirmação anterior aparece. Confira que o botão **Criar tarefa** fica visível e aceita um único clique. Releia o quadro e conte duas tarefas. Repita com teclado e tema escuro em outro quadro. Se houver dúvida sobre a gravação, atualize antes de tentar de novo.
9. Restaure as preferências do perfil, encerre o Compose de teste e registre apenas o cenário, ambiente, resultado e barreiras. Deixe casos sem equipamento ou sem observador identificados como pendentes.

Para interpretar limites, consulte [contraste](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [cor](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), [foco](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) e [animação por interação](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).
