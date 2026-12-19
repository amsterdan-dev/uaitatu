# Aula 3 — Quem entrou no UaiTatu?

Prática da etapa 7 do curso, verificada em 17/12/2026 com Docker e respostas fictícias. Parta da [aula de concorrência](02-concorrencia.md) e da [separação entre API e interface](../decisoes/0002-monorepo-dotnet.md). Na etapa 6, a instalação da App deu ao servidor acesso a um repositório de teste. Deixe esse ambiente desligado. A prática principal dispensa conta, PEM, segredo real, Node e .NET no computador. A extensão opcional usa uma App privada de treinamento.

## Desafio

Uma integração tem escrita no quadro de uma equipe. Júlia entra pelo GitHub em outro navegador. Como o servidor descobre quem entrou? Isso basta para mostrar o quadro? Antes de executar os testes, preveja o que acontece se o endereço de retorno for aberto em outro navegador ou se alguém repetir um cookie depois de sair.

## Reconstrua o fluxo

1. Em [Program.cs](../../back/src/UaiTatu.Api/Program.cs), separe a configuração da chave compartilhada da configuração de login. No novo modo abra um Git temporário só para tarefas fictícias. Faça a inicialização falhar se houver um repositório remoto configurado. Assim, a demonstração anônima não pode herdar acesso ao workspace da equipe.
2. Em [GitHubLogin.cs](../../back/src/UaiTatu.Api/GitHubLogin.cs), configure o middleware OAuth do ASP.NET Core. Receba o início por POST da origem esperada. Fixe a URL de retorno e use o cookie de correlação e o estado protegido para verificar se o retorno pertence ao navegador que iniciou a entrada. Com PKCE, o servidor envia um resumo na ida e comprova que conhece o valor original na troca do código.
3. Troque o código no servidor. Consulte a própria conta com o token de usuário. Guarde na sessão o ID numérico e o login confirmados. Um nome enviado pela página não comprova identidade. Nesta primeira versão, descarte os tokens e mantenha o registro de sessão na memória da API. A [aula 4](04-permissoes.md) explica a mudança no código atual para consultar permissões. Para sair, remova o registro e expire o cookie.
4. Implemente a consulta de sessão em [WorkspaceEndpoints](../../back/src/UaiTatu.Api/WorkspaceEndpoints.cs). Na [rota do front](../../front/src/routes/auth.github.$action.ts), permita apenas os redirecionamentos previstos e repasse os cookies de correlação e sessão sem revelar seus valores ao JavaScript da página. Use [funções de servidor](../../front/src/server/functions.ts) e mostre na [entrada](../../front/src/routes/index.tsx) as opções de login e demonstração.
5. Substitua somente as respostas HTTP do GitHub nos [testes de integração](../../back/tests/UaiTatu.Tests/GitHubLoginTests.cs). Preserve o middleware real. Verifique se o resumo enviado no início corresponde ao verificador da troca e se o servidor consultou a identidade usando o token fictício.

## Prova e recuperação

Execute o [ensaio isolado](../../MANUTENCAO.md#ensaio-isolado-do-login). O teste do front deve confirmar entrada, redirecionamento, recusa e origem. Na suíte C#, localize três resultados.

- Em `LoginUsesVerifiedIdentityAndLogoutInvalidatesCopiedCookie`, a resposta mostra `pessoa-teste` mesmo quando a URL sugere outro login. O segundo navegador continua anônimo e a cópia do cookie perde a validade após a saída.
- Em `RejectsWrongOriginForeignBrowserInvalidStateAndDenial`, o retorno em outro navegador, o estado inválido e a recusa não chegam a trocar o código. Para tentar de novo, volte à entrada e inicie outro fluxo.
- Em `SessionExpiresEvenWithRecentActivity`, a consulta após sete horas funciona. Depois de oito horas, é preciso entrar novamente. O teste avança um relógio controlado.

Se a API recusar o início, confira a [configuração do ambiente](../../README.md#login-individual-com-github) e mantenha os complementos separados. Não copie endereços de retorno, cookies ou segredos em capturas.

**Variação.** No provedor fictício, devolva um login diferente com o mesmo ID e depois um ID inválido. Verifique que a primeira conta pode mudar o nome exibido e que a segunda resposta não abre sessão. Restaure o exemplo antes de seguir. Na [próxima aula](04-permissoes.md), prove que a instalação e a pessoa têm acesso ao mesmo repositório. O provedor fictício permite ensaiar esses casos antes de autorizar uma App real.

## Quando o teste HTTP passa e o botão falha

Um teste que preenche o cabeçalho `Origin` à mão não reproduz todas as decisões do navegador. Em 18/12/2026, o formulário abria uma página de erro antes de chegar ao GitHub. A política geral `no-referrer` fazia o Chromium enviar origem nula no POST. A API recusou a requisição como previsto.

Na [rota inicial](../../front/src/routes/index.tsx), procure `same-origin`. A tela de entrada individual permite ao navegador indicar a origem ao próprio site. A [rota OAuth](../../front/src/routes/auth.github.$action.ts) preserva `no-referrer` durante o redirecionamento. O servidor segue comparando o valor recebido com a origem configurada. Nunca preencha o valor esperado no lugar do que veio do navegador.

**Exercício.** No [teste de navegador](../../front/tests/browser/kanban.test.mjs), procure `login preserva`. Preveja quais cabeçalhos chegam ao servidor local e ao destino externo. Execute o caso com o [Compose isolado](../../compose.ui.yaml) após construir a imagem de testes.

```sh
docker compose -p uaitatu-ui -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'login preserva' kanban.test.mjs
```

O servidor simulado deve receber o POST com a origem exata. A tentativa de sair para o GitHub deve estar sem `Referer`. O exercício usa o navegador sem conexão externa e complementa a recusa de origem indevida já testada por HTTP.

## Prática opcional com GitHub

**Desafio.** Júlia entrou no UaiTatu. Em outra janela sem cookies, o quadro de demonstração também abriu. Como demonstrar que essa janela não herdou a identidade de Júlia?

Parta da prática principal concluída. Use uma conta de treinamento e uma GitHub App privada própria. Não use credenciais do projeto ou de clientes em aula. Prepare os segredos fora da gravação e não capture a página de consentimento, nomes reais ou endereços de retorno com parâmetros.

1. Siga a [configuração de desenvolvimento](../../README.md#login-individual-com-github). Registre o retorno no endereço do front, sem curingas. Identifique o papel de cada credencial. O Client ID indica qual App pede autorização. O Client secret autentica o cliente na troca do código. O PEM serve à integração de instalação e fica fora deste exercício.
2. Com o Compose de login, abra a entrada. Se o GitHub pedir autorização, cancele primeiro e confirme que a conta não apareceu. Inicie outra tentativa, confira App e destino e autorize. Verifique que a conta permanece após recarregar e que a URL voltou à raiz.
3. Abra uma janela privada sem cookies. Compare as telas de entrada antes de experimentar o quadro nas duas janelas. A primeira identifica a pessoa. A segunda oferece o login. Ambas podem mostrar os mesmos dados fictícios porque a demonstração é compartilhada. Aplique essa distinção ao [contrato de sessão](../decisoes/0002-monorepo-dotnet.md#como-uma-ação-atravessa-a-aplicação).
4. Volte a **Minha conta**, saia e recarregue. A entrada deve permanecer anônima. Encerre o Compose de login. Se o retorno falhar, confira a porta e a URL cadastrada antes de tentar novamente. Não gere outra credencial para corrigir um endereço divergente.

**Evidência de 17/12/2026.** O [ensaio real](../../MANUTENCAO.md#login-real-com-a-uaitatu-dev) usou Chrome e um segundo cliente HTTP sem cookies. A conta apareceu somente na sessão autenticada. Como variação, explique por que sair do UaiTatu permite continuar conectado ao GitHub e por que nenhum desses resultados permite concluir que a pessoa pode gravar em um repositório.
