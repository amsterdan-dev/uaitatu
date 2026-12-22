# Aula 39 — O que o GitHub Actions precisa conhecer?

**Desafio.** Um colega quer conferir uma mudança no Kanban sem acesso ao laboratório. Ele consegue testar a persistência de uma tabela? O que precisa estar disponível para isso?

## Ponto de partida

Retome o [ensaio da aula 38](38-quadros.md). O navegador faz uma mudança, o servidor grava em Git e o teste relê o resultado. A mesma prova pode rodar em uma máquina descartável do GitHub. O código e os exemplos fictícios vêm do repositório público. O Git de teste nasce dentro de um contêiner. O par privado fica reservado a operações reais das Apps.

Uma execução de integração contínua reúne verificações repetíveis. Um evento inicia o fluxo, cada trabalho recebe uma máquina e cada etapa executa uma ação ou um comando. O GitHub informa o resultado junto à revisão. Isso permite revisar uma contribuição mesmo com o site desligado.

## Reconstrua o fluxo

1. Comece pelos [comandos da raiz](../../README.md#verificar-a-entrega). Rode os testes Python e confirme os links dos manuais. Depois execute a solução .NET, a tipagem e o build. Acompanhe onde Docker obtém as versões fixadas do projeto.
2. Leia [verificar.yml](../../.github/workflows/verificar.yml). Localize `push`, `pull_request` e `workflow_dispatch`. O primeiro observa a `main`, o segundo recebe propostas para ela e o terceiro permite execução manual. A regra `concurrency` evita manter duas execuções desatualizadas para a mesma referência.
3. Reproduza o primeiro trabalho com `contents: read` e a ação oficial de checkout fixada por revisão, sem guardar credenciais no clone. Execute os testes em contêineres isolados após construir as imagens. Mantenha as chaves das Apps, os arquivos de ambiente e as cópias privadas fora do repositório.
4. No segundo trabalho, execute o [Chromium com API simulada](../../compose.ui.yaml). Depois use o [complemento de Git local](../../compose.quadros.yaml) e devolva o código de saída do serviço `ui`. Observe por que a limpeza tem `if: always()`. O ambiente de teste precisa ser encerrado mesmo se uma asserção falhar.
5. Em [Actions](https://github.com/caranguejo-mg/notegit/actions/workflows/verificar.yml), localize o commit que está estudando. Identifique a parte que usa dados simulados e a que realmente lê o Git. Confira também o [roteiro de recuperação](../testes/publicacao-codigo.md#recuperar-uma-prova-antiga).

## Prática sem enviar alterações

Em uma cópia de estudo, troque temporariamente `persist-credentials: false` por `persist-credentials: true` em apenas um checkout. Antes de executar, preveja o resultado.

```sh
python3 -B -m unittest discover -s scripts -p 'test_publicacao_codigo.py'
```

**Resultado esperado.** O teste da integração contínua detecta que há mais ações de checkout do que instruções para descartar a credencial. Desfaça somente essa edição e repita o comando. Com um clone Git, os três casos devem passar. Não envie a alteração de treino. O teste reconhece padrões conhecidos e precisa ser acompanhado por revisão humana.

**Variação.** Compare uma cópia Git e as configurações de um repositório hospedado. Explique por que restaurar as branches e tags não reinstala uma GitHub App. A etapa seguinte de operação continua sendo a [validação na VPS](37-vps.md). O fluxo público não faz deploy.
