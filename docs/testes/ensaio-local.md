# Ensaio local antes do HTTPS

Use a raiz do aplicativo e um projeto Compose exclusivo. O [arquivo de ensaio](../../compose.ensaio.yaml) opera sozinho. O único endereço publicado fica no loopback. O Kanban usa dados fictícios compartilhados com qualquer processo que consiga acessar essa porta. Mantenha esta composição fora da internet e dos complementos com credenciais.

Para medir o crescimento de dez para cem cartões e conferir a integridade após reiniciar, use o [ensaio de capacidade](capacidade.md). Ele acrescenta um arquivo de Compose para retirar a porta e criar uma rede interna em outro projeto.

## Imagens compiladas e carga de leitura

Em Linux com Docker Compose, use uma porta livre. Se necessário, exporte `UAITATU_ENSAIO_PORT` antes de iniciar. Confira a identificação do projeto antes de pará-lo.

```sh
(
  set -eu
  export COMPOSE_PROJECT_NAME=uaitatu-ensaio-local COMPOSE_FILE=compose.ensaio.yaml
  docker compose config --quiet
  docker compose up --build -d --wait
  docker compose ps
  docker compose exec -T front node --input-type=module - "$(sha256sum FORMATO.md | cut -d ' ' -f1)" < scripts/ensaio_local.mjs
  docker compose exec -T back sh -c 'test "$(id -u)" != 0 && test ! -w /app && git --version && test -z "$(dotnet --list-sdks)"'
  docker compose stats --no-stream --format '{{.Name}} {{.MemUsage}}'
  docker compose down
)
```

O [script](../../scripts/ensaio_local.mjs) exige modo de produção, usuário sem privilégios, resposta sem cache da página e da API, bloqueio de enquadramento, política de referência e o mesmo SHA-256 do guia público. O login individual e a rota de eventos devem estar desligados. Oito clientes internos fazem cinco leituras cada. Observe o percentil 95, o máximo e o total em milissegundos. Cada leitura precisa devolver a mesma revisão. O script não imprime quadros ou hashes privados.

Para conferir persistência, antes do `down`, leia com `docker compose exec -T back git --git-dir=/data/repo.git rev-parse HEAD`, reinicie com `docker compose restart`, aguarde a saúde em `docker compose ps` e compare a revisão. Repita o script. Os volumes de dados e proteção sobrevivem ao `down`. Se houver erro, guarde os volumes, confira a porta, os limites e a saúde dos serviços. Para investigar perda de estado, compare as revisões antes de repetir uma gravação.

Os alvos `release` dos Dockerfiles do [back](../../back/Dockerfile) e do [front](../../front/Dockerfile) usam o runtime ASP.NET com Git e o servidor Node compilado. Cada serviço tem teto de uma CPU, 512 MiB e 128 processos. A raiz é somente leitura, com escrita temporária e volumes explícitos. O Compose padrão segue em desenvolvimento. O teste local não mede franquias, tráfego público ou consumo de uma instalação no GitHub.

## Fila, identidade e pausa

1. Execute a [suíte Docker](../../README.md#verificar-a-entrega). Em [ActivationTests](../../back/tests/UaiTatu.Tests/ActivationTests.cs) confira os casos iniciados por `Waitlist` e `PersonalReservations`. No Chromium busque `fila antes`. Essas provas dispensam conta ou convite.
2. Para repetir no site, use o [login isolado](../../README.md#login-individual-com-github), um volume novo e capacidade zero. Entre como Ana, selecione **Consultar fila do beta** e depois **Entrar na fila do beta**. Repita a consulta. Saia e use outra conta autorizada. Aguarde posições 1 e 2. Nenhum repositório precisa estar instalado.
3. Reinicie o mesmo projeto com capacidade 1 e entre de novo. Ana vê a liberação e a segunda conta passa à posição 1. Volte a zero e confira que nenhuma vaga concedida foi retirada. Aumente o teto acumulado para 2 somente no laboratório para conferir a segunda liberação.
4. Com um repositório fictício autorizado e disponível, solicite a vaga para ele. Reconsulte pela instalação. A posição acompanha o destino. A fila pessoal volta a indicar ausência de reserva. Quem já entra em outro workspace ativo não consome a reserva. Confira que apenas a administração consegue confirmar a primeira ativação. Registre as posições sem nomes nem IDs.
5. Se a escolha já tiver sido registrada pela equipe, consulte a vaga do repositório. A reserva pessoal continua livre para outro destino. Não edite a ordem no JSON. Em caso de perda do volume, pause novas entradas e siga a [recuperação das admissões](../../MANUTENCAO.md#teste-da-primeira-ativação).

## Próxima prova externa

Antes de abrir vagas, siga o [ensaio de eventos](automacoes.md#ensaio-externo-com-duas-apps), o [teste de privacidade com duas pessoas](../operacao/suporte.md#teste-de-privacidade-para-o-beta), o [roteiro de interface](interface.md) e a [avaliação no ambiente candidato](../../MANUTENCAO.md#validação-da-infraestrutura-do-beta). Separe a configuração privada de login da demonstração. O URL de teste precisará receber somente o POST assinado. Preserve HTTPS de ponta a ponta para o navegador na publicação e configure a origem exata do login. Nenhum endereço externo é solicitado por este script.

## Entrada do webhook em loopback

Execute na raiz, com Docker Compose, Python 3 e a porta 3082 livre.

```sh
python3 -B scripts/ensaio_ingresso.py
```

Se o Docker esgotar as faixas automáticas de rede, siga a [orientação sobre a opção `--rede-interna`](tls-local.md#parada-e-recuperação). A opção funciona com ou sem túnel.

O [teste](../../scripts/ensaio_ingresso.py) cria um projeto de nome aleatório, sem importar o arquivo de ambiente do usuário. Gera um segredo de ensaio e dois arquivos que não são chaves válidas. A API chega a iniciar o consumidor, mas ele fica pausado antes de conseguir assinar a primeira chamada. Apenas a entrada e o back são iniciados. O teste descarta seu próprio volume temporário. Em interrupção abrupta identifique o nome aleatório no terminal e confira o projeto antes de encerrá-lo. Não reaproveite a remoção de volumes em uma instalação persistente.

O [complemento](../../compose.ingresso.yaml) usa a [configuração do Nginx](../../ops/ingresso.conf) sem privilégios, com o acesso normal fora dos logs. Ele só encaminha o corpo e a assinatura para o caminho exato. A entrada aceita HTTP apenas em `127.0.0.1:3082`. A [API](../../back/src/UaiTatu.Api/DeliveryWorker.cs) confere a assinatura do corpo original.

| Caso | Resultado esperado |
| --- | --- |
| POST assinado para `/api/github/events` | 202 sem cookie de resposta |
| Corpo modificado, assinatura ausente ou duplicada | 401 |
| Corpo acima de 256 KiB | 413 |
| GET no caminho de eventos | 405 |
| Consulta, barra final, caminho codificado, normalização, sessão de fila, workspace, saúde ou raiz | 404 |

Espere 14 casos aprovados. O teste procura marcadores do corpo, da consulta e do cookie nos logs dos serviços sem imprimi-los. A presença de um marcador interrompe a prova. O teste também confere a ausência do segredo e a política de cache. Uma execução local controlada não verifica logs do futuro provedor HTTPS.

Para o laboratório externo, somente após autorização, acrescente `-f compose.ingresso.yaml` aos arquivos do [ensaio real](automacoes.md#ensaio-externo-com-duas-apps). Deixe a porta interna do back sem publicação. Use uma terminação HTTPS sob controle da equipe, na mesma máquina, que encaminhe exclusivamente o POST para a entrada local. Preserve os bytes e o cabeçalho de assinatura. Desative registros de corpos, credenciais e consultas em todos os intermediários. Confira o destino de cada instalação. Se recriar o back, recrie também o ingresso para atualizar o endereço interno. Para interromper, desligue o encaminhamento externo e a assinatura do webhook e pare o consumidor. Preservar apenas o bloqueio da porta não interrompe a leitura autenticada de entregas já existentes.

## Túnel temporário com dados fictícios

**Antes de executar.** Confirme permissão para abrir uma entrada pública de teste, acesso à internet, Docker Compose, Python 3 e porta local 3082 livre. Use a raiz do aplicativo. O comando cria outro projeto, separado do ensaio de carga. Não aponte um túnel manual para o front, o back ou uma instância existente. Se a rede proíbe túneis, mantenha apenas a [prova local](#entrada-do-webhook-em-loopback).

**Efeito.** Qualquer pessoa que conheça o endereço temporário pode tentar fazer requisições. A Cloudflare pode ler os bytes fictícios e os cabeçalhos, inclusive a assinatura. O segredo de assinatura é exclusivo da execução e permanece local. Nenhuma configuração no GitHub é necessária. Não cadastre essa URL em nenhuma App, não copie os logs brutos do conector e não use dados de usuários.

1. Rode primeiro os testes sem rede. Eles simulam a resolução de nomes, as respostas e o encerramento em caso de erro.
2. Para a etapa externa, execute a segunda linha uma única vez. Anote só o nome do projeto gerado, no formato `uaitatu-ingresso-<dez caracteres hexadecimais>`, para conferir a limpeza. Não compartilhe a URL.

```sh
python3 -B -m unittest discover -s scripts -p 'test_tunel_ficticio.py'
python3 -B scripts/ensaio_ingresso.py --tunel-ficticio
```

3. Confira 14 casos HTTP antes de começar o túnel. O [script](../../scripts/tunel_ficticio.py) inicia o conector sem segredos, espera o registro da conexão e sonda o caminho por GET até receber 405. A descoberta tem prazo de 90 segundos, além do tempo de montagem e de eventuais requisições em andamento. A seguir ele verifica sete casos HTTPS com certificado válido.

| Tentativa pela internet | Resultado esperado |
| --- | --- |
| GET na raiz, em `/health` e em `/api/workspace` | Três respostas 404 |
| GET em `/api/github/events` | 405 |
| POST sem assinatura e POST alterado após a assinatura | Duas respostas 401 |
| POST assinado com os bytes originais | 202 |

4. Espere a indicação de sete casos aprovados, ausência dos marcadores de privacidade nos logs locais e saída com sucesso. O conector deve parar antes da conferência dos logs. O 202 só atesta o recebimento. O [ensaio real](automacoes.md#ensaio-externo-com-duas-apps) continua separado.
5. Confirme que o nome anotado não aparece em nenhuma das três listas. Em caso de erro repita essa conferência antes de iniciar outra tentativa.

```sh
docker ps -a --filter name=uaitatu-ingresso- --format '{{.Names}}'
docker network ls --filter name=uaitatu-ingresso- --format '{{.Name}}'
docker volume ls --filter name=uaitatu-ingresso- --format '{{.Name}}'
```

**Parada e recuperação.** Interrompa com Ctrl+C se a instância for inesperada. Aguarde a remoção automática. Em queda da máquina ou interrupção forçada, confira o nome exato do projeto nas listas e a etiqueta `com.docker.compose.project` de cada recurso no Docker. Pare primeiro o contêiner `tunel` desse projeto se ainda existir. Pare e remova somente os contêineres descartáveis identificados. Depois retire as redes e o volume desse mesmo ensaio. Em caso de dúvida sobre a origem, preserve os recursos e peça revisão. Nunca faça limpeza global.

Se o DNS ainda não localizar o nome, encerre a tentativa e repita mais tarde com um nome novo. Não altere o DNS do sistema, o firewall ou a verificação TLS. Em caso de redirecionamento, cookie, código inesperado ou marcador nos logs, suspenda o ensaio externo. Confira a [configuração do proxy](../../ops/ingresso.conf), a versão do conector e os 14 casos locais antes de tentar de novo. Registre só a classe da falha, os códigos HTTP e o resultado da limpeza.
