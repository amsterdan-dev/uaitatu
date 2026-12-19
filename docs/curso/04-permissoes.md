# Aula 4 — Quem pode escrever neste repositório?

Prática da etapa 7, verificada em 17/12/2026 e revista em 18/12/2026. Parta da [aula 3](03-login-github.md), com o login por GitHub e a demonstração separada. Basta Docker com Compose. A prática usa contas e respostas fictícias. Deixe o protótipo ligado ao GitHub desligado.

## Desafio

A App pode gravar arquivos em `equipe/dados`. Ana só pode ler. Bia administra o repositório. Caio não tem acesso a ele. Preveja o que cada pessoa deve ver e o que muda quando a equipe arquiva o repositório. Como provar que um ID guardado antes da remoção do acesso deixou de funcionar?

## Reconstrua a consulta

1. No fim da aula anterior, o servidor descartava o token depois de confirmar a identidade. Para perguntar ao GitHub o que cada pessoa pode acessar agora, preserve apenas o token de acesso no registro da sessão com [KeepUserToken](../../back/src/UaiTatu.Api/AccessEndpoints.cs). Use a proteção de dados do servidor. Limite a sessão ao menor prazo entre oito horas e a validade informada. Mantenha o token de renovação e o PEM fora do fluxo.
2. No [adaptador de infraestrutura](../../back/src/UaiTatu.Infrastructure/GitHubAccess.cs), consulte as instalações da App com o token da pessoa. Leia todas as páginas e ignore instalações suspensas. Para cada instalação ativa, consulte seus repositórios acessíveis. Retorne somente os metadados necessários. Não reutilize a lista de outra pessoa.
3. Na verificação individual, receba dois IDs. Refaça as consultas para confirmar que o repositório pertence à instalação e está acessível. Use o mesmo token para pedir `viewer` e `repository.viewerPermission` na consulta GraphQL `WorkspaceAccess`. Compare o ID e o login de quem consulta com os da sessão. Compare ID do repositório, nome com titular, visibilidade e arquivamento com a lista do GitHub. Recuse repositório desabilitado e descarte respostas com erros, mesmo se vierem dados. Um nome enviado pelo navegador não comprova titularidade.
4. No adaptador, traduza `READ` e `TRIAGE` para leitura, `WRITE` e `MAINTAIN` para escrita e `ADMIN` para administração. Em [RepositoryAccess](../../back/src/UaiTatu.Core/RepositoryAccess.cs), combine as permissões da pessoa e da App. Aplique separadamente a regra administrativa de conta pessoal ou organização. Mantenha as restrições de arquivamento e recuse permissões desconhecidas.
5. Exponha as duas [rotas internas autenticadas](../decisoes/0002-monorepo-dotnet.md#como-uma-ação-atravessa-a-aplicação). Na [tela](../../front/src/GitHubPermissions.tsx), peça a lista sob demanda e apresente a verificação no repositório selecionado. Apague resultados antigos ao atualizar, ocultar a aba ou perder a confirmação.

## Prova em Docker

Na raiz, em Bash ou Zsh, execute os [testes de sessão e permissões](../../back/tests/UaiTatu.Tests/GitHubLoginTests.cs). As chamadas ao GitHub são simuladas. Nenhuma credencial real é necessária.

```sh
ensaio="uaitatu-acesso-$(date +%s)"
docker compose -p "$ensaio" build back &&
  docker compose -p "$ensaio" run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~GitHubLoginTests'
```

Na entrega da aula 4 passaram 30 casos nesse filtro. O filtro agora também inclui a ativação da aula 5 e o acesso individual da aula 6. Confira as previsões com a tabela para uma instalação de organização com escrita em conteúdo.

| Pessoa | Repositório ativo | Após arquivar |
| --- | --- | --- |
| Ana | Somente leitura | Somente leitura |
| Bia | Administração, leitura e escrita | Administração e leitura |
| Caio | Fora da lista e sem confirmação por ID | Continua sem acesso |

- Em `SeparateUserTokensNeverShareInstallationsOrPermissions`, a segunda sessão recebe uma lista vazia. Tentar o mesmo par de IDs devolve 404 antes da consulta do papel. A primeira sessão continua válida.
- Em `RechecksThePairAndNeverGrantsPersonalAdministrationToAnotherUser`, siga a comparação do ID do titular com o da sessão. Depois de remover o repositório, repetir o pedido não confirma o acesso anterior.
- Em `ProviderFailureDiscardsPartialResultsAndRevocationEndsSession`, observe a diferença entre uma página indisponível e um token rejeitado. Na primeira situação, tente a consulta completa novamente. Na segunda, entre outra vez.

**Prática de diagnóstico.** Na [prova com a organização](../../MANUTENCAO.md#revogação-de-token-e-de-acesso-ao-repositório), Ana via o destino, mas a verificação pela rota de colaboradores não confirmava sua leitura. A consulta do papel da própria conta resolveu o caso sem mudar as permissões. No provedor fictício siga `ViewerPermissionRejectsInconsistentOrPartialMetadata`. Preveja o que ocorre se a resposta trouxer o papel correto e o ID de outro repositório. Compare com uma resposta que inclui dados e `errors`. No primeiro caso a rota de verificação devolve 404 e no segundo, 503. Confira que os dois corpos estão vazios e nenhuma gravação ocorreu. Um POST GraphQL pode ser uma leitura. Localize como o teste distingue a consulta de uma mutação.

**Variação.** Mude somente a permissão de conteúdo da instalação para leitura. Preveja o resultado para Bia e compare com `CombinesCurrentUserAndInstallationPermissions`. Explique por que o papel administrativo de Bia continua válido e por que a App não pode escrever.

**Passagem para a ativação.** O [ensaio real](../../MANUTENCAO.md#consulta-de-instalações-e-permissões) confirmou o caso de uma conta pessoal titular. Não altere uma conta real para reproduzir recusas. Na [aula 5](05-ativacao.md), vamos repetir a conferência ao confirmar a ativação e validar vaga, arquivos e regras da branch. Nenhum resultado desta aula autoriza gravar um cartão.
