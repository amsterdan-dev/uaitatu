# Primeira escrita numerada em organização

Uma pessoa ou agente autorizado pode repetir o [ensaio de desenvolvimento](../../MANUTENCAO.md#escrita-individual-na-organização). A interface grava **três commits reais**. A [aula 16](../curso/16-escrita-organizacao.md) reproduz as verificações com dados fictícios, sem alterar o GitHub.

## Preparar e conferir

Use um destino privado de treinamento da [criação guiada na organização](criacao-guiada.md#destino-de-uma-organização), ativo no volume original, sem outros editores ou dados de clientes. A única branch deve ser `main`, sem proteção nem tags. Espere apenas o commit raiz com o índice `FIN` vazio. **O laboratório já usado tem uma tarefa.** Preserve-o. Para repetir as gravações, use outro destino autorizado nesse estado inicial. Para rever o resultado, use `movimento` com o registro original, sem enviar comandos ao Kanban.

Na raiz do aplicativo, com Bash ou Zsh, Python 3.9+, Docker Compose e GitHub CLI, adapte os exemplos. Confira com `gh api user --jq .login` a conta que entrará pelo Chrome. Use o arquivo de login da App da organização e o projeto da ativação. O [verificador](../../scripts/verificar_escrita_organizacao.py) só consulta o GitHub por GET. Liste todos os outros repositórios de treino autorizados para comparação. Sem essa lista, a prova cobre apenas o destino.

```sh
repo=equipe/dados-ensaio
projeto=uaitatu-laboratorio
ambiente="$HOME/.config/uaitatu/laboratorio/login.env"
preservar=()
# preservar=(--preservar pessoa/origem --preservar pessoa/copia)
pasta=$(mktemp -d)
registro="$pasta/prova.json"
provar_escrita_organizacao() {
  python3 -B scripts/verificar_escrita_organizacao.py "$1" "$repo" "$registro" "${preservar[@]}"
}
compose_escrita_organizacao() {
  docker compose -p "$projeto" --env-file "$ambiente" -f compose.yaml -f compose.login.yaml "$@"
}
provar_escrita_organizacao antes
```

Espere a confirmação do índice vazio. Guarde o registro exclusivo de modo `0600` fora do projeto. Ele contém IDs, revisão inicial e resumos das referências. Preserve a mesma lista e o mesmo registro em todas as etapas. Para reutilizá-lo após encerrar o terminal, redefina as variáveis e funções apontando para o registro guardado e pule `antes`.

```sh
UAITATU_BETA_CAPACITY=0 compose_escrita_organizacao up -d --build --wait
```

Abra [a entrada local](http://localhost:3001), entre pelo GitHub, confira a saudação e use **Consultar instalações → Verificar permissões → Abrir Kanban**. Confirme o nome completo da organização e do destino, **Privado**, **Workspace ativo**, `main` e **Leitura e escrita**. Pare se aparecer a demonstração, uma nova ativação, algum quadro ou uma restrição de escrita.

## Um clique por gravação

Só avance após conferir a interface e o sucesso da prova correspondente. A cada passo, o script refaz o caminho até a revisão inicial, compara as árvores e exige o ID do autor autenticado. A mensagem de criação do quadro contém apenas o assunto. As duas mensagens de tarefa incluem também o login privado.

1. Em **Novo quadro**, digite `Entregas`. Mantenha o restante como veio e escolha **Criar quadro**. Espere três colunas vazias, **A fazer**, **Em andamento** e **Concluído**. O índice deve permanecer intacto. O commit acrescenta o manifesto e três arquivos `.gitkeep` vazios. O verificador também aceita os quadros históricos de cinco ou seis colunas.

```sh
provar_escrita_organizacao quadro
```

2. Em **A fazer → Adicionar tarefa**, preencha o título `Conferir entrega de exemplo` e a descrição literal `Ensaio de **escrita individual**.`. Mantenha os demais campos e clique em **Criar tarefa**. Confira `FIN-1` no histórico. Nos quadros novos, o cartão só exibe a referência quando o fluxo avançado está ativo. Preserve as configurações durante esta prova. A criação acrescenta o Markdown e muda o índice no mesmo commit.

```sh
provar_escrita_organizacao criacao
```

3. Abra o cartão. Confira o negrito na descrição. Em tela estreita abra **Detalhes**. Escolha **Mover tarefa → Coluna de destino → Concluído → Primeira posição → Confirmar movimento**. Aguarde a confirmação e use **Atualizar do Git**. Espere **Repositório atualizado**. Recarregue a entrada, consulte as instalações e reabra o mesmo Kanban. Confira que o título saiu de **A fazer** e aparece uma única vez em **Concluído**. Verifique `FIN-1` pelo índice com o comando abaixo.

```sh
provar_escrita_organizacao movimento
```

Espere três commits após a ativação. O movimento conserva o nome, modo e hash do arquivo, o índice e o restante do quadro. As referências dos outros repositórios são comparadas entre leituras. Mudanças revertidas no intervalo podem passar despercebidas.

## Interromper e encerrar

Se houver demora ou perda da resposta, não repita o clique. Releia o Git e execute a prova da ação tentada. Se falhar, confira a revisão, o autor, os pais e os caminhos com a pessoa responsável. Preserve o histórico, inclusive em caso de divergência ou mudança de permissão. Não apague o cartão para tentar voltar ao início. A numeração reserva números já usados.

Use **Minha conta → Sair do UaiTatu** e recarregue para conferir a entrada anônima. Conte marcadores sem exibir os logs. O valor esperado é zero. A amostra não exclui outros vazamentos. Se for positiva, restrinja o acesso e siga o [procedimento de credenciais](../../MANUTENCAO.md#login-real-com-a-uaitatu-dev).

```sh
(
  set -eo pipefail
  compose_escrita_organizacao logs --no-log-prefix |
    awk -v repo="$repo" 'index($0,repo) || /Conferir entrega de exemplo|escrita individual|[?&]code=|[?&]state=|access_token|client_secret=|Authorization: Bearer|quadros\// {n++} END {print n+0}'
)
compose_escrita_organizacao down
```

Conserve o volume original, o arquivo de login, a instalação selecionada e o repositório. A [escrita em dupla](escrita-dupla.md) parte desse estado. Se houver commits posteriores, a ponta já não corresponde ao fim desta prova.
