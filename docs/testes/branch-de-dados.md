# Proteção da branch de dados

Manual para uma pessoa ou agente. A [suíte local](../curso/09-branch-de-dados.md) reproduz mudanças de proteção, recusas e perda da resposta. As conferências abaixo acrescentam informações do provedor. Use a raiz do aplicativo, Bash ou Zsh e um destino de treinamento autorizado. Nunca altere visibilidade, plano, permissões ou regras para provocar o bloqueio.

## Consultar o destino sem escrever

Use o GitHub CLI já autenticado. Substitua o exemplo pelo repositório de dados. Guarde apenas localmente os [resumos de branches e árvore](../../MANUTENCAO.md#teste-da-primeira-ativação) antes e depois. Interrompa se a árvore estiver truncada, se a branch padrão divergir da esperada ou se o repositório não for o de treinamento. Não divulgue caminhos, nomes, revisões ou respostas privadas.

```sh
(
  set -eo pipefail
  repo=exemplo/dados-treino
  base="repos/$repo"
  branch=$(gh api --method GET "$base" --jq '.default_branch | @uri')
  gh api --method GET "$base/branches/$branch" --jq '{protected}'
  gh api --method GET "$base/branches" --paginate --jq '.[] | .protected' |
    awk '{total++} $1 == "true" {p++} END {print total, p+0}'
)
```

Espere um booleano e depois duas contagens, total de branches e quantas aparecem protegidas. O Kanban individual usa a padrão. [O GitHub sinaliza proteções clássicas e conjuntos de regras](https://docs.github.com/en/rest/branches/branches#list-branches). Um valor verdadeiro basta para o bloqueio conservador da escrita. O valor falso ainda exige escrita da pessoa e da instalação, destino válido e confirmação pelo próprio GitHub.

Para investigar disponibilidade, com a conta titular e as permissões existentes, consulte em modo GET os caminhos abaixo sob `repos/TITULAR/REPOSITORIO`. Use a branch padrão codificada para URL e examine apenas status e contagens. Por exemplo, `gh api --method GET "repos/exemplo/dados-treino/rules/branches/main" --jq 'length'`.

- [Regras aplicáveis](https://docs.github.com/en/rest/repos/rules#get-rules-for-a-branch) em `rules/branches/BRANCH`.
- [Proteção clássica](https://docs.github.com/en/rest/branches/branch-protection#get-branch-protection) em `branches/BRANCH/protection`.
- [Conjuntos de regras](https://docs.github.com/en/rest/repos/rules#get-all-repository-rulesets) em `rulesets`.

Um 403 nessas consultas deixa os detalhes inconclusivos. Confira localmente a mensagem do provedor antes de atribuir a causa a plano ou permissão. A aplicação usa o campo `protected` da própria branch. Se esse campo estiver ausente ou a consulta da branch falhar, não há confirmação para liberar o quadro. Essas verificações extras pela CLI não fazem parte da autorização da App.

## Controle positivo com metadados públicos

O teste opcional abaixo precisa de Docker Compose, Python 3, curl e rede. Obtém sem autenticação apenas a resposta de [uma branch pública da documentação do GitHub](https://api.github.com/repos/github/docs/branches/main). Filtra nome, indicador de proteção e revisão para o contêiner. O restante do provedor é fictício, inclusive os cartões, a conta e o histórico. Não instale uma App nessa origem. Não use respostas privadas na variável.

```sh
(
  set -eo pipefail
  export COMPOSE_PROJECT_NAME="uaitatu-controle-$(date +%s)"
  UAITATU_TEST_PROTECTED_MAIN=$(
    curl -fsS --max-time 20 https://api.github.com/repos/github/docs/branches/main |
      python3 -c 'import json,sys
b=json.load(sys.stdin)
if b["name"] != "main" or b["protected"] is not True:
    sys.exit("A amostra deixou de ser uma branch protegida.")
print(json.dumps({"name":b["name"],"protected":b["protected"],"commit":{"sha":b["commit"]["sha"]}}))'
  )
  export UAITATU_TEST_PROTECTED_MAIN
  docker compose build back
  docker compose run --rm --no-deps -e UAITATU_TEST_PROTECTED_MAIN back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~BranchProtectionMetadata"
  docker compose down
)
```

Espere um teste aprovado. A API mantém o quadro ativo, retorna leitura com `branchProtected=true` e `canWrite=false`, recusa a edição com 403 vazio e não envia mutação. Se a amostra mudar, a rede falhar ou o GitHub limitar a consulta, registre a prova externa como inconclusiva. O [teste local](../../back/tests/UaiTatu.Tests/BranchProtectionTests.cs) continua disponível com a amostra fictícia padrão. Em interrupção, encerre apenas o projeto exibido pelo Compose com `docker compose -p NOME down`.

## Prova integral em ambiente já protegido

Para reproduzir o [ensaio real com uma aprovação inclusive para administradores](../../MANUTENCAO.md#kanban-com-pr-obrigatório), siga o [manual específico](pr-obrigatorio.md) em projeto separado. O roteiro abaixo serve para outro workspace já ativo no projeto comum.

1. Escolha um workspace de treinamento ativo em uma branch padrão **já protegida** com PR obrigatório e uma conta com escrita no repositório. Confira as regras com quem administra o ambiente e execute a comparação inicial. Se faltar esse ambiente, registre a pendência. Não publique uma cópia dos dados privados.
2. Entre no [modo individual comum](../../README.md#kanban-individual). Confira a instalação, o repositório, o acesso da pessoa e a branch. Espere **Somente leitura · Branch protegida** no quadro, mesmo que a consulta de permissões ofereça escrita.
3. Abra o histórico, volte ao quadro e inspecione um cartão. Confira que não há criação, edição disponível, exclusão ou movimento. Confira que as setas no cabeçalho não reordenam colunas. Use o simulador para testar arraste, alterações de regras e recusas durante a gravação. Se a interface real permitir escrita, interrompa e investigue sem salvar.
4. Use **Atualizar do Git** e confira o aviso e a posição. Em um segundo destino de treino já liberado, confira que só as pessoas com escrita veem os controles correspondentes. Uma regra exclusiva do projeto de código não deve bloquear o repositório de dados.
5. Saia e encerre com `docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml down`. Compare pontas, proteções e árvore com a partida. Espere os mesmos resumos. Registre ambiente, resultado e limites sem dados privados.

**Em falha.** Se uma resposta se perder, confira o destino, a posição e o histórico. A interface tenta uma nova leitura autorizada para movimentos sem confirmação. Se necessário, atualize manualmente. Não repita a movimentação no escuro. Se o destino mudar, volte à conta e confira a branch. Se a leitura for revogada, siga o [manual de revogação](revogacao.md). Em divergência, preserve o histórico e investigue a revisão antes de realizar qualquer correção.
