# Aula 2 — Duas pessoas, uma revisão antiga

**Objetivo.** Usar o armazenamento real do protótipo para descobrir se um segundo pedido baseado em dados antigos sobrescreve o primeiro. Esta aula é uma investigação do sistema existente. A [trilha de construção](README.md) indica onde implementar essa proteção ao construir o aplicativo do zero.

**Ponto de partida.** Conclua a [aula 1](01-primeiro-cartao.md) e abra um terminal na raiz. Use apenas o [Docker Compose](../../README.md#rodar-localmente). O Git e o SDK .NET estarão na imagem do backend. A prática usa um repositório temporário e dispensa conta no GitHub. O [experimento histórico](02-concorrencia-legado.md) documenta a solução TypeScript original.

## Faça uma previsão

Ana e Beto leram o mesmo quadro. Cada um viu os cartões `backups` e `vpn` em **A fazer**. Ana move `backups` para **Em andamento**. Depois, sem atualizar o quadro, Beto tenta mover `vpn` para **Concluído**.

Anote quantos commits espera depois da criação da demonstração. O fato de serem cartões diferentes permite usar a revisão anterior?

## Execute o experimento

```sh
docker compose build back
docker compose run --rm --no-deps back dotnet test --no-restore --filter FullyQualifiedName~StaleMoveKeepsPreviousRevision
```

O executor xUnit deve indicar um teste aprovado. Abra [`WorkspaceTests.cs`](../../back/tests/UaiTatu.Tests/WorkspaceTests.cs) e leia `StaleMoveKeepsPreviousRevision`. `before` é o que os dois viram. `moved` é a resposta à Ana e `rejected` é a resposta ao Beto. Cada `Assert` pede uma evidência. O último passo usa o repositório real para conferir os caminhos e a quantidade de commits.

## Como reconstruir a proteção

1. Comece pelo [formato da aula 1](../../FORMATO.md), com os cartões iniciais da [demonstração](../../back/src/UaiTatu.Infrastructure/Demo.cs). Implemente uma leitura que devolva o hash do commit junto com os dados.
2. Escreva o teste de dois movimentos com a mesma revisão. Sem proteção, o segundo pedido poderia mudar o estado sem que Beto visse a ação de Ana. Faça a previsão antes de implementar a comparação.
3. Compare os hashes no [serviço de aplicação](../../back/src/UaiTatu.Core/WorkspaceService.cs). Crie o commit e informe também o valor esperado ao [`git update-ref`](../../back/src/UaiTatu.Infrastructure/LocalGitRepository.cs). A segunda comparação cobre a corrida entre a leitura e a publicação.
4. Rode o teste outra vez. Procure em `current.Files` o arquivo movido e confira a ausência do caminho antigo. Para repetir o experimento fora do teste, siga o [roteiro em duas abas](../../MANUTENCAO.md#teste-local-isolado).

## Confira a previsão

O total de commits deve ser **2**. Um commit inicializou a demonstração. Só a movimentação de Ana gerou outro. Podem aparecer alterações de ordem nos cartões vizinhos. Estes são os caminhos esperados na árvore final.

```text
quadros/infraestrutura/a-fazer/vpn.md
quadros/infraestrutura/em-andamento/backups.md
```

A revisão identifica o estado do repositório inteiro. Beto recebeu a nova versão e pode decidir se ainda quer mover o cartão. Reenviar automaticamente com a nova revisão eliminaria a oportunidade de conferir o que mudou.

## Variação com duas criações simultâneas

```sh
docker compose run --rm --no-deps back dotnet test --no-restore --filter FullyQualifiedName~ConcurrentCreationsAndReplaySurviveMirrorRestore
```

Agora cada pedido tem um identificador próprio. Com dez cartões iniciais, a dupla usa os números 11 e 12. A ordem de chegada é variável. O teste repete o pedido, exclui um cartão e restaura uma cópia. Explique por que o próximo número é 13 e onde o Git preservou a informação. Confira o [índice](../../FORMATO.md#como-localizar-o-número-de-uma-tarefa).

## Desafio de transferência

Agora suponha que Ana também tentou mover `vpn`. Qual coluna Beto deve conferir antes de repetir a operação? Como distinguir uma resposta perdida de uma gravação recusada? Explique ao suporte sem revelar o título nem o caminho de um cartão real.

<details>
<summary>Critério de correção</summary>

O estudante consulta a versão confirmada, verifica onde o cartão realmente está e se houve alterações posteriores. Se a revisão estiver indisponível, mantém o resultado como incerto. O relato usa dados fictícios e a categoria da falha. Uma nova decisão de movimentar deve partir da revisão e coluna atuais. Veja o [roteiro de atendimento](../operacao/suporte.md).

</details>

## Limites do teste

Os pedidos são sequenciais e usam a mesma revisão inicial de propósito. Isso reproduz a leitura antiga de duas pessoas. O teste valida o comando e exercita o armazenamento local diretamente. Ele não passa pela sessão HTTP, pelo arraste no navegador, pela API do GitHub nem pela disputa entre duas gravações que já passaram da comparação inicial. Para a interface, use o [teste em duas abas](../../MANUTENCAO.md#teste-local-isolado).

O repositório de demonstração ficou em `$dados/repo.git`, separado dos dados configurados no site. Uma nova execução do bloco cria outra pasta temporária.
