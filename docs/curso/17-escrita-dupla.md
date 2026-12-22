# Aula 17 — Quem moveu o cartão de outra pessoa?

**Reprodução atual.** Com a [aula 38](38-quadros.md), um quadro novo começa com três colunas e mantém a numeração no Git mesmo que a referência esteja oculta na tela. Para a primeira escrita, use o [manual da organização](../testes/escrita-organizacao.md). Para a escrita com duas pessoas, prepare antes a coluna de revisão conforme o [manual em dupla](../testes/escrita-dupla.md). Os resultados históricos abaixo usam a configuração da época.

**Desafio.** Bia cria FIN-2. Ana move o cartão e cria FIN-3. Bia retira o acesso de Ana e move FIN-3. Se o quadro final estiver correto, como provar quem fez cada operação e se FIN-1 permaneceu intacto durante todo o ensaio?

Parta do laboratório fictício da [aula 16](16-escrita-organizacao.md) e da separação entre sessão e permissão da [aula 8](08-revogacao.md). Use a implementação de 18/12/2026, Docker Compose e Python 3.9+. A prática abaixo funciona sem contas reais.

## Reconstrução

1. Em [IndividualWorkspaceTests](../../back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs) ative o quadro com Bia. Em outro cliente entre como Ana com escrita. Preveja a resposta ao enviar a prova de leitura de Bia no pedido de Ana. Depois faça Ana reler o quadro e mover o cartão. Em [GitHubLoginTests](../../back/tests/UaiTatu.Tests/GitHubLoginTests.cs), confira qual credencial fictícia enviou a mutação e compare com o corpo da mensagem privada. A prova de leitura de outra sessão deve ser recusada.
2. No [simulador HTTP](../../front/tests/browser/fixture.mjs), mantenha o quadro compartilhado e inclua a identidade na prova simulada. Registre a sequência de contas que enviaram comandos. No [teste de interface](../../front/tests/browser/kanban.test.mjs) use dois contextos, alterne as ações e retire o acesso de Ana antes do último movimento. A tela de Ana deve perder os dois cartões. Bia atualiza, move o segundo e reabre. Para isolar a troca de contas, o simulador usa duas colunas e cartões sem número.
3. No [verificador](../../scripts/verificar_escrita_dupla.py), retome a conferência de FIN-1 e do manifesto. Caminhe pelos pais dos quatro commits até a revisão guardada. Compare o ID de autoria fornecido pelo GitHub e o login que o UaiTatu acrescentou à mensagem privada. O título sozinho não comprova autoria.
4. Leia as árvores em ordem cronológica. Em cada criação aceite só um novo Markdown e a extensão correspondente do índice. No movimento transfira a entrada esperada para a outra pasta e compare o mapa inteiro de caminhos, modos e identificadores de conteúdo. Essa comparação detecta até uma alteração que seria desfeita no commit seguinte.

## Prática isolada

Na raiz, execute os [casos do verificador](../../scripts/test_verificar_escrita_dupla.py), o filtro de operações individuais e o caso de navegador.

```sh
(
  set -e
  python3 -B -m unittest discover -s scripts -p 'test_verificar_escrita_dupla.py'
  export COMPOSE_PROJECT_NAME="uaitatu-dupla-$(date +%s)"
  docker compose build back
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~GitHubLoginTests.Individual'
  docker compose down
  docker compose -f compose.ui.yaml build ui
  docker compose -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'escrita em dupla' kanban.test.mjs
)
```

**Resultado.** Espere seis casos em Python (cinco na versão original), 27 no filtro .NET e um no Chromium nesta revisão. Localize a sequência Bia, Ana, Ana, Bia. Nos testes do verificador, compare as contagens 8, 9, 9, 10 e 10 da base original. Na variante com **Aguardando merge**, some um marcador em cada etapa. A numeração só avança nas criações.

**Falha e recuperação.** No teste de autoria mantenha a mensagem de Ana e substitua só o ID de autoria pelo de Bia. Identifique a recusa antes de ler a árvore. Restaure o dado fictício e repita. Na variação, mantenha os dois autores corretos e altere temporariamente o conteúdo de FIN-1. Qual comparação detecta a alteração que desaparece da ponta?

**Conclusão.** Explique por que o acesso de Ana pode terminar sem apagar a contribuição dela. Compare os dois contextos simulados com o [ensaio sequencial no Chrome](../../MANUTENCAO.md#escrita-em-dupla-na-organização). Para repetir o teste externo, use apenas o [manual autorizado](../testes/escrita-dupla.md). Para completar o ensaio, retome a [prática de revogação do backup](10-backup.md#prática--perder-apenas-a-administração) e investigue o que acontece quando a pessoa perde a administração durante a geração do arquivo.
