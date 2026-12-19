# Experimento histórico em TypeScript

**Arquivo histórico.** Este procedimento corresponde à revisão `e84c7f0`, anterior ao monorepo. Use uma cópia separada daquela revisão. No projeto atual, siga a [aula 2 com Docker](02-concorrencia.md).

**Objetivo.** Usar o armazenamento real do protótipo para descobrir se um segundo pedido baseado em dados antigos sobrescreve o primeiro. Esta aula é uma investigação do sistema existente. A [trilha de construção](README.md) indica onde implementar essa proteção ao construir o aplicativo do zero.

**Ponto de partida.** Conclua a [aula 1](01-primeiro-cartao.md). Use um terminal Bash ou Zsh na raiz do código, com Git, Node.js 22.12 ou superior e as dependências da revisão antiga instaladas com `npm ci`. Dispensa iniciar o site. A aula usa `jiti`, uma dependência indireta presente no arquivo `package-lock.json`, para carregar TypeScript. Se essa dependência mudar, revise o exemplo antes de reutilizá-lo.

## Faça uma previsão

Ana e Beto leram o mesmo quadro. Cada um viu os cartões `backups` e `vpn` em **A fazer**. Ana move `backups` para **Em andamento**. Depois, sem atualizar o quadro, Beto tenta mover `vpn` para **Concluído**.

Anote quantos commits espera depois da criação da demonstração. O fato de serem cartões diferentes permite usar a revisão anterior?

## Execute o experimento

Copie o bloco inteiro. Ele cria um repositório temporário exclusivo, seleciona o Git local e chama `loadWorkspace` e `changeWorkspace` de `src/server/storage.ts`. A demonstração vem de `src/server/demo.ts`. Os comandos `assert` interrompem o teste quando um resultado diverge da previsão do exemplo.

```sh
dados=$(mktemp -d) &&
TRAMA_DATA_DIR="$dados" TRAMA_GITHUB_REPO='' TRAMA_ACCESS_KEY='' node --input-type=module <<'NODE'
import assert from 'node:assert/strict'
import { createJiti } from 'jiti'

const carregar = createJiti(import.meta.url, { fsCache: false })
const { loadWorkspace, changeWorkspace } = await carregar.import('./src/server/storage.ts')
const { mutation } = await carregar.import('./src/model.ts')
const board = 'infraestrutura'
const coluna = (estado, id) => estado.boards.find(q => q.id === board)
  .columns.filter(c => c.cards.some(t => t.id === id)).map(c => c.id)
const mover = (revision, card, destination) => changeWorkspace(mutation.parse({
  revision, command: { type: 'card.move', board, column: 'a-fazer', card, destination }
}))

const ana = await loadWorkspace()
const beto = await loadWorkspace()
assert.equal(ana.revision, beto.revision)
assert.deepEqual(coluna(ana, 'backups'), ['a-fazer'])
assert.deepEqual(coluna(beto, 'vpn'), ['a-fazer'])

const primeiro = await mover(ana.revision, 'backups', 'em-andamento')
assert.ok(!primeiro.error)
assert.notEqual(primeiro.state.revision, ana.revision)
const segundo = await mover(beto.revision, 'vpn', 'concluido')
assert.match(segundo.error, /mudou desde a última leitura/)
assert.equal(segundo.state.revision, primeiro.state.revision)

const salvo = await loadWorkspace()
assert.equal(salvo.revision, primeiro.state.revision)
assert.deepEqual(coluna(salvo, 'backups'), ['em-andamento'])
assert.deepEqual(coluna(salvo, 'vpn'), ['a-fazer'])
console.log(segundo.error)
console.log('Posições confirmadas no Git local. backups → em-andamento | vpn → a-fazer')
NODE
```

A primeira linha do resultado deve informar que o repositório mudou desde a última leitura. A segunda confirma as posições. O aviso é esperado. Se houver um erro de execução, pare e verifique a instalação ou se os dados de demonstração mudaram.

## Confira por outra via

No mesmo terminal, consulte o Git diretamente. `rev-list --count` conta os commits acessíveis na branch.

```sh
git --git-dir="${dados:?execute o experimento}/repo.git" rev-list --count main
git --git-dir="$dados/repo.git" log -1 --name-status -- quadros/
git --git-dir="$dados/repo.git" ls-tree -r --name-only main -- quadros/infraestrutura/ |
  grep -E '/(backups|vpn)\.md$'
```

O total deve ser **2**. Um commit inicializou a demonstração. Só a movimentação de Ana gerou outro. Podem aparecer alterações de ordem nos cartões vizinhos. As duas linhas finais devem ser as seguintes.

```text
quadros/infraestrutura/a-fazer/vpn.md
quadros/infraestrutura/em-andamento/backups.md
```

A revisão identifica o estado do repositório inteiro. Beto recebeu a nova versão e pode decidir se ainda quer mover o cartão. Reenviar automaticamente com a nova revisão eliminaria a oportunidade de conferir o que mudou.

## Desafio de transferência

Agora suponha que Ana também tentou mover `vpn`. Qual coluna Beto deve conferir antes de repetir a operação? Como distinguir uma resposta perdida de uma gravação recusada? Explique ao suporte sem revelar o título nem o caminho de um cartão real.

<details>
<summary>Critério de correção</summary>

O estudante consulta a versão confirmada, verifica onde o cartão realmente está e se houve alterações posteriores. Se a revisão estiver indisponível, mantém o resultado como incerto. O relato usa dados fictícios e a categoria da falha. Uma nova decisão de movimentar deve partir da revisão e coluna atuais. Veja o [roteiro de atendimento](../operacao/suporte.md).

</details>

## Limites do teste

Os pedidos são sequenciais e usam a mesma revisão inicial de propósito. Isso reproduz a leitura antiga de duas pessoas. O teste valida o comando e exercita o armazenamento local diretamente. Ele não passa pela sessão HTTP, pelo arraste no navegador, pela API do GitHub nem pela disputa entre duas gravações que já passaram da comparação inicial. Para a interface, use o [teste em duas abas](../../MANUTENCAO.md#teste-local-isolado).

O repositório de demonstração ficou em `$dados/repo.git`, separado dos dados configurados no site. Uma nova execução do bloco cria outra pasta temporária.
