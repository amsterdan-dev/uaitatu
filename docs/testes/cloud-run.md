# Cloud Run agora, VPS depois

[Decisão e limites](../../DECISOES.md#cloud-run-e-futura-vps) · [resultado](../../MANUTENCAO.md#cloud-run-e-futura-vps) · [aula 37](../curso/37-cloud-run.md)

O ensaio local funciona sem projeto Google. Os passos externos alteram recursos e podem gerar cobrança mesmo com zero usuários. Execute-os apenas no ambiente aprovado pelo titular, com destino, tratamento de dados e despesas conhecidos. A VPS provável é a Hostinger KVM 2. Confira arquitetura, recursos, espaço para restauração e capacidade na data da contratação.

## Prova local

Use Linux, Docker Engine recente com modo de rede `isolated`, Compose v2 com `--wait`, OpenSSL 3 com CMS e Python 3.10+. Reserve os blocos de documentação 192.0.2.0/28 e 198.51.100.0/28 para a prova. O build e o download de dependências e imagens precisam de internet na primeira vez. A execução ocorre sem portas publicadas, em redes internas. Use um daemon Docker local de confiança. Não rode duas cópias simultâneas.

```sh
python3 -B -m unittest discover -s scripts -p 'test_cloud_run.py'
python3 -B scripts/ensaio_publicacao.py
```

O [ensaio](../../scripts/ensaio_publicacao.py) usa segredos descartáveis, PostgreSQL 17, dois perfis do mesmo back e o front compilado. Aguarde a confirmação de concorrência, rotas e restauração. A [prova HTTP](../../scripts/prova_publicacao.mjs) inicia o OAuth sem seguir o redirecionamento, confere cookie, origem, assinatura, limite de tamanho e separação do consumidor. O prazo de cota criado pelo teste impede uma consulta externa. Há também teste com GitHub simulado dentro do [.NET](../../back/tests/UaiTatu.Tests/DeploymentTests.cs). O script encerra o projeto e remove só seus volumes e imagens de ensaio. Em interrupção, confira pelo nome aleatório impresso os contêineres, redes, volumes e tags que sobraram. Remova só esses recursos depois de verificar os rótulos do projeto. Em conflito de rede, use um daemon separado. Não limpe recursos de outras aplicações.

## Preparar o Cloud Run

### 1. Verificar limites e identidades

Escolha um projeto dedicado, região próxima do banco e repositório Docker privado no Artifact Registry. Registre quem pode publicar e operar. Confira faturamento, [preços do Cloud Run](https://cloud.google.com/run/pricing), limites de CPU, conexões ao banco, armazenamento, saída, banco em repouso, imagens antigas, agendamentos, segredos, registros e backups. Uma agenda por minuto pode iniciar 44.640 chamadas em 31 dias. Uma chamada pode consultar várias entregas do GitHub. Configure alertas e uma pessoa responsável por interromper a carga. [Orçamentos do Google](https://docs.cloud.google.com/billing/docs/how-to/budgets) alertam sobre gastos. Não conte com corte imediato nem com franquias exclusivas.

Habilite as APIs do Cloud Run, Secret Manager, Artifact Registry e Cloud Scheduler. Crie no projeto três contas de serviço sem chaves baixadas. O publicador precisa poder usar as identidades correspondentes. Limite escrita no registro ao publicador e confira a leitura das imagens pelo agente do Cloud Run.

| Conta | Onde usar | Acesso mínimo na aplicação |
| --- | --- | --- |
| `uaitatu` | serviço web | `roles/secretmanager.secretAccessor` apenas nos cinco segredos abaixo |
| `uaitatu-poll` | consumidor | o mesmo papel só em `postgres`, `data-key` e `code-key` com o prefixo `uaitatu-` |
| `uaitatu-agenda` | identidade OIDC do agendador | `roles/run.invoker` apenas em `uaitatu-poll` |

Antes de usar credenciais, confira [registros automáticos](https://docs.cloud.google.com/run/docs/logging) e destinos de exportação, inclusive os herdados. URLs de callback podem trazer código OAuth e estado. Configure a exclusão de registros de requisição nos destinos pertinentes, por exemplo `resource.type="cloud_run_revision" AND resource.labels.service_name="uaitatu" AND log_id("run.googleapis.com/requests")`. Teste com um parâmetro fictício exclusivo no callback. Procure o marcador em todos os registros, traces e proxies. Bloqueie o uso real se não conseguir assegurar a privacidade. Mantenha métricas agregadas de erro, custo e latência.

### 2. Preparar PostgreSQL e segredos

Use PostgreSQL 17 dedicado, com recuperação e cópia externa testadas, perto dos serviços. O Cloud Run requer um endereço acessível, certificado de uma autoridade confiável na imagem e nome de servidor verificável. Prefira rede privada e configure o acesso VPC correspondente no ambiente se necessário. O modelo básico não configura VPC, conector Cloud SQL ou endereço fixo de saída. Não abra o banco para toda a internet para contornar a conectividade. Use conexão direta ou pool por sessão. O bloqueio do consumidor depende de uma [sessão PostgreSQL](https://www.postgresql.org/docs/17/explicit-locking.html#ADVISORY-LOCKS). Cada processo tem pool de até oito conexões e o consumidor usa outra direta. Reserve margem para trocas de revisão e administração.

Em banco **novo**, crie o login restrito `uaitatu_app` com senha forte pelo gerenciador do banco. Use uma função proprietária separada e um perfil libpq privado `uaitatu-admin` com `sslmode=verify-full`, sem senha na linha de comando. Execute uma única vez, perto da primeira consulta de entregas.

```sh
PGSERVICE=uaitatu-admin psql -X -v ON_ERROR_STOP=1 -f ops/estado.sql
PGSERVICE=uaitatu-admin psql -X -v ON_ERROR_STOP=1 \
  -c 'GRANT SELECT, UPDATE ON public.uaitatu_state_v1 TO uaitatu_app'
```

Confira que o login pode conectar e usar o esquema público, sem criar objetos, apagar linhas ou administrar o banco. O [SQL](../../ops/estado.sql) recusa tabela já existente. Bancos restaurados usam os registros de origem. Não reinicialize o diário. Se houver instalação legada em arquivos, pare e preserve os [dois arquivos juntos](mudanca-servidor.md). Não existe conversão automática. Planeje importação e verificação isoladas antes da troca. Não leve dados de desenvolvimento para produção.

Crie [versões no Secret Manager](https://docs.cloud.google.com/run/docs/configuring/services/secrets) a partir de arquivos privados externos ao checkout, por exemplo `gcloud secrets versions add uaitatu-hook --project="$PROJETO" --data-file="$PASTA_PRIVADA/hook"` após criar o segredo vazio. Mantenha chaves antigas até confirmar a reversão. Não use segredos de desenvolvimento ou de instalações de terceiros.

| Segredo | Valor |
| --- | --- |
| `uaitatu-postgres` | conexão Npgsql do login restrito, por exemplo `Host=db.example.org;Database=uaitatu;Username=uaitatu_app;Password=VALOR_FICTICIO;SSL Mode=VerifyFull` |
| `uaitatu-data-key` e `uaitatu-code-key` | PEM RSA privado da App de dados e da Automations, respectivamente |
| `uaitatu-oauth` | Client Secret OAuth da App de dados |
| `uaitatu-hook` | segredo aleatório da Automations com pelo menos 32 bytes, igual ao configurado no GitHub |

### 3. Preparar as imagens e os manifestos

Use a revisão testada, sem arquivos privados nos contextos. Defina `PROJETO`, `REGIAO` e `VERSAO` no shell. Use uma versão inédita. Os comandos abaixo enviam **imagens privadas** ao registro aprovado, sem publicar um site.

```sh
set -eu
REGISTRO="${REGIAO:?}-docker.pkg.dev/${PROJETO:?}/uaitatu"
gcloud auth configure-docker "$REGIAO-docker.pkg.dev"
for parte in front back; do
  imagem="$REGISTRO/$parte:${VERSAO:?}"
  docker build --platform linux/amd64 --target release -t "$imagem" "$parte"
  docker push "$imagem"
done
```

Registre os dois digests enviados. Copie [cloud-run.example.json](../../ops/cloud-run.example.json) para pasta privada. Substitua projeto, número do projeto como texto, região, imagens completas com `@sha256:…`, Client IDs das Apps em `dados` e `codigo` e números das versões como texto. Mantenha `vagas` em zero. O campo opcional `origem` aceita endereço HTTPS sem barra final, por exemplo um domínio já conectado e validado. Sem ele o gerador prevê a [URL padrão](https://docs.cloud.google.com/run/docs/triggering/https-request). O exemplo usa valores inventados.

```sh
python3 -B scripts/cloud_run.py "$PASTA_PRIVADA/config.json" "$PASTA_PRIVADA/manifestos"
```

A pasta de saída deve ser nova. Revise os dois [manifestos de serviço v1](https://docs.cloud.google.com/run/docs/reference/yaml/v1), escritos em sintaxe JSON compatível com YAML. O front recebe a porta 8080 e chama a API em 127.0.0.1:8081. O [volume temporário](https://docs.cloud.google.com/run/docs/configuring/services/in-memory-volume-mounts) de 128 MiB em `/ram` recebe o backup Git durante sua verificação. Ele consome memória. Revalide no destino a escrita pelo usuário da imagem e o maior bundle permitido.

### 4. Instalar primeiro em modo privado

Use serviços **novos**. `replace` substitui configuração e encaminha o tráfego para a revisão nova. Em atualização, exporte antes a configuração, as permissões e os digests anteriores, pause a agenda e programe manutenção. Uma política IAM existente pode continuar pública. Inspecione vínculos diretos e herdados antes e depois.

```sh
for servico in uaitatu-poll uaitatu; do
  gcloud run services replace "$PASTA_PRIVADA/manifestos/$servico.yaml" \
    --project="$PROJETO" --region="$REGIAO"
  gcloud run services get-iam-policy "$servico" --project="$PROJETO" --region="$REGIAO"
  gcloud run services describe "$servico" --project="$PROJETO" --region="$REGIAO" \
    --format='value(status.url)'
done
```

Confirme a URL web exata e as sondas de inicialização. Se a origem diferir, corrija a configuração, gere outra pasta e reaplique antes do OAuth. O acesso de rede do site permite internet, mas o IAM continua ativo. Acesse inicialmente com identidade autorizada. Anônimos devem ser recusados. Nunca conceda acesso público ao consumidor. Ele confia na [entrada interna do Cloud Run](https://docs.cloud.google.com/run/docs/securing/ingress) e no IAM. Não exponha sua porta por outro caminho.

Configure o [Cloud Scheduler com OIDC](https://docs.cloud.google.com/run/docs/triggering/using-scheduler) no **mesmo projeto** usando a URL padrão do consumidor. O comando de criação já inicia a agenda. Execute somente com Apps do ambiente autorizado e após excluir outro consumidor ativo. Em um laboratório sem permissão de escrita em repositórios reais, confira primeiro o GET de saúde do serviço por uma origem interna autorizada.

```sh
POLL=$(gcloud run services describe uaitatu-poll --project="$PROJETO" --region="$REGIAO" --format='value(status.url)')
AGENDA="uaitatu-agenda@$PROJETO.iam.gserviceaccount.com"
gcloud run services add-iam-policy-binding uaitatu-poll --project="$PROJETO" --region="$REGIAO" \
  --member="serviceAccount:$AGENDA" --role=roles/run.invoker
gcloud scheduler jobs create http uaitatu-entregas --project="$PROJETO" --location="$REGIAO" \
  --schedule='* * * * *' --time-zone=UTC --http-method=POST --uri="$POLL/internal/poll" \
  --oidc-service-account-email="$AGENDA" --oidc-token-audience="$POLL" \
  --attempt-deadline=120s --max-retry-attempts=0
```

Confirme resposta 204 pelo agendador e progresso de `checked_at` e `status` na linha `deliveries`. Um 204 também pode representar trava ocupada ou pausa por cota. O processamento tem 100 segundos por invocação. Se o estado não avança, confira IAM, rede, limite do GitHub e a [continuidade do diário](../../MANUTENCAO.md#processamento-das-entregas). Não apague o cursor. Uma aplicação sem consulta por dias pode precisar de reconciliação antes da primeira entrega.

### 5. Provar a entrada e as automações

Somente após autorização de exposição, conceda acesso anônimo de invocação **apenas ao serviço web** para o domínio do ensaio. O papel em `allUsers` tornará também a URL padrão acessível. Se a política do projeto impedir, preserve a restrição. Sem liberação, mantenha callback e eventos reais pendentes.

1. Cadastre na App de dados a origem web seguida de `/auth/github/callback`. Na Automations use `/api/github/events`, validação SSL ativa, JSON e o segredo correspondente. Preserve os acessos preexistentes. Confira os [eventos e permissões do GitHub](eventos-reais.md) sem iniciar túnel nem consumidor local.
2. Confirme o guia público, o login com conta de treino, a rejeição de origem inválida e o logout. Uma reinicialização ou troca de instância pode pedir novo login. A afinidade é uma tentativa de manter a sessão. Nem a fila nem os vínculos podem sumir. O modo de demonstração é temporário.
3. De fora, exija recusa em `/internal/poll` e ausência de API geral em `/api/session`. Um evento com assinatura inválida deve retornar 401. O GitHub deve receber 202 para evento válido. Esse recibo sozinho não comprova uma automação. Com navegador fechado e repositórios de treino, confira a mudança uma única vez no Git, inclusive após reenvio. Refaça a [matriz do beta](capacidade.md#ensaio-no-ambiente-candidato), o [backup administrativo](backup.md) e o controle de acesso após revogação. Não altere vagas reais para testar.
4. Interrompa diante de cobrança imprevista, exposição de código OAuth, identidade indevida, lacuna, perda ou duplicação. Pause a agenda, restrinja o site, espere terminar o trabalho em curso e preserve os dados. Restaure a revisão compatível anterior e confira o estado antes de retomar. Ao encerrar o laboratório, remova só os callbacks, vínculos, eventos e acessos temporários criados. Após garantir a cópia recuperável, encerre recursos autorizados e confira custos residuais. Escala mínima zero não elimina o banco nem o agendamento.

## Mudança para a VPS

### Preparar sem atender tráfego

Use uma VPS Linux compatível com as imagens, Docker e Compose v2. Restrinja administração por SSH. Reserve 80 e 443 ao Caddy e confira as regras de entrada também no provedor. Use domínio sob seu controle. Se a origem antiga for `run.app`, ela não acompanha a mudança. Planeje atualizar URLs no GitHub, avisar as pessoas e revisar links em PRs antigos.

Transfira as mesmas imagens por digest do registro privado. Outra opção é etiquetar as duas imagens locais conferidas, usar `docker image save` e carregar por `docker image load` na VPS. Compare os IDs e a arquitetura. Leve [compose.vps.yaml](../../compose.vps.yaml) e a pasta `ops` com [Caddyfile](../../ops/Caddyfile), [estado.sql](../../ops/estado.sql), [iniciar-vps.sh](../../ops/iniciar-vps.sh) e [vps.env.example](../../ops/vps.env.example). Mantenha o script de início legível e sem bit de execução para ser carregado pelo entrypoint.

Copie o exemplo para `/etc/uaitatu/vps.env` em diretório restrito. Ajuste o host sem protocolo, os digests e os mesmos Client IDs. Zere as vagas novas. Reinstale os quatro segredos das Apps por canal privado. Para volume novo, gere duas senhas diferentes com `openssl rand -hex 32`, em arquivos privados criados sem sobrescrever outros. Aqui o arquivo da aplicação contém só a senha. A conexão sem TLS fica restrita à rede Docker interna na mesma máquina. Nunca publique 5432. Use ACLs nos arquivos conforme os UIDs reais das imagens. O usuário postgres precisa ler as duas senhas, o usuário app precisa ler só a senha da aplicação e os quatro segredos das Apps. Não torne arquivos reais legíveis para todos. Um volume existente não recria usuários ao mudar arquivos de senha.

Em shell limpo, sem variáveis do laboratório que sobreponham o arquivo, no diretório da entrega, execute somente o banco. Confira a ausência de projeto e volumes anteriores com o mesmo nome. Pare se houver colisão.

```sh
vps_uaitatu() {
  docker compose --env-file /etc/uaitatu/vps.env -p uaitatu-vps -f compose.vps.yaml "$@"
}
vps_uaitatu config --quiet
vps_uaitatu up -d --wait db
```

### Transferir o estado

Use uma janela de manutenção. Pause a agenda com `gcloud scheduler jobs pause uaitatu-entregas --project="$PROJETO" --location="$REGIAO"`. Restrinja o ingresso web e impeça chamadas manuais do consumidor. Aguarde o fim das operações, confirme ausência de escritores no banco e preserve o histórico de entregas do GitHub. Capacidade zero não bloqueia workspaces ativos. Não opere os dois destinos ao mesmo tempo.

Em máquina protegida, tenha um certificado RSA de recuperação conferido, com a chave privada guardada separadamente e fora do servidor. Use PostgreSQL 17, [OpenSSL CMS](https://docs.openssl.org/3.5/man1/openssl-cms/) e um diretório privado novo. Em Bash, defina `CERT` como caminho do certificado público. A cópia pode conter identificadores privados. Guarde-a cifrada fora da origem e registre a impressão por canal autenticado independente.

```bash
set -euo pipefail
umask 077
set -C
PGSERVICE=uaitatu-admin pg_dump -Fc --no-owner --no-acl -t public.uaitatu_state_v1 |
  openssl cms -encrypt -binary -aes-256-gcm -outform DER -recip "$CERT" \
    -keyopt rsa_padding_mode:oaep -keyopt rsa_oaep_md:sha256 > estado.cms
sha256sum estado.cms
```

Use somente cópia de origem confiável. Compare a impressão antes de abrir. O certificado público permite a qualquer pessoa criar outro envelope. [Restaurar um dump executa SQL](https://www.postgresql.org/docs/17/app-pgrestore.html). Abra em estação autorizada com `CHAVE` apontando para a chave de recuperação. Use área temporária privada em memória com espaço suficiente. Só transporte o arquivo aberto por canal seguro e sem persistência, por exemplo entrada padrão via SSH. Exija sucesso do OpenSSL **antes** de fornecer qualquer byte ao restaurador. Em caso de erro descarte o resultado parcial.

```sh
umask 077
TEMPORARIO=$(mktemp -d /dev/shm/uaitatu.XXXXXXXX)
openssl cms -decrypt -binary -inform DER -recip "$CERT" -inkey "$CHAVE" \
  -in estado.cms -out "$TEMPORARIO/estado.dump" || exit 1
```

Na VPS, use o banco auxiliar vazio `restauro`. O segundo comando lê do canal seguro pela entrada padrão. Se já houver um banco com esse nome, pare e investigue. Não use `--clean`.

```sh
vps_uaitatu exec -T db createdb -U postgres restauro
vps_uaitatu exec -T db pg_restore -U postgres -d restauro --single-transaction --no-owner --no-acl
vps_uaitatu exec -T db psql -X -U postgres -d restauro -v ON_ERROR_STOP=1 \
  -c 'GRANT SELECT, UPDATE ON public.uaitatu_state_v1 TO uaitatu_app'
```

Compare as duas linhas em sessões privadas na origem e no destino, sem publicar os resultados. Mantenha a evidência de origem junto do registro protegido da cópia para ensaiar a recuperação sem a máquina antiga.

```sql
SET TIME ZONE 'UTC';
SELECT name, encode(sha256(body),'hex'), status, checked_at, retry_at, consecutive_limits
FROM public.uaitatu_state_v1 ORDER BY name;
```

Depois de confirmar igualdade, retire arquivos abertos da área temporária. Mantenha a cópia cifrada. Sem conexões ativas, renomeie apenas o banco **recém-inicializado e vazio** para reserva. Se a segunda troca falhar, devolva o nome a `vazia`, mantenha a aplicação parada e verifique o erro.

```sh
vps_uaitatu exec -T db psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 \
  -c 'ALTER DATABASE uaitatu RENAME TO vazia' -c 'ALTER DATABASE restauro RENAME TO uaitatu'
```

### Trocar e voltar

Confirme o DNS, o firewall e o plano para callback e webhook. Com a origem ainda bloqueada, rode `vps_uaitatu up -d --wait`. O consumidor interno começa assim que a API sobe. O Caddy mantém os certificados em volume próprio. Verifique o HTTPS externo, a emissão e renovação de certificado, o novo login, a fila, a aprovação existente, o diário e a próxima entrega. Observe CPU, memória, disco, espera por cota e espaço de backup. Não encerre a origem nem assuma que a KVM 2 basta antes das medições.

Se houver falha, execute `vps_uaitatu stop https front back` e preserve o banco. Antes de qualquer escrita no destino, confirme igualdade e reverta o endereço e as permissões, retomando a agenda original com `gcloud scheduler jobs resume` e os mesmos parâmetros de nome, projeto e local. Depois de uma escrita, migre o estado mais novo de volta para banco vazio compatível e confira o Git e o diário antes de retomar. Se houver lacuna, interrompa e reconcilie. Não recoloque uma cópia antiga em produção. Nunca use `down -v` na VPS em operação.
