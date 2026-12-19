# Aula 7 — Como provar que o cartão foi salvo uma única vez?

**Desafio.** Bia cria uma tarefa em **A fazer** e a move para **Concluído**. A tela mostra a nova posição e a conexão cai. Antes de repetir o clique, como distinguir uma animação local de uma gravação confirmada? Preveja quantos comandos, commits e arquivos novos devem existir. O que deve acontecer se Bia perder o acesso antes do movimento?

**Ponto de partida.** Use a [aula 6](06-kanban-individual.md), o front compilável, a API individual e o contrato de [leitura e comandos](../decisoes/0002-monorepo-dotnet.md). O exemplo tem um quadro sem índice de numeração, com duas colunas vazias. A prática usa Docker Compose e Python 3 na raiz do aplicativo. A compilação baixa dependências. Os exercícios dispensam conta e credenciais.

## Construir a prova

1. Leia [o editor e o envio dos comandos](../../front/src/routes/index.tsx). Faça uma lista dos controles pelos nomes que a pessoa vê. A tela pode mudar antes da resposta. Para provar persistência, planeje sair do quadro e abri-lo de novo.
2. Parta do [contrato HTTP](../decisoes/0002-monorepo-dotnet.md). Em [fixture.mjs](../../front/tests/browser/fixture.mjs), monte uma conta fictícia, uma instalação e um destino ativo. Guarde as duas colunas em memória no servidor. A cada comando, confira a revisão e o vínculo da leitura. Devolva outros valores para a operação seguinte. Isso detecta se a interface reutilizar a primeira leitura.
3. Separe as dependências do [navegador](../../front/tests/browser/package.json) das do aplicativo. No [Dockerfile](../../front/tests/browser/Dockerfile), compile o front e copie a saída para a imagem que contém o Chromium da mesma versão do Playwright. O [Compose próprio](../../compose.ui.yaml) permite comunicação em loopback sem acesso externo durante a execução.
4. Em [kanban.test.mjs](../../front/tests/browser/kanban.test.mjs), abra a conta, confira o destino, crie o cartão e observe o identificador enviado. Mova pelo diálogo e confira se o segundo comando usa o mesmo identificador. Reabra o quadro e conte o título em cada coluna. Repita em largura de 390 pixels e cancele uma criação antes de salvar.
5. No [verificador](../../scripts/verificar_escrita.py), separe a revisão de partida das duas seguintes. Compare cada árvore completa com a inicial. Um commit aponta para a versão do projeto e seu histórico. O hash de um arquivo identifica seus bytes. Uma mudança de pasta pode preservar esse hash. O modo do arquivo precisa de comparação própria.

## Executar e interpretar

```sh
docker compose -p uaitatu-ui-aula -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula -f compose.ui.yaml run --rm --no-deps ui
python3 -B -m unittest discover -s scripts -p 'test_*.py'
```

**Referência de 18/12/2026.** Inicialmente cinco casos no Chromium e sete no Python, incluindo seis do verificador e um dos links da documentação. No caminho feliz, espere dois comandos, criação e movimento, zero ocorrências na origem e uma no destino. O cancelamento não envia comando. A proteção esconde os controles de escrita, a recusa ao mover limpa o quadro e a saída em outra janela encerra a exibição. Compare com o [teste C#](../../back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs) que verifica a autorização no servidor. A prova de interface sozinha não garante essa autorização.

No histórico fictício há dois commits além da base e um único arquivo adicional ao final. Se a origem ainda guardar uma cópia, o [teste de preservação](../../scripts/test_verificar_escrita.py) precisa reprovar esse histórico. Em uma coluna ocupada, a ordem no cabeçalho pode mudar. Em um workspace numerado, a criação afeta também o índice. Explique por que os critérios deste exercício precisam mudar nesses dois casos.

## Falha, recuperação e variação

Em uma cópia descartável do simulador, troque a retirada do primeiro cartão com `shift()` por uma leitura com `[0]`. Preveja o efeito. Recompile e rode a suíte. A origem ainda contém uma cópia e a contagem falha. Restaure a retirada, reconstrua e confirme os cinco casos originais e os dois acrescentados na aula seguinte. Cada teste inicia um servidor e um contexto novos. O contêiner termina ao final da execução.

**Variação sem receita.** Faça a revisão mudar entre a leitura e o envio. Como distinguir um conflito com leitura permitida de uma recusa de acesso? Mostre o que pode continuar visível e prove que o navegador não enviou outro comando sozinho.

**Passagem adiante.** Para comparar com o provedor, siga apenas em ambiente autorizado o [manual de escrita individual](../testes/escrita-individual.md). O registro real compara os pais dos commits e o identificador do conteúdo após a releitura. Se a resposta se perder, consulte o histórico antes de agir. Na [aula 8](08-revogacao.md), reutilize os testes de sessão com dois participantes e investigue a revogação entre operações.
