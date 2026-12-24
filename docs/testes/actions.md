# Testes seletivos no GitHub Actions

[Decisão](../../DECISOES.md#uso-moderado-do-github-actions) · [Workflow](../../.github/workflows/verificar.yml) · [Guia de operação](../operacao/github-actions.md) · [Aula 40](../curso/40-actions.md) · [Aula 41](../curso/41-tempo-da-suite.md) · [Aula 42](../curso/42-franquia-actions.md)

## Antes de enviar

Use um clone do aplicativo, Git, Python 3.10 ou superior e Docker Compose v2 para as provas de código. Confira a branch, a revisão e o destino com `git status -sb` e `git remote -v`. Faça as [provas locais](../../README.md#verificar-a-entrega) com dados fictícios. Agrupe mudanças relacionadas. Trabalho experimental pode ficar local ou em uma branch sem PR. Evite criar commits apenas para medir o fluxo.

Para prever a seleção sem rede, passe os caminhos relativos à raiz, incluindo a origem e o destino de renomeações. Sem argumentos, a simulação mostra o plano completo.

```sh
python3 -B scripts/selecionar_ci.py docs/curso/40-actions.md
python3 -B scripts/selecionar_ci.py scripts/consumo_actions.py
python3 -B scripts/selecionar_ci.py front/src/style.css
python3 -B scripts/selecionar_ci.py back/src/UaiTatu.Infrastructure/DeliveryStore.cs
python3 -B scripts/selecionar_ci.py front/src/model.ts
python3 -B -m unittest discover -s scripts -p 'test_*.py'
```

O [seletor](../../scripts/selecionar_ci.py) soma as necessidades de todos os arquivos. A prova de documentação e publicação confere links, cópia do guia de dados, arquivos locais no índice e restrições do workflow. A suíte Python completa já inclui essa prova e confere também identidade visual, scripts e seleção.

| Mudança | Provas esperadas |
| --- | --- |
| Somente Markdown da raiz ou de `docs/` | Documentação e publicação. O contrato de dados abaixo é a exceção. |
| Scripts Python de operação fora da infraestrutura compartilhada | Suíte Python. |
| Testes .NET e implementação de infraestrutura C# | Python, .NET e Chromium com API e Git locais. |
| Interface, CSS, imagens do front, dependências e testes do front | Python, tipagem, build, Chromium com API simulada e com API e Git locais. |
| Contrato, API, núcleo, infraestrutura compartilhada, seletor ou caminho desconhecido | Suíte completa. |
| Execução manual, tag `v*`, primeiro envio, envio forçado ou histórico incerto | Suíte completa. |

A API e o núcleo contêm tipos compartilhados com o navegador. Por precaução, entram integralmente no grupo de contrato, junto com `FORMATO.md` e sua cópia, serialização Markdown, arquivos de workspace, `model.ts`, servidor do front e rotas de autenticação e eventos. O grupo compartilhado inclui Dockerfiles, `docker-bake.hcl`, Compose, `ops/`, configuração central do .NET e o workflow. Também inclui `railway.json`, `railway.mjs`, as três rotas de saúde, `scripts/test_railway.py` e `scripts/ensaio_publicacao.py`. A [simulação do Railway com PostgreSQL](railway.md#prova-local-sem-conta) é uma prova separada que se executa localmente. Confira a lista exata no seletor sempre que criar uma nova fronteira entre o back e o front.

## Verificar no GitHub

**Efeitos.** Um envio para `main`, um PR aberto, reaberto ou atualizado com destino a `main`, uma tag iniciada por `v` ou uma solicitação manual pode criar uma execução. A conta titular pode consumir franquia em repositório privado. Os registros ficam visíveis aos leitores do projeto. Não use segredos, os repositórios de laboratório nem dados de clientes. Não publique uma tag de treino para fazer esta conferência.

1. Em [Verificar UaiTatu](https://github.com/caranguejo-mg/uaitatu/actions/workflows/verificar.yml), abra a revisão esperada. Leia o resumo da seleção e as etapas do trabalho **Verificar alterações**. O resumo mostra a origem da comparação e as provas escolhidas. O trabalho usa uma única máquina Ubuntu. Testes de navegador podem demorar mais para começar porque as etapas são sequenciais.
2. Em um envio normal, confira a revisão anterior na lista de envios bem-sucedidos da `main`. O fluxo consulta a [API de execuções](https://docs.github.com/en/rest/actions/workflow-runs#list-workflow-runs-for-a-workflow) antes do checkout. Se o envio anterior falhou ou foi cancelado, as mudanças ainda presentes entram na comparação seguinte. O PR usa sua base e o resultado da integração proposto pelo GitHub. Um novo envio à mesma referência cancela o anterior do mesmo evento. O teste manual fica em grupo separado.
3. Compare o resultado com a tabela. Em uma mudança restrita a textos, espere só as conferências leves, desde que a referência tenha sido confirmada e não haja outra mudança acumulada. O Git compara os dois estados completos, contando exclusões e os dois lados de uma mudança de nome. Não há filtro que descarte o workflow inteiro. Confira também que nenhuma etapa prevista foi pulada por uma falha anterior.
4. Antes de um lançamento, exija o resultado completo na revisão candidata. Se ainda não existir, escolha **Run workflow** na referência confiável e confira Python, .NET, tipagem, build e as duas provas no Chromium. Uma tag `v*` também seleciona tudo. Evite pedir outra execução manual se a mesma revisão já passou pela suíte completa. A [prova de PostgreSQL e restauração](vps.md#prova-local) continua local. O Actions não faz deploy.
5. Em caso de erro ou seleção insuficiente, pare a entrega. Confira o evento, os identificadores e o primeiro erro. Repita localmente a etapa afetada. Corrija o [teste de seleção](../../scripts/test_selecionar_ci.py) junto com a regra e confirme a suíte completa. Se a consulta de histórico falhar, o plano já é completo. Uma falha ao executar o seletor deve deixar a execução vermelha. Se precisar reverter o fluxo, recupere em conjunto o YAML, o seletor e os testes de uma revisão conhecida. Confira os nomes de verificações obrigatórias na proteção de branch antes de trocar o trabalho.

## Medir a suíte completa

Use Git, Docker com Buildx e Compose, Python 3.10 ou superior e um terminal Bash ou Zsh. Feche tarefas pesadas antes de comparar tempos. As imagens usam espaço em disco e baixam dependências na construção. Os testes usam dados fictícios, duas CPUs e nenhuma rede externa. Os relatórios ficam na pasta temporária indicada pelo comando. Trabalhe na raiz do aplicativo e guarde o código de saída. Se um comando falhar, pare e investigue antes de comparar.

### Comparar os mesmos cenários

Para comparar a versão da aula 40 com a atual sem trocar a revisão do seu diretório, use um clone com o histórico completo. O primeiro comando de build precisa do antigo Dockerfile. Se a revisão estiver ausente, compare apenas os dois modos atuais. Os nomes das imagens abaixo são exclusivos do exercício.

```sh
pasta=$(mktemp -d)
echo "$pasta"
git archive ac2650eae35a3976d7987ae7b8942a50b35a9e4d:front | docker build -f tests/browser/Dockerfile -t uaitatu-aula41-antes -
docker build --target browser -t uaitatu-aula41-depois ./front
docker run --rm --init --cpus=2 --network=none --shm-size=512mb uaitatu-aula41-antes > "$pasta/antes.log"
docker run --rm --init --cpus=2 --network=none --shm-size=512mb uaitatu-aula41-depois npm run test:serial > "$pasta/serie.log"
docker run --rm --init --cpus=2 --network=none --shm-size=512mb uaitatu-aula41-depois > "$pasta/grupos.log"
python3 -B scripts/comparar_interface.py "$pasta/antes.log" "$pasta/grupos.log"
python3 -B scripts/comparar_interface.py "$pasta/serie.log" "$pasta/grupos.log"
```

Na aula 41, espere 75 cenários distintos em cada relatório. O [comparador](../../scripts/comparar_interface.py) lê a saída `spec` do Node sem cor. Ele permite outra ordem e recusa falhas, omissões, duplicações, substituições e resumos incompletos. Confira também o diff das asserções. Um nome igual sozinho não garante a mesma prova. Se a lista crescer, use a comparação entre modos da mesma revisão. Conte apenas as linhas `Listening on` do front. A referência começa 75 vezes, a nova versão em série uma vez e a paralela duas. A duração do Node exclui criação do contêiner, build e filas. Repita com a ordem invertida se a máquina estiver ocupada.

Em caso de diferença, releia o primeiro erro, execute em série e confirme o isolamento de cookies, dados e conexões. Em cada cenário o HTML inicial continua sem o nome privado do repositório fictício. Revise os dois pontos de entrada, a divisão por ordem de registro e os testes de logout e backup. Não oculte uma falha com novas tentativas. Remova apenas os relatórios e as etiquetas de imagem criados para o exercício quando terminar. Não limpe o cache global.

### Conferir a compilação e o cache

1. Use `docker buildx bake -f docker-bake.hcl --print` para conferir os quatro destinos sem criar imagens. Localmente, `CACHE_CI` começa em `off`. Confira a leitura com `CACHE_CI=read docker buildx bake -f docker-bake.hcl --print` e a escrita com `CACHE_CI=write docker buildx bake -f docker-bake.hcl --print`. Esses comandos só imprimem o plano. Apenas `ui` e `git-local` exportam, um escopo por contexto. O [cache do BuildKit](https://docs.docker.com/build/cache/backends/gha/) em `mode=max` inclui camadas intermediárias. Preserve as exclusões dos contextos e nunca inclua arquivos privados.
2. No GitHub, reutilize os registros de uma execução completa sempre que possível. Para uma medição autorizada do cache, compare o envio que preencheu os dois escopos à execução manual normal na **mesma revisão** da `main`. Sem uma primeira execução vazia, use **Run workflow → Refazer as imagens sem reutilizar camadas** para desativar a importação e forçar o build. A execução manual não alimenta o cache. PRs e tags também usam somente leitura. Cada solicitação cria trabalho público e pode consumir minutos no privado.
3. Leia o log do Bake. Distingua cache ausente, exportação e camadas marcadas `CACHED`. Espere uma única execução de `npm run build` no estágio `publish`, nova auditoria no estágio `audit` quando houver suíte .NET, tipagem e testes executados fora do cache. A prova de integração usa as imagens carregadas no executor. Verifique os totais, o primeiro erro e os tempos de cada etapa. Meça o trabalho entre `started_at` e `completed_at` e arredonde os minutos uma única vez. Registre separadamente a duração do Chromium e o tempo total. A [aula 41](../curso/41-tempo-da-suite.md) traz um exercício.
4. Se a gravação do cache falhar, o build ainda pode passar. Não marque a próxima medição como aquecida sem confirmar as camadas. Se houver erro de leitura, faça uma prova manual sem cache. Se o problema persistir, investigue o Dockerfile, as versões travadas e a primeira falha. Pare a entrega diante de perda de cobertura ou vazamento de estado. Para recuar, restaure em conjunto workflow, Bake, Dockerfiles, Compose, suíte e testes de seleção da versão aprovada. O retorno à [versão da aula 40](https://github.com/caranguejo-mg/uaitatu/tree/ac2650eae35a3976d7987ae7b8942a50b35a9e4d) inclui o antigo Dockerfile do navegador.

### Conferir os planos locais

O bloco abaixo confere se a seleção de alvos produz exatamente as imagens que o Compose espera. Use a raiz do projeto com Python 3, Buildx e Compose. Espere três confirmações. Se alguma faltar, interrompa o envio. Corrija os nomes ou a política de cache antes de repetir a prova.

```sh
python3 -B - <<'PLANOS'
import json, os, subprocess
def ler(*args, **env):
    return subprocess.check_output(["docker", *args], env=dict(os.environ, **env), text=True)

imagens = set(ler("compose", "--env-file", "/dev/null", "-p", "uaitatu-ci-quadros",
                  "-f", "compose.ui.yaml", "-f", "compose.quadros.yaml", "config", "--images").splitlines())
for modo in ("off", "read", "write"):
    for extras in (["front", "back"], ["front"], ["back"]):
        alvos = ["ui", "git-local", *extras]
        plano = json.loads(ler("buildx", "bake", "-f", "docker-bake.hcl", "--print", *alvos, CACHE_CI=modo))["target"]
        assert set(plano) == set(alvos)
        assert {plano[k]["tags"][0].split(":")[0] for k in ("ui", "git-local")} == imagens
        assert {k for k, v in plano.items() if v.get("cache-to")} == ({"ui", "git-local"} if modo == "write" else set())
        assert {k for k, v in plano.items() if v.get("cache-from")} == (set() if modo == "off" else set(alvos))
    print("Planos conferidos", modo)
PLANOS
```

Para conferir o efeito do cache do Docker em uma máquina de testes, execute `docker buildx bake -f docker-bake.hcl --no-cache --load --progress=plain` e repita sem `--no-cache`. Isso baixa pacotes e substitui as quatro etiquetas locais indicadas no plano. Antes, confirme que nenhum outro projeto depende delas. Mantenha `CACHE_CI` desligado. Confira a restauração inicial e as duas instalações do npm em cache na segunda passagem. O estágio `audit` e a compilação de `publish` do front devem aparecer nas duas. Os destinos são locais, sem envio a registro de imagens.

## Conferir o cache sem executar o workflow

Use GitHub CLI com leitura de Actions, Python 3.10 ou superior e uma conexão à internet. O comando faz apenas consultas. Ele lista as páginas da [API de cache](https://docs.github.com/en/rest/actions/cache#list-github-actions-caches-for-a-repository), descarta nomes e soma o tamanho de cada entrada uma vez. Nenhum segredo, arquivo de cache ou log é baixado pelo comando.

```sh
python3 -B - <<'CACHE'
import json, subprocess
repo = "repos/caranguejo-mg/uaitatu/actions/caches?per_page=100"
paginas = json.loads(subprocess.check_output(["gh", "api", "--paginate", "--slurp", repo]))
itens = {c["id"]: c["size_in_bytes"] for p in paginas for c in p["actions_caches"]}
if not paginas or any(p["total_count"] != len(itens) for p in paginas):
    raise SystemExit("A lista mudou ou está incompleta. Repita a consulta mais tarde.")
total = sum(itens.values())
print(f"{len(itens)} entradas, {total} bytes, {total / 2**30:.2f} GiB")
CACHE
```

1. Compare com [Actions → Caches](https://github.com/caranguejo-mg/uaitatu/actions/caches). A [consulta agregada](https://docs.github.com/en/rest/actions/cache#get-github-actions-cache-usage-for-a-repository) pode demorar a refletir alterações. Se os totais divergirem, aguarde a atualização e repita a listagem. Interrompa a estimativa se a paginação falhar ou se a lista mudar durante a consulta.
2. Leia a [política de expiração e cobrança](../operacao/github-actions.md#o-que-fica-no-cache). Se houver crescimento, identifique mudanças de dependências e escopos novos. Confira que apenas envios à `main` com build exportam cache. Não multiplique o tamanho listado pelo número de execuções.
3. Antes de voltar ao privado, confira com o titular as [configurações de cache do repositório](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#configuring-cache-settings-for-your-repository), se disponíveis. O objetivo é manter o limite incluído. Uma recusa de acesso deixa o limite personalizado sem confirmação. Não adicione forma de pagamento, eleve limites nem apague entradas para fazer a conferência.
4. Se houver descarte frequente, examine primeiro os escopos e as camadas grandes. A perda de uma camada exige reconstrução. Use a [prova sem cache](#conferir-a-compilação-e-o-cache) para investigar uma falha real. Uma prova com falha interrompe a entrega. O procedimento de consulta não deixa recursos para apagar.

## Acompanhar o consumo

Para calcular os cenários de quatro a sete minutos, use a [projeção para o plano privado](../operacao/github-actions.md#se-o-código-voltar-a-ser-privado). Compare os [tempos medidos](../../MANUTENCAO.md#medição-de-22122026) com o uso recente antes de assumir uma duração fixa.

Na máquina local, com [GitHub CLI](https://cli.github.com/) autenticado e leitura de Actions, execute o comando abaixo.

```sh
python3 -B scripts/consumo_actions.py
```

O [relatório](../../scripts/consumo_actions.py) consulta a lista paginada de execuções do UaiTatu criadas desde o primeiro dia do mês em UTC e os respectivos trabalhos, inclusive tentativas anteriores. Soma os minutos de cada trabalho concluído, arredondando cada duração para cima. Falhas e cancelamentos com duração contam. Trabalhos sem duração final ficam sinalizados. O comando não dispara testes nem lê os logs. Se houver erro de acesso ou a paginação estiver incompleta, confira o GitHub antes de estimar um saldo.

**Meta de planejamento.** Acompanhe 250 minutos mensais equivalentes no Linux padrão. Ao chegar a 200, agrupe os envios e reveja repetições. A partir de 250, priorize desenvolvimento local e confira a franquia antes de novos envios. Os avisos aparecem ao executar o comando. Eles não desativam provas necessárias. A meta não reserva parte da franquia da conta.

A estimativa inclui tempo público gratuito. Retenção, virada de mês e reexecuções de entregas antigas podem afetar a conta. O desempenho de uma [máquina privada](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) pode ser diferente. Consulte a [regra de cobrança](https://docs.github.com/en/billing/concepts/product-billing/github-actions) e o [arredondamento por trabalho](https://docs.github.com/en/billing/reference/actions-runner-pricing) antes de converter minutos em dinheiro.

**Conferência da conta.** Com o titular, abra [Budgets and alerts](https://github.com/settings/billing/budgets). Confira o crédito incluído que ainda está disponível, os alertas de franquia, o escopo do orçamento e se a opção de bloquear gastos adicionais está ativa com teto de US$ 0 para o Actions. Se não puder confirmar, registre a pendência. O script local não consulta nem configura esses controles. O bloqueio financeiro se aplica a excedentes pagos. Acompanhe separadamente os minutos do projeto. Não eleve o teto para executar um teste. Se o limite interromper a validação, execute as provas locais e registre a pendência remota até a renovação. Uma mudança de orçamento pode afetar outros projetos. Consulte as [instruções do GitHub](https://docs.github.com/en/billing/how-tos/set-up-budgets) antes de qualquer ajuste autorizado.
