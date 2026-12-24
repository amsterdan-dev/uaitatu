# Guia de manutenção do UaiTatu

Este guia descreve o protótipo verificado em 22/12/2026. Para entender as razões das escolhas e o comportamento planejado, consulte as [decisões de produto](DECISOES.md). Para atualizar este guia, siga o [roteiro de documentação](#como-manter-a-documentação).

## O que funciona hoje

| Área | Protótipo atual | Planejado |
| --- | --- | --- |
| Hospedagem | O [ambiente de desenvolvimento](README.md#rodar-localmente) usa dois serviços no Docker e Apps privadas distintas para os ensaios pessoais e de [organização](#criação-guiada-em-organização). | O UaiTatu operará o site, o servidor e [duas GitHub Apps públicas](DECISOES.md#visibilidade-das-instalações). Cada cliente instalará a UaiTatu para os workspaces e poderá instalar a UaiTatu Automations para os projetos. |
| Dados | O modo individual abre um workspace ativo por aba. Os outros modos usam um repositório fixo por instância. | Cada pessoa pode acessar vários workspaces, cada um com seu próprio repositório. |
| Acesso | [Login GitHub isolado](#ensaio-isolado-do-login) com demonstração temporária, [consulta de permissões](#consulta-de-instalações-e-permissões) e [ativação local](#teste-da-primeira-ativação). O [Kanban individual](#teste-do-kanban-individual) confere acesso por operação. A chave compartilhada pertence ao protótipo separado. | Autorização por repositório e permissões individuais, com compartilhamento administrado no GitHub. |
| Interface | [Dois temas, identidade e movimento](DESIGN.md) com [verificação automática](#temas-e-movimento). | Concluir a revisão com o responsável e os ensaios com leitores de tela e dispositivos físicos. |
| Portabilidade | [Criação guiada do destino](#teste-da-criação-guiada). [Backup administrativo](#teste-de-acesso-ao-backup) no modo individual e [recuperação offline](FORMATO.md#como-abrir-o-backup-do-site) com Git. [Reconexão no GitHub](#restauração-e-reconexão-no-github) pela fila de desenvolvimento. | Guia em organização no GitHub, fila pública e novas aprovações de projetos. |
| Quadros | [Configuração por quadro](#configuração-e-cópia-de-quadros), tarefas e tabelas na mesma coluna, somas e cópia opcional dos cartões ativos. | Conferir o uso com leitor de tela real e em aparelho físico. |
| Tarefas | Kanban, Lista, Prazos, Histórico, Markdown, arraste, etiqueta e responsável. Em tarefas numeradas, dependências, encerramento e reabertura. [Rascunhos individuais](#teste-de-recuperação-de-rascunhos) opcionais. | Pesquisa global de encerradas e criação de tarefas relacionadas. |
| Integrações | [Vínculos reais](#ensaio-real-dos-vínculos) e [automações de PR](#automações-reais-de-branch-pr-e-merge), incluindo [revisões com duas contas](#revisões-reais-com-duas-contas) e [revogação durante o processamento](#revogação-durante-o-processamento-de-uma-revisão). [Recuperação de merge](#teste-de-merge-recuperado-após-falha) em dois quadros e [reabertura após reversão no GitHub](#teste-de-reversão-de-uma-entrega). | Validar outros destinos de PR. Recorrências e notificações ficam para depois. |
| Atendimento | Mensagens para a pessoa autorizada e códigos técnicos separados no cabeçalho HTTP. | [Suporte sem acesso ao conteúdo](DECISOES.md#suporte-sem-acesso-ao-conteúdo), com códigos de erro e diagnósticos técnicos separados das mensagens privadas. |

**Limite do modo com chave.** A sessão do protótipo de armazenamento remoto comprova conhecimento da chave compartilhada. Ela não identifica a pessoa nem verifica a permissão de cada usuário no GitHub. Uma gravação da integração, sozinha, não identifica quem fez a alteração na interface. Considere esse limite antes de disponibilizar a instância a terceiros.

## Publicação do código e laboratório permanente

**Mudança de 22/12/2026.** A [decisão](DECISOES.md#código-público-e-laboratório-permanente) separa o [aplicativo](https://github.com/caranguejo-mg/uaitatu) do laboratório. Há um par privado de ensaio, com dados e código fictício. O par pessoal da [prova de vínculos](#ensaio-real-dos-vínculos) conserva as duas revisões originais desta limpeza. A API confirmou que os oito destinos auxiliares saíram do GitHub e que a organização de laboratório ficou sem repositórios. As Apps, as contas e a organização permanecem. As seleções, referências e quantidades descritas nas provas de dezembro anteriores à limpeza são registros históricos.

**Operação.** Foram guardados nove arquivos `.bundle` antes das alterações, em diretório privado fora do projeto. Incluem o histórico antigo do aplicativo e os oito ensaios retirados. Cada cópia passou por verificação do Git e comparação das referências. Os backups não devem ser publicados. O destino compartilhado antigo foi limpo do `.env` local. O complemento `compose.github.yaml` exige um destino explícito. Não o substitua automaticamente pelo par permanente. A autorização para um ensaio do passado não reabre o webhook nem libera um participante. Confira o [manual de testes e recuperação](docs/testes/publicacao-codigo.md).

**Autoria.** Cinco commits passaram a usar `noreply` no autor e no responsável pelo commit. Nome, data, ordem, mensagens e implementação foram preservados. Os guias que apontavam para a revisão anterior ao monorepo foram corrigidos. Quem tiver uma cópia anterior deve guardar alterações locais separadamente e clonar a versão atual em outra pasta. Transfira só as mudanças necessárias e revise o diff. Mesclar o histórico anterior pode reintroduzir o e-mail. Confira a [aula 39](docs/curso/39-publicacao-codigo.md).

**Conferência sem login.** Na primeira abertura, a lista da `main` já mostrava apenas endereços protegidos, mas um evento ainda apontava para uma revisão antiga. A API permitia ler os dados de autoria dessa revisão. O acesso voltou a ser privado e uma nova consulta sem sessão retornou 404. Isso limita novas consultas. Não há como garantir a remoção de cópias já obtidas. O [roteiro de conferência](docs/testes/publicacao-codigo.md#conferir-o-histórico-exposto) cobre o caso sem registrar endereços nem identificadores antigos nos guias.

**Primeira execução do Actions.** Os scripts e o navegador com API simulada passaram. Os dois trabalhos que restauram a solução pararam com `NU1903` no NuGet. A correção adotada por delegação foi atualizar YamlDotNet de 16.3.0 para 18.1.2 conforme o [aviso de segurança](https://github.com/advisories/GHSA-r5w3-c3gf-w53h) e regenerar os três arquivos de bloqueio afetados. A auditoria e a restauração com versões fixadas continuam ativas. No Docker local passaram 256 testes .NET, a prova de quadros com Git e, em execução separada, o [ensaio com PostgreSQL e restauração](docs/testes/vps.md#prova-local). O ensaio local não altera a VPS.

**Troca de repositório em 22/12/2026.** Com autorização do responsável, o original foi renomeado ainda privado. O novo repositório nasceu vazio e público, ainda com o nome `notegit` e com ID `1507270655`. A URL foi preservada nessa primeira troca. A publicação leva apenas a `main` revisada. Uma cópia adicional preserva os seis commits com autoria corrigida no instante da troca. Os registros da primeira execução do Actions estão guardados separadamente em local privado. As dez cópias Git foram restauradas em pastas descartáveis e conferidas por branch e tag.

**Verificação da troca.** Antes de retirar o original, conferimos as cópias, a [prova sem login](docs/testes/publicacao-codigo.md#conferir-o-histórico-exposto) e o [resultado do Actions no novo projeto](https://github.com/caranguejo-mg/uaitatu/actions/workflows/verificar.yml). O número da execução recomeça no novo ID. Confira a revisão enviada e os dois trabalhos. A troca de ID do aplicativo não altera os IDs nem as permissões do par privado.

**Primeira execução pública.** A [execução inicial no novo repositório](https://github.com/caranguejo-mg/uaitatu/actions/runs/51085215844) confirmou a correção do NuGet, os scripts, o .NET, a tipagem e a compilação. O Chromium detectou uma falha de contraste durante a entrada do editor de tabelas. A [correção](DESIGN.md#movimento) preserva o deslocamento e mantém a superfície opaca. O teste adicional reproduziu a falha na versão anterior e passou com a correção nos dois temas. O primeiro clone sem autenticação continha apenas os sete commits previstos. Cada uma das cinco revisões retiradas retornou 404 pela página do GitHub e 422 por commit ausente na API. A revisão atual retornou 200 em ambas as consultas.

**Conclusão em 22/12/2026.** Na [execução pública aprovada](https://github.com/caranguejo-mg/uaitatu/actions/runs/51086809569), passaram 132 testes Python, 256 testes .NET, a tipagem, o build, 75 testes no Chromium com API simulada e uma prova no Chromium com API e Git descartáveis. O teste de PostgreSQL fica fora desse fluxo e passou no ensaio local separado. O GitHub confirmou a exclusão do original privado após as verificações. A API confirmou os três repositórios do projeto, com o aplicativo público e o par de laboratório privado nos mesmos IDs e revisões de antes da limpeza. Não há deploy neste fluxo.

### Renomeação do repositório para uaitatu

Em 22/12/2026, a pedido do responsável, o repositório do aplicativo passou de `notegit` para [`caranguejo-mg/uaitatu`](https://github.com/caranguejo-mg/uaitatu). A API confirmou o mesmo ID `1507270655`, a visibilidade pública e a mesma revisão da `main` antes e depois da renomeação. A [execução anterior do Actions](https://github.com/caranguejo-mg/uaitatu/actions/runs/51088560844) continua acessível. O laboratório privado e os nomes das pastas locais permanecem iguais.

Em outro clone do aplicativo, confira `git remote -v` e compare o histórico com a `main` publicada. Se o clone corresponde ao repositório público desde a troca de ID e ainda aponta para o nome anterior, atualize o remoto. Exemplo para HTTPS com o remoto `origin`.

```sh
git remote set-url origin https://github.com/caranguejo-mg/uaitatu.git
git remote -v
git ls-remote origin refs/heads/main
```

Compare a revisão retornada com a [branch pública](https://github.com/caranguejo-mg/uaitatu/tree/main). Se o ID ou a origem divergirem, pare antes de enviar alterações. Para cópias anteriores à troca de ID, siga a orientação de autoria acima.

### Uso seletivo do Actions

O [guia de operação](docs/operacao/github-actions.md) reúne o fluxo, as otimizações, a comparação com o cenário privado e os cuidados com o cache. A [aula 42](docs/curso/42-franquia-actions.md) refaz as contas localmente.

**Mudança de 22/12/2026.** A [decisão de uso moderado](DECISOES.md#uso-moderado-do-github-actions) substitui os dois trabalhos completos por **Verificar alterações**. A API confirmou que `main` não exigia as verificações antigas. Se houver proteção em outra instalação, atualize o nome exigido antes de migrar. A [aula 40](docs/curso/40-actions.md) explica a seleção e o [manual](docs/testes/actions.md) traz a matriz de testes, a recuperação e a consulta de minutos.

O [workflow](.github/workflows/verificar.yml) usa um executor padrão Ubuntu, com limite de 30 minutos. As etapas de teste são sequenciais. O Bake prepara imagens em paralelo e o Chromium divide os cenários simulados em dois grupos no mesmo executor. O token temporário de leitura permite consultar o último envio aprovado à `main` antes de baixar o código. O checkout não persiste credenciais. O [seletor](scripts/selecionar_ci.py) compara as revisões com Git, soma os grupos e registra a decisão no resumo. O plano completo continua disponível manualmente e para tags `v*`. O cancelamento agrupa apenas execuções do mesmo evento e referência.

**Linha de base.** Os quatro primeiros envios do projeto público somaram 27 minutos equivalentes na [estimativa local](scripts/consumo_actions.py), incluindo a tentativa com falha. Duas mudanças exclusivas de documentação usaram sete minutos cada. Essa comparação de tempo de máquina não mede despesa. A estimativa é local e não consulta outros projetos nem toma decisões de cobrança.

**Validação local.** Em 22/12/2026 passaram 149 testes Python, incluindo os [testes de seleção](scripts/test_selecionar_ci.py) e [medição](scripts/test_consumo_actions.py), e os cinco testes do plano de documentos em execução separada. O `actionlint` 1.7.9 validou o YAML. No Docker passaram 256 testes .NET, tipagem e compilação do front, 75 casos em Chromium e um caso com API e Git descartáveis. O Vite manteve o aviso de tamanho de pacote. Na prova local separada, passaram PostgreSQL, HTTPS, OAuth, webhook e restauração cifrada sem acesso à origem. O PR, a solicitação manual, as tags e o histórico indisponível foram simulados sem publicar branches ou versões.

**Validação no GitHub.** A [execução completa em 22/12/2026](https://github.com/caranguejo-mg/uaitatu/actions/runs/51095784886) comparou 17 caminhos entre `219f4d5` e `7c6897d`. O trabalho único levou 365 segundos, equivalentes a sete minutos arredondados. Foram aprovados 149 testes Python, 256 .NET, 75 no Chromium com API simulada e um com API e Git locais, além da tipagem e do build. A etapa curta de documentação ficou marcada como ignorada porque a descoberta completa do Python já a inclui. A prova de PostgreSQL é separada. O ganho esperado vem principalmente de dispensar as etapas pesadas em mudanças menores. Para conferir o caso curto, localize no [histórico](https://github.com/caranguejo-mg/uaitatu/actions/workflows/verificar.yml) o envio seguinte com o registro dessa medição e compare o resumo.

**Conferência em 22/12/2026 até a revisão `24231f7`.** O [estimador](scripts/consumo_actions.py) registrou nove execuções no mês, 47 de 250 minutos equivalentes e nenhum trabalho pendente. Os dois envios exclusivamente documentais depois da seleção levaram [oito](https://github.com/caranguejo-mg/uaitatu/actions/runs/51097527397) e [nove segundos](https://github.com/caranguejo-mg/uaitatu/actions/runs/51106797457). Os quatro trabalhos completos ou curtos após a primeira execução seletiva somaram 1 + 7 + 4 + 1 minutos. Com os 27 anteriores e os sete da primeira prova seletiva, chegam aos 47. A conta inclui a falha inicial do repositório atual. O resultado mede o histórico público, sem consultar a fatura.

A [listagem paginada](docs/testes/actions.md#conferir-o-cache-sem-executar-o-workflow) confirmou 49 entradas com 1.739.185.808 bytes. O resumo agregado ainda mostrava cinco entradas na consulta. Usamos a soma dos itens, mantendo o resumo separado. Os limites personalizados de tamanho e retenção não puderam ser consultados pela API. Os valores do guia são os padrões publicados pelo GitHub. O orçamento da conta e o desempenho em repositório privado continuam sem validação. Nenhum limite ou alerta foi alterado.

### Tempo da suíte completa

Em 22/12/2026 a [decisão de otimização](DECISOES.md#tempo-e-isolamento-da-suíte-completa) preservou o seletor e o trabalho único. O [Bake](docker-bake.hcl) prepara `ui` e `git-local` para toda integração. Acrescenta `back` para a suíte .NET e `front` para a tipagem conforme o plano. As etiquetas de `ui` e `git-local` precisam coincidir com as imagens que o Compose espera no projeto `uaitatu-ci-quadros`. Ao trocar o nome, confira `docker compose --env-file /dev/null -p uaitatu-ci-quadros -f compose.ui.yaml -f compose.quadros.yaml config --images`.

- O [Dockerfile do front](front/Dockerfile) compila no estágio `publish`. Tanto `release` como `browser` recebem aquela saída. Atualize a imagem Playwright junto com o [pacote do navegador](front/tests/browser/package.json). O [Dockerfile da API](back/Dockerfile) mantém a restauração com versões travadas e repete a auditoria para a suíte .NET, mesmo com as dependências em cache.
- O [teste do Kanban](front/tests/browser/kanban.test.mjs) distribui os casos por ordem de registro. O Node isola os grupos em processos distintos. Cada grupo inicia o front uma vez e atende os casos em série. Portas internas 3001 e 4101 no primeiro, 3002 e 4102 no segundo. Não publique essas portas. O [simulador](front/tests/browser/fixture.mjs) encerra as conexões antes de renovar os dados. O teste com [Git local](front/tests/browser/quadros.test.mjs) continua em outro contêiner.
- Para reproduzir ou investigar, siga o [manual](docs/testes/actions.md#medir-a-suíte-completa). A [aula 41](docs/curso/41-tempo-da-suite.md) compara os relatórios. Ao mudar a distribuição, confira também os casos gerados em laços, o encerramento dos processos, os dois temas e os eventos de saída da conta.

#### Medição de 22/12/2026

As duas execuções novas usaram [a mesma revisão](https://github.com/caranguejo-mg/uaitatu/commit/842b9e453d8a3aaa039115f7af4f122be5c033c1) em um executor Ubuntu padrão por execução. O tempo do trabalho exclui a fila e inclui a duração do Node. A preparação das imagens agora inclui toda a compilação do front. Antes parte dela estava na etapa do Chromium.

| Execução completa | Trabalho | Minutos arredondados | Chromium simulado, só Node | Servidores iniciados nessa prova | Builds do Vite |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Antes](https://github.com/caranguejo-mg/uaitatu/actions/runs/51095784886) | 365 s | 7 | 198,63 s | 75 | 2 |
| [Primeiro envio, cache vazio](https://github.com/caranguejo-mg/uaitatu/actions/runs/51103862190) | 395 s | 7 | 71,62 s | 2 | 1 |
| [Execução manual, leitura do cache](https://github.com/caranguejo-mg/uaitatu/actions/runs/51105047230) | 207 s | 4 | 71,06 s | 2 | 1 |

**Tempo e espaço.** O primeiro preenchimento levou 30 segundos a mais que a referência. O Bake levou 264 segundos, incluindo exportações parcialmente simultâneas. O repositório começou sem entradas e terminou com dois índices e aproximadamente 1,74 GB de cache, somando as camadas. Na leitura, o Bake levou 71 segundos e marcou 19 passos como `CACHED`, incluindo a restauração inicial do NuGet e as instalações npm do aplicativo e do navegador. O trabalho economizou 158 segundos (43,3%) em relação à referência. A auditoria e a compilação rodaram de novo. Nenhuma execução nova anexou artefatos. Um novo envio à `main` pode ter camadas para atualizar. O tempo da leitura é uma amostra, sem garantia para outros envios ou máquinas privadas.

**Cobertura.** A comparação nominal dos relatórios das três execuções confirmou os mesmos 75 cenários, sem repetição, falha ou omissão. A revisão preservou as verificações de acessibilidade, acrescentou verificações de isolamento e passou a observar o cancelamento do backup no Chromium. Nas duas provas novas passaram 154 testes Python (cinco a mais), 256 .NET, 75 do navegador simulado e um com API e Git locais, além da tipagem e da compilação. São 486 aprovações no Actions. O teste de PostgreSQL marcado como ignorado na suíte comum passou localmente no [ensaio de publicação](scripts/ensaio_publicacao.py), junto com HTTPS, OAuth e webhook fictícios e restauração cifrada sem acesso à origem.

**Prova local.** Em contêiner com duas CPUs, rede desativada e 512 MiB de memória compartilhada, o Node mediu 226,04 segundos antes, 157,10 segundos no modo novo em série e 124,39 segundos em dois grupos. Um ensaio preliminar com dois grupos na imagem anterior levou 189,09 segundos. A carga da máquina variou. O [comparador](scripts/comparar_interface.py) confirmou os 75 nomes nos dois modos finais e na referência. Passaram também o plano curto de cinco testes, `actionlint` 1.7.9 e as nove combinações dos três planos com imagens e três modos de cache. O Vite manteve o aviso de pacote acima de 500 kB. Não houve alteração em dependências, dados ou contas de laboratório.

Na [prova de reconstrução](docs/testes/actions.md#conferir-os-planos-locais), preparar e carregar as quatro imagens com `--no-cache` levou 108,81 segundos localmente. Na repetição com cache local, foram 30,45 segundos. As duas instalações npm foram reaproveitadas. A compilação do Vite ocorreu uma vez em cada passagem e a auditoria do NuGet rodou nas duas. A opção manual remota de ignorar o cache foi conferida no plano e reproduzida localmente. A primeira execução remota começou sem entradas e gravou o cache.

## Onde procurar no código

| Assunto | Arquivos e responsabilidades |
| --- | --- |
| Railway | [Entrada do front](front/railway.mjs), [perfil da API](back/src/UaiTatu.Api/Deployment.cs), [banco](back/src/UaiTatu.Infrastructure/PostgresState.cs), [permissões](ops/railway-role.sql) e [ensaio local](scripts/ensaio_publicacao.py). Consulte as [provas de prontidão](#prontidão-para-o-railway). |
| Cache individual | [Isolamento e prazo](back/src/UaiTatu.Infrastructure/WorkspaceReadCache.cs), [sessão](back/src/UaiTatu.Api/GitHubLogin.cs), [revalidação](back/src/UaiTatu.Infrastructure/IndividualRepository.cs) e [manual](docs/testes/leituras-repetidas.md). |
| Capacidade | [Ensaio local](scripts/capacidade.py), [backup concorrente](back/tests/UaiTatu.Tests/CapacityTests.cs), [contagem e limites](back/tests/UaiTatu.Tests/GitHubCapacityTests.cs) e [avaliação do primeiro grupo](docs/operacao/primeiro-grupo.md). |
| Eventos | [Referências](back/src/UaiTatu.Core/PullReferences.cs), [estados do PR](back/src/UaiTatu.Infrastructure/Delivery.cs), [consumidor](back/src/UaiTatu.Api/DeliveryWorker.cs), [diário](back/src/UaiTatu.Infrastructure/DeliveryStore.cs) e [operações no GitHub](back/src/UaiTatu.Infrastructure/AutomationGitHub.cs). |
| Encerramentos | [Regras](back/src/UaiTatu.Core/Workflow.cs), [efeitos](back/src/UaiTatu.Core/Automation.cs), [reabertura](back/src/UaiTatu.Core/WorkspaceService.cs) e [controles](front/src/Workflow.tsx). |
| Vínculos | [Regras](back/src/UaiTatu.Core/ProjectLinks.cs), [estado da conexão](back/src/UaiTatu.Core/Activation.cs), [registro](back/src/UaiTatu.Infrastructure/AdmissionStore.cs), [Apps](back/src/UaiTatu.Infrastructure/LinkGitHub.cs), [API](back/src/UaiTatu.Api/ProjectLinkEndpoints.cs) e [painel](front/src/ProjectLinks.tsx). |
| Entrada e navegação | [Roteador](front/src/router.tsx), [documento raiz](front/src/routes/__root.tsx) e [tela principal](front/src/routes/index.tsx). A URL usa `board` para o quadro e `view` para `list`, `deadlines` ou `history`. Sem `view`, abre o Kanban. |
| Interação e aparência | A [tela principal](front/src/routes/index.tsx) reúne os componentes Kobalte, o editor Markdown e o arraste com Motion. Consulte também [tema](front/src/theme.ts), [Tailwind](front/src/style.css), [animações](front/src/Tatu.tsx) e [articulações do tatu](front/src/tatu.svg). |
| Contratos | [Zod no front](front/src/model.ts) e [modelos em C#](back/src/UaiTatu.Core/Model.cs). A API valida a entrada independentemente do navegador. |
| Proteção da branch | [Leitura do indicador](back/src/UaiTatu.Infrastructure/GitHubActivation.cs), [regra de escrita](back/src/UaiTatu.Core/WorkspaceAccess.cs), [releitura do movimento](front/src/routes/index.tsx) e [testes da API](back/tests/UaiTatu.Tests/BranchProtectionTests.cs). |
| Prova da escrita | [Testes de navegador](front/tests/browser/kanban.test.mjs), [simulador HTTP](front/tests/browser/fixture.mjs), [verificador de árvores](scripts/verificar_escrita.py) e [manual para pessoas e agentes](docs/testes/README.md). |
| Exportação | [Regra de administração](back/src/UaiTatu.Core/WorkspaceAccess.cs), [rota e conferências](back/src/UaiTatu.Api/WorkspaceBackup.cs), [geração e recuperação](back/src/UaiTatu.Infrastructure/GitBundleBackup.cs), [transporte binário](front/src/server/functions.ts) e [provas](back/tests/UaiTatu.Tests/BackupTests.cs). |
| Kanban individual | [Regras](back/src/UaiTatu.Core/WorkspaceAccess.cs), [sessão e comandos](back/src/UaiTatu.Api/IndividualWorkspace.cs), [adaptador de uma operação](back/src/UaiTatu.Infrastructure/IndividualRepository.cs) e [provas](back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs). |
| Primeira ativação | [Guia](front/src/RepositoryGuide.tsx), [tela](front/src/GitHubPermissions.tsx), [sessão e confirmação](back/src/UaiTatu.Api/AccessEndpoints.cs), [regras e fila](back/src/UaiTatu.Core/Activation.cs), [registro local](back/src/UaiTatu.Infrastructure/AdmissionStore.cs) e [validação no GitHub](back/src/UaiTatu.Infrastructure/GitHubActivation.cs). |
| Transporte e acesso | [Funções do servidor](front/src/server/functions.ts), [serviços e autenticação](back/src/UaiTatu.Api/Program.cs), [rotas HTTP](back/src/UaiTatu.Api/WorkspaceEndpoints.cs). |
| Permissões do GitHub | [Tela de consulta](front/src/GitHubPermissions.tsx), [rotas e sessão](back/src/UaiTatu.Api/AccessEndpoints.cs), [consultas REST](back/src/UaiTatu.Infrastructure/GitHubAccess.cs) e [regra de acesso](back/src/UaiTatu.Core/RepositoryAccess.cs). |
| Regras e persistência | [Serviço](back/src/UaiTatu.Core/WorkspaceService.cs), [comandos](back/src/UaiTatu.Core/Workspace.cs), [numeração](back/src/UaiTatu.Core/Numbering.cs), [arquivos](back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs) e [YAML](back/src/UaiTatu.Infrastructure/Markdown.cs). |
| Origens dos dados | [Demonstração](back/src/UaiTatu.Infrastructure/Demo.cs), [Git local](back/src/UaiTatu.Infrastructure/LocalGitRepository.cs) e [GitHub](back/src/UaiTatu.Infrastructure/GitHubRepository.cs). |

Consulte o [ADR 0002](docs/decisoes/0002-monorepo-dotnet.md) para entender as dependências, a API e os códigos de resposta.

### Temas e movimento

**Revisão em 18/12/2026.** Os [JPGs e vetores](DESIGN.md#marca-e-ilustração) ficam separados do repositório de dados. Apenas os SVGs de marca são servidos por `front/public/`. A versão articulada é uma importação estática de código local. Não substitua o desenho por conteúdo de Markdown ou de um workspace. A integração usa o Motion já disponível. A dependência axe-core e sua versão exata ficam na [suíte do navegador](front/tests/browser/package-lock.json).

**Como recuperar.** Se a marca não aparecer, confira a resposta dos dois SVGs e a máscara em `.brand`. Se o tema ou movimento parecer incorreto, confira o sistema, a preferência do perfil e outra aba. O [seletor de tema](front/src/theme.ts) mantém `notegit:theme`. O controle de movimento grava `uaitatu:motion` no navegador. Desmarque a redução local para voltar a acompanhar o sistema. Se o armazenamento estiver indisponível, confira a escolha na própria página. Não apague o armazenamento inteiro, as credenciais ou os volumes. Repita o [manual de revisão](docs/testes/interface.md).

**Prova local.** Na demonstração, o controle de alternância do editor consumia Escape. O tratamento passou a fechar o diálogo quando o grupo já tratou essa tecla, preservando o bloqueio durante o salvamento. A suíte confere o retorno ao cartão. A execução isolada do Impeccable 4.13.16 com `detect --json front/src/` retornou uma lista vazia. A revisão em Chromium cobre larguras de 320 a 1440 pixels. Passaram os 28 casos do navegador, os 116 da solução .NET e os 22 de Python, incluindo os [vetores e pares de contraste](scripts/test_identidade.py). Também passaram a verificação TypeScript, a compilação do front e o login HTTP com dados fictícios. A inspeção automática não substitui os ensaios manuais com tecnologias assistivas.

### Passeio do mascote

**Revisão de 19/12/2026.** [Decisão](DECISOES.md#passeio-do-mascote) · [animação](DESIGN.md#movimento) · [ensaio manual](docs/testes/interface.md#passeio-do-mascote) · [aula 14](docs/curso/14-interface.md#exercício-de-percurso). A [Serra](front/src/Tatu.tsx) monta o desenho e acompanha a visibilidade, o quadro ativo e as preferências. O [controle do percurso](front/src/mascot.ts) usa Motion e apenas a geometria do Kanban. Não há nova dependência, gravação, permissão ou preferência. O passeio entre cartões substitui as visitas disparadas pelo ponteiro, foco ou confirmação de movimento.

**Diagnóstico.** Na demonstração isolada, inspecione `.tatu` e `data-pose`. Em repouso, `rest` admite uma pausa de até 5,7 segundos. `curl`, `roll` e `away` marcam a saída. `unroll` e `walk` marcam a chegada. O mesmo elemento pertence à paisagem ou a um único `.card-slot`. Se a figura não sair da serra, confira o modo de movimento, as cores forçadas, a aba ativa, menus e a área disponível. O quadro não rola para criar um destino. Sem tarefa visível na direção permitida, o tatu volta à paisagem. Se a figura atrapalhar a leitura, ative **Reduzir movimento neste navegador** e confira a limpeza em `reset` e `onCleanup` antes de reativar. Nunca use a posição da figura para confirmar gravação.

**Travessia completa em 19/12/2026.** Em `stroll`, o centro do mascote termina à mesma distância do centro do cartão, do outro lado. A duração e os passos acompanham o percurso medido. Ao terminar a volta do corpo, `place` fixa a figura no canto de repouso. Se a saída parecer invertida, confira `data-side` na pausa e compare com o canto de entrada. O [teste](front/tests/browser/kanban.test.mjs) verifica a passagem pelo meio, a distância até a extremidade e o sentido do giro.

**[Alternância entre colunas](DECISOES.md#alternância-entre-colunas) em 19/12/2026.** `nextStop` usa o lado do repouso atual como canto de entrada no próximo cartão. Como a caminhada troca o lado do repouso, a próxima rolagem inverte o sentido. Em `depart`, a bola termina o deslocamento antes de encolher. O conjunto `departed` só guarda elementos do percurso atual. Quando uma partida se repetiria, o mascote volta à serra e `place` limpa o conjunto. O [teste de interface](front/tests/browser/kanban.test.mjs) acompanha os dois sentidos da ida e da volta, a posição da bola ainda visível e o canto de reaparecimento.

**Verificação da alternância.** Na revisão `a00a667b0e01188504c6523dceaacb2ed0dbbc99c2e5cdc1189c6513736a755f`, passaram os dez testes da aula 14 no Chromium com API simulada, 254 testes .NET da suíte usual, 128 de Python, a tipagem e a compilação. O teste separado de PostgreSQL não foi repetido. A demonstração local respondeu após a atualização apenas do front. O [roteiro de revisão em dispositivo físico](docs/testes/interface.md#passeio-do-mascote) continua pendente.

**Verificação da travessia.** Passaram os dez casos da aula 14 no Chromium, incluindo os dois sentidos e o celular simulado, os 254 testes .NET da suíte usual, os 128 de Python, a tipagem e a compilação. A demonstração local recebeu só a troca do front. O aviso do Vite permanece. A [impressão desta revisão](#hospedagem-privada-e-cotas-reais) é `308ca147da6db7218ba4bec03fc709bcf75b035df6a4cd9f35728517e26f35e1`.

**Prova anterior à travessia completa em 19/12/2026.** A [suíte do Chromium](front/tests/browser/kanban.test.mjs) passou em duas execuções, com os quatro cenários do mascote e os outros 67 testes. Com API simulada, o relógio do Playwright percorreu as duas direções, o retorno à serra, a troca de preferência, a pausa no editor e a navegação em 390 px. Uma conferência adicional com tempo real e tema escuro mostrou a saída, a chegada, o repouso e a nova partida sem gravações adicionais. Na demonstração local, a atualização só do front preservou a API. O HTML entregou uma única figura com as duas poses. A revisão em dispositivo físico e com leitor de tela real continua pendente.

Passaram a tipagem, a compilação, 254 testes .NET e 128 de Python. O caso PostgreSQL fica no [ensaio de publicação](docs/testes/vps.md#prova-local), fora desta rodada. O Vite manteve o aviso de tamanho das rotas, com 573,37 kB minificados e 177,93 kB com gzip. A [impressão da implementação](#hospedagem-privada-e-cotas-reais) foi `6fc816435f708df0e165803f7c3df7ee54545780b85a5053004107e1fec6ceb0`.

### Configuração e cópia de quadros

**20/12/2026.** [Decisão](DECISOES.md#um-quadro-com-recursos-opcionais) · [aula 38](docs/curso/38-quadros.md) · [manual](docs/testes/quadros.md). O [contrato do front](front/src/model.ts) envia `board.configure` com `board` e `features` ou `board.copy` com `board`, `name` e `includeCards`. Ambos usam a autorização de escrita e a revisão corrente. Uma tentativa concorrente precisa de releitura. A cópia é um commit no mesmo workspace, sem criar outro repositório. O [núcleo](back/src/UaiTatu.Core/Workspace.cs) reproduz configurações e regras, cria novas listas e só reserva números para tarefas. A cópia ignora filtros da tela. A opção de conteúdo inclui todos os cartões ativos e seus valores ocultos.

**Formato e recuperação.** [BoardFeatures](back/src/UaiTatu.Core/BoardFeatures.cs) separa o conjunto de opções dos quadros novos do conjunto usado para ler um quadro anterior. O [adaptador](back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs) preserva arquivos inalterados. `card.create` e `card.edit` aceitam `table` no [formato documentado](FORMATO.md#recursos-do-quadro-e-cartões-de-tabela). O cartão mantém seu tipo no ciclo de edição. O [editor](front/src/BoardSettings.tsx) escolhe um campo de soma, grava valores com ponto e mostra reais em português. O rascunho opcional do editor de tarefa não cobre tabelas. Fechar o formulário da tabela sem salvar descarta as alterações.

Se faltar uma ação, confirme permissão, branch, tipo habilitado e campos visíveis. Para referências e PRs, confira o índice, **Fluxo avançado de tarefas**, as regras e os destinos de revisão e aprovação. Uma tarefa pode estar numerada com o número oculto. Reative o campo para recuperar a exibição. Ocultar campos não restringe acesso aos arquivos. Para falhas de leitura, pare as gravações, faça backup e compare as chaves de configuração e tabela em uma cópia do repositório. Recupere a revisão consistente de quadro, cartões, fluxo e índice antes de retomar. Evite versões antigas do aplicativo depois de criar tabelas. Uma versão anterior pode interpretar a tabela como tarefa sem número. Se o retorno da cópia falhar, confira o histórico e o menu **Quadros** antes de repetir.

**Verificação local da entrega de 20/12/2026.** Passaram 256 testes .NET e o caso adicional de PostgreSQL no ensaio descartável de publicação, 129 testes Python, tipagem e build. O Vite manteve o aviso de tamanho do pacote de rotas, com 593,66 kB minificados e 183,38 kB com gzip. A [suíte simulada](front/tests/browser/kanban.test.mjs) passou nos 74 testes, incluindo a verificação de acessibilidade da configuração, da cópia e da tabela. Uma rolagem indevida do diálogo em 360 px foi corrigida limitando o cabeçalho à grade. O [teste integrado](front/tests/browser/quadros.test.mjs) passou no Chromium com API e Git locais descartáveis. O servidor de demonstração foi atualizado com os volumes preservados. A revisão, os três quadros e os dez cartões ficaram inalterados. A [impressão com ops](#hospedagem-privada-e-cotas-reais), considerando apenas os arquivos presentes no diretório de trabalho, foi `5986d917b0a879c29089f0a5ce44209aaaa9f9c56196ca04f05a693332e565f6`. Faltam as verificações destas funções em dispositivo físico, com leitor de tela e em repositório real do GitHub.

### Criação no cabeçalho do Kanban

**Revisão iniciada pelo responsável em 19/12/2026.** [Decisão](DECISOES.md#ações-de-criação-no-kanban) · [manual](docs/testes/interface.md#criar-colunas-e-tarefas) · [aula 14](docs/curso/14-interface.md#exercício-de-foco-no-kanban). No [front](front/src/routes/index.tsx), **Nova coluna** e o menu do quadro reutilizam `ColumnForm`. **Adicionar tarefa** informa a coluna de origem ao editor. Os botões de escrita dependem da permissão e ficam indisponíveis durante a gravação. O [modelo](front/src/model.ts) usa o mesmo limite de 30 na interface e no esquema de leitura do quadro. A [regra do núcleo](back/src/UaiTatu.Core/Workspace.cs) continua valendo para todos os clientes. Nenhuma mudança no formato do workspace, no contrato ou nas credenciais.

**Sintomas e recuperação.** Com tarefas encerradas, a ação principal saía da tela em larguras como 320, 360, 390 e 391 px. Confira no [CSS](front/src/style.css) a quebra de linha e a versão compacta do seletor de coluna. Se o quadro rolar para a direita e o teclado ficar no botão inicial, confira `focusColumnOnClose`. O Kobalte restaura o foco ao fechar o diálogo e o menu. Após a gravação, o front usa o identificador da última coluna devolvida pelo servidor. Ao saltar, usa o identificador escolhido. A movimentação do foco ocorre após o tratamento de fechamento. Se houver dúvida sobre a gravação, consulte o histórico antes de criar outra coluna.

**Cobertura.** A [suíte de interface](front/tests/browser/kanban.test.mjs) usa o [simulador HTTP](front/tests/browser/fixture.mjs). A verificação do cabeçalho inclui 17 larguras entre 320 e 1366 px, presença de encerradas, limite de colunas, cancelamento, navegação por teclado e criação de cartão na etapa nova. O Impeccable 4.13.16 apontou uma faixa na lateral do aviso de merge. A nova execução de `detect --json front/src/` não indicou ocorrências depois da mudança para fundo suave e contorno completo. Continuam pendentes a validação visual final pelo responsável, os leitores de tela reais e o teste em celular físico.

**Verificação em 19/12/2026.** Impressão pelo [comando que inclui ops](#hospedagem-privada-e-cotas-reais) — `8557e239c18bddcc448eb04a55df8f3b07f51b1ef271d52d8514313dfbfd16c3`. Passaram 67 testes no Chromium, 254 em .NET e 128 em Python, além da tipagem e da compilação do front. O caso PostgreSQL pertence ao [ensaio de publicação](docs/testes/vps.md#prova-local), que não foi repetido nesta revisão. O Vite emitiu um aviso de tamanho para o JavaScript das rotas. O arquivo minificado ocupou 571,60 kB, acima do limiar de 500 kB, e 177,15 kB com gzip. Na demonstração local, a troca apenas do front preservou a API e a contagem de tarefas. As gravações dos testes de interface ficaram no simulador.

### Navegação horizontal no Kanban

Em 19/12/2026, a [revisão visual](DESIGN.md#ações-do-quadro) identificou que a sexta coluna ficava cortada mesmo em tela larga. O [CSS](front/src/style.css) limita a base das colunas antes de dividir a sobra. Só a região `.kanban` oculta a barra e mantém `overflow-x: auto`. Para conferir o deslocamento, ponha o foco na região. As setas no título de uma coluna têm outra função e podem reordenar o quadro.

Se o seletor **Colunas** sumir com etapas fora da tela, compare `scrollWidth` e `clientWidth` em [mountBoard](front/src/routes/index.tsx). O `ResizeObserver` acompanha a área visível. O Solid renova a medição quando mudam as colunas, mesmo que a janela continue igual. Até 1220 px o seletor continua disponível sempre. [Regressão no Chromium](front/tests/browser/kanban.test.mjs) · [teste com dispositivos físicos](docs/testes/interface.md#navegar-sem-barra-horizontal) · [aula 14](docs/curso/14-interface.md#exercício-de-foco-no-kanban).

**Prova de 19/12/2026.** No navegador da demonstração local, em tema escuro e área de 1920 × 952 px, as seis colunas e os dez cartões ficaram visíveis sem barra horizontal. A API permaneceu no mesmo contêiner. No Chromium com API simulada, a sétima coluna ativou o seletor mesmo sem redimensionar a janela. A navegação por setas e pelo menu preservou o histórico. O teste também verificou a ausência da barra em 390, 1360 e 2400 px. A conferência em tela de toque e touchpad físicos segue pendente.

### Caminho de uma movimentação

1. A interface mostra uma prévia durante o arraste. Ao soltar, posiciona o cartão de forma otimista e envia `card.move` com a revisão lida. A animação sinaliza a gravação pendente.
2. `saveWorkspace` envia o pedido para a API. `WorkspaceService.SaveAsync` compara a revisão, `Workspace.Apply` muda a posição e `WorkspaceFiles.Write` calcula diferenças em memória. Um movimento sem mudanças não cria commit.
3. No modo local, o servidor usa um índice temporário exclusivo e `git update-ref` com a revisão esperada em `main`. No GitHub, a gravação informa a revisão esperada da branch em `expectedHeadOid`. A origem e o destino entram na mesma alteração.
4. Se outra gravação chegou antes, confira a versão devolvida pelo servidor antes de repetir a ação. A conciliação de rascunhos prevista em [Continuidade dos dados](DECISOES.md#continuidade-dos-dados) ainda está pendente.

### Cache do GitHub no protótipo

Na revisão histórica `e84c7f0`, `getBlob` mantinha até 384 entradas de até 48.000 caracteres Base64 por entrada e removia a menos usada recentemente, sem expiração temporal. `materialize` e `inWorkspace` usavam arquivos temporários.

O [adaptador C#](back/src/UaiTatu.Infrastructure/GitHubRepository.cs) reutiliza conteúdo imutável pelo hash Git apenas na mesma operação, por exemplo na releitura após gravar. A operação começa por uma leitura nova da branch e da árvore. O servidor conserva o token temporário da instalação em memória e o renova quando faltam dois minutos ou menos. Não registre conteúdo, tokens, respostas brutas ou o PEM no diagnóstico. Esse adaptador com chave compartilhada continua separado do Kanban individual.

### Leituras repetidas no Kanban individual

**Etapa 4 em 19/12/2026, por delegação.** A [decisão de cache temporário](DECISOES.md#cache-temporário-dos-cartões) foi aplicada à leitura de `GET /api/github/installations/{installationId}/repositories/{repositoryId}/workspace`. A [aula 34](docs/curso/34-leituras-repetidas.md) parte da medição da aula 33. A página e a API continuam com `no-store`. O contrato HTTP, os volumes e o formato do Git permanecem os mesmos.

1. A [sessão](back/src/UaiTatu.Api/GitHubLogin.cs) recebe um identificador interno aleatório, distinto da credencial. O [adaptador individual](back/src/UaiTatu.Infrastructure/IndividualRepository.cs) resolve o destino novamente, confere instalação, usuário, permissão, ativação, versão da conexão, proteção e ponta da branch. Uma sessão sem autorização não consulta os arquivos retidos.
2. A [cópia em memória](back/src/UaiTatu.Infrastructure/WorkspaceReadCache.cs) pertence à sessão e ao usuário, instalação, repositório, titular, nome, visibilidade, conexão, branch e revisão. É um dicionário somente para leitura dos arquivos gerenciados. O cache exclui permissões, tokens, histórico e respostas HTTP. Um acerto evita buscar árvore e conteúdos. Ainda são necessários paginação, GraphQL, detalhes do repositório, branch e histórico.
3. O servidor interpreta os arquivos e confirma o acesso e a conexão outra vez antes da entrega. Uma mudança de permissão pode reduzir o quadro a somente leitura. Em perda de acesso, a API recusa a entrega com 403. Em mudança da ponta no decorrer dessa leitura, descarta a cópia do repositório e responde 503 sem dados. Consulte novamente. Nenhum erro do GitHub autoriza recorrer à versão guardada como alternativa.
4. Só uma leitura completa confirmada publica os arquivos. Uma reserva invalidada enquanto o download estava em curso não pode preencher uma entrada posterior. Leituras simultâneas sem cópia disponível podem baixar os mesmos arquivos. Comandos, migrações, ativações, backups e automações seguem lendo a origem. Uma tentativa de commit individual descarta as cópias do destino mesmo se a resposta se perder. Antes de repetir, consulte a posição e o histórico.
5. Sair invalida a sessão e descarta suas entradas. Desconectar ou reconectar descarta as cópias do repositório em todas as sessões. A [nova consulta das listas](back/src/UaiTatu.Infrastructure/GitHubAccess.cs) descarta as instalações e repositórios ausentes na sessão consultada. Outras sessões voltam a verificar os próprios acessos. Mudanças externas ou das automações são percebidas na próxima conferência. Uma nova revisão exige leitura completa. Não há sinal em tempo real para uma aba parada.

**Limites internos.** O prazo absoluto de dois minutos começa antes da leitura da árvore. Um temporizador descarta a entrada sem depender de nova consulta. A verificação do relógio em cada uso também recusa uma entrada vencida. A API aceita no máximo 64 entradas, incluindo reservas, e estima até 16 MiB de arquivos retidos por processo. A estimativa usa 1.024 bytes por entrada preenchida e 256 por arquivo, mais dois bytes por unidade UTF-16 dos caminhos e textos. O descarte começa pelas mais antigas. O limite não mede a memória total do processo, os objetos em uso ou os buffers de rede. O Git continua sendo a origem. Para descartar tudo, reinicie a API em janela controlada, preservando volumes, fila e diário. Todas as pessoas precisarão entrar novamente.

**Resultado simulado.** O [contador](back/tests/UaiTatu.Tests/GitHubCapacityTests.cs) verificou uma árvore e oito históricos em oito leituras consecutivas com duas páginas por lista. Em cem cartões distintos, a primeira exigiu 114 chamadas REST e cada repetição, 13. O total caiu de 912 para 205 mantendo 16 consultas GraphQL. Veja a [tabela dos quatro cenários](docs/operacao/primeiro-grupo.md#mesma-revisão-dentro-de-dois-minutos) e o [manual de revogação e expiração](docs/testes/leituras-repetidas.md). A prova anterior com contas reais ocorreu antes deste cache. Ainda falta repetir no destino com acesso real, incluindo o consumo da primeira leitura e o comportamento sob carga.

**Revisão testada.** A impressão dos arquivos de implementação, testes e configurações calculada pelo [comando da etapa 4](#capacidade-local-e-opções-de-hospedagem) passou a `dbf72d0ae5496430c5c150df73ce0ed0f568ed24347a37ee99cff2eeb9b05532`. Passaram 237 testes .NET, 65 no Chromium, 111 em Python, a checagem de tipos, o build do front e o [login fictício com imagens compiladas](docs/testes/capacidade.md#login-fictício-nas-imagens-compiladas). Nenhuma operação em conta real nesta rodada.

## Configuração da instância

O Compose padrão só interpola a porta local. Para acesso remoto, use [o complemento explícito](README.md#conectar-um-repositório-privado-do-github). Fora do Docker, o backend lê a configuração do processo, sem carregar automaticamente o `.env` da raiz. Reinicie após mudanças. Use [`.env.example`](.env.example) como referência. Mantenha o prefixo `TRAMA_` enquanto o código usar esses nomes.

| Variável | Efeito atual |
| --- | --- |
| `UAITATU_PORT` | Porta do front no computador, padrão 3001. A API não publica uma porta no host. |
| `UAITATU_API_URL` | Usada pelo servidor do front. O Compose define `http://back:8080`. Fora dele, o padrão é `http://127.0.0.1:5080`. |
| `UAITATU_DATA_KEY_FILE`, `UAITATU_CODE_CLIENT_ID` e `UAITATU_CODE_KEY_FILE` | No [complemento opcional](compose.vinculos.yaml), os dois caminhos externos viram segredos montados no backend em `UAITATU_DATA_KEY` e `UAITATU_CODE_KEY`. O Client ID dos dados vem do login. |
| `TRAMA_GITHUB_REPO` | Em branco seleciona Git local. O valor `titular/repositorio` seleciona o GitHub. |
| `TRAMA_DATA_DIR` | Diretório pai do repositório local `repo.git`. O Compose usa `/data`. Fora do contêiner, o padrão é `.kanban-data` na raiz de conteúdo da API. Para dados anteriores, use o caminho absoluto de uma cópia verificada. |
| `TRAMA_GITHUB_BRANCH` | Branch remota, com padrão `main`. |
| `TRAMA_GITHUB_APP_ID` e `TRAMA_GITHUB_APP_PRIVATE_KEY_FILE` | ID da GitHub App e caminho do arquivo PEM que o servidor lê para autenticar a integração. |
| `TRAMA_ACCESS_KEY` | Chave de entrada no site. Opcional em modo local e obrigatória com pelo menos 16 caracteres no modo GitHub. Em branco, o modo local dispensa login. |
| `TRAMA_SECURE_COOKIE` | Com `true`, ativa a opção `Secure` do cookie de sessão. A sessão protegida dura até 12 horas ou até reiniciar a API. O navegador recebe `uaitatu.session` com `HttpOnly` e `SameSite=Strict`. |

Guarde o PEM fora do projeto. Preserve os segredos fora da documentação, dos commits, dos logs de teste e das capturas de tela. A cópia dos arquivos do workspace e a recuperação das credenciais da instância são procedimentos separados.

### Ensaio isolado do login

A [configuração real de desenvolvimento](README.md#login-individual-com-github) usa um segredo OAuth separado. O teste abaixo usa um texto fictício legível pelo contêiner. Execute em Bash ou Zsh na raiz com a porta 3197 livre. Use um terminal sem variáveis exportadas do protótipo. O script de teste para no redirecionamento e simula a recusa localmente. Não autorize uma App no navegador durante esse ensaio.

```sh
(
  set -e
  export COMPOSE_PROJECT_NAME="uaitatu-login-$(date +%s)"
  export UAITATU_PORT=3197 UAITATU_GITHUB_CLIENT_ID=app-ficticia
  pasta=$(mktemp -d)
  export UAITATU_GITHUB_CLIENT_SECRET_FILE="$pasta/ficticio"
  printf 'somente-ensaio' > "$pasta/ficticio"
  chmod 644 "$pasta/ficticio"
  docker compose -f compose.yaml -f compose.login.yaml up -d --build
  docker compose exec -T front node tests/login.mjs http://localhost:3197
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1
  docker compose down
)
```

A permissão de leitura geral acima vale exclusivamente para o texto fictício em diretório temporário. Para um segredo real, restrinja a leitura como no README. Se o ensaio parar antes do fim, use o nome do projeto exibido pelo Compose com `docker compose -p NOME down`.

**Resultado de 17/12/2026.** Passaram os 25 casos xUnit, incluindo dez de [login com provedor simulado](back/tests/UaiTatu.Tests/GitHubLoginTests.cs), a checagem TypeScript, o build do front e o [teste HTTP do front](front/tests/login.mjs). No Chrome, a entrada abriu a demonstração sem login, a atualização manteve os cartões e foi possível voltar à entrada. Conferimos também o aviso de falha. O [ensaio com a App privada](#login-real-com-a-uaitatu-dev) complementa esses testes.

- **Configuração.** O [Compose de login](compose.login.yaml) define `UAITATU_ORIGIN` pela porta do front e monta o arquivo de `UAITATU_GITHUB_CLIENT_SECRET_FILE` apenas no back. Fora do Compose, informe também a origem completa, sem barra final, com HTTPS ou HTTP de loopback. Se algum dos três parâmetros estiver presente, os demais são obrigatórios. A API recusa `TRAMA_GITHUB_REPO`, `TRAMA_ACCESS_KEY` e migração nesse modo. O diretório de demonstração é temporário e independente de `TRAMA_DATA_DIR`.
- **Entrada.** A [rota do front](front/src/routes/auth.github.$action.ts) repassa apenas o início e o retorno. [GitHubLogin](back/src/UaiTatu.Api/GitHubLogin.cs) verifica a origem do POST e usa o middleware OAuth do ASP.NET Core. O cookie de correlação dura cinco minutos. O estado protegido e o verificador PKCE vinculam o retorno à entrada. O segredo e a troca do código ficam no back. Somente o ID e o login retornados por `GET /user` identificam a pessoa. Na versão inicial, ambos os tokens eram descartados. Para [consultar permissões](#consulta-de-instalações-e-permissões), a API agora mantém apenas o token de acesso protegido na memória da sessão. O navegador continua recebendo somente a chave de sessão protegida.
- **Sessão.** O cookie `uaitatu.identity` usa `HttpOnly`, `SameSite=Lax` e `Secure` quando a origem usa HTTPS. Cada chave protegida aponta para uma sessão no processo, com limite de 4.096 entradas e duração máxima de oito horas. A API limita os inícios a dez por minuto por endereço visto pelo back, compartilhado pelo front no Docker. Sair invalida até uma cópia anterior do cookie. Reiniciar o back encerra todas as sessões e reinicia o quadro temporário. A demonstração não é um espaço privado por usuário.
- **Diagnóstico e retorno.** Em erro, confira porta, origem, endereço exato de callback, Client ID e permissão de leitura do arquivo. Comece outra entrada no mesmo navegador. Não registre cookies, corpo de respostas, parâmetros de retorno, tokens ou segredos em logs, proxies ou capturas. Se houver suspeita de exposição, revogue o segredo afetado no GitHub, substitua o arquivo e recrie a instância. Para voltar à demonstração persistente, pare o projeto de login e retome o projeto original com o Compose padrão. O volume anterior permanece intacto.

**Formulário no Chrome em 18/12/2026.** Se o clique falhar antes de abrir o GitHub e o teste HTTP passar, confira a política de referência na página de entrada. O navegador omitia a origem esperada no POST com a política global `no-referrer`. A [página de login](front/src/routes/index.tsx) usa agora `same-origin` na entrada individual sem sessão. O [teste no Chromium](front/tests/browser/kanban.test.mjs) confere a origem enviada ao próprio front e a ausência de `Referer` no destino externo. Mantivemos a validação exata da API e repetimos o login real com sucesso. Veja a [aula 3](docs/curso/03-login-github.md#quando-o-teste-http-passa-e-o-botão-falha).

### Login real com a UaiTatu Dev

**Verificado em 17/12/2026 no Chrome e no Docker local.** Na [App privada](https://github.com/settings/apps/uaitatu-dev), confirmamos o App ID `6240253` antes de salvar `http://localhost:3001/auth/github/callback` em **General → Redirect URI**, sem curingas. A expiração de tokens de usuário continuou ativa. Em **Credentials**, havia um par de chaves e nenhum segredo OAuth. Geramos um único **Client secret** e conferimos que o par de chaves permaneceu cadastrado. A App pública, a instalação de teste, o PEM e o `.env` anterior foram preservados.

**Reprodução.** Use o [procedimento de desenvolvimento](README.md#login-individual-com-github) com o projeto Compose `uaitatu-login`. O **Client ID** identifica o cliente OAuth. O **App ID** numérico continua na configuração da instalação. O arquivo local `.env.login` é ignorado pelo Git, tem modo `0600` e guarda porta, Client ID e caminho absoluto do segredo. No ambiente validado, o arquivo externo fica em `~/.config/uaitatu/dev-oauth`, sob diretório `0700`. O titular tem leitura e escrita. Uma ACL concede apenas leitura ao UID da API, `1654` nesta imagem. Confira o UID ao trocar de imagem. O Compose monta o arquivo somente no back em `/run/secrets/github_client_secret`.

1. Abra a entrada em `http://localhost:3001`. Antes de autorizar, confira a App, a conta e a origem de retorno. Na primeira tentativa, **Cancel** devolveu a tela de entrada com aviso genérico. Ao repetir, **Authorize** permitiu confirmar a conta. O botão ficou disponível ao rolar a página até o fim do pedido. Se a conta já autorizou a App, a tela de consentimento pode não reaparecer. Para repetir a recusa sem revogar o acesso, use o [teste local](#ensaio-isolado-do-login).
2. O retorno terminou na raiz sem parâmetros OAuth. Recarregar manteve a identidade esperada. **Experimentar o UaiTatu** abriu somente o Git local com dados fictícios. **Minha conta** voltou à sessão. O contêiner não recebeu o PEM nem o repositório remoto.
3. Com a sessão do Chrome aberta, um cliente HTTP independente sem cookies recebeu a entrada anônima, `GET /api/session` com `individual: true` e `login: null` e origem local no workspace. Uma tentativa de entrada por chave fictícia em `POST /api/session` devolveu 405. Para repetir manualmente, abra outra janela privada sem cookies e confira que a conta não aparece.
4. **Sair do UaiTatu** voltou à entrada. Recarregar manteve a sessão encerrada. A saída não desconecta a conta do GitHub nem revoga o consentimento dado à App. Encerramos a instância com `docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml down`, preservando o volume.

**Recuperação.** Se o arquivo não puder ser lido, verifique primeiro a montagem e a ACL. Se o segredo tiver sido perdido, o GitHub não volta a mostrar o valor. Gere outro na mesma App, guarde-o em novo arquivo restrito, atualize o caminho e recrie o back. Valide o login antes de remover uma credencial antiga ainda em uso. Em caso de exposição, priorize a revogação e interrompa o uso da credencial afetada. A troca do segredo OAuth não exige trocar o PEM. Não guarde valores em documentação, logs ou capturas.

O ensaio original confirmou identidade e isolamento da sessão. A etapa seguinte acrescentou a consulta de permissões abaixo.

### Consulta de instalações e permissões

**Resultado de 17/12/2026.** Com a UaiTatu Dev e a conta pessoal autenticada no Chrome, apareceu uma instalação ativa com apenas o repositório privado de teste. O resultado confirmou administração, leitura e escrita. A CLI confirmou de forma independente `private=true`, `archived=false` e `admin`, `pull` e `push` verdadeiros. Atualizar removeu a verificação anterior. Sair e recarregar voltou à entrada. As duas rotas sem cookie devolveram 401 sem corpo. Nenhum conteúdo remoto foi lido ou gravado. O ambiente foi encerrado ao final. Não alteramos a instalação para provocar uma revogação real.

**Como repetir.** Use a [configuração de login](README.md#login-individual-com-github). Consulte as instalações e confira titular, visibilidade e repositório. Selecione **Verificar permissões**. Para comparar com outra via, no terminal autorizado confirme que a CLI está na mesma conta. Substitua `repo` pelo repositório fictício de treinamento e mantenha a saída privada.

```sh
gh api user --jq .login
repo='equipe/dados'
gh api "repos/$repo" --jq '{private,archived,permissions:{admin:.permissions.admin,push:.permissions.push,pull:.permissions.pull}}'
```

A CLI pode ter acesso mais amplo que a App. Compare as permissões da pessoa e confira separadamente o acesso a `Contents` da instalação. O comando não lista instalações. O teste no navegador usa o token de usuário emitido para a própria App.

**Caminho da consulta.** A API usa [as listas do GitHub](https://docs.github.com/en/rest/apps/installations) em `GET /user/installations` e `GET /user/installations/{id}/repositories`. Solicita 100 itens por página até o total informado. Descarta instalações suspensas, repositórios desabilitados e vínculos com titular divergente. Um erro de página, total variável ou ID repetido interrompe o resultado. Sem instalação ativa, uma lista vazia é válida.

**Consulta de papel.** A [consulta REST por colaborador](https://docs.github.com/en/rest/collaborators/collaborators#get-repository-permissions-for-a-user), que usava o login da sessão e conferia o ID retornado, foi [substituída em 18/12/2026](DECISOES.md#consulta-de-instalações-e-permissões) após a recusa com uma conta leitora.

[CheckAsync](back/src/UaiTatu.Infrastructure/GitHubAccess.cs) refaz as listas, resolve os dois IDs e usa os nomes retornados pelo GitHub como variáveis de `WorkspaceAccess`. Esse POST GraphQL é uma consulta de metadados com o mesmo token de usuário. Confira o ID e o login de `viewer` contra a sessão. Confira o ID, nome com titular, visibilidade e arquivamento de `repository` contra o catálogo. Repositório desabilitado, divergência ou papel ausente ou desconhecido impedem a confirmação. Se vier `errors` junto com dados, a API descarta a resposta e devolve 503.

O adaptador traduz [viewerPermission](https://docs.github.com/en/graphql/reference/repos#repository) em leitura para `READ` e `TRIAGE`, escrita para `WRITE` e `MAINTAIN` e administração para `ADMIN`. [RepositoryAccess](back/src/UaiTatu.Core/RepositoryAccess.cs) combina o papel com `Contents`, arquivamento e titularidade. Administração é independente da possibilidade de escrever pela App. Cada verificação consome a cota da pessoa. Uma consulta completa tem limite de 45 segundos. Ainda falta medir contas com muitas instalações.

**Diagnóstico e recuperação.** Em 401, entre novamente. Em 403 ou 404, atualize a lista e confira a instalação, o titular, a conta e os repositórios selecionados. Em 429 aguarde antes de repetir. Em 503 confira disponibilidade e repita a consulta completa. Não use uma lista anterior nem a chave de instalação para contornar uma recusa. Ao trocar de aba a interface limpa os resultados. A demonstração permanece separada.

**Prova automatizada.** Em 17/12/2026 passaram os 45 casos xUnit no Docker, os 30 casos do filtro da aula 4 em execução separada, a verificação de tipos, o build do front e o teste HTTP de login. Os [testes do login e das consultas](back/tests/UaiTatu.Tests/GitHubLoginTests.cs) usam sessões reais do ASP.NET Core com respostas fictícias do GitHub. Incluem paginação, titularidade, organização, arquivamento, dois usuários, expiração curta, perda do vínculo e recusa do token. A [aula 4](docs/curso/04-permissoes.md) explica como repetir. Naquela entrega faltavam contas reais com permissões diferentes. A [prova posterior na organização](#revogação-de-token-e-de-acesso-ao-repositório) validou a retirada entre consultas. O bloqueio durante uma operação em andamento continua coberto por simulação.

### Conferência dos cadastros no GitHub

Siga a [decisão sobre visibilidade](DECISOES.md#visibilidade-das-instalações). A criação do cadastro, a instalação em um repositório e a ligação ao backend são operações distintas. Este roteiro cobre a UaiTatu Dev e a UaiTatu pública. Consulte também a [UaiTatu Automations](#ensaio-real-dos-vínculos).

**Desenvolvimento verificado em 17/12/2026.** Em [GitHub Apps](https://github.com/settings/apps), conferimos o App ID `6240253` e [alteramos apenas o nome](https://docs.github.com/en/apps/maintaining-github-apps/modifying-a-github-app-registration#changing-the-basic-information-of-a-github-app) de `notegit-caranguejo-mg` para [UaiTatu Dev](https://github.com/settings/apps/uaitatu-dev). O identificador da URL passou a `uaitatu-dev`. **Advanced → Make public** confirmou que o cadastro continua privado. Não acione esse botão.

- Com autenticação da própria App, `GET /app` e `GET /repos/{titular}/{repositorio}/installation` devolveram 200. A instalação `193431124` permanecia ativa, com seleção explícita de repositórios, `contents: write`, `metadata: read` e nenhum evento. A consulta a `/user/installations` com o token da CLI retornou 403. Esse resultado isolado não comprova perda da instalação.
- Por delegação, repetimos apenas a leitura para evitar novos commits. Em um projeto Compose isolado com o complemento do GitHub, iniciamos a API com o UID do proprietário do PEM e a compilação montada somente para leitura. Com a configuração de desenvolvimento preservada, abrimos uma [sessão e consultamos o workspace](docs/decisoes/0002-monorepo-dotnet.md#como-uma-ação-atravessa-a-aplicação). A origem era `github` e a revisão coincidiu com `gh api "repos/$repo/commits/main" --jq .sha`, com `repo` definido como o repositório de teste. A [prova de escrita](#ensaio-de-movimentação-no-github) é anterior à renomeação.
- Se a leitura falhar, confira o ID, a leitura do PEM pelo processo, a branch e o acesso da instalação em **Only select repositories**. Corrija a configuração de teste e reinicie a API. Não amplie a instalação nem troque a chave pela de outro ambiente.

**Seleção atual da UaiTatu Dev em 18/12/2026.** A [restauração](#restauração-e-reconexão-no-github) acrescentou a cópia privada à origem. O [ensaio de PR obrigatório](#kanban-com-pr-obrigatório) acrescentou um terceiro destino público de treinamento. A [criação guiada](#criação-guiada-com-a-conta-titular) acrescentou um quarto destino privado sem alterar os outros três. O [ensaio com README inicial](#criação-guiada-com-readme-inicial) acrescentou o quinto repositório, também privado. O [ensaio de vínculos](#ensaio-real-dos-vínculos) acrescentou o sexto, um workspace privado dedicado. A instalação continua limitada à seleção explícita.

**[UaiTatu pública](https://github.com/apps/uaitatu) criada e verificada em 17/12/2026.** Antes da criação, a consulta a `apps/uaitatu` retornou 404. Após o bloqueio inicial e a confirmação do responsável, conferimos novamente a lista de Apps de `caranguejo-mg` para evitar duplicação. O GitHub atribuiu o App ID `6275404` e o identificador `uaitatu`.

Nos [ajustes da App existente](https://github.com/settings/apps/uaitatu), **Advanced** oferecia **Make private**, confirmando a visibilidade pública. Em **Optional features**, a expiração dos tokens de usuário estava ativa. Em **General**, webhook, Device Flow e OAuth durante a instalação estavam desativados. Para conferir esses estados, não acione os botões de alteração.

Critérios usados no cadastro, para reprodução em outro ambiente com nome próprio e autorização do titular.

1. No [formulário de registro](https://docs.github.com/en/apps/sharing-github-apps/registering-a-github-app-using-url-parameters), confira o nome **UaiTatu**, a página provisória `https://github.com/caranguejo-mg` e a orientação para instalar somente nos repositórios de dados. Não inclua segredos na URL.
2. Selecione **Any account** explicitamente. Mesmo com `public=true`, encontramos **Only on this account** marcado. Confira **Contents → Read and write** e **Metadata → Read-only** obrigatória. Deixe todas as demais permissões sem acesso.
3. Mantenha a expiração dos tokens de usuário habilitada. Confira webhook, Device Flow e OAuth durante a instalação desativados, sem eventos, callback ou URL de configuração. Os parâmetros `contents=write`, `webhook_active=false` e `request_oauth_on_install=false` servem para preencher o formulário. Confira os controles antes de salvar.

A consulta abaixo confirmou o titular, o ID e o nome acima, somente `contents: write` e `metadata: read` e a lista de eventos vazia. Para repeti-la, use a CLI sem gerar credenciais da App pública.

```sh
gh api apps/uaitatu --jq '{id, slug, nome: .name, titular: .owner.login, permissoes: .permissions, eventos: .events}'
```

Se o nome não for localizado, confira o cadastro na conta proprietária antes de tentar criá-lo de novo. O protótipo continua usando a integração privada até que o acesso individual e o isolamento entre workspaces sejam validados.

## Formato dos dados

O [guia para quem usa os arquivos fora do UaiTatu](FORMATO.md) deve funcionar de forma independente. Ele está em preparação. Antes de publicar uma versão, teste os exemplos com o leitor e o gravador correspondentes, ensaie a recuperação em uma pasta vazia e confira se o texto não depende de links privados ou de dados reais. Mantenha as versões anteriores disponíveis.

O [exemplo de pastas](README.md#arquivos-no-git) mostra a organização de `quadros/`. No formato atual, `quadro.md` usa `schema: 1`, `id`, `name`, `color` e uma lista ordenada de 1 a 30 colunas com `id`, `name` e `color`. O corpo contém a descrição do quadro. O identificador do quadro deve corresponder à pasta.

Exemplo completo de `quadros/infraestrutura/a-fazer/automatizar-backups.md` com cabeçalho YAML.

```markdown
---
id: automatizar-backups
order: 0
title: Automatizar backups
assignee: ''
tag: infraestrutura
priority: high
due: '2026-12-21'
---

Verificar a restauração em um ambiente isolado.
```

- O identificador do cartão deve corresponder ao nome do arquivo sem `.md` e ser único no quadro. Use de 1 a 64 caracteres, com letras minúsculas de `a` a `z`, dígitos e hífen. O primeiro caractere deve ser letra ou dígito.
- Com cabeçalho, todos os campos do exemplo são obrigatórios. Use `''` para responsável, etiqueta ou prazo sem valor. A prioridade aceita `none`, `low`, `medium` ou `high`. A ordem é um inteiro a partir de zero. Empates são resolvidos pelo identificador.
- Sem cabeçalho, o leitor usa um título `#` no início do texto ou deriva o título do nome do arquivo. Uma pasta de coluna pode aparecer no Git mesmo vazia de cartões se contiver `.gitkeep`.
- Os [testes de formato](back/tests/UaiTatu.Tests/FormatTests.cs) verificam a preservação de campos YAML adicionais, inclusive valores aninhados e propriedades de colunas após mudar a ordem. O código preserva o corpo original se o texto lido não mudar. A serialização pode alterar comentários e estilo do cabeçalho. Bibliotecas antigas podiam descartar campos.

O [índice de numeração](FORMATO.md#como-localizar-o-número-de-uma-tarefa) é opcional. O `id` continua identificando o arquivo dentro do quadro. Em uma criação, o front gera um UUID e o repete se o mesmo formulário for reenviado. Ele vira o nome do arquivo. Na versão 2, a reserva no índice também impede que uma repetição após a remoção do arquivo recrie a tarefa. A chave é local ao formulário. Recarregar a página ou abrir outro formulário pode gerar uma operação diferente.

### Validação e recuperação de migrações

A [migração local](back/src/UaiTatu.Infrastructure/Migration.cs) acrescenta apenas `quadros/workspace.json` a um workspace antigo. Para ensaio, use um volume isolado que já contenha uma **cópia conferida** de `repo.git` na versão anterior. Faça um backup. No exemplo abaixo, `uaitatu-ensaio` é o projeto de teste. A demonstração nova já está numerada, então a prévia deve recusá-la.

```sh
docker compose -p uaitatu-ensaio run --rm --no-deps back dotnet run --project src/UaiTatu.Api --no-restore -- migrate FIN
```

Confira a revisão e a lista de identificadores. A sequência segue os IDs dos quadros em ordem ordinal, as colunas na ordem do quadro e os cartões por ordem e ID. Para aprovar, repita o mesmo comando acrescentando `--approve HASH` após `FIN`. Substitua `HASH` pelo resumo SHA-256 mostrado na prévia. A aprovação recalcula o resumo da revisão e do conteúdo e exige a mesma revisão ao publicar. Uma diferença exige nova prévia. Confira o commit e os arquivos originais.

O acesso administrativo ao terminal é um pré-requisito operacional. O commit registra o usuário do processo, geralmente `app` no Docker. Isso ainda não comprova a identidade de quem administra o GitHub. A API web não oferece migração com a chave compartilhada. No login individual, [a rota administrativa](back/src/UaiTatu.Api/IndividualWorkspace.cs) usa uma prévia vinculada à sessão, aos IDs, à branch, à sigla e ao resumo do conteúdo e da revisão. A confirmação expira em dez minutos. A mudança acrescenta apenas o índice. Em caso de conflito, releia e gere outra prévia. [Prova simulada](back/tests/UaiTatu.Tests/RemoteMigrationTests.cs) e [passos de operação](docs/testes/automacoes.md#ensaio-manual-do-kanban). Para a [aprovação no produto](DECISOES.md#aprovação-de-mudanças-no-formato-dos-arquivos), mantenha o roteiro completo abaixo.

1. Registre a revisão de origem e faça uma [cópia de recuperação](#cópia-e-recuperação). Confira se a prévia identifica os arquivos que serão alterados e preserva os demais.
2. Adie a atualização. Confirme que a leitura compatível continua disponível e que abrir o quadro, tentar editar ou receber um webhook não converte os arquivos. Teste a recusa de uma aprovação por alguém sem permissão de administração.
3. Altere a cópia após gerar a prévia. Confirme que o servidor exige uma nova aprovação. Simule uma falha durante a conversão e confira que a branch não recebeu uma atualização parcial.
4. Após aprovação válida, confira o commit exclusivo da migração, compare as diferenças com a prévia e valide os cartões, vínculos e campos extras. Registre as revisões anterior e posterior e o resultado da verificação.
5. Para ensaiar a recuperação, preserve uma cópia do estado atual e teste a reversão da migração em um novo commit em ambiente isolado. Se houver edições posteriores, concilie as diferenças e confira se essas edições continuam presentes. Valide a leitura com uma versão compatível antes de aplicar a recuperação ao workspace. Evite restaurar uma cópia antiga sobre alterações mais recentes.

## Teste local isolado

Com [Docker Compose](README.md#rodar-localmente), escolha um nome de projeto novo. Em Bash ou Zsh, mantenha o mesmo terminal para os comandos que usam `$ensaio`. O nome isola a rede, os serviços e o volume.

```sh
ensaio="uaitatu-ensaio-$(date +%s)"
docker compose -p "$ensaio" up --build -d
```

1. Abra [localhost:3001](http://localhost:3001) e confirme que a origem é local antes de editar. Crie um cartão fictício com Markdown. Edite, salve e confira a visualização sem fechar o cartão.
2. Arraste o cartão entre colunas, espere a indicação de gravação terminar e recarregue. Confira a posição, o texto e a entrada no Histórico.
3. Abra o mesmo quadro em duas abas. Salve uma alteração na primeira e, com a segunda ainda na revisão anterior, tente mover outro cartão. Confira o aviso e a preservação da primeira gravação.
4. Mova um cartão novamente para que esse seja o último commit. Com a API ligada, no mesmo terminal, verifique o caminho novo e a saída do caminho antigo. O Git pode exibir uma renomeação ou uma remoção e uma inclusão no mesmo commit.

```sh
docker compose -p "$ensaio" exec -T back git --git-dir=/data/repo.git log -1 --name-status -- quadros/
docker compose -p "$ensaio" exec -T back git --git-dir=/data/repo.git ls-tree -r --name-only HEAD -- quadros/
```

Para validar o código, rode os [testes e o build](README.md#verificar-a-entrega). Para uma verificação com o GitHub, use apenas o [repositório de teste dedicado](README.md#conectar-um-repositório-privado-do-github). Quando terminar a cópia ou os testes, `docker compose -p "$ensaio" down` encerra os serviços preservando o volume.

## Diagnóstico

No atendimento, siga o [roteiro sem acesso ao conteúdo](docs/operacao/suporte.md). As verificações que exigem ver o repositório de dados cabem à pessoa autorizada no próprio ambiente. Quem investiga reproduz a falha em uma instância isolada com dados fictícios. Para o beta, há um [teste de privacidade pendente](docs/operacao/suporte.md#teste-de-privacidade-para-o-beta).

| Sintoma | Primeira verificação |
| --- | --- |
| O cartão voltou à coluna de origem | [Distinguir conflito de gravação sem resposta](docs/operacao/suporte.md#como-interpretar-a-resposta). Evite repetir a ação antes de conferir o que foi registrado. |
| Abriu a demonstração no lugar dos dados esperados | Suspenda a edição e confira a origem, a branch e as variáveis efetivas do processo. Um diretório local novo recebe dados de demonstração. |
| GitHub lê, mas a gravação falha | Confira a instalação da GitHub App no repositório correto, acesso a Contents e regras da branch de teste. |
| O quadro deixou de abrir após edição externa | Compare o último commit com o anterior. Confira YAML, identificadores, nomes de arquivos e duplicatas. Use arquivos comuns em `quadros/`, sem links simbólicos ou submódulos. |
| Um commit antigo sumiu da tela | Consulte o Git do workspace. A tela reúne até 20 commits de `quadros/` por leitura. A consulta local usa o histórico do repositório bare. |

## Cópia e recuperação

O Git do código e o Git dos cartões são repositórios separados. Salvar o código do UaiTatu não inclui o volume do Docker, a pasta `.kanban-data/` nem o repositório remoto do workspace.

No [teste isolado](#teste-local-isolado), pare as gravações, use o mesmo terminal e guarde uma cópia completa fora do volume. Em uma pasta privada, com destino novo, execute os comandos abaixo. A última linha volta a iniciar a API.

```sh
dados=$(mktemp -d) &&
  docker compose -p "$ensaio" stop back &&
  docker compose -p "$ensaio" cp back:/data/repo.git "$dados/repo.git" &&
  docker compose -p "$ensaio" start back
```

Se a cópia falhar, verifique o destino antes de repetir e use `docker compose -p "$ensaio" start back` para retomar. O teste automatizado de espelho roda inteiramente no Docker. Para repetir manualmente a verificação abaixo em uma máquina com Git, use a cópia recém-criada. Os comandos criam uma cópia independente e conferem o histórico e os arquivos em outro diretório.

```sh
origem="${dados:?execute o teste local primeiro}/repo.git"
destino=$(mktemp -d) &&
  git clone --mirror --no-local "$origem" "$destino/repo.git" &&
  git --git-dir="$destino/repo.git" fsck --full &&
  git --git-dir="$origem" rev-parse refs/heads/main &&
  git --git-dir="$destino/repo.git" rev-parse refs/heads/main &&
  git --git-dir="$destino/repo.git" ls-tree -r --name-only main -- quadros/
```

Confira se os dois identificadores de commit coincidem. Para testar a cópia com o Git da imagem do backend, monte apenas o espelho recuperado e faça uma leitura sem publicar portas. O contêiner precisa de acesso de leitura. Em caso de erro de permissões, use a conta dona da cópia no Linux, como no exemplo abaixo.

```sh
docker compose -p "$ensaio" run --rm --no-deps --user "$(id -u):$(id -g)" \
  -v "$destino/repo.git:/data/repo.git:ro" back \
  git --git-dir=/data/repo.git show main:quadros/infraestrutura/quadro.md
```

Uma cópia temporária serve para o ensaio. Para guardar dados reais, use um destino persistente, protegido e independente da origem. Para o GitHub, faça a cópia do repositório do workspace com acesso autorizado e confira a branch configurada. O modo local lê apenas `main`. Em uma migração remota, confira o histórico e os arquivos no destino, autorize a GitHub App, atualize as variáveis da instância e reinicie. Preserve a origem até validar a leitura e a gravação. Se houver gravações divergentes, concilie os commits antes de voltar a apontar para a origem.

### Verificação de 17/12/2026

A [verificação em Docker](README.md#verificar-a-entrega) passou nos nove testes xUnit, na checagem de tipos e no build do front. O projeto de ensaio usou volume separado e a porta local 3101. A API ficou acessível apenas pela rede do Compose.

- No Chrome, a demonstração abriu com dez cartões. Um cartão criado recebeu referência, aceitou edição de Markdown e permaneceu aberto na visualização formatada. O arraste de `UAI-12` de **Backlog** para **A fazer** persistiu após recarregar. O histórico mostrou três commits distintos. A criação acrescentou o cartão e atualizou o contador. A movimentação trocou o caminho do mesmo UUID e corrigiu a ordem dos vizinhos no mesmo commit.
- Com os serviços parados, a cópia do volume e o espelho passaram em `git fsck --full`, preservaram o mesmo hash de `main` e permitiram reler o quadro em montagem de somente leitura. Os testes também cobrem pedidos simultâneos, repetição e restauração de um cartão excluído.
- Em um repositório temporário sem índice, a prévia `migrate FIN` e a confirmação do resumo criaram apenas `quadros/workspace.json` em um commit. O cartão original recebeu a referência `FIN-1` sem alteração do Markdown.
- A suíte xUnit simula as respostas do GitHub. A combinação dos dois arquivos de Compose foi validada com valores fictícios. Em seguida, o [ensaio remoto com uma instalação real](#ensaio-de-movimentação-no-github) confirmou o fluxo de gravação do backend em C#. A autorização individual e a publicação de produção seguem pendentes.

**Evidência histórica anterior à migração para C#**

Os dois exemplos de `FORMATO.md` passaram pela leitura, validação dos campos e regravação do protótipo. Em um repositório temporário, foram registrados dois commits, um de criação e outro de movimentação do cartão. Após isolar a origem, a restauração a partir de `backup.git` preservou ambos os commits, a revisão de `main` e o conteúdo do cartão. Esse ensaio cobre a cópia local por Git. A validação do download pelo site e a publicação do guia continuam pendentes.

Na revisão `e84c7f0`, o ensaio usou as funções de armazenamento em um Git temporário. O cartão de exemplo foi criado, uma gravação com revisão antiga foi rejeitada e o movimento de `a-fazer` para `em-andamento` apareceu em um único commit. A cópia passou em `git fsck --full`, manteve o mesmo commit de `main` e permitiu reler o cartão na nova coluna. O ensaio cobriu o armazenamento local. A interface e a integração remota ficaram fora desta verificação.

### Recuperação do workspace numerado

**Etapa 1 verificada em 17/12/2026.** Em projeto isolado com o Compose padrão, passaram 15 casos xUnit, a checagem de tipos e o build do front. Para repetir apenas os seis casos novos, execute na raiz em Bash ou Zsh com Docker. Os testes usam diretórios temporários no contêiner e Git local.

```sh
ensaio="uaitatu-etapa1-$(date +%s)"
docker compose -p "$ensaio" build back &&
  docker compose -p "$ensaio" run --rm --no-deps back dotnet test --no-restore -m:1 \
    --filter 'FullyQualifiedName~BetaMirror|FullyQualifiedName~FailedMigration|FullyQualifiedName~IncompleteOrAmbiguousRegistry'
```

- [BetaMirror](back/tests/UaiTatu.Tests/WorkspaceTests.cs) moveu `FIN-321` e criou `FIN-322` e `FIN-323` em quadros diferentes a partir da mesma revisão. Cada commit de criação mudou exatamente o Markdown e o índice, com a reserva correspondente. Após tirar a origem do caminho, uma nova cópia do espelho passou em `git fsck --full`. A revisão, os quatro commits, a branch adicional, a tag, o cartão nos dois caminhos históricos, as extensões YAML e JSON e o anexo fictício foram preservados. Repetir os pedidos manteve a revisão. A nova tarefa recebeu `FIN-324` e o espelho permaneceu na revisão anterior.
- [FailedMigration](back/tests/UaiTatu.Tests/WorkspaceTests.cs) simulou uma trava de publicação de `main` em um repositório descartável. A falha preservou a revisão e o formato anterior. Após a aprovação válida, uma edição do quadro sobreviveu a `git revert` do commit da migração. O ensaio não alterou o índice depois da conversão. Se houver novas reservas, preserve-as e concilie o índice em uma cópia antes de qualquer reversão. Nunca remova travas de um processo ativo.
- [IncompleteOrAmbiguousRegistry](back/tests/UaiTatu.Tests/FormatTests.cs) reproduziu a aceitação indevida de um índice sem contador e confirmou a correção em [WorkspaceFiles](back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs). O leitor recusa também chaves repetidas no índice e em `numbers`. Se o arquivo estiver incompleto, suspenda as gravações, guarde o histórico, confira `git log -p -- quadros/workspace.json` em uma cópia de trabalho e [recupere as reservas](FORMATO.md#como-localizar-o-número-de-uma-tarefa) em novo commit. Não apague o índice para contornar o erro.

A prova cobre a restauração local do formato atual. A [prova posterior do download individual](#validação-do-download-planejado) complementa este ensaio. A [reconexão real](#restauração-e-reconexão-no-github) preservou o formato antigo. A migração remota continua pendente.

### Ensaio de restauração em outro repositório

Em 17/12/2026, o [guia de envio ao destino](FORMATO.md#como-enviar-o-histórico-a-um-novo-repositório) foi executado com Git 2.53.0 em diretórios temporários. O teste usou os exemplos de quadro e cartão do guia e um anexo fictício. Um repositório Git local vazio simulou o destino. O teste permitiu apenas transporte local.

1. Criar o cartão em `a-fazer` e movê-lo para `concluido` em um segundo commit. No primeiro ensaio, guardar também uma branch adicional e uma tag anotada sobre a revisão anterior. No segundo, usar apenas `main`.
2. Criar o espelho `backup.git`, retirar o repositório original do caminho e executar a recuperação local. No passo de envio, substituir a URL do exemplo pelo caminho absoluto de um novo repositório criado com `git init --bare -b main destino.git`.
3. Enviar as branches e tags. Clonar o destino em outra pasta, conferir a integridade, comparar os nomes e identificadores das referências e ler o anexo e as duas versões do cartão.
4. Tentar repetir o envio ao mesmo destino e depois usar um destino inacessível. Conferir que o procedimento interrompe o envio e que as referências existentes permanecem intactas.

Os dois ensaios passaram. A [restauração manual escolhida para o beta](DECISOES.md#restauração-do-backup-no-primeiro-beta) também passou com o arquivo baixado. O [ensaio externo](#restauração-e-reconexão-no-github) conferiu o envio e a reconexão com o GitHub.

### Teste de acesso ao backup

**Operação desde 18/12/2026.** No [Compose de login](compose.login.yaml), a leitura do workspace indica `canBackup`. A [rota POST](docs/decisoes/0002-monorepo-dotnet.md) usa a sessão e o vínculo protegido da última leitura. Confere instalação, repositório, identidade, administração, visibilidade, ativação, branch padrão e revisão antes e depois da geração. Escrita na branch é dispensável. A operação é exclusiva do modo individual. Não há cópia da demonstração nem exportação por chave compartilhada.

O adaptador usa Git HTTPS com o token da pessoa em um cabeçalho restrito ao GitHub no ambiente do processo de clonagem. Não habilite rastreamento do Git nem registre ambientes. O espelho, o arquivo e a restauração de conferência usam uma pasta privada em `/dev/shm` no Linux, fora do volume de dados. O processo compara referências e revisão e executa `git fsck --full`. O bloco `finally` remove a pasta antes da entrega, inclusive em erro ou cancelamento. O navegador recebe os bytes sem cache e libera o endereço temporário. A cópia já salva continua sob controle do titular. Revogar o acesso não a recolhe.

| Resultado | Como agir |
| --- | --- |
| 401 ou 403 | Volte à conta. Confirme o acesso e a instalação antes de abrir o quadro de novo. Uma sessão ou origem diferente invalida o vínculo. |
| 409 | A branch ou a revisão mudou. Atualize e confira o destino antes de pedir outra cópia. |
| 422 por tamanho | O arquivo ultrapassou 32 MiB. Use o [espelho direto](FORMATO.md#como-guardar-uma-cópia-com-o-histórico). |
| 429 | Já existe uma geração no processo ou o GitHub limitou as chamadas. Aguarde. |
| 503 ou download interrompido | Confira o acesso, o Git do contêiner, a rede e o espaço. A operação tem até 45 segundos. Os 128 MiB de memória temporária são compartilhados pelas três cópias. Um histórico grande pode esgotar esse espaço antes da medição do arquivo final. Guarde o último backup conferido e use o Git diretamente se necessário. |

**Roteiro de regressão do [download reservado à administração](DECISOES.md#quem-pode-baixar-o-backup-pelo-site).** Use repositórios de dados fictícios, um privado e outro público. A restrição vale para o serviço de exportação do UaiTatu. Ela não muda o acesso ao Git nem os comandos locais de cópia.

1. Simule uma visita com link público, uma conta sem acesso, uma com leitura e outra com escrita sem administração. Teste também uma conta que administra apenas o projeto de código vinculado. Verifique que nenhuma consegue iniciar a geração nem obter o arquivo, inclusive em uma solicitação direta ao servidor.
2. Confirme o download com quem administra o repositório de dados. Repita com uma branch que exige revisão por PR e confira que o bloqueio de escrita permite a exportação autorizada.
3. Retire a permissão administrativa após o início da geração, mantendo a leitura. Confira a recusa na entrega e o descarte do arquivo temporário. Repita simulando falha na consulta de permissões. Verifique que outra conta não consegue aproveitar uma solicitação anterior.

### Validação do download planejado

**Prova automatizada em 18/12/2026.** Passaram 111 testes .NET, inclusive os 15 da [aula 10](docs/curso/10-backup.md) também em separado, TypeScript, build, teste HTTP do login e 18 testes em Chromium. Com Git real e GitHub simulado, a [suíte de backup](back/tests/UaiTatu.Tests/BackupTests.cs) remove o acesso administrativo mesmo após gerar o arquivo, confere o descarte e testa nova exportação. Isola a origem, recupera o corpo HTTP, envia branches e tag anotada a um destino local vazio e compara referências, dois quadros, anexo e cartão ausente da revisão atual. O [Chromium](front/tests/browser/kanban.test.mjs) confere o aviso, o nome e os bytes do download com API simulada, as recusas e a saída por outra aba em tela estreita.

**Prova do guia público em 18/12/2026.** Os comandos de abertura, recuperação offline e envio de [FORMATO.md](FORMATO.md#como-abrir-o-backup-do-site) passaram em Bash e Zsh com um bundle fictício, duas branches, uma tag anotada e destino Git local. A segunda tentativa parou ao encontrar referências no destino. Os testes usaram apenas transporte local.

**Prova com a conta titular em 18/12/2026.** No Chrome, o front compilado e a UaiTatu Dev concluíram um download no workspace privado de treinamento. O arquivo recebido foi clonado em memória, passou por `bundle verify` e `fsck --full` e recuperou o histórico sem corte, a revisão esperada, duas branches com os mesmos identificadores e onze arquivos na branch padrão. A comparação pela API preservou revisões, proteções e árvore. Após a saída havia zero diretórios de exportação e nenhum dos marcadores privados procurados nos logs. Os contêineres foram desligados sem apagar volumes. A cópia baixada ficou com o titular.

**Para repetir o [backup manual pelo site](DECISOES.md#backup-do-workspace-pelo-site)**, siga o [manual para pessoas e agentes](docs/testes/backup.md). O [ensaio de reconexão](#restauração-e-reconexão-no-github) cobre o envio e a ativação dos passos 4 e 5. A [escrita real no destino](#escrita-no-workspace-restaurado) também foi confirmada. O [backup com PR obrigatório](#kanban-com-pr-obrigatório) passou no Chrome. A [perda de administração durante a geração](#revogação-administrativa-durante-o-backup) foi confirmada na organização de treino. As aprovações de vínculos continuam pendentes. Use dados fictícios.

1. Prepare um workspace com dois quadros, um anexo versionado e um cartão encerrado cujo arquivo só exista no histórico. Registre a revisão de origem e uma revisão em que o cartão existia.
2. Execute o [teste de acesso ao backup](#teste-de-acesso-ao-backup) e baixe o arquivo com uma conta que administra o repositório de dados.
3. Restaure o arquivo em um ambiente vazio, sem acesso à origem. Confira a integridade com `git fsck --full` e compare a revisão da branch restaurada com a revisão exportada. Verifique os dois quadros, o anexo e o conteúdo antigo do cartão na revisão anotada.
4. Execute o [envio manual pelo Git](FORMATO.md#como-enviar-o-histórico-a-um-novo-repositório) para um repositório privado vazio de teste no GitHub. Confira as branches, tags e revisões em uma nova cópia. Valide as instruções para abrir o arquivo baixado usando apenas o guia público.
5. Simule a [entrada do destino na fila normal](#teste-da-lista-de-espera). Com a nova vaga liberada, use a conta que administra o destino para conectá-lo como workspace existente. Confira o histórico antes de editar, a gravação apenas no destino e a exigência de aprovação para novos vínculos com projetos. Confira também se o serviço descartou os arquivos temporários após o download ou o cancelamento.

### Revogação administrativa durante o backup

**Ensaio no Chrome e GitHub em 18/12/2026.** Partimos dos dez arquivos da [escrita em dupla](#escrita-em-dupla-na-organização), com a instalação privada da organização, o mesmo volume e zero vagas. O titular manteve a CLI. O convite temporário usou papel de membro comum, sem restaurar privilégios, com acesso padrão zerado e criação de repositórios desativada. O catálogo da segunda conta estava vazio. Após a concessão específica de administração no repositório privado, a conta atualizou o catálogo e abriu o quadro com o botão de backup.

**Sincronização.** O [complemento opcional](compose.teste-backup.yaml) executou o [script de teste](scripts/pausar-backup.sh) na cópia do código dentro do contêiner. A primeira consulta confirmou leitura, escrita e administração. Após criar e verificar o bundle não vazio em memória, o processo aguardou antes da restauração de conferência. A CLI reduziu o papel para leitura, confirmou ausência de administração e escrita e liberou a geração. O prazo da operação permaneceu em 45 segundos.

**Resultado.** A consulta final confirmou leitura sem escrita nem administração. A API devolveu **HTTP 403, tamanho zero e nenhum anexo**. Não houve evento de download no Chrome. A tela exibiu **Acesso ao backup não confirmado** e removeu o diálogo, o nome do destino, os cartões e o histórico. A contagem de pastas de exportação em memória voltou a zero. **Tentar de novo** recuperou os três cartões da sessão em modo somente leitura, sem criação ou backup. Após retirar também a leitura, a consulta foi recusada e o catálogo ficou vazio com login válido.

**Limpeza.** Encerramos a sessão do UaiTatu, voltamos ao titular no GitHub e removemos a participação temporária. Restauramos as configurações depois de confirmar que só restava o titular, sem convites. Conferimos a ausência de acesso residual, colaboradores extras ou convites e a igualdade dos privilégios, referências, proteção e árvore de dez arquivos. Nenhum commit foi criado. A contagem dos marcadores privados selecionados nos logs deu zero. Encerramos o Compose preservando o volume.

**Limite.** Esta prova confirma a recusa quando o GitHub já devolve o papel reduzido na verificação final. Não mede o tempo de propagação, nem impede uma pessoa com leitura de clonar diretamente pelo GitHub. Para reproduzir, siga o [manual do ensaio](docs/testes/revogacao-backup.md). Use a [aula 10](docs/curso/10-backup.md) para simular a troca de papel sem credenciais.

**Regressão.** Passaram 135 testes .NET, 45 no Chromium e 45 em Python. Dentro dessas suítes, repetimos em separado os 118 casos de login e acesso, os 16 do filtro de backup no servidor e os 11 de backup no navegador. Também passaram a checagem TypeScript, a compilação do front e o teste HTTP de entrada, redirecionamento, recusa e origem. Conferimos a ausência da pausa na imagem comum e exercitamos as condições de concessão, redução e interrupção do manual com respostas fictícias em Bash e Zsh.

### Restauração e reconexão no GitHub

**Resultado de 18/12/2026.** O arquivo baixado no ensaio anterior passou pela verificação do Git. A origem ainda estava acessível para comparação. O espelho usado no envio veio exclusivamente do bundle. Criamos um repositório privado vazio na mesma conta de treinamento. Conferimos titular, identidade distinta, visibilidade e ausência de referências antes do envio atômico de branches e tags. Um novo clone passou por `git fsck --full`. As duas branches, os 31 commits alcançáveis, a revisão de `main` e os onze arquivos coincidiram. Esse backup não tinha tags. Os testes locais incluem uma tag anotada.

**Instalação e vaga.** A tentativa de incluir apenas o destino pela CLI recebeu 403. O titular confirmou o acesso no GitHub e a seleção foi salva pelo Chrome em **Only select repositories**. A UaiTatu Dev passou a ter dois repositórios privados selecionados. As permissões da App e as credenciais permaneceram iguais. A origem continuou ativa com uma vaga. Com liberações pausadas, o novo destino ficou na posição 1. Aumentamos o limite total de desenvolvimento para dois após conferir que só a cópia aguardava.

**Ativação.** A prévia identificou um quadro existente sem índice em `main`. A administração confirmou sem migração ou commit. Os dois históricos no Kanban exibiram as mesmas vinte revisões recentes de `quadros/`. Essa janela não mede o histórico completo. Voltamos o limite para zero, reiniciamos a API e reabrimos e atualizamos o destino em outra sessão. O registro manteve duas inscrições, duas vagas e dois workspaces ativos. Novos testes nesse volume devem considerar as duas vagas já usadas.

**Encerramento.** Um segundo clone do destino passou pelo [verificador](scripts/verificar_restauracao.py). A comparação independente preservou branches, proteções e árvore da origem. A sessão foi encerrada e nenhum dos marcadores privados pesquisados apareceu nos logs. Os contêineres foram desligados sem remover os volumes. A cópia privada, o download e as duas seleções foram mantidos. O [manual](docs/testes/restauracao.md) cobre repetição, falhas e retomada.

**Provas isoladas.** Passaram 113 testes .NET, incluindo dois de [reconexão](back/tests/UaiTatu.Tests/RestorationTests.cs), 21 testes de [interface](front/tests/browser/kanban.test.mjs), 12 casos em Python, a checagem TypeScript, o build e o teste HTTP de login. A [aula 11](docs/curso/11-restauracao.md) reproduz os cenários. Nessa primeira conferência, simulamos a escrita para preservar a igualdade com o arquivo. O [ensaio posterior](#escrita-no-workspace-restaurado) gravou um cartão real na cópia. Não revogamos a origem nem ensaiamos aprovações de automações.

## Validação da infraestrutura do beta

A [decisão atual](DECISOES.md#escolha-do-railway) define o Railway como destino da implantação. Veja a [avaliação de prontidão](#prontidão-para-o-railway). Os ensaios em infraestrutura externa ainda estão pendentes. Ao avaliar uma opção de hospedagem, registre a data, as fontes dos limites vigentes e os resultados do teste.

1. Confira as franquias de processamento, tráfego e execução em segundo plano. Verifique o que ocorre ao atingir cada limite e confira os custos e o procedimento de interrupção com o titular antes de assumir despesas.
2. Com dados fictícios, teste o acesso simultâneo aos quadros e o download de um backup. Feche o Notegit, crie uma branch no projeto vinculado e confirme que o servidor processou o evento sem depender da página aberta. Complete o [roteiro do primeiro beta](BETA.md#como-validar-o-primeiro-beta).
3. Simule a aproximação do limite sem gerar cobranças. Verifique se a entrada de novos workspaces pode ser pausada e se os participantes dos workspaces ativos recebem avisos claros sobre eventuais restrições.
4. Registre o consumo agregado, as condições do teste e a capacidade observada antes de definir quantas vagas oferecer. Se algum requisito não couber no orçamento, documente o impacto para revisão pelo responsável pelo produto.

### Capacidade local e opções de hospedagem

Em 18/12/2026, no Docker com `DOTNET_PROCESSOR_COUNT=2`, [CapacityTests](back/tests/UaiTatu.Tests/CapacityTests.cs) abriu três quadros fictícios com dez cartões e iniciou oito leituras com uma geração de backup do Git local. Na rodada da suíte de 187 testes, as leituras terminaram em até 91 ms e o conjunto em 131 ms. O bundle verificado tinha 3.505 bytes. Outra rodada levou 205 ms e 264 ms, respectivamente. Com quatro inscrições e a entrada pausada, o primeiro workspace continuou ativo, a segunda vaga permaneceu liberada e os dois pedidos seguintes mantiveram as posições 1 e 2. As revisões coincidiram. [Como repetir](docs/testes/automacoes.md#prova-automática-em-docker).

A medição não cobre tráfego externo, limites das Apps, carga sustentada, falhas físicas ou cobrança. Na triagem de 18/12/2026, o [serviço gratuito do Render](https://render.com/docs/free) hibernava após quinze minutos sem tráfego de entrada e perdia o sistema de arquivos local ao reiniciar. Nessa configuração, a perda dos arquivos afetaria as admissões e o diário. A [VPS escolhida](#hospedagem-na-vps) preserva o estado em volume do PostgreSQL e exige uma cópia recuperável fora da máquina. Preserve a pausa nas vagas públicas.

**Ensaio compilado em 18/12/2026.** [Comandos de reprodução](docs/testes/ensaio-local.md#imagens-compiladas-e-carga-de-leitura). Dois serviços com um núcleo e 512 MiB por serviço, front em loopback e API interna, sem acesso ao GitHub. O guia correspondeu byte a byte e os cabeçalhos de proteção da página passaram na verificação. O Node e a API rodaram sem root, com a aplicação somente leitura e sem SDK .NET na imagem final. Em cada rodada oito clientes fizeram cinco leituras internas do Git local.

| Momento | Leituras | P95 | Máximo | Tempo total | Memória do front e da API após o lote |
| --- | --- | --- | --- | --- | --- |
| Antes de reiniciar | 40 | 215 ms | 221 ms | 913 ms | 46,66 e 41,70 MiB |
| Após reiniciar | 40 | 304 ms | 311 ms | 1.135 ms | 46,30 e 38,43 MiB |

A revisão foi idêntica nas duas rodadas. As amostras de memória representam instantes após a carga. O [teste com backup simultâneo](back/tests/UaiTatu.Tests/CapacityTests.cs) foi separado, com oito consultas em até 129 ms e bundle de 3.505 bytes, total de 167 ms. Os valores não autorizam dimensionar vagas. A fila pública continua fechada.

**Etapa 4 em 19/12/2026.** A [revisão do primeiro grupo](docs/operacao/primeiro-grupo.md) registra as pendências dos oito critérios, as fontes das franquias e os limites da triagem de hospedagem. O [roteiro reproduzível](docs/testes/capacidade.md) e a [aula 33](docs/curso/33-capacidade-beta.md) separam três provas. Nenhuma abriu vagas, acessou dados reais ou habilitou o webhook.

- **Git em Docker.** No piloto local do novo roteiro, com uma CPU, 512 MiB e 128 processos por serviço, oito clientes obtiveram p95 de 322 ms com dez cartões e 1.518 ms com cem. Após reiniciar, o mesmo lote com cem cartões teve p95 de 629 ms. Dezesseis clientes com cem cartões chegaram a 2.075 ms no p95 e 2.630 ms no máximo. O pico acumulado da API atingiu 166,8 MiB. São amostras curtas na máquina de desenvolvimento. A diferença entre rodadas impede atribuir toda a variação ao número de cartões.
- **Backup em paralelo.** O [teste com o SDK](back/tests/UaiTatu.Tests/CapacityTests.cs) cobre dez cartões com oito consultas e cem com dezesseis, em três quadros. Cria os noventa adicionais em um único commit de preparação. Ambos os bundles foram restaurados em espelhos separados, passaram por `fsck --full` e mantiveram a ponta de `main`. Com capacidade zero, uma vaga ativa e outra já liberada permaneceram disponíveis. As demais continuaram nas posições 1 e 2. No filtro separado com `DOTNET_PROCESSOR_COUNT=2`, as oito consultas terminaram em até 971 ms e o conjunto em 1.001 ms, com bundle de 3.505 bytes. As dezesseis terminaram em até 1.361 ms, com total de 1.361 ms e 19.277 bytes. A suíte do Chromium ainda rodava na máquina. O cronômetro exclui a restauração. Esses tempos servem de referência funcional, sem comparação direta com a imagem compilada.
- **GitHub simulado.** O [contador de requisições](back/tests/UaiTatu.Tests/GitHubCapacityTests.cs) mediu de 15 a 514 chamadas REST por atualização nos cenários testados, sempre com duas consultas GraphQL. O [detalhamento](docs/operacao/primeiro-grupo.md#custo-de-consultar-o-github) mostra a influência da paginação e dos conteúdos distintos. O tempo remoto permanece desconhecido.

**Rodada final com imagens compiladas.** Linux x86-64 com 12 CPUs lógicas disponíveis ao Docker e 7,48 GiB de memória no host, Compose 5.8.1 e cgroup v2. Limites por serviço iguais aos do piloto. As suítes de testes e compilações do projeto já tinham terminado. O cliente Node no contêiner do front consultou a API interna sem passar pela renderização, pelo HTTPS ou pelo GitHub. Os tempos das leituras e o total de CPU da API em cada lote estão em milissegundos. O pico do grupo de controle da API está em MiB.

| Reinício | Cartões | Clientes | Leituras | Mediana | P95 | Máximo | Leituras/s | CPU | Pico |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Antes | 10 | 8 | 80 | 224 | 307 | 411 | 34,3 | 2.435 | 49,3 |
| Antes | 100 | 1 | 10 | 30 | 93 | 93 | 24,42 | 510 | 60,3 |
| Antes | 100 | 4 | 40 | 217 | 311 | 404 | 17,81 | 2.359 | 64,8 |
| Antes | 100 | 8 | 80 | 607 | 818 | 998 | 12,65 | 6.560 | 72,6 |
| Antes | 100 | 16 | 160 | 1.231 | 1.869 | 2.094 | 12,43 | 13.004 | 86,4 |
| Após reinício | 100 | 8 | 80 | 334 | 576 | 701 | 21,39 | 3.915 | 58,7 |

As 90 criações sequenciais levaram 10.505 ms e geraram exatamente 90 commits. As 450 leituras medidas transferiram 44.524.720 bytes de corpos decodificados, além das verificações fora do cronômetro. Cada resposta ampliada tinha 119.280 bytes. Os IDs e as referências continuaram únicos. As leituras do quadro ampliado conservaram o conteúdo e a revisão entre lotes e após reiniciar. O Git passou na verificação de integridade. O marcador de descrição ficou ausente dos logs dos dois serviços. Nenhum processo da API foi encerrado por falta de memória nas coletas.

Entre oito e dezesseis clientes no quadro ampliado, a vazão ficou próxima de 12 leituras por segundo e a mediana passou de 607 para 1.231 ms. O consumo de CPU do grupo acompanhou a duração de ambos os lotes (6.323 e 12.869 ms de relógio). Há sinal de saturação com uma CPU nesse trecho. A recuperação de vazão após reiniciar e as diferenças entre rodadas exigem medir por mais tempo no destino antes de estabelecer um limite de uso.

**Regressão da etapa 4.** Passaram 226 testes .NET, incluindo os 12 repetidos com o filtro de capacidade, 65 testes no Chromium, 111 em Python, a checagem de tipos e o build do front. O [login fictício nas imagens compiladas](docs/testes/capacidade.md#login-fictício-nas-imagens-compiladas) passou sem autorizar uma App. O teste inicial do navegador expôs uma consulta automática logo após receber o limite em um movimento. A correção preserva o aviso de espera e o teste exige zero releituras imediatas.

**Revisão local.** A base `e84c7f09cbcc` não inclui todo o trabalho em andamento. A impressão SHA-256 dos arquivos de implementação, testes e configurações abaixo foi `759691c80f6cd8f2e9370d8e53b00c362d8fe526f9ffbf7fc38c632e6c5643e2`. Para comparar uma cópia local, execute na raiz em Linux, incluindo os arquivos novos.

```sh
git ls-files -co --exclude-standard -z -- back front scripts 'compose*.yaml' FORMATO.md | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
```

**Quando as recorrências forem liberadas**, repita o teste de capacidade com a criação agendada de cartões. Feche o navegador e confira se uma ocorrência programada é executada uma única vez. Esse teste foi transferido para a [etapa posterior ao primeiro grupo](BETA.md#o-que-fica-para-depois).

### Hospedagem privada e cotas reais

**Etapa 4 em 19/12/2026. Entrada pública pausada.** A [decisão sobre o laboratório](DECISOES.md#hospedagem-privada-para-medir-a-etapa-4), o [manual com limpeza e recuperação](docs/testes/hospedagem.md) e a [aula 35](docs/curso/35-hospedagem.md) cobrem três provas distintas. O formato dos dados e os limites normais de acesso não mudaram.

**GitHub real, servidor local.** Uma sessão da UaiTatu Dev no Chrome, API e front compilados com teto individual de 1 CPU e 512 MiB, workspace privado fictício já ativo, seis conteúdos gerenciados distintos baixados. A [medição](compose.medicao.yaml) usa cadastro de treino montado em leitura e `UAITATU_BETA_CAPACITY=0`. O [filtro](back/src/UaiTatu.Api/AccessEndpoints.cs) bloqueia POSTs individuais com `UAITATU_MEASURE_READS=1` e cria um [contador](back/src/UaiTatu.Infrastructure/GitHubReadMetrics.cs) por GET do workspace. A linha `UAITATU_READ` resume respostas recebidas pelo adaptador, sem URLs, IDs ou conteúdo. A duração começa depois da autenticação e termina antes da serialização da resposta bem-sucedida. Login, seleção, falhas e tempo de tela ficam fora da amostra.

| Operação | Duração no servidor | REST | GraphQL | Árvores / arquivos / históricos |
| --- | ---: | ---: | ---: | ---: |
| Primeira abertura | 5.551 ms | 16 | 2 | 1 / 6 / 1 |
| Sete atualizações em cerca de 41 s | p50 de 4.423 ms e p95 de 4.716 ms | 63 | 14 | 0 / 0 / 7 |
| Nova consulta após dois minutos | 4.827 ms | 16 | 2 | 1 / 6 / 1 |
| Total de nove leituras | | 95 | 18 | 2 / 12 / 9 |

As oito primeiras leituras exigiram 79 chamadas REST. Oito leituras completas equivalentes exigiriam 128. A economia projetada de 49 chamadas é de 38,3%. Com sete valores, o p95 pelo posto superior é o máximo. O Git manteve a mesma ponta. O operador encerrou a sessão, retirou apenas o retorno temporário da porta 3187, confirmou na App somente o original da porta 3001 e encerrou o projeto de medição. O volume externo permaneceu disponível. As configurações locais e os arquivos de versões foram preservados.

**Saldos observados.** Os cabeçalhos de todas as respostas estavam presentes. O instante de renovação ou o teto divergiu dentro de cada leitura REST e das três primeiras leituras GraphQL. O [analisador](scripts/analisar_cotas.py) não usa um mínimo entre janelas incompatíveis. A última leitura mostrou 4.983 de 5.000 pontos GraphQL. Na credencial do GitHub CLI os retratos antes e depois indicaram 4.958 e 4.908 de 5.000 REST e 5.000 e 4.997 de 5.000 GraphQL. Incluem outro contexto de autenticação e consultas auxiliares. Não é possível atribuir a diferença às nove leituras. As [chamadas REST](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) e os [pontos GraphQL](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api) exigem acompanhamento próprio. Não provocamos esgotamento.

Em uma [sonda separada](scripts/cotas_instalacao.py), a instalação de dados informou 5.000 de 5.000 REST e 5.000 de 5.000 pontos GraphQL. O token temporário teve somente leitura de metadados de um repositório e foi revogado com HTTP 204. Nenhuma credencial persistente foi criada. Esse retrato não mede a carga da Automations, escrita ou consumo do diário em repouso.

**HTTPS local em x86-64.** O [perfil privado](compose.candidato.yaml) limita o [Nginx](ops/candidato.conf) a 0,25 CPU e 64 MiB, publica só `127.0.0.1:3443` e mantém API e front internos. O [teste](scripts/ensaio_candidato.py) usou autenticação fictícia sem seguir redirecionamentos, certificado local verificado e uma conexão nova por página. Passaram guia byte a byte, origem e host recusados, bloqueio de API, validação do início e recusa OAuth, ausência do marcador nos logs e persistência de dois arquivos de prova na recriação. Na rodada com o Chromium também em execução no computador, os 40 pedidos por nível tiveram os seguintes tempos.

| Concorrência | p50 | p95 |
| ---: | ---: | ---: |
| 1 | 83,2 ms | 142,0 ms |
| 4 | 258,3 ms | 416,3 ms |
| 8 | 395,2 ms | 689,9 ms |

Picos acumulados por grupo de controle do Linux em MiB, sem encerramento por falta de memória — API 50,6, front 96,1 e Nginx 8,6. Os pedidos exercitaram a página de entrada. A soma de picos separados não representa o pico simultâneo do servidor.

**Pacote de ensaio.** A primeira compilação da cópia extraída revelou a falta de `front/src/tatu.svg`. A inicialização seguinte falhou com a configuração do Nginx restrita ao proprietário. O [empacotador](scripts/pacote_candidato.py) inclui o SVG e mantém apenas a configuração sem segredos com permissão 0644. Os outros arquivos ficam com 0600. O [teste de regressão](scripts/test_candidato.py) cobre esses itens. Depois da correção, o pacote privado extraído em nova pasta passou pelo ensaio completo no mesmo computador, sem a suíte do Chromium em paralelo. Os p95 com concorrência 1, 4 e 8 foram 34,3, 198,6 e 513,9 ms respectivamente. Os picos de API, front e Nginx foram 48,9, 98,0 e 10,5 MiB. As condições de carga do computador variaram entre rodadas.

**Reprodução.** A impressão da implementação desta rodada inclui também `ops`. Para reproduzir as impressões anteriores, mantenha o comando original da [avaliação de capacidade](#capacidade-local-e-opções-de-hospedagem).

```sh
git ls-files -co --exclude-standard -z -- back front scripts 'compose*.yaml' FORMATO.md ops | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
```

Impressão `dd0ad19db823b27ba330f618bf96dee2cd48064d4530e14e5e2bbf5d0df949c2`. Passaram 243 testes .NET, 65 no Chromium, 119 em Python, a checagem de tipos e o build do front. Os manifestos das imagens de Node 24, .NET SDK 10.0.405, ASP.NET 10 e Nginx indicaram suporte a Linux ARM64. Falta comprovar a execução nessa arquitetura, o custo real da conta e a [matriz no provedor](docs/testes/capacidade.md#ensaio-no-ambiente-candidato). Nenhum serviço foi publicado.

### Ensaio de mudança de servidor

**Prova anterior em 19/12/2026.** Com a [implantação externa adiada](DECISOES.md#adiamento-da-implantação-externa), o serviço permanece local e deve continuar portátil para uma VPS. O [manual](docs/testes/mudanca-servidor.md) distingue a implantação, os arquivos operacionais, o Git dos participantes e as credenciais. A [aula 36](docs/curso/36-mudanca-servidor.md) reconstrói a prova. Não houve alteração do serviço, do formato, das permissões ou da interface.

- **Docker local.** O [ensaio](scripts/ensaio_mudanca.py) criou dois volumes independentes no mesmo computador. O usuário da API leu os arquivos fictícios, gravou a cópia e recusou reinstalar no diretório ocupado. O [verificador](scripts/estado_servidor.py) comparou os bytes sem imprimir o conteúdo. Os volumes e a imagem de ensaio foram removidos.
- **GitHub simulado.** O [teste da transferência](back/tests/UaiTatu.Tests/ServerMoveTests.cs) exercitou uma parada antes do commit e outra após o commit com perda da resposta. O novo consumidor preservou a ativação, a versão do vínculo e duas posições na fila com capacidade zero. A entrega 2 foi concluída uma vez. Um segundo processamento não repetiu o commit. A pasta anterior permaneceu intacta.
- **Pendente.** Provar cópia cifrada e recuperação externa, testar arquitetura e volumes no destino após a retomada e ensaiar a mudança entre máquinas com TLS, GitHub e retorno seguro. Uma comparação bem-sucedida de dois arquivos não garante a atualidade do backup. Nunca ative consumidores simultâneos.

Impressão pelo [comando que inclui ops](#hospedagem-privada-e-cotas-reais) — `2e3ef41a1990fde5b435c06df41f6dcdc7a1b5648f3220172c9341dcb5bb3f67`. Passaram 245 testes .NET, 65 no Chromium e 124 em Python, incluindo os links internos, além da tipagem e do build do front.

### Prontidão para o Railway

**Preparação da etapa 4 em 22/12/2026.** [Decisão](DECISOES.md#escolha-do-railway) · [manual de operação, parada e recuperação](docs/testes/railway.md) · [aula 43](docs/curso/43-railway.md). A avaliação inicial encontrou Dockerfiles que terminavam em desenvolvimento, host `db` fixo, segredos em arquivos e HTTPS local via Caddy. Preparamos as imagens para o Railway e validamos o conjunto com dados fictícios em Docker. A implantação continua pendente. O [GitHub Actions](docs/operacao/github-actions.md) só verifica o código.

| Parte | Como funciona e onde conferir |
| --- | --- |
| Front público | A [imagem](front/Dockerfile) executa [railway.mjs](front/railway.mjs) e o servidor Nitro de produção. Recusa endpoint público da API ou credenciais do banco e das Apps. A [prontidão](front/src/server/health.ts) confirma a API em até três segundos. O domínio HTTPS deve apontar apenas para o front. |
| API privada | A [imagem](back/Dockerfile) exige o perfil `railway`. [Deployment](back/src/UaiTatu.Api/Deployment.cs) valida ambiente, porta, origem, clientes e chaves distintas. As credenciais chegam por variáveis em memória. O [login](back/src/UaiTatu.Api/GitHubLogin.cs) usa o domínio público configurado para o callback. O [consumidor](back/src/UaiTatu.Api/DeliveryWorker.cs) continua ativo mesmo sem navegador. |
| Estado operacional | [PostgresState](back/src/UaiTatu.Infrastructure/PostgresState.cs) restringe host e papel, exige TLS e verifica as duas linhas e permissões na partida e nas consultas de prontidão. A rota de processo não acessa o banco. Um banco dedicado preserva fila, vínculos e diário. Crie [as linhas](ops/estado.sql) uma única vez em banco novo ou restaure uma cópia. Prepare [o papel](ops/railway-role.sql) separadamente. Os quadros permanecem no GitHub. |
| Configuração e recuperação | Configure `/back` e `/front` pelo [painel](docs/testes/railway.md#preparação-para-um-ensaio-autorizado). O formato antigo `railway.json` serve de referência para a equipe. Cada serviço usa uma réplica e `PORT`. O [repositório de chaves](back/src/UaiTatu.Api/MemoryKeyRepository.cs) mantém em memória também as chaves que o ASP.NET prepara na partida. A API perde as sessões no reinício. O [backup Git](back/src/UaiTatu.Infrastructure/GitBundleBackup.cs) descarta o espelho temporário após guardar as referências e verificar o arquivo, antes de restaurá-lo em `/dev/shm`. |
| Compatibilidade | O [Compose local](compose.yaml) escolhe `development`. Os alvos `release` e o perfil `vps` preservam a [prova anterior](#hospedagem-na-vps) com arquivos de segredo. O contrato público dos dados permanece igual. |

**Saúde em 24/12/2026.** O [registro de rotas](back/src/UaiTatu.Api/ServiceHealth.cs) separa `/health/live` de `/health/ready`. O primeiro responde pelo processo e é a escolha para o healthcheck contínuo de cada serviço. O segundo inclui o PostgreSQL nos perfis hospedados. O [front](front/src/server/health.ts) consulta a prontidão da API sem encaminhar credenciais. O [teste HTTP](front/tests/browser/health.test.mjs) verifica recusa de redirecionamento, demora, privacidade e recuperação. Preserve `/health` para os clientes antigos. Confira a [matriz por ambiente e o diagnóstico](docs/testes/railway.md#saúde-dos-serviços) e a [aula 44](docs/curso/44-saude.md).

**Prova local de 22/12/2026.** Rode `python3 -B scripts/ensaio_publicacao.py --railway` seguindo o [manual](docs/testes/railway.md#prova-local-sem-conta). Conferimos os campos, tipos e limites dos dois arquivos de configuração com o [esquema oficial](https://railway.com/railway.schema.json). O [ensaio](scripts/ensaio_publicacao.py) passou com PostgreSQL 17 e conexões da API cifradas, concorrência, rollback, retomada depois de resposta perdida e pausa por cota. A [prova HTTP](scripts/prova_publicacao.mjs) conferiu portas alternativas, cabeçalhos, início do OAuth, retorno inválido e assinatura do webhook. A permissão indevida de exclusão fez a saúde pública passar de `200` para `503`. Retirá-la restaurou `200`. A cópia adulterada foi rejeitada e a íntegra restaurou os dois registros sem consultar a origem. As duas bases coincidiram no final. Repetimos o modo VPS com HTTPS do Caddy. Os testes de [configuração](scripts/test_railway.py) e [recusa de opções inválidas](back/tests/UaiTatu.Tests/RailwayTests.cs) complementam essa prova.

**Regressão local em 22/12/2026.** Passaram 157 testes Python, 280 testes .NET, 75 cenários Chromium com API simulada e um com API e Git locais. O caso .NET que depende de PostgreSQL foi executado à parte nos dois perfis de publicação. Contando esse caso uma vez, são 514 testes. Passaram também a compilação de produção e a tipagem do front. Essas contagens são da prova local. As medições anteriores do GitHub Actions continuam vinculadas às revisões correspondentes.

**Ensaio de saúde em 24/12/2026.** Nas provas isoladas de Railway e VPS, interrompemos o PostgreSQL depois da partida. API e front mantiveram `200` em `/health/live` e indicaram `503` em `/health/ready`. Ao recuperar o banco, a prontidão voltou a `200` sem reiniciar os dois serviços. A interrupção da API manteve o front vivo e indisponível para atender consultas dependentes da API. Conferimos também a resposta histórica de `/health` de cada perfil e a restauração cifrada com a origem intacta. As [asserções HTTP](scripts/prova_publicacao.mjs) rodam no [ensaio de publicação](scripts/ensaio_publicacao.py). A reação do Railway a falhas consecutivas ainda não foi exercitada no provedor.

**Pendente no provedor.** Não houve implantação nem transferência de segredos. Verificar no ambiente autorizado domínio, TLS externo, registros da borda sem parâmetros OAuth, login e eventos reais com retomada sem duplicação, espaço temporário, [cópias independentes](docs/testes/railway.md#cópia-e-recuperação), custos, latência, cotas e capacidade. Manter `UAITATU_BETA_CAPACITY=0` até cumprir os [critérios do primeiro grupo](docs/operacao/primeiro-grupo.md).

### Hospedagem na VPS

**Preparação da etapa 4 em 19/12/2026.** [Decisão](DECISOES.md#escolha-da-hostinger-kvm-2) · [manual de publicação, recuperação e retorno](docs/testes/vps.md) · [aula 37](docs/curso/37-vps.md). A preparação usa os alvos `release` de [back](back/Dockerfile) e [front](front/Dockerfile). A escolha dos serviços de apoio foi feita por delegação. O núcleo, o conteúdo dos repositórios de participantes e o [guia público](FORMATO.md) permanecem iguais.

| Perfil da API | Ingresso e processamento | Estado |
| --- | --- | --- |
| Sem perfil no desenvolvimento | Compose local e consumidor opcional já existentes | Arquivos locais. O Compose padrão dispensa PostgreSQL. |
| `vps` | [Caddy](ops/Caddyfile) em 80/443, front, API e temporizador no [Compose próprio](compose.vps.yaml). | PostgreSQL 17 em rede interna e volume próprio. Backup temporário em `/dev/shm`. |

[Deployment](back/src/UaiTatu.Api/Deployment.cs) valida a origem HTTPS, IDs, chaves e perfil. A presença de `UAITATU_POSTGRES_FILE` exige o perfil `vps`. A API verifica a tabela e as permissões na partida. O front não monta segredos. O [webhook](front/src/routes/api.github.events.ts) só encaminha com `UAITATU_EVENTS=1`, sem query, com assinatura e até 256 KiB. O [consumidor](back/src/UaiTatu.Api/DeliveryWorker.cs) roda no processo da API. Sessões são locais e um reinício pode exigir novo login, inclusive durante o OAuth. Mantenha uma única instância.

O [adaptador Npgsql](back/src/UaiTatu.Infrastructure/PostgresState.cs) mantém os bytes do cadastro e do diário em [duas linhas](ops/estado.sql). A transação serializa as mudanças do cadastro. Um bloqueio por sessão coordena as consultas do consumidor, com confirmação independente do progresso, horário de verificação e espera por cota persistidos. A interface consulta esse estado compartilhado. Uma consulta bem-sucedida com mais de três minutos aparece atrasada. Confira `checked_at` mesmo após o recibo 202 do webhook. Um erro de continuidade exige [reconciliação](#processamento-das-entregas). A recuperação da tabela não substitui a do Git. Não reinicialize uma instalação ocupada.

**Prova local.** O [ensaio descartável](scripts/ensaio_publicacao.py) passou com PostgreSQL 17 real e GitHub simulado. Foram dez posições exclusivas, rollback de inscrição, exclusão do segundo consumidor, uma conclusão após resposta perdida e pausa de cota compartilhada. O [teste HTTP](scripts/prova_publicacao.mjs) verificou origem e cookie no início do OAuth, isolamento das rotas, HMAC e tamanho. Uma cópia via pg_dump e OpenSSL CMS foi recusada após alteração. Com a origem inacessível, a cópia íntegra foi restaurada em outro banco no mesmo servidor PostgreSQL. O Caddy serviu HTTPS com certificado local. O conteúdo e os campos operacionais das duas linhas permaneceram iguais na origem e no destino.

**Verificação anterior.** Impressão pelo [comando que inclui ops](#hospedagem-privada-e-cotas-reais) — `492c1c0ff5acb667fcefc48bf38f841a97c6be8f7871644639992cb6abfcf2a8`. Passaram 254 testes .NET na suíte usual e o caso PostgreSQL separado, 65 testes no Chromium, 128 em Python, verificação TypeScript, build e imagens de produção. Npgsql 10.0.4 e Microsoft.Bcl.Cryptography 10.0.16 foram fixados nos [pacotes](back/Directory.Packages.props) e arquivos de travamento após o [aviso do NuGet](https://github.com/advisories/GHSA-jhxf-6qff-p2jg).

**Verificação da implantação exclusiva em VPS em 19/12/2026.** Impressão dos arquivos de implementação com `ops` — `167b52d62a272b811423ab44e7e14b00f5a86bc785c74968411a047f4a31134f`. Passaram 253 testes .NET e o caso PostgreSQL separado, 127 em Python, 71 no Chromium, TypeScript, build e imagens de produção. O ensaio conferiu os quatro serviços, as redes e os privilégios iniciais. A mesma prova HTTP passou antes e depois da restauração. O Vite avisou que o arquivo de rotas minificado passou de 500 kB. A rede padrão do Docker local estava sem faixas disponíveis. Os testes .NET usuais, a checagem de tipos e o build usaram as imagens geradas pelo Compose com `docker run --rm --network none`, sem remover redes de outros projetos.

**Pendências históricas da VPS.** O ensaio local não publica recursos externos. Na Hostinger KVM 2 faltavam domínio e certificado público, privacidade dos registros, login completo, entrega e backup com as Apps, custos, concorrência, cotas e restauração entre máquinas. Manter a [entrada pausada](docs/operacao/primeiro-grupo.md).

### Limite de consultas do GitHub

**Implementação por delegação em 19/12/2026.** A [classificação do provedor](back/src/UaiTatu.Infrastructure/GitHubRateLimitException.cs) reconhece 429, 403 com saldo zero ou `Retry-After` e erros GraphQL de limite, inclusive em HTTP 200. Uma resposta de sucesso com saldo zero ainda pode ser entregue. A recusa 403 sem esses sinais continua como acesso negado. O [transporte individual](back/src/UaiTatu.Api/AccessEndpoints.cs) envia 429 sem corpo, `UT-LIMIT` e `Retry-After` em segundos. Usa o maior prazo válido entre a espera indicada e a reposição com saldo zero, com 60 s de referência na ausência de prazo futuro. O [backup ocupado](back/src/UaiTatu.Api/WorkspaceBackup.cs) retorna 429 local sem esse prazo.

O [front](front/src/server/functions.ts) descarta o detalhe externo. No [Kanban](front/src/routes/index.tsx), limite durante leitura ou movimento retira o conteúdo privado. A reconciliação imediata da posição fica suspensa. Aguarde e abra o quadro novamente para conferir o histórico antes de repetir uma alteração. O [consumidor](back/src/UaiTatu.Api/DeliveryWorker.cs) registra `limited`, mantém o diário e respeita o maior valor entre o prazo e uma espera crescente de 1, 2, 4, 8, 16 e 32 minutos, limitada a 32 apenas na parcela local. Uma consulta completa bem-sucedida zera a progressão. No perfil local o intervalo fica em memória. Nos [perfis com banco](#hospedagem-na-vps) o próximo horário também fica no PostgreSQL. Evite reiniciar o consumidor durante uma espera. Os sinais simulados e os testes de recorrência do limite estão no [manual](docs/testes/capacidade.md#backup-e-respostas-simuladas).

### Teste da lista de espera

**Implementação local de 18/12/2026.** [Roteiro da fila](docs/testes/ensaio-local.md#fila-identidade-e-pausa). A ação `status` ou `join` em `POST /api/github/waitlist` exige sessão, login correspondente e verificação do ID da conta com o GitHub. A interface mostra apenas a própria situação. [BetaQueue](back/src/UaiTatu.Core/Activation.cs) usa a mesma lista para reservas e repositórios. Em `admissions-v1.json`, uma reserva livre tem `Applicant` positivo, IDs de destino zero, visibilidade vazia e nenhuma ativação. As entradas antigas não precisam desse campo. [AdmissionStore](back/src/UaiTatu.Infrastructure/AdmissionStore.cs) rejeita duplicatas e formas inconsistentes. A reserva passa ao primeiro destino disponível por solicitação explícita. O ID pessoal sai do registro. O teto é acumulado. Reduzi-lo a zero pausa liberações preservando as anteriores. Mantenha uma única API por volume. Antes de atualizar, pare a instância e faça cópia privada do volume. Evite versões antigas com reservas livres, pois elas desconhecem a distinção entre as posições sem repositório.

No [teste local da fila](back/tests/UaiTatu.Tests/ActivationTests.cs), o caso `ActivationQueuePersistsOrderAndPausesWithoutTakingBackReleasedPlaces` verifica ordem, pausa e retomada. Para completar a [entrada em grupos](DECISOES.md#lista-de-espera-do-beta) no site, simule quatro inscrições e libere duas vagas. Confira se os dois primeiros pedidos avançam e se repetir o terceiro preserva sua posição. Pause as liberações e confirme que uma pessoa com permissão para entrar em um workspace ativo consegue acessá-lo sem consumir vaga. Ao retomar com mais uma vaga, o terceiro pedido deve avançar e o quarto deve seguir aguardando.

O [teste da restauração](back/tests/UaiTatu.Tests/RestorationTests.cs) inclui um pedido anterior, inscrição repetida e liberação por ordem de chegada. A [prova real](#restauração-e-reconexão-no-github) usou uma fila sem outros pedidos pendentes.

Para testar a [recuperação em outro repositório](DECISOES.md#vaga-do-beta-após-perda-de-acesso-à-origem), mantenha um pedido anterior na fila. Use dois repositórios fictícios e simule que a equipe em recuperação perdeu acesso à origem, enquanto outro grupo continua autorizado a usá-la.

1. Restaure a cópia no destino e edite um cartão pelo Git enquanto as liberações estão pausadas. Confirme que o novo commit aparece no destino.
2. Solicite uma vaga para o destino e repita a solicitação. Confira que há um único pedido, atrás do anterior. Verifique que a origem mantém a vaga e os vínculos ativos.
3. Libere uma vaga e confirme que o pedido anterior avança primeiro. Libere a seguinte e confirme que a administração do destino pode ativá-lo com o cartão já editado. Confira que a equipe entra sem vagas adicionais e que os vínculos da origem não foram ativados na cópia.

### Teste da criação guiada

**Em desenvolvimento em 18/12/2026.** A [opção A do primeiro beta](DECISOES.md#permissão-para-criar-repositórios-no-beta) usa o [login individual](README.md#criar-ou-conectar-o-repositório-de-dados). A navegação no guia é local. Ao consultar novamente, a tela descarta a escolha anterior. Só a confirmação administrativa pode iniciar o índice. Nenhum campo de configuração, permissão da App, contrato HTTP ou formato de arquivo precisou mudar.

A [aula 15](docs/curso/15-criacao-guiada.md) traz os filtros do [Chromium](front/tests/browser/kanban.test.mjs) e dos [testes de ativação](back/tests/UaiTatu.Tests/ActivationTests.cs). A API simulada no navegador e o provedor simulado na solução .NET permitem testar o cancelamento, a volta sem sessão, a fila, o aceite público, a troca de revisão e o commit único. Em caso de dúvida sobre um commit, consulte o Git, atualize as instalações e valide novamente. Se o índice já existir, espere a prévia de workspace existente e preserve o histórico.

O [verificador do primeiro commit](scripts/verificar_criacao_guiada.py) reaproveita as consultas de leitura de [verificar_escrita.py](scripts/verificar_escrita.py). Registra a origem da comparação fora do projeto, confere que voltar deixou a revisão intacta e valida o pai do novo commit, a árvore e o conteúdo inicial do índice. Use somente em repositório privado de treinamento vazio ou com arquivos iniciais e uma única branch sem proteção. O [teste do verificador](scripts/test_verificar_criacao_guiada.py) dispensa credenciais.

**Verificação local em 18/12/2026.** Passaram 120 testes .NET, incluindo 19 no filtro de ativação, 34 no Chromium, incluindo seis do guia, e 26 em Python, incluindo quatro do verificador. Também passaram o login HTTP fictício, a checagem do TypeScript e a compilação do front. O Chromium abriu as duas abas externas em páginas simuladas, sem acesso à aba de origem nem envio do endereço anterior. A inspeção do guia em temas claro e escuro complementou a verificação automática de foco e acessibilidade em 360 px. Nenhum repositório real foi criado ou alterado.

**Como repetir.** A conta pessoal já cobriu o [destino vazio](#criação-guiada-com-a-conta-titular) e o [destino com README](#criação-guiada-com-readme-inicial). O [ensaio da organização](#criação-guiada-em-organização) usa outra App privada. Siga o [manual do guia](docs/testes/criacao-guiada.md). O [teste do protótipo](README.md#conectar-um-repositório-privado-do-github) ainda exige configuração manual. Use uma conta pessoal e uma organização de teste, sempre com dados fictícios.

1. Confira que a integração de dados não solicita `Repository creation` nem `Administration`. Inicie a criação guiada e cancele antes de confirmar no GitHub. Verifique que o UaiTatu não criou repositório nem gravou arquivos.
2. Siga a orientação para criar um repositório privado no GitHub. Volte ao UaiTatu, autorize a integração no destino e confira titular, nome e visibilidade. Teste um repositório vazio e outro com um `README.md`. Verifique que a configuração cria os arquivos do workspace no destino confirmado e preserva o conteúdo anterior.
3. Reconecte um workspace com cartões. Compare o histórico antes e depois para confirmar que não houve reinicialização. Tente conectar um repositório com código de projeto. A aplicação deve explicar a incompatibilidade e deixá-lo intacto.
4. Simule um repositório público e recuse a confirmação de exposição. Confira que não houve gravação. Repita com uma branch protegida e confira o [modo somente leitura](#teste-da-branch-de-dados).

### Criação guiada com a conta titular

**Verificada em 18/12/2026 no Chrome, Docker e GitHub.** Usamos a UaiTatu Dev e um projeto Compose isolado com uma vaga. Com o teclado, abrimos o formulário, fechamos sem confirmar e cancelamos. O foco voltou a **Criar meu workspace** e a consulta independente pelo nome retornou 404. No segundo percurso trocamos **Public** por **Private** no GitHub e deixamos desativados README, licença e gitignore. A API confirmou titular, administração, visibilidade privada e ausência de branches. A branch padrão indicada era `main`.

A primeira consulta do UaiTatu mostrou só os três destinos anteriores. O caminho **O repositório não aparece?** permitiu consultar de novo depois de acrescentar unicamente o destino na instalação. A seleção explícita passou de três para quatro e manteve leitura de metadados e leitura e escrita de conteúdo. Na nova lista a conta administrava o destino e tinha escrita. A reserva da vaga e a prévia não criaram commit. A entrada `fin` virou `FIN`. Ao voltar, o foco retornou ao destino e o Git continuou vazio. A nova prévia manteve a vaga e exigiu preencher a sigla novamente.

Uma única confirmação gerou o commit raiz **Iniciar workspace do UaiTatu**, atribuído à conta titular. A única adição foi `quadros/workspace.json`, versão 2, sigla `FIN`, contador zero e mapa vazio. **Abrir Kanban** mostrou **Seus quadros começam aqui**. Saímos e recriamos só a API com o mesmo volume e zero novas liberações. Após novo login, **Conectar repositório existente** mostrou o workspace ativo. O Kanban abriu com **Novo quadro** habilitado. Não criamos quadros ou cartões. O verificador confirmou o mesmo SHA completo. Nos três destinos anteriores, os IDs, titulares, visibilidades, branches padrão, cinco pontas, sinais de proteção e ausência de tags permaneceram iguais. A comparação cobre os estados observados antes e depois.

Dois cliques logo após a navegação, no guia e na saída, ficaram sem resposta. A interação por teclado após o carregamento funcionou e a saída persistiu ao recarregar. Depois desse ensaio, por delegação, a [tela de entrada](front/src/routes/index.tsx) passou a aguardar a montagem para habilitar essas ações. O teste em Chromium atrasa os scripts de propósito e confere a retomada. A causa exata do atraso inicial no Chrome real não foi isolada. Na repetição com a conta titular, vimos os botões desabilitados durante o carregamento e disponíveis depois. Abrimos o guia, verificamos o novo aviso de que o formulário pode começar público, cancelamos e saímos. Após recarregar, a entrada continuou anônima.

**Regressão após os ajustes.** Passaram 120 testes .NET, 35 no Chromium e 29 em Python, além do login HTTP simulado, da verificação TypeScript e da compilação. Na primeira execução do navegador, o teste de resposta perdida contou zero cartões ao ver o aviso. Passamos a aguardar também a renderização do cartão no destino antes de verificar a quantidade, a ausência na origem, o histórico e o número de pedidos. O caso isolado e a suíte completa passaram na repetição. O [verificador](scripts/verificar_criacao_guiada.py) aceita `--revisao` para comparar o commit confirmado e `--preservar` para incluir outros repositórios de teste.

Encerramos o projeto de ensaio com `down`, mantendo o volume, o novo destino e sua seleção na UaiTatu Dev. A ativação pertence ao volume do projeto de ensaio. Outro projeto Compose tem registro próprio. Para retomar no mesmo ambiente, use o nome local `uaitatu-guia-real-18120640` no [manual](docs/testes/criacao-guiada.md#reabertura-sem-novas-vagas), com o mesmo arquivo de login e sem liberar outra vaga. Preserve o índice e as credenciais.

### Criação guiada com README inicial

**Verificada em 18/12/2026 com a conta pessoal titular.** Pelo guia no Chrome abrimos o formulário do GitHub, escolhemos **Private** e ligamos **Add README**. Mantivemos SHA-1 e deixamos licença e gitignore desativados. A API confirmou um repositório privado administrado pela conta, com uma única branch `main` sem sinal de proteção e um commit raiz contendo apenas `README.md` no modo `100644`. O [verificador](scripts/verificar_criacao_guiada.py) com `--readme-inicial` exige esse ponto de partida para a prova específica. Esse filtro de teste, escolhido por delegação, mantém as [regras gerais de ativação](DECISOES.md#validação-de-repositórios-existentes).

Antes da autorização, o catálogo mostrou os quatro destinos anteriores. Abrimos **O repositório não aparece?**, acrescentamos somente o novo destino à UaiTatu Dev e consultamos de novo. A instalação continuou com seleção explícita, leitura de metadados e leitura e escrita de conteúdo. A verificação confirmou administração e escrita individuais. A reserva da vaga, a prévia e a volta sem confirmar mantiveram a revisão do README. O foco voltou ao destino. A nova prévia manteve a vaga, descartou a sigla e exigiu preenchê-la outra vez.

A confirmação com `FIN` acrescentou um único commit atribuído à conta titular, com o commit inicial como único pai. O GitHub mostrou **dois commits no total**. A comparação por API encontrou somente a adição de `quadros/workspace.json` com versão 2, contador zero e mapa vazio. O README manteve caminho, modo e identificador de conteúdo. A prova usa os objetos Git e dispensa copiar o texto do README. O Kanban mostrou **Seus quadros começam aqui** e **Novo quadro** habilitado.

Após sair, recriamos somente a API com o mesmo volume e zero novas vagas. No retorno do login o Chrome registrou falha ao carregar um módulo do front de desenvolvimento. Os controles permaneceram desabilitados. Recarregar a entrada recuperou a tela sem novo pedido de ativação. A causa da falha de carregamento não foi isolada. Por **Conectar repositório existente**, a segunda sessão encontrou o workspace ativo e abriu o mesmo Kanban vazio. Saímos e confirmamos a entrada anônima ao recarregar.

O SHA da ativação permaneceu igual depois da reabertura. Os quatro repositórios anteriores conservaram os mesmos IDs, titulares, visibilidades, branches padrão, revisões, sinais de proteção e tags entre as leituras. Não criamos quadros ou cartões. Encerramos o Compose preservando o volume, as credenciais e a seleção da App. Para retomar, use o projeto `uaitatu-readme-real-18120722` no [procedimento de reabertura](docs/testes/criacao-guiada.md#reabertura-sem-novas-vagas). A [aula 15](docs/curso/15-criacao-guiada.md#prática--preservar-o-readme-inicial) compara este histórico com o do destino vazio.

**Regressão em 18/12/2026.** Passaram 121 testes .NET, incluindo 20 no filtro de ativação, 36 no Chromium, incluindo oito do guia, e 31 em Python, incluindo nove do verificador de criação. Também passaram o TypeScript e a compilação do front no Docker. O [teste de reabertura](front/tests/browser/kanban.test.mjs) bloqueia o carregamento dos scripts, recarrega a página com os scripts disponíveis e comprova que o workspace sem quadros reabre só com leituras. O caso simula a recuperação, sem atribuir uma causa ao erro do ambiente real.

### Criação guiada em organização

**Ensaio concluído em 18/12/2026.** O GitHub e a CLI não mostraram organizações da conta titular. Com autorização expressa, criamos a organização de laboratório `uaitatu-lab-20261218` no plano Free, vinculada à conta pessoal, com aceite dos [termos do GitHub](https://github.com/site/terms), sem convidar pessoas nem transferir repositórios. A App privada pessoal só pode ser instalada pelo próprio titular. Mantivemos a UaiTatu Dev e a App pública como estavam.

**Cadastro separado.** Registramos UaiTatu Lab 20261218 por [manifesto](https://docs.github.com/en/apps/sharing-github-apps/registering-a-github-app-from-a-manifest). O manifesto exigiu URL para o webhook mesmo desativado. Usamos um domínio reservado `.invalid`. O retorno local acusou erro após salvar as credenciais porque esperava o campo `public`, ausente na resposta. Antes de repetir um cadastro, confira o painel e o ID. Encontramos a App criada uma única vez. Em **Advanced** a ação disponível era **Make public**. Confirmamos expiração ativa, retorno exato em `http://localhost:3001/auth/github/callback`, sem curingas, Device Flow, OAuth na instalação ou webhook ativo. Com a chave da App, `GET /app` confirmou ID `6282239`, a organização, apenas `contents: write`, `metadata: read` e nenhum evento. `GET /app/installations` retornou lista vazia.

**Ambiente isolado.** Aplicamos o [manual](docs/testes/criacao-guiada.md#destino-de-uma-organização) com o projeto `uaitatu-org-real-18120736`, uma vaga e o arquivo `$HOME/.config/uaitatu/uaitatu-lab-20261218/login.env` fora do projeto. A pasta privada separa o segredo OAuth, o PEM e o segredo do webhook gerados pelo GitHub. Somente o segredo OAuth foi montado para leitura pela API. A configuração pessoal permaneceu intacta. Confira a sessão antes de iniciar outro Compose na mesma porta.

**Entrada e criação.** O Chrome mostrou a App, a conta e o retorno esperados. O botão **Authorize** permaneceu desabilitado durante a automação. A causa não foi isolada. Após a intervenção do titular, confirmamos a saudação com a conta esperada. Fechamos o formulário sem criar nada e cancelamos o guia. O foco voltou a **Criar meu workspace**. Ao reabrir, o formulário sugeriu a conta pessoal e **Public**. Esperamos a conclusão da troca de **Owner** para a organização. O GitHub passou a mostrar **Private**. Confirmamos essa opção, SHA-1, README desligado, sem licença nem gitignore. A API confirmou titular do tipo `Organization`, repositório privado vazio e administração pela conta da CLI.

**Instalação e prévia.** A primeira consulta não mostrou instalação ativa. Em **O repositório não aparece? → Organizações em nova aba**, encontramos a organização com **Installed GitHub Apps** vazio. Na página de instalação da App, trocamos **All repositories** por **Only select repositories** e selecionamos apenas o novo repositório. O GitHub confirmou uma única seleção. A nova consulta encontrou somente o destino esperado, com administração e escrita pela conta individual. Liberamos a vaga, validamos a `main`, informamos `FIN` e voltamos às instalações. O foco retornou ao destino. O verificador confirmou o ponto de partida intacto e a API mostrou zero branches.

**Ativação e reabertura.** A segunda prévia manteve a vaga e apresentou a sigla vazia. Confirmar `FIN` gravou um commit raiz atribuído à conta autenticada. A árvore continha somente `quadros/workspace.json` no modo `100644`, versão 2, contador zero e mapa vazio. O Kanban abriu com **Seus quadros começam aqui** e **Novo quadro** habilitado. Saímos e recriamos só a API no mesmo volume com zero novas vagas. Em outra sessão da mesma conta, **Conectar repositório existente** mostrou **Workspace ativo · nenhuma outra vaga necessária**. Abrimos o mesmo Kanban vazio, saímos e confirmamos a entrada anônima ao recarregar.

**Preservação.** A comparação final com `--revisao` confirmou o mesmo commit. Os cinco repositórios anteriores mantiveram IDs, titulares, visibilidades, branches padrão, pontas, sinais de proteção e tags entre as leituras. Não criamos quadros ou cartões. Encerramos o Compose e confirmamos que o volume continua presente. A organização, o repositório privado e a instalação selecionada permanecem no GitHub. A [escrita posterior](#escrita-individual-na-organização) acrescentou um quadro e uma tarefa. Para retomar use a [reabertura sem novas vagas](docs/testes/criacao-guiada.md#reabertura-sem-novas-vagas) com o projeto e o arquivo acima.

**Regressão local.** Passaram 122 testes .NET, incluindo os 21 do filtro de ativação, 37 no Chromium, incluindo os nove do guia, 33 em Python, a checagem de tipos e a compilação do front. A [aula 15](docs/curso/15-criacao-guiada.md#prática--titular-e-administração) reproduz a separação entre reserva e administração com duas identidades fictícias e o risco de escolher um homônimo. A opção `--organizacao` do [verificador](scripts/verificar_criacao_guiada.py) é exclusiva do ensaio e deve acompanhar o mesmo registro até a última comparação.

### Teste da primeira ativação

**Resultado em 17/12/2026.** A [ativação por quem administra o repositório](DECISOES.md#quem-pode-ativar-um-workspace) funcionou no Chrome com a conta pessoal titular, a UaiTatu Dev e uma vaga de ensaio. A prévia reconheceu um quadro privado sem índice. A confirmação e uma nova consulta após recarregar mostraram o workspace ativo. A comparação antes e depois confirmou as mesmas pontas e proteções de todas as branches e a mesma árvore na branch padrão, incluindo os dez arquivos. Não houve commit, migração ou mudança de credenciais. Recriamos a API com zero novas liberações. Em outra sessão, a conta encontrou o mesmo workspace ativo. A saída persistiu após recarregar e o POST sem sessão retornou 401 sem corpo. Encerramos os dois ambientes preservando os volumes. Naquele ensaio a abertura do quadro ficou para a [entrega seguinte](#teste-do-kanban-individual).

**Como repetir com dados de teste.** Use a [configuração local](README.md#primeira-ativação-em-desenvolvimento). Escolha um repositório privado dedicado, com dados fictícios. O projeto já usado mantém a ativação. Para testar a primeira conexão novamente, use outro projeto Compose isolado com a mesma porta de retorno e o anterior parado. Não apague o registro para repetir um teste. Confira o estado no Git antes e depois, por exemplo com os comandos abaixo em Bash ou Zsh, trocando o exemplo pelo repositório autorizado. Compare localmente os dois resumos de cada execução. Não publique a saída.

```sh
(
  set -eo pipefail
  repo=repos/equipe/tarefas
  branch=$(gh api "$repo" --jq .default_branch)
  gh api "$repo/branches" --paginate --jq '.[] | [.name,.commit.sha,.protected] | @tsv' | sort | sha256sum
  gh api "$repo/git/trees/$branch?recursive=1" --jq '.tree[] | [.path,.sha,.mode] | @tsv' | sort | sha256sum
)
```

**Operação local.** Apenas uma instância da API por volume. `UAITATU_BETA_CAPACITY` é o limite total de vagas de desenvolvimento, incluindo as usadas. Zero é o padrão. Aumentar o limite libera os pedidos mais antigos na consulta seguinte. Reduzir preserva os já liberados e os ativos. Pare as liberações voltando a zero e recriando o back. Não use esse ensaio para dimensionar o grupo público. A [reserva pessoal](#teste-da-lista-de-espera) ocupa a mesma fila antes da escolha do repositório.

O arquivo `/data/beta/admissions-v1.json` guarda a quantidade liberada e a fila em ordem, com IDs do repositório, do titular e da instalação, visibilidade, ativação e estado da conexão. Desde o início da etapa 3, também guarda os [vínculos e as aprovações pendentes](#vínculos-entre-dados-e-código). Não contém dados de cartões nem credenciais. Trate-o como privado. O diretório temporário da demonstração permanece separado. Para trocar de máquina, pare a API, copie esse arquivo para armazenamento restrito e restaure no mesmo caminho do novo volume com acesso pelo usuário da API. Confira as vagas e uma conexão conhecida antes de retomar. Se o registro estiver corrompido, mantenha a API parada e restaure a última cópia validada. A ausência do arquivo inicia uma fila vazia. O backup Git dos cartões não inclui vagas nem aprovações.

**Estados.** A API de [ativação](docs/decisoes/0002-monorepo-dotnet.md) usa `available` para ausência de pedido, `waiting` com posição entre os que aguardam, `released` para vaga reservada e `active` para a equipe já conectada. `blocked` exige revisar divergências do titular, da instalação ou da visibilidade após ativação. Não edite o registro para liberar o acesso. O ensaio não oferece reaprovação dessas mudanças. A API usa a credencial da pessoa e confere os IDs novamente. Um recibo protegido por dez minutos liga a prévia à sessão e à revisão examinada. A confirmação pública é independente de publicar uma página.

**Arquivos e limites.** A validação recusa [árvores incompletas](https://docs.github.com/en/rest/git/trees#get-a-tree), links simbólicos, submódulos e arquivos desconhecidos dentro de `quadros/`. Arquivos externos ao workspace existente ficam intactos. Só o conteúdo reconhecido pelo leitor é baixado, com até 500 arquivos, 256 KiB por arquivo e 4 MiB ao todo nesta versão. Um workspace antigo permanece sem numeração. Uma branch sinalizada como protegida permite conectar um workspace existente para leitura. A API bloqueia inicialização nessa branch mesmo quando uma proteção específica permitiria escrita direta.

Para iniciar do zero, aceite apenas repositório vazio ou com `README.md`, `LICENSE` e `.gitignore` na raiz, em qualquer combinação. A sigla tem de 2 a 12 letras maiúsculas ASCII ou dígitos, começando por letra. Confirme apenas em destino descartável. Com uma revisão, o [commit GraphQL](https://docs.github.com/en/graphql/reference/commits#createcommitonbranchinput) exige a ponta esperada. Sem branches, a API [cria o arquivo sem SHA de substituição](https://docs.github.com/en/rest/repos/contents#create-or-update-file-contents) e espera um commit sem pais. Evite inicializações simultâneas por outras ferramentas. Nesse caso não há ponta para comparação e uma corrida pode acrescentar o índice antes da detecção do conflito. A integração nunca deve apagar arquivos para compensar uma falha.

**Recuperação.** Em 400 confira sigla e ciência da exposição. Em 403 verifique acesso e vaga. Em 409 descarte a prévia e confira a revisão atual. Em 422 confira a compatibilidade ou selecione outro repositório. Para erros de sessão e provedor, use o [diagnóstico da consulta](#consulta-de-instalações-e-permissões). O commit e o registro local são operações separadas. Se a resposta se perder, confira a branch e consulte o estado. Se o índice existir e a vaga continuar liberada, valide de novo e conecte o workspace existente. Não refaça o commit nem force a branch. Ao terminar, saia e use `docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml down` sem remover volumes.

**Prova automatizada.** Passaram os 60 testes da solução, os 15 casos do filtro da [aula 5](docs/curso/05-ativacao.md) também em execução separada, a checagem TypeScript, o build do front e o teste HTTP de login. Na primeira compilação do Vite o teste HTTP excedeu o tempo de espera. Repetir após a inicialização confirmou o fluxo. O [provedor simulado](back/tests/UaiTatu.Tests/ActivationTests.cs) cobre conta pessoal, organização, exposição pública, transferência, recusa, duas confirmações concorrentes, resposta perdida e retomada. Repositório vazio e criação ao lado do README foram simulados. A publicação do beta, o uso de múltiplas instâncias e a validação com diferentes pessoas reais continuam pendentes.

**Roteiro completo do beta.** Use uma vaga liberada, a integração de dados já autorizada e repositórios de teste. Repita com um repositório novo e outro com um workspace existente em sua primeira conexão.

1. Com contas de leitura e de escrita sem administração, confirme que a interface explica quem pode ativar o workspace e que o servidor recusa a ativação. Confira que nenhum arquivo mudou e o workspace continua inativo.
2. Simule a perda da permissão administrativa entre a seleção e a confirmação. Repita com a consulta de permissões indisponível. Em ambos os casos, confira que a operação fica bloqueada sem gravação.
3. Confirme a ativação com o titular de uma conta pessoal e, em uma organização, com uma pessoa que administra o repositório de dados. Verifique que o workspace existente conserva os arquivos e o histórico.
4. Entre com as contas do primeiro passo. Confira que uma pode consultar e a outra pode editar, respeitadas as regras da branch. Nenhuma precisa ativar o workspace novamente ou consumir outra vaga.

### Teste de recuperação de rascunhos

[Prova no Chromium](front/tests/browser/kanban.test.mjs) em 18/12/2026. O [editor](front/src/Drafts.tsx) separa as cópias por identificador derivado do ID da conta, instalação, repositório, quadro e cartão. A preferência fica em `localStorage`. Não há criptografia local. Nova leitura individual confere conta, cartão, revisão atual e acesso antes de exibir a cópia. Se a base da edição mudou, abra a visualização atual e compare com a cópia antes de recuperar. A prova cobre recusa, retorno do acesso e limpeza após confirmação da gravação. Criações ainda sem cartão persistido continuam só na memória.

Roteiro para completar a [recuperação opcional](DECISOES.md#recuperação-de-rascunhos-neste-dispositivo). Use texto fictício fácil de identificar, duas contas com acesso ao mesmo cartão e dois perfis de navegador.

1. Confira o padrão desativado. Edite sem salvar, feche a aba e verifique que a aplicação não gravou o texto no armazenamento persistente do navegador.
2. Ative a opção na primeira conta. Edite, simule perda de conexão e feche a aba. No mesmo perfil, confira que a segunda conta não recebe o rascunho. Em outro perfil, confira que a primeira conta não herdou a preferência nem o texto.
3. No perfil original, teste a primeira conta sem conexão e depois com acesso revogado. O aplicativo deve ocultar o conteúdo nas duas situações. Em um teste com acesso confirmado, recupere a edição e confira que a revisão do Git permaneceu inalterada.
4. Altere o cartão por outra sessão antes de recuperar o rascunho. Verifique a comparação das versões e a preservação do texto após uma falha de gravação. Confira a remoção da cópia após salvar com sucesso ou descartá-la e a confirmação ao desativar a opção com edições pendentes.

### Ensaio de movimentação no GitHub

**Verificado em 17/12/2026.** Usamos uma GitHub App privada de uma conta pessoal, já instalada no repositório privado de teste. O backend em C# e o front rodaram em contêineres locais. Para a chave com permissão `0600`, o processo da API usou o UID do proprietário do arquivo, com a compilação montada em modo de leitura. O PEM permaneceu fora do repositório e da imagem. A CLI do GitHub preparou a branch e verificou os resultados. A API autenticada pela instalação fez as gravações.

1. Anote a revisão da branch principal. Crie uma branch exclusiva a partir dela no repositório de ensaio e informe o nome em `TRAMA_GITHUB_BRANCH`. Siga a [configuração do GitHub](README.md#conectar-um-repositório-privado-do-github). Confirme a origem e a branch devolvidas pela API antes de escrever.
2. Em um quadro fictício, crie um único cartão em **Backlog** e mantenha **A fazer** vazia. Anote o ID, a revisão da criação e o hash do arquivo no GitHub. Essa preparação evita alterações de ordem em cartões vizinhos.
3. Arraste o cartão para **A fazer** pelo navegador. Espere a indicação de gravação terminar, recarregue a página e confira se há exatamente uma ocorrência na coluna de destino.
4. Inspecione o commit diretamente no GitHub. Confira o autor da integração, o commit anterior, o caminho removido e o adicionado. Compare o hash do conteúdo nas duas revisões. Verifique também se a branch principal e os arquivos preexistentes permanecem iguais.

Para reproduzir a conferência com o GitHub CLI, use no próprio ambiente os valores de `repo` (titular/repositório), `antes`, `depois` (revisões completas) e `id` (sem extensão). Use apenas dados de teste e mantenha a saída privada.

```sh
gh api "repos/$repo/commits/$depois" --jq '{autor: .author.login, pai: .parents[0].sha, mudancas: [.files[].status]}'
for revisao in "$antes" "$depois"; do
  gh api "repos/$repo/git/trees/$revisao?recursive=1" \
    --jq "if .truncated then error(\"árvore incompleta\") else [.tree[] | select(.path | endswith(\"/$id.md\")) | {path, sha, size}] end"
done
```

**Resultado observado.** O cartão apareceu uma única vez após recarregar. O GitHub marcou o movimento como `renamed` em um único commit verificado do bot. O mesmo arquivo de 218 bytes mudou de `backlog/` para `a-fazer/` com o mesmo hash de conteúdo. A revisão da branch mudou e o hash do arquivo permaneceu igual. Em uma coluna com outros cartões, a ordem no YAML também pode mudar. Nesse caso, confira o conteúdo e a ordem esperada no diff. A branch principal e os arquivos anteriores ficaram intactos.

O workspace usado não tinha índice de numeração. Esse ensaio cobre a leitura do formato anterior e a escrita direta com permissão concedida. Não cobre migração remota, contas externas, revogação ou proteção de branch.

### Teste do Kanban individual

**Primeiro ensaio de leitura em 18/12/2026.** Usamos o projeto de desenvolvimento da [primeira ativação](#teste-da-primeira-ativação) com zero novas vagas, a UaiTatu Dev e a conta titular. No Chrome, o workspace privado sem índice abriu com cinco colunas, cartões, histórico e indicação de leitura e escrita. A atualização confirmou a origem. A URL permaneceu na raiz ao consultar o histórico. Fizemos apenas leituras no GitHub. Os resumos das pontas e proteções de todas as branches e da árvore de arquivos foram idênticos antes e depois. Preservamos o índice ausente, o volume e as credenciais.

A primeira prova de saída em outra janela deixou o quadro anterior visível até a próxima consulta. Após a correção, sair na segunda aba levou as duas à entrada sem intervenção na primeira. Recarregar manteve a sessão encerrada. A demonstração anônima abriu com indicação de compartilhamento e sem a origem privada. GET e POST individuais sem sessão deram 401 com corpo vazio. A busca nos logs pelos marcadores de autenticação, nomes de teste e caminhos de cartões não encontrou correspondências na instância final.

**Como repetir sem escrever**

1. Use o [modo individual](README.md#kanban-individual) com um repositório de treinamento já ativo. Compare os resumos do [roteiro de ativação](#teste-da-primeira-ativação) antes e depois. Não copie dados pessoais de telas, arquivos, cookies ou respostas para diagnósticos.
2. Verifique as permissões e selecione **Abrir Kanban**. Confira o destino e a branch. Abra **Histórico do repositório**, volte ao quadro e use **Atualizar do Git**. O histórico exibe o título dos últimos 20 commits que afetam `quadros/` até a revisão consultada. Não edite nem arraste para esse ensaio.
3. Abra a raiz em outra aba do mesmo perfil. Ela começa na conta, sem o Kanban. Volte à primeira aba e aguarde nova confirmação se ficou oculta. Saia pela segunda aba e confirme a entrada anônima nas duas. Finalize com o comando de encerramento do [ensaio de ativação](#teste-da-primeira-ativação) sem excluir volumes.

**Caminho dos dados.** A [rota autenticada](back/src/UaiTatu.Api/IndividualWorkspace.cs) usa o [adaptador individual](back/src/UaiTatu.Infrastructure/IndividualRepository.cs) e o [serviço de comandos](back/src/UaiTatu.Core/WorkspaceService.cs). O par instalação e repositório precisa corresponder a uma ativação vigente. O back redescobre o destino pelo GitHub, verifica a pessoa e a App e lê arquivos e histórico na mesma revisão. Revalida antes de entregar dados. A leitura devolve uma prova protegida de origem, obrigatória para qualquer edição. Ela é específica da sessão, instalação, repositório, branch e revisão. As APIs da demonstração permanecem separadas.

A edição verifica escrita a cada tentativa, inclusive antes da mutação. O commit usa o ID da referência, exige a ponta esperada e mantém a regra de repetição de criação com identificador único. A aplicação relê o Git após gravar. O login só entra no corpo da mensagem de ações sobre cartões em repositório privado. Confira a [distinção entre autoria e mensagem](DECISOES.md#identificação-de-quem-editou-o-cartão-no-histórico-do-git). Valem os limites de leitura da ativação, inclusive para o resultado previsto de uma gravação.

**Falhas e recuperação**

- Em 401, entre novamente. Em 403, confira a instalação, a ativação, a conta, a visibilidade e a branch. Um comando de outra sessão ou outro destino também é recusado. O cliente limpa os dados quando não consegue confirmar o acesso. Evite trocar de conta ou sair durante a edição. Na primeira prova, fechar a aba descartava as edições. A [recuperação opcional](#teste-de-recuperação-de-rascunhos) agora permite guardar rascunhos no dispositivo se habilitada antes da falha.
- Em 409, a API só entrega a revisão atual se ainda houver leitura. Confira o rascunho, guarde as alterações pendentes em ambiente autorizado e reabra a tarefa para conciliar com a versão atual. Não repita automaticamente uma edição antiga.
- Em 422, confira campos, formato, volume de arquivos e regras da branch. Em 429, respeite o [prazo de espera](#limite-de-consultas-do-github) e consulte o Git antes de repetir. Em 503 ou resposta perdida, volte a consultar o Git antes de repetir. Um commit já aceito pelo GitHub pode ter sido concluído mesmo com a entrega cancelada. Para uma mudança de posição, confira a pasta de destino e o histórico.
- A aba oculta cobre os dados até a próxima leitura. Janelas abertas na mesma origem recebem a saída por `BroadcastChannel` quando disponível. Alterar a instalação no GitHub não envia aviso imediato ao navegador. A recusa ocorre na próxima operação. Mesmo com o [cache do Kanban individual](#leituras-repetidas-no-kanban-individual), cada atualização verifica as permissões e pode atingir limites de tempo ou cota.

**Prova isolada em 18/12/2026.** Passaram os 81 testes da solução, os 21 casos da aula 6 também em separado, a checagem TypeScript, o build do front e o teste HTTP de login. Execute os [comandos Docker](README.md#verificar-a-entrega) e o filtro da [aula 6](docs/curso/06-kanban-individual.md). Os [testes de integração](back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs) exercitam sessões do ASP.NET Core com GitHub simulado. Incluem dois destinos ativos, reutilização indevida de revisão, leitura sem escrita, remoção durante consulta, perda de escrita, conflito, cancelamento por saída e preservação do Markdown. Naquela prova ainda faltavam participantes reais distintos, revogação externa, branch protegida real e backup. Veja o [ensaio posterior de revogação](#revogação-de-token-e-de-acesso-ao-repositório).

### Escrita individual com a conta titular

**Resultado real em 18/12/2026.** Na mesma instância de desenvolvimento com a UaiTatu Dev, a conta titular criou pelo Chrome um cartão fictício em **A fazer** e usou **Mover tarefa** para levá-lo a **Concluído**. Escolhemos duas colunas vazias para preservar a ordem dos demais cartões. Depois de **Atualizar do Git**, o título aparecia uma vez no destino e nenhuma na origem. O cartão de ensaio permaneceu no quadro.

O [verificador somente de leitura](scripts/verificar_escrita.py) conferiu a base e as duas revisões seguintes de `main`. Cada ação gerou um commit com o login da conta no corpo da mensagem. Os dez arquivos anteriores mantiveram caminho, modo e conteúdo em ambas as revisões. O único Markdown adicional mudou de pasta com o mesmo identificador, modo e hash. O workspace permaneceu sem índice. Saímos da sessão e encerramos o projeto de login preservando volume e credenciais. A busca por marcadores de autenticação, origem e cartão nos logs não encontrou ocorrências.

**Reprodução e interrupção.** Siga o [manual da escrita individual](docs/testes/escrita-individual.md) antes do primeiro clique. O verificador é específico para esse formato e titularidade. Em resultado incerto, confira a revisão com o registro original antes de qualquer repetição. O [ensaio antigo da instalação](#ensaio-de-movimentação-no-github) usa outra identidade e outra branch.

**Regressão automatizada.** Além dos 81 casos da solução, do TypeScript, da compilação e do teste HTTP de login, passaram cinco testes no Chromium, seis testes locais do verificador e um de links internos da documentação. A [aula 7](docs/curso/07-escrita-individual.md) reproduz uma duplicação proposital no simulador. O teste detectou o cartão que ficou na origem. Para atualizar o navegador, mantenha a versão de `playwright-core` no [pacote de testes](front/tests/browser/package.json) alinhada à [imagem](front/Dockerfile), atualize apenas o lock desse pacote e refaça a [verificação](README.md#verificar-a-entrega).

### Escrita individual na organização

**Validada em 18/12/2026 no Chrome com a conta real.** Reabrimos o projeto e o volume da [criação guiada em organização](#criação-guiada-em-organização) com zero novas vagas. Conferimos a revisão da ativação e o índice vazio antes de escrever. A conta tinha administração e escrita no destino privado, ativo na `main`. A instalação e as credenciais permaneceram as mesmas. A validação com duas contas reais é [outro ensaio](#revogação-de-token-e-de-acesso-ao-repositório).

**O que ficou no GitHub.** Por delegação, usamos o primeiro quadro de treino e duas colunas vazias para evitar reordenar arquivos. A API confirmou três commits consecutivos, cada um com um único pai e autoria associada ao ID da conta autenticada.

| Operação | Resultado conferido |
| --- | --- |
| Criar Entregas | Manifesto e cinco marcadores vazios. O índice conservou o mesmo conteúdo e modo. |
| Criar em A fazer | Um Markdown com UUID e ordem zero. O mesmo commit elevou o contador a 1 e associou a chave do quadro e cartão a `FIN-1`. |
| Mover para Concluído | O caminho de origem desapareceu. Nome, modo, conteúdo do cartão e índice permaneceram idênticos. |

**Autoria.** A primeira versão da prova esperava o login também no corpo da mensagem de criação do quadro. O GitHub mostrou só o assunto. Conferimos a [decisão de identificação](DECISOES.md#identificação-de-quem-editou-o-cartão-no-histórico-do-git) e [WorkspaceAccess.Attribution](back/src/UaiTatu.Core/WorkspaceAccess.cs). Corrigimos o verificador e conferimos o mesmo commit sem repetir a escrita. As duas ações sobre o cartão privado incluíram o login no corpo da mensagem.

**Preservação.** Após **Atualizar do Git** e novamente após recarregar e reabrir pelo catálogo, contamos uma ocorrência do título e de `FIN-1` em **Concluído** e nenhuma em **A fazer**. O histórico passou a ter quatro commits, incluindo a ativação. Os resumos de titular, visibilidade, branch padrão, branches, proteção e tags dos cinco destinos anteriores permaneceram iguais entre leituras. Saímos, confirmamos a tela anônima, contamos zero linhas com os marcadores do manual e encerramos o Compose preservando o volume. O quadro e o cartão permanecem no laboratório. A prova da ativação vazia descreve a revisão inicial.

**Reprodução.** Use o [manual da organização](docs/testes/escrita-organizacao.md) para conferir o histórico ou reproduzir com outro destino de treinamento autorizado. O [verificador por GET](scripts/verificar_escrita_organizacao.py) exige o ponto de partida específico e falha em caso de cópia, mudança de identidade ou perda de escrita. A [aula 16](docs/curso/16-escrita-organizacao.md) ensina a separar a prova da interface, o cálculo da numeração e a comparação das árvores. Passaram 123 testes .NET, 38 no Chromium, 40 em Python, a checagem TypeScript e a compilação do front.

### Escrita em dupla na organização

**Prova de 18/12/2026.** A pedido do responsável, usamos duas contas autorizadas em sequência no mesmo perfil do Chrome. Reabrimos o projeto da [primeira escrita](#escrita-individual-na-organização) com zero vagas. Conferimos a identidade do destino, visibilidade privada, titular, configuração da organização, referências e oito arquivos. A primeira solicitação HTTP local foi interrompida durante a inicialização. Confirmamos HTTP 200 e a tela de entrada antes de iniciar. Não houve repetição de escrita.

Por delegação, usamos **A fazer** como origem e dois destinos vazios para evitar reordenar arquivos anteriores. Guardamos a revisão inicial fora do projeto. O [verificador por GET](scripts/verificar_escrita_dupla.py) conferiu cada etapa a partir da mesma revisão, com um pai por commit. O ID de autoria no GitHub e a identificação privada na mensagem corresponderam à conta que realizou cada ação.

| Ordem | Conta | Resultado no Git |
| --- | --- | --- |
| 1 | Titular | Criou FIN-2 em A fazer. Nove arquivos. |
| 2 | Participante | Moveu FIN-2 para Em andamento. Nove arquivos. |
| 3 | Participante | Criou FIN-3 em A fazer. Dez arquivos. |
| 4 | Titular | Após retirar o acesso da participante, moveu FIN-3 para Em revisão. Dez arquivos. |

**Concessão e retirada.** Entre as duas primeiras ações, o titular saiu do UaiTatu. Com acesso padrão zerado e criação de repositórios desativada, convidamos a conta de teste como membro comum sem restaurar privilégios. O catálogo inicial estava vazio. Concedemos escrita direta só no repositório de treino. A participante abriu o quadro sem administração e sem botão de backup. Após a terceira ação, retiramos o acesso direto. O GitHub confirmou permissão `none` e vínculo ativo. **Atualizar do Git** e **Tentar de novo** recusaram a consulta na mesma sessão, sem cartões, histórico, criação ou nome do destino. Ao recarregar, a saudação continuou e o catálogo estava vazio.

**Limpeza e preservação.** A participante saiu do UaiTatu. Removemos o vínculo e restauramos as configurações originais após conferir o titular único e a ausência de convites. A API confirmou ausência de acesso residual, de convites e de colaboradores extras. O titular retomou o Kanban com administração e escrita. A releitura após o quarto commit mostrou três cartões. FIN-1 permaneceu em Concluído com o mesmo caminho, modo e conteúdo em todas as revisões. As duas criações estenderam o índice sem renumerar. Cada movimento trocou só o caminho do Markdown. A única branch permaneceu sem proteção e não surgiram tags. Encerramos a sessão local e o Compose, preservando o volume, o histórico e os cartões do ensaio. A contagem de marcadores pesquisados nos logs disponíveis foi zero.

**Limites e reprodução.** A prova real cobre operações sucessivas. O [teste do Chromium](front/tests/browser/kanban.test.mjs) usa dois perfis simultâneos com API fictícia. A [suíte do servidor](back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs) testa também o bloqueio de gravação com prova de outra sessão ou acesso retirado antes do commit. Após a revogação, a conta removida fez somente consultas. A [aula 17](docs/curso/17-escrita-dupla.md) e o [manual](docs/testes/escrita-dupla.md) distinguem releitura e repetição. Para novo ensaio, prepare outro laboratório autorizado com o estado da aula 16.

**Regressão em 18/12/2026.** Passaram 134 testes .NET, 40 testes no Chromium, 45 em Python, a verificação de tipos e a compilação do front. Também executamos separadamente os 27 casos de operações individuais, a escrita em dupla no Chromium e os cinco [testes do verificador](scripts/test_verificar_escrita_dupla.py). A releitura da revisão final com o verificador atualizado confirmou os quatro commits e os dez arquivos.

### Escrita no workspace restaurado

**Ensaio em 18/12/2026.** Após a [reconexão](#restauração-e-reconexão-no-github), com duas ativações persistidas e vagas pausadas, conferimos o bundle em memória e as referências dos dois repositórios privados. Ambos tinham duas branches, nenhuma tag, 31 commits e onze arquivos em `main`. A única coluna vazia era **A fazer**. A criação de um cartão fictício nessa coluna testa a escrita sem deslocar outros cartões. O movimento continua coberto no [ensaio anterior](#escrita-individual-com-a-conta-titular).

Pelo Chrome, a conta titular entrou com a UaiTatu Dev, selecionou o destino restaurado, criou uma tarefa, atualizou e voltou à origem apenas para leitura. A origem não exibia a criação. As dezenove revisões anteriores que cabiam na janela de vinte itens da cópia coincidiam com as primeiras dezenove da origem. Ao reabrir a cópia, havia uma única ocorrência do cartão.

| Conferência | Origem | Cópia restaurada |
| --- | --- | --- |
| Commits alcançáveis por branches e tags | 31 antes e depois | 31 antes e 32 depois |
| Arquivos na branch padrão | 11 antes e depois | Os 11 anteriores e um novo Markdown |
| Referências | Mesmas branches, revisões e indicadores de proteção | Apenas `main` avançou um commit, filho direto da revisão exportada |

A API do GitHub associou a autoria ao ID da conta titular. O [verificador](scripts/verificar_escrita.py) conferiu também a identificação privada na mensagem, o identificador do cartão, a posição, o título, o corpo e a preservação de caminhos, modos e conteúdo. Um novo clone da cópia passou por `git fsck --full`. A comparação independente da origem confirmou as branches e a árvore. A sessão foi encerrada, nenhum dos marcadores privados pesquisados apareceu nos logs e os contêineres foram desligados sem remover volumes.

**Reprodução.** O [manual para pessoas e agentes](docs/testes/escrita-restaurada.md) usa a opção `--original` em duas leituras. Ela exige uma cópia ainda igual à origem. O par deste ensaio já diverge por uma alteração autorizada. Preserve o backup inicial e o cartão criado. Uma nova exportação do destino será necessária para incluir o cartão em outra cópia. Não restaure o arquivo antigo por cima da versão atual.

**Regressão.** Passaram 114 casos .NET, incluindo os três de [reconexão](back/tests/UaiTatu.Tests/RestorationTests.cs), 22 testes de [interface](front/tests/browser/kanban.test.mjs), 16 em Python, a checagem TypeScript, a compilação e o teste HTTP do login. A [aula 12](docs/curso/12-escrita-restaurada.md) ensina a conferir o vínculo com cada repositório, a referência de escrita e a autoria. O ensaio real cobre o formato anterior, com um quadro sem índice, e uma única conta com acesso aos dois repositórios.

### Revogação de token e de acesso ao repositório

**Conta titular em 18/12/2026.** Com a UaiTatu Dev e o workspace privado ativo, o titular confirmou a permissão e abriu o Kanban no Chrome. Durante a primeira tentativa com Vite ocorreram duas falhas de consulta e a interface ocultou o conteúdo. O diagnóstico registrou uma conexão redefinida. A leitura passou com o front compilado. Não foi possível atribuir a falha ao Vite nem tratá-la como evidência de revogação.

Em um processo exclusivo, o [complemento opcional](compose.revogacao.yaml) recebeu HTTP 204 do GitHub ao invalidar apenas o token recém-emitido depois da primeira leitura. **Atualizar do Git** voltou à entrada, sem quadro e histórico. A sessão continuou encerrada após recarregar. Entrar outra vez permitiu abrir o mesmo quadro. O titular saiu e o contêiner de teste foi removido. Confirmamos a volta ao login comum sem o código auxiliar. A comparação das pontas e proteções das branches e da árvore de 11 arquivos não indicou alterações. A busca pelos marcadores privados selecionados nos logs da prova deu zero.

**Contas distintas na App pessoal em 18/12/2026.** A consulta inicial encontrou zero colaboradores adicionais e zero convites pendentes. A conta titular entrou na UaiTatu Dev, abriu o quadro e saiu do UaiTatu. Em outra conta real, confirmada no menu do GitHub, dois pedidos de autorização da mesma App privada chegaram à página 404 do GitHub. O erro ocorreu antes de uma sessão da participante no aplicativo. Esse resultado é compatível com a [restrição de autorização das Apps privadas](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/making-a-github-app-public-or-private). Não houve convite para o repositório pessoal. Confirmamos as mesmas referências, proteções e árvore completa de 11 arquivos, zero novos colaboradores e zero convites. Encerramos o Compose pessoal preservando o volume.

A tentativa pessoal não demonstra a [retirada da colaboração](docs/testes/revogacao.md#prova-b--retirar-o-acesso-de-uma-pessoa). O erro de autorização no GitHub, a recusa de leitura com sessão válida e a invalidação de sessão são situações distintas. O [teste de dois perfis](front/tests/browser/kanban.test.mjs) também cobre a consulta sem acesso antes da concessão e a atualização do catálogo sem novo login.

**Preparação da [prova com a organização](docs/testes/revogacao.md#prova-c--retirar-a-leitura-mantendo-a-participação-na-organização).** Em 18/12/2026, com autorização expressa, conferimos um laboratório com um único titular e um repositório privado. A API permitiu restringir a permissão padrão e a criação de repositórios. O convite de membro retornou 403 por falta de `admin:org` na CLI. Nenhum convite foi criado. Restauramos e conferimos os privilégios iniciais, membros, convites, referências e os oito arquivos. Na tentativa seguinte, repetimos a preparação e usamos o painel do GitHub com a conta administradora, sem ampliar os escopos da CLI. Esse 403 administrativo não é uma recusa do Kanban.

**Leitura e retirada real em organização em 18/12/2026.** Usamos duas contas autorizadas em sequência no mesmo perfil do Chrome. O titular abriu o quadro e saiu do UaiTatu. Com acesso padrão zerado e criação de repositórios desativada, a conta de teste aceitou o convite de membro comum sem equipe, autorizou a App privada da organização e viu o catálogo vazio. Após conceder apenas leitura no destino, confirmamos o papel no GitHub. A lista passou a mostrar o repositório, mas **Verificar permissões** indicou **Acesso não confirmado** em duas tentativas. Essa mensagem não identifica o código exato do provedor.

Após a [mudança na consulta](#consulta-de-instalações-e-permissões), reiniciamos a API com zero vagas e repetimos o login da conta de teste. A instalação tinha escrita em conteúdo. A conta viu **Somente leitura**, o mesmo cartão e nenhum controle de criação ou backup. Retiramos o acesso direto. O GitHub indicou permissão `none` e vínculo de membro ativo. Na mesma sessão, **Atualizar do Git** e **Tentar de novo** mostraram **Acesso não confirmado** sem nome do repositório, cartão ou histórico. Após recarregar, a saudação ainda identificava a participante e a lista de instalações estava vazia. A prova vale para a próxima operação, sem garantia de remoção instantânea em uma aba parada.

**Limpeza.** Saímos do UaiTatu, voltamos à conta titular do GitHub e removemos a participação temporária. Com apenas o titular e nenhum convite, restauramos a leitura padrão e a criação de repositórios. Conferimos os privilégios originais, ausência de colaboração adicional e de convites, instalação com seleção restrita, referências e árvore de oito arquivos iguais às iniciais. O titular reabriu o mesmo cartão com administração e escrita. Não houve gravação de dados nem geração de backup. Encerramos a sessão local, contamos zero ocorrências dos marcadores privados pesquisados nos logs disponíveis e desligamos o Compose sem excluir o volume. O ensaio preserva o consentimento OAuth e as contas conectadas no GitHub.

**Regressão da prova com a organização.** Em 18/12/2026 passaram 133 testes .NET, 39 no Chromium e 40 em Python, além da checagem TypeScript e do build do front. Repetimos separadamente os filtros das aulas [4](docs/curso/04-permissoes.md) e [8](docs/curso/08-revogacao.md), com 116 e 26 casos respectivamente, e os três casos de dois perfis no Chromium. O simulador agora cobre a retirada direta da leitura sem conceder escrita no intervalo. O servidor testa também papéis intermediários, divergências de identidade e respostas GraphQL parciais.

**Automação da primeira prova.** Passaram os 86 testes .NET, incluindo os 26 do filtro da [aula 8](docs/curso/08-revogacao.md), sete testes no Chromium, a verificação de tipos, o build e o teste HTTP de login. Os [casos da API](back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs) incluem perda de acesso entre leitura e entrega e antes da gravação. Os [perfis no Chromium](front/tests/browser/kanban.test.mjs) distinguem mudança de papel, retirada da colaboração e sessão inválida sem perder o acesso do titular. São simulações. Para reproduzir os testes externos e recuperar o ambiente, siga o [manual para pessoas e agentes](docs/testes/revogacao.md).

### Teste da branch de dados

**Resultado em 18/12/2026.** A consulta somente de leitura ao repositório privado de treinamento encontrou duas branches, ambas sem proteção indicada, inclusive a padrão. As consultas adicionais de proteção clássica, regras aplicáveis e conjuntos de regras devolveram 403 com indicação de limitação do plano. O 403 dessas rotas administrativas não foi usado para inferir o estado da branch. As pontas, os indicadores de proteção e a árvore com os 11 arquivos permaneceram iguais. Nenhum commit, PR, convite ou mudança de configuração foi feito nesse ensaio.

**Controle positivo.** O [manual da branch](docs/testes/branch-de-dados.md) reproduz a coleta pública sem autenticação de nome, sinal de proteção e revisão de `github/docs`. O leitor real do UaiTatu processou essa amostra com `protected=true` em um workspace fictício ativo. A leitura funcionou e uma edição recebeu 403 vazio sem envio de mutação. O restante da API externa foi simulado. A [prova integral em outro ambiente](#kanban-com-pr-obrigatório) confirmou a leitura com PR obrigatório. O bloqueio de automações depende da etapa 3.

**Correção verificada.** Antes da correção, uma recusa de movimento sem estado removia o quadro mesmo quando a leitura continuava permitida. Uma resposta perdida também deixava a posição sem conferência. Os dois casos falharam no Chromium. Agora, para movimentos individuais de cartão e coluna, `reconcileMove` remove a prévia e pede nova leitura, sem repetir a escrita. Em caso de proteção, confira a posição e o histórico no modo de leitura. Se houver dúvida sobre o commit, compare a revisão antes de agir. Uma troca de destino exige nova escolha pela conta. Sem leitura confirmada, os dados continuam ocultos. Após a retirada da proteção, use **Atualizar do Git**. A edição depende da escrita atual da pessoa e da App.

**Prova automatizada.** Passaram 96 casos .NET, dez deles também no filtro da [aula 9](docs/curso/09-branch-de-dados.md), a checagem TypeScript, a compilação e os onze [testes no Chromium](front/tests/browser/kanban.test.mjs). A cobertura inclui mudança de proteção antes da inicialização ou durante a gravação, recusa pelo provedor, resposta perdida, campo de proteção ausente, erros GraphQL mistos, arraste, teclado, histórico e retorno da escrita por papel. O teste de metadados passou também com a amostra pública. Use a [verificação da entrega](README.md#verificar-a-entrega) para repetir sem conta.

**Roteiro do beta**

O [cliente do GitHub](back/src/UaiTatu.Infrastructure/GitHubRepository.cs) já usa `createCommitOnBranch` com a revisão esperada. O [modo somente leitura para branches que exigem PR](DECISOES.md#gravação-direta-na-branch-do-workspace) é conservador no Kanban individual. Toda branch indicada como protegida fica em leitura, mesmo que algumas regras permitam a escrita. Use repositórios de teste e simule as restrições sem alterar as proteções de repositórios reais.

1. Com escrita autorizada, mova um cartão e confira o commit direto no repositório de dados. Verifique que nenhum PR foi aberto para mover o arquivo.
2. Simule a exigência de PR para a integração na branch de dados. Confira o aviso, a consulta ao quadro e ao histórico e o bloqueio de edição. Verifique que uma automação não registra um encerramento bem-sucedido se a gravação foi recusada.
3. Simule a recusa após soltar um cartão. Confira o retorno à posição confirmada. Teste separadamente a perda da resposta após um commit bem-sucedido e verifique se a releitura evita uma segunda gravação.
4. Com a gravação direta novamente disponível, confira se a edição retorna apenas para quem tem escrita. Repita com a exigência de PR limitada ao projeto de código e confirme que o workspace continua editável.

### Kanban com PR obrigatório

**Ensaio real em 18/12/2026.** Nos dois repositórios privados de treino, a branch padrão aparecia sem proteção e o GitHub respondeu 403 às consultas administrativas de regras por limitação do plano. Com autorização do titular, usamos um repositório público novo. O único commit de preparação continha um quadro sem índice, um cartão e um arquivo vazio para a segunda coluna. A regra clássica de `main` passou a exigir uma aprovação, inclusive de administradores, sem exceções de revisão, envio forçado ou exclusão da branch. A [conferência externa](scripts/verificar_pr_obrigatorio.py) usa o acesso administrativo da CLI para comprovar a exigência de revisão. O Kanban só precisa do sinal de proteção.

**Ativação e consulta.** A seleção da UaiTatu Dev manteve os dois privados e recebeu somente o novo destino. O projeto Compose `uaitatu-pr-login` usou uma vaga própria, separada de `uaitatu-login`. No Chrome, a conta titular tinha administração e escrita. A prévia indicou um quadro existente e leitura na branch protegida. O aceite de exposição pública liberou a confirmação. O Kanban abriu com **Somente leitura · Branch protegida**, sem criação ou movimento, com ações do quadro e edição desabilitadas. O cartão manteve a descrição formatada. O histórico exibiu o commit de preparação. **Atualizar do Git** preservou o aviso e a posição.

**Preservação e encerramento.** O backup baixado no Chrome passou na [comparação com um espelho independente](scripts/verificar_restauracao.py). Uma branch, nenhuma tag, um commit e três arquivos. Antes e depois, as referências, a árvore e os requisitos de revisão conferidos permaneceram iguais, sem PR aberto ou fechado. Os privados continuaram privados com onze e doze arquivos. A comparação da origem também preservou as pontas, os sinais de proteção e a árvore. Encerramos a sessão e o Compose mantendo o volume, o cadastro da instalação e a proteção. O [manual](docs/testes/pr-obrigatorio.md) ensina a retomar com vagas pausadas.

**Cobertura.** Não enviamos tentativa de gravação ao GitHub. Com provedor simulado, os [testes da API](back/tests/UaiTatu.Tests/BranchProtectionTests.cs) recusaram doze comandos com 403 sem corpo nos dois tipos de visibilidade. O [Chromium](front/tests/browser/kanban.test.mjs) cobriu ativação, leitura, atualização e retorno ao workspace editável em 1360 e 390 pixels. Passaram 116 testes .NET, doze também pelo filtro de proteção, 24 de interface, vinte em Python, checagem TypeScript, compilação e teste HTTP de login. A [aula 13](docs/curso/13-pr-obrigatorio.md) separa essa prova dos cenários de automação da etapa 3.

### Teste de numeração do workspace

A [suíte local](back/tests/UaiTatu.Tests/WorkspaceTests.cs) cobre concorrência, repetição do pedido, restauração e reserva após exclusão. O [ensaio local](#recuperação-do-workspace-numerado) verificou o primeiro passo no serviço C# e a continuidade da sequência. Repita o roteiro com sessões individuais, encerramento e automações quando disponíveis para a [numeração no beta](DECISOES.md#numeração-de-tarefas-em-um-workspace). Use uma cópia de teste do workspace `FIN` com dois quadros, duas sessões com escrita e último número atribuído igual a 321.

1. Partindo da mesma revisão, crie uma tarefa em cada quadro ao mesmo tempo. Confira `FIN-322` e `FIN-323`, em qualquer ordem. Inspecione os commits. Cada um deve registrar o cartão e o avanço do contador juntos. Simule uma resposta perdida e repita o mesmo pedido. O histórico deve mostrar apenas duas criações.
2. Encerre `FIN-323`, guarde a cópia completa do Git e restaure em um destino isolado, sem o estado do servidor original. A próxima criação deve receber `FIN-324`. Reabra `FIN-323` e confira que o número foi preservado.
3. Em outra cópia, edite diretamente dois cartões para atribuir o mesmo número. Simule um PR com essa referência. Confira que nenhum dos dois foi associado ou alterado. Compare o histórico, corrija a referência conflitante em novo commit no ambiente de teste e verifique que um novo PR identifica apenas o cartão correto.

### Teste de identificação nas mensagens de commit

A [prova real em repositório privado](#escrita-individual-com-a-conta-titular) cobre criação e movimento. A [prova em dupla](#escrita-em-dupla-na-organização) separa a conta que cria da conta que move. O [teste individual](#teste-do-kanban-individual) cobre por simulação a [identificação em ações manuais](DECISOES.md#identificação-de-quem-editou-o-cartão-no-histórico-do-git). O modo de chave compartilhada permanece separado e envia apenas o título do commit em [`GitHubRepository.cs`](back/src/UaiTatu.Infrastructure/GitHubRepository.cs). Use contas e cartões fictícios, com dados de teste distintos para quem edita e para quem é responsável pelo cartão.

1. Simule uma criação, edição e movimentação manual em um workspace privado. Confira a mensagem completa de cada commit, inclusive o corpo. Em uma cópia local atualizada do repositório de dados, use `git log -1 --format=%B` para consultar a última mensagem. O login deve corresponder a quem realizou a ação na sessão autenticada.
2. Repita em um workspace público sem página compartilhável. As mensagens devem indicar a ação sem acrescentar o login de quem a realizou. Em ambos os cenários, confira que o aplicativo não adicionou o e-mail pessoal.
3. Simule uma mudança de privado para público entre duas edições. Confira que a mensagem anterior permanece intacta e que a nova omite o login. Faça o mesmo com uma falha na consulta de visibilidade. Se as permissões de escrita também não puderem ser confirmadas, a gravação deve ser recusada.
4. Restaure um backup fictício e consulte as mensagens antigas para demonstrar que a identificação já gravada acompanha o histórico. Evite incluir mensagens de repositórios reais em diagnósticos ou aulas.

### Vínculos entre dados e código

**Etapa 3 em desenvolvimento em 18/12/2026.** No [modo individual](README.md#projetos-vinculados), a gestão do par exige a administração atual de pelo menos um lado. O login de dados identifica a pessoa. Em cada solicitação, o backend confirma a identidade e consulta a [permissão por repositório](https://docs.github.com/en/rest/collaborators/collaborators#get-repository-permissions-for-a-user) com o token da instalação correspondente. O [adaptador](back/src/UaiTatu.Infrastructure/LinkGitHub.cs) confere o Client ID da App, a seleção restrita e as permissões. Pede [tokens de instalação](https://docs.github.com/en/rest/apps/apps#create-an-installation-access-token-for-an-app) para um repositório por vez. O de código lê metadados. O de dados lê também o índice e as configurações na árvore da branch padrão. Os tokens de instalação não chegam ao front.

A [lista](docs/decisoes/0002-monorepo-dotnet.md#como-uma-ação-atravessa-a-aplicação) mostra o último estado registrado. **Revisar vínculo** consulta as condições atuais. O par requer workspace ativo com sigla, projeto distinto de outro workspace, mesmo titular, mesma visibilidade pública ou privada e instalações válidas em repositórios disponíveis. Confira os [bloqueios](DECISOES.md#registro-e-validação-dos-vínculos) e o [roteiro de teste](docs/testes/vinculos.md). Um recibo protegido por dez minutos vincula a revisão à sessão, ao lado administrado, à conexão, ao par e à revisão do Git. Recusa e revogação usam o recibo da linha, mesmo sem a outra App. Desconectar encerra todas as aprovações daquele workspace. Não há cache persistente de cartões no modo individual.

**Persistência e recuperação.** A primeira confirmação de dados cria [um arquivo por projeto](FORMATO.md#projetos-configurados) com a conta individual, escrita direta e `expectedHeadOid`. Uma branch protegida impede esse commit. A revisão exige arquivos regulares, árvore completa e respeita no conjunto de configuração e índice os limites de 500 arquivos, 256 KiB por arquivo e 4 MiB no total. Se o Git aceitar o commit e a resposta ou persistência local falhar, confira **Consultar configuração no Git** e a lista antes de pedir nova aprovação. Um arquivo válido existente é reaproveitado. Se faltar o arquivo de um vínculo ativo, revise o histórico e revogue o vínculo antes de solicitar outra configuração. Para uma falha temporária, aguarde e revise de novo.

O registro de admissões aceita o formato anterior sem vínculos. Ele serializa a confirmação final de uma única instância e troca o arquivo local atomicamente. Proteja também as cópias desse registro. Evite iniciar uma versão antiga sobre o mesmo volume, pois uma gravação pode perder os campos novos. Após restaurar um registro antigo do servidor, mantenha o processamento de eventos desligado e confira desconexões e revogações posteriores à cópia antes de retomar. Em uma restauração apenas do Git para outro destino, ative o novo workspace, compare os IDs e aprove cada par do zero.

**Diagnóstico.** `disabled` indica ausência da configuração opcional. Em 401, entre novamente. Para 403 ou 404 confira o lado, a conta, os nomes e IDs e as instalações. Em 409 repita a revisão. Em 422 confira formato e limites. Em 429 ou 503 aguarde, confira os dois cadastros e a leitura dos PEMs sem exibir os arquivos. A perda de uma integração impede verificar o par. Se a App de dados continuar disponível, o Kanban permanece independente da App de código.

**Prova local.** Os [testes de domínio e API](back/tests/UaiTatu.Tests/ProjectLinkTests.cs) cobrem as duas administrações, substituição de uma aprovação perdida, restrições dos repositórios, concorrência, sigla, proteção, recusa, revogação e reconexão. Os [testes com chaves descartáveis](back/tests/UaiTatu.Tests/LinkGitHubTests.cs) inspecionam as chamadas e o commit. A [aula 18](docs/curso/18-vinculos.md) inclui as provas no Chromium. A versão e o instante já têm regra no núcleo para rejeitar eventos antigos. O consumidor de eventos, os avisos automáticos, a edição de PRs e os movimentos por automação continuam pendentes.

**Regressão de 18/12/2026.** Passaram 147 testes .NET, 47 no Chromium e 45 em Python, a verificação de tipos, a compilação do front e o ensaio HTTP de login com configuração fictícia das duas Apps. O teste de confirmações simultâneas revelou que uma revisão antiga podia retornar 200 com aviso de bloqueio. A API passou a conferir o registro antes de interpretar a árvore já lida. Forçamos as duas leituras da mesma revisão e verificamos um commit, uma ativação e um conflito 409. Após a correção, os 12 casos do filtro da aula passaram em seis execuções consecutivas. Os dois testes do filtro de interface também passaram em separado. Nenhuma instalação real foi alterada.

### Ensaio real dos vínculos

**Verificado em 18/12/2026 com Chrome e API do GitHub.** Conferimos a ausência do cadastro na lista do titular e o 404 anterior à criação. Registramos a [UaiTatu Automations](https://github.com/apps/uaitatu-automations) com **Any account**, App ID `6284747`, página provisória do titular e slug `uaitatu-automations`. **Advanced** oferecia **Make private**. A consulta da App e a autenticação assinada confirmaram o ID, `contents: read`, `metadata: read`, `pull_requests: write` e nenhum evento. Mantivemos expiração de tokens ativa, sem webhook, Device Flow, OAuth na instalação ou callback da App de código.

**Recuperação da chave.** O navegador bloqueou o primeiro download depois da emissão. Com autorização específica do responsável, geramos a substituta, conferimos a impressão digital, validamos a assinatura no GitHub e revogamos a primeira. Restou uma única chave da Automations. O [manual de vínculos](docs/testes/vinculos.md#cadastro-e-chaves) ensina a repetir a conferência e evitar duplicatas.

| App | Instalação | Seleção confirmada |
| --- | --- | --- |
| UaiTatu Dev, App ID `6240253` | `193431124` | Cinco destinos anteriores mais o novo workspace. |
| UaiTatu Automations, App ID `6284747` | `194516653` | Somente o projeto de código fictício. |

**Isolamento por delegação.** Criamos dois repositórios privados pessoais de treinamento com README inicial. Usamos o projeto Compose `uaitatu-vinculo-real-181211` com volume próprio e uma vaga. Preservamos os arquivos de ambiente existentes. O PEM da Automations ficou fora do repositório, na pasta privada de configuração do UaiTatu. A API recebeu leitura sobre a chave nova e sobre uma cópia temporária em memória do PEM da Dev. Conferimos e removemos essa cópia após encerrar o Compose. A App pública de dados permaneceu fora do ensaio.

1. Ativamos o workspace FIN. O [verificador da ativação](scripts/verificar_criacao_guiada.py) confirmou um commit só para o índice e o README anterior intacto. Conferimos a mesma revisão na prévia do vínculo.
2. O titular aprovou pelo workspace. O painel do projeto mostrou a mesma referência pendente. Recusamos pelo projeto, solicitamos de novo pelo workspace e aprovamos pelo projeto. A revisão do workspace confirmou o vínculo ativo.
3. Desconectamos somente o novo workspace. A abertura do Kanban ficou indisponível. A reconexão dispensou nova vaga, manteve o ID configurado e mostrou as aprovações invalidadas. A aprovação conjunta reativou o par.
4. Revogamos pelo projeto, conferimos o estado revogado pelo workspace e reabrimos o Kanban vazio com leitura e escrita. Saímos do UaiTatu e encerramos os contêineres. As instalações selecionadas continuam disponíveis para novos ensaios. A revogação do par não desinstala as Apps.

O [verificador de vínculos](scripts/verificar_vinculos.py) confirmou a autoria pela conta individual, o pai do commit e a adição exclusiva do JSON de configuração. As verificações após recusa, aprovação e revogação mantiveram a mesma revisão. README, índice, branches e tags do projeto de código ficaram preservados. Para repetir sem criar outra configuração, retome o mesmo projeto e volume com zero novas vagas e siga o [procedimento de vínculos](README.md#projetos-vinculados). Para testar o primeiro commit, use outro par autorizado e uma base nova.

**Regressão.** Passaram 147 testes .NET, 48 de navegador, 50 em Python, verificação de tipos e compilação do front. Os três testes de interface de vínculos também passaram em separado. A [aula 19](docs/curso/19-duas-instalacoes.md) reproduz a prova local. A conta real administrava ambos os repositórios. A separação entre administradores distintos, as mudanças de titular e a perda de administração antes da aprovação continuam cobertas por simulação. O ensaio não processou eventos nem alterou PRs.

### Duas administrações e migração real

**18/12/2026, árvore local sobre `e84c7f0`.** [Roteiro com limpeza e prova pelo Git](docs/testes/vinculos.md#numeração-e-duas-contas-reais). O responsável autorizou dois novos repositórios privados fictícios em organização, instalações selecionadas e acesso temporário apenas ao projeto de código. O titular administrava ambos. Usamos uma instância Compose separada e um espelho antes da migração. As duas Apps estavam sem eventos.

1. Ativamos um quadro legado com um Markdown e um README. A prévia adiada manteve as referências iniciais. Após aprovação, o cartão mostrou `FIN-1`. A API confirmou um único pai e o titular como autor. Somente `quadros/workspace.json` foi adicionado, com versão 2, contador 1 e `entregas/exemplo` igual a 1. O campo extra permaneceu no mesmo blob.
2. O titular aprovou só pelo workspace. O [verificador](scripts/verificar_vinculos.py) comprovou um único commit adicional de configuração. Com acesso padrão zerado e criação de repositórios por membros suspensa, convidamos a conta de teste como membro sem herdar privilégios. A API mostrou Admin apenas no código e nenhum acesso aos dois repositórios de dados.
3. No mesmo Chrome, em sessões sucessivas, conferimos a referência opaca na lista, na revisão e na confirmação. O segundo administrador viu **Nome restrito à outra equipe**, sem o título ou o nome do workspace, e ativou pelo projeto. Depois da retirada do Admin, a mesma sessão recebeu **Acesso não confirmado** e a referência saiu da tela. Com o titular, o vínculo continuou ativo até a revogação explícita.
4. A API confirmou a volta a um titular, zero convites, permissão padrão de leitura e criação de repositórios por membros restaurada. A App do laboratório voltou ao único destino anterior. A confirmação de retirada da instalação de código travou no Chrome. Após verificar a instalação exata, a própria App concluiu a remoção pela API com 204. Restou somente a instalação original na organização. O repositório anterior conservou a ponta da main. O projeto novo manteve as referências e os dados novos conservaram os dois commits de teste. Preservamos ambos os privados e os volumes. Encerramos as sessões e o Compose de prova e descartamos apenas as cópias temporárias de credenciais.

A separação foi real no lado do código. A variante em que nenhum dos dois administra ambos os lados, a mudança de titular e a perda de administração antes da segunda aprovação ainda usam simulação. Não houve webhook nem edição real de PR.

### Processamento das entregas

**Entrega local de 18/12/2026.** Árvore de trabalho sobre `e84c7f0`, incluindo o monorepo ainda sem commit. O [manual para agentes e pessoas](docs/testes/automacoes.md) distingue a simulação da prova externa. A configuração usa os [dois cadastros](#ensaio-real-dos-vínculos) e o [complemento opcional](compose.automacoes.yaml). Sem esse complemento, a configuração de vínculos não inicia o consumidor. No contêiner, `UAITATU_WEBHOOK_SECRET_FILE` precisa apontar para um segredo separado dos PEMs e do segredo OAuth. Não o registre em logs.

1. A rota de eventos autentica o corpo bruto por HMAC SHA-256. A API limita requisições a 256 KiB. O processamento espera um minuto entre consultas à API do GitHub com JWT da App de código, ou mais em caso de [limite de consultas](#limite-de-consultas-do-github). Ele percorre até vinte páginas de cem entregas com cursor opaco, elimina sobreposição por ID, ordena as entregas, ignora reenvios e consulta detalhes somente de projetos com vínculos ativos. O recebimento HTTP por si só não altera cartões.
2. O diário `/data/beta/deliveries-v1.json` usa substituição atômica local e exige uma única instância. Proteja-o com o registro de admissões. Guarda posições de leitura, versões de vínculo, referências aceitas, hash da branch, estado de revisão, IDs técnicos, marcadores e revisões observadas. Não contém os textos dos cartões ou dos PRs. Ao iniciar sem diário, o consumidor considera apenas eventos futuros. A desconexão invalida a versão anterior. Não apague o diário para tentar repetir um evento.
3. A App de dados confirma a permissão da pessoa antes de procurar o cartão. A versão do vínculo e os dois repositórios devem continuar válidos. Para mover, a pessoa precisa de escrita. O consumidor verifica novamente a branch antes do commit com revisão esperada. Em uma branch protegida não grava sequer avisos. A App de código usa um token separado com escrita de PR em um único projeto. O Git de código fica intacto.
4. A revisão anterior ao merge é observada durante o processamento do PR. Com uma revisão diferente, o consumidor exige ancestralidade e o mesmo último commit sobre o caminho do cartão. Se faltar prova, um merge marcado exige confirmação. O arquivo [fluxo.json](FORMATO.md#regras-e-tarefas-encerradas) evita repetir o mesmo par de PR e tarefa depois de reabrir. A consulta de encerradas usa o índice resumido do quadro. Reabrir exige escrita e histórico Git completo.

**Painel e recuperação.** Em **Gerenciar vínculos → Consultar vínculos** de um workspace ativo, a administração vê o estado da instância e a hora da última tentativa concluída. Atualizar consulta o estado em memória. Após reiniciar, espere a primeira consulta. `ok` indica consulta concluída e não atesta uma escrita específica. Após três minutos sem confirmação de uma consulta antes bem-sucedida, a interface sinaliza atraso. Em limite 429 ou pausa, confira a disponibilidade das Apps, cotas e seleção antes de aguardar a nova tentativa. Na lacuna, confira a continuidade do diário. O serviço descarta o estado de versões inativas na próxima consulta íntegra. Os IDs de revisão e os marcadores retirados são técnicos e privados. Veja a [aula 24](docs/curso/24-recuperar-eventos.md).

**Falha e retorno.** Em erro transitório, a consulta seguinte tenta continuar a partir do diário. A falta de continuidade gera `DeliveryGapException` antes de aplicar o lote. O diário registra `LastDelivery` e `Verified` após leitura, atualizando a verificação pelo menos a cada hora em operação normal. Se a última entrega já tinha mais de dois dias na verificação completa e esta tem menos de um dia, admite-se sobreposição temporal com um minuto de margem ou fim comprovado da lista. Sem essa condição, o ID anterior é necessário após a primeira entrega. Uma página vazia com continuação, cursor repetido ou externo, relógio regressivo ou teto sem sobreposição interrompem o lote. Se ainda não houver ID e a última verificação tiver mais de dois dias, trate como lacuna. Pause os eventos, preserve os volumes e compare a última entrega processada, os PRs e os commits no ambiente autorizado. Não avance o cursor manualmente. Reconcilie tarefas pendentes manualmente. Se a origem do diário se perdeu, use um ambiente novo, revalide os dois lados e aprove um novo vínculo somente para eventos futuros. Para voltar ao modo manual, pare a instância e suba sem o complemento de automações. O Kanban e os históricos continuam disponíveis. Uma versão antiga que desconhece `fluxo.json` não deve gravar sobre esses dados.

**Limitações.** Após a prova simulada, validamos a [entrega real da App com uma conta](#automações-reais-de-branch-pr-e-merge). Ainda faltam a retenção do provedor e os limites no ambiente de entrega. O PATCH do PR e o commit de dados são independentes. Duas leituras antes do PATCH reduzem a janela de edição concorrente, mas não oferecem gravação condicional atômica do texto. Mudança de titular ou visibilidade impede efeitos quando detectada. A troca de origem é reconhecida na exclusão ou no próximo evento de PR aceito. A limpeza dos checkboxes antigos depende de um PR aberto e de uma leitura estável. A [prova de eventos](docs/testes/automacoes.md#diagnóstico-e-privacidade) cobre dispensa de revisão, troca de branch e diagnóstico local. A recuperação usa os IDs do GitHub como ordem e exige relógio sincronizado. O vínculo ativo de teste da etapa anterior segue revogado. Não foram cadastradas assinaturas nem feitas escritas reais nesta rodada.

**Regressão.** Passaram 187 testes .NET, 53 no Chromium, 53 em Python, verificação de tipos, build e o ensaio HTTP de entrada, redirecionamento, recusa e origem com configuração fictícia. As provas incluem perda de resposta após o PATCH e após o commit, comparação de histórico indisponível e preservação de extensões das regras. O verificador de escrita aceita tanto os cinco marcadores históricos quanto os seis dos quadros novos. Nenhuma vaga pública foi definida. O [guia público](front/public/formato.md) foi lido sem sessão no front compilado. A distribuição externa continua pendente.

**Regressão da continuação em 18/12/2026.** Passaram 201 testes .NET, 57 no Chromium e 54 em Python, tipagem e compilação do front, além da entrada, origem, recusa e redirecionamento no ensaio HTTP com credencial fictícia. A suíte cobre inclusive a migração seguida de encerramento, backup, restauração sem a origem e reabertura de `FIN-1` com o Markdown original. As [aulas 23](docs/curso/23-laboratorio.md), [24](docs/curso/24-recuperar-eventos.md) e [25](docs/curso/25-fila-ensaio.md) separam GitHub real, eventos simulados e medição local.

**Entrada local restrita.** Os [14 casos HTTP](docs/testes/ensaio-local.md#entrada-do-webhook-em-loopback) passaram com o Nginx fixado pelo digest, a API real em Docker e segredo fictício. A assinatura duplicada foi recusada. O proxy não encaminhou variantes do caminho nem expôs o Kanban. Não encontramos o segredo ou os marcadores de teste nos logs dos dois serviços. A resposta 202 coexistiu com o consumidor pausado por falta de PEM válido. Antes de usar uma versão nova do proxy, confira a origem da imagem, atualize o digest e repita essa prova. O teste não recebe eventos reais nem autoriza a publicação.

**HTTPS temporário em 18/12/2026.** O [ensaio opcional](docs/testes/ensaio-local.md#túnel-temporário-com-dados-fictícios) usou um Quick Tunnel até o Nginx descartável. O primeiro endereço ainda não resolvia pelo DNS local no prazo de 60 segundos. O [conector de teste](scripts/tunel_ficticio.py) agora aguarda ao menos 15 segundos desde o início da verificação antes da primeira consulta e repete a sondagem por até 90 segundos. Na repetição, passaram os 14 casos locais e os sete externos, inclusive a recusa de uma alteração de um byte. Os logs locais dos três serviços ficaram sem os marcadores procurados. Não temos acesso aos registros internos da Cloudflare. O conector parou e o Compose retirou contêineres, redes e volume da prova. Ao trocar a imagem do conector, confira o digest, o formato do anúncio do nome e a indicação de conexão registrada. Repita os [testes sem rede](scripts/test_tunel_ficticio.py) e o ensaio autorizado. Nenhuma App foi reconfigurada. Continuam pendentes as entregas reais e seus efeitos no GitHub.

### Entregas reais no laboratório público

**Verificado em 18/12/2026.** No [laboratório de PR obrigatório](#kanban-com-pr-obrigatório), o GitHub registrou duas entregas de um webhook de repositório com assinatura válida e HTTP 202. Recebemos o `ping` da criação e o `push` solicitado pelo [endpoint de teste](https://docs.github.com/en/rest/repos/webhooks#test-the-push-repository-webhook). Nenhum commit foi criado. Usamos o [manual de TLS local](docs/testes/tls-local.md), sem cadastrar domínio, contratar plano ou mudar a configuração da rede doméstica. A falta de redes automáticas livres no Docker exigiu especificar um bloco privado /28 sem sobreposição na rede interna descartável. Depois da prova, ampliamos a opção de rede para os demais modos do script. Validamos a divisão em duas redes /29 com `docker compose config` nos dois modos de túnel e repetimos os 14 casos locais sem exposição externa.

**Conferência do certificado.** O [cliente do laboratório](scripts/tls_local.py) espera a disponibilidade da conexão e verifica o certificado antes de enviar o corpo. A primeira conexão foi interrompida durante a negociação TLS. Outra tentativa foi corretamente interrompida porque comparamos o certificado final com o arquivo dos intermediários. A correção usa `certificate.pem` conforme o [armazenamento do cliente](https://github.com/anomalyco/opentunnel/blob/v0.7.0/crates/opentunnel/src/storage.rs). Passaram os 14 casos HTTP e os sete HTTPS com mensagens inventadas antes da prova com o GitHub. O certificado conferiu também após as entregas.

**Encerramento.** O [verificador](scripts/webhook_publico.py) confirmou mesmas referências, árvore, proteção de main e exigência de uma aprovação. A consulta independente confirmou zero webhooks no repositório e nenhuma assinatura de evento na UaiTatu Automations. A identidade do túnel foi excluída. Os logs do Compose não continham os marcadores procurados e as três listas do Docker ficaram sem recursos do ensaio. A prova não mede retenção de metadados do operador do domínio. As chaves das Apps ficaram fora do laboratório. A API recebeu mensagens reais com o consumidor pausado. O [ensaio de PR](#automações-reais-de-branch-pr-e-merge) usou outro ambiente e autorização própria.

### Automações reais de branch, PR e merge

**Ensaio de 18/12/2026.** O titular administrava os dois repositórios privados fictícios. A UaiTatu Dev gravou os dados. A UaiTatu Automations tinha uma instalação com um único projeto de código, leitura de conteúdo e metadados e escrita em PRs. Conferimos as permissões antes e depois. A [exceção temporária](DECISOES.md#exceção-para-eventos-do-par-privado-de-treinamento) valeu somente para esta execução. O [manual](docs/testes/eventos-reais.md) descreve as condições iniciais, as conferências e a recuperação.

**Ambiente.** Usamos os complementos de login, vínculos, automações e ingresso do Compose. Adaptamos a configuração temporária do [laboratório TLS](scripts/tls_local.py) para permitir ao back consultar o GitHub sem publicar sua porta. Somente o Nginx participava também da rede do conector OpenTunnel 0.7.0. O front ficou em loopback na porta 3001 e a entrada na 3082. Apenas o POST de eventos ficou acessível externamente. Limitamos o conector a uma hora e conferimos o certificado local e o externo. Passaram 14 casos HTTP e sete HTTPS com mensagens fictícias. A configuração temporária não altera o modo público do script.

**Ativação.** Sem webhook, as consultas de configuração e entregas da App retornaram 404. Cadastramos a URL com verificação TLS antes de selecionar eventos. O receptor recusou o primeiro ping sem assinatura com 401. Configuramos o segredo pela API da App e o reenvio assinado recebeu 202. Ativamos somente `create`, `delete`, `pull_request` e `pull_request_review`. Pelo Chrome, conferimos o vínculo ativo e o quadro novo com três tarefas. Fechamos a aba do Kanban durante as mudanças.

| Commit automático nos dados | O que disparou a mudança | Resultado observado |
| --- | --- | --- |
| 1 | Branch com FIN-1 | FIN-1 em **Em andamento**, atribuída ao titular. |
| 2 | PR rascunho com FIN-1 e FIN-2 | FIN-2 também em **Em andamento**. A App preservou a descrição e acrescentou uma caixa por tarefa, sem título ou link. |
| 3 | PR pronto para revisão | As duas tarefas em **Em revisão**. |
| 4 | Merge em main com apenas FIN-1 marcada | FIN-1 encerrada como concluída. FIN-2 voltou para **Em andamento** com a pergunta sobre encerramento. |

**Conferência independente.** Nove entregas do projeto receberam 202, incluindo duas edições do PR e um reenvio da abertura. Depois da marcação, o reenvio preservou as duas caixas e a revisão dos dados. A revisão do tipo `COMMENT` manteve as duas tarefas em revisão. O [verificador de leitura](scripts/verificar_eventos.py) conferiu seis estados do quadro. Comparamos também os quatro commits com o histórico de dados desde a terceira tarefa. FIN-3 permaneceu em **A fazer** com o conteúdo preservado, mesmo com a renumeração da posição dos vizinhos. Reabrimos o Kanban e conferimos a tarefa encerrada e o aviso pendente. Após verificar a integração, excluímos só a branch de treino. A entrega de exclusão não criou outro commit nos dados.

**Encerramento.** Preservamos o arquivo novo integrado em main, os históricos, os arquivos anteriores e o volume com o diário. Desmarcamos os quatro eventos e removemos a URL e o segredo temporários. Conferimos a tela do GitHub, a lista vazia de eventos da App e o retorno a 404 nas duas consultas. Revogamos o vínculo, encerramos a sessão do UaiTatu, excluímos a identidade do túnel, paramos o Compose sem remover volumes e descartamos as cópias temporárias das credenciais. As credenciais originais permaneceram intactas.

**Regressão e alcance.** Passaram 201 testes .NET, 58 no Chromium, 86 em Python, a verificação de tipos, o build do front e o login HTTP simulado. A [aula 28](docs/curso/28-automacoes-reais.md) inclui os [testes Python do verificador](scripts/test_verificar_eventos.py). O comentário do próprio titular não exercitou aprovação ou pedido de alterações por outra pessoa. Para essas variantes e para perda de acesso, falhas e outros destinos, siga os [cenários externos](docs/testes/automacoes.md#ensaio-externo-com-duas-apps).

### Revisões reais com duas contas

**Em 18/12/2026**, o titular criou FIN-4 no quadro da prova anterior e abriu um PR novo. A [autorização específica](DECISOES.md#revisão-temporária-em-duas-contas) permitiu convidar uma segunda conta de treino. O [manual](docs/testes/revisoes.md) cobre a preparação, os oito pontos de conferência, a limpeza e as condições de parada. A [aula 29](docs/curso/29-revisoes.md) explica a separação entre o parecer e a permissão.

**Isolamento.** Antes dos convites, conferimos as árvores, tags, acesso do titular e ausência de outros colaboradores, convites, assinantes externos, workflows e PRs abertos. A Automations atendia somente ao projeto selecionado. Conectamos o workspace existente em uma instância independente do Compose com um volume novo, sem outro consumidor ativo. O par estava revogado no ambiente anterior. O titular aprovou novamente os dois lados. Deixamos título e link desativados. No mesmo modelo de [TLS local](#automações-reais-de-branch-pr-e-merge), passaram os 14 casos HTTP e sete HTTPS. O primeiro ping sem assinatura recebeu 401. O reenvio assinado recebeu 202. Assinamos apenas `pull_request` e `pull_request_review`.

| Marco | Resultado conferido | Gravação automática nos dados |
| --- | --- | --- |
| Rascunho com FIN-4 na descrição | Em andamento, uma caixa desmarcada | 1ª |
| Pronto para revisão | Em revisão | 2ª |
| Primeiro pedido, sem acesso aos dados | Em revisão | Nenhuma |
| Escrita concedida à conta revisora | Mesmo SHA de dados antes do novo pedido | Nenhuma |
| Novo pedido sobre a mesma ponta | Em andamento | 3ª |
| Correção no arquivo fictício da branch | Em andamento, pedido vigente | Nenhuma |
| Aprovação da correção pela mesma conta | Aguardando merge | 4ª |
| Fechamento pelo titular sem merge | Em andamento, tarefa aberta | 5ª |

**Evidências.** O GitHub registrou 202 na abertura, edição automática da descrição, passagem para revisão, três pareceres, sincronização e fechamento. A primeira aceitação de convite redirecionou para 404, mas a API e a abertura do PR confirmaram o acesso ao código. O formulário do primeiro pedido mostrou falha de conexão. Conferimos o parecer já gravado e o consumo pelo diário antes de conceder escrita nos dados. O segundo pedido foi intencional, com outra permissão. Pelo Chrome, a releitura do Kanban confirmou as duas situações, a aprovação e o retorno após o fechamento.

**Preservação.** O commit de criação acrescentou o Markdown e atualizou o índice. O [verificador de leitura](scripts/verificar_revisoes.py) conferiu os três pareceres, o PR, oito revisões de dados coletadas e cinco commits automáticos. Uma comparação inicial por igualdade do arquivo inteiro falhou na passagem para revisão. O campo `order` de FIN-4 passou de 1 a 0 ao entrar numa coluna vazia. O verificador agora calcula a posição esperada e exige igualdade do restante, inclusive o corpo. Os arquivos anteriores permaneceram iguais após a criação, incluindo o aviso de FIN-2 e o registro de FIN-1. A main do código e as tags permaneceram intactas.

**Limpeza.** Retiramos os dois acessos e conferimos colaboradores e convites. Excluímos apenas a branch nova depois de validar a ponta e o PR fechado. O Chrome voltou ao titular. Revogamos o vínculo, encerramos a sessão do UaiTatu e removemos as assinaturas, URL e segredo. A API confirmou zero eventos, mesmas permissões e seleção, e 404 na configuração e nas entregas. Excluímos a identidade do túnel e encerramos o Compose preservando os volumes. Descartamos os arquivos temporários de segredo e conferimos os hashes das credenciais originais.

**Cobertura.** Passaram 204 testes .NET, 59 no Chromium, 93 em Python, TypeScript e build. Os [testes da integração](back/tests/UaiTatu.Tests/DeliveryTests.cs) cobrem também leitura, 404, aprovação sem escrita e nova consulta após mudança da permissão. O [Chromium isolado](front/tests/browser/kanban.test.mjs) testa a releitura sem duplicação nem movimento manual. A prova externa não retirou escrita durante um commit, não dispensou pareceres e não simulou múltiplos revisores simultâneos.

### Revogação durante o processamento de uma revisão

**Resultado real de 19/12/2026.** O titular e uma conta de treino reproduziram a [perda de escrita antes do commit](DECISOES.md#revogação-de-escrita-em-uma-entrega-pendente) em dois repositórios pessoais privados fictícios. O [roteiro para pessoas e agentes](docs/testes/revogacao-pr.md) registra os efeitos, a preparação, os critérios de parada e a limpeza. A [aula 30](docs/curso/30-revogacao-pr.md) reconstrói a falha sem precisar de contas.

**Preparação.** Usamos outra instância e volume do Compose, sem outro consumidor ativo. A UaiTatu Dev manteve o acesso aos dados. A UaiTatu Automations tinha só uma instalação, restrita ao projeto de código. Passaram 14 verificações HTTP e sete HTTPS, com certificado local e externo coincidentes. O ping sem assinatura recebeu 401 e o reenvio assinado recebeu 202. O GitHub registrou 202 nas cinco entregas do projeto, incluindo a edição automática da descrição.

1. A criação de FIN-5 acrescentou só o Markdown e a atualização do índice. O PR interno em rascunho moveu a tarefa para **Em andamento**. A passagem para revisão moveu para **Em revisão**. Conferimos a caixa desmarcada, a árvore e a revisão dos dados.
2. A segunda conta aceitou os dois convites. Com escrita confirmada em ambos os lados, pediu alterações. A [pausa de desenvolvimento](compose.teste-revogacao-pr.yaml) ocorreu depois do cálculo da alteração e da obtenção da referência de escrita, antes da comparação final. Conferimos a mesma entrega pendente, escrita ativa e a mesma ponta dos dados.
3. Retiramos a conta dos colaboradores dos dados, mantivemos sua escrita no código e liberamos a pausa. A comparação detectou a mudança. O painel mostrou processamento pausado e o diário preservou o cursor e a pendência com leitura e escrita desativadas. A última etapa persistida do PR ainda era `ready`.
4. A consulta seguinte concluiu a mesma entrega, registrou `changes` e retirou a pendência. A revisão, a árvore inteira dos dados e a descrição do PR eram idênticas às anteriores ao parecer. O Chrome confirmou FIN-5 em **Em revisão** nas duas releituras e o painel voltou a indicar consulta concluída.
5. Após a retirada do acesso ao código, o titular fechou o PR sem integrar. Esse evento autorizado gerou o terceiro commit automático, filho direto da revisão anterior ao parecer. FIN-5 voltou para **Em andamento** e continua aberta. A main do projeto de código, as tags e os arquivos anteriores do workspace permaneceram intactos.

**Falha corrigida.** Nos [testes de integração](back/tests/UaiTatu.Tests/DeliveryTests.cs), três casos falharam antes da correção. Uma permissão devolvida antes da nova consulta permitia um commit pelo pedido antigo. Em [AutomationGitHub](back/src/UaiTatu.Infrastructure/AutomationGitHub.cs), a divergência agora informa o acesso observado. O [DeliveryStore](back/src/UaiTatu.Infrastructure/DeliveryStore.cs) reduz os direitos no último registro salvo, sem persistir as alterações ainda em memória. O mesmo formato de diário continua válido. Não o apague nem altere permissões manualmente no arquivo. Se a consulta continuar pausada, confira o acesso das Apps, o disco e a [continuidade das entregas](#processamento-das-entregas).

**Verificação local.** Passaram 208 testes .NET, 59 no Chromium e 97 em Python, além da tipagem e do build do front. Repetimos os filtros da aula em separado com 20 casos de integração, dois de navegador e quatro do [verificador do diário](scripts/test_verificar_revogacao_pr.py). O verificador foi automatizado com exemplos fictícios após a prova real, que conferiu os campos diretamente no diário. Os hashes das credenciais originais e dos arquivos de versões das dependências permaneceram iguais.

**Limites.** A conta real permaneceu sem acesso aos dados na tentativa seguinte. A redução para leitura e a devolução antecipada da escrita foram simuladas. Uma revogação que ocorra depois da última verificação ou que o GitHub ainda não mostre na consulta fica fora desta prova. Um commit já aceito não é desfeito.

**Encerramento.** Confirmamos o titular no Chrome, zero convites ou colaboradores temporários e a remoção somente da branch criada. Revogamos o vínculo e encerramos a sessão local. Conferimos eventos vazios, URL e segredo ausentes, permissões e seleção originais e o retorno a 404 na configuração e nas entregas. A identidade do túnel foi excluída e a composição foi encerrada preservando volumes. As cópias temporárias em memória foram descartadas.

### Teste das duas GitHub Apps

O [ensaio real](#ensaio-real-dos-vínculos) conferiu as duas instalações e o ciclo do vínculo. A [prova com duas contas](#duas-administrações-e-migração-real) incluiu a retirada da instalação temporária após a revogação. As [gravações por eventos](#automações-reais-de-branch-pr-e-merge) passaram com o mesmo titular. Falta a perda de instalações durante o processamento real. Siga o [manual](docs/testes/vinculos.md) para reproduzir a parte disponível. A configuração de `TRAMA_GITHUB_APP_ID` e `TRAMA_GITHUB_APP_PRIVATE_KEY_FILE` atende apenas à integração do protótipo. Para o teste futuro, use dois repositórios privados fictícios, credenciais separadas e a opção [Only select repositories](https://docs.github.com/en/apps/using-github-apps/reviewing-and-modifying-installed-github-apps) em cada instalação.

1. Instale a **UaiTatu** apenas no repositório de dados. Confirme que o Kanban lê e grava cartões e que o projeto de código fica fora da instalação.
2. Instale a **UaiTatu Automations** apenas no projeto. Confira as permissões da instalação. Ela deve ter leitura de `Contents` e escrita em `Pull requests`. Verifique que um projeto sem vínculo não dispara alterações em cartões.
3. Vincule o projeto ao workspace e siga o [teste de PR e merge](BETA.md#como-validar-o-primeiro-beta). Confirme que a UaiTatu Automations edita a descrição do PR e que a UaiTatu grava o commit no repositório de dados. Verifique os autores e os repositórios de destino sem registrar segredos.
4. Remova o acesso da UaiTatu Automations ao projeto de teste. Novos eventos desse projeto devem deixar de alterar cartões. Confirme que o Kanban continua aceitando edições manuais.
5. Em um teste separado, retire o acesso da UaiTatu ao workspace mantendo a instalação de automações. Confira que o serviço bloqueia a leitura e a gravação privadas e não tenta usar a credencial da outra integração.

### Teste de aprovação do vínculo

Roteiro com [cobertura local dos vínculos](#vínculos-entre-dados-e-código) e execução por eventos ainda pendente para as [aprovações independentes](DECISOES.md#quem-autoriza-o-vínculo-com-um-projeto-de-código). Use dois repositórios privados fictícios da mesma organização, com as integrações instaladas. Ana administra apenas o repositório de dados e Bruno apenas o de código.

1. Ana solicita o vínculo. Registre a revisão após o commit de configuração. Antes de Bruno aprovar, simule a criação de uma branch, a abertura de um PR e um merge com uma tarefa marcada. Verifique que o vínculo está pendente, a revisão do workspace permanece a mesma e a descrição do PR fica intacta.
2. Tente confirmar o lado do projeto com uma conta que só tem escrita. O servidor deve recusar. Simule também uma recusa de Bruno e confirme que o vínculo permanece inativo.
3. Em um novo pedido, obtenha as duas aprovações. Abra outro PR elegível e confira a automação. Repita a confirmação e o evento para verificar que há apenas um vínculo e um checkbox por tarefa. Confira que as permissões individuais permanecem iguais.
4. Com uma conta que administra os dois repositórios, confirme ambos de uma vez. Tente vincular um segundo workspace ao mesmo projeto e confira que a autorização do primeiro não vale para o segundo.
5. Entre a primeira aprovação e a confirmação final, simule separadamente a perda do acesso administrativo de quem aprovou, uma transferência de titular, uma alteração de visibilidade e a remoção de uma integração. Nenhum desses casos deve ativar um vínculo que deixou de atender às condições do beta.

### Teste de troca de administradores

Roteiro com [cobertura local dos vínculos](#vínculos-entre-dados-e-código) e execução por eventos ainda pendente para a [continuidade do vínculo ativo](DECISOES.md#troca-de-administradores-após-a-ativação-do-vínculo). Comece com o vínculo já aprovado no [teste anterior](#teste-de-aprovação-do-vínculo). Use contas de teste e mantenha o titular, a visibilidade e as instalações inalterados.

1. Simule a saída de Bruno, que aprovou pelo projeto. Retire seu acesso ao projeto e confirme que uma sessão anterior não permite mais administrar o vínculo por esse lado. Verifique também que a nova administração pode consultá-lo sem repetir a aprovação.
2. Com outra conta autorizada a editar ambos os repositórios, abra um PR elegível. Confira a movimentação do cartão e o checkbox no PR sem usar as credenciais de Bruno. Repita a troca pelo lado do workspace.
3. Com um evento pendente, revogue o vínculo pela nova administração. Verifique que esse evento e os seguintes não alteram cartões nem PRs por esse vínculo. Confira o histórico e o funcionamento de outro vínculo válido.
4. Repita a revogação pelo outro lado em um cenário independente. Compare com a perda de acesso **antes** da ativação, que impede usar a aprovação pendente.

### Teste de desconexão voluntária

Roteiro com [cobertura local dos vínculos](#vínculos-entre-dados-e-código) e execução por eventos ainda pendente para a [reconexão sem aprovações antigas](DECISOES.md#aprovações-após-desconexão-voluntária-do-workspace). Use dois workspaces fictícios com siglas diferentes e um projeto de código vinculado a ambos.

1. No primeiro workspace, anote a revisão do Git e as configurações versionadas. Deixe um merge marcado pendente de processamento e um pedido de vínculo com outro projeto aprovado por apenas um lado.
2. Desconecte o primeiro workspace por ação explícita da administração. Confira o descarte do cache, a interrupção das automações e a invalidação das aprovações completas e parciais. Verifique que o segundo workspace continua processando eventos.
3. Reconecte o mesmo repositório. Compare a revisão e as configurações com as do início. Confira o uso manual do Kanban. Com apenas uma nova aprovação, confirme que um PR de teste não movimenta cartões nem recebe um checkbox por esse vínculo.
4. Aprove novamente pelos dois lados. Simule a entrega atrasada do merge antigo e de um evento ocorrido durante a desconexão. Nenhum deve alterar o quadro ou os PRs. Em seguida, abra um PR novo elegível e confira que a automação voltou a funcionar uma única vez.
5. Em outro ensaio, simule uma indisponibilidade temporária de comunicação sem desconectar o workspace. Confira que a falha, sozinha, não invalida as aprovações.

### Teste de titularidade dos repositórios

Roteiro com [cobertura local dos vínculos](#vínculos-entre-dados-e-código) e execução por eventos ainda pendente para a [restrição do primeiro beta](DECISOES.md#titular-dos-repositórios-vinculados-no-beta). Use dados fictícios e simule as mudanças de titular no ambiente de teste.

1. Verifique que dois workspaces da mesma organização, com siglas diferentes, conseguem vincular o mesmo projeto dessa organização. Repita o teste com repositórios de uma única conta pessoal.
2. Tente vincular repositórios de duas organizações diferentes e depois de uma conta pessoal e uma organização. Mesmo que a mesma pessoa administre ambos os lados, confirme que o servidor recusa o vínculo e mantém os cartões e PRs intactos.
3. Simule a transferência de um projeto para outro titular com um evento de merge ainda pendente. Verifique a suspensão do vínculo, o aviso no workspace e a ausência de alterações no cartão e no PR. Confira que os demais vínculos válidos continuam funcionando.

### Teste de visibilidade dos repositórios

Roteiro com [cobertura local dos vínculos](#vínculos-entre-dados-e-código) e execução por eventos ainda pendente para a [matriz de visibilidade do beta](DECISOES.md#visibilidade-dos-vínculos-no-beta). Simule as mudanças de visibilidade com dados fictícios, mantendo o mesmo titular e as permissões necessárias.

1. Verifique as quatro combinações. Autorize o vínculo entre dois repositórios privados e entre dois públicos. Recuse os dois vínculos de visibilidade diferente, mesmo se o PR mostrar apenas o identificador ou o cartão receber apenas uma mudança de status.
2. Para cada combinação permitida, simule uma mudança de visibilidade com um evento pendente. Mude apenas o projeto e, em outro ensaio, apenas o workspace. Confira a suspensão do vínculo, o aviso e a preservação do cartão e da descrição do PR.
3. No workspace público, confira se o evento privado deixou o cartão e o histórico sem alterações e se o aviso omite o nome do projeto, a branch, o autor e o link do PR. Confirme que a edição manual continua disponível para quem tem escrita.
4. Simule uma falha ao consultar a visibilidade. Confira que a automação aguarda a verificação e que outros vínculos válidos continuam funcionando.

### Teste de origem do PR

Roteiro de validação externa, com [cobertura parcial em Docker](#processamento-das-entregas), para a [exclusão de PRs de forks](DECISOES.md#automações-em-prs-de-forks). Simule um projeto vinculado, um fork e duas branches chamadas `tarefa/FIN-322`, uma em cada repositório. Use um cartão fictício com responsável definido, automações padrão e coluna sem proteção. Dê às contas de teste escrita no workspace para isolar o efeito da origem do PR.

1. Abra um PR em rascunho do fork para o projeto vinculado. Confira que o UaiTatu preserva a descrição original, sem acrescentar checkbox ou dados da tarefa. Compare o cartão e a revisão do workspace antes e depois. O autor do PR deve continuar fora da lista de colaboradores.
2. Mantenha o rascunho aberto. Abra um PR pronto para revisão entre branches do projeto vinculado. Confira o checkbox desmarcado e a passagem para **Em revisão**. Aprove esse PR e confira **Aguardando merge**. O rascunho externo não deve interferir em nenhuma das duas etapas.
3. No PR do fork, simule a inclusão manual do checkbox marcado, a saída do rascunho e o merge por quem pode editar o workspace. Repita o evento após uma falha simulada. Confira que o arquivo permanece no mesmo lugar, sem novo commit no workspace nem aviso de encerramento. A edição manual do cartão continua disponível.
4. Em cenário separado, omita o repositório de origem do evento e simule a impossibilidade de consultá-lo. O nome da branch e o destino, sozinhos, não autorizam alterações no PR ou no cartão.

### Teste de referências privadas em PRs

Roteiro de validação externa, com [cobertura parcial em Docker](#processamento-das-entregas), para a [leitura exigida na associação](DECISOES.md#quem-pode-associar-uma-tarefa-privada-a-um-pr). Use projetos e workspaces privados fictícios, vínculos ativos e PRs internos. Bruno edita o projeto de código e lê apenas o workspace `COM`. Ana pode editar o projeto e os dois workspaces.

1. Bruno introduz `FIN-322` na branch e, em outro ensaio, na descrição. Compare um cartão existente com um número inexistente. Em ambos os casos, o texto de Bruno permanece intacto. Confira que não aparece checkbox, título, link, comentário ou aviso sobre a referência, mesmo com a divulgação de título e link ativada. Verifique que o workspace não mudou.
2. Use `UaiTatu FIN-322 COM-120` na descrição. Apenas `COM-120` recebe checkbox. A leitura de Bruno em `COM` não permite mover o cartão. Simule também autoria indisponível, consulta de permissão inconclusiva e perda de acesso antes de uma nova indicação com o cartão ainda em cache. Nenhum desses casos deve criar uma associação privada.
3. Em um PR com `FIN-322` apenas no nome da branch criada por Bruno, Ana edita outro parágrafo. A referência continua ignorada. Ana acrescenta explicitamente `UaiTatu FIN-322` à descrição. Confira um checkbox desmarcado. Retire essa linha e confira que a referência da branch continua insuficiente.
4. Em outro PR sem associação válida, simule um checkbox incluído à mão e um merge feito por Ana. Confira que a tarefa não foi encerrada. Conceda leitura a Bruno e repita o evento antigo. Nenhum efeito retroativo deve ocorrer.

### Teste de permissão para movimentar cartões

A [revogação em uma entrega pendente](#revogação-durante-o-processamento-de-uma-revisão) cobriu a perda de escrita no decorrer da revisão. A [prova com duas contas reais](#revisões-reais-com-duas-contas) cobriu a etapa 3 abaixo sem acesso aos dados e depois com escrita, além da aprovação e do fechamento sem merge.

Roteiro de validação externa, com [cobertura parcial em Docker](#processamento-das-entregas), para a [decisão sobre movimentações antes do merge](DECISOES.md#permissão-para-movimentar-cartões-por-automação). Use um vínculo ativo, automações padrão e um cartão fictício em **A fazer** com Ana como responsável. Comece com a coluna sem proteção. Confira a pasta do arquivo Markdown na revisão confirmada depois de cada evento. Uma alteração de colaborador pode gerar um commit sem mudar o caminho.

1. Bruno tem escrita no projeto e apenas leitura no workspace. Ele cria a branch e abre um PR pronto para revisão. O cartão deve permanecer em **A fazer**. Com a regra de colaboração ativa, Bruno deve aparecer como colaborador.
2. Repita com outro cartão e uma conta com escrita nos dois repositórios. Confira **Em andamento** depois da criação da branch e **Em revisão** depois da abertura do PR.
3. Nesse segundo PR, simule um pedido de alterações feito por alguém sem escrita no workspace. Confira que o cartão permanece em **Em revisão**, mesmo que o autor do PR possa editar o quadro. Repita com um revisor autorizado e confira **Em andamento**.
4. Simule a perda da escrita entre dois eventos, uma conta desconhecida, um robô sem acesso e uma consulta de permissões indisponível. Nenhum desses eventos deve mover o cartão. Repita com uma conta autorizada em uma coluna protegida e confirme o mesmo bloqueio.
5. Use um projeto compartilhado por dois workspaces e uma branch que identifique uma tarefa em cada um. A conta só tem escrita no primeiro. Confira que apenas o cartão do primeiro muda de pasta.

### Teste da branch de destino do PR

Roteiro de validação externa, com [cobertura parcial em Docker](#processamento-das-entregas), para os [destinos que permitem encerrar tarefas](DECISOES.md#branches-de-destino-que-permitem-encerrar-tarefas). Use um projeto fictício com `main` como branch padrão, vínculo ativo, PRs internos e contas com escrita nos dois repositórios. Habilite as automações, sem proteções ou dependências que impeçam a conclusão.

1. Ao configurar o vínculo, confira que só `main` vem selecionada. Abra um PR de `tarefa/FIN-322` para `develop`, pronto para revisão. Confira o movimento para **Em revisão**, marque o checkbox e faça o merge. O cartão deve continuar aberto, com o arquivo no quadro e um aviso sobre `develop`.
2. Para a entrega final, simule um novo PR de `entrega/FIN-322` para `main`. Verifique que o checkbox começa desmarcado. Marque-o, faça o merge e confirme um único encerramento no histórico.
3. Com outra tarefa, abra um PR para `main` e mude o destino para `develop` antes do merge. Mesmo marcado, o cartão deve permanecer aberto. Autorize `develop` depois e repita a entrega do evento antigo. Confira que nenhuma conclusão foi registrada.
4. Vincule o mesmo projeto a outro workspace que permita apenas `main`. Em um novo PR de `fix/FIN-324-COM-120` para `develop`, marque as duas tarefas. Com escrita nos dois workspaces, confira que apenas `FIN-324`, do primeiro vínculo, foi concluída.
5. Simule um merge pendente para `develop` no primeiro vínculo. Retire a autorização dessa branch antes de recuperar o evento. A tarefa deve continuar aberta. Repita sem conseguir confirmar quais destinos estavam autorizados no momento do merge e confira que a tarefa aguarda revisão.

### Teste da lista de tarefas no PR

Roteiro de validação externa, com [cobertura parcial em Docker](#processamento-das-entregas), para a [identificação de tarefas em PRs de entrega](DECISOES.md#identificação-de-tarefas-em-prs-de-entrega). Use um projeto fictício vinculado ao workspace `FIN`, uma conta com escrita nos dois repositórios e cartões abertos sem bloqueios. Autorize apenas `main` para encerramentos. Comece cada cenário com os cartões abertos.

1. Abra um PR interno de `develop` para `main` com a linha `UaiTatu FIN-322 FIN-323` na descrição. Confira dois checkboxes inicialmente desmarcados, mesmo que a equipe tenha marcado tarefas nos PRs para `develop`. Marque apenas `FIN-322`, repita a entrega do evento e confira que o texto original e a seleção continuam intactos. Após o merge, só `FIN-322` deve constar como concluída no Git.
2. Em outro cenário, use a branch `fix/FIN-322` e a linha `UaiTatu FIN-322 FIN-323 FIN-323`. Confira dois checkboxes. Marque ambos e substitua a linha por `UaiTatu FIN-324`. A tarefa `FIN-322` deve continuar marcada por constar na branch, `FIN-323` deve sair da lista gerada e `FIN-324` deve aparecer desmarcada. Reintroduza `FIN-323` e confira que volta desmarcada.
3. Simule a remoção da única referência a uma tarefa imediatamente antes do merge, com o checkbox antigo ainda marcado. O cartão deve continuar aberto. Recolocar a referência depois do merge não deve concluir a tarefa.
4. Em um PR de `develop` para `main`, use apenas a frase `Ver também FIN-322` e exemplos da linha de identificação dentro de uma citação, de um bloco de código e de um comentário HTML. Confira que a descrição e o quadro permanecem intactos. Repita com a linha válida apenas em um comentário da conversa e, separadamente, na descrição de um [PR de fork](#teste-de-origem-do-pr).

### Teste de permissão no merge

Roteiro de validação externa, com [cobertura parcial em Docker](#processamento-das-entregas), para a [autorização do encerramento automático](DECISOES.md#permissão-para-encerrar-tarefas-por-merge). Use tarefas fictícias com o checkbox marcado, destino autorizado, automação ativa e encerramento permitido pela coluna e pelas dependências.

1. Faça um teste em que a conta que marcou o checkbox pode escrever no workspace, mas quem fez o merge só pode ler. O arquivo deve permanecer no quadro e o aviso deve aparecer uma única vez, mesmo após repetir o evento.
2. Repita com um robô sem acesso ao workspace e simule uma falha na verificação de permissão. Nos dois casos, confira que o cartão aguarda confirmação manual.
3. Retire a permissão de escrita de uma pessoa após ela abrir o aviso. Confira que o servidor rejeita a confirmação. Em seguida, confirme com uma conta autorizada e verifique que o histórico registra um único encerramento.
4. Com outra tarefa, faça o merge usando uma conta com escrita no workspace. Verifique o encerramento automático. Repita em uma coluna protegida e confira que a permissão sozinha não supera o bloqueio.

### Teste de merge recuperado após falha

**Prova real de 19/12/2026.** No [laboratório de recuperação](docs/testes/recuperacao-merge.md), o titular usou duas Apps separadas e apenas eventos de PR. A integração em `main`, as entregas, o Kanban e os commits foram reais. O [complemento de desenvolvimento](compose.teste-merge.yaml) simulou a indisponibilidade e a perda da resposta na fronteira do adaptador. Os 14 casos HTTP e os sete HTTPS passaram. O ping sem assinatura recebeu 401 e o assinado recebeu 202.

| Observação | Resultado nos dados |
| --- | --- |
| PR em rascunho, depois pronto com as duas caixas marcadas | Os dois cartões novos passaram de **A fazer** para **Em andamento** e **Em revisão**. O servidor guardou a revisão de referência. |
| Merge com falha após persistir a pendência | O cursor ficou antes da entrega. A ponta dos dados permaneceu igual. |
| Duas gravações humanas durante a pausa | Só o cartão do segundo quadro saiu de revisão e voltou. Mesmo conteúdo e caminho ao final, com outro último commit nesse caminho. |
| Serviço disponível e resposta perdida após a gravação | Uma única gravação automática concluiu a primeira tarefa e deixou a segunda aberta com um aviso de histórico. Cada fluxo guardou uma chave. A entrega continuou pendente. |
| Nova consulta automática | Pendência limpa, PR fechado no diário e mesma ponta dos dados. Não houve reenvio para provocar a retomada. |
| Reabertura da primeira tarefa e depois dispensa do aviso da segunda | Após cada ação, um reenvio do GitHub recebeu 202. O cursor global avançou, o último ID do vínculo permaneceu no original e a ponta dos dados não mudou com os reenvios. |

O [verificador de leitura](scripts/verificar_merge.py) confirmou cinco commits consecutivos desde a testemunha, com os dois Markdown originais de volta em revisão. Na comparação com o início do ensaio, os cinco registros anteriores do índice foram mantidos e só dois foram acrescentados. Os demais arquivos anteriores conservaram conteúdo e modo, inclusive o aviso e o encerramento do quadro antigo. O projeto de código manteve os arquivos anteriores e recebeu um arquivo fictício no merge. A branch nova foi removida após conferir os pais. Tags e acessos foram preservados. Revogamos o vínculo, encerramos a sessão local, removemos o webhook e a identidade do túnel e preservamos os volumes. A API confirmou a seleção original, as mesmas permissões e nenhum evento assinado.

**Limites.** A [aula 31](docs/curso/31-recuperacao-merge.md) separa o reprocessamento do original do descarte de reenvios sinalizados pelo GitHub. O ensaio externo cobre os passos 1 a 3 abaixo com intervalos reduzidos. Não houve queda real do GitHub, perda do volume ou interrupção além da retenção do provedor. As variantes dos passos 4 e 5 permanecem para ensaios externos independentes.

Roteiro de validação externa, com [cobertura parcial em Docker](#processamento-das-entregas), para a [decisão de recuperação](DECISOES.md#encerramento-por-merge-após-falha-temporária). Use um ambiente isolado, um vínculo ativo e duas tarefas fictícias em quadros diferentes do mesmo workspace. Habilite o encerramento nos dois quadros, escolha um destino autorizado e use uma conta com escrita no workspace. Simule a interrupção do processamento e a entrega posterior do evento.

1. Às 10h15, simule o merge de um PR com `FIN-322` e `FIN-323` marcadas. Guarde a revisão de dados correspondente para conferir o histórico. Durante a interrupção, deixe `FIN-322` intacta. Em dois commits de teste, mova `FIN-323` para outra coluna e devolva-a à original.
2. Às 11h, processe o evento recuperado. Confira no Git que apenas `FIN-322` foi concluída. O arquivo de `FIN-323` deve permanecer na coluna original, com um único pedido de confirmação no cartão. Verifique as duas movimentações no histórico.
3. Reabra `FIN-322` e repita a entrega. As duas tarefas devem permanecer abertas, sem novo commit nem aviso duplicado. Ignore o aviso de `FIN-323` e repita a entrega. O aviso dispensado deve continuar ausente.
4. Em execuções independentes com novas tarefas, edite a descrição durante a falha, simule histórico insuficiente ou grave uma edição entre a conferência e a tentativa de encerramento. Em cada caso, confira a preservação da versão mais recente e o pedido de confirmação. Valide a [permissão para confirmar](#teste-de-permissão-no-merge).
5. Repita com um cartão intacto e, separadamente, retire a escrita de quem fez o merge, proteja a coluna ou ative o bloqueio com uma dependência pendente. Nenhum caso permite conclusão automática. Com o vínculo revogado ou o [workspace desconectado voluntariamente](#teste-de-desconexão-voluntária), descarte o evento antigo sem pedir confirmação.

### Teste de reversão de uma entrega

Roteiro de validação externa, com [cobertura parcial em Docker](#processamento-das-entregas), para a [reabertura manual após reversão](DECISOES.md#reversão-de-uma-entrega-de-código). Simule um PR autorizado que conclua duas tarefas fictícias. Desfaça a entrega no projeto de código e confira que os dois cartões continuam em **Encerradas**. Reabra apenas o primeiro com uma conta com escrita. Confira o mesmo identificador e o arquivo restaurado na coluna escolhida. Repita o evento do merge original. Apenas o primeiro cartão deve permanecer aberto e a repetição não deve gerar commit.

**Resultado em 19/12/2026.** O [ensaio externo de reversão](docs/testes/reversao.md) usou duas Apps em um par pessoal privado de treino, com um titular, um quadro novo e somente eventos de PR. Os 14 casos HTTP e os sete HTTPS passaram. O primeiro ping sem assinatura recebeu 401 e o assinado recebeu 202.

| Etapa | Código | Workspace |
| --- | --- | --- |
| Entrega | Primeiro PR interno acrescentou um arquivo novo | Um commit concluiu duas tarefas, com a revisão de origem e uma chave por tarefa |
| Reversão | Segundo PR retirou somente esse arquivo e restaurou a árvore anterior ao primeiro merge | Mesma ponta depois do consumo da entrega e dois registros em **Encerradas** |
| Ação humana | Nenhuma alteração | O primeiro cartão voltou para **Em andamento** com mesmo ID, número e Markdown. A segunda conclusão permaneceu intacta |
| Reenvio do primeiro fechamento | Nenhuma alteração | Resposta 202, avanço do cursor global, mesmo estado do vínculo e mesma ponta de dados |

O [verificador de leitura](scripts/verificar_reversao.py) conferiu os pais dos merges, as árvores dos dois repositórios e a sequência exata de dois commits nos dados após a revisão do PR. O ensaio preservou os sete números anteriores. No Chrome, trocar a coluna do primeiro cartão manteve a seleção de **Em revisão** no segundo. Para distinguir os dois eventos de fechamento, confira o ID da entrega original, o PR e a branch em conjunto. Escolher apenas o fechamento mais recente selecionaria o PR inverso.

**Limpeza.** Removemos as duas branches após conferir os pais dos merges. O Git de código preservou o histórico e a árvore inicial. O Git de dados manteve os arquivos anteriores, com a adição dos dois números ao índice. Conferimos tags, acessos e seleção das Apps. Revogamos o vínculo e encerramos a sessão do laboratório. A API confirmou ausência de eventos assinados e de webhook. Descartamos a identidade temporária do túnel e as cópias de credenciais. Os volumes e as credenciais originais foram preservados.

**Alcance.** O [teste em Git local](back/tests/UaiTatu.Tests/WorkspaceTests.cs) executa `git revert -m 1`, verifica a recusa de uma revisão antiga e reaplica o evento de merge diretamente às duas referências. No GitHub, o segundo PR integrou a mudança inversa em um novo commit. O consumidor filtra reenvios sinalizados pelo provedor. O [Chromium](front/tests/browser/kanban.test.mjs) usa API simulada com ordem invertida dos cartões. A [aula 32](docs/curso/32-reversao.md) reproduz as três conferências. A prova cobre uma reversão integral sem outras edições simultâneas. O beta mantém a decisão de reabrir com a equipe.

## Como manter a documentação

Esta rotina vale durante o desenvolvimento e depois de cada lançamento. Atualize os documentos afetados junto com a mudança. Inclua correções, incidentes que alterem procedimentos, migrações e decisões revertidas. Use links para o registro completo em vez de manter várias versões da mesma explicação.

Quem faz a mudança atualiza e testa os textos relacionados. Quem revisa a entrega percorre o caminho do leitor afetado. Em trabalho individual, faça essa segunda leitura a partir do [índice por objetivo](docs/README.md), sem depender do contexto da conversa. A [decisão de documentação](docs/decisoes/0001-documentacao.md) explica o método e suas alternativas.

| Se mudou… | Atualize… |
| --- | --- |
| O comportamento esperado ou a razão de uma escolha | [Decisões](DECISOES.md), preservando o histórico. |
| O escopo ou a etapa de entrega de uma funcionalidade | [Plano do beta](BETA.md), com a decisão de origem, a etapa anterior e os testes aplicáveis. |
| A instalação, os comandos ou a configuração | [README](README.md), referência de configuração e, ao implementar, o [exemplo de ambiente](.env.example) sem segredos. |
| A implementação, o contrato dos dados ou a operação | Este guia, com limites, compatibilidade, verificação, recuperação e procedimento de migração quando necessário. |
| O formato do workspace ou do backup | A [especificação destinada ao público](FORMATO.md), com exemplos fictícios completos e instruções para recuperar os dados sem o serviço. |
| A experiência visual | A documentação de design vigente. Mantenha o [registro da fase CloudCo](DESIGN.md) identificado como histórico. |
| Um comportamento testável ou um procedimento de validação | Teste automatizado, inclusive da interface quando aplicável, e [manual](docs/testes/README.md) para cada parte que exija intervenção. Diferencie prova local, ensaio externo e pendências. |
| A forma de trabalhar dos agentes | [Instruções para agentes](AGENTS.md) e a [regra permanente](DECISOES.md#documentação-permanente). |
| Um conceito importante, fluxo ou limite técnico | [Explicação para estudo](docs/estudo/cartao.md) ou página específica com problema, termos, exemplo, falha e caminho no código. Vincule a página no [guia de leitura](docs/README.md). |
| Um passo necessário para construir ou ensinar o produto | [Etapa do curso](docs/curso/README.md#como-preservar-uma-aula), com estado inicial, resultado, evidência e forma de recuperação. |
| Um incidente, erro ou dado enviado ao atendimento | [Roteiro de suporte](docs/operacao/suporte.md), hipótese, reprodução fictícia, limite de acesso e teste da correção. Preserve a distinção entre causa confirmada e suspeita. |

### Registro de uma mudança

Use os campos aplicáveis no documento correspondente. Para uma decisão substituída, mantenha a versão anterior acessível e crie links nos dois sentidos.

- **Data, assunto e origem** — indique quem decidiu e se houve delegação.
- **Situação** — proposta, decidida ou substituída. Informe separadamente se a implementação está pendente, parcial ou disponível.
- **Motivo e consequências** — descreva o problema, a escolha, as alternativas relevantes e os efeitos para usuários e mantenedores.
- **Compatibilidade e recuperação** — explique o efeito nos dados existentes, permissões, configurações e como migrar ou voltar com segurança.
- **Verificação e referências** — registre o resultado esperado, os testes feitos, limitações e links para código, decisão anterior, versão, commit ou PR, quando disponíveis.

Antes de concluir, revise o diff e os arquivos novos. Confira se exemplos e comandos correspondem ao código, teste links e âncoras e verifique se nenhuma justificativa ou ressalva foi perdida. Se uma parte ficou sem validação, indique qual e por quê.

### Como verificar e preservar uma versão

1. **A cada mudança**, identifique a decisão, o comportamento entregue, a forma de testar e o material de ensino afetado. Confira os comandos na revisão correspondente. Para textos novos, verifique o caminho desde a raiz, inclusive os links de volta. Use `git status --short` junto de `git diff --check` e examine também arquivos ainda sem rastreamento.
2. **Ao alterar um procedimento**, execute-o desde as pré-condições declaradas, em uma cópia isolada. Confira o resultado por uma via independente, como ler o Git depois de uma ação na tela. Inclua o caminho de erro e a forma de retomar sem perder dados.
3. **Antes de um lançamento**, registre versão ou commit do aplicativo, formato dos dados, mudanças de configuração e permissões, caminho de atualização, critérios de interrupção e retorno a uma versão compatível. Para mudanças de dados, ensaie restauração e confira se o [guia de recuperação](FORMATO.md) funciona sem links privados. Preserve os guias dos formatos anteriores.
4. **Após incidente ou descoberta de uma instrução incorreta**, registre primeiro o sintoma e o impacto. Atualize o procedimento com a causa somente quando confirmada, acrescente uma reprodução fictícia e confira se a correção impede a repetição. Use os [ensaios de leitura sem ajuda](docs/decisoes/0001-documentacao.md#como-verificar-se-está-funcionando) para identificar passos que ainda dependem de conhecimento implícito.

Registre os resultados específicos junto da entrega ou do lançamento correspondente. Use a revisão **do código** para reproduzir o ambiente. Um hash de um workspace privado não deve aparecer em um relatório de atendimento.

### Evidências das práticas de estudo

Em 17/12/2026, os exemplos abaixo foram verificados em Linux com Git 2.53.0 e Node.js 26.13.1. O código usado corresponde à revisão `e84c7f0` do aplicativo, com os guias em preparação. As práticas usaram diretórios temporários e dados fictícios.

| Roteiro | Evidência local | Limite |
| --- | --- | --- |
| [Criação e recuperação](docs/curso/01-primeiro-cartao.md) com o [guia do formato](FORMATO.md#como-guardar-uma-cópia-com-o-histórico) | Dois commits, origem retirada do caminho, restauração a partir do espelho e mesma revisão final. O leitor do protótipo abriu a cópia restaurada com um cartão em `concluido`, título e texto preservados. | Exercício com Markdown simples, sem migração ou validação da publicação pública. |
| [Leitura antiga](docs/curso/02-concorrencia.md) | O armazenamento local aceitou o primeiro movimento, recusou o segundo e preservou ambas as posições esperadas. O Git registrou apenas a inicialização e a primeira movimentação. | Pedidos sequenciais com a mesma revisão. O teste não cobre sessão, navegador, GitHub nem os controles de atendimento do beta. |
| [Erro de identificação](docs/operacao/suporte.md#exemplo-de-diagnóstico-sem-conteúdo) | Com o mesmo nome de arquivo em duas colunas fictícias, `loadWorkspace` gerou um erro com o nome do arquivo e do quadro. Isso confirma o risco de pedir o texto bruto. | O teste observa a mensagem produzida pelo leitor. O envio de diagnósticos técnicos separados continua pendente. |

Os ensaios com estudantes e mantenedores sem conhecimento prévio do projeto continuam pendentes.
