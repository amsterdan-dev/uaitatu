# Quadros configuráveis e cópias

## Provas automáticas

Na raiz do UaiTatu, use Docker Compose v2. A construção pode baixar dependências. Reserve o nome de projeto abaixo somente para esta prova. Se já houver contêineres com esse nome, escolha outro antes de começar. Os contêineres do [complemento](../../compose.quadros.yaml) usam o mesmo loopback isolado, sem portas publicadas, contas, arquivos locais montados ou volumes persistentes.

```sh
projeto="uaitatu-teste-quadros-$$"
provar_quadros() {
  docker compose --env-file /dev/null -p "$projeto" -f compose.ui.yaml -f compose.quadros.yaml "$@"
}
provar_quadros ps -a
provar_quadros up --build --force-recreate --abort-on-container-exit --exit-code-from ui
provar_quadros down
```

Espere uma aprovação em [quadros.test.mjs](../../front/tests/browser/quadros.test.mjs). O Chromium cria Casa, configura os campos, inclui uma tarefa e uma tabela, faz uma cópia completa, altera o valor e a coluna na cópia e gera mais uma cópia vazia. A API .NET grava em Git local. A releitura confere os valores, o número de cartões e a igualdade da origem e dos quadros preexistentes. Uma saída diferente de zero exige investigar os logs desse projeto antes de repetir. Para interromper, use Ctrl+C e `provar_quadros down` no mesmo terminal. A remoção dos contêineres descarta o Git fictício.

A [suíte usual](../../README.md#verificar-a-entrega) inclui [validação do núcleo e do formato](../../back/tests/UaiTatu.Tests/BoardFeaturesTests.cs), [simulação HTTP no Chromium](../../front/tests/browser/kanban.test.mjs) e axe-core. Para focar nos novos casos, use `--filter FullyQualifiedName~BoardFeaturesTests` no comando de teste .NET e acrescente `node --test --test-name-pattern='recursos do quadro' kanban.test.mjs` ao comando Compose que executa `ui` sozinho. Sem o complemento de Git, a API do Chromium é simulada.

O teste de contraste em [kanban.test.mjs](../../front/tests/browser/kanban.test.mjs) abre o editor a 360 px com movimento habilitado. Um observador lê os quadros da animação no Chromium enquanto ela ocorre. O teste exige deslocamento e verifica se a opacidade permanece em 1. A auditoria com axe cobre os temas claro e escuro. Esperar o fim da animação antes de medir ocultaria uma falha transitória.

## Revisão manual da experiência

**Pré-requisitos e efeitos.** Use o [projeto local descartável](../../MANUTENCAO.md#teste-local-isolado), um leitor de tela e uma tela pequena ou aparelho físico. Não conecte o GitHub nem use despesas pessoais. Cada confirmação pode criar um commit. Registre o tema e o zoom iniciais. Pare se a origem não for o Git local ou se os nomes abaixo já existirem.

1. Pelo teclado, crie **Casa de treino** em **Quadros → Novo quadro**. Espere três colunas e nenhum seletor de modelo. Renomeie **A fazer** para **Janeiro**. Em **Ações do quadro → Configurar quadro**, habilite tabelas, mantenha tarefas e desligue prioridade e descrição. Salve. Crie uma tarefa de título **Separar recibos**. Confira se o leitor anuncia a coluna e apenas os detalhes habilitados.
2. Em **Adicionar tabela** crie **Mercado**. Mantenha **Item**, adicione **Valor** em reais e **Pago** como marcação. Insira Pão por `10,10` e Suco por `2,20`. Marque apenas Pão. O leitor deve distinguir cada célula pelo nome do campo e número da linha. Confira R$ 12,30 no cartão e na coluna. A marcação é independente da soma.
3. Acrescente outra tabela de R$ 5,00 na mesma coluna. Espere R$ 17,30. Busque Suco e confira o total visível de R$ 12,30. Limpe a busca. Confira os dois temas e o zoom de 200%. A grade larga deve rolar dentro do editor. Alterne entre os campos e confirme que o foco é perceptível e as ações continuam alcançáveis. Teste a edição sem arrastar.
4. Desative tabelas e reabra Mercado. A criação de tabelas deve sumir e o conteúdo permanecer. Reative tabelas, desligue tarefas e oculte os totais. Os cartões anteriores continuam editáveis. Ative novamente os totais e confira os mesmos valores.
5. Copie como **Casa vazia**, sem marcar a inclusão. Confira cores, nomes, ordem, opções e zero cartões. Volte à origem. Copie como **Casa preenchida**, incluindo cartões. Mude somente o preço do Suco na cópia. Atualize do Git e verifique que a origem conserva R$ 12,30 em Mercado e que as mudanças de configuração de um quadro não afetam o outro.

**Parada e recuperação.** Se o foco ficar preso, o anúncio for ambíguo ou uma soma divergir, anote etapa, sistema, leitor, tema e largura com dados fictícios. Cancele o formulário e releia o histórico antes de repetir uma gravação incerta. Não altere a origem para ajustar o ensaio. Para recuperar valores ocultos reative a opção. Compare o [formato](../../FORMATO.md#recursos-do-quadro-e-cartões-de-tabela) em uma cópia antes de qualquer restauração. Restaure tema e zoom e siga a limpeza do projeto descartável.

## Preparar um quadro de desenvolvimento

Para repetir os ensaios de automação que exigem revisão e aprovação, crie **Em revisão** e **Aguardando merge** no quadro novo com **Nova coluna**. Confira os identificadores `em-revisao` e `aguardando-merge`. Ative **Fluxo avançado de tarefas** com responsável ligado. As regras iniciais usam esses identificadores e `em-andamento`. Confira os destinos em **Automações e proteções**. Feche sem gravar regras se já corresponderem ao ensaio. Alguns verificadores históricos exigem ausência de `fluxo.json` antes do primeiro evento. Confira o índice e só então registre a revisão de partida. Se os caminhos ou o histórico forem diferentes, interrompa o ensaio. Preserve a configuração dos quadros anteriores. Essas instruções não autorizam convites, vínculos nem publicação de eventos.
