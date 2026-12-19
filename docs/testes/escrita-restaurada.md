# Escrita individual após restaurar o workspace

Este ensaio para pessoas e agentes usa a conta real do titular. O Chrome cria **um cartão e um commit apenas na cópia privada**. O login ficará na mensagem do commit. A origem serve para comparação. Para praticar sem gravar no GitHub, faça a [aula 12](../curso/12-escrita-restaurada.md).

## 1. Provar o ponto de partida

Use dois repositórios pessoais privados de treinamento do mesmo titular, sem outros editores durante a prova. Confira a autorização para conservar o cartão fictício na cópia. A [restauração e a reconexão](restauracao.md) devem ter terminado com ambos os workspaces ativos e com o destino igual ao backup. Anote qual é o novo repositório. Um mesmo hash pode aparecer nos dois.

Este roteiro usa a branch padrão `main`, com escrita direta permitida na cópia, um quadro sem índice e uma coluna vazia com `.gitkeep`. O roteiro da [escrita com movimento](escrita-individual.md) usa duas colunas. Não esvazie colunas, remova proteções ou desfaça commits para repetir a prova. Depois de uma criação bem-sucedida, o par já diverge. Uma repetição completa exige outra cópia de treinamento autorizada.

Execute na raiz do aplicativo com Python 3 e GitHub CLI autenticada no mesmo titular. Ajuste os nomes fictícios. O primeiro repositório na chamada é **a cópia que receberá o cartão**. A opção `--original` identifica o repositório que deve permanecer intacto. A opção `--origem` é o identificador da coluna do cartão dentro da cópia.

```sh
umask 077
original='equipe-exemplo/dados'
copia='equipe-exemplo/dados-recuperados'
diretorio=$(mktemp -d)
registro="$diretorio/prova.json"
python3 -B scripts/verificar_escrita.py antes "$copia" "$registro" --original "$original" --origem a-fazer
```

O [verificador](../../scripts/verificar_escrita.py) usa apenas GET. Confere IDs distintos, titular, visibilidade, branches, tags, árvore inicial, coluna vazia e ordem dos cartões. Guarda em arquivo privado as identificações, os nomes e revisões das referências, os indicadores de proteção, a pasta e o título de teste. Não publique esse registro. Uma recusa antes da gravação exige conferir os destinos. Não prossiga só porque os nomes dos quadros coincidem.

## 2. Gravar pelo Chrome

1. Use o mesmo terminal e a [instância de login com o front compilado](backup.md#1-preparar-uma-origem-de-treinamento). Deixe as novas vagas pausadas e preserve o volume das ativações. Confirme o resultado do teste HTTP e entre com a conta titular.
2. Em **Consultar instalações**, confira o par. Selecione **Verificar permissões** no nome exato da cópia. Confirme **Privado**, **Leitura e escrita** e **Workspace ativo**. Abra o Kanban. Verifique novamente repositório, branch e coluna vazia. Pare diante de qualquer divergência, pedido de ativação ou indicação de demonstração.
3. Em **A fazer**, selecione **Adicionar tarefa**. Use exatamente o título gerado pelo script e a descrição `Ensaio de **escrita individual**.`. Preserve os demais campos. Selecione **Criar tarefa** uma única vez. Espere **Alteração salva no Git**. Não mova o cartão.
4. Use **Atualizar do Git** e confirme uma ocorrência na coluna e uma criação no histórico. Pelo link **Minha conta**, abra a origem apenas para leitura. Confira a ausência do cartão e da nova revisão no histórico. Reabra a cópia para confirmar persistência. Encerre a sessão e confira **Entrar com GitHub**.

## 3. Verificar a gravação e encerrar

```sh
python3 -B scripts/verificar_escrita.py criacao "$copia" "$registro" --original "$original"
```

O resultado esperado é um único commit filho direto da revisão inicial, autoria associada pelo GitHub à conta, mensagem com identificação privada, um Markdown novo com o ID, título, ordem e corpo esperados e todos os arquivos anteriores iguais. Só a ponta de `main` da cópia pode avançar. O script compara as branches, a sinalização de proteção e as tags de ambos os destinos. Esta é uma comparação entre duas leituras. Ela não bloqueia ações de outras pessoas no intervalo.

Se a resposta se perder, consulte o Git e repita **apenas a verificação** com o mesmo registro. Se a origem tiver mudado, a autoria não puder ser comprovada ou houver commits intermediários, pare. Preserve o registro privado e os históricos para investigar. Não use push forçado ou exclusões para desfazer a divergência.

Para conferir o histórico por outra via, clone a cópia em uma pasta privada nova e compare-a com o espelho íntegro do backup inicial preparado no [manual de restauração](restauracao.md#preparar-e-transferir). Execute na pasta de ensaio fora do aplicativo. A primeira revisão deve ser igual à segunda e a diferença deve conter um único arquivo adicionado. Os nomes ficam no terminal privado.

```sh
git clone --mirror "https://github.com/$copia.git" depois.git
git --git-dir=depois.git fsck --full
git --git-dir=depois.git rev-parse 'main^'
git --git-dir=backup.git rev-parse main
git --git-dir=depois.git diff --shortstat 'main^' main
git --git-dir=depois.git diff-tree --no-commit-id --name-status -r main
```

Após a escrita, o verificador de igualdade exata da restauração deve detectar uma diferença na cópia. O backup anterior ainda recupera o estado inicial. Para preservar também o cartão novo em um arquivo, será necessária outra exportação do destino.

Volte à raiz do aplicativo. Siga o [encerramento da escrita](escrita-individual.md#falhas-e-encerramento) com `repo="$copia"` e o mesmo registro. Inclua também o nome da origem na busca por marcadores sem imprimir linhas privadas. Desligue o ambiente sem remover volumes. Descarte apenas os temporários do ensaio após a conferência. Guarde a data, as contagens e os limites da prova, sem dados de contas ou cartões.
