# Aula 37 — O que sobrevive ao desligamento?

Na [aula 36](36-mudanca-servidor.md), copiamos dois arquivos entre volumes. Agora imagine que o servidor suma logo depois de o GitHub aceitar o fechamento de uma tarefa. Outra instância recebe a próxima consulta. Como descobrir o que aconteceu sem fechar a mesma tarefa duas vezes?

## Antes de programar

Desenhe três caixas. No GitHub ficam os cartões, o histórico, as referências Git e as permissões. No PostgreSQL ficam a fila, as ativações, os vínculos e o diário que registra até onde as automações avançaram. Na memória do processo ficam os tokens de usuário, as sessões, a demonstração e o cache. Um login pode ser solicitado de novo. Recriar o cadastro vazio pode conceder uma vaga indevida ou perder o vínculo. O backup administrativo do workspace cobre o Git. A operação do servidor exige uma segunda cópia.

## Reconstrução a partir da aula 36

1. Mantenha os contratos do núcleo C# e acrescente Npgsql na [infraestrutura](../../back/src/UaiTatu.Infrastructure/UaiTatu.Infrastructure.csproj). Atualize as [versões](../../back/Directory.Packages.props) e os arquivos de travamento. O primeiro restore detectou uma [dependência vulnerável](https://github.com/advisories/GHSA-jhxf-6qff-p2jg). A versão corrigida foi fixada sem desabilitar o alerta. Confira o restore travado no [Dockerfile](../../back/Dockerfile).
2. Crie as duas linhas de [estado](../../ops/estado.sql) em banco de treino. No [adaptador](../../back/src/UaiTatu.Infrastructure/PostgresState.cs), use uma transação com `FOR UPDATE` para que duas pessoas não recebam a mesma posição. Uma exceção antes da confirmação deve desfazer a inscrição. Ligue esse caminho a [AdmissionStore](../../back/src/UaiTatu.Infrastructure/AdmissionStore.cs). Mantenha o caminho de arquivos para o desenvolvimento.
3. Imagine dois despertadores tocando juntos. Em [DeliveryStore](../../back/src/UaiTatu.Infrastructure/DeliveryStore.cs), só o consumidor que obteve o bloqueio da sessão PostgreSQL continua. Ele confirma cada etapa do diário antes do próximo efeito externo. A consulta seguinte usa a revisão no GitHub para resolver uma resposta perdida. Guarde também o próximo horário permitido pelo GitHub. Esperar apenas em memória perderia esse horário no reinício.
4. Em [Deployment](../../back/src/UaiTatu.Api/Deployment.cs) separe o processo que atende pessoas do que recebe `POST /internal/poll`. No [Program](../../back/src/UaiTatu.Api/Program.cs) deixe o temporizador interno ligado na VPS. No Cloud Run, um [agendamento autenticado](https://docs.cloud.google.com/run/docs/triggering/using-scheduler) chama o consumidor. A [rota de eventos](../../front/src/routes/api.github.events.ts) transporta bytes para validar a assinatura. Confirmar o recebimento com 202 ainda não move um cartão.
5. Abra o [gerador](../../scripts/cloud_run.py) e o [Compose da VPS](../../compose.vps.yaml). Siga a porta do front até a API em cada um. Compare a identidade do agendador com a do consumidor e procure quem lê cada segredo. O Caddy termina o HTTPS na VPS. No Cloud Run a plataforma recebe a conexão externa.

## Laboratório sem conta de nuvem

Use os [pré-requisitos e a limpeza](../testes/cloud-run.md#prova-local). Na raiz, gere exemplos locais e rode o ensaio sem credenciais.

```sh
AULA=$(mktemp -d)
python3 -B scripts/cloud_run.py ops/cloud-run.example.json "$AULA/servicos"
python3 -B -m unittest discover -s scripts -p 'test_cloud_run.py'
python3 -B scripts/ensaio_publicacao.py
```

Leia os dois manifestos em `$AULA/servicos`. Procure a porta de entrada e as referências do Secret Manager. Espere apenas o front como entrada do serviço web e três segredos no consumidor. O número da versão não é a senha. Os exemplos não criam contas. Retire a pasta temporária do exercício ao terminar.

No [teste de integração](../../back/tests/UaiTatu.Tests/DeploymentTests.cs), acompanhe as dez inscrições, o pedido desfeito e a perda de resposta do GitHub simulado. Preveja o total de commits antes de ler as asserções. O [ensaio](../../scripts/ensaio_publicacao.py) bloqueia o acesso à origem, rejeita a cópia alterada, abre a íntegra e usa `pg_restore` em um destino vazio. A página deve responder por HTTPS. A fila e o diário devem permanecer idênticos. Se houver divergência, interrompa a troca e volte ao último estado confirmado.

**Correção.** Há posições de 1 a 10 sem repetição. O pedido desfeito pode ser feito de novo. Há dois commits ao todo, uma tarefa encerrada e uma única atualização do PR. A nova instância vê a pausa por cota. A igualdade das cópias comprova o transporte do estado, mas ainda precisamos conferir se a cópia é a mais recente.

**Variação.** Faça outra cópia da configuração de exemplo e troque o número da versão de `hook` por `latest`. Tente gerar uma pasta nova. O gerador deve recusar a configuração. Explique como uma rotação automática no meio da mudança dificultaria reproduzir a configuração antiga. Em seguida, proponha como voltar se a VPS já aceitou outro evento. A resposta deve recuperar o estado mais recente antes de reativar o agendamento.

**Próxima prova.** Consulte a [revisão medida](../../MANUTENCAO.md#cloud-run-e-futura-vps). O exercício foi local. A [validação externa](../testes/cloud-run.md#preparar-o-cloud-run) exige recursos, custos e exposição autorizados. Registre a latência, os saldos do GitHub e o tempo de recuperação em outra máquina sem divulgar identificadores, segredos ou conteúdo.
