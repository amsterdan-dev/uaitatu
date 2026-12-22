# UaiTatu na Hostinger KVM 2

**Roteiro histórico.** O [Railway](../../DECISOES.md#escolha-do-railway) passou a ser o destino. A prova local continua válida para a configuração Docker. As instruções externas abaixo se aplicam apenas à VPS.

[Decisão e limites](../../DECISOES.md#escolha-da-hostinger-kvm-2) · [resultado](../../MANUTENCAO.md#hospedagem-na-vps) · [aula 37](../curso/37-vps.md)

Comece pela prova local. Para uma instalação nova, [prepare a máquina](#preparar-a-máquina) e siga a [primeira instalação](#primeira-instalação-na-vps). Se já existe um serviço com fila, vínculos ou entregas, preserve o estado e use a [recuperação](#recuperar-em-outra-vps). Para uma instalação antiga em arquivos, preserve [os dois arquivos juntos](mudanca-servidor.md). Não há conversão automática para o banco. Nunca use dados de desenvolvimento como estado inicial de produção.

## Prova local

Use Linux, Docker Engine recente com modo de rede `isolated`, Compose v2 com `--wait`, OpenSSL 3 com CMS e Python 3.10+. Reserve os blocos de documentação 192.0.2.0/28 e 198.51.100.0/28 para a prova. O build e o download de dependências e imagens precisam de internet na primeira vez. A execução ocorre sem portas publicadas, em redes internas. Use um daemon Docker local de confiança. Não rode duas cópias simultâneas.

```sh
python3 -B -m unittest discover -s scripts -p 'test_vps.py'
python3 -B scripts/ensaio_publicacao.py
```

O [ensaio](../../scripts/ensaio_publicacao.py) usa segredos descartáveis, PostgreSQL 17, API no perfil `vps` e o front compilado. O script confere as duas linhas iniciais e as permissões da aplicação. Aguarde a confirmação de concorrência, rotas e restauração. Antes e depois de restaurar, a [prova HTTP](../../scripts/prova_publicacao.mjs) inicia o OAuth sem seguir o redirecionamento, confere cookie, origem, assinatura, limite de tamanho e separação do consumidor. O prazo de cota criado pelo teste impede uma consulta externa. Há também teste com GitHub simulado dentro do [.NET](../../back/tests/UaiTatu.Tests/DeploymentTests.cs). O script encerra o projeto e remove só seus volumes e imagens de ensaio. Em interrupção, confira pelo nome aleatório impresso os contêineres, redes, volumes e tags que sobraram. Remova só esses recursos depois de verificar os rótulos do projeto. Em conflito de rede, use um daemon separado. Não limpe recursos de outras aplicações.

## Preparar a máquina

**Antes de contratar ou expor o serviço**, confirme com o titular o destino, as despesas e o tratamento de dados. Confira a [oferta da Hostinger](https://www.hostinger.com/br/servidor-vps), o prazo, o total a pagar e o valor de renovação. Registre a região, a arquitetura, a memória, a CPU e o espaço disponível para cópias e restauração. Se a máquina for compartilhada, considere a carga e as portas dos demais projetos. A oferta consultada em 19/12/2026 indica 2 vCPUs, 8 GB de RAM, 100 GB de disco NVMe e 8 TB de tráfego. Confira a oferta contratada e [meça a capacidade](capacidade.md#ensaio-no-ambiente-candidato) antes de liberar vagas.

Use Linux com Docker e Compose v2. Restrinja a administração por SSH. Reserve as portas 80 e 443 ao Caddy e confira o firewall também no provedor. Se outro serviço ocupar essas portas, pare antes de iniciar a pilha e planeje um único ponto de entrada HTTPS com o responsável. Use domínio sob seu controle. Não altere um site existente.

Em máquina de confiança, prepare as imagens `release` do [back](../../back/Dockerfile) e do [front](../../front/Dockerfile) a partir da revisão testada, sem dados privados nos contextos. Use etiquetas inéditas. Transfira as imagens com `docker image save` e `docker image load` por canal privado ou obtenha pelo digest de um registro privado autorizado. Compare os IDs e a arquitetura. Leve [compose.vps.yaml](../../compose.vps.yaml) e a pasta `ops` com [Caddyfile](../../ops/Caddyfile), [estado.sql](../../ops/estado.sql), [iniciar-vps.sh](../../ops/iniciar-vps.sh) e [vps.env.example](../../ops/vps.env.example). Mantenha o script de início legível e sem bit de execução para ser carregado pelo entrypoint.

Copie o exemplo para `/etc/uaitatu/vps.env` em diretório restrito. Ajuste o host sem protocolo, as referências das imagens e os Client IDs distintos das duas Apps. Zere as vagas novas. Instale os quatro segredos das Apps por canal privado. Para volume novo, gere duas senhas diferentes com `openssl rand -hex 32`, em arquivos privados criados sem sobrescrever outros. Aqui o arquivo da aplicação contém só a senha. A conexão sem TLS fica restrita à rede Docker interna na mesma máquina. Nunca publique 5432. Use ACLs nos arquivos conforme os UIDs reais das imagens. O usuário postgres precisa ler as duas senhas, o usuário app precisa ler só a senha da aplicação e os quatro segredos das Apps. Não torne arquivos reais legíveis para todos. Um volume existente não recria usuários ao mudar arquivos de senha.

Em shell limpo, sem variáveis do laboratório que sobreponham o arquivo, no diretório da entrega, execute somente o banco. Confira a ausência de projeto e volumes anteriores com o mesmo nome. Pare se houver colisão.

```sh
vps_uaitatu() {
  docker compose --env-file /etc/uaitatu/vps.env -p uaitatu-vps -f compose.vps.yaml "$@"
}
vps_uaitatu config --quiet
vps_uaitatu up -d --wait db
```

No volume novo, o PostgreSQL 17 executa o SQL e o script de inicialização apenas uma vez. Confira com a conta da aplicação, sem mostrar o conteúdo do cadastro.

```sh
vps_uaitatu exec -T db psql -X -U uaitatu_app -d uaitatu -v ON_ERROR_STOP=1 \
  -c "SELECT name, status, has_table_privilege('public.uaitatu_state_v1','UPDATE') AS pode_atualizar FROM public.uaitatu_state_v1 ORDER BY name"
```

Espere `admissions` e `deliveries` com `starting` e permissão de atualização. Se houver erro ou estado inesperado, mantenha a API parada, verifique volume, permissões e inicialização. Não recrie o banco. O usuário da aplicação só precisa ler e atualizar a tabela. O [bloqueio](https://www.postgresql.org/docs/17/explicit-locking.html#ADVISORY-LOCKS) do consumidor dura uma sessão. Reserve espaço para as oito conexões do pool da API, a conexão direta do consumidor e a administração.

## Primeira instalação na VPS

1. Confirme que se trata de uma instalação nova e autorizada. Confira o DNS, a restrição do acesso ao laboratório e os arquivos privados. A App de dados precisa de seu PEM e do Client Secret OAuth. A Automations precisa de seu próprio PEM e do segredo do webhook, aleatório e com pelo menos 32 bytes. Use os caminhos indicados no exemplo. Guarde as chaves fora do projeto e separe as de recuperação. Use Apps de treino isoladas. Não reaproveite as de desenvolvimento.
2. Só depois de autorizar a exposição, execute `vps_uaitatu up -d --wait`. O Caddy publica 80 e 443 e mantém os certificados em volume próprio. A API começa a consultar entregas assim que inicia. Capacidade zero pausa novas liberações, mas não restringe a entrada no site nem desliga o consumidor.
3. Confira `vps_uaitatu ps`, a emissão e a renovação do certificado, o HTTPS externo, o [guia público](../../FORMATO.md) sem sessão e a ausência da API geral em `/api/session`. Verifique que os logs não mostram credenciais, conteúdo ou códigos de retorno. Antes de permitir inscrições, ensaie a [cópia externa](#copiar-o-estado-da-vps) e a recuperação em outra máquina.

## Validar as automações

1. Com autorização, cadastre na App de dados o endereço HTTPS seguido de `/auth/github/callback`. Na Automations use `/api/github/events`, validação SSL ativa, JSON e o segredo correspondente. Preserve os acessos preexistentes. Confira os [eventos e permissões](eventos-reais.md) sem iniciar túnel nem consumidor local.
2. Confirme o login com a conta de treino, a rejeição de origem inválida e a saída. Uma reinicialização pode exigir novo login. A fila e os vínculos devem sobreviver.
3. Um evento com assinatura inválida deve retornar 401. O GitHub deve receber 202 para evento válido. Esse recibo sozinho não comprova uma automação. Com navegador fechado e repositórios de treino, confira a mudança uma única vez no Git, inclusive após reenvio. Refaça a [matriz do beta](capacidade.md#ensaio-no-ambiente-candidato), o [backup administrativo](backup.md) e o controle de acesso após revogação. Não altere vagas reais para testar.
4. Interrompa diante de custo imprevisto, exposição de código OAuth, identidade indevida, lacuna, perda ou duplicação. Restrinja a entrada, aguarde o fim das operações e execute `vps_uaitatu stop https front back`. Preserve o banco. Na primeira instalação, corrija e valide antes de retomar. Em uma troca, siga o [plano de retorno](#trocar-e-voltar). Ao encerrar o laboratório, retire somente callbacks, vínculos, eventos e acessos criados para o teste.

## Copiar o estado da VPS

Na origem, programe uma janela de manutenção. Restrinja a entrada, aguarde o fim das operações e execute `vps_uaitatu stop https front back`. Confira que o banco segue disponível, que não há escritores e que o histórico de entregas do GitHub está preservado. Nunca opere dois consumidores em bancos independentes para as mesmas Apps. Guarde o resultado da [consulta de conferência](#conferir-o-estado) junto da evidência privada da cópia.

Na origem protegida, tenha um certificado RSA de recuperação conferido, com a chave privada guardada separadamente e fora do servidor. Use PostgreSQL 17, [OpenSSL CMS](https://docs.openssl.org/3.5/man1/openssl-cms/) e um diretório privado novo. Em Bash, defina `CERT` como caminho do certificado público. A cópia pode conter identificadores privados. Guarde-a cifrada fora da origem e registre a impressão por canal autenticado independente.

```bash
set -euo pipefail
umask 077
set -C
vps_uaitatu exec -T db pg_dump -U postgres -Fc --no-owner --no-acl -t public.uaitatu_state_v1 uaitatu |
  openssl cms -encrypt -binary -aes-256-gcm -outform DER -recip "$CERT" \
    -keyopt rsa_padding_mode:oaep -keyopt rsa_oaep_md:sha256 > estado.cms
sha256sum estado.cms
```

## Recuperar em outra VPS

Prepare na máquina de destino [apenas o banco](#preparar-a-máquina). Se a origem estiver indisponível, use a última cópia e a evidência de conferência guardadas fora dela. Mantenha a origem impedida de iniciar o consumidor mesmo se ela voltar. Use somente cópia de origem confiável. Compare a impressão antes de abrir. O certificado público permite a qualquer pessoa criar outro envelope. [Restaurar um dump executa SQL](https://www.postgresql.org/docs/17/app-pgrestore.html). Abra em estação autorizada com `CHAVE` apontando para a chave de recuperação. Use área temporária privada em memória com espaço suficiente. Só transporte o arquivo aberto por canal seguro e sem persistência, por exemplo entrada padrão via SSH. Exija sucesso do OpenSSL **antes** de fornecer qualquer byte ao restaurador. Em caso de erro descarte o resultado parcial.

```sh
umask 077
TEMPORARIO=$(mktemp -d /dev/shm/uaitatu.XXXXXXXX)
openssl cms -decrypt -binary -inform DER -recip "$CERT" -inkey "$CHAVE" \
  -in estado.cms -out "$TEMPORARIO/estado.dump" || exit 1
```

Na VPS, use o banco auxiliar vazio `restauro`. Forneça ao segundo comando o arquivo aberto no passo anterior pela entrada padrão, por exemplo com `< "$TEMPORARIO/estado.dump"` se estiver no mesmo ambiente privado. Se a chave estiver em outra máquina, passe o arquivo por SSH sem copiar a chave. Se já houver um banco com esse nome, pare e investigue. Não use `--clean`.

```sh
vps_uaitatu exec -T db createdb -U postgres restauro
vps_uaitatu exec -T db pg_restore -U postgres -d restauro --single-transaction --no-owner --no-acl
vps_uaitatu exec -T db psql -X -U postgres -d restauro -v ON_ERROR_STOP=1 \
  -c 'GRANT SELECT, UPDATE ON public.uaitatu_state_v1 TO uaitatu_app'
```

### Conferir o estado

Compare as duas linhas em sessões privadas na origem e no destino, sem publicar os resultados. Mantenha a evidência de origem junto do registro protegido da cópia para ensaiar a recuperação sem a máquina antiga.

```sql
SET TIME ZONE 'UTC';
SELECT name, encode(sha256(body),'hex'), status, checked_at, retry_at, consecutive_limits
FROM public.uaitatu_state_v1 ORDER BY name;
```

Depois de confirmar igualdade, retire arquivos abertos da área temporária. Mantenha a cópia cifrada. Sem conexões ativas, renomeie apenas o banco **recém-inicializado e vazio** para reserva. Se a segunda troca falhar e o nome `uaitatu` estiver livre, renomeie `vazia` de volta para `uaitatu`, mantenha a aplicação parada e verifique o erro.

```sh
vps_uaitatu exec -T db psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 \
  -c 'ALTER DATABASE uaitatu RENAME TO vazia' -c 'ALTER DATABASE restauro RENAME TO uaitatu'
```

### Trocar e voltar

Com a origem ainda bloqueada, confirme DNS, firewall, callback e webhook. No destino autorizado, execute `vps_uaitatu up -d --wait`. Confira o HTTPS, o login, a fila, a aprovação existente, o diário e a próxima entrega. Observe CPU, memória, disco, espera por cota e espaço de backup. Não encerre a origem antes das medições.

Se houver falha, execute `vps_uaitatu stop https front back` no destino e preserve o banco. Antes de qualquer escrita no destino, confirme a igualdade, reverta o endereço e os acessos e retome somente a origem com `vps_uaitatu up -d --wait`. Depois de uma escrita, recupere o estado mais novo em banco vazio e confira o Git e o diário antes de retomar. Se houver lacuna, interrompa e [reconcilie](../../MANUTENCAO.md#processamento-das-entregas). Não recoloque uma cópia antiga em produção. Nunca use `down -v` na VPS em operação.
