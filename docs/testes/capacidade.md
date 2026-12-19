# Capacidade antes do primeiro grupo

Use a [avaliação da etapa 4](../operacao/primeiro-grupo.md) como folha de resultados. A pessoa que mede registra a revisão do código, o digest das imagens, data, arquitetura, limites, ambiente e contagens agregadas. Separe as rodadas locais, as simulações do provedor e o ensaio hospedado. Use somente dados inventados.

## Prova local sem conta

Na raiz do projeto, use Python 3, Linux com cgroup v2 e `memory.peak`, Docker e Compose com suporte a `!reset`, `--wait` e `volumes -q`. Reserve disco para as imagens e execute sem outras compilações. A construção pode baixar dependências. Os serviços executam em rede interna sem portas publicadas, sem arquivo de ambiente e sem Apps.

```sh
python3 -B -m unittest discover -s scripts -p 'test_*.py'
python3 -B scripts/capacidade.py
```

1. O [controlador](../../scripts/capacidade.py) valida [os limites](../../compose.ensaio.yaml) e [o isolamento](../../compose.capacidade.yaml) antes de subir um projeto aleatório. A primeira linha identifica o projeto. O [teste básico](../../scripts/ensaio_local.mjs) verifica o guia sem login, cabeçalhos, rotas desligadas e 40 leituras de aquecimento.
2. O [cliente Node](../../scripts/carga_local.mjs) usa somente a API interna da demonstração. Confira 80 leituras com dez cartões, 90 criações sequenciais em três quadros e 90 commits. Cada descrição nova contém um marcador aleatório e 1.024 letras. Cada resposta deve conservar os IDs e as referências únicas.
3. Com cem cartões, espere 10, 40, 80 e 160 leituras. Reinicie pelo próprio roteiro e espere mais 80. Os clientes iniciam juntos e cada um faz dez leituras sucessivas, sem intervalo artificial. Há uma leitura de referência por lote fora do cronômetro. A resposta inclui o histórico. Compare o resumo do conteúdo, a ponta, a contagem, a ausência de encerramento por memória e o resultado de `git fsck --full`. O script exige ausência do marcador nos logs dos dois serviços.
4. Guarde apenas os totais. O tempo inclui transporte interno, leitura, interpretação e comparação pelo cliente. O p95 usa a posição arredondada para cima na lista ordenada. Com dez amostras ele coincide com o máximo. Os bytes correspondem ao corpo recebido após decodificação HTTP. O tempo de CPU inclui os processos da API e do Git no contêiner. O pico de memória acumula desde a criação do grupo de controle até a coleta e pode reiniciar junto com o serviço.
5. O controlador remove os dois volumes descartáveis no fim, inclusive se o teste falhar. O Docker conserva as imagens de build. Para liberar espaço, confira e retire somente as tags de front e back do projeto aleatório impresso. Diante de erro, interrompa a avaliação, confira cgroup, disco, saúde e limites e repita em projeto novo. Se o processo for interrompido à força, confira em `docker compose ls -a` o nome exato impresso e os rótulos dos recursos. Só para esse projeto, use `docker compose --env-file /dev/null -p NOME_IMPRESSO -f compose.ensaio.yaml -f compose.capacidade.yaml down --volumes`. Nunca aplique a limpeza a uma instalação persistente. Não envie logs brutos ao atendimento.

## Backup e respostas simuladas

Em outro projeto novo, sem o complemento do GitHub, execute os comandos separadamente. Os projetos abaixo são exclusivos do exercício. Ao repetir, escolha nomes livres.

```sh
docker compose -p uaitatu-aula33 build back
docker compose -p uaitatu-aula33 run --rm --no-deps back dotnet test --no-restore -m:1 --filter 'FullyQualifiedName~Capacity' --logger 'console;verbosity=detailed'
docker compose -p uaitatu-aula33 down
docker compose -p uaitatu-aula33-ui -f compose.ui.yaml build ui
docker compose -p uaitatu-aula33-ui -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern='limite do GitHub|backup recusado|recusa ao mover' kanban.test.mjs
```

- [CapacityTests](../../back/tests/UaiTatu.Tests/CapacityTests.cs) inicia o bundle junto com 8 ou 16 consultas, restaura em outro diretório e confere o histórico. A entrada pausada preserva uma ativação, uma liberação e as posições 1 e 2. O SDK e o Git local têm condições diferentes das imagens compiladas. O tempo registrado termina antes da restauração.
- [GitHubCapacityTests](../../back/tests/UaiTatu.Tests/GitHubCapacityTests.cs) injeta respostas HTTP fictícias na aplicação. Confira chamadas REST, GraphQL e conteúdos únicos, recusa comum, espera e retomada. O [Chromium](../../front/tests/browser/kanban.test.mjs) deve mostrar o tempo, ocultar o quadro se a leitura ou movimento perder confirmação e preservar o cartão na posição inicial após uma nova consulta autorizada. Um backup ocupado localmente recebe aviso próprio. Não provoque esgotamento no GitHub.
- Para separar o custo inicial do custo das sete repetições, use o [manual de leituras repetidas](leituras-repetidas.md). A prova local com a demonstração não exercita o cache do Kanban individual.
- Se algum resultado divergir, confira primeiro o número de páginas simuladas, os limites do leitor e a revisão. Preserve a revalidação de acesso antes e depois da consulta. Para falhas do fluxo, siga o [roteiro de recuperação](automacoes.md). Use também a [suíte completa](../../README.md#verificar-a-entrega).

## Login fictício nas imagens compiladas

A prova adicional reutiliza o [teste HTTP](../../front/tests/login.mjs) com o front de produção. Execute no Linux a partir da raiz, em Bash ou Zsh. A composição temporária abaixo habilita somente login fictício, com teto zero e nenhuma porta publicada. Nunca substitua o exemplo por uma credencial real. O cliente local para no redirecionamento, simula a recusa e confere a rejeição de uma origem externa.

```sh
(
  set -e
  L=$(mktemp -d)
  export L
  printf 'somente-ensaio' > "$L/ficticio"
  chmod 644 "$L/ficticio"
  cat > "$L/login.yaml" <<'YAML'
services:
  back:
    environment:
      UAITATU_BETA_CAPACITY: "0"
      UAITATU_ORIGIN: http://localhost:3001
      UAITATU_GITHUB_CLIENT_ID: app-ficticia
      UAITATU_GITHUB_CLIENT_SECRET_FILE: /run/secrets/ficticio
    secrets:
      - ficticio
secrets:
  ficticio:
    file: ${L}/ficticio
YAML
  export COMPOSE_FILE="compose.ensaio.yaml:compose.capacidade.yaml:$L/login.yaml"
  export COMPOSE_PROJECT_NAME="uaitatu-cap4auth-$(date +%s)"
  printf 'Pasta %s, projeto %s\n' "$L" "$COMPOSE_PROJECT_NAME"
  docker compose --env-file /dev/null up -d --build --wait
  docker compose --env-file /dev/null exec -T front node --input-type=module - < front/tests/login.mjs
  docker compose --env-file /dev/null down
)
```

Espere a confirmação de entrada, redirecionamento, recusa e origem. Em falha, confira a leitura do arquivo fictício, a saúde da API e a origem. Anote a pasta e o projeto temporários antes de sair. Repita o `down` com o mesmo projeto e arquivos se necessário. Remova somente os dois volumes e os arquivos temporários desse exercício após conferir a identificação.

## Ensaio no ambiente candidato

**Pendente no provedor.** Comece pelo [laboratório privado e pelas cotas](hospedagem.md). Uma pessoa ou agente com autorização para administrar o laboratório confere as regras no dia da prova. Siga o [manual do Cloud Run](cloud-run.md). Exige custos e recursos autorizados, região com capacidade, HTTPS estável sob controle, cópia recuperável fora da máquina, duas Apps isoladas, contas e repositórios fictícios autorizados. Uma autorização para um teste anterior já encerrado não mantém um túnel ou convites ativos.

1. Confira processamento em repouso, tráfego, armazenamento, endereço, DNS, certificado, cópias e destino dos logs. Registre o que ocorre na franquia e na perda da máquina. Se houver despesa não autorizada, dependência de crédito temporário ou exposição de conteúdo, pare antes de provisionar. Calcule o pior mês com 744 horas e some todos os recursos compartilhados.
2. Suba uma implantação isolada com banco próprio e `UAITATU_BETA_CAPACITY=0`. Verifique o guia público por HTTPS sem sessão e compare com [FORMATO.md](../../FORMATO.md). Execute o [exercício de recuperação](backup.md) em outro diretório sem a origem nem o código da aplicação. Teste a [fila pausada e retomada](ensaio-local.md#fila-identidade-e-pausa) só no laboratório. Voltar o teto a zero conserva vagas já liberadas.
3. Com dois participantes fictícios e um administrador, comece por uma leitura. Intercale leitura, edição autorizada e um download durante acesso simultâneo. Registre por intervalo a quantidade de operações, latência, erros por categoria, memória, CPU, disco temporário, bytes de saída e saldo de API por tipo de credencial, sem IDs. Acrescente concorrência gradualmente. Use um período de atividade e outro de ociosidade que cubra a regra do provedor. Meça a jornada completa pelo HTTPS, incluindo o login e o tempo até a confirmação do Git.
4. Feche todas as abas. Execute a [prova de eventos](automacoes.md) e compare horários, commits e posições. Interrompa e reinicie o consumidor com uma entrega pendente. Confira continuidade do diário e ausência de duplicação. Restaure uma cópia do banco em ambiente isolado sem habilitar um segundo consumidor. Revalide fila, aprovações, sessões encerradas e ponta antes de retomar. Ensaie a [privacidade do atendimento](../operacao/suporte.md#teste-de-privacidade-para-o-beta) com outra pessoa.
5. Projete o consumo do período inteiro com o pico observado, crescimento dos dados e margem explícita para os ativos, backups e retomadas. Registre hipóteses de frequência por pessoa e por workspace. Separe os limites por conta dos custos compartilhados. Se faltar evidência para qualquer recurso, mantenha a entrada pausada e anote o que medir na próxima rodada.

**Parada e recuperação.** Em vazamento, falha de autorização, risco de gasto, indisponibilidade, limite, revisão discrepante ou lacuna, cesse a carga. Pause novas liberações, preserve banco, volumes e históricos, respeite a espera informada e confira o Git antes de repetir uma operação. Em lacuna, siga a [recuperação do diário](../../MANUTENCAO.md#processamento-das-entregas). Desative eventos de teste, revogue vínculos e acessos temporários, restaure a configuração anterior e confirme a ausência de recursos faturáveis. Nunca zere o diário ou a fila para recuperar uma execução.
