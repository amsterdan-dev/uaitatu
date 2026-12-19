# Aula 23 — A tarefa ganhou número. Quem aprovou o vínculo?

Ana administra os dados e também pode administrar o código. Bruno administra apenas o código. Como demonstrar que o histórico foi preservado e que as duas pessoas realmente participaram?

Parta da [aula 19](19-duas-instalacoes.md), com uma cópia legada, um projeto privado fictício e o verificador local. A prática automática não precisa de conta.

1. Em [Migration](../../back/src/UaiTatu.Infrastructure/Migration.cs) gere um plano para uma tarefa. Desenhe a árvore antes e depois. A única adição deve ser o índice. Confira por que trocar a revisão invalida a aprovação.
2. No [verificador](../../scripts/verificar_vinculos.py) compare as etapas `legado`, `intacto`, `numerado`, `antes` e `depois`. Construa duas bases distintas. Exija um pai por operação e a mesma conta na autoria. Compare também o modo dos arquivos e os apontamentos do projeto de código.
3. Em [ProjectLinkTests](../../back/tests/UaiTatu.Tests/ProjectLinkTests.cs), simule duas sessões. Compare a chave opaca nas duas telas. Retire a administração antes de ativar e preveja o resultado. Faça o mesmo depois da ativação e tente revogar com a sessão antiga.
4. Execute `python3 -B -m unittest discover -s scripts -p 'test_verificar_vinculos.py'` e a [regressão Docker](../../README.md#verificar-a-entrega). Mude a sigla fictícia e o modo do cartão separadamente no teste do verificador. Cada divergência deve impedir a confirmação.

**Resultado observável.** Adiar não altera referências. O primeiro commit cria o índice e o segundo adiciona a configuração. O aprovador que perdeu acesso não consegue consultar o par. A administração restante pode revogá-lo. A mesma árvore final com autor incorreto reprova.

Compare a [prova local e a variante real](../../MANUTENCAO.md#duas-administrações-e-migração-real). Para executar a segunda, siga o [manual de autorização e limpeza](../testes/vinculos.md#numeração-e-duas-contas-reais). Leve o par de aprovações simuladas para a [aula 24](24-recuperar-eventos.md).
