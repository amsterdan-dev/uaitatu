# Do cartão na tela ao arquivo no Git

Imagine que você moveu **Verificar backup** para **Concluído**. O cartão apareceu no destino e, logo depois, a conexão caiu. Dá para saber se foi salvo?

Para responder, precisamos distinguir três coisas. **A tela mostra uma intenção. O servidor tenta registrá-la. O histórico do repositório permite conferir o que foi gravado.** Vamos seguir uma tarefa por essas três etapas.

## Onde estão os dados?

Um **workspace** é o espaço de trabalho de uma pessoa ou equipe. Ele pode reunir vários **quadros**. No Kanban, cada coluna representa uma etapa do trabalho e cada cartão representa uma tarefa. O protótipo abre um repositório de dados por instância. A escolha entre vários workspaces pela mesma pessoa está prevista para o beta.

Um **repositório** guarda arquivos e seu histórico. **Git** é a ferramenta que registra esse histórico. **GitHub** é um serviço que pode hospedar repositórios. Dá para fazer a [primeira aula](../curso/01-primeiro-cartao.md) usando somente Git no computador.

| Repositório | Exemplo fictício | Se eu o copiar, o que levo? |
| --- | --- | --- |
| Do aplicativo | `autor/uaitatu` | Código do site, dependências declaradas e documentação interna. |
| Do workspace | `equipe/trabalho` | Quadros, tarefas e o histórico que a equipe versionou ali. |
| De um projeto vinculado | `equipe/loja` | Código do produto que a equipe desenvolve. O vínculo para automações é futuro. |

Ter uma cópia do código do UaiTatu não recupera os cartões de uma equipe. A recuperação exige uma [cópia independente dos dados e de seu histórico](../../FORMATO.md#como-guardar-uma-cópia-com-o-histórico).

### Como ler um caminho

`quadros/infraestrutura/a-fazer/verificar-backup.md`

| Parte | O que significa |
| --- | --- |
| `quadros/` | Área de dados que o Notegit procura no repositório. |
| `infraestrutura/` | Quadro. O arquivo opcional `quadro.md` pode definir nome de exibição, cores e ordem das colunas. |
| `a-fazer/` | Coluna atual. O caminho indica o estado da tarefa no Kanban. |
| `verificar-backup.md` | Cartão. O nome sem a extensão é seu identificador dentro do quadro no protótipo. |

**Markdown** é texto simples com marcações para títulos, listas e outros elementos. **YAML** é a forma de registrar campos como título, prioridade e ordem no início do arquivo, entre linhas `---`. O restante é a descrição. Veja [um cartão completo](../../FORMATO.md#como-ler-o-cartão). O protótipo também aceita um arquivo simples que começa com `# Verificar backup`.

## O que muda quando o cartão anda?

Um **commit** registra uma versão dos arquivos e a liga ao histórico. Uma **branch** identifica uma linha desse histórico, como `main`. A **revisão** que o UaiTatu lê é o identificador do commit na ponta dessa branch. Aqui usamos letras curtas apenas para explicar.

| Momento | Revisão | Caminho dentro de `quadros/infraestrutura/` | ID do cartão |
| --- | --- | --- | --- |
| Antes | R1 | `a-fazer/verificar-backup.md` | `verificar-backup` |
| Depois da gravação | R2 | `concluido/verificar-backup.md` | `verificar-backup` |

Na revisão R2, o arquivo existe apenas no destino. Ao consultar R1, ainda podemos ler o caminho antigo. O Git pode apresentar o movimento como renomeação ou como remoção e inclusão. Mover um cartão também pode alterar a ordem dos vizinhos e, com isso, outros arquivos. O critério importante é o estado completo ao fim do commit.

O identificador do cartão responde “qual tarefa?”. O caminho responde “onde ela estava?”. A revisão responde “qual versão dos dados estou vendo?”. Se você muda apenas a ordem dentro da coluna, o caminho pode continuar igual e uma nova revisão ainda ser necessária.

## Como o protótipo salva

Leia esta parte depois da [aula de Git](../curso/01-primeiro-cartao.md) se estiver começando. Cada passo abaixo indica onde investigar no código.

1. **Navegador.** Durante o arraste, a tela abre espaço. Ao soltar, [`moveCard` e `apply`](../../front/src/routes/index.tsx) exibem a nova posição e enviam a revisão lida junto com um comando `card.move`. Mostrar a mudança antes da confirmação se chama **atualização otimista**.
2. **Entrada do servidor.** [`mutation`](../../front/src/model.ts) valida a estrutura no front e [`saveWorkspace`](../../front/src/server/functions.ts) envia o comando à [API em C#](../../back/src/UaiTatu.Api/WorkspaceEndpoints.cs). A API verifica a sessão quando a chave está configurada. Essa chave ainda é compartilhada.
3. **Comparação.** [`WorkspaceService.SaveAsync`](../../back/src/UaiTatu.Core/WorkspaceService.cs) compara a revisão enviada com a do repositório. Se o histórico avançou, um movimento antigo recebe o estado mais recente e um aviso.
4. **Arquivos.** [`Workspace.Apply`](../../back/src/UaiTatu.Core/Workspace.cs) posiciona o cartão. [`WorkspaceFiles.Write`](../../back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs) calcula os caminhos e usa o [gravador de Markdown](../../back/src/UaiTatu.Infrastructure/Markdown.cs) quando precisa reescrever o cabeçalho.
5. **Gravação.** [`git update-ref` no servidor local](../../back/src/UaiTatu.Infrastructure/LocalGitRepository.cs) ou [`expectedHeadOid` na escrita GraphQL](../../back/src/UaiTatu.Infrastructure/GitHubRepository.cs) conferem a revisão uma segunda vez. Isso cobre a possibilidade de alguém ter gravado entre a leitura e o envio.

6. **Resposta.** A tela retira a indicação de gravação e usa o estado recebido. Se a resposta se perder, a prévia pode desaparecer antes de sabermos o resultado real. O [procedimento de suporte](../operacao/suporte.md) explica como conferir com segurança.

No Kanban individual, uma regra de proteção pode mudar sem alterar a revisão. Se o movimento ficar sem confirmação, o UaiTatu retira a prévia e tenta reler o Git com as permissões atuais. Compare [os dois finais do mesmo arraste](../curso/09-branch-de-dados.md). Uma recusa pode manter o cartão na origem. Se o GitHub já salvou e só a resposta se perdeu, a nova leitura pode mostrar o destino.

## E se duas pessoas arrastarem ao mesmo tempo?

Ana e Beto abrem o quadro na revisão R1. Ana move o cartão e o Git passa para R2. Beto tenta movimentá-lo com base em R1. No protótipo, o servidor recusa essa segunda tentativa e devolve a versão atual. Beto precisa conferir a posição antes de decidir se ainda faz sentido movimentar o cartão.

A comparação é da revisão do **repositório**. Até uma gravação em outro cartão pode invalidar a leitura de Beto. Essa escolha evita sobrescrever uma mudança sem percebê-la, mas pode obrigar alguém a revisar uma ação independente. Experimente na [aula de concorrência](../curso/02-concorrencia.md).

**E se os dois estiverem criando tarefas?** Nesse caso o UaiTatu tem liberdade para usar o próximo número. Confira [o índice de numeração](../../FORMATO.md#como-localizar-o-número-de-uma-tarefa) e compare `requestId` com a referência visível. O UUID identifica um pedido de criação. A referência, como `UAI-11`, é o nome curto usado pela equipe.

## O que mudará com os projetos vinculados?

**Planejado para o beta.** Uma **GitHub App** é uma integração que recebe permissões sobre repositórios selecionados. O plano separa [uma integração de dados e outra de automações](../../DECISOES.md#duas-github-apps-com-permissões-separadas). Um **webhook** é um aviso que o GitHub envia ao servidor quando ocorre um evento.

Por exemplo, o cartão ganha uma referência de trabalho como `FIN-322`. No repositório da loja, alguém cria `tarefa/FIN-322` e abre um **pull request** (PR), uma proposta de incorporar alterações. O **merge** incorpora a proposta. Para a automação encerrar a tarefa no repositório de dados, entram em jogo o [checkbox da tarefa](../../DECISOES.md#um-checkbox-independente-por-tarefa), a [permissão de quem fez o merge](../../DECISOES.md#permissão-para-encerrar-tarefas-por-merge) e as proteções do quadro. Essa referência de trabalho não é um exemplo de nome de arquivo do protótipo.

### Por que guardar o número no workspace?

Imagine que o Financeiro tenha dois quadros, **Compras** e **Pagamentos**. Se ambos criassem uma tarefa `FIN-322`, um PR com essa referência deixaria a equipe em dúvida. Por isso, os dois quadros [compartilham a numeração](../../DECISOES.md#numeração-de-tarefas-em-um-workspace). Se `FIN-322` for encerrada, o arquivo sairá do quadro ativo e o número continuará reservado para a mesma tarefa.

### Quem pode associar uma tarefa privada?

Imagine que Bruno possa editar o código da loja e que o PR seja interno. O que ele pode provocar ao citar `FIN-322` depende do acesso dele ao **repositório de dados**. A tabela considera os demais requisitos da automação atendidos.

| Acesso de Bruno ao workspace | Ao indicar a tarefa | Ao disparar uma movimentação ou fazer o merge |
| --- | --- | --- |
| Sem leitura confirmada | O UaiTatu preserva o que Bruno escreveu e não revela se o cartão existe. | O evento não pode mover nem encerrar o cartão automaticamente. |
| Leitura | O PR pode receber o checkbox. | A leitura sozinha não permite a mudança de coluna nem a conclusão automática. |
| Escrita | O PR pode receber o checkbox. | Pode mover o cartão. Para concluir, Bruno precisa fazer o merge com o checkbox marcado e em destino autorizado. |

A [verificação de leitura](../../DECISOES.md#quem-pode-associar-uma-tarefa-privada-a-um-pr) acontece por referência. Se Ana tem acesso e associa a tarefa, quem lê o PR poderá ver os campos que a administração decidiu publicar nele. O link para o cartão continua exigindo acesso ao workspace.

### Duas branches com o mesmo nome identificam a mesma tarefa?

Uma pessoa pode criar uma cópia do projeto no GitHub, chamada **fork**, e enviar uma contribuição de volta. Tanto a cópia quanto o projeto da loja podem ter uma branch chamada `tarefa/FIN-322`. Para saber se o PR participa das automações do beta, confira também os repositórios de origem e destino.

| Origem do PR | Destino do PR | Resultado previsto |
| --- | --- | --- |
| `equipe/loja` | `equipe/loja` | O UaiTatu verifica o vínculo e as regras da tarefa. |
| `ana/loja` (fork) | `equipe/loja` | A equipe pode aceitar o código e atualizar o cartão manualmente. O UaiTatu [ignora o PR](../../DECISOES.md#automações-em-prs-de-forks). |

### Por que o cartão ficou aberto mesmo com o checkbox marcado?

No PR `tarefa/FIN-322` → `develop`, a **origem** é a branch que traz as alterações. Seu nome identifica a tarefa. O **destino** é a branch que recebe as alterações. Ele ajuda a determinar se a equipe já considera o trabalho concluído.

Suponha que o projeto use `develop` para testes e tenha [autorizado apenas `main` para encerrar tarefas](../../DECISOES.md#branches-de-destino-que-permitem-encerrar-tarefas). O PR pode levar o cartão a **Em revisão**, mas o merge em `develop` mantém a tarefa aberta. Um novo PR de `entrega/FIN-322` para `main` pode concluí-la se a equipe marcar o checkbox desse novo PR e as demais regras permitirem.

### Como entregar duas tarefas de uma vez?

Se a equipe reúne o trabalho em `develop`, o nome dessa branch não informa quais tarefas chegam a `main`. No beta, será possível [listar as tarefas na descrição do PR](../../DECISOES.md#identificação-de-tarefas-em-prs-de-entrega). Escreva em uma linha separada, sem as marcas de formatação do exemplo.

```text
UaiTatu FIN-322 FIN-323
```

O UaiTatu cria dois checkboxes desmarcados. A lista informa quais cartões fazem parte da entrega. A marcação indica quais devem ser concluídos. Se `FIN-323` ainda precisa de validação, marque apenas `FIN-322`. A frase “Ver também FIN-324” pode ficar no texto sem associar uma terceira tarefa.

### E se o aviso do merge chegar atrasado?

Imagine que duas tarefas estavam marcadas para encerrar no mesmo PR. Enquanto o UaiTatu estava fora do ar, Ana moveu uma delas para outra coluna e depois desfez o movimento. Ao voltar, o serviço encontra as duas tarefas onde estavam antes. Como distinguir o que aconteceu?

O histórico da tarefa movimentada mostra a ida e a volta. Pela [regra de recuperação do beta](../../DECISOES.md#encerramento-por-merge-após-falha-temporária), o UaiTatu pede confirmação para essa tarefa. A outra pode ser concluída automaticamente se o histórico comprovar que ela ficou intacta e as demais condições forem atendidas. Se faltar parte do histórico, o cartão em dúvida continua aberto para revisão.

### E se a equipe desfizer o código?

Ana e Bruno concluíram duas tarefas em um PR. Depois desfizeram a mudança no código. O quadro ainda mostra duas tarefas concluídas. Para retomar somente uma, a pessoa com escrita abre **Encerradas**, confere a referência, escolhe a coluna e reabre aquele cartão. A referência continua a mesma. A [aula 32](../curso/32-reversao.md) ensina a conferir os dois históricos.

## Confira se entendeu

1. O cartão voltou à coluna original depois que a internet caiu. O que você precisa conferir antes de arrastá-lo outra vez?
2. Uma pessoa copiou o repositório da loja e perdeu acesso ao site. Onde procurar a descrição da tarefa?
3. Duas pessoas salvaram cartões diferentes na mesma branch. A segunda pode receber um conflito?
4. Bruno consegue ver um checkbox de `FIN-322` no PR de Ana. Isso prova que ele pode abrir o cartão privado?

<details>
<summary>Conferir as respostas</summary>

1. A última revisão confirmada na branch de dados e eventuais alterações posteriores. A posição da tela sozinha é insuficiente.
2. No repositório do workspace ou em uma cópia dele. O projeto da loja contém o código da loja.
3. Sim. A primeira gravação pode ter alterado a revisão usada para validar todo o repositório.
4. Não. Bruno pode ler o PR e ainda precisar de acesso ao repositório do workspace para abrir a tarefa.

</details>
