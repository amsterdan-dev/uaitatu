# UaiTatu no Railway

[Decisão](../../DECISOES.md#escolha-do-railway) · [Provas e pendências](../../MANUTENCAO.md#prontidão-para-o-railway) · [Aula 43](../curso/43-railway.md)

**Situação em 24/12/2026.** O projeto está preparado para o primeiro ensaio no provedor. A prova abaixo é local. Não houve implantação. Mantenha `UAITATU_BETA_CAPACITY=0`. Isso pausa novas liberações. Uma instalação acessível ainda permite visitar o site, iniciar login, entrar na fila e usar vagas já liberadas. A API inicia o consumidor mesmo sem visitas.

## Prova local sem conta

Use Linux, Python 3.10+, OpenSSL 3 com CMS, Docker Engine com redes `isolated` e Compose com `--wait`. Reserve os blocos 192.0.2.0/28 e 198.51.100.0/28. Execute na raiz com daemon confiável e espaço para imagens e volumes. Os builds podem baixar imagens e dependências. Os serviços rodam em redes internas, sem portas publicadas, sem ler o `.env` local e sem chamar as Apps. Não execute as duas provas de publicação ao mesmo tempo.

```sh
python3 -B -m unittest discover -s scripts -p 'test_railway.py'
python3 -B scripts/ensaio_publicacao.py --railway
```

O [ensaio](../../scripts/ensaio_publicacao.py) cria um projeto Compose com nome aleatório, duas redes, um volume, senhas, chaves e certificado descartáveis. Usa as últimas etapas dos Dockerfiles, portas diferentes dos exemplos e PostgreSQL 17 com TLS. A [prova HTTP](../../scripts/prova_publicacao.mjs) fala com o servidor do front pela rede local. A origem configurada é HTTPS fictícia. A conexão TLS do visitante até a borda do Railway só pode ser validada no destino.

- Espere as mensagens de inicialização do banco, concorrência, recuperação após falha, espera por cota e conferência das rotas. Um front com URL externa, porta inválida ou senha de banco deve recusar a partida.
- Confira a rejeição da origem incorreta, o redirecionamento OAuth sem segui-lo, o cookie seguro, a rejeição do retorno inválido, os cabeçalhos de privacidade e o webhook com assinatura válida, inválida e corpo excessivo. Nenhum código de login fictício ou segredo de webhook deve aparecer nos logs dos serviços. A prova também verifica que o ASP.NET não criou o diretório padrão de chaves no contêiner da API.
- O teste concede e retira `DELETE`, interrompe o PostgreSQL descartável, recupera o banco e depois interrompe a API. Confira a [matriz de saúde](#saúde-dos-serviços). Durante as falhas de dependência, o processo em execução deve continuar respondendo em `/health/live`. O teste cifra a cópia, rejeita alteração, bloqueia a origem, restaura em outro banco e volta a conferir os serviços e os dois estados.
- O sucesso termina com a confirmação da origem intacta. Para verificar a instalação histórica, repita [sem a opção do Railway](vps.md#prova-local). O HTTPS local desse modo é fornecido pelo Caddy.

Em erro, pare na primeira etapa indicada. Confira portas internas, permissões, redes disponíveis e versões. A limpeza automática remove o projeto de teste e as imagens nomeadas por ele. Após interrupção forçada, localize o nome **exato** impresso no início e confira os rótulos do Compose antes de remover somente os recursos dessa execução. Nunca aplique limpeza geral do Docker. Não publique a configuração expandida, variáveis, arquivos temporários nem logs brutos.

## Preparação para um ensaio autorizado

**Pare aqui enquanto a implantação estiver adiada.** Criar serviços, conectar o GitHub, mudar variáveis ou aprovar alterações pode iniciar uma construção ou gerar despesas. Confirme autorização para o plano, região, consumo contínuo, tráfego, armazenamento, cópias, acesso da plataforma às credenciais e exposição do laboratório. Combine orçamento, alertas, responsável pela parada e prazo para encerrar o teste. Use dados fictícios e restrinja o acesso. Não conecte um ambiente de PR às Apps ou ao banco de produção.

1. No ambiente autorizado, crie serviços separados com os nomes da tabela. Mantenha [implantação automática](https://docs.railway.com/deployments/github-autodeploys) e ambientes de PR desligados. Revise a revisão do Git e a origem do código antes de disponibilizar segredos. Use serviços vazios e revise as alterações pendentes antes de aplicá-las. O workflow [Verificar UaiTatu](../../.github/workflows/verificar.yml) só testa o código.
2. Confira as raízes do [monorepo](https://docs.railway.com/deployments/monorepo). Para serviços novos, use o painel. O Railway [descontinuou o Config as Code](https://docs.railway.com/config-as-code). Os arquivos [da API](../../back/railway.json) e [do front](../../front/railway.json) registram os valores de referência do formato antigo. Não preencha **Railway Config File**. Confirme o Dockerfile de cada raiz e use seus comandos padrão. Evite `ARG` de segredo ou variáveis globais compartilhadas.
3. Use uma região, uma réplica por serviço da aplicação e a [rede privada](https://docs.railway.com/networking/private-networking) do mesmo ambiente. Confira que a API e o banco estão sem domínio público e sem proxy TCP externo. Somente o front deve receber [HTTPS público](https://docs.railway.com/networking/public-networking). Defina antes o nome público que será usado na origem da API. Mantenha o acesso bloqueado até autorizar a abertura.
4. Configure o [PostgreSQL](https://docs.railway.com/databases/postgresql) dedicado com volume persistente e TLS. Prepare o banco conforme a próxima seção. Se já existir estado, comece pela [recuperação](#cópia-e-recuperação). Confira separadamente a política de retenção e a recuperação das credenciais.

| Serviço | Root Directory | Construção | Variáveis e porta |
| --- | --- | --- | --- |
| `Postgres` | Serviço separado | Imagem PostgreSQL compatível com TLS | Rede interna. Verifique `PGPORT` e `PGDATABASE`. |
| `api` | `/back` | [Dockerfile da API](../../back/Dockerfile) | [Modelo da API](../../ops/railway-api.env.example), `PORT=8080` |
| `front` | `/front` | [Dockerfile do front](../../front/Dockerfile) | [Modelo do front](../../ops/railway-front.env.example), `PORT=3001` e mesma porta de destino no domínio |

As duas imagens escutam em `::` e leem `PORT`. Para `api` e `front`, configure **Settings → Deploy → Healthcheck** com **HTTP**, **Path** `/health/live` e **Deploy timeout** de **120 s**. Se já digitou `/health`, substitua apenas o caminho. Mantenha **On Failure** com cinco tentativas, **Serverless** desligado, sobreposição de zero e 30 segundos para encerrar. Confira os valores em **Details** antes de qualquer aplicação. A API consulta as entregas em segundo plano. Reiniciar a API invalida as sessões em memória. Na troca de versão, confirme a saída do consumidor anterior e mantenha apenas um banco operacional ativo.

## Saúde dos serviços

O [Railway consulta o mesmo caminho na ativação e durante a execução](https://docs.railway.com/deployments/healthchecks) com a suspensão desativada. Falhas repetidas podem provocar reinícios. Por isso escolhemos `/health/live` nos dois processos. Se o banco ficar fora do ar, reiniciar a API ou o front não corrige a causa. A API continua validando o PostgreSQL **antes** de começar a escutar. Essa proteção da partida vale mesmo com a rota leve.

**Verificação separada de prontidão.** Antes de abrir o acesso, use `GET /health/ready` no front e na API privada. Monitore essa rota também após a abertura. Um `200` em `/health/live` por si só permite que um front com API inacessível passe pela verificação do provedor. O prazo de 120 s vale para o deploy. Em uma consulta de prontidão, a API passa um limite de dois segundos ao teste do banco e o front espera até três segundos pela API. A resposta de sucesso é `200 ok` e a falha de dependência retorna `503` sem detalhes internos. As rotas dispensam login e desabilitam o cache.

| Situação depois da partida no perfil Railway | API live | API ready | Front live | Front ready |
| --- | --- | --- | --- | --- |
| Tudo disponível | 200 | 200 | 200 | 200 |
| PostgreSQL indisponível ou papel com permissão indevida | 200 | 503 | 200 | 503 |
| Banco recuperado e permissões corretas | 200 | 200 | 200 | 200 |
| API parada | Sem conexão | Sem conexão | 200 | 503 |

`GET /health` preserva a compatibilidade. No Railway, acompanha a prontidão. Na VPS e no desenvolvimento, o caminho antigo da API segue verificando apenas o processo e retorna `Healthy`. O caminho `/health` do front consulta essa mesma rota da API. Para testar o banco da VPS, use `/health/ready`. Sem banco configurado no desenvolvimento, a API pode responder pronta. As rotas não consultam o GitHub nem validam uma entrega ou uma sessão.

**Em falha.** Se `live` responder e `ready` falhar, não libere tráfego novo. Compare a prontidão da API privada com a do front. Se só o front falhar, confira DNS interno, porta e `UAITATU_API_URL`. Se a API também falhar, confira disponibilidade do banco, TLS, papel e as duas linhas iniciais. Restaure a dependência, repita as consultas e verifique se o contador de reinícios permaneceu inalterado. Se `live` nem responder, examine a partida e a porta. Provoque falhas somente no [ambiente descartável](#prova-local-sem-conta). Em caso de dúvida, use a [reversão](#cópia-e-recuperação).

## Banco e variáveis

Use um cliente administrativo protegido na rede privada com `psql`, `pg_dump` e `pg_restore` compatíveis com o servidor. Disponibilize os dois arquivos SQL revisados nesse cliente. Não abra o banco na internet. Configure `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` do proprietário e `PGSSLMODE=require` no cliente. Use um arquivo de senha protegido ou o prompt interativo. Confira `\conninfo`, `SELECT current_database(), current_user;` e `\dt public.*` antes de gravar. Se não puder confirmar o destino vazio e dedicado, pare.

Somente na **primeira instalação vazia**, crie a tabela e as linhas iniciais com [estado.sql](../../ops/estado.sql).

```sh
psql -X -v ON_ERROR_STOP=1 -f ops/estado.sql
```

Depois de inicializar **ou** restaurar em um cluster novo, aplique [railway-role.sql](../../ops/railway-role.sql) como proprietário. Ele cria um papel de login com acesso de leitura e atualização à tabela, retira permissões públicas da tabela e restringe a criação no esquema público. A alteração vale para o banco dedicado. Pare se `uaitatu_app` já existir e confira a titularidade e os privilégios antes de qualquer correção. Defina uma senha aleatória exclusiva de pelo menos 32 caracteres pelo prompt.

```sh
psql -X -v ON_ERROR_STOP=1 -f ops/railway-role.sql
psql -X -v ON_ERROR_STOP=1 -c '\password uaitatu_app'
```

- Configure a API conforme o modelo. Substitua `UAITATU_ORIGIN` pelo endereço HTTPS exato do front, sem caminho ou barra final. Use os Client IDs distintos da App de dados e da Automations. O perfil `railway` já vem na imagem. Remova configurações antigas de arquivo, demonstração ou acesso compartilhado.
- Mantenha as [referências entre serviços](https://docs.railway.com/variables) dos modelos. Se renomear um serviço, ajuste o nome dentro de `${{...}}`. A API usa o DNS interno do PostgreSQL, porta, nome do banco e a senha de `uaitatu_app`. Não repasse a URL do proprietário. O [Npgsql](https://www.npgsql.org/doc/security.html) exige TLS com `Require`, que cifra a conexão sem validar a identidade do certificado. Por isso o perfil restringe o host a `*.railway.internal` e exige a rede privada isolada.
- Guarde uma cópia em cofre independente antes de [selar as cinco variáveis](https://docs.railway.com/variables#sealed-variables) só na API. São a senha do papel, o Client Secret OAuth de dados, as duas chaves privadas RSA distintas de pelo menos 2048 bits e o segredo aleatório do webhook de pelo menos 32 bytes. Cole os PEMs completos como valores multilinha, com quebras reais. Nunca use credenciais em argumentos, na imagem, no front ou em arquivos do repositório. O ambiente duplicado precisa receber seus próprios segredos.
- O front recebe só a porta e a URL HTTP interna da API com a porta explícita. A imagem habilita o encaminhamento dos eventos assinados. O navegador acessa apenas o domínio do front.

## Conferência no destino

1. Com aprovação, inicie o banco, a API e depois o front. A API precisa confirmar os dois registros e as permissões no início. Confira as [três rotas de saúde](#saúde-dos-serviços) no front e na API privada. Espere `200` com `ok` em todas antes de abrir o acesso. Investigue qualquer reinício repetido antes de continuar. Confira TLS no banco em `pg_stat_ssl` para as sessões de `uaitatu_app`.
2. Verifique o certificado do domínio, a página inicial e `/api/session` público com `404`. Confira `Referrer-Policy: no-referrer` e `X-Content-Type-Options: nosniff`. Use primeiro um retorno OAuth inválido com marcador fictício. Confira o redirecionamento para `/?login=erro` e os registros da aplicação, da borda e de qualquer coletor. Se parâmetros, cookies ou segredos ficarem registrados, mantenha o login bloqueado até eliminar a exposição.
3. Só com autorização para as Apps, cadastre a origem seguida de `/auth/github/callback` na App de dados e de `/api/github/events` na Automations, com JSON, segredo correspondente e verificação SSL ativa. Preserve retornos e permissões existentes. Teste login, origem inválida, cookie seguro e saída com conta de treino. Use um workspace de laboratório com acesso autorizado. Uma vaga específica exige autorização própria.
4. Confira o [ensaio de eventos](eventos-reais.md) com o receptor do Railway, sem túnel ou consumidor paralelo. Assinatura incorreta deve dar `401` e entrega válida `202`. Feche o navegador e confira uma única alteração no Git após o processamento e o reenvio. Confira também a retomada após reinício, o vínculo, a fila, as permissões e o novo login. O recibo HTTP e a saúde do processo sozinhos não provam o processamento.
5. Confirme espaço gravável em `/dev/shm`, gere e restaure um [backup administrativo](restauracao.md) de treino e observe memória, latência, disco, CPU, tráfego e cotas do GitHub. O arquivo tem limite de 32 MiB e o Git precisa de espaço adicional. Se o espaço for insuficiente, pare e use a cópia pelo Git. Não desvie dados privados para disco persistente. Faça a [prova de capacidade](capacidade.md#ensaio-no-ambiente-candidato) e registre somente métricas agregadas. Mantenha as vagas fechadas até concluir os [critérios do beta](../operacao/primeiro-grupo.md).

## Cópia e recuperação

1. Mantenha [cópias do volume](https://docs.railway.com/volumes/backups) e uma cópia cifrada fora do provedor. Os quadros ficam no GitHub. A tabela contém fila, liberações, vínculos, diário e pausas por cota. A cópia do banco não inclui chaves nem sessões. Para migração, bloqueie o tráfego e as escritas, espere as operações em curso, pare front e API, confirme a ausência de consumidores e mantenha o banco disponível. Preserve a [conferência das duas linhas](vps.md#conferir-o-estado) em local privado.
2. Em Bash no cliente protegido da origem, com `CERT` apontando para o certificado público de recuperação verificado, faça a cópia em pasta nova e privada. Guarde a impressão em registro protegido separado do arquivo. Exporte só o envelope cifrado. A chave de abertura deve permanecer fora do servidor.

```bash
set -euo pipefail
umask 077
set -C
pg_dump -Fc --no-owner --no-acl -t public.uaitatu_state_v1 |
  openssl cms -encrypt -binary -aes-256-gcm -outform DER -recip "$CERT" \
    -keyopt rsa_padding_mode:oaep -keyopt rsa_oaep_md:sha256 > estado.cms
sha256sum estado.cms
```

3. Use apenas uma cópia confiável com impressão conferida. [Abra o envelope em área privada temporária](vps.md#recuperar-em-outra-vps) na máquina de recuperação com `CERT` e `CHAVE`. Se a verificação ou abertura falhar, descarte a saída parcial e pare. Transfira o dump por canal protegido para o cliente do destino, sem copiar a chave. Em outro cluster vazio, confira novamente a conexão. Aponte `PGDATABASE` para o banco novo. Rode `pg_restore --single-transaction --no-owner --no-acl -d "$PGDATABASE"` recebendo o dump pela entrada padrão. Não aplique `estado.sql` sobre o conteúdo recuperado. Prepare o [papel e os segredos](#banco-e-variáveis), confira as duas linhas e remova a cópia aberta.
4. Mantenha a origem bloqueada mesmo se voltar. Confira o serviço restaurado com credenciais próprias, o domínio e os retornos, fila, diário, pausa por cota e próxima entrega. Faça o ensaio com a origem indisponível. Meça o tempo até poder operar de novo. Preserve a cópia cifrada e o banco original.

**Parada e reversão.** Em vazamento, divergência, excesso de consumo ou acesso indevido, bloqueie a entrada e pare a API, inclusive reinícios e publicações automáticas. Revogue os segredos comprometidos. Preserve evidência sem conteúdo privado. Antes de novas gravações, volte à revisão compatível e à origem conferida, restaurando somente os endereços alterados. Se o destino já recebeu gravações, recupere primeiro o estado mais recente em banco separado e reconcilie o diário com o Git. Nunca ligue dois consumidores em cópias independentes das mesmas Apps. Ao encerrar o laboratório, confira despesas e recursos que continuam alocados antes de solicitar qualquer exclusão.
