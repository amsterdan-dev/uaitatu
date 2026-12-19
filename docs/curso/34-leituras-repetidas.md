# Aula 34 — O que podemos ler uma vez só?

Na [aula 33](33-capacidade-beta.md), uma atualização de cem cartões diferentes exigiu 114 chamadas REST. Imagine que Ana consulte oito vezes o mesmo quadro em menos de dois minutos. Ela ainda precisa saber se houve um commit novo e se continua tendo acesso. Baixar os mesmos cem textos a cada clique consome boa parte da franquia.

**Desafio.** Reduza o número de downloads de Ana. Na última consulta, Bruno retira a permissão de leitura dela enquanto o histórico está a caminho. Demonstre que nenhum cartão volta ao navegador nessa resposta. Faça uma previsão para as quantidades de chamadas REST e GraphQL antes de rodar os testes.

## Ponto de partida

Use o monorepo no estado da aula 33, .NET 10 em Docker Compose e os exemplos fictícios dos testes. A [ficha da etapa 4](../../MANUTENCAO.md#capacidade-local-e-opções-de-hospedagem) identifica a versão anterior. O exercício mantém o Markdown, o índice da versão 2 e o contrato da interface. O provedor de teste também lê dados legados.

Uma revisão do Git identifica uma versão precisa dos arquivos. Já a permissão de uma pessoa pode mudar sem que nenhum arquivo mude. Um cache é uma cópia temporária que economiza trabalho. Aqui a chave identifica **de quem é a sessão, qual é o destino e qual é a versão**.

## Construa a melhoria

1. Comece pelo [contador de chamadas](../../back/tests/UaiTatu.Tests/GitHubCapacityTests.cs). Depois da ativação, mude a revisão fictícia para forçar a primeira leitura completa. Faça oito consultas sequenciais. Conte separadamente árvore, conteúdos, histórico, REST e GraphQL. Os downloads de conteúdo usam paralelismo, por isso o contador usa `Interlocked.Increment`.
2. Em [GitHubLogin.cs](../../back/src/UaiTatu.Api/GitHubLogin.cs), associe a cada sessão um identificador aleatório próprio para o cache. Ligue o descarte à saída da conta. Passe o identificador ao adaptador pelo [ponto de entrada da API](../../back/src/UaiTatu.Api/AccessEndpoints.cs). Duas sessões da mesma pessoa começam separadas.
3. Crie [WorkspaceReadCache](../../back/src/UaiTatu.Infrastructure/WorkspaceReadCache.cs) e registre uma instância na [configuração da API](../../back/src/UaiTatu.Api/Program.cs). Use um relógio substituível nos testes. Em `Begin`, remova entradas vencidas ou de outra versão e reserve espaço antes do download. Inicie um temporizador de dois minutos. Cada leitura subsequente conserva o vencimento original. Limite o número de entradas e estime o custo dos textos e caminhos em memória.
4. No [repositório individual](../../back/src/UaiTatu.Infrastructure/IndividualRepository.cs), confira conta, instalação, acesso, ativação e branch. Para uma consulta, procure os arquivos da sessão, repositório, conexão e revisão atuais. Se faltarem, baixe a árvore e os conteúdos normalmente. Busque o histórico em ambos os caminhos. Continue lendo a origem para cada comando de escrita.
5. Depois que o [serviço](../../back/src/UaiTatu.Core/WorkspaceService.cs) conseguiu interpretar todos os arquivos, confira o acesso outra vez em `VerifyDeliveryAsync`. A revisão e a conexão ainda precisam coincidir. Só então publique a cópia para as próximas consultas. Após tentativa de commit, descarte a entrada mesmo se a resposta se perder.
6. Em [GitHubAccess.cs](../../back/src/UaiTatu.Infrastructure/GitHubAccess.cs), use as listas atuais para descartar cópias que deixaram de pertencer à seleção da sessão. Ao desconectar, invalide todas as cópias do repositório. Se uma leitura mais antiga terminar depois, confirme que seu lugar reservado ainda existe antes de publicar os arquivos.

## Observe o resultado

Na raiz do projeto, use um nome livre para o laboratório.

```sh
docker compose -p uaitatu-aula34 build back
docker compose -p uaitatu-aula34 run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~Cache|FullyQualifiedName~CapacityCountsUser|FullyQualifiedName~Individual' --logger 'console;verbosity=detailed'
docker compose -p uaitatu-aula34 down
```

No cenário de duas páginas, cada verificação usa seis chamadas REST e uma consulta GraphQL. Há duas verificações por atualização. O histórico acrescenta uma chamada REST. Na primeira leitura, some uma árvore e cem conteúdos.

| Situação | REST para oito atualizações | GraphQL |
| --- | ---: | ---: |
| Aula 33, oito leituras completas | 8 × 114 = 912 | 16 |
| Aula 34, uma completa e sete repetições | 114 + 7 × 13 = 205 | 16 |

A economia de 707 chamadas REST equivale a 77,5% nessa sequência. Se as oito pessoas usarem sessões diferentes, cada uma precisará da própria leitura inicial. A primeira consulta a um quadro grande continua cara.

## Provoque uma falha

Procure `CacheRechecksAccessAfterHitAndCannotFallBackOnProviderFailure` nos [testes da aula](../../back/tests/UaiTatu.Tests/WorkspaceReadCacheTests.cs). A função `DuringHistory` simula uma mudança entre as conferências. Retirar a escrita mantém a leitura autorizada. Uma falha na verificação final devolve 503. A retirada do acesso devolve 403. Nos dois erros o corpo deve ficar vazio. Com o acesso restabelecido, a próxima consulta após a recusa precisa buscar a árvore novamente.

Em `CacheExpiresFromFirstReadAndTracksExternalChanges`, o relógio avança 119 segundos e depois mais um. Se a consulta aos 119 segundos estendesse o prazo, o teste falharia aos 120. Confira também o temporizador sem atividade e a resposta que tenta preencher uma reserva já descartada. Para recuperar uma leitura após uma falha, aguarde o prazo informado e consulte o Git. Preserve os dados e o histórico.

**Exercício sem receita.** Repita a conta com cem conteúdos diferentes e um commit externo antes da quinta consulta. Depois faça a mesma previsão para oito consultas realizadas por duas sessões, quatro por sessão, sem commits novos. Explique por que o total coincidiu nos dois casos. O resultado deve incluir duas árvores e dezesseis conferências de permissão.

**Para avançar.** Leve os resultados e o [manual de testes](../testes/leituras-repetidas.md) ao ensaio de hospedagem. O exercício isolado não cria instalações, convites ou túneis. Ainda faltam o tempo de rede, as cotas observadas em laboratório e a comparação entre uso real e o orçamento da instância.
