# Leituras repetidas do Kanban individual

Use este roteiro para conferir a [regra de retenção](../../DECISOES.md#cache-temporário-dos-cartões) e o [custo por atualização](../operacao/primeiro-grupo.md#custo-de-consultar-o-github). O cache fica na memória da API. O navegador continua recebendo `Cache-Control: no-store`.

## Prova automática

Na raiz do aplicativo, com Docker Compose e um nome de projeto livre, execute a suíte de integração. O provedor é fictício, o tempo avança por código e os dados são descartáveis. A construção pode baixar dependências. Não inclua complementos de login, de escrita remota ou de automações.

```sh
docker compose -p uaitatu-aula34 build back
docker compose -p uaitatu-aula34 run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~Cache|FullyQualifiedName~CapacityCountsUser|FullyQualifiedName~Individual' --logger 'console;verbosity=detailed'
docker compose -p uaitatu-aula34 down
```

Confira os nomes dos casos e as contagens. O filtro seleciona também as provas de acesso individual anteriores. A [verificação completa](../../README.md#verificar-a-entrega) inclui o Chromium com uma API simulada. Ele confere a remoção do quadro da tela após recusa e a troca de perfis. A contagem das chamadas ao GitHub ocorre no .NET.

| Caso | Como reconhecer o resultado correto |
| --- | --- |
| [CapacityCountsUserRequestsPerRefresh](../../back/tests/UaiTatu.Tests/GitHubCapacityTests.cs) | Mudança de revisão força leitura completa. Cada uma das sete consultas seguintes soma 13 chamadas REST e duas GraphQL no cenário de duas páginas. Mesmo estado, sem novas leituras de árvore ou conteúdo e nenhuma escrita. |
| [CacheExpiresFromFirstReadAndTracksExternalChanges](../../back/tests/UaiTatu.Tests/WorkspaceReadCacheTests.cs) | Aos 119 segundos reaproveita os arquivos. Aos 120 volta à origem. Outra revisão exige nova árvore. Voltar ao primeiro commit também exige leitura. |
| CacheSeparatesLogins, CachePurgesMissingInstallation e [IndividualRevocation](../../back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs) | Sessões distintas e duas contas começam separadas. Uma instalação que some da lista invalida a cópia da sessão afetada. Sair, desconectar ou perder acesso impede obter dados pela cópia. |
| CacheRechecksAccess, CacheRejectsChange e CacheDoesNotPublish | A segunda conferência atualiza a indicação de escrita. Revogação, indisponibilidade, alteração da ponta e reconexão durante a consulta impedem entregar dados. Uma operação incompleta não fornece arquivos à próxima leitura. |
| CacheNeverFeedsACommand | Mesmo com uma cópia válida, a edição busca a árvore. A perda da resposta do commit obriga nova leitura. Há uma única tentativa de escrita. |
| [WorkspaceReadCacheTests](../../back/tests/UaiTatu.Tests/WorkspaceReadCacheTests.cs) | O temporizador descarta arquivos mesmo sem novos pedidos. Uma resposta ou um temporizador atrasado não substitui nem apaga a nova entrada. Ao atingir o limite de quantidade ou de tamanho estimado, a cópia mais antiga sai. |

## Ensaio externo antes da abertura

**Parcial.** Uma [sessão real com API local](hospedagem.md#uma-sessão-real-em-leitura) confirmou a leitura inicial, as sete repetições e a expiração. A prova completa no provedor continua pendente. Exige ambiente candidato isolado, duas sessões autorizadas, workspace privado já ativo com cartões fictícios e administração disponível para desfazer o ensaio. A revogação exige participação de outra conta autorizada. Use um workspace sem vínculos de automação se for desconectar, pois a desconexão invalida aprovações. Não faça o ensaio em dados de participantes do beta.

1. Anote localmente a revisão dos dados, o número de arquivos gerenciados e a versão do aplicativo. Confirme a ausência de outras operações da conta. Use o [roteiro de capacidade](capacidade.md#ensaio-no-ambiente-candidato) para obter métricas agregadas no ambiente. Se não houver contadores seguros, marque o custo remoto como pendente. Não habilite logs de corpos, URLs privadas, cookies ou cabeçalhos completos.
2. Em uma sessão nova, abra o quadro e acione **Atualizar do Git** sete vezes, aguardando cada resposta. Termine antes de dois minutos desde a primeira leitura. Espere o mesmo estado, com permissões conferidas e histórico atualizado a cada operação. Repita em outro perfil. A primeira consulta do segundo login deve buscar os arquivos outra vez. As contagens dependem da paginação e das outras ações do perfil.
3. Deixe passar mais de dois minutos após a primeira consulta e atualize. Espere a leitura completa. Com autorização de escrita, altere apenas um cartão novo de treino por outra sessão e confira que a nova revisão e o texto aparecem imediatamente na próxima consulta. Verifique os commits. Atualizar por si só não cria nenhum.
4. Dentro do prazo da cópia, siga a [prova de revogação](revogacao.md#prova-c--retirar-a-leitura-mantendo-a-participação-na-organização). A próxima operação da pessoa sem leitura precisa retirar o quadro da tela. A conta titular continua autorizada. Se houver autorização para desconectar o workspace isolado, desconecte e reconecte, depois confira que a próxima leitura volta à origem.
5. Encerre as sessões, retire permissões temporárias e restaure as configurações previstas pelo ensaio. Preserve os históricos. Registre apenas duração, contagens, categorias de falha e cobertura. Para comparar, separe leituras completas, repetições e edições.

**Parada e recuperação.** Diante de conteúdo indevido, suspenda o acesso ao ambiente afetado e siga o [procedimento de privacidade](../operacao/suporte.md#teste-de-privacidade-para-o-beta). Em erro ou limite, pare a carga, aguarde o prazo indicado e confira o Git antes de repetir uma alteração. Um reinício da API descarta cópias e sessões. Preserve volumes, fila, diário e chaves. Para falha de coerência, compare a ponta da branch e a revisão entregue em um laboratório autorizado e repita a prova isolada. Não use o cache como backup.
