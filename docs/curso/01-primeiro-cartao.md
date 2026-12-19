# Aula 1 — Construir um quadro com Git e Markdown

**Objetivo.** Sem abrir o site, criar um cartão, movê-lo e provar onde ele estava antes. Ao final você terá um repositório de dados compatível com o leitor do protótipo.

**Você precisa de** Git 2.28 ou superior e um terminal Bash ou Zsh em Linux ou macOS. Esta aula começa em uma pasta temporária nova. Dispensa Node.js, conta, rede e acesso ao código do Notegit. Para conhecer os termos, veja [como ler um caminho](../estudo/cartao.md#como-ler-um-caminho).

Use o mesmo terminal em todos os blocos. Pare se algum comando falhar. Todos os nomes e textos são fictícios. O exercício cria dois commits locais e não altera a configuração global do Git.

## 1. Crie o espaço de trabalho

```sh
lab=$(mktemp -d) &&
  git init -b main "$lab/workspace" &&
  git -C "$lab/workspace" config user.name "Turma Notegit" &&
  git -C "$lab/workspace" config user.email "turma@example.invalid" &&
  git -C "$lab/workspace" config commit.gpgsign false &&
  printf 'Laboratório em %s\n' "$lab"
```

Anote a pasta exibida. `git init` cria um repositório na pasta `workspace`. A opção `-C` manda o Git trabalhar nessa pasta, sem mudar a pasta do terminal. A identidade fictícia e a configuração de assinatura ficam restritas a esse repositório de exercício.

## 2. Faça um cartão em A fazer

```sh
repo="${lab:?execute o passo 1}/workspace"
quadro="quadros/infraestrutura"
origem="$quadro/a-fazer/verificar-backup.md"
destino="$quadro/concluido/verificar-backup.md"
mkdir -p "$repo/$quadro/a-fazer" "$repo/$quadro/concluido"
touch "$repo/$quadro/a-fazer/.gitkeep" "$repo/$quadro/concluido/.gitkeep"
printf '# Verificar backup\n\nRestaurar uma cópia de teste.\n' > "$repo/$origem"
git -C "$repo" add -- quadros/
git -C "$repo" commit -m "Criar cartão para verificar backup"
git -C "$repo" ls-tree -r --name-only HEAD -- quadros/
```

Procure as três linhas abaixo. O Git registra arquivos. Usamos um arquivo vazio chamado `.gitkeep` para que cada coluna continue representada quando estiver sem cartões. `HEAD` indica a revisão atual neste exercício.

```text
quadros/infraestrutura/a-fazer/.gitkeep
quadros/infraestrutura/a-fazer/verificar-backup.md
quadros/infraestrutura/concluido/.gitkeep
```

O cartão usa Markdown simples. O [leitor de cartões](../../FORMATO.md#como-ler-o-cartão) aproveita a primeira linha como título. O [formato do quadro](../../FORMATO.md#como-ler-o-quadro) permite começar sem arquivo de configuração.

## 3. Mova o arquivo e pare antes de salvar

**Faça uma previsão.** Se você trocar o arquivo de pasta agora, a revisão já gravada muda?

```sh
git -C "${repo:?execute o passo 2}" mv -- "$origem" "$destino"
git -C "$repo" status --short
git -C "$repo" ls-tree -r --name-only HEAD -- quadros/
```

`status` mostra a mudança preparada. A árvore de `HEAD` ainda mostra o cartão em `a-fazer`. Você está observando a diferença entre o trabalho que preparou e o último estado gravado.

## 4. Confirme a mudança e leia o passado

```sh
git -C "${repo:?execute o passo 2}" commit -m "Mover verificação para Concluído"
git -C "$repo" log --oneline -- quadros/
git -C "$repo" ls-tree -r --name-only HEAD -- quadros/
git -C "$repo" show "HEAD~1:$origem"
git -C "$repo" show "HEAD:$destino"
git -C "$repo" status --short
```

O histórico contém dois commits. Seus códigos variam. A versão atual contém um único cartão em `concluido`. `HEAD~1` indica o commit anterior. Os dois comandos `show` exibem o mesmo texto pelos caminhos correspondentes, e o último comando fica sem saída. Você recuperou a descrição anterior sem reverter o quadro.

Na aplicação, mover uma tarefa pode também ajustar a ordem de outros cartões. O próximo exercício examina o que o servidor realmente faz.

## 5. Desafio sem receita

Imagine que o site e o repositório de origem ficaram indisponíveis. Sua tarefa é provar que uma cópia feita antes da falha contém o cartão, suas duas posições e o texto original.

Abra a pasta que contém `workspace` no terminal com `cd "${lab:?execute o passo 1}"`. Use as instruções independentes de [cópia](../../FORMATO.md#como-guardar-uma-cópia-com-o-histórico) e [recuperação](../../FORMATO.md#como-recuperar-sem-o-site-nem-o-repositório-original). Durante a recuperação, use apenas `backup.git` como fonte. Mantenha a origem intacta.

<details>
<summary>Como conferir o desafio</summary>

Na pasta que contém `recuperado`, compare a revisão principal do backup com a da restauração e consulte o cartão nas duas revisões.

```sh
git --git-dir=backup.git rev-parse main
git -C recuperado rev-parse HEAD
git -C recuperado show HEAD~1:quadros/infraestrutura/a-fazer/verificar-backup.md
git -C recuperado show HEAD:quadros/infraestrutura/concluido/verificar-backup.md
```

Os dois primeiros valores devem coincidir. Os dois seguintes devem conter “Restaurar uma cópia de teste.” Mostre onde cada versão estava. Abrir somente o arquivo atual deixaria sem prova a recuperação do histórico.

</details>

## Se algo sair diferente

- **O Git não reconhece `-b` em `init`.** Confira `git --version` e use uma versão compatível.
- **Uma variável está vazia ou o terminal foi fechado.** Recomece no passo 1 em uma pasta temporária nova. Não aponte o exercício para um repositório real.
- **O caminho antigo não aparece em `HEAD`.** Confira `HEAD~1`. A revisão consultada precisa corresponder à época em que o caminho existia.

Ao terminar, pode fechar o terminal. Os arquivos ficam na pasta temporária anotada e podem ser descartados pelo sistema. Para a [aula 2](02-concorrencia.md), abra um novo terminal na raiz do código do Notegit.
