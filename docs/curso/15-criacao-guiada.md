# Aula 15 — Quem cria o repositório e quem grava o primeiro arquivo?

**Desafio.** Bia quer separar as tarefas da equipe do código do produto. Ela cria um repositório privado, volta sem autorizar a App e encontra uma lista vazia. Depois da autorização, ela valida o destino vazio. Antes da confirmação, Ana acrescenta um README. Preveja o que deve acontecer com a vaga, com o arquivo de Ana e com o primeiro commit do UaiTatu. Demonstre a resposta sem usar uma conta real.

## Ponto de partida

Use a etapa 2 de 18/12/2026 após a [aula 14](14-interface.md), com a [consulta por instalação](04-permissoes.md) e a [ativação](05-ativacao.md) funcionando. Parta da tela que já oferece **Consultar instalações**. Separe o [formato do índice de versão 2](../../FORMATO.md#como-localizar-o-número-de-uma-tarefa) do formato anterior sem índice. Use Docker Compose, Python 3, Git e as versões do [monorepo](../decisoes/0002-monorepo-dotnet.md). A construção das imagens pode baixar dependências. Os testes dispensam login, segredos e repositório remoto.

## Reconstrua o fluxo

1. Desenhe três ações em ordem. A pessoa cria o repositório no GitHub, dá acesso à instalação e só depois confirma a ativação no UaiTatu. A [decisão do beta](../../DECISOES.md#permissão-para-criar-repositórios-no-beta) separa esses efeitos para limitar as permissões da App. Marque em qual ponto fechar a aba já deixa um repositório no GitHub.
2. Crie [RepositoryGuide.tsx](../../front/src/RepositoryGuide.tsx) com as etapas de escolha, criação e autorização e uma entrada de ajuda a partir da lista. Guarde apenas o nome da etapa. Use links fixos com `noopener noreferrer`. Avise sobre a nova aba, recomende um destino privado dedicado e preserve a escolha de conta pessoal ou organização. Mova o foco para o título e use os temas do [estilo existente](../../front/src/style.css).
3. Em [GitHubPermissions.tsx](../../front/src/GitHubPermissions.tsx), ligue **Criar meu workspace** ao guia. Ao sair para o GitHub, limpe os dados da consulta e invalide as respostas pendentes pelo contador `generation`. Ao voltar, use a consulta da aula 4. O caminho existente chega à mesma lista. Não adivinhe o destino pelo último nome que apareceu. Confira o que ocorre se o login mudar em outra aba.
4. Reutilize as ações de [inscrição, prévia e confirmação](../../back/src/UaiTatu.Api/AccessEndpoints.cs). Antes de prosseguir, preveja quais delas podem gravar no Git. Em [Activation.cs](../../back/src/UaiTatu.Core/Activation.cs), localize a distinção entre novo, antigo e numerado. Em [GitHubActivation.cs](../../back/src/UaiTatu.Infrastructure/GitHubActivation.cs), compare criar o primeiro arquivo sem revisão e acrescentar o índice com revisão esperada.
5. Amplie a [API fictícia](../../front/tests/browser/fixture.mjs) com destino novo e conta sem instalação visível. Registre a sequência de ações. Nos [testes de navegador](../../front/tests/browser/kanban.test.mjs), intercepte os links do GitHub, confira a ausência de referência à aba inicial e prove que cancelar não consultou o catálogo. Separe essa prova do [teste da API real com GitHub simulado](../../back/tests/UaiTatu.Tests/ActivationTests.cs).

## Execute e explique

Na raiz do aplicativo, escolha nomes livres para os projetos. Use o arquivo de interface sozinho. O encerramento conserva os volumes.

```sh
docker compose -p uaitatu-aula15 build back
docker compose -p uaitatu-aula15 run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~Activation"
docker compose -p uaitatu-aula15 down
docker compose -p uaitatu-ui-aula15 -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula15 -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'guia' kanban.test.mjs
docker compose -p uaitatu-ui-aula15 -f compose.ui.yaml down
python3 -B -m unittest discover -s scripts -p 'test_verificar_criacao_guiada.py'
```

**Solução comentada.** Procure nove casos de guia no Chromium. No caso de carregamento lento, o teste segura os scripts do navegador. A página já mostra os controles, que só devem aceitar ações quando o Solid montar a tela. Em [Home](../../front/src/routes/index.tsx), comece com `ready` falso, passe o sinal ao guia pela tela de permissões e habilite os controles em `onMount`. Mantenha o formulário de entrada funcional sem esse sinal. Na primeira volta, o catálogo vazio oferece ajuda. A segunda consulta encontra os repositórios e espera a escolha. Só depois de liberar a vaga, validar, informar uma sigla válida e confirmar é que o navegador recebe um workspace ativo. Em destino público, voltar apaga também a ciência de exposição. Com sessão expirada, a entrada volta a pedir login. Uma sessão trocada exige recomeçar com a outra conta.

No filtro .NET, siga `ActivationRechecksEmptyDestinationAndRequiresFreshConsent`. A prévia descrevia um destino sem revisão. A chegada do README mudou essa condição. A confirmação antiga recebe 409 e a vaga continua liberada. A nova prévia e a confirmação válida acrescentam um único índice. Em `ActivationCreatesJustOneRegistry`, localize a coleção vazia de exclusões e a única inclusão mesmo após duas confirmações concorrentes.

**Falha e recuperação.** Nos [onze testes de Python](../../scripts/test_verificar_criacao_guiada.py), troque o conteúdo ou o modo do README fictício. O [verificador](../../scripts/verificar_criacao_guiada.py) deve recusar a comparação mesmo com a sigla correta. Restaure a resposta simulada e repita. Em ambiente real, preserve a revisão inicial e confira o histórico antes de qualquer nova tentativa. O [manual externo](../testes/criacao-guiada.md) separa essa prova do ensaio isolado.

## Prática — titular e administração

Imagine que uma pessoa tenha acesso a `bia-teste/recuperado` e `equipe/recuperado`. Ela escreve no segundo, mas não o administra. O nome curto identifica dois destinos e a capacidade de editar cartões não autoriza a primeira ativação.

1. Parta do guia anterior e inclua o link fixo para as organizações ao lado do link pessoal. No [provedor do Chromium](../../front/tests/browser/fixture.mjs), adicione o homônimo em outra instalação e devolva a permissão de administração separada da escrita. No caso “guia distingue homônimos”, escolha a equipe. Com a vaga liberada, espere zero prévias. Renove a consulta com administração e espere uma prévia para a instalação correta.
2. No [teste de ativação](../../back/tests/UaiTatu.Tests/ActivationTests.cs), procure `OrganizationActivationRequiresRepositoryAdminEvenWhenWriterReserved`. Crie duas sessões fictícias. Quem escreve reserva a vaga e recebe HTTP 403 ao tentar validar ou usar o recibo de outra pessoa. Confira a ordem em [AccessEndpoints.cs](../../back/src/UaiTatu.Api/AccessEndpoints.cs). Quem administra confirma, o registro fica ativo para ambas as sessões e há uma única gravação.
3. No [teste do verificador](../../scripts/test_verificar_criacao_guiada.py), simule um titular pessoal com o mesmo nome, depois uma organização com outro ID. Execute os três filtros acima. A primeira troca impede criar o registro e a segunda invalida a comparação. O login facilita a escolha e o ID permite detectar a troca.

**Resultado esperado.** Explique por que a App privada pessoal não serve para o [ensaio na organização](../testes/criacao-guiada.md#destino-de-uma-organização) e qual chamada ainda deve falhar se alguém tentar contornar a interface. O teste de duas sessões usa identidades fictícias.

**Compare com o [ensaio real](../../MANUTENCAO.md#criação-guiada-em-organização).** A mesma pessoa entrou antes e depois da instalação. Por que a primeira consulta voltou vazia e a segunda encontrou um único destino? Localize as três evidências no manual. A saudação identifica a sessão, a seleção da App limita o catálogo e a verificação do repositório confirma administração. Trocar o titular no formulário também mudou a visibilidade sugerida. Confira ambos depois da atualização do GitHub.

## Prática — preservar o README inicial

**Desafio.** O GitHub já gravou o README quando Bia criou o repositório. Depois da ativação, a página mostra dois commits. Antes de consultar o histórico, preveja como distinguir uma gravação duplicada de uma ativação correta. Quais propriedades do README precisam continuar iguais?

| Ponto de partida | Histórico esperado após confirmar uma vez | Arquivos no fim |
| --- | --- | --- |
| Sem commit | O índice nasce em um commit sem pais | Apenas `quadros/workspace.json` |
| README inicial no commit A | O commit B da ativação tem A como único pai | Mesmo `README.md` e o novo índice |

1. Parta de `ActivationCreatesJustOneRegistry` nos [testes da API](../../back/tests/UaiTatu.Tests/ActivationTests.cs). Combine `starter` e `User` e faça o titular coincidir com a pessoa autenticada. O [adaptador de ativação](../../back/src/UaiTatu.Infrastructure/GitHubActivation.cs) reconhece o README e já dispõe de uma revisão. Siga a chamada a [CommitAsync](../../back/src/UaiTatu.Infrastructure/GitHubRepository.cs). Confira o titular e o nome do repositório, a branch e `expectedHeadOid` igual a A. Mesmo com duas confirmações concorrentes, a prova espera uma única inclusão e nenhuma exclusão.
2. Em [verificar_criacao_guiada.py](../../scripts/verificar_criacao_guiada.py), confira o ponto de partida antes de guardar a revisão. Use `--readme-inicial` só no passo `antes`. Para provar a relação entre A e B, compare a lista de pais de B com a lista que contém apenas A. Remova o índice **do mapa em memória** e compare o restante com a árvore de A. O identificador do objeto Git que guarda os bytes do README comprova a igualdade do conteúdo. O caminho e o modo do arquivo são verificados separadamente.
3. Nos [testes do verificador](../../scripts/test_verificar_criacao_guiada.py), procure `test_readme_em_commit_raiz_seguido_apenas_pelo_indice`. Preveja o que acontecerá ao acrescentar outro pai a B. Rode os filtros acima e localize a recusa esperada. Em `test_preserva_arquivo_modo_e_revisao`, explique por que mudar só o modo ainda deve interromper a prova.

**Critério de conclusão.** Mostre como a quantidade de commits pode estar correta e o arquivo ter mudado. Depois justifique os dois commits da [prova real com a conta titular](../../MANUTENCAO.md#criação-guiada-com-readme-inicial). Se o verificador recusar o início, interrompa antes de ativar. Use o [manual específico](../testes/criacao-guiada.md#destino-com-readme-inicial) para escolher um destino apropriado sem alterar o histórico anterior.

## Prática — provar a reabertura

**Previsão.** Duas revisões podem ter os mesmos arquivos. Se alguém substituir o commit inicial por outro com o mesmo índice, basta ler o JSON para saber se o histórico foi preservado? E se uma gravação atingir o repositório vizinho?

1. Em `test_reabertura_exige_a_mesma_revisao_mesmo_com_indice_identico`, acompanhe os dois commits raiz simulados. Os dois têm o mesmo arquivo. Guarde o identificador do primeiro e compare com a revisão após reabrir. A opção `--revisao` precisa recusar a segunda revisão.
2. Em `test_preservacao_confere_referencias_sem_ler_arquivos`, acompanhe `--preservar`. Reúna as referências do outro repositório, ordene as chaves e guarde um resumo SHA-256. Mude apenas a proteção de uma branch, depois adicione uma tag. A prova deve acusar cada diferença sem consultar os cartões. A lista de comparação vem dos argumentos da pessoa que executa o teste.
3. Compare com o [resultado real](../../MANUTENCAO.md#criação-guiada-com-a-conta-titular). A conta titular confirmou um único índice e entrou de novo após reiniciar a API com zero novas vagas. A revisão e as referências dos três destinos anteriores permaneceram iguais. Explique por que a vaga ativa precisa do volume mesmo quando o Git conserva o índice.

**Variação com falha de carregamento.** No [teste do navegador](../../front/tests/browser/kanban.test.mjs), procure “guia reabre o workspace”. O teste começa com um índice já gravado, bloqueia o carregamento dos scripts, libera os pedidos e recarrega. Confira que **Novo quadro** está disponível e que a API recebeu apenas leituras. Essa simulação testa a recuperação observada em desenvolvimento. A causa do erro ao carregar o módulo no Chrome continua desconhecida.

Para repetir externamente, siga a [reabertura sem novas vagas](../testes/criacao-guiada.md#reabertura-sem-novas-vagas) e encerre o projeto preservando o volume. Uma diferença no histórico pede investigação. Não tente corrigir a prova com um envio forçado.

**Variação sem receita.** Troque o README por código de projeto. Mostre a mensagem recebida ao validar, prove que nenhum arquivo mudou e explique como retomar em outro destino. Para concluir, demonstre também a abertura de um workspace ativo com cartões sem nova gravação. Leve o catálogo por ID, a confirmação administrativa e os testes de sessão para a etapa de liberação em grupos. Nenhuma instalação real precisa ficar ligada para a aula.

**Próxima aula.** A [aula 16](16-escrita-organizacao.md) parte do índice vazio de uma organização e verifica a primeira escrita numerada.
