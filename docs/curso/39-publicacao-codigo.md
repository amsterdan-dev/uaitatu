# Aula 39 — O que o GitHub Actions precisa conhecer?

**Desafio.** Um colega quer conferir uma mudança no Kanban sem acesso ao laboratório. Ele consegue testar a persistência de uma tabela? O que precisa estar disponível para isso?

## Ponto de partida

Retome o [ensaio da aula 38](38-quadros.md). O navegador faz uma mudança, o servidor grava em Git e o teste relê o resultado. A mesma prova pode rodar em uma máquina descartável do GitHub. O código e os exemplos fictícios vêm do repositório do aplicativo. O Git de teste nasce dentro de um contêiner. O par privado fica reservado a operações reais das Apps.

Uma execução de integração contínua reúne verificações repetíveis. Um evento inicia o fluxo, cada trabalho recebe uma máquina e cada etapa executa uma ação ou um comando. O GitHub informa o resultado junto à revisão. Isso permite revisar uma contribuição mesmo com o site desligado.

## Reconstrua o fluxo

1. Comece pelos [comandos da raiz](../../README.md#verificar-a-entrega). Rode os testes Python e confirme os links dos manuais. Depois execute a solução .NET, a tipagem e o build. Acompanhe onde Docker obtém as versões fixadas do projeto.
2. Leia a [versão original em dois trabalhos](https://github.com/caranguejo-mg/uaitatu/blob/219f4d5428ba5a4fd8a5b1ba4cb04636bd26ca89/.github/workflows/verificar.yml). A [aula 40](40-actions.md) ensina a evolução para o [fluxo seletivo atual](../../.github/workflows/verificar.yml). Localize `push`, `pull_request` e `workflow_dispatch`. O primeiro observa a `main`, o segundo recebe propostas para ela e o terceiro permite execução manual. A regra `concurrency` evita manter duas execuções desatualizadas para a mesma referência.
3. Reproduza o primeiro trabalho com `contents: read` e a ação oficial de checkout fixada por revisão, sem guardar credenciais no clone. Execute os testes em contêineres isolados após construir as imagens. Mantenha as chaves das Apps, os arquivos de ambiente e as cópias privadas fora do repositório.
4. No segundo trabalho, execute o [Chromium com API simulada](../../compose.ui.yaml). Depois use o [complemento de Git local](../../compose.quadros.yaml) e devolva o código de saída do serviço `ui`. Observe por que a limpeza tem `if: always()`. O ambiente de teste precisa ser encerrado mesmo se uma asserção falhar.
5. Em [Actions](https://github.com/caranguejo-mg/uaitatu/actions/workflows/verificar.yml), localize o commit que está estudando. Na versão seletiva, leia primeiro o resumo e procure as etapas do Chromium em uma execução completa. Identifique a parte que usa dados simulados e a que realmente lê o Git. Confira também o [roteiro de recuperação](../testes/publicacao-codigo.md#recuperar-uma-prova-antiga).

## Por que uma compilação passa aqui e falha no GitHub?

Na primeira execução, o teste de navegador com dados simulados passou. A API e o teste com Git local pararam durante a restauração das dependências. Eles têm uma etapa em comum. Procure `dotnet restore --locked-mode` no [Dockerfile do back](../../back/Dockerfile). O Docker pode reutilizar o resultado dessa etapa na máquina de desenvolvimento. Em uma máquina nova, o NuGet consulta os avisos de segurança durante a restauração. Uma versão fixada pode receber um aviso depois de ter sido instalada.

O erro `NU1903` apontava para YamlDotNet, usado na leitura de YAML. A [versão central](../../back/Directory.Packages.props) passou para 18.1.2. Compare o número com `resolved` no [arquivo de bloqueio da infraestrutura](../../back/src/UaiTatu.Infrastructure/packages.lock.json). Siga o [ensaio sem cache](../testes/publicacao-codigo.md#reproduzir-uma-falha-de-restauração-do-nuget) e encontre a etapa de restauração na saída. Ela deve ser executada novamente e passar com a auditoria ativa. Não instale a versão antiga para reproduzir o alerta.

## Quando o erro aparece só por um instante

Na [primeira execução pública](https://github.com/caranguejo-mg/uaitatu/actions/runs/51085215844), abra o trabalho do Chromium e procure `tabela em tela estreita`. A auditoria com axe mediu contraste de 4,06 para 1 no texto de ajuda. Repetir a mesma leitura depois da abertura podia dar um resultado diferente. O fundo escuro atrás da janela aparecia durante a animação.

Em [enterSurface](../../front/src/Tatu.tsx), localize o deslocamento de 7 px. Em [kanban.test.mjs](../../front/tests/browser/kanban.test.mjs), encontre `getKeyframes()`. A prova verifica que há movimento e que todos os quadros mantêm a superfície opaca. Execute os [testes do quadro](../testes/quadros.md#provas-automáticas) e confira o resultado dos dois temas. Assim a reprodução independe de acertar um instante de uma animação de 220 ms.

Compare com a [execução após a correção](https://github.com/caranguejo-mg/uaitatu/actions/runs/51086809569). Procure o teste de contraste entre os 75 casos da interface simulada. Em seguida, localize a etapa que criou um repositório Git descartável. Na execução anterior essa etapa havia sido pulada. A aprovação do teste simulado permite executar a prova de gravação e releitura. Se o GitHub pedir login para abrir os registros, use sua própria conta ou reproduza os comandos localmente.

## Prática sem enviar alterações

Em uma cópia de estudo, troque temporariamente `persist-credentials: false` por `persist-credentials: true` em apenas um checkout. Antes de executar, preveja o resultado.

```sh
python3 -B -m unittest discover -s scripts -p 'test_publicacao_codigo.py'
```

**Resultado esperado.** O teste detecta a ausência da instrução para descartar a credencial. A partir da [aula 41](41-tempo-da-suite.md), ele também exige as duas ações oficiais do Docker fixadas por revisão. Desfaça somente essa edição e repita o comando. Com um clone Git, os três casos devem passar. Não envie a alteração de treino. O teste reconhece padrões conhecidos e precisa ser acompanhado por revisão humana.

**Variação.** Compare uma cópia Git e as configurações de um repositório hospedado. Explique por que restaurar as branches e tags não reinstala uma GitHub App. A etapa seguinte de operação continua sendo a [validação na VPS](37-vps.md). O fluxo público não faz deploy.

## O que fica fora da lista de commits?

Em uma pasta temporária vazia, crie um repositório de treino sem remoto. O exemplo usa endereços fictícios e não altera a identidade global.

```sh
git init -q -b main
git config user.name 'Equipe de treino'
git config user.email 'primeiro@example.invalid'
git commit -q --allow-empty -m 'Início'
anterior=$(git rev-parse HEAD)
git config user.email 'segundo@example.invalid'
git commit -q --amend --allow-empty --reset-author --no-edit
git log main --format='%ae'
git show -s --format='%ae' "$anterior"
```

A lista da branch mostra apenas o segundo endereço. A consulta direta ainda encontra o primeiro. Um link antigo em um evento do servidor também pode apontar para uma revisão fora da branch. Por isso o [manual](../testes/publicacao-codigo.md#conferir-o-histórico-exposto) inclui uma verificação sem login. Use somente o exemplo local nesta aula.

**Atividade de conferência.** Compare `id` e `full_name` nos [metadados públicos](https://api.github.com/repos/caranguejo-mg/uaitatu) com o [registro da troca](../../MANUTENCAO.md#publicação-do-código-e-laboratório-permanente) e o da [renomeação](../../MANUTENCAO.md#renomeação-do-repositório-para-uaitatu). Na recriação do projeto, o nome foi mantido e o ID mudou. Depois, ao renomear `notegit` para `uaitatu`, o ID permaneceu `1507270655`. Confira o resultado esperado, `caranguejo-mg/uaitatu`, e explique por que um vínculo precisa conferir o ID mesmo quando o endereço parece familiar.
