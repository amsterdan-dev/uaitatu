# Como ler e recuperar um workspace do UaiTatu

Rascunho iniciado em 17/12/2026 e atualizado em 20/12/2026 para o formato do protótipo, com `schema: 1` no arquivo do quadro e um índice opcional de workspace `schema: 2`. O formato do beta ainda precisa ser validado. As instruções usam um repositório Git comum e arquivos de texto em UTF-8.

## Onde estão as tarefas

Abra o repositório de dados do workspace. Dentro de `quadros/`, cada quadro tem sua pasta. Cada subpasta representa uma coluna e cada arquivo Markdown nessa subpasta representa um cartão.

```text
quadros/
  infraestrutura/
    quadro.md
    fluxo.json
    a-fazer/
      verificar-backup.md
    concluido/
      .gitkeep
```

Nesse exemplo, o cartão `verificar-backup` está na coluna `a-fazer`. Ao mover o cartão para `concluido`, o arquivo passa a ser `quadros/infraestrutura/concluido/verificar-backup.md`. O identificador permanece igual. O arquivo `.gitkeep` permite registrar no Git uma coluna vazia.

## Como ler o quadro

Em `quadros/infraestrutura/quadro.md`, o cabeçalho entre linhas `---` usa YAML. A lista `columns` define a ordem das colunas. O texto depois do cabeçalho é a descrição do quadro.

```markdown
---
schema: 1
id: infraestrutura
name: Infraestrutura
color: blue
columns:
  - id: a-fazer
    name: A fazer
    color: amber
  - id: concluido
    name: Concluído
    color: green
---

Rotinas da equipe de infraestrutura.
```

- O `id` do quadro corresponde à pasta do quadro. Cada coluna tem um `id` único no quadro e usa esse valor como nome de pasta.
- Identificadores de quadros, colunas e cartões aceitam de 1 a 64 caracteres, com letras de `a` a `z`, números e hífens. O primeiro caractere deve ser uma letra ou um número.
- O formato aceita de 1 a 30 colunas. As cores válidas são `violet`, `blue`, `green`, `amber`, `pink` e `slate`.
- Se faltar `quadro.md`, o protótipo identifica colunas pelas subpastas com cartões ou `.gitkeep`. Os nomes das pastas servem de base para os nomes exibidos.

## Como ler o cartão

Exemplo de `quadros/infraestrutura/a-fazer/verificar-backup.md`.

```markdown
---
id: verificar-backup
order: 0
title: Verificar o backup
assignee: ''
tag: infraestrutura
priority: high
due: '2026-12-21'
---

Restaurar a cópia em uma pasta nova e comparar o histórico.
```

O texto depois do cabeçalho é a descrição em Markdown. Quando há cabeçalho, os sete campos do exemplo são obrigatórios.

| Campo | Como interpretar |
| --- | --- |
| `id` | Nome do arquivo sem `.md`, único em todo o quadro. |
| `order` | Inteiro a partir de zero. Ordene do menor para o maior dentro da coluna. Em caso de empate, use o identificador. |
| `title` | Título de 1 a 100 caracteres. |
| `assignee` | Responsável em texto, até 80 caracteres. Use `''` se não houver responsável. |
| `tag` | Uma etiqueta de até 32 caracteres ou `''`. |
| `priority` | `none`, `low`, `medium` ou `high`. |
| `due` | Data entre aspas no formato `AAAA-MM-DD` ou `''` para uma tarefa sem prazo. |

Se o cartão não tiver cabeçalho, o protótipo toma a primeira linha como título quando ela começa com `# `. Caso contrário, deriva o título do nome do arquivo. Ao trabalhar com campos extras, guarde uma cópia antes de editar. O leitor atual preserva dados extras de cartões, quadros e colunas ao editar campos conhecidos. Comentários, aspas e espaçamento do cabeçalho podem mudar. Referências a âncoras YAML e estruturas com profundidade acima de 64 níveis são recusadas. Um cartão em Markdown simples pode receber cabeçalho se a ordem ou o conteúdo mudar.

## Recursos do quadro e cartões de tabela

O cabeçalho de `quadro.md` pode ter a chave `uaitatuFeatures`. Seu valor é um texto com JSON. O YAML `|-` conserva as linhas desse texto. Estas são as opções iniciais de um quadro novo.

```yaml
uaitatuFeatures: |-
  {
    "tasks": true, "tables": false, "description": true, "assignee": true,
    "priority": false, "due": true, "tag": false, "advanced": false, "totals": true
  }
```

`tasks` e `tables` habilitam a criação de tarefas e tabelas. Pelo menos um deles precisa valer `true`. Os cinco campos seguintes controlam descrição, responsável, prioridade, prazo e etiqueta das tarefas. `advanced` controla o fluxo avançado, incluindo automações. `totals` mostra as somas em reais. Sem a chave, o leitor mantém o comportamento anterior, com todas as opções ativas exceto `tables`. Desativar um campo preserva o conteúdo no arquivo. Qualquer pessoa que possa ler o repositório pode consultá-lo.

Uma tabela usa o mesmo caminho e os sete campos obrigatórios do cartão. O cabeçalho acrescenta `uaitatuTable`, também um texto com JSON. Exemplo de `quadros/casa/janeiro/mercado.md`.

```markdown
---
id: mercado
order: 0
title: Mercado
assignee: ''
tag: ''
priority: none
due: ''
uaitatuTable: |-
  {
    "fields": [
      {"name":"Item","type":"text","sum":false},
      {"name":"Valor","type":"money","sum":true},
      {"name":"Pago","type":"check","sum":false}
    ],
    "rows": [["Pão","10.10","true"],["Suco","2.20","false"]]
  }
---
```

- Leia `fields` na ordem indicada. Cada linha de `rows` tem exatamente uma cadeia de texto por campo, inclusive para números e marcações. A cadeia vazia indica célula sem valor. São de 1 a 8 campos com nomes distintos de até 40 caracteres, até 100 linhas, 240 caracteres por célula e 18.000 nas células em conjunto.
- Use `text` para texto, `date` para `AAAA-MM-DD`, `check` para `"true"` ou `"false"`, `number` para número e `money` para reais. Os dois últimos aceitam sinal negativo, até nove dígitos inteiros e ponto decimal opcional, com até seis casas para número ou duas para reais.
- Até um campo `money` pode ter `sum` verdadeiro. Some em centavos todas as linhas desse campo, inclusive as desmarcadas. O exemplo soma R$ 12,30. As somas por cartão e coluna são calculadas na tela. A busca limita a soma da coluna aos cartões visíveis.
- Tabelas têm identificador de arquivo e ficam fora do índice de tarefas. Para recuperar uma tabela, preserve o cabeçalho inteiro e a ordem dos campos e valores. Para copiar um quadro, use a ação do UaiTatu que gera novos identificadores e reserva novos números para tarefas em workspaces numerados. Uma cópia com cartões inclui os valores ocultos. O histórico de automações e as dependências ficam no quadro de origem.

## Como localizar o número de uma tarefa

Sem `quadros/workspace.json`, os arquivos seguem legíveis no formato anterior. Não deduza o número pela quantidade de cartões ou pela posição na coluna. Em um workspace numerado, abra esse arquivo na mesma revisão do cartão.

```json
{
  "schema": 2,
  "prefix": "FIN",
  "lastNumber": 322,
  "numbers": {
    "infraestrutura/verificar-backup": 322,
    "compras/conferir-fatura": 321
  }
}
```

- A referência de `verificar-backup.md` é `FIN-322`. A chave junta o identificador do quadro e o do cartão, sem coluna nem extensão. Mover entre colunas mantém a chave. O arquivo `quadro.md` continua com `schema: 1`.
- `prefix` tem de 2 a 12 caracteres, começa por uma letra de A a Z e usa letras maiúsculas sem acentos ou dígitos. `lastNumber` guarda o último número reservado. Cada número é positivo, único e no máximo igual ao contador. A próxima criação do exemplo reserva 323.
- Um workspace recém-inicializado pode ter apenas `quadros/workspace.json`, com `lastNumber` igual a zero e `numbers` igual a `{}`. Os arquivos dos quadros aparecem quando alguém cria o primeiro quadro. Conectar um workspace anterior sem índice preserva esse formato até a aprovação da migração.
- O índice exige `schema`, `prefix`, `lastNumber` e `numbers`, mesmo se não houver cartões. Use `lastNumber: 0` apenas quando nenhum número tiver sido reservado. Se faltar o contador ou houver chaves repetidas, preserve uma cópia e compare o histórico de `quadros/workspace.json` com as criações e remoções posteriores. Recupere as reservas e o contador em conjunto antes de voltar a gravar. O leitor aceita diferenças de maiúsculas e minúsculas nos nomes desses quatro campos e preserva a grafia existente ao atualizar o índice. Não inclua duas variantes da mesma chave.
- Mantenha as entradas dos arquivos removidos. Recuperar o mesmo arquivo no mesmo quadro recupera sua referência. Para uma tarefa nova, use outro identificador, mesmo que o título coincida.
- Se existir uma tarefa sem entrada ou uma referência repetida, o leitor sinaliza o problema. Compare com a última revisão correta e concilie as alterações em uma cópia antes de corrigir o índice. Nenhum arquivo deve ser escolhido automaticamente como vencedor.
- Ao restaurar um workspace, preserve o índice, os quadros e os cartões da mesma revisão. Verifique se não há número repetido e se a próxima criação de teste avança o contador. Uma migração do formato antigo acrescenta o índice em commit separado, após prévia e confirmação. Apenas abrir ou editar dados antigos não inicia a migração.

## Regras e tarefas encerradas

O arquivo opcional `quadros/infraestrutura/fluxo.json` usa `schema: 1`. Sem ele, o quadro começa sem encerramentos, dependências, colaboradores ou avisos adicionais. Quadros novos começam com `a-fazer`, `em-andamento` e `concluido`. O fluxo avançado começa desativado. Quadros antigos mantêm sua ordem e suas colunas.

- `rules` contém os destinos das automações, regras desativadas e proteções por identificador de coluna. O controle de dependências é opcional.
- `dependencies` associa a referência da tarefa às referências exigidas. `collaborators` lista colaboradores por referência. `notices` contém avisos pendentes. `processed` evita repetir um merge depois de recuperar ou reabrir uma tarefa. Preserve essas informações e eventuais campos extras.
- Em `closed`, procure a referência em `reference`. Cada entrada guarda o identificador `id`, título, responsável, coluna anterior, data, revisão anterior ao encerramento e motivo. Os motivos são `completed` (concluída), `cancelled` (cancelada), `duplicate` (duplicada, com a referência em `original`) e `unplanned` (não planejada). O Markdown sai da árvore ativa e o número continua reservado.

Para ler um cartão encerrado sem o site, entre no clone completo e substitua os três valores abaixo pelos campos `revision`, `column` e `id` da entrada, além de ajustar a pasta do quadro. Confira se a revisão tem 40 dígitos hexadecimais. O exemplo exibe o texto sem alterar o repositório.

```sh
revisao=0123456789abcdef0123456789abcdef01234567
coluna=a-fazer
cartao=verificar-backup
git show "$revisao:quadros/infraestrutura/$coluna/$cartao.md"
```

No site, abra **Encerradas**, escolha a coluna e reabra a tarefa para retomar o trabalho com o mesmo identificador. Se faltar a revisão, procure um espelho com o histórico completo antes de alterar os arquivos.

## Projetos configurados

Um workspace numerado pode conter `.uaitatu/projetos/81.json`. Aqui, 81 é um exemplo de ID numérico positivo do repositório de código no GitHub. O nome do arquivo e o campo `repository` devem indicar o mesmo ID. O conteúdo é JSON em UTF-8.

```json
{"schema":1,"repository":81}
```

Esse arquivo registra um projeto proposto, inclusive quando o pedido foi recusado ou revogado. Ele acompanha o histórico e fica visível a quem pode ler os dados. Preserve a pasta oculta `.uaitatu` na cópia. O arquivo dispensa nomes, segredos e informações dos cartões. A aprovação de cada par fica no serviço. Após restaurar em outro repositório ou desconectar e reconectar o workspace, confira os IDs em **Consultar configuração no Git** e solicite novas aprovações.

## Como abrir o backup do site

Quem administra o repositório de dados pode usar **Repositório e acesso → Baixar backup** no Kanban individual. Guarde o arquivo original em local protegido e independente da conta de origem. Repita a operação depois de mudanças importantes. A recuperação termina na última cópia guardada. Se o download estiver indisponível, faça uma [cópia diretamente pelo Git](#como-guardar-uma-cópia-com-o-histórico) enquanto tiver acesso.

O [arquivo Git bundle](https://git-scm.com/docs/git-bundle) inclui todas as referências que a origem anunciou durante a cópia e o histórico alcançável a partir delas. Isso pode incluir quadros não publicados, anexos versionados e textos já removidos. **O arquivo não é criptografado.** Guarde separadamente objetos externos do Git LFS e repositórios de submódulos. Projetos de código vinculados, configurações do GitHub, sessões e rascunhos do navegador ficam de fora.

O nome `uaitatu-<revisão>.bundle` identifica o commit da branch padrão. Para conferir a cópia sem internet, use uma pasta vazia e uma duplicata confiável do arquivo. No Bash ou Zsh, substitua o nome fictício pelo nome original completo e `main` pela branch de dados nos exemplos. Pare se algum comando falhar.

```sh
arquivo='uaitatu-0123456789abcdef0123456789abcdef01234567.bundle'
git clone --mirror "./$arquivo" backup.git
git --git-dir=backup.git bundle verify "$PWD/$arquivo"
git --git-dir=backup.git fsck --full
git --git-dir=backup.git rev-parse --is-shallow-repository
git --git-dir=backup.git rev-parse refs/heads/main
git --git-dir=backup.git show-ref --heads --tags
```

Confirme que o histórico está completo (`false` no teste de cópia rasa) e que a revisão de `main` coincide com os 40 caracteres do nome. Compare as branches e tags com o registro guardado no dia da cópia. Se houver divergência, preserve o arquivo e tente outra cópia verificada. Se tudo conferir, siga para [recuperar os arquivos](#como-recuperar-sem-o-site-nem-o-repositório-original) usando o espelho `backup.git` que acaba de criar.

## Como guardar uma cópia com o histórico

Use o Git enquanto ainda tiver acesso ao repositório de dados. No exemplo, `workspace` é uma cópia local completa e atualizada, com a branch `main`. Abra um terminal na pasta que contém `workspace`. Se o nome da branch for outro, substitua `main` nos comandos. Escolha uma pasta de destino nova.

Se houver várias branches no GitHub, prefira criar o [espelho](https://git-scm.com/docs/git-clone#Documentation/git-clone.txt---mirror) diretamente da origem com `git clone --mirror URL_DO_REPOSITORIO_DE_DADOS backup.git`, substituindo a URL pela do repositório correto. Nesse caso, pule a criação a partir de `workspace`, confira a integridade com `git --git-dir=backup.git fsck --full` e compare as branches e tags do espelho com as da origem. Uma cópia feita a partir de uma pasta local pode conter branches que existem apenas como referências remotas, em `refs/remotes/`.

```sh
git -C workspace status --short
git -C workspace rev-parse --is-shallow-repository
```

Confira se a primeira saída está vazia e a segunda é `false`. O procedimento copia as revisões registradas no Git dessa origem. Alterações locais ainda sem commit e rascunhos do navegador ficam de fora. Se o histórico estiver incompleto, obtenha uma cópia completa antes de prosseguir.

```sh
git clone --mirror --no-local workspace backup.git
git --git-dir=backup.git fsck --full
git -C workspace rev-parse refs/heads/main
git --git-dir=backup.git rev-parse refs/heads/main
```

Os dois últimos comandos devem mostrar o mesmo identificador de commit. Guarde a pasta inteira `backup.git` em local protegido e independente da conta original. O histórico pode conter informações que já foram removidas dos cartões atuais.

## Como recuperar sem o site nem o repositório original

Na pasta que contém `backup.git`, escolha um destino novo, como `recuperado`. Os comandos abaixo usam apenas a cópia guardada.

```sh
git clone --no-local --branch main backup.git recuperado
git -C recuperado rev-parse HEAD
git -C recuperado log --oneline -- quadros/
git -C recuperado ls-tree -r --name-only HEAD -- quadros/
```

Compare o identificador de `HEAD` com o da branch guardada. Abra `recuperado/quadros/` em um editor de texto e confira um cartão conhecido. Para encontrar versões anteriores de um cartão movido, use o caminho atual dentro do repositório.

```sh
git -C recuperado log --follow --oneline -- quadros/infraestrutura/concluido/verificar-backup.md
```

Se o cartão já tiver sido removido, consulte o histórico de `quadros/` e procure o caminho anterior. Preserve a cópia original até conferir os arquivos recuperados.

## Como enviar o histórico a um novo repositório

Use este passo quando a equipe quiser voltar a trabalhar no GitHub após a recuperação local. O ponto de partida é a pasta `backup.git` do exemplo, já conferida. Se recebeu um arquivo do site, primeiro [abra e verifique o bundle](#como-abrir-o-backup-do-site). A restauração é manual pelo Git. Um ZIP com apenas os arquivos atuais não contém o histórico necessário.

### 1. Confira a cópia e o destino

1. Guarde uma cópia intacta do backup. Trabalhe com uma duplicata confiável em uma pasta separada. Abra o Bash ou Zsh na pasta que contém a duplicata `backup.git`. Pare se algum comando falhar.
2. Crie no GitHub um repositório **privado e vazio**, sem README, licença ou `.gitignore`. Confira o titular, a visibilidade e quem terá acesso. Commits antigos podem conter nomes de usuários, textos excluídos e anexos.
3. Use uma conta autorizada a gravar no destino. Substitua a URL fictícia pela URL HTTPS do novo repositório, sem colocar credenciais nela. Mantenha o mesmo terminal até o fim.

```sh
destino='https://github.com/SEU-TITULAR/SEU-REPOSITORIO-VAZIO.git'
git --git-dir=backup.git fsck --full
git --git-dir=backup.git rev-parse --verify refs/heads/main
git --git-dir=backup.git for-each-ref --format='%(refname)' refs/heads/ refs/tags/ refs/remotes/
git ls-remote "$destino"
```

A última consulta deve terminar **sem erro e sem listar referências**. Se houver conteúdo, escolha outro destino vazio. Confira se todas as branches esperadas aparecem em `refs/heads/`. Se alguma existir apenas em `refs/remotes/`, interrompa o envio e recupere a branch em uma cópia de trabalho antes de prosseguir.

### 2. Envie as branches e as tags

As branches guardam as linhas de desenvolvimento e as tags marcam versões. O bloco verifica o destino outra vez e envia apenas essas referências. O [envio atômico do Git](https://git-scm.com/docs/git-push) exige que o servidor aceite todas as atualizações em conjunto.

```sh
if referencias=$(git ls-remote "${destino:?confira o destino}") && [ -z "$referencias" ]; then
  git --git-dir=backup.git push --atomic "$destino" \
    'refs/heads/*:refs/heads/*' 'refs/tags/*:refs/tags/*'
else
  printf '%s\n' 'Envio interrompido. Confira o acesso e escolha um destino vazio.' >&2
fi
```

Se houver uma recusa ou a conexão cair, consulte o destino novamente antes de tentar outra vez. Não force o envio. Confira o acesso e as regras das branches. Preserve a cópia local se o destino não aceitar o envio atômico.

### 3. Verifique o resultado e reconecte

```sh
git --git-dir=backup.git for-each-ref --format='%(objectname)%09%(refname)' refs/heads/ refs/tags/
git ls-remote --refs "$destino" 'refs/heads/*' 'refs/tags/*'
git clone --no-local --branch main "$destino" conferencia
git -C conferencia fsck --full
git -C conferencia rev-parse HEAD
git -C conferencia log --oneline -- quadros/
```

As duas primeiras listas precisam ter os mesmos nomes e identificadores, mesmo se a ordem diferir. Use uma pasta `conferencia` nova. Compare a revisão de `HEAD` com a de `main` anotada no passo 1. Abra um cartão conhecido, confira os anexos versionados e procure uma versão anterior no histórico. Se houver divergência, pare antes de ativar o workspace.

O procedimento cobre os arquivos gravados diretamente no Git e o histórico alcançável pelas branches e tags enviadas. Configurações de acesso e instalações de integrações ficam fora da cópia. Se o repositório usar Git LFS para arquivos externos, os ponteiros sozinhos não recuperam os objetos. Consulte as [instruções específicas do GitHub](https://docs.github.com/en/repositories/creating-and-managing-repositories/duplicating-a-repository) e confira se esses objetos foram guardados.

Se a equipe perdeu acesso à origem e recuperou os dados em outro repositório, poderá consultar e editar os arquivos pelo Git assim que concluir a conferência. No primeiro beta, a conexão desse novo destino ao UaiTatu exige uma nova vaga na fila normal. O backup não transfere a vaga da origem.

### 4. Abra o workspace restaurado

1. Confirme no GitHub que a branch padrão do destino é a que contém os quadros recuperados. Nas configurações da instalação da App de dados, inclua apenas o novo destino na seleção, mantendo os demais repositórios autorizados.
2. Entre no UaiTatu, consulte as instalações e confira as permissões do **novo** repositório. Solicite uma vaga para ele, se necessário. A posição pertence ao destino. A origem continua independente.
3. Com a vaga liberada, quem administra o destino escolhe **Validar repositório**. Confira o titular, o nome, a visibilidade, a branch e a quantidade de quadros, inclusive eventuais edições feitas durante a espera. Espere **Workspace existente**. Se a prévia propuser criar um índice ou pedir uma sigla, pare e confira a branch e os arquivos antes de prosseguir.
4. Se a prévia estiver correta, use **Confirmar ativação → Abrir Kanban**. Confira o nome do destino e o histórico antes de editar. A abertura de um formato anterior preserva os arquivos sem migração automática. Os projetos de código precisam de autorização para o novo par de repositórios.
