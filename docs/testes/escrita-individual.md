# Escrita individual no GitHub com a conta titular

Manual para uma pessoa ou agente acompanhar a etapa 2. **A interface fará dois commits reais na branch padrão.** O [verificador](../../scripts/verificar_escrita.py) usa apenas GET pelo GitHub CLI. A autorização da conta, o repositório escolhido e a confirmação dos botões ficam com quem conduz o teste. Para praticar sem escrever, use a [suíte de interface](../../README.md#verificar-a-entrega).

Para o primeiro quadro em um workspace numerado de uma organização, siga o [manual específico](escrita-organizacao.md). O índice precisa mudar junto com o cartão na criação.

Para validar apenas uma criação após a restauração, use o [manual de escrita na cópia](escrita-restaurada.md). Ele usa uma única coluna vazia e compara os dois repositórios.

## Antes de abrir o cartão

- Use um repositório pessoal privado, dedicado ao treinamento, sem clientes ou outros editores durante o ensaio. Confira a autorização para criar e mover um cartão e mantê-lo no histórico. O login será incluído nas duas mensagens. Os metadados seguem a identidade usada pelo GitHub.
- Este procedimento reproduz o caso [validado em desenvolvimento](../../MANUTENCAO.md#escrita-individual-com-a-conta-titular). Exige um workspace **já ativo**, anterior à numeração, com um quadro, `quadro.md`, cartões com cabeçalho e ordem consecutiva a partir de zero. Use duas colunas vazias com `.gitkeep`. A branch padrão é `main`, sem proteção, com escrita da pessoa e da App. Não remova o índice, cartões ou proteções para obter essas condições. Um workspace numerado altera também o índice ao criar.
- Use Docker Compose, Python 3, Bash ou Zsh e `gh` já autenticado em github.com pela mesma conta pessoal. Reutilize a [UaiTatu Dev e o arquivo de login](../../README.md#login-individual-com-github) no projeto Compose em que a ativação foi feita. Preserve as credenciais. Não combine com o complemento da instalação.
- Trabalhe na raiz do **aplicativo**. Substitua o exemplo pelo repositório **de dados** autorizado. Mantenha o mesmo terminal e proteja o registro temporário. Ele guarda o ID do repositório, a revisão inicial, caminhos e o título de ensaio. Nunca anexe o registro, URLs de retorno, capturas ou respostas do GitHub.

```sh
repo=exemplo/dados-treino
diretorio=$(mktemp -d)
registro="$diretorio/prova.json"
python3 -B scripts/verificar_escrita.py antes "$repo" "$registro" --origem a-fazer --destino concluido
```

**Só avance após sucesso.** Anote localmente a contagem inicial e o título gerado. O arquivo precisa ser novo. O script confere a árvore e a ordem das outras colunas porque uma gravação pode renumerar vizinhos. Ele pressupõe dados válidos já aceitos pelo aplicativo. Se uma coluna estiver ocupada, escolha outro par vazio autorizado pelos identificadores de pasta ou outro ambiente de treino. Não reaproveite um cartão. Para repetir depois de um sucesso, o destino anterior estará ocupado.

```sh
UAITATU_BETA_CAPACITY=0 docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml up -d --build
```

## Criar uma única vez

1. Abra [localhost:3001](http://localhost:3001), entre pelo GitHub e confirme a identidade. Siga **Consultar instalações → Verificar permissões → Workspace ativo → Abrir Kanban**. Pare se precisar ativar, se for demonstração ou se destino, branch, acesso de leitura e escrita ou colunas vazias divergirem.
2. Em **A fazer**, escolha **Adicionar tarefa**. Use o título gerado, sem espaços extras. Cole literalmente `Ensaio de **escrita individual**.` na descrição. Deixe os demais campos como vieram. Selecione **Criar tarefa** uma vez. Aguarde **Alteração salva no Git** e confirme uma ocorrência na origem.
3. Execute a prova abaixo. Ela exige um commit filho da revisão inicial, mensagem de criação com identificação privada, todos os arquivos anteriores intactos e um único Markdown novo na origem com ID, título, posição e corpo esperados.

```sh
python3 -B scripts/verificar_escrita.py criacao "$repo" "$registro"
```

## Mover e reler

1. Só após sucesso, abra o cartão pelo título exato na origem. Confira a descrição renderizada. Em tela estreita, abra **Detalhes**. Use **Mover tarefa → Coluna de destino → Concluído**. Confira **Primeira posição** e selecione **Confirmar movimento** uma vez.
2. Aguarde a confirmação. Use **Atualizar do Git**, espere **Repositório atualizado** e conte o título nas duas colunas. Espere zero na origem e um no destino.
3. Confira o histórico e as árvores pela API. O comando repete a conferência da criação, exige um segundo commit filho dela com a ação de movimento e o mesmo login, e compara o nome, o modo e o hash do conteúdo do cartão. Os arquivos de partida precisam continuar idênticos nas duas revisões.

```sh
python3 -B scripts/verificar_escrita.py movimento "$repo" "$registro"
```

## Falhas e encerramento

Se faltar confirmação ou a conexão cair, **não repita o clique**. Releia o Git e execute a conferência da fase tentada com o mesmo registro. Uma revisão inicial inalterada indica que ainda não há commit visível. Em caso de divergência, inclusive commit concorrente, pare e inspecione localmente o histórico e as permissões conforme o [guia de recuperação](../../MANUTENCAO.md#teste-do-kanban-individual). Preserve o trabalho alheio e o registro para investigar. Não force a branch, não apague cartões nem tente compensar uma falha com outro commit.

Em sucesso ou falha, volte à conta e escolha **Sair do UaiTatu**. Confira **Entrar com GitHub**. Antes de encerrar a instância de ensaio, conte apenas ocorrências de marcadores conhecidos. Inclua o repositório e o identificador aleatório do título sem imprimir as linhas.

```sh
(
  set -eo pipefail
  sufixo=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["titulo"].split()[-1])' "$registro")
  docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml logs --no-log-prefix |
    awk -v repo="$repo" -v alvo="$sufixo" 'index($0,repo) || index($0,alvo) || /[?&]code=|[?&]state=|access_token|client_secret=|Authorization: Bearer|quadros\// {n++} END {print n+0}'
)
docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml down
```

Espere zero ocorrências. Essa amostra só cobre os marcadores buscados. Se houver indício de vazamento, restrinja o acesso e siga o [procedimento de credenciais](../../MANUTENCAO.md#login-real-com-a-uaitatu-dev). Conserve o volume e o cartão de teste. Após a conferência, descarte apenas o registro temporário local conforme sua rotina. Registre data, ambiente, contagens, resultado por fase e limites, sem identificadores privados.
