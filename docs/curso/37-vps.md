# Aula 37 — O que sobrevive ao desligamento?

Na [aula 36](36-mudanca-servidor.md), copiamos dois arquivos entre volumes. Agora imagine que o servidor suma logo depois de o GitHub aceitar o fechamento de uma tarefa. Outra instância recebe a próxima consulta. Como descobrir o que aconteceu sem fechar a mesma tarefa duas vezes?

## Antes de programar

Desenhe três caixas. No GitHub ficam os cartões, o histórico, as referências Git e as permissões. No PostgreSQL ficam a fila, as ativações, os vínculos e o diário que registra até onde as automações avançaram. Na memória do processo ficam os tokens de usuário, as sessões, a demonstração e o cache. Um login pode ser solicitado de novo. Recriar o cadastro vazio pode conceder uma vaga indevida ou perder o vínculo. O backup administrativo do workspace cobre o Git. A operação do servidor exige uma segunda cópia.

## Reconstrução a partir da aula 36

1. Mantenha os contratos do núcleo C# e acrescente Npgsql na [infraestrutura](../../back/src/UaiTatu.Infrastructure/UaiTatu.Infrastructure.csproj). Atualize as [versões](../../back/Directory.Packages.props) e os arquivos de travamento. O primeiro restore detectou uma [dependência vulnerável](https://github.com/advisories/GHSA-jhxf-6qff-p2jg). A versão corrigida foi fixada sem desabilitar o alerta. Confira o restore travado no [Dockerfile](../../back/Dockerfile).
2. Crie as duas linhas de [estado](../../ops/estado.sql) em banco de treino. No [adaptador](../../back/src/UaiTatu.Infrastructure/PostgresState.cs), use uma transação com `FOR UPDATE` para que duas pessoas não recebam a mesma posição. Uma exceção antes da confirmação deve desfazer a inscrição. Ligue esse caminho a [AdmissionStore](../../back/src/UaiTatu.Infrastructure/AdmissionStore.cs). Mantenha o caminho de arquivos para o desenvolvimento.
3. Imagine dois despertadores tocando juntos. Em [DeliveryStore](../../back/src/UaiTatu.Infrastructure/DeliveryStore.cs), só o consumidor que obteve o bloqueio da sessão PostgreSQL continua. Ele confirma cada etapa do diário antes do próximo efeito externo. A consulta seguinte usa a revisão no GitHub para resolver uma resposta perdida. Guarde também o próximo horário permitido pelo GitHub. Esperar apenas em memória perderia esse horário no reinício.
4. Em [Deployment](../../back/src/UaiTatu.Api/Deployment.cs), valide o perfil `vps`, o endereço HTTPS, os dois identificadores de Apps e os arquivos de credenciais. Se o arquivo de senha do PostgreSQL foi indicado mas o perfil estiver ausente, interrompa a partida. Confira no [Program](../../back/src/UaiTatu.Api/Program.cs) onde a API inicia o [consumidor](../../back/src/UaiTatu.Api/DeliveryWorker.cs). Ele continua em execução quando você fecha o navegador. A [rota de eventos](../../front/src/routes/api.github.events.ts) encaminha os bytes para validar a assinatura. O recibo 202 confirma a entrada do evento. O consumidor consulta o GitHub para decidir o que gravar.
5. Abra o [Compose da VPS](../../compose.vps.yaml). Siga uma requisição desde o [Caddy](../../ops/Caddyfile), que recebe HTTPS na porta 443, até o front na porta 3001 e a API na 8080. Quais serviços enxergam a rede do banco? Qual deles recebe as chaves do GitHub? Na primeira inicialização do volume, o [script](../../ops/iniciar-vps.sh) cria um usuário que pode ler e atualizar as duas linhas. No reinício, é preciso manter o volume.

## Laboratório local

Use os [pré-requisitos e a limpeza](../testes/vps.md#prova-local). Na raiz, em um terminal sem variáveis de implantação exportadas, confira os serviços sem iniciar o Compose de produção. Em seguida execute os testes com credenciais fictícias.

```sh
docker compose --env-file ops/vps.env.example -f compose.vps.yaml config --services
python3 -B -m unittest discover -s scripts -p 'test_vps.py'
python3 -B scripts/ensaio_publicacao.py
```

Espere quatro serviços, `https`, `front`, `back` e `db`. Só `https` publica portas na configuração de produção. A rede `dados` conecta `db` e `back`. Apenas `back` recebe os arquivos das Apps. O ensaio remove as portas públicas e isola as redes antes de iniciar os contêineres.

No [teste de integração](../../back/tests/UaiTatu.Tests/DeploymentTests.cs), acompanhe as dez inscrições, o pedido desfeito e a perda de resposta do GitHub simulado. Preveja o total de commits antes de ler as asserções. O [ensaio](../../scripts/ensaio_publicacao.py) bloqueia o acesso à origem, rejeita a cópia alterada, abre a íntegra e usa `pg_restore` em um destino vazio. A página deve responder por HTTPS. A fila e o diário devem permanecer idênticos. Se houver divergência, interrompa a troca e volte ao último estado confirmado.

**Correção.** Há posições de 1 a 10 sem repetição. O pedido desfeito pode ser feito de novo. Há dois commits ao todo, uma tarefa encerrada e uma única atualização do PR. A nova instância vê a pausa por cota. A igualdade das cópias comprova o transporte do estado, mas ainda precisamos conferir se a cópia é a mais recente.

**Variação.** Uma entrega chegou depois da cópia e a VPS parou. Explique por que subir um banco vazio, mesmo com todos os cartões disponíveis no GitHub, pode perder uma aprovação. Localize `checked_at` e `retry_at` no SQL e compare o que a [consulta de conferência](../testes/vps.md#conferir-o-estado) verifica além dos cartões. Para voltar, recupere o estado mais recente, confira o histórico no GitHub e mantenha apenas um consumidor ativo. Se faltar histórico, interrompa e reconcilie.

**Prova histórica da VPS.** A [avaliação do Railway](../../MANUTENCAO.md#prontidão-para-o-railway) registra a direção atual. Consulte o [resultado local](../../MANUTENCAO.md#hospedagem-na-vps). A [validação na Hostinger KVM 2](../testes/vps.md#preparar-a-máquina) exige recursos, custos e exposição autorizados. Registre a latência, os saldos do GitHub e o tempo de recuperação em outra máquina sem divulgar identificadores, segredos ou conteúdo.
