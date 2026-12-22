# Aula 40 — Um README precisa abrir o Chromium?

**Desafio.** Você fez uma mudança de tela que ainda não terminou de ser testada. Outra pessoa corrigiu um link na sequência. Como economizar minutos de máquina sem aprovar uma tela que ninguém testou?

## Ponto de partida

Retome a [aula 39](39-publicacao-codigo.md). Na [versão anterior](https://github.com/caranguejo-mg/uaitatu/blob/219f4d5428ba5a4fd8a5b1ba4cb04636bd26ca89/.github/workflows/verificar.yml), dois trabalhos começavam em paralelo. Até uma correção de texto reconstruía a API e abria o navegador. Na [execução que atualizou os links](https://github.com/caranguejo-mg/uaitatu/actions/runs/51091068332), eles levaram 77 e 269 segundos. Arredonde os tempos separadamente. Dois minutos mais cinco dão sete minutos de máquina, embora a espera tenha sido menor.

Use um clone atualizado, Python 3.10 ou superior e Git. Os exercícios abaixo são locais, usam dados fictícios e dispensam GitHub, credenciais e Docker. Os comandos partem da raiz do projeto.

## Como construir a seleção

1. Liste as provas do fluxo antigo. Separe o que depende do navegador, do .NET e dos scripts. Preserve a conferência dos documentos e da publicação em todo envio. O teste de links também detecta que um arquivo citado foi removido.
2. Abra [selecionar_ci.py](../../scripts/selecionar_ci.py). Procure `por_arquivo`. Um caminho representa um conjunto de provas. Por exemplo, o CSS precisa da suíte Python que mede o contraste, da compilação e das duas provas de navegador. O código de armazenamento precisa do .NET e da integração real com Git. Um caminho desconhecido pede todas as provas.
3. Em `selecionar`, combine os conjuntos pela união. Imagine duas listas de compras. Você compra tudo que aparece em pelo menos uma delas, uma vez por item. É o que o operador `|` faz com os conjuntos do Python.
4. Em `entre_revisoes`, procure `--no-renames` e `-z`. A primeira opção permite ver o que saiu e o que entrou. A segunda separa os nomes por um caractere que não pode aparecer nos caminhos, mesmo se o nome tiver espaços ou quebras de linha.
5. Leia o [workflow](../../.github/workflows/verificar.yml). A consulta ao histórico acontece antes de baixar o código. O seletor escreve valores fixos em `GITHUB_OUTPUT`. Cada etapa pesada só deixa de rodar pela seleção quando recebe `false`. A limpeza do ambiente de integração continua prevista se o teste falhar.

## Experimento sem gastar minutos

Antes de cada comando, anote se o resultado deve incluir o .NET, o navegador ou ambos.

```sh
python3 -B scripts/selecionar_ci.py README.md
python3 -B scripts/selecionar_ci.py scripts/consumo_actions.py
python3 -B scripts/selecionar_ci.py front/src/style.css
python3 -B scripts/selecionar_ci.py back/src/UaiTatu.Infrastructure/DeliveryStore.cs
python3 -B scripts/selecionar_ci.py front/src/style.css back/tests/UaiTatu.Tests/ApiTests.cs
python3 -B scripts/selecionar_ci.py front/src/model.ts
```

**Solução.** O primeiro mostra só documentos e publicação. O segundo acrescenta Python. O terceiro inclui as duas provas do Chromium. O quarto combina .NET com Chromium, API e Git locais. O quinto reúne todas as provas, sem duplicar a integração. O sexto também roda tudo porque mudar o que o front espera da API pode quebrar a comunicação. A simulação apenas descreve o plano.

## O envio cancelado

No [teste de histórico](../../scripts/test_selecionar_ci.py), procure `test_envio_posterior_a_cancelamento_considera_a_primeira_mudanca`. Em uma pasta temporária, o teste cria um README, muda o CSS e acrescenta uma aula. Imagine a primeira revisão aprovada e a segunda cancelada. Comparar só as últimas duas revisões encontraria a aula e perderia o CSS.

```sh
python3 -B -m unittest discover -s scripts -p 'test_selecionar_ci.py'
python3 -B -m unittest discover -s scripts -p 'test_consumo_actions.py'
```

**Provoque a falha em uma cópia de estudo.** Em `no_github`, substitua `env.get("BASE_APROVADA", "")` por `env.get("ANTES", "")`. Execute o primeiro comando e identifique a prova que deixou de ser escolhida. Desfaça só essa edição. Rode os dois comandos de novo e espere aprovação. Não envie a edição de treino.

**Resposta ao desafio.** O próximo envio à `main` deve partir do último envio aprovado daquele fluxo. O PR considera a base e a integração proposta. Em caso de dúvida sobre o histórico, execute a suíte completa. Um resultado verde precisa ser lido junto com a seleção registrada no resumo.

## Como saber se economizamos

Na [primeira execução seletiva](https://github.com/caranguejo-mg/uaitatu/actions/runs/51095784886), a alteração do próprio workflow exigiu a suíte completa. Os 365 segundos equivalem a sete minutos de máquina pelo arredondamento. A etapa rápida de documentos foi pulada porque os 149 casos Python já a incluem. Abra o [envio seguinte com o registro da medição](https://github.com/caranguejo-mg/uaitatu/actions/runs/51097527397). Ele levou oito segundos. Explique por que os cinco testes leves rodaram e os de interface continuam disponíveis para as mudanças que precisam deles.

Compare o histórico anterior com uma execução recente seguindo o [manual de consumo](../testes/actions.md#acompanhar-o-consumo). O relatório local estima tempo de máquinas inclusive em projetos públicos. A franquia de uso privado é compartilhada na conta. Diferencie tempo de espera, minutos de máquina e valor efetivamente cobrado antes de tomar uma decisão.

**Variação.** Proponha um arquivo novo que o seletor ainda não reconhece. Preveja o resultado, confirme pela simulação e explique qual teste teria de ser acrescentado antes de criar uma exceção. Para concluir, demonstre por que apagar um contrato ou mover um arquivo de uma área para outra continua exigindo conferir as duas pontas.

Na [aula 41](41-tempo-da-suite.md), mantenha o plano completo e investigue quanto tempo se perde preparando o mesmo ambiente para cada teste.
