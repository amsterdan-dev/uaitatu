# Aula 41 — A suíte ficou mais rápida ou perdeu um teste?

**Desafio.** Você recebeu dois relatórios com 75 aprovações cada. Um deles executou o login duas vezes e deixou de testar uma revogação. Como descobrir o erro antes de anunciar o ganho?

## Ponto de partida

Retome a [aula 40](40-actions.md) e a [revisão anterior](https://github.com/caranguejo-mg/uaitatu/tree/ac2650eae35a3976d7987ae7b8942a50b35a9e4d). Use Git, Python 3.10 ou superior e Docker com Buildx e Compose. O exercício usa dados fictícios. Dispensa conta GitHub, serviço publicado e migração de dados.

A [execução de referência](https://github.com/caranguejo-mg/uaitatu/actions/runs/51095784886) levou 365 segundos. Só a etapa do navegador simulado consumiu 239 segundos, incluindo a construção da imagem. O Node mediu 198,63 segundos de testes. Por que não devemos somar os dois tempos? O tempo do Node está dentro do tempo da etapa.

## Reconstruir a mudança

1. Abra o [Dockerfile](../../front/Dockerfile). Parta de `development` e produza `.output` uma vez em `publish`. Faça `browser` e `release` copiarem essa saída. Mantenha as dependências de Playwright e axe-core apenas na imagem de testes. Aponte o [Compose](../../compose.ui.yaml) para `browser`.
2. No [teste](../../front/tests/browser/kanban.test.mjs), mova a inicialização do servidor para a primeira utilização e o encerramento para o fim do grupo. Preserve no início de cada caso a conferência do HTML, o novo perfil do navegador e uma nova [API fictícia](../../front/tests/browser/fixture.mjs). Termine conexões e feche o perfil após o caso. Preveja o que aconteceria se a conta de um teste continuasse conectada no próximo.
3. Substitua a espera por silêncio na rede pelo botão habilitado após o carregamento do JavaScript. Na prova que bloqueia os scripts, espere o carregamento do documento e confira o botão desabilitado. Para o backup, observe o início da operação e o cancelamento da requisição ao sair. Preserve as janelas de observação que comprovam ausência de movimento do mascote.
4. Numere os casos a partir de zero quando forem registrados. O [grupo A](../../front/tests/browser/grupo-a.mjs) recebe índices pares e o [grupo B](../../front/tests/browser/grupo-b.mjs), ímpares. Em série, registre todos. O [Node](../../front/tests/browser/package.json) inicia dois processos na mesma máquina. Qual grupo recebe o 75º teste? Seu índice é 74, então fica no A.
5. No [Bake](../../docker-bake.hcl), combine os destinos de desenvolvimento, auditoria, API e navegador. Mantenha separados os caches do back e do front. No [workflow](../../.github/workflows/verificar.yml), carregue as imagens localmente e execute os testes a cada seleção. O cache economiza preparação. Uma nova vulnerabilidade pode aparecer sem mudança no código, então repita a consulta do NuGet. Reserve a escrita do cache aos envios para a branch principal.

## Provar que nada sumiu

Siga o [manual de medição](../testes/actions.md#medir-a-suíte-completa). Antes de comparar os tempos, confira cada nome nos três relatórios. Para reproduzir o erro do desafio, use o teste que altera só uma cópia em memória.

```sh
python3 -B -m unittest discover -s scripts -p 'test_comparar_interface.py'
```

No [teste de regressão](../../scripts/test_comparar_interface.py), substitua mentalmente `Login` por um segundo `Tema claro (360px)`. O [comparador](../../scripts/comparar_interface.py) recusa o relatório porque o conjunto contém menos nomes distintos que o total. Se trocarmos por `Sair`, os totais continuam iguais, mas os conjuntos diferem. Não há arquivo de trabalho a recuperar. Diante de uma diferença real, corrija a distribuição ou restaure a versão anterior e repita a comparação. Confira também que as mesmas verificações continuam em cada cenário.

**Variação.** Calcule o tempo economizado com os registros da [manutenção](../../MANUTENCAO.md#tempo-da-suíte-completa). Divida a diferença de segundos pelo tempo original. Depois arredonde cada trabalho para cima em minutos. Explique por que a porcentagem de tempo economizado pode diferir da economia de minutos. Para concluir, mostre quais etapas voltam a rodar mesmo com cache e como voltar à execução em série. Encerre os testes conforme o manual. Nenhum túnel ou serviço externo precisa ficar ativo.

## Conferir a resposta

Na medição de 22/12/2026, o tempo do trabalho caiu de 365 para 207 segundos com cache preenchido. A diferença foi de 158 segundos. Divida 158 por 365 para obter 43,3%. Arredondando cada duração para cima, os sete minutos viram quatro. São três minutos equivalentes a menos naquela execução.

Agora examine a [primeira gravação](https://github.com/caranguejo-mg/uaitatu/actions/runs/51103862190). Foram 395 segundos, que ainda arredondam para sete minutos. O navegador ficou mais rápido, mas guardar as camadas custou tempo. A [prova seguinte](https://github.com/caranguejo-mg/uaitatu/actions/runs/51105047230) leu o cache sem gravá-lo. Somar as duas dá onze minutos equivalentes. Duas execuções iguais à referência dariam catorze. Esse exercício explica a diferença entre o custo de preencher o cache e o de reutilizá-lo. Use os tempos observados na sua revisão para planejar o próximo mês.

Na [aula 42](42-franquia-actions.md), inclua as execuções curtas na conta e descubra quantas suítes completas ainda cabem no mês.
