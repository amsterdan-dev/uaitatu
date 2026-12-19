# Aula 5 — Quem pode ativar um workspace?

**Desafio.** Ana escreve em `equipe/tarefas`. Bia administra esse repositório na organização. A equipe tem uma vaga. Bia confere um quadro antigo e perde a administração antes de confirmar. O que acontece com a vaga, o quadro e o histórico? Mostre como testar sua previsão sem alterar permissões reais.

## Ponto de partida

Parta da [aula 4](04-permissoes.md), com sessão individual e consulta de acesso por ID. Use a revisão da etapa 2 de 17/12/2026, Docker Compose, a solução .NET 10 e os arquivos de versões do [monorepo](../decisoes/0002-monorepo-dotnet.md). O provedor é simulado e o armazenamento temporário. O exercício dispensa conta GitHub, credenciais, porta publicada e serviços pagos.

## Construa a confirmação

1. Em [Activation.cs](../../back/src/UaiTatu.Core/Activation.cs), separe três perguntas. Existe uma vaga liberada para o ID do repositório? A pessoa ainda administra o destino? Há arquivos que precisam ser preservados? Faça uma lista ordenada, encontre pedidos repetidos pelo ID e trate um destino já ativo antes de exigir outra vaga.
2. Em [AdmissionStore.cs](../../back/src/UaiTatu.Infrastructure/AdmissionStore.cs), guarde a ordem e quantas vagas já foram liberadas. Grave em arquivo temporário e substitua o registro sob exclusão mútua. Faça duas confirmações ao mesmo tempo. Antes de executar, preveja quantos commits devem aparecer para um workspace novo.
3. Estenda [GitHubAccess](../../back/src/UaiTatu.Infrastructure/GitHubAccess.cs) para devolver o destino verificado. Em [GitHubActivation.cs](../../back/src/UaiTatu.Infrastructure/GitHubActivation.cs), consulte a branch padrão e a árvore de uma revisão fixa. Leia somente arquivos reconhecidos pelo [leitor](../../back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs). Um quadro sem índice continua legível. Em um repositório novo, gere o índice da versão 2 com contador zero apenas depois de confirmar a sigla.
4. Em [AccessEndpoints.cs](../../back/src/UaiTatu.Api/AccessEndpoints.cs), separe inscrição, prévia e confirmação. Proteja o resumo da prévia na sessão por dez minutos. Confira novamente a instalação, a pessoa e a revisão antes do efeito. Uma revisão é o identificador do estado que Bia viu. Se mudar, peça outra conferência.
5. Ligue o [contrato](../../front/src/model.ts) ao [transporte do front](../../front/src/server/functions.ts) e à [tela](../../front/src/GitHubPermissions.tsx). Mostre o titular, o repositório, a visibilidade e o efeito esperado. Exija ciência da exposição pública. A regra também precisa funcionar quando alguém chama a API diretamente.

## Faça a prova

Na raiz, use um projeto isolado. O comando final encerra a rede do exercício e conserva o volume.

```sh
(
  set -e
  export COMPOSE_PROJECT_NAME="uaitatu-aula5-$(date +%s)"
  docker compose build back
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~GitHubLoginTests.Activation"
  docker compose down
)
```

Em 17/12/2026 passaram os 15 casos do filtro. Siga os [testes da aula](../../back/tests/UaiTatu.Tests/ActivationTests.cs). Em `ActivationRequiresSessionSlotAndCurrentAdministration`, troque a permissão simulada de Bia para escrita depois de obter a prévia. Confira 403, vaga ainda liberada e zero gravações. Para recuperar, restaure a administração no simulador e repita a prévia na revisão atual. Ana pode acompanhar a vaga. Só a administração confirma a primeira conexão.

Em `ActivationPreservesExistingFilesAndSurvivesRestart`, observe que outro participante com leitura encontra o workspace ativo mesmo com novas liberações pausadas. Em `ActivationCreatesJustOneRegistry`, compare o primeiro commit de um repositório vazio com a adição do índice ao lado do README. Duas confirmações produzem uma única gravação. Se a resposta se perder, confira o Git e o estado do pedido antes de repetir.

**Variação sem receita.** Simule a transferência do destino entre a prévia e a confirmação. Explique quais IDs mudaram e prove que a vaga não foi reutilizada por outro titular. Para concluir, mostre também por que restaurar uma cópia em outro ID exige nova inscrição.

**[Próxima etapa](06-kanban-individual.md).** Leve a verificação de acesso a cada leitura e comando do Kanban. A ativação não substitui essa verificação. Os testes simulados deixam pendente a proteção efetiva da branch no GitHub. Veja o [ensaio de desenvolvimento](../../MANUTENCAO.md#teste-da-primeira-ativação).
