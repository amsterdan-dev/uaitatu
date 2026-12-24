# UaiTatu

O UaiTatu é um projeto independente de gestão de tarefas com ASP.NET Core 10, TanStack Start e Solid. Cada coluna é uma pasta e cada cartão é um arquivo Markdown. O Git guarda os dados e o histórico para que a pessoa ou equipe possa levar seu trabalho para outro lugar.

Este [monorepo](docs/decisoes/0002-monorepo-dotnet.md) reúne a [API em C#](back/) e a [interface em TypeScript](front/). O código da aplicação e os dados dos usuários ficam em repositórios distintos. Alguns documentos históricos ainda usam o [nome anterior, Notegit](DECISOES.md#escolha-do-nome-do-produto).

**Código público e testes privados.** A [integração contínua](.github/workflows/verificar.yml) verifica a aplicação em [GitHub Actions](https://github.com/caranguejo-mg/uaitatu/actions/workflows/verificar.yml) com exemplos fictícios. Os repositórios privados de laboratório ficam fora da suíte automática. Consulte o [manual de publicação e laboratório](docs/testes/publicacao-codigo.md) e a [aula 39](docs/curso/39-publicacao-codigo.md). A visibilidade do código não abre o beta nem altera a visibilidade de nenhum workspace.

**Em desenvolvimento.** A [primeira etapa do beta foi validada localmente](MANUTENCAO.md#recuperação-do-workspace-numerado). Os [testes da etapa 2](BETA.md#ordem-de-implementação) verificaram o [login, a ativação e o Kanban individual](#login-individual-com-github) em desenvolvimento. Uma instância abre um repositório local ou do GitHub. A demonstração tem três quadros, dez cartões numerados e histórico local. O protótipo com chave compartilhada continua disponível em instância separada. Consulte o [andamento do beta](BETA.md#ordem-de-implementação).

A etapa 3 já tem [migração real e vínculo aprovado por duas contas](MANUTENCAO.md#duas-administrações-e-migração-real). O [webhook temporário de repositório](MANUTENCAO.md#entregas-reais-no-laboratório-público) recebeu `ping` e `push` do GitHub. O [ensaio da GitHub App](MANUTENCAO.md#automações-reais-de-branch-pr-e-merge) confirmou a movimentação de cartões desde a criação da branch até o merge de um PR real. A [prova com duas contas](MANUTENCAO.md#revisões-reais-com-duas-contas) confirmou pedidos de alterações, aprovação e fechamento sem merge. A [revogação durante a revisão](MANUTENCAO.md#revogação-durante-o-processamento-de-uma-revisão) impediu o movimento do cartão mesmo com a alteração já preparada. Na [recuperação de um merge](docs/curso/31-recuperacao-merge.md), o consumidor retomou a entrega sem duplicar a gravação e preservou o cartão movido durante a falha. A [reversão de código](docs/curso/32-reversao.md) manteve duas tarefas concluídas até a reabertura manual de uma delas. Na etapa 4, a [revisão dos oito critérios](docs/operacao/primeiro-grupo.md) separa o que já foi comprovado do que ainda depende de hospedagem. É possível [ensaiar a fila](docs/testes/ensaio-local.md) e [medir a capacidade em Docker](docs/testes/capacidade.md). O webhook da App e as vagas públicas continuam desligados.

A [prova privada de hospedagem](docs/testes/hospedagem.md) testa HTTPS e persistência sem conta. Com uma sessão real, [medimos o Kanban e as cotas](MANUTENCAO.md#hospedagem-privada-e-cotas-reais). O [Railway](DECISOES.md#escolha-do-railway) foi escolhido para hospedagem. As imagens de produção passaram pelo [ensaio local do Railway](docs/testes/railway.md). Confira [o que falta validar no provedor](MANUTENCAO.md#prontidão-para-o-railway). A aplicação continua local, com a entrada do beta pausada.

O [roteiro anterior da VPS](docs/testes/vps.md#primeira-instalação-na-vps) e o [Compose da VPS](compose.vps.yaml) ficam como referência histórica. Esse Compose publica portas quando iniciado. A [aula 37](docs/curso/37-vps.md) explica o que persiste no PostgreSQL. O Compose de desenvolvimento continua sem banco externo.

Para [mudar de servidor](docs/testes/mudanca-servidor.md), preserve também a fila, os vínculos e o diário das automações. A [aula 36](docs/curso/36-mudanca-servidor.md) simula a troca durante um merge, sem conta de nuvem.

## Documentação do projeto

**[Comece pelo guia de leitura](docs/README.md)** para estudar o domínio, trabalhar com um agente de IA, investigar uma falha ou preparar o curso. Se estiver descobrindo o Git, experimente [mover um cartão sem instalar o aplicativo](docs/curso/01-primeiro-cartao.md).

| Documento | Quando consultar |
| --- | --- |
| [Arquitetura do monorepo](docs/decisoes/0002-monorepo-dotnet.md) | Para entender a divisão entre C#, a interface e os adaptadores de Git. |
| [Decisões de produto](DECISOES.md) | Para entender o que foi decidido, o que está em aberto e o que deve ser preservado. |
| [Formato dos arquivos e recuperação](FORMATO.md) | Para interpretar os arquivos do protótipo e recuperar o histórico sem depender do site. Rascunho para publicação separada durante o beta. |
| [Plano do primeiro beta](BETA.md) | Para conferir o que precisa estar pronto antes da primeira liberação, o que ficou para depois e como validar o fluxo completo. |
| [Guia de manutenção](MANUTENCAO.md) | Para entender o código atual, testar com dados isolados, verificar o formato dos arquivos e recuperar dados. |
| [Atendimento sem acesso ao conteúdo](docs/operacao/suporte.md) | Para investigar um cartão que voltou à origem e orientar o cliente sem abrir seu workspace. |
| [Instruções para agentes](AGENTS.md) | Antes de fazer mudanças com um agente, inclusive na documentação. |
| [Produto](PRODUCT.md) e [design](DESIGN.md) | Para entender a marca, as cores, os temas, as animações e a [revisão de acessibilidade](docs/testes/interface.md). |

A documentação acompanha cada mudança, inclusive depois do lançamento. Consulte o [roteiro de atualização](MANUTENCAO.md#como-manter-a-documentação) ao contribuir.

## Rodar localmente

Na raiz, com o Docker e o plugin Docker Compose v2.22 ou mais recente, execute o comando abaixo. A primeira execução baixa as imagens e dependências. Node.js, .NET e o Git usado pelo servidor ficam nos contêineres.

```sh
docker compose up --build
```

Abra [http://localhost:3001](http://localhost:3001) quando o Vite estiver pronto. O navegador usa somente o front. O servidor do front acessa a API em `http://back:8080` na rede interna. Para trocar a porta local, use `UAITATU_PORT=3101 docker compose up --build` em Bash ou Zsh.

O [Compose padrão](compose.yaml) usa um volume próprio em `/data/repo.git`. Ele ignora as credenciais `TRAMA_*` de um `.env` antigo e mantém intacta a pasta histórica `.kanban-data/` do computador. A demonstração abre sem senha. O projeto de referência `nextjs-jira-clone/` fica fora das imagens.

- Para editar o código com atualização automática, use `docker compose up --build --watch`. O Compose sincroniza fontes e arquivos públicos do front. Mudanças no back recompilam a imagem e reiniciam a API.
- Para parar, use `Ctrl+C` ou `docker compose down`. O volume persiste. **Evite `down -v`**, que apaga o volume. Veja [como copiar e recuperar os dados](MANUTENCAO.md#cópia-e-recuperação).
- Para conferir o último movimento, use `docker compose exec back git --git-dir=/data/repo.git log -1 --name-status -- quadros/`.

### Usar a interface

Em **Quadros → Novo quadro**, escolha nome e cor. A descrição é opcional. Todo quadro novo começa com **A fazer**, **Em andamento** e **Concluído**. Use os três pontos ao lado do título para abrir **Ações do quadro**.

- **Configurar quadro** permite combinar tarefas e tabelas, mostrar ou ocultar descrição, responsável, prioridade, prazo e etiqueta das tarefas e ativar totais e fluxo avançado. A configuração vale para todos. Desativar um tipo bloqueia novas criações desse tipo. Os cartões existentes continuam disponíveis e os valores ocultos ficam guardados no Git.
- **Copiar quadro** repete a organização e as regras no mesmo workspace. Marque **Incluir cartões ativos** para levar também tarefas e tabelas com novas identidades. As tarefas encerradas, as dependências e o histórico de automações ficam na origem.
- Para organizar despesas, renomeie uma coluna para **Janeiro**, habilite tabelas e escolha **Adicionar tabela**. Dê o título **Mercado**, mantenha **Item** e acrescente **Valor** pelo botão **Adicionar campo**. Escolha **Reais (R$)** antes de preencher. Com **Somar valores**, a tabela e a coluna mostram o total. Use **Adicionar linha** para cada compra. Veja a [aula 38](docs/curso/38-quadros.md).

No Kanban, use **Nova coluna** no cabeçalho do quadro. Escolha nome e cor e confirme em **Criar coluna**. Depois de salvar, o quadro mostra a nova etapa. Para criar um cartão, use a ação correspondente na coluna desejada. A criação de colunas também fica em **Ações do quadro**, inclusive em Lista e Prazos. O limite é de 30 colunas por quadro. Se alguma ficar fora da tela, use **Colunas** para ir direto a ela. Também é possível deslizar na horizontal ou usar as setas com foco em **Quadro Kanban**. A busca, os filtros e as visualizações ajudam a localizar o mesmo cartão. É possível mover uma tarefa em **Detalhes**, sem arrastar.

O botão de sol ou lua alterna os temas. A primeira visita acompanha o sistema. Para reduzir as animações, marque **Reduzir movimento neste navegador** em **Repositório e acesso**. A preferência do sistema por menos movimento continua valendo. No Kanban, o tatu sai da serra, caminha pelas bordas dos cartões e alterna o sentido dos saltos entre as colunas. A opção de reduzir movimento também interrompe esse passeio. Confira o aviso de gravação e o histórico para verificar a posição salva. Veja a [aula 14](docs/curso/14-interface.md).

### Verificar a entrega

O [guia do GitHub Actions](docs/operacao/github-actions.md) reúne o que roda por alteração, as medições antes e depois, o ciclo do cache e a projeção para o código privado. A [aula 42](docs/curso/42-franquia-actions.md) mostra como planejar o mês.

Envios à `main` e pull requests destinados a ela executam **Verificar UaiTatu**. O [seletor](scripts/selecionar_ci.py) combina as provas necessárias para os arquivos alterados. Textos comuns dispensam Docker. Contratos, infraestrutura, tags `v*` e execuções manuais pela aba **Actions** acionam toda a suíte. Veja o [manual de seleção e consumo](docs/testes/actions.md) e a [aula 40](docs/curso/40-actions.md). O fluxo dispensa credenciais das Apps e não publica o serviço. Os ensaios com PostgreSQL rodam à parte. Use `python3 -B scripts/ensaio_publicacao.py --railway` para [simular o Railway](docs/testes/railway.md#prova-local-sem-conta) ou omita a opção para [verificar a VPS](docs/testes/vps.md#prova-local). A [aula 43](docs/curso/43-railway.md) explica o caminho do navegador ao banco. A [aula 44](docs/curso/44-saude.md) ensina a diagnosticar uma queda. Para a API e o front, use `/health/live` no [painel do Railway](docs/testes/railway.md#saúde-dos-serviços) e confira `/health/ready` antes de liberar o acesso.

No Actions, o [Docker Bake](docker-bake.hcl) prepara as imagens no mesmo executor. A integração e a API simulada recebem a mesma compilação do front. Dois grupos do Chromium dividem os cenários, cada um com seu servidor. Para repetir em série sem mudar a lista, use `docker compose -p uaitatu-ui -f compose.ui.yaml run --rm --no-deps ui npm run test:serial` depois de construir a imagem. A [aula 41](docs/curso/41-tempo-da-suite.md) ensina a comparar os resultados.

Após `docker compose build`, os comandos abaixo independem de servidor em execução. Refaça o build das imagens após mudar os arquivos se estiver sem `--watch`. Os testes usam dados temporários e respostas simuladas do GitHub.

```sh
docker compose run --rm --no-deps back dotnet test --no-restore -m:1
docker compose run --rm --no-deps front npm run check
docker compose run --rm --no-deps front npm run build
```

Para a interface, use o [Compose de testes](compose.ui.yaml) sozinho. A construção baixa as dependências. Durante os testes, os navegadores, o front compilado e as APIs fictícias rodam no mesmo contêiner, sem rede externa, portas publicadas ou credenciais. O axe-core integra somente o ambiente de testes do navegador. A suíte local usa Python 3, a biblioteca padrão e o Git para conferir os verificadores de criação guiada, escrita, restauração e PR obrigatório com dados fictícios e validar os links internos da documentação.

```sh
docker compose -p uaitatu-ui -f compose.ui.yaml build ui
docker compose -p uaitatu-ui -f compose.ui.yaml run --rm --no-deps ui
python3 -B -m unittest discover -s scripts -p 'test_*.py'
```

Para conferir uma criação, cópia e edição pelo navegador com a API e o Git locais, use o [ensaio de quadros](docs/testes/quadros.md). Ele usa um segundo arquivo Compose e descarta os dados ao remover os contêineres de teste.

Para conferir a publicação, execute também `python3 -B scripts/ensaio_publicacao.py` em Linux com Docker Compose v2 e OpenSSL. Ele inclui o teste .NET de PostgreSQL marcado como ignorado na execução comum, serve HTTPS em rede interna e restaura uma cópia fictícia em banco novo. Confira os [pré-requisitos](docs/testes/vps.md#prova-local).

Os [ensaios sem HTTPS](docs/testes/ensaio-local.md) exercitam as imagens compiladas com limites de recursos e a [entrada do webhook em loopback](docs/testes/ensaio-local.md#entrada-do-webhook-em-loopback). Para testar somente o recebimento, use `python3 -B scripts/ensaio_ingresso.py`. Ele usa chaves fictícias, reserva a porta local 3082 e remove apenas seu ambiente descartável.

**HTTPS opcional com dados fictícios.** O [roteiro do túnel temporário](docs/testes/ensaio-local.md#túnel-temporário-com-dados-fictícios) acrescenta `--tunel-ficticio` ao comando anterior. Isso torna a entrada de teste acessível pela internet durante a prova. A Cloudflare pode ler a mensagem inventada, sua assinatura e metadados de conexão. Use somente a composição descartável do script. Mantenha as Apps reais desligadas desse endereço. A [aula 26](docs/curso/26-tunel.md) explica o percurso da mensagem.

**HTTPS com a chave local.** Para testar uma entrega assinada pelo GitHub sem contratar um domínio, siga o [manual de TLS local](docs/testes/tls-local.md). O modo `--tls-local` usa um cliente verificado em um contêiner descartável. A opção adicional `--github-publico` cria e remove um webhook apenas no laboratório público de treinamento. A [aula 27](docs/curso/27-https-local.md) explica como conferir o certificado, a entrega e a preservação do Git.

O [ensaio de revogação](docs/testes/revogacao.md) é opcional e tem efeito real no GitHub. O complemento [compose.revogacao.yaml](compose.revogacao.yaml) invalida um token do login indicado após a leitura. Use-o apenas no procedimento dedicado.

O [manual de testes para pessoas e agentes](docs/testes/README.md) indica o que cada suíte prova, como testar o login e como conduzir as verificações que dependem do GitHub.

Este ambiente usa o SDK e o servidor de desenvolvimento do Vite. Não publique essas portas na internet. Para investigar uma falha, siga o [teste isolado](MANUTENCAO.md#teste-local-isolado).

## Login individual com GitHub

O [complemento de login](compose.login.yaml) habilita **Entrar com GitHub** e **Experimentar o UaiTatu**. A conta autenticada pode consultar as instalações da App, verificar suas permissões, solicitar uma vaga local, ativar o workspace, abrir o Kanban e sair. Quem administra os dados também pode [baixar o backup](#backup-administrativo). O botão de demonstração abre um ambiente temporário compartilhado nesta instância. Reiniciar a API descarta o acesso à sessão e à demonstração anterior. Use apenas dados fictícios. O Compose padrão continua abrindo a demonstração persistente.

Para testar sem conta nem credenciais, siga o [ensaio isolado do login](MANUTENCAO.md#ensaio-isolado-do-login). Para o fluxo real de desenvolvimento, use a **UaiTatu Dev**. O [login real foi validado no Chrome](MANUTENCAO.md#login-real-com-a-uaitatu-dev). Se o ambiente já tiver o retorno e o segredo configurados, reutilize-os e vá direto ao comando de inicialização.

1. Confira na App privada o **Client ID** e a **Redirect URI** (Callback URL) exata `http://localhost:3001/auth/github/callback`, sem curingas. Mantenha a expiração de tokens ativa. O fluxo dispensa Device Flow, OAuth durante a instalação, webhook e permissões adicionais.
2. Se ainda não houver segredo, use **Credentials → Client secrets → New secret**. Guarde o **Client secret** dessa App em arquivo de texto fora do projeto, acessível apenas ao titular e para leitura pelo usuário da API. Confira o UID com `docker compose run --rm --no-deps back id -u`. Se necessário no Linux, conceda uma ACL de leitura apenas a esse UID. O PEM de instalação e a chave compartilhada têm outras finalidades.
3. Crie `.env.login` na raiz com `UAITATU_GITHUB_CLIENT_ID` e `UAITATU_GITHUB_CLIENT_SECRET_FILE` conforme o [exemplo](.env.example), sem o prefixo de comentário. Informe somente o caminho absoluto do arquivo no segundo campo. Não substitua o `.env` existente. Para outra porta, defina `UAITATU_PORT` e ajuste também a URL de retorno.

```sh
docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml up --build
```

Abra [localhost:3001](http://localhost:3001) usando o mesmo endereço do cadastro. Confira a App antes de autorizar. Confira o login e clique em **Consultar instalações**. Escolha **Verificar permissões** no repositório desejado. A [consulta de metadados](MANUTENCAO.md#consulta-de-instalações-e-permissões) mostra se você administra o repositório e se a App pode ler ou escrever com sua conta. Não abre arquivos, não ativa o workspace e não verifica as proteções da branch. Para repetir, use **Atualizar instalações**. Ao terminar, clique em **Sair do UaiTatu**. Não combine este complemento com `compose.github.yaml`. A [separação entre identidade e acesso](DECISOES.md#login-individual-pelo-github) impede que a autorização de login abra o repositório de teste.

### Criar ou conectar o repositório de dados

No [modo individual](#login-individual-com-github), entre e selecione **Criar meu workspace**. O repositório de dados deve ficar separado do código do projeto.

- **Criar repositório no GitHub** mostra o passo a passo. Abra o GitHub em nova aba, confira a conta pessoal ou organização, o nome e a visibilidade. Recomendamos um repositório privado e vazio. Confira **Private** antes de confirmar, pois o formulário pode abrir com **Public** selecionado. Se preferir começar com um README, marque **Add README**. A primeira ativação preserva esse arquivo e acrescenta o índice em outro commit. Os únicos arquivos iniciais aceitos para um workspace novo são `README.md`, `LICENSE` e `.gitignore` na raiz. Confirme no GitHub e volte à aba do UaiTatu. Se for [restaurar um backup](FORMATO.md#como-enviar-o-histórico-a-um-novo-repositório), envie o histórico ao destino vazio antes de prosseguir.
- **Conectar repositório existente** consulta os destinos disponíveis. Use também após uma restauração. Um workspace reconhecido conserva os cartões e o histórico.

Em **Já criei o repositório** ou **O repositório não aparece?**, siga as instruções de acesso da GitHub App. Use **Apps da conta pessoal** ou **Organizações** conforme o titular. Para um [destino da organização](docs/testes/criacao-guiada.md#destino-de-uma-organização), confira se ela pode instalar a mesma App do login. A UaiTatu Dev privada da conta pessoal fica restrita a essa conta. Mantenha os repositórios já autorizados. Volte, escolha **Consultar instalações** e verifique as permissões do destino. Confira novamente titular, nome e visibilidade antes de [solicitar a vaga e ativar](#primeira-ativação-em-desenvolvimento). **Cancelar guia** encerra as instruções. Ações feitas no GitHub continuam valendo. O [manual de ensaio](docs/testes/criacao-guiada.md) explica como conferir o que mudou.

### Fila do beta

Entre com o GitHub e escolha **Consultar fila do beta**. Se a equipe ainda não tiver pedido uma vaga, selecione **Entrar na fila do beta**. A reserva pessoal dispensa instalação e repositório. Consulte novamente para ver a posição. A demonstração continua disponível.

Ao escolher um destino disponível, **Solicitar vaga para este repositório** usa sua posição e passa a identificar a vaga pelo repositório. Acompanhe o pedido da equipe pela verificação de permissões. Se o destino já estiver na fila ou ativo, sua reserva pessoal fica intacta. A liberação mantém a exigência de administração para a primeira ativação. Veja o [ensaio com capacidade zero e retomada](docs/testes/ensaio-local.md#fila-identidade-e-pausa).

### Limite de consultas

Se o GitHub limitar uma operação, aguarde o prazo exibido. Em uma alteração sem confirmação, abra o quadro de novo e confira o histórico antes de tentar repetir. O download de backup também pode ficar ocupado enquanto outro está em andamento. Esses avisos independem das vagas do beta.

### Primeira ativação em desenvolvimento

A [vaga de ensaio](MANUTENCAO.md#teste-da-primeira-ativação) pertence ao projeto Compose local. O limite padrão de novas liberações é zero. Para testar uma única vaga em um ambiente dedicado, use o comando abaixo no lugar da inicialização anterior. Ele reutiliza as credenciais e o volume do mesmo projeto.

```sh
UAITATU_BETA_CAPACITY=1 docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml up --build
```

1. Verifique as permissões e escolha **Solicitar vaga para este repositório**. Uma pessoa com acesso pode acompanhar a posição repetindo a verificação. Se já estiver ativo, a equipe dispensa novo pedido.
2. Com a vaga liberada, o titular da conta pessoal ou quem administra o repositório da organização seleciona **Validar repositório**. A API lê a estrutura e os arquivos reconhecidos na branch padrão. Confira titular, nome, visibilidade, branch e resultado.
3. **Confirmar ativação** conserva o workspace existente, inclusive sem índice. Em repositório novo, vazio ou apenas com arquivos iniciais aceitos, informe uma sigla como `FIN`. **Nesse caso a confirmação cria um commit real** com `quadros/workspace.json`. Em repositório público, confirme também a exposição dos dados. Para cancelar antes de gravar, use **Voltar às instalações**.
4. Confira **Workspace ativo**. Reiniciar a API exige entrar outra vez. A vaga e a ativação persistem no volume. Use **Abrir Kanban** para acessar os dados do repositório. **Experimentar o UaiTatu** continua na demonstração.

### Kanban individual

Para o workspace já ativo, use o [Compose de login](#login-individual-com-github) no mesmo projeto, inclusive com o limite de novas vagas em zero. Após entrar, siga **Consultar instalações → Verificar permissões → Abrir Kanban**. Confira repositório, branch e modo de acesso acima do quadro. **Atualizar do Git** faz outra leitura. **Minha conta** permite escolher outro workspace ou sair. Recarregar a página volta à escolha.

**Leituras próximas.** A API pode reutilizar em memória os arquivos da mesma sessão, repositório e revisão por até dois minutos desde a primeira leitura. **Atualizar do Git** sempre confere a branch, o acesso atual e o histórico. Se o GitHub estiver indisponível, aguarde e consulte novamente. Comandos de escrita continuam lendo a origem. [Limites e verificação](MANUTENCAO.md#leituras-repetidas-no-kanban-individual).

Se a pessoa perder o acesso no GitHub, a próxima consulta retira os dados do quadro da tela. A sessão pode continuar válida para outros repositórios. Para trocar de conta no mesmo perfil, saia do UaiTatu, escolha a outra conta no GitHub e confira a saudação. Veja os ensaios de [retirada da leitura](docs/testes/revogacao.md#prova-c--retirar-a-leitura-mantendo-a-participação-na-organização) e [escrita com duas contas](docs/testes/escrita-dupla.md).

**Com escrita, salvar ou arrastar pode criar um commit real.** Para apenas consultar, abra o quadro e o histórico sem editar. A proteção da branch, o arquivamento ou a falta de escrita da pessoa ou da App restringem a interface à leitura. A API confere cada operação. O GitHub determina a autoria do commit conforme a credencial de usuário. Confira suas preferências de privacidade no GitHub antes de gravar. Veja o [teste, os limites e a recuperação](MANUTENCAO.md#teste-do-kanban-individual).

Se aparecer **Somente leitura · Branch protegida**, você ainda pode consultar cartões e histórico. O Kanban individual bloqueia alterações em qualquer branch que o GitHub indique como protegida. Em um movimento sem confirmação, a tela tenta reler a posição sem repetir o comando. Confira o histórico antes de tentar outra vez. Consulte o [manual de proteção da branch](docs/testes/branch-de-dados.md) e o [ensaio com PR obrigatório](docs/testes/pr-obrigatorio.md).

A [escrita com a conta titular](MANUTENCAO.md#escrita-individual-com-a-conta-titular) foi validada em um workspace privado de treinamento. Para repetir, siga o [manual com conferência dos arquivos](docs/testes/escrita-individual.md) desde a revisão inicial.

### Backup administrativo

No Kanban individual, abra **GitHub · Repositório e acesso → Baixar backup**. O botão exige administração do repositório de dados, inclusive para repositórios públicos. Funciona com a branch protegida. A operação lê o Git e não cria commits.

Guarde o arquivo `uaitatu-<revisão>.bundle` fora do projeto e da conta de origem, em local protegido. Ele contém o histórico de todos os quadros, inclusive arquivos já excluídos. O arquivo não é criptografado pelo UaiTatu. Repita a cópia periodicamente e [confira a recuperação sem o site](FORMATO.md#como-abrir-o-backup-do-site).

Se você perder a administração durante a geração, o UaiTatu recusa o download na conferência final. Use **Tentar de novo** para consultar o quadro com as permissões atuais. Se você manteve a leitura, poderá ver os cartões. Veja o [teste de retirada da administração](docs/testes/revogacao-backup.md).

Se a revisão mudar, atualize o quadro antes de tentar novamente. Para cópias maiores que 32 MiB ou fora do prazo da API, use o [espelho direto pelo Git](FORMATO.md#como-guardar-uma-cópia-com-o-histórico). Consulte o [manual de teste e recuperação](docs/testes/backup.md).

### Restaurar e reconectar

Para voltar a usar o Kanban com o histórico recuperado, [envie as branches e tags a um novo repositório privado vazio](FORMATO.md#como-enviar-o-histórico-a-um-novo-repositório). Confira o resultado antes de ativar. Selecione esse repositório na instalação da App de dados, preservando as seleções anteriores. A cópia entra na fila com uma vaga própria. Quando liberada, use **Validar repositório**. Só confirme se aparecer **Workspace existente** com a branch e os quadros esperados.

A [reconexão foi validada no GitHub](MANUTENCAO.md#restauração-e-reconexão-no-github). Para repetir, use o [manual de restauração](docs/testes/restauracao.md) e o [verificador local](scripts/verificar_restauracao.py). Se o destino já estiver ativo, selecione o nome correto e abra o Kanban diretamente. A partir da restauração, as duas cópias podem evoluir separadamente. O [ensaio de escrita na cópia](docs/testes/escrita-restaurada.md) confirma que um novo cartão pode ser salvo somente no destino. Depois da edição, a comparação com o backup inicial deve apontar a nova revisão.

### Projetos vinculados

O [modo individual](#login-individual-com-github) oferece **Projetos vinculados** para quem administra dados ou código. O Kanban funciona sem a integração de código. O painel indica quando falta configurar as duas Apps.

Para o [ensaio com GitHub](docs/testes/vinculos.md), use a App do login apenas nos repositórios de dados e a UaiTatu Automations apenas nos projetos. Selecione os repositórios individualmente. A primeira App tem escrita em conteúdo. A segunda tem leitura de conteúdo e escrita em PRs. Ambas leem metadados. Confira a lista toda antes de prosseguir.

Mantenha a configuração do login. Em um arquivo externo de ambiente, defina `UAITATU_DATA_KEY_FILE` com o caminho absoluto do PEM da App de login, `UAITATU_CODE_CLIENT_ID` com o Client ID da App de código e `UAITATU_CODE_KEY_FILE` com o caminho absoluto do segundo PEM. Restrinja a leitura como no login. Para manter as ativações locais, use o mesmo nome de projeto Compose da instância. O exemplo supõe `uaitatu-login` e o arquivo adicional em `$HOME/.config/uaitatu/vinculos.env`.

```sh
docker compose -p uaitatu-login --env-file .env.login --env-file "$HOME/.config/uaitatu/vinculos.env" -f compose.yaml -f compose.login.yaml -f compose.vinculos.yaml up --build
```

1. No workspace ativo com sigla, escolha **Gerenciar vínculos** e **Consultar vínculos**. Informe o projeto como `equipe/backend`. Se você não puder lê-lo, peça também o ID numérico à administração do projeto. Confira o nome, a visibilidade e o efeito no Git em **Revisar projeto**.
2. Escolha **Aprovar pelo workspace** ou, se administrar ambos, **Aprovar pelos dois lados**. A primeira configuração acrescenta [o ID do projeto](FORMATO.md#projetos-configurados) à branch padrão em um commit individual. Em um workspace público esse ID fica público. Um pedido pendente precisa da outra aprovação.
3. Pela conta que administra o código, escolha **Projetos vinculados**, **Projeto de código**, informe `equipe/backend` e consulte. Essa tela também mostra o ID do projeto. Compare a referência do pedido com a fornecida pela outra equipe antes de **Revisar vínculo** e **Aprovar pelo projeto**.
4. Pela lista de qualquer lado, recuse um pedido ou revogue um vínculo. Para interromper o acesso da equipe ao workspace, use **Desconectar workspace** e confirme. A vaga fica reservada. **Reconectar workspace** devolve o acesso individual conforme as permissões atuais. Os vínculos exigem novas aprovações.

A [etapa 3](BETA.md#ordem-de-implementação) começou com a validação local dos vínculos. O [ensaio com uma conta administradora dos dois lados](MANUTENCAO.md#ensaio-real-dos-vínculos) passou com a UaiTatu Dev e a UaiTatu Automations. A [aula 19](docs/curso/19-duas-instalacoes.md) explica como verificar o histórico. O [processamento opcional de eventos](#automações-e-encerramento) tem testes isolados e um [roteiro com duas Apps](docs/testes/eventos-reais.md). A [aula 28](docs/curso/28-automacoes-reais.md) explica como comparar as caixas do PR com os commits dos dados. O webhook foi desligado após o ensaio.

## Automações e encerramento

- Em **Ações do quadro → Automações e proteções**, escolha destinos por etapa ou evento, permissão de encerramento automático e quais colunas protegem movimentos ou encerramentos. Nos quadros novos, ative primeiro **Fluxo avançado de tarefas** em **Configurar quadro**. Crie **Em revisão** e **Aguardando merge** ou escolha colunas equivalentes para esses eventos.
- Em uma tarefa numerada, consulte **Dependências** ou **Encerrar tarefa** nos detalhes. A opção **Encerradas** aparece quando há tarefas encerradas. Reabrir recupera o Markdown do Git com a mesma referência. Um aviso de merge pode ser dispensado ou resolvido por encerramento manual.
- Na revisão do vínculo ativo pelo lado do workspace, a administração pode selecionar branches de destino exatas. Deixar a lista vazia usa apenas a branch padrão. A alteração vale para merges futuros.
- No Kanban individual, quem edita um cartão existente pode habilitar **Guardar rascunhos neste navegador**. A cópia local fica desligada por padrão. Evite ativá-la em perfis compartilhados. O botão **Conferir rascunho** consulta o acesso novamente. Recuperar preserva a escolha de gravar depois.
- Em um workspace antigo, a administração com escrita direta pode usar **Repositório e acesso → Adicionar numeração ao workspace**. Baixe o backup e confira o índice proposto antes de aprovar. [Veja a recuperação](MANUTENCAO.md#validação-e-recuperação-de-migrações).
- O [guia dos dados](FORMATO.md) acompanha o front em `/formato.md` e está disponível antes do login. Para atualizá-lo, execute `cp FORMATO.md front/public/formato.md` e repita os testes Python e do navegador.

Em **Gerenciar vínculos → Consultar vínculos**, quem administra o workspace ativo pode atualizar o diagnóstico da instância. Uma consulta concluída confirma acesso ao registro de entregas. Confira os efeitos de um PR no Git e no próprio PR.

Em **Revisar vínculo**, título e link começam desligados. **Salvar informações do PR** altera somente os novos checkboxes desse projeto. Os leitores do PR poderão ver os dados incluídos, mesmo sem acesso ao workspace. A desativação preserva textos já publicados. O link usa a origem HTTPS configurada. Para abrir a tarefa, entre no UaiTatu e siga o link novamente se necessário. A leitura exige permissão atual.

A configuração padrão e o complemento de vínculos deixam o consumidor desligado. Use a [prova isolada](docs/testes/automacoes.md#prova-automática-em-docker) para estudar a integração. O [complemento de eventos](compose.automacoes.yaml) monta `UAITATU_HOOK_FILE` como `UAITATU_WEBHOOK_SECRET_FILE` e **habilita escritas** em vínculos ativos. Antes de usá-lo, leia os [pré-requisitos e limites do ensaio externo](docs/testes/automacoes.md#ensaio-externo-com-duas-apps). As duas Apps continuam com permissões separadas.

## Conectar um repositório privado do GitHub

O ambiente de referência usa a [UaiTatu Dev](MANUTENCAO.md#conferência-dos-cadastros-no-github), privada e instalada em seis repositórios de treinamento selecionados. São privados a origem, a cópia restaurada e os destinos do guia [inicialmente vazio](MANUTENCAO.md#criação-guiada-com-a-conta-titular) e [com README](MANUTENCAO.md#criação-guiada-com-readme-inicial). O [workspace dos vínculos](MANUTENCAO.md#ensaio-real-dos-vínculos) também é privado. O [terceiro repositório](MANUTENCAO.md#kanban-com-pr-obrigatório) é público e contém apenas dados fictícios. O [ensaio na organização](MANUTENCAO.md#criação-guiada-em-organização) usa uma App privada separada e um único destino privado. A [primeira escrita numerada](MANUTENCAO.md#escrita-individual-na-organização) deixou um quadro de treino com uma tarefa em Concluído. Se já tiver a instalação pessoal configurada, preserve o ID e o PEM e siga direto para o complemento do Compose. Os passos de criação abaixo servem para um ambiente novo. O beta prevê [duas GitHub Apps mantidas pelo UaiTatu](DECISOES.md#duas-github-apps-com-permissões-separadas). A integração opcional com projetos de código está disponível no [modo individual](#projetos-vinculados).

Use **Only on this account** para testar na conta que possui a integração. A [UaiTatu pública](https://github.com/apps/uaitatu) já está cadastrada para os workspaces do beta. O protótipo continua usando a App privada conforme a [separação entre os ambientes](DECISOES.md#visibilidade-das-instalações). O [ensaio no GitHub](MANUTENCAO.md#ensaio-de-movimentação-no-github) explica como verificar o arquivo antes e depois de arrastar um cartão.

1. Na conta pessoal ou na organização, crie um repositório privado de teste inicializado com um README. Escolha uma branch de teste que permita commits diretos da integração.
2. Em **Settings → Developer settings → GitHub Apps → New GitHub App**, registre a integração na conta escolhida. Em **Where can this GitHub App be installed?**, selecione **Only on this account**. Use a URL do projeto como **Homepage URL**. Para este teste, desative **Active** em **Webhook** e deixe **Callback URL** vazia.
3. Em **Repository permissions**, configure **Contents → Read and write**. O GitHub concede **Metadata → Read-only** automaticamente. Em **Install App**, escolha a conta, **Only select repositories** e o repositório de teste.
4. Anote o **App ID** e gere uma chave privada `.pem` nas configurações da GitHub App. Guarde o arquivo fora do projeto, com acesso restrito ao usuário do servidor. No Linux, use `chmod 600 /caminho/da/chave.pem`.
5. Use [`.env.example`](.env.example) como referência para preencher um arquivo separado `.env.github`, ignorado pelo Git, com `TRAMA_GITHUB_REPO=titular/repositorio`, `TRAMA_GITHUB_BRANCH`, `TRAMA_GITHUB_APP_ID` e `TRAMA_GITHUB_APP_PRIVATE_KEY_FILE` com o caminho absoluto do arquivo. Defina `TRAMA_ACCESS_KEY` com pelo menos 16 caracteres para o acesso ao protótipo. Ao operar por HTTPS, configure `TRAMA_SECURE_COOKIE=true`.
6. Confira se o usuário `app` dentro do contêiner consegue ler o arquivo montado como segredo. No Linux, se houver erro de permissão, confira o UID com `docker compose run --rm --no-deps back id -u` e conceda somente leitura ao UID correspondente usando uma ACL no PEM de teste. Mantenha a chave fora do contexto de build.

Ative explicitamente o [complemento do Compose](compose.github.yaml). Confira se as variáveis exportadas no terminal não substituem as do arquivo. Nunca publique a saída de `docker compose config` com credenciais.

```sh
docker compose --env-file .env.github -f compose.yaml -f compose.github.yaml up --build
```

Entre com a chave local, confira a origem selecionada e crie um quadro se o repositório ainda estiver sem quadros. Crie uma tarefa fictícia, mova o cartão para outra coluna e confira o commit na branch. REST lê os arquivos de uma revisão, e GraphQL grava a mudança de caminho inteira em um commit. Quando outra gravação avança a branch, um movimento antigo devolve o quadro atualizado para conferência. Criações com identificador único admitem nova tentativa automática. O Octokit descobre o ID da instalação no repositório e renova o token temporário.

Este teste remoto usa chave compartilhada. Um repositório sem índice continua no formato anterior, sem numeração automática. A implantação para a equipe ainda precisa de autenticação individual e proteção de acesso no ambiente de hospedagem.

## Arquivos no Git

```text
quadros/
  workspace.json
  infraestrutura/
    quadro.md
    a-fazer/
      .gitkeep
      automatizar-backups.md
    em-andamento/
      .gitkeep
```

Cada coluna é uma pasta. Cada cartão é um arquivo Markdown dentro da pasta da sua coluna. Arrastar um cartão entre colunas muda o caminho do arquivo em um commit. O YAML no início do cartão guarda título, ordem, prazo, responsável, etiqueta e prioridade. O restante é a descrição em Markdown.

O índice opcional [`workspace.json`](FORMATO.md#como-localizar-o-número-de-uma-tarefa) associa a sigla e os números às tarefas em todos os quadros. O `quadro.md` registra nome e descrição da tela, as cores e a ordem das colunas. É possível começar com pastas e Markdown simples, sem esse arquivo. Dentro de `quadros/<nome-da-tela>/`, use pastas com nomes como `a-fazer` e arquivos com nomes como `revisar-acessos.md`. O app usa o primeiro título Markdown ou o nome do arquivo como título do cartão. Ao modificar a estrutura do quadro, o app registra sua configuração. Git não guarda pastas vazias, por isso o app cria `.gitkeep` nas colunas que adiciona.

Para migrar, preserve o histórico do repositório de dados, autorize a GitHub App no destino e atualize a configuração da instância. Mantenha uma cópia fora do GitHub. Consulte o [roteiro de cópia e recuperação](MANUTENCAO.md#cópia-e-recuperação) antes de mudar a origem dos dados.
