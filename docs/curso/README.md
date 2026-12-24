# Curso — Construindo o UaiTatu do zero à produção

**Resultado final desejado.** Partindo de uma pasta vazia, a turma deverá construir e operar um Kanban em que uma equipe controla seus arquivos. Para concluir, cada estudante terá de provar que consegue recuperar as tarefas sem o site, lidar com duas gravações concorrentes e investigar uma falha sem acessar dados do cliente.

**Estado em 24/12/2026.** Há 44 aulas práticas com exercícios locais e provas externas identificadas. A primeira constrói os dados do zero. A segunda investiga um mecanismo do protótipo que será construído na etapa 5. A terceira aborda a entrada individual da etapa 7 com um provedor simulado e uma [prática opcional com GitHub](03-login-github.md#prática-opcional-com-github). A quarta verifica a identidade e o papel da conta por repositório com `viewerPermission`. A quinta ensina a primeira ativação com dados fictícios. A sexta aborda a autorização por operação e o isolamento entre workspaces. A sétima testa a interface e compara as revisões do Git. A oitava compara a revogação em dois perfis simulados com a retirada de leitura entre contas reais em uma organização. A nona testa uma mudança de proteção durante o arraste. A décima recupera o histórico sem a origem e testa a perda de administração durante o backup. A décima primeira confere o destino e a reconexão com vaga própria. A décima segunda verifica uma gravação na cópia e a preservação da origem. A décima terceira confere a leitura desde a ativação de um workspace com PR obrigatório. A décima quarta une identidade, temas, movimento e acessibilidade. A décima quinta compara os históricos da criação guiada em destino vazio e com README e verifica a reabertura com novas vagas pausadas. A décima sexta acompanha a primeira escrita numerada em organização e confere autoria, arquivos e índice. A décima sétima acompanha duas contas que movem o cartão uma da outra e verifica o acesso após a revogação. A décima oitava testa a aprovação dos dois lados de um vínculo. A décima nona verifica o commit e compara as duas instalações. As aulas 20 a 22 cobrem indicação privada, recuperação do merge e medição local. As aulas 23 a 25 tratam da separação das aprovações no GitHub, de lacunas e revisões, da fila pessoal e do ensaio compilado. A aula 26 mostra como testar uma entrada HTTPS temporária com mensagens fictícias. A aula 27 verifica o certificado no computador e acompanha a entrega assinada pelo GitHub. A aula 28 segue as mudanças no quadro desde a branch até o merge de um PR real. A aula 29 compara dois pareceres da mesma conta antes e depois de receber escrita. A aula 30 explica a perda de permissão enquanto o servidor prepara o commit. A aula 31 compara o diário e o Git antes e depois de uma resposta perdida. A aula 32 desfaz uma entrega de código e recupera apenas a tarefa escolhida pela equipe. A aula 33 mede a carga local e explica o custo das consultas ao GitHub. A aula 34 reduz os downloads repetidos sem dispensar a consulta de permissões. A aula 35 prepara um servidor privado com HTTPS e mede chamadas e franquias reais. A aula 36 transfere o estado entre volumes e acompanha um merge interrompido. A aula 37 prepara a VPS e recupera o banco após uma interrupção. A aula 38 configura quadros e copia cartões. A aula 39 separa os testes públicos do laboratório privado. As aulas 40 a 42 abordam a seleção de testes, a medição de desempenho e o planejamento da franquia do GitHub Actions. A aula 43 simula a hospedagem no Railway sem publicar o site. A aula 44 distingue a saúde do processo da prontidão para atender usuários. As outras etapas são um plano de ensino. A versão para produção, a publicação do curso e a validação com alunos estão pendentes.

## Por onde começar hoje

1. Se Git ainda for novidade, leia [onde estão os dados](../estudo/cartao.md#onde-estão-os-dados). Faça a [aula 1 — Construir um quadro com Git e Markdown](01-primeiro-cartao.md). Você só precisa do terminal e do Git.
2. Depois de entender revisão, arquivo e coluna, leia [como o protótipo salva](../estudo/cartao.md#como-o-protótipo-salva). Com o código e as dependências disponíveis, faça a [aula 2 — Duas pessoas, uma revisão antiga](02-concorrencia.md). O exemplo usa C# e xUnit dentro do Docker e mostra como ler um teste. O [experimento original em JavaScript](02-concorrencia-legado.md) continua disponível para comparação histórica.
3. Para distinguir identidade e acesso a um repositório, faça a [aula 3 — Quem entrou no UaiTatu?](03-login-github.md).
4. Para descobrir o que a pessoa e a instalação podem fazer juntas, faça a [aula 4 — Quem pode escrever neste repositório?](04-permissoes.md).
5. Para conectar um workspace sem reinicializar os dados, faça a [aula 5 — Quem pode ativar um workspace?](05-ativacao.md).
6. Para testar permissões em dois destinos, faça a [aula 6 — Kanban individual](06-kanban-individual.md).
7. Para comprovar a escrita sem duplicar o cartão, faça a [aula 7 — Escrita individual](07-escrita-individual.md).
8. Para testar duas pessoas no mesmo quadro, faça a [aula 8 — Revogação individual](08-revogacao.md).
9. Para recuperar a posição do cartão após uma recusa ou uma resposta perdida, faça a [aula 9 — Proteção da branch de dados](09-branch-de-dados.md).
10. Para controlar o download e recuperar os arquivos sem a origem, faça a [aula 10 — Backup administrativo](10-backup.md).
11. Para conferir o espelho e a nova vaga, faça a [aula 11 — Restauração e reconexão](11-restauracao.md).
12. Para testar uma gravação somente na cópia, faça a [aula 12 — Escrita após restauração](12-escrita-restaurada.md).
13. Para explicar por que quem administra pode baixar o backup e ainda assim não pode editar, faça a [aula 13 — PR obrigatório](13-pr-obrigatorio.md).
14. Para acompanhar a montagem do tatu e testar a interface, faça a [aula 14 — Temas, movimento e acessibilidade](14-interface.md).
15. Para orientar a criação de um repositório sem ampliar as permissões da App, faça a [aula 15 — Criação guiada](15-criacao-guiada.md) e diferencie [titularidade e administração](15-criacao-guiada.md#prática--titular-e-administração).
16. Para provar que o primeiro cartão conserva número e conteúdo ao mudar de coluna, faça a [aula 16 — Escrita na organização](16-escrita-organizacao.md).
17. Para distinguir quem criou de quem moveu o cartão, faça a [aula 17 — Escrita em dupla](17-escrita-dupla.md).
18. Para ligar dados e código com administrações independentes, faça a [aula 18 — Vínculos](18-vinculos.md).
19. Para conferir o histórico após o ciclo de aprovações, faça a [aula 19 — Duas instalações](19-duas-instalacoes.md).
20. Para separar autoria e permissão, faça a [aula 20 — Referências no PR](20-eventos.md).
21. Para recuperar o merge e reabrir o cartão, faça a [aula 21 — Encerramento](21-encerramento.md).
22. Para medir capacidade e testar a fila pausada, faça a [aula 22 — Vagas e suporte](22-capacidade.md).
23. Para comprovar a migração e a separação das contas, faça a [aula 23 — Laboratório privado](23-laboratorio.md).
24. Para recuperar uma janela de eventos e conferir a privacidade dos PRs, faça a [aula 24 — Retomada](24-recuperar-eventos.md).
25. Para reservar uma vaga antes de instalar e testar as imagens compiladas, faça a [aula 25 — Fila e capacidade](25-fila-ensaio.md).
26. Para acompanhar uma mensagem assinada até a API, faça a [aula 26 — Túnel temporário e HTTPS](26-tunel.md).
27. Para conferir o envio do GitHub sem criar commits, faça a [aula 27 — HTTPS com certificado local](27-https-local.md).
28. Para descobrir por que só uma das duas tarefas do PR foi encerrada, faça a [aula 28 — Da branch ao cartão encerrado](28-automacoes-reais.md).
29. Para investigar um pedido de alterações que não moveu a tarefa, faça a [aula 29 — Quem pode mover o cartão ao revisar um PR?](29-revisoes.md).
30. Para testar o que acontece quando a escrita é retirada durante uma automação, faça a [aula 30 — A permissão mudou antes do commit](30-revogacao-pr.md).
31. Para distinguir uma entrega pendente de um commit já aceito, faça a [aula 31 — O Git gravou, mas a resposta se perdeu](31-recuperacao-merge.md).
32. Para acompanhar uma reversão sem perder as decisões do quadro, faça a [aula 32 — O código voltou. Qual tarefa deve voltar?](32-reversao.md).
33. Para avaliar a abertura do primeiro grupo, faça a [aula 33 — Quantas vagas cabem no beta?](33-capacidade-beta.md).
34. Para reaproveitar os arquivos da revisão e testar a revogação, faça a [aula 34 — O que podemos ler uma vez só?](34-leituras-repetidas.md).
35. Para medir HTTPS e separar chamadas de saldos, faça a [aula 35 — Quanto custa atualizar o quadro?](35-hospedagem.md).
36. Para planejar a transferência da instância, faça a [aula 36 — O servidor mudou no meio do merge](36-mudanca-servidor.md).
37. Para estudar a instalação anterior em VPS e recuperar o estado do servidor, faça a [aula 37 — O que sobrevive ao desligamento?](37-vps.md).
38. Para combinar tarefas e tabelas e separar os dados da cópia, faça a [aula 38 — Como copiar um quadro sem misturar os dados?](38-quadros.md).
39. Para ler a execução pública dos testes sem expor os dados, faça a [aula 39 — O que o GitHub Actions precisa conhecer?](39-publicacao-codigo.md).
40. Para economizar minutos sem perder mudanças de envios cancelados, faça a [aula 40 — Um README precisa abrir o Chromium?](40-actions.md).
41. Para medir a duração dos testes e descobrir se algum ficou de fora, faça a [aula 41 — A suíte ficou mais rápida ou perdeu um teste?](41-tempo-da-suite.md).
42. Para planejar a franquia e entender o que fica no cache, faça a [aula 42 — Quantas suítes cabem no mês?](42-franquia-actions.md).
43. Para simular a rede privada e recuperar a aplicação, faça a [aula 43 — A página abriu. O quadro está disponível?](43-railway.md).
44. Para diagnosticar uma dependência indisponível, faça a [aula 44 — O banco caiu. Quem deve reiniciar?](44-saude.md).

Para treinar atendimento sem código, simule o [caso do cartão que voltou à origem](../operacao/suporte.md). Uma pessoa representa o cliente e outra investiga usando apenas o relato.

## Sequência para construir o produto

Cada etapa parte da entrega anterior. O instrutor deve guardar o ponto de partida, uma solução de referência e uma variação do problema. A ordem é pedagógica. A autoridade sobre o que pertence à primeira entrega continua no [plano do beta](../../BETA.md).

| Etapa | O que construir e por quê | Prova para avançar |
| --- | --- | --- |
| 1. Domínio e Git | Desenhar o quadro de uma equipe e representá-lo em uma pasta vazia. Distinguir código, dados e projeto vinculado. | Criar dois commits, localizar o cartão em ambos e recuperar o histórico em outro diretório. [Aula 1](01-primeiro-cartao.md). |
| 2. Aplicativo mínimo | Criar [o monorepo](../decisoes/0002-monorepo-dotnet.md), começar com um GET de saúde em ASP.NET Core, renderizar uma tela com TanStack Start e Solid e conectar os dois pelo Compose. | Outra pessoa instala a partir das versões registradas, inicia o servidor local e explica qual código chega ao navegador. |
| 3. Leitura e escrita | Construir em C# o leitor de Markdown e YAML e o modelo de quadro, coluna e cartão a partir do [formato](../../FORMATO.md). | Ler o cartão da etapa 1. Testar arquivo incompleto, ID repetido e cabeçalho desconhecido. Identificar qualquer perda antes de substituir o original. |
| 4. Kanban acessível | Estudar [cores e movimento na aula 14](14-interface.md). Renderizar o quadro, editar descrição e detalhes, trocar temas e mover um cartão por teclado e por arraste. | Completar o fluxo sem mouse, conferir foco, legibilidade e informação além da cor. Verificar cancelamento sem commit. |
| 5. Persistência e concorrência | Implementar as interfaces do núcleo em C#, gravar o movimento no Git local, atualizar a tela antes da resposta e reconciliar erros. | Demonstrar uma movimentação e uma tentativa com revisão antiga. Explicar por que apenas uma entrou no Git. [Aula 2](02-concorrencia.md). |
| 6. GitHub como origem | Implementar leitura, escrita e comparação de revisões em um repositório de treinamento. | Partir da [instalação privada de teste](../../MANUTENCAO.md#conferência-dos-cadastros-no-github), seguir a autenticação em [InstallationSession](../../back/src/UaiTatu.Infrastructure/GitHubRepository.cs) e comparar a revisão lida com a da branch no GitHub. Explicar por que mudar o nome preserva o acesso pelo ID e pelo PEM. Reproduzir o [ensaio de movimentação](../../MANUTENCAO.md#ensaio-de-movimentação-no-github) em uma branch de treinamento. Explicar por que o hash do commit muda mesmo quando o hash do arquivo permanece igual. Simular recusa de escrita e resultado incerto sem duplicar a ação. |
| 7. Pessoas e workspaces | Construir o [login individual](03-login-github.md), validar a conta, [conferir permissões](04-permissoes.md), [guiar a criação](15-criacao-guiada.md) e [ativar o workspace](05-ativacao.md). Aplicar a [autorização por operação no Kanban](06-kanban-individual.md) e [verificar a escrita pelo navegador e pelo Git](07-escrita-individual.md). Comparar com a [escrita numerada em organização](16-escrita-organizacao.md) e a [escrita em dupla](17-escrita-dupla.md). [Testar a revogação](08-revogacao.md), [a proteção da branch de dados](09-branch-de-dados.md), [a leitura com PR obrigatório](13-pr-obrigatorio.md) e os limites de cache. | Demonstrar que uma pessoa com escrita pode editar após a [ativação por quem administra o repositório](../../MANUTENCAO.md#teste-da-primeira-ativação), mas não pode ativá-lo sozinha. Comparar as [mensagens de commit em workspaces privados e públicos](../../MANUTENCAO.md#teste-de-identificação-nas-mensagens-de-commit). Diferenciar leitura e escrita, revogar acesso e demonstrar que nenhum dado privado volta do cache. |
| 8. Automações | [Vincular um projeto de código](18-vinculos.md), [verificar as instalações](19-duas-instalacoes.md), [receber eventos](20-eventos.md) e [associar o checkbox ao encerramento](21-encerramento.md). | Demonstrar que as automações começam após a [aprovação dos dois lados](../../MANUTENCAO.md#teste-de-aprovação-do-vínculo), continuam após a [troca de administradores](../../MANUTENCAO.md#teste-de-troca-de-administradores) e param com a revogação do vínculo. [Reconectar o workspace](../../MANUTENCAO.md#teste-de-desconexão-voluntária) e mostrar que recuperar configurações não restaura autorizações. Conferir no Git por que [um colaborador pode aparecer no cartão sem movê-lo](../../MANUTENCAO.md#teste-de-permissão-para-movimentar-cartões). Repetir um evento, testar merge sem permissão e encerrar apenas a tarefa elegível uma única vez. |
| 9. Portabilidade | Construir o [backup administrativo](10-backup.md). Diferenciar a [permissão para exportar pelo site](../../MANUTENCAO.md#teste-de-acesso-ao-backup) do acesso ao Git. [Restaurar com Git em um repositório vazio](../../FORMATO.md#como-enviar-o-histórico-a-um-novo-repositório), [reconectar o workspace](11-restauracao.md), [validar uma gravação só na cópia](12-escrita-restaurada.md) e exigir aprovação para converter seu formato. | Demonstrar que uma conta com leitura pode copiar os dados pelo Git sem receber o backup pelo UaiTatu. Recuperar sem acesso à origem, comparar branches, tags e versões de um cartão, editar pelo Git enquanto [aguarda a vaga do destino](../../DECISOES.md#vaga-do-beta-após-perda-de-acesso-à-origem), interromper o envio a um destino ocupado e preservar edições posteriores ao reverter uma conversão. |
| 10. Operação e suporte | [Medir a capacidade](22-capacidade.md), [avaliar vagas](33-capacidade-beta.md), [reduzir downloads](34-leituras-repetidas.md), [testar a hospedagem](35-hospedagem.md), [ensaiar a mudança de servidor](36-mudanca-servidor.md), [transportar o banco](37-vps.md), [ensaiar o Railway](43-railway.md), [diagnosticar uma falha](44-saude.md), detectar falhas, limitar consumo e preservar privacidade. | [Recuperar um merge após uma falha](../../MANUTENCAO.md#teste-de-merge-recuperado-após-falha) e explicar pelo histórico por que só uma das duas tarefas marcadas foi concluída. Resolver um incidente fictício com o [roteiro de atendimento](../operacao/suporte.md) e demonstrar ausência de conteúdo nos diagnósticos. |
| 11. Produção | Preparar implantação reproduzível, ambiente de ensaio, configuração, monitoramento, liberação gradual e retorno à versão anterior. | Partir de ambiente limpo, publicar em ambiente de ensaio, simular falha, voltar à versão compatível e conferir os dados. Registrar os critérios ainda pendentes para a produção real. |

### Prática da etapa 5 — recuperar a sequência sem o servidor

Depois da aula 2, imagine que o último cartão saiu do quadro. Como provar qual número vem a seguir? Antes de executar o [ensaio em Docker](../../MANUTENCAO.md#recuperação-do-workspace-numerado), preveja o resultado de duas criações a partir de `FIN-321`, de uma repetição após restaurar o Git e de um pedido novo.

1. Parta de [BetaFiles](../../back/tests/UaiTatu.Tests/WorkspaceTests.cs). Acrescente ao quadro Markdown o índice de [versão 2](../../FORMATO.md#como-localizar-o-número-de-uma-tarefa). Em [Numbering](../../back/src/UaiTatu.Core/Numbering.cs), reserve números por quadro e ID de cartão. Em [WorkspaceFiles](../../back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs), exija os quatro campos do índice e preserve as extensões ao gravar.
2. Reúna o cartão e o índice nas mudanças de um único commit. Em [WorkspaceService](../../back/src/UaiTatu.Core/WorkspaceService.cs), antes de repetir a criação, procure o ID do pedido na revisão atual. Confira em `VerifyCreationCommits` por que a ordem dos quadros pode variar.
3. Siga `BetaMirrorKeepsHistoryExtensionsAndNextNumberWithoutOrigin` até a retirada da origem. Execute o filtro do ensaio. Os seis casos devem passar. Localize as verificações de que a repetição mantém a revisão e o pedido novo recebe `FIN-324`.
4. Como variação, em uma cópia descartável, omita o contador de um índice com `numbers` vazio. Explique por que o leitor deve recusar esse arquivo e como recuperar o contador pelo histórico. Compare com um workspace antigo sem índice. Leve o mesmo exemplo fictício para a etapa de GitHub, sem credenciais no material.

### Exercícios previstos para as etapas 7 e 8

**Numeração na etapa 7.** Em dois quadros, [crie cartões simultaneamente e restaure uma cópia do workspace](../../MANUTENCAO.md#teste-de-numeração-do-workspace). Peça ao estudante que localize no Git a evidência de que o número de uma tarefa encerrada permanece reservado.

**Acesso na etapa 8.** Antes de mostrar a [tabela de permissões](../estudo/cartao.md#quem-pode-associar-uma-tarefa-privada), apresente um PR com duas siglas. Peça ao estudante que preveja o efeito da leitura em um único workspace. Confira a previsão com o [teste de referências privadas](../../MANUTENCAO.md#teste-de-referências-privadas-em-prs).

**Origem na etapa 8.** Compare [duas branches com o mesmo nome](../estudo/cartao.md#duas-branches-com-o-mesmo-nome-identificam-a-mesma-tarefa). Antes de executar o [teste de origem do PR](../../MANUTENCAO.md#teste-de-origem-do-pr), peça ao estudante que preveja qual PR receberá o checkbox. Depois, peça que explique por que o cartão chegou a **Aguardando merge** com um PR ainda em rascunho.

**Variação da etapa 8.** Use dois PRs internos com a mesma tarefa e destinos diferentes. Peça ao estudante que [diferencie origem e destino](../estudo/cartao.md#por-que-o-cartão-ficou-aberto-mesmo-com-o-checkbox-marcado) e demonstre no histórico por que [só o segundo merge concluiu a tarefa](../../MANUTENCAO.md#teste-da-branch-de-destino-do-pr).

**Entrega de várias tarefas na etapa 8.** No PR de `develop` para `main`, peça ao estudante que [liste duas tarefas na descrição](../estudo/cartao.md#como-entregar-duas-tarefas-de-uma-vez) e marque apenas uma. Repita o evento e [confira os checkboxes e o histórico](../../MANUTENCAO.md#teste-da-lista-de-tarefas-no-pr). O estudante deve explicar por que o segundo cartão continuou aberto.

**Reversão na etapa 8.** Siga a [aula 32](32-reversao.md). Em outra entrega, conclua os dois cartões. Depois, [desfaça a entrega e reabra só um deles](../../MANUTENCAO.md#teste-de-reversão-de-uma-entrega). Peça ao estudante que mostre em qual repositório cada mudança foi gravada.

Antes de ensinar os passos que dependem de serviços externos, registre o custo, as permissões mínimas e como desfazer a configuração em um ambiente dedicado ao exercício. Os limites econômicos e técnicos do projeto estão nas [decisões sobre operação](../../DECISOES.md#hospedagem-e-operação). A escolha de ferramentas de implantação continua vinculada ao desenvolvimento real.

## Avaliação final proposta

Entregue ao estudante um workspace fictício de outra equipe e um projeto de código de teste. Após a primeira movimentação, simule uma resposta perdida. Em seguida, retire o acesso de um integrante e entregue o mesmo evento de merge duas vezes. Por último, deixe a origem indisponível e peça a recuperação em outro ambiente.

| Competência | Evidência esperada |
| --- | --- |
| Entender o domínio | Explica a diferença entre ID da tarefa, revisão, branch de dados e branch de código, usando o próprio exercício. |
| Construir e verificar | Reproduz a instalação, demonstra o fluxo de ponta a ponta e justifica os testes que detectariam regressões. |
| Proteger dados | Mostra a ausência de leitura após revogação e de conteúdo privado no atendimento. |
| Preservar o trabalho | Identifica o que foi salvo, evita duplicação, recupera o histórico e confere uma tarefa conhecida. |
| Operar e ensinar | Explica o diagnóstico, executa o retorno seguro e entrega instruções que outro aluno consegue seguir sem conversa anterior. |

Considere a competência demonstrada quando o estudante conseguir repetir a prova com uma variação sem ajuda. Se depender de uma dica, registre a dificuldade e proponha nova tentativa. Qualquer perda de dados ou exposição de conteúdo exige corrigir a solução e repetir a prova antes de considerar a etapa concluída.

## Como preservar uma aula

Durante a implementação de cada conceito, guarde as informações abaixo perto da etapa correspondente. A pessoa que escreve uma correção pode melhorar um exercício existente. Não é preciso criar uma aula para cada commit.

- **Antes** — problema real transformado em exemplo fictício, pré-requisitos, revisão inicial do código, versão dos dados, dependências e arquivos de partida.
- **Resultado** — uma tarefa que o aluno executará sozinho e uma evidência verificável. Escreva o desafio antes da solução.
- **Construção** — passos pequenos, arquivos criados ou alterados, decisões com motivos e alternativas. Inclua uma previsão antes do passo crítico.
- **Falha e recuperação** — erro comum reproduzível, forma de diagnosticá-lo, procedimento seguro para voltar ao ponto anterior. Separe instruções destrutivas de exemplos copiáveis.
- **Verificação** — resultado esperado, solução comentada, variação sem receita e critério de correção. Inclua revisão final, ambiente e limitações do teste. Vincule o teste automatizado e o [manual para quem conduz as partes externas](../testes/README.md).
- **Passagem adiante** — indique os arquivos que serão usados na etapa seguinte e quais dependências externas precisam ser desligadas. Mantenha identificáveis as aulas que ensinam versões anteriores.

Os textos do curso estão em preparação e acompanham o repositório público. Trabalhe com dados e identidades fictícios. Uma gravação de aula não deve exibir credenciais, arquivos privados ou telas de clientes. A [decisão de publicar o aplicativo](../../DECISOES.md#código-público-e-laboratório-permanente) preserva a separação entre exemplos públicos e dados dos workspaces.
