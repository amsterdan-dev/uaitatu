# Notegit — decisões de produto

## 17/12/2026 — Direção do projeto

O Notegit passa a ser um projeto pessoal de quem o criou. A proposta anterior de desenvolver uma ferramenta interna para a CloudCo foi encerrada.

O [README](README.md) e o [guia de design](DESIGN.md) ainda descrevem a versão interna. A identidade visual e os requisitos da CloudCo deixam de orientar as próximas decisões.

## Público e controle dos dados

Qualquer pessoa ou empresa poderá usar o Notegit. O princípio central é que cada pessoa ou organização mantenha o controle dos próprios dados e possa continuar a usá-los mesmo que deixe de usar o Notegit.

### Cada workspace tem um repositório exclusivo

- Cada workspace usa um repositório do GitHub dedicado aos seus dados e histórico. O código dos projetos fica em repositórios separados.
- O titular do repositório gerencia o compartilhamento pelo GitHub. O Notegit deve respeitar as permissões de cada pessoa para consultar ou alterar os dados.
- Disponibilizar o Notegit para todos não torna públicos os dados de um workspace privado.

### Repositórios de código compartilhados e siglas

Um workspace pode ter vários repositórios de código vinculados. Um mesmo repositório de código pode atender a vários workspaces. Cada workspace continua com seu próprio repositório de dados.

Cada workspace tem uma sigla. Ela precisa ser única entre os workspaces vinculados ao mesmo repositório de código. Workspaces que não compartilham repositórios de código podem usar a mesma sigla.

O identificador de uma tarefa combina a sigla do workspace com o número da tarefa. Por exemplo, se Financeiro e Comercial compartilham o repositório `empresa/backend`, a branch `tarefa/FIN-322` identifica a tarefa 322 do Financeiro e `tarefa/COM-322` identifica a tarefa 322 do Comercial.

### Nomes de branches

O Notegit reconhece o identificador completo da tarefa em qualquer posição do nome da branch. Cada equipe pode manter sua convenção de nomes, sem configurar prefixos ou padrões no Notegit.

Todas estas branches identificam a mesma tarefa `FIN-322`.

- `FIN-322`
- `fix/FIN-322`
- `feature/FIN-322-exportar-relatorio`
- `hotfix/corrigir-login-FIN-322`

### Automações padrão de cada quadro

Cada quadro novo começa com regras de automação predefinidas para os repositórios de código vinculados. A equipe pode personalizar ou desativar cada regra naquele quadro, inclusive escolher as colunas de destino das movimentações. As alterações valem apenas para o quadro configurado.

| Evento no GitHub | Ação padrão no Notegit |
| --- | --- |
| Criação de uma branch | Mover o cartão para **Em andamento** |
| Criação de uma branch para uma tarefa sem responsável principal | Atribuir a tarefa a quem criou a branch, se essa pessoa tiver acesso ao workspace |
| Abertura de um PR em rascunho | Manter o cartão em **Em andamento** |
| Abertura de um PR pronto para revisão ou mudança de rascunho para pronto | Mover o cartão para **Em revisão** |
| Abertura de um PR, inclusive em rascunho, para uma tarefa sob responsabilidade de outra pessoa | Incluir o autor do PR como colaborador se ele tiver acesso ao workspace |
| Solicitação de alterações na revisão | Mover o cartão para **Em andamento** |
| Aprovação de todos os pull requests abertos da tarefa | Mover o cartão para **Aguardando merge** |
| Fechamento do último PR aberto da tarefa sem merge | Mover o cartão de volta para **Em andamento** |
| Merge do pull request | Encerrar as tarefas marcadas, respeitando as proteções da coluna e a regra de dependências |
| Merge do último PR aberto da tarefa com o checkbox desmarcado | Voltar para **Em andamento** e exibir um aviso no cartão |

### Proteções independentes por coluna

A equipe pode ativar uma, ambas ou nenhuma das proteções em cada coluna, independentemente do nome.

- **Impedir movimentações automáticas** mantém o cartão na coluna quando um evento do GitHub normalmente o moveria. A equipe ainda pode movê-lo manualmente. Os próximos eventos seguem as regras da coluna de destino.
- **Impedir encerramentos automáticos** mantém a tarefa aberta e preserva seu arquivo Markdown mesmo quando o PR recebe merge com o checkbox marcado.

Por exemplo, a equipe pode bloquear apenas movimentações em **Pausado** e ativar as duas proteções em **Aguardando aprovação do cliente**.

### Avisos de encerramento após um merge

**Último PR integrado com o checkbox desmarcado**

A tarefa continua aberta. Por padrão, o cartão volta para **Em andamento**. Se a coluna atual impedir movimentações automáticas, o cartão permanece nela. Em ambos os casos, o Notegit exibe um aviso discreto no cartão.

> O último PR foi integrado. Deseja encerrar a tarefa?

Se ainda houver outro PR aberto para a mesma tarefa, o Notegit segue as regras de movimentação dos PRs restantes e não exibe esse aviso.

**Checkbox marcado e encerramento bloqueado pela coluna**

Se o checkbox da tarefa estava marcado e a coluna impediu o encerramento no momento do merge, o cartão continua aberto. Quando a equipe o move para uma coluna que permite encerramentos automáticos, o Notegit exibe um aviso no próprio cartão.

> O PR vinculado a esta tarefa já foi integrado.

Os dois avisos oferecem as mesmas ações.

- **Encerrar tarefa** permite escolher o motivo do encerramento e remove o arquivo Markdown do quadro, preservando o histórico no Git.
- **Ignorar** dispensa o aviso desse merge e mantém a tarefa aberta. As automações futuras continuam valendo.

### Movimentação de cartões com vários PRs

Para decidir a coluna de uma tarefa, o Notegit considera todos os PRs abertos ligados a ela, inclusive em repositórios diferentes. A etapa que ainda exige trabalho tem prioridade, independentemente da ordem dos eventos.

Com as automações padrão, o Notegit aplica a primeira condição válida da tabela.

| Situação dos PRs abertos da tarefa | Coluna |
| --- | --- |
| Pelo menos um PR está em rascunho ou tem alterações solicitadas ainda pendentes | **Em andamento** |
| Pelo menos um PR aguarda aprovação | **Em revisão** |
| Há pelo menos um PR aberto e todos os abertos estão aprovados | **Aguardando merge** |

Por exemplo, se o frontend recebe aprovação enquanto o backend ainda precisa de ajustes, o cartão permanece em **Em andamento**. Essa prioridade vale para a movimentação entre colunas. O encerramento segue as regras abaixo.

### Fechamento de um PR sem merge

Fechar um PR sem merge mantém a tarefa aberta, mesmo que o checkbox esteja marcado. Se ainda houver outros PRs abertos para a tarefa, o Notegit determina a coluna com base nos que restaram.

Quando o último PR aberto é fechado sem merge, o cartão volta por padrão para **Em andamento**. A equipe pode escolher outra coluna de destino ou desativar a regra por quadro. Se a coluna atual impedir movimentações automáticas, o cartão permanece nela.

### Automação de tarefas por pull request

Quando vários pull requests estão ligados à mesma tarefa, o desenvolvedor escolhe explicitamente qual deles encerra o cartão. A ordem dos merges não determina essa escolha.

1. O Notegit gera um identificador para a tarefa, por exemplo, `FIN-322`.
2. A pessoa cria uma branch como `tarefa/FIN-322` em um repositório de código vinculado e abre um pull request.
3. O GitHub avisa o Notegit por [webhook](https://docs.github.com/en/webhooks/webhook-events-and-payloads#pull_request) quando o pull request é aberto. O Notegit identifica as tarefas pelo nome da branch e [acrescenta um checkbox desmarcado por tarefa ao fim da descrição](https://docs.github.com/en/rest/pulls/pulls#update-a-pull-request).
4. O desenvolvedor marca o checkbox apenas no pull request que deve encerrar a tarefa. Os demais pull requests podem receber merge sem encerrar o cartão.
5. Quando o pull request indicado recebe merge, o Notegit verifica se a automação de encerramento está ativa no quadro e se a coluna atual e a regra de dependências permitem o encerramento. Se todas as condições forem atendidas, o Notegit exclui o arquivo Markdown do cartão no repositório do workspace. O histórico do Git preserva as versões anteriores. Aprovar o pull request ou fechá-lo sem merge mantém o cartão no quadro.

### Um checkbox independente por tarefa

Para ativar a automação em um repositório vinculado, a GitHub App precisa de permissão para editar pull requests. A automação preserva a descrição original e os modelos da equipe. Ela dispensa alterações nos arquivos do projeto, evita duplicar o checkbox se o evento se repetir e deixa intactos os PRs sem uma tarefa identificada.

No momento do merge, o Notegit avalia a marcação e as proteções de cada cartão separadamente. Se nenhuma tarefa estiver marcada, todos os cartões continuam abertos. Os checkboxes evitam o uso de [palavras-chave que fecham issues do GitHub](https://docs.github.com/pt/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue), como `Closes #322`.

Por exemplo, a branch `fix/FIN-322-FIN-323` gera dois checkboxes, ambos inicialmente desmarcados. Com a automação ativa e o encerramento permitido nas duas colunas, marcar apenas o primeiro encerra `FIN-322` no merge e mantém `FIN-323` aberta.

```markdown
- [x] Notegit — Encerrar FIN-322 ao fazer merge
- [ ] Notegit — Encerrar FIN-323 ao fazer merge
```

### Privacidade das tarefas nos pull requests

Por padrão, o Notegit acrescenta apenas os checkboxes com os identificadores das tarefas à descrição do PR. Quem administra o workspace pode escolher, para cada repositório de código vinculado, se o Notegit também deve incluir o título da tarefa, o link para o cartão ou ambos.

Essa escolha vale apenas para o repositório configurado. Quem lê o PR pode ver as informações incluídas na descrição, mesmo sem acesso ao workspace. Para abrir o cartão pelo link interno do PR, a pessoa precisa ter acesso ao workspace.

### Primeiro acesso sem workspace

Quem ainda não tem um workspace encontra uma tela de boas-vindas com dois caminhos.

- **Criar meu workspace** inicia a configuração do primeiro workspace e do repositório exclusivo que armazenará seus dados no GitHub.
- **Experimentar o Notegit** abre um quadro interativo com tarefas fictícias. A pessoa pode explorar o produto antes de fazer login, sem conectar um repositório.

### Configuração do repositório do workspace

Ao escolher **Criar meu workspace**, a pessoa tem dois caminhos.

- **Criar novo repositório** é a opção recomendada. O Notegit cria e configura automaticamente um repositório dedicado ao workspace na conta pessoal ou na organização do GitHub escolhida pela pessoa. A visibilidade padrão é privada.
- **Conectar repositório existente** permite usar um repositório que a pessoa já reservou para o Notegit. Se ele já contiver um workspace do Notegit, a aplicação abre os dados existentes e preserva o histórico. Isso permite retomar o trabalho após migrar o repositório.

### Validação de repositórios existentes

Antes de criar um workspace, o Notegit verifica se o repositório selecionado já contém um workspace do Notegit. Nesse caso, abre o workspace existente sem reinicializá-lo.

Para iniciar um novo workspace, o Notegit aceita repositórios vazios ou que contenham apenas arquivos convencionais de inicialização, como `README.md`, `LICENSE` e `.gitignore`. Esses arquivos são preservados.

Se encontrar outros conteúdos, o Notegit mantém o repositório intacto, explica por que ele é incompatível e oferece a opção de selecionar outro repositório ou criar um novo.

### Workspaces públicos e página compartilhável

O Notegit aceita repositórios privados e públicos para armazenar workspaces. Ao escolher um repositório público, a pessoa precisa confirmar que entende que qualquer pessoa poderá consultar os dados do workspace no GitHub.

Quem administra um workspace público pode publicar uma página compartilhável no Notegit. A publicação exige confirmação explícita. Qualquer pessoa com o link pode consultar a página sem login, em modo somente leitura.

Quem administra o workspace escolhe quais quadros aparecem na página pública e pode gerar um link individual para cada quadro publicado. O link abre diretamente o quadro escolhido, também sem login e em modo somente leitura.

A seleção vale apenas para a página do Notegit. Os arquivos de todos os quadros continuam acessíveis no repositório público do GitHub, inclusive quando a página está desativada.

### Campos visíveis nos cartões públicos

Quem administra o workspace pode escolher, em cada quadro publicado, quais campos os visitantes veem no Notegit. A mesma configuração vale para o acesso pela página do workspace e pelo link individual do quadro.

| Campo | Visibilidade padrão |
| --- | --- |
| Identificador | Visível |
| Título | Visível |
| Descrição Markdown | Visível |
| Status | Visível |
| Etiquetas | Visível |
| Prioridade | Oculto |
| Responsáveis | Oculto |
| Prazos | Oculto |
| Branches e pull requests | Oculto |

Ocultar um campo na interface do Notegit não altera o conteúdo nem a visibilidade dos arquivos no repositório público do GitHub.

### Visualizações dos quadros públicos

Para cada quadro publicado, quem administra o workspace escolhe quais visualizações habilitar entre **Kanban**, **Lista** e **Prazos** e define qual delas aparece primeiro. Os visitantes podem alternar entre as visualizações habilitadas, sempre em modo somente leitura.

Todas as visualizações respeitam a visibilidade dos campos definida para o quadro. A visualização **Prazos** só pode ficar habilitada enquanto o campo de prazos estiver público.

### Busca, filtros e links em quadros públicos

Os visitantes podem buscar cartões por texto, aplicar filtros e compartilhar um link que reproduz a busca e os filtros selecionados. Por exemplo, um projeto pode incluir no README um link para os cartões com a etiqueta `bug` na coluna **Em andamento**.

A busca e os filtros consideram apenas os campos públicos do quadro. Ao abrir um link compartilhado, o Notegit respeita as configurações de visibilidade atuais, inclusive se um campo tiver sido ocultado depois da criação do link.

### Página pública de um cartão

Cada cartão de um quadro publicado pode ser compartilhado por um link público próprio. O link abre uma página dedicada à tarefa, sem exigir login e em modo somente leitura.

A página exibe apenas os campos que o quadro permite mostrar no momento da consulta. Quando a descrição está pública, o Notegit apresenta o Markdown formatado. O botão **Ver quadro completo** leva à página pública do quadro.

### Links públicos de tarefas encerradas

Enquanto o quadro permanecer publicado, o mesmo link continua abrindo a página do cartão após o encerramento. O Notegit recupera do histórico do Git a última versão do cartão antes da remoção do arquivo Markdown. A página indica a data e o motivo do encerramento, respeitando a visibilidade dos campos. Somente tarefas com o motivo **Concluída** são apresentadas como entregues.

A página respeita as configurações de visibilidade vigentes no momento da consulta. Se o administrador ocultar um campo depois do encerramento, esse campo também deixa de aparecer na página da tarefa encerrada.

### Histórico público de tarefas encerradas

Os visitantes podem encontrar tarefas encerradas pela busca e pelos filtros do quadro público. Quem administra o workspace também pode habilitar ou desabilitar a seção **Encerradas** em cada quadro publicado.

A seção agrupa as tarefas por mês e ano de encerramento, das mais recentes para as mais antigas. Cada item leva à página pública do cartão. A lista, a busca e os filtros respeitam os campos visíveis no quadro.

Quem administra o workspace escolhe, em cada quadro publicado, quais motivos de encerramento aparecem na seção **Encerradas**, na busca e nos filtros públicos. A mesma seleção vale para os três. Por padrão, entre as tarefas encerradas, os visitantes encontram apenas as concluídas.

| Motivo | Exibir no histórico, na busca e nos filtros públicos por padrão |
| --- | --- |
| Concluída | Sim |
| Cancelada | Não |
| Duplicada | Não |
| Não planejada | Não |

Desabilitar a seção remove a lista cronológica. A busca e os filtros públicos continuam respeitando a seleção de motivos do quadro.

Enquanto o quadro permanecer publicado, os links individuais continuam funcionando mesmo para tarefas com motivos ocultos. Por exemplo, se a equipe ocultar **Cancelada**, uma tarefa cancelada sai da lista e dos resultados públicos. Quem tiver o link direto ainda poderá consultar os campos públicos do cartão.

### Dados da demonstração e importação opcional

O Notegit salva o quadro de demonstração localmente no navegador para que a pessoa possa continuar o teste depois de fechar a página. O quadro distingue as tarefas criadas pela pessoa dos exemplos fictícios.

Ao criar o primeiro workspace, a pessoa escolhe o que deseja levar para o GitHub.

- **Importar apenas as tarefas que criei** leva as tarefas criadas durante o teste e deixa de fora os exemplos fictícios.
- **Importar o quadro completo** leva as colunas e todas as tarefas do quadro, inclusive os exemplos que ainda estiverem nele.
- **Começar do zero** cria o workspace sem importar dados da demonstração.

O Notegit só envia dados da demonstração ao GitHub quando a pessoa escolhe uma das opções de importação.

### Página inicial e preferência de entrada

Ao voltar ao Notegit sem seguir um link direto, a pessoa vê por padrão uma página inicial personalizada. Ela reúne **Minhas tarefas**, destaca as tarefas atrasadas e as próximas do vencimento e mostra os quadros favoritos e recentes, as atividades recentes e os workspaces disponíveis.

Nas preferências individuais, cada pessoa pode manter a página inicial como tela de entrada, escolher um quadro específico ou voltar sempre ao último quadro acessado.

### Abrangência da busca global

Ao abrir a busca global com `Ctrl + K`, a pessoa pesquisa por padrão em todos os quadros do workspace atual. Ela pode selecionar outro workspace específico ou pesquisar em todos os workspaces aos quais tem acesso. A seleção vale tanto para tarefas abertas quanto para encerradas.

### Busca e comandos na mesma janela

A janela de `Ctrl + K` usa um único campo para buscar tarefas e encontrar ações rápidas. Os resultados aparecem agrupados por categoria, como **Tarefas** e **Comandos**. A pessoa pode digitar o nome de uma ação diretamente, sem precisar de um prefixo.

Por exemplo, ao digitar “relatório”, a pessoa pode encontrar cartões sobre relatórios. Ao digitar “criar”, pode encontrar os comandos **Criar tarefa** e **Criar quadro**, além dos cartões que contêm esse termo. Outros exemplos de comandos são **Trocar workspace**, **Minhas tarefas**, **Alternar tema** e **Abrir histórico**.

### Central de notificações

O ícone de sino abre uma central de notificações dedicada. Cada pessoa pode distinguir as notificações lidas das não lidas, filtrar a lista e configurar suas preferências individuais.

Por padrão, a central reúne as notificações de todos os workspaces aos quais a pessoa tem acesso e identifica a origem de cada aviso. A pessoa pode filtrar a lista por workspace e silenciar cada workspace individualmente. Essas preferências valem apenas para quem as configurou.

A central reúne avisos sobre atribuições de tarefas, prazos próximos, inclusões de colaboradores, falhas de automação e encerramentos que aguardam confirmação. Os avisos de encerramento também continuam visíveis nos respectivos cartões.

### Canais de notificação da primeira versão

A central do Notegit é o canal padrão. Cada pessoa pode ativar também as notificações do navegador. Quem preferir manter esses alertas desativados continua recebendo os avisos na central.

O envio de notificações por e-mail fica fora da primeira versão e poderá ser reavaliado no futuro.

### Preferências de notificações do navegador

Ao ativar as notificações do navegador, cada pessoa começa com a seleção recomendada abaixo e pode ativar ou desativar cada tipo de alerta individualmente. Essas preferências valem apenas para o navegador. Os avisos continuam disponíveis na central do Notegit.

| Evento | Alerta inicial no navegador |
| --- | --- |
| Tarefa atribuída a mim | Ativado |
| Prazo próximo | Ativado |
| Prazo vencido | Ativado |
| Falha de automação | Ativado |
| Solicitação de encerramento | Ativado |
| Movimentação de cartão | Desativado |
| Alteração de descrição | Desativado |
| Inclusão de colaboradores | Desativado |

### Privacidade das notificações do navegador

Cada pessoa escolhe o nível de detalhe dos alertas do navegador.

- **Genérico (padrão)** mostra o nome do Notegit e o tipo de evento, como “Uma nova tarefa foi atribuída a você”. O aviso omite o workspace, o identificador e o título do cartão, além dos nomes das pessoas envolvidas.
- **Detalhado** pode incluir o nome do workspace, o identificador e o título do cartão e o nome de quem realizou a ação.

### Silenciamento por workspace

Ao silenciar um workspace, a pessoa pode escolher **por 1 hora**, **por 8 horas**, **até amanhã**, **por 7 dias**, **até uma data personalizada** ou **até reativar manualmente**. Nas opções com prazo, os avisos voltam automaticamente ao fim do período escolhido.

Enquanto um workspace estiver silenciado, a central continua registrando os novos avisos dele. Esses avisos ficam fora da lista principal e do contador do sino. Para consultá-los, basta selecionar o workspace silenciado no filtro da central.

### Resumo ao fim do silenciamento

Quando o prazo termina ou a pessoa reativa os avisos manualmente, a central agrupa as notificações ainda não lidas daquele período em um único resumo por workspace. Se não houver avisos pendentes, o resumo não aparece. As novas notificações voltam a aparecer normalmente.

O resumo mostra a quantidade de avisos por tipo, como tarefas atribuídas, tarefas encerradas e prazos vencidos. Ele ocupa uma única entrada na lista principal e conta como uma notificação no sino.

- **Ver todas** abre a lista de notificações incluídas no resumo.
- **Marcar como lidas** marca o resumo e os avisos agrupados como lidos, sem afetar notificações posteriores ou de outros workspaces.

### Responsável principal, colaboradores e Minhas tarefas

Cada cartão pode ter um único responsável principal e vários colaboradores. O responsável principal responde pela entrega e os colaboradores participam da execução.

Para ambos os papéis, a equipe pode selecionar uma conta do GitHub com acesso ao workspace ou digitar o nome de alguém, inclusive de uma pessoa externa. A interface distingue uma conta vinculada de um nome preenchido manualmente. Registrar um nome não envia convite nem concede acesso ao workspace.

**Minhas tarefas** reúne os cartões em que a conta do GitHub usada para entrar no Notegit aparece como responsável principal ou como colaboradora. A lista indica o papel da pessoa em cada cartão. Um nome digitado manualmente não cria esse vínculo, mesmo que coincida com o nome ou o login da pessoa.

### Atribuição padrão de novas tarefas

Cada quadro define o que acontece quando alguém cria um cartão sem escolher o responsável principal. A equipe pode selecionar uma das três opções.

- Deixar a tarefa sem responsável.
- Atribuir a tarefa a quem criou o cartão.
- Atribuir a tarefa a uma pessoa específica definida nas configurações do quadro.

Se a pessoa escolher um responsável ao criar o cartão, essa escolha prevalece sobre o padrão do quadro.

### Atribuição automática pela criação de uma branch

Quando alguém cria uma branch em um repositório vinculado, o Notegit verifica cada tarefa identificada no nome da branch. Se o cartão estiver sem responsável principal e a conta do GitHub de quem criou a branch tiver acesso ao workspace, essa pessoa assume a tarefa como responsável principal.

A automação preserva qualquer responsável já definido, inclusive um nome preenchido manualmente. A regra vem ativada por padrão e a equipe pode desativá-la por quadro, independentemente da regra que move o cartão para **Em andamento**.

### Inclusão automática de colaboradores

Quando a tarefa já tem outro responsável principal, o Notegit inclui como colaborador quem abre um PR vinculado à tarefa, desde que essa pessoa tenha acesso ao workspace. Criar a branch por si só mantém a lista de colaboradores inalterada. A equipe pode desativar essa automação por quadro.

Por exemplo, se Ana é responsável por `FIN-322` e Bruno cria a branch `feature/FIN-322`, Ana continua responsável. Bruno entra como colaborador assim que abre o PR, mesmo em rascunho. Se ele abrir outros PRs para a mesma tarefa, seu nome aparece uma única vez.

Se esse for o único PR da tarefa, o cartão permanece na coluna **Em andamento** enquanto o PR estiver em rascunho. Quando Bruno marcar o PR como pronto para revisão, o cartão passa para **Em revisão**, respeitando as automações do quadro e as proteções da coluna.

### Mover e duplicar tarefas entre quadros

O menu do cartão oferece as ações **Mover** e **Duplicar** para levar uma tarefa a outro quadro do mesmo workspace.

| Informação | Mover | Duplicar |
| --- | --- | --- |
| Cartão original | Passa para o quadro de destino | Permanece no quadro de origem |
| Identificador | Mantém o mesmo | A cópia recebe um novo identificador |
| Descrição Markdown | Preservada | Selecionada para cópia por padrão |
| Histórico | Preservado | A cópia inicia seu próprio histórico |
| Dependências | Preservadas | A pessoa escolhe se deseja copiá-las |

Ao mover ou duplicar uma tarefa, o Notegit pré-seleciona a coluna do quadro de destino que tem o mesmo nome da coluna de origem. Se não houver uma coluna com esse nome, pré-seleciona a primeira coluna do quadro de destino. Em ambos os casos, a pessoa pode escolher outra coluna antes de confirmar.

### Campos incluídos na duplicação

Ao escolher **Duplicar**, a pessoa pode marcar ou desmarcar cada campo antes de confirmar. A seleção inicial determina quais dados a nova tarefa recebe do cartão original.

| Campo | Copiar por padrão |
| --- | --- |
| Título | Sim |
| Descrição Markdown | Sim |
| Etiquetas | Sim |
| Prioridade | Sim |
| Responsável principal | Não |
| Colaboradores | Não |
| Prazo | Não |
| Dependências | Não |

O identificador e o histórico ficam fora dessa seleção. A cópia sempre recebe um novo identificador e inicia seu próprio histórico.

Se a pessoa optar por não copiar o **Responsável principal**, o Notegit mostra a atribuição sugerida pela regra do quadro de destino. Antes de confirmar a duplicação, a pessoa pode aceitar a sugestão, escolher outro responsável ou deixar a cópia sem responsável. A escolha vale apenas para a nova tarefa.

### Modelos de tarefas

A equipe pode criar um modelo do zero ou salvar um cartão existente como modelo. O modelo pode incluir descrição em Markdown, checklist, etiquetas e prioridade predefinida.

Ao salvar o modelo, a pessoa escolhe onde ele estará disponível.

- **Neste quadro** disponibiliza o modelo apenas no quadro escolhido.
- **Em todo o workspace** permite usar o mesmo modelo em qualquer quadro do workspace.

O Notegit armazena os modelos como arquivos Markdown no repositório do workspace. Assim, a equipe pode consultar o histórico de alterações e levar os modelos junto com as tarefas ao migrar o repositório.

### Tarefas recorrentes a partir de modelos

A equipe pode agendar a criação periódica de cartões a partir de um modelo. Para cada recorrência, escolhe uma das duas modalidades.

- **Automática** — na data programada, o Notegit cria um novo cartão a partir do modelo.
- **Com confirmação** — na data programada, o Notegit envia uma notificação perguntando se deve criar o cartão daquela ocorrência. O cartão só é criado após a confirmação.

### Destinatários dos pedidos de confirmação

Na modalidade **Com confirmação**, a equipe pode selecionar uma ou mais pessoas para receber os pedidos de cada recorrência. Quem cria a recorrência já vem pré-selecionado e pode alterar a lista.

### Ações na notificação de uma ocorrência

Cada destinatário pode escolher uma das três ações enquanto o pedido estiver pendente.

- **Criar tarefa** cria um único cartão para a ocorrência e resolve o pedido para todos. Mesmo que duas pessoas confirmem ao mesmo tempo, o Notegit cria apenas um cartão.
- **Ignorar para mim** dispensa apenas a notificação de quem escolheu a ação. Os demais destinatários ainda podem responder ao pedido.
- **Pular ocorrência** pede uma confirmação adicional e avisa que a decisão afeta toda a equipe. Após a confirmação, o pedido é encerrado para todos sem criar o cartão. A ocorrência pulada não conta para o limite da série e as próximas datas permanecem agendadas.

### Validade dos pedidos de confirmação

Quando chega a próxima ocorrência da mesma série, o pedido anterior sem resposta expira automaticamente. Um pedido expirado não pode mais ser confirmado, não gera cartão e não conta para o limite de ocorrências.

### Recorrências com cartões pendentes

Para cada recorrência, a equipe escolhe o que fazer se houver um cartão aberto de uma ocorrência anterior da mesma série.

- **Seguir a programação (padrão)** — na modalidade automática, o Notegit cria um novo cartão. Na modalidade com confirmação, envia o pedido de confirmação normalmente.
- **Pular a ocorrência** — o Notegit deixa passar aquela data sem criar um cartão nem solicitar confirmação. Na próxima data programada, verifica novamente se há pendências.

Cartões de outras recorrências não interferem nessa decisão, mesmo que usem o mesmo modelo.

### Prazos de tarefas recorrentes

A equipe escolhe uma regra de vencimento para cada recorrência. O Notegit usa a data programada de cada ocorrência como referência e oferece seis opções.

- Sem prazo.
- No mesmo dia da ocorrência.
- Após um número definido de dias corridos.
- Após um número definido de dias úteis.
- Em um dia da semana escolhido pela equipe.
- No último dia do mês.

Por exemplo, para um relatório semanal programado para segunda-feira, a equipe pode escolher sexta-feira como dia de entrega.

### Calendário de dias úteis do workspace

Na primeira versão, cada workspace terá um calendário próprio, salvo em seu repositório Git. A equipe escolhe quais dias da semana são úteis e cadastra os feriados manualmente. O cálculo de prazos em dias úteis considera apenas os dias da semana selecionados e exclui os feriados cadastrados.

Por exemplo, se a equipe trabalha de segunda a sexta e cadastrou a próxima segunda-feira como feriado, um prazo de um dia útil a partir de sexta-feira vence na terça-feira.

### Ajuste de vencimentos em dias não úteis

Para cada recorrência, a equipe escolhe o que fazer quando o vencimento cai em um dia não útil no calendário do workspace.

- **Manter a data original (padrão)** preserva o vencimento calculado.
- **Antecipar** muda o vencimento para o dia útil anterior.
- **Adiar** muda o vencimento para o próximo dia útil.

O ajuste altera apenas o vencimento do cartão. A data programada para criar a tarefa ou solicitar confirmação permanece a mesma.

### Edição de tarefas recorrentes

Ao editar uma ocorrência, a pessoa escolhe a quais datas a mudança se aplica. O Notegit preserva o histórico das ocorrências passadas.

- **Apenas esta ocorrência** limita a mudança à ocorrência selecionada.
- **Esta e as próximas ocorrências** aplica a mudança a partir da ocorrência selecionada, inclusive.
- **Todas as ocorrências futuras da série** aplica a mudança a partir da próxima ocorrência agendada, mesmo que ela seja anterior à selecionada.

Por exemplo, se as próximas reuniões estão marcadas para os dias 7, 14 e 21 e a pessoa edita o horário da reunião do dia 14, a primeira opção altera apenas o dia 14. A segunda altera as reuniões do dia 14 em diante. A terceira já altera a do dia 7 e todas as seguintes.

### Pausa e retomada de recorrências

A equipe pode pausar uma série por um período determinado, até uma data específica ou até que alguém a reative manualmente. Nas duas primeiras opções, a série volta a ficar ativa automaticamente ao fim da pausa.

Durante a pausa, o Notegit ignora as ocorrências previstas para o período. Ao retomar a série, segue a programação a partir da próxima ocorrência, sem criar cartões nem enviar pedidos de confirmação referentes às datas que passaram.

### Encerramento de recorrências

Ao criar uma recorrência, a equipe escolhe quando a série termina.

- **Sem data de término** — a série continua até que alguém a encerre manualmente.
- **Em uma data específica** — a equipe define a data final da série.
- **Após um número de ocorrências** — a série termina quando o Notegit cria a quantidade de cartões definida pela equipe.

Cada cartão da série conta uma vez, no momento da criação. Datas puladas por pausa ou por pendências anteriores e pedidos de confirmação que não geram cartão ficam fora da contagem.

Por exemplo, se uma série mensal tem limite de 12 cartões e dois dos primeiros 12 meses passam sem criação, a contagem fica em 10 de 12. A série segue o calendário normal até criar os dois cartões restantes.

### Fuso horário das recorrências

Por padrão, cada recorrência segue o fuso horário do workspace. A equipe pode escolher outro fuso para uma recorrência específica sem alterar os demais agendamentos. O fuso da recorrência determina quando o Notegit cria o cartão ou envia o pedido de confirmação.

Quando o fuso da pessoa difere do fuso da recorrência, o Notegit exibe o horário local em destaque. A pessoa pode consultar o horário original e o fuso do agendamento em uma dica de contexto (tooltip) ou nos detalhes da tarefa. A conversão para o horário local mantém o agendamento original.

### Vínculos e dependências entre tarefas

Na primeira versão, uma tarefa pode depender de outra do mesmo quadro ou de qualquer outro quadro do mesmo workspace. Dependências entre workspaces diferentes ficam fora desta versão. Assim, cada workspace mantém suas dependências no próprio repositório Git.

Os cartões mostram o tipo de vínculo com cada tarefa associada. Por exemplo, se a integração do frontend (`FIN-323`) depende da API de pagamentos (`FIN-322`), os dois cartões mostram a mesma dependência em sentidos opostos.

| Indicador no cartão | Significado |
| --- | --- |
| Relacionada a | As tarefas compartilham contexto, sem exigir uma ordem de execução. |
| Bloqueada por | `FIN-323` depende de `FIN-322`. |
| Bloqueia | `FIN-322` precisa ser concluída para liberar `FIN-323`. |
| Duplicada de | O cartão aponta para a tarefa original. |

A regra **Impedir conclusão com dependências pendentes** vem desativada por padrão. Os indicadores aparecem mesmo com a regra desativada. Quando ativa, a regra bloqueia apenas o motivo **Concluída** enquanto houver pelo menos uma dependência pendente em **Bloqueada por**. Isso vale tanto para a conclusão manual quanto para a automática por merge, mesmo com o checkbox marcado.

A equipe pode encerrar a tarefa como **Cancelada**, **Duplicada** ou **Não planejada** sem concluir as dependências. Para marcar uma duplicata, é preciso indicar a tarefa original e garantir que a transferência dos vínculos não crie um ciclo.

### Prevenção de dependências circulares

Antes de criar, alterar ou transferir uma dependência, o Notegit verifica se alguma tarefa passaria a depender de si mesma, direta ou indiretamente. Se detectar um ciclo, impede a operação e mostra visualmente a sequência de tarefas que formaria o ciclo. A pessoa pode revisar e corrigir os vínculos na mesma tela antes de tentar novamente.

Essa validação também se aplica à transferência automática de dependências ao encerrar uma duplicata. Se a transferência criar um ciclo, o cartão permanece aberto e os vínculos originais são preservados até a correção.

### Dependência cancelada

Se a equipe cancelar a tarefa que bloqueia outra, o Notegit mantém a dependência pendente até que a equipe decida como resolver a situação. O cartão dependente exibe o aviso mesmo quando a regra de impedir a conclusão está desativada.

> **Dependência cancelada**
>
> A tarefa FIN-322 foi cancelada.

No cartão dependente (`FIN-323`), a equipe pode escolher uma das três ações.

- **Remover dependência** desfaz o vínculo com `FIN-322` e preserva as demais dependências.
- **Substituir dependência** permite escolher outra tarefa no lugar de `FIN-322`.
- **Cancelar esta tarefa** permite cancelar `FIN-323` diretamente pelo aviso, sem remover a dependência de `FIN-322`.

### Motivos de encerramento

Na primeira versão, todos os quadros usam os mesmos quatro motivos predefinidos. Ao encerrar uma tarefa manualmente, a pessoa escolhe um deles.

| Motivo | Quando usar |
| --- | --- |
| Concluída | A equipe terminou o trabalho previsto. |
| Cancelada | A equipe desistiu de uma tarefa que havia planejado. |
| Duplicada | Outro cartão já representa a mesma tarefa. |
| Não planejada | A equipe avaliou a solicitação e decidiu não incluí-la no planejamento. |

Quando o merge de um PR encerra automaticamente uma tarefa, o Notegit registra o motivo **Concluída**. A primeira versão não oferece motivos personalizados.

### Vínculo obrigatório para tarefas duplicadas

Ao escolher o motivo **Duplicada**, a pessoa precisa selecionar a tarefa original antes de confirmar o encerramento. O Notegit registra o vínculo entre os cartões. Quem tem acesso a ambos pode abrir a tarefa original a partir do cartão encerrado.

Por exemplo, ao encerrar `FIN-355` como duplicada de `FIN-322`, o Notegit mantém o vínculo com `FIN-322` para que a equipe possa acompanhar o andamento da solicitação original.

### Transferência de dependências para a tarefa original

Quando uma tarefa é encerrada como **Duplicada**, o Notegit atualiza automaticamente os cartões que dependiam dela. Em cada cartão, o vínculo **Bloqueada por** passa a apontar para a tarefa original. O histórico registra a substituição, com os identificadores da duplicata e da original.

Por exemplo, se `FIN-323` depende de `FIN-322` e a equipe encerra `FIN-322` como duplicada de `FIN-300`, o cartão `FIN-323` passa a depender de `FIN-300`.

### Duplicata pública com tarefa original não publicada

Se o quadro da tarefa original não estiver publicado no Notegit, a página pública da duplicata exibe uma mensagem no lugar do link. O aviso omite o identificador, o título, o nome do quadro e os demais dados da tarefa original.

> **Tarefa duplicada**
>
> Esta solicitação já está sendo acompanhada em outra tarefa, sem página pública no Notegit.

### Consulta de tarefas encerradas

O menu de cada quadro dá acesso à seção **Encerradas**, que reúne as tarefas encerradas daquele quadro. Essas tarefas também aparecem na busca global do Notegit. A equipe pode pesquisar por identificador, título, responsável e período de encerramento.

Por exemplo, ao buscar `FIN-322`, a pessoa pode abrir o cartão encerrado para consultá-lo, reabrir a tarefa ou criar uma tarefa relacionada.

### Retomada de tarefas encerradas

Ao consultar uma tarefa encerrada, a pessoa pode escolher entre duas ações.

- **Reabrir tarefa** restaura o arquivo Markdown do cartão original a partir do histórico do Git. O cartão volta ao quadro com o mesmo identificador.
- **Criar tarefa relacionada** cria um cartão com um novo identificador e um vínculo com a tarefa original, que permanece encerrada.

Por exemplo, se faltou parte da entrega de `FIN-322`, a equipe pode reabrir `FIN-322`. Se o cliente pediu uma melhoria depois da entrega, a equipe pode criar uma nova tarefa vinculada a `FIN-322`.

### Coluna de destino na reabertura

Cada quadro tem uma coluna padrão de reabertura que a equipe pode configurar. Ao escolher **Reabrir tarefa**, a pessoa vê essa coluna pré-selecionada e pode escolher outra do mesmo quadro antes de confirmar. A escolha vale apenas para aquela reabertura e mantém o padrão do quadro para as próximas.

## Como vamos trabalhar

Nesta etapa, vamos discutir o produto e registrar aqui as decisões confirmadas. As mudanças no código ficam para depois da conversa.

## Em aberto

### Como as alterações em um modelo afetam as recorrências existentes?

Se a equipe editar o checklist de um modelo, os próximos cartões de uma série devem usar a versão atualizada, manter a versão original ou seguir uma escolha feita por recorrência?
