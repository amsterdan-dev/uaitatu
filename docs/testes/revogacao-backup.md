# Revogar a administração durante o backup

A [prova real](../../MANUTENCAO.md#revogação-administrativa-durante-o-backup) separa duas perguntas. A pessoa ainda pode ler o quadro? Pode receber o arquivo solicitado enquanto administrava o repositório? Para praticar sem mudar permissões, use a [aula 10](../curso/10-backup.md).

## Preparação

**Efeito real.** A administração temporária permite alterar configurações e acessos do repositório e pode permitir ações destrutivas. Obtenha autorização específica para as duas contas, convite, administração desse destino, geração, redução para leitura e limpeza. Uma autorização anterior para escrita não cobre este papel. Use somente uma organização exclusiva de ensaio, uma App privada com um único repositório selecionado, dados fictícios até no histórico, um titular permanente e nenhum outro membro, equipe ou convite. Mantenha o titular no controle pela CLI. Não conceda administração da organização.

1. Registre localmente os privilégios em **Settings → Member privileges**, membros, colaboradores, convites, seleção da App e origem. Use [a comparação de referências e árvore](backup.md#1-preparar-uma-origem-de-treinamento) antes e depois, incluindo as tags se existirem. Não execute o outro Compose na mesma porta. Confirme o volume da ativação existente.
2. Em Bash ou Zsh na raiz, adapte os exemplos fictícios. A CLI precisa estar autenticada como titular e o navegador precisa permitir a troca de contas. Preserve as credenciais existentes. Interrompa se as identidades, o projeto, a App ou o destino não coincidirem.

```sh
projeto=uaitatu-laboratorio
ambiente="$HOME/.config/uaitatu/laboratorio/login.env"
org=equipe
repo="$org/dados-ensaio"
titular=conta-titular
participante=conta-de-treino
ensaio_backup() {
  UAITATU_BETA_CAPACITY=0 docker compose -p "$projeto" --env-file "$ambiente" \
    -f compose.yaml -f compose.login.yaml -f compose.teste-backup.yaml "$@"
}
conferir_laboratorio() {
  test "${repo%/*}" = "$org" &&
  test "$titular" != "$participante" &&
  test "$(gh api user --jq .login)" = "$titular" &&
  test "$(gh api "repos/$repo" --jq '[.full_name,.visibility]|join(":")')" = "${repo}:private" &&
  test "$(gh api "orgs/$org/memberships/$participante" --jq '[.state,.role]|join("/")')" = active/member &&
  test "$(gh api "orgs/$org" --jq '.default_repository_permission=="none" and .members_can_create_repositories==false')" = true
}
papel_backup() {
  gh api "repos/$repo/collaborators/$participante/permission" --jq .permission
}
ensaio_backup up -d --build --wait &&
  ensaio_backup exec -T front node tests/login.mjs http://localhost:3001
```

O [complemento](../../compose.teste-backup.yaml) executa o [script de pausa](../../scripts/pausar-backup.sh) na cópia descartável do SDK. A geração aguarda um sinal após criar e verificar o bundle, antes de restaurá-lo em memória e revalidar o papel. O prazo de 45 segundos da API continua valendo. O script não executa comandos de permissão. Use apenas um pedido por vez, sem outras pessoas na instância.

3. Siga os passos 2 e 3 da [prova C](revogacao.md#prova-c--retirar-a-leitura-mantendo-a-participação-na-organização). Zere a permissão padrão e desabilite a criação de repositórios antes do convite. Se a conta exclusiva de ensaio já participou, escolha **No, start fresh**. Confirme papel **Member**, sem equipe. Aceite pela conta convidada. Entre no UaiTatu com essa conta, confira a saudação e o catálogo sem o destino. A CLI permanece como titular.
4. Somente no repositório autorizado, conceda **Admin** à participante. O bloco a seguir altera o GitHub. Espere `admin` ao final. Se falhar, confira a situação no painel antes de qualquer nova ação.

```sh
conferir_laboratorio && test "$(papel_backup)" = none &&
  gh api --method PUT "repos/$repo/collaborators/$participante" -f permission=admin --silent &&
  papel_backup
```

5. Na sessão da participante, use **Atualizar instalações → Verificar permissões**. Confirme a administração do destino privado e o workspace ativo. Abra **Kanban → GitHub · Repositório e acesso**. Confira o aviso e deixe **Baixar backup** visível, ainda sem clicar.

## Sincronizar a retirada

Inicie o bloco abaixo no terminal do titular. Ele espera até três minutos pelo início da prova. Somente após encontrar uma geração em pausa e um arquivo não vazio, reduz o acesso da conta temporária a leitura. Se a confirmação falhar, o pedido deve expirar sem sinal. Não crie o sinal manualmente. Vá à limpeza em qualquer falha.

```sh
(
  set -e
  conferir_laboratorio
  test "$(papel_backup)" = admin
  echo 'Aguardando geração'
  ensaio_backup exec -T back sh -ec '
    i=0
    while [ "$i" -lt 180 ]; do
      set -- /dev/shm/uaitatu-*/aguardando
      if [ "$#" = 1 ] && [ -f "$1" ] && [ -s "${1%/*}/workspace.bundle" ] && [ ! -e "${1%/*}/continuar" ]; then
        echo "Arquivo em geração, pausa confirmada"
        exit 0
      fi
      sleep 1
      i=$((i+1))
    done
    exit 1
  '
  test "$(papel_backup)" = admin
  gh api --method PUT "repos/$repo/collaborators/$participante" -f permission=pull --silent
  test "$(gh api "repos/$repo/collaborators/$participante/permission" \
    --jq '.permission=="read" and .user.permissions.admin==false and .user.permissions.push==false')" = true
  echo 'Somente leitura confirmada'
  ensaio_backup exec -T back sh -ec '
    set -- /dev/shm/uaitatu-*/aguardando
    test "$#" = 1
    test -f "$1"
    test -s "${1%/*}/workspace.bundle"
    touch "${1%/*}/continuar"
  '
)
```

Ao ver **Aguardando geração**, clique uma vez em **Baixar backup** e mantenha a aba visível. Espere **Gerando backup…**, seguido de **Acesso ao backup não confirmado**. Confira ausência de download, diálogo, cartões, nome do destino e histórico. Em **Tentar de novo**, espere o mesmo quadro em **Somente leitura**. Abra novamente o diálogo e verifique que não há botão de backup.

```sh
ensaio_backup logs --no-log-prefix back | grep '^Ensaio backup:'
ensaio_backup exec -T back sh -ec 'find /dev/shm -maxdepth 1 -name "uaitatu-*" | wc -l'
```

Espere nesta ordem a conferência com administração, pausa, retomada, segunda conferência com leitura sem escrita nem administração e HTTP 403 com tamanho zero e sem anexo. A contagem de temporários deve ser zero. Uma recusa antes da pausa, um cancelamento ou uma falha de rede deixam a prova inconclusiva. Se houver download, proteja a cópia e interrompa o ensaio. Revogar acesso não recolhe arquivos já recebidos.

## Limpeza obrigatória

Mesmo se o pedido falhar, confira o estado no GitHub. Se o convite ainda estiver pendente, cancele-o. Se aceito, remova somente o acesso temporário deste ensaio. Confira a conta alvo antes do comando. Se o comando falhar, retire o acesso pelo painel do titular.

```sh
conferir_laboratorio &&
  gh api --method DELETE "repos/$repo/collaborators/$participante" --silent &&
  papel_backup
```

Espere `none`. Se a sessão de leitura continuar aberta, use **Atualizar do Git**, confirme a recusa e o catálogo vazio e saia do UaiTatu. No GitHub volte ao titular, remova o membro temporário em **People** e confirme que só restou o titular, sem convites nem colaboradores adicionais. Só então restaure os privilégios iniciais. Confira a seleção da App, as referências e a árvore. Conte os marcadores dos [logs](backup.md#2-conferir-o-download-em-uma-única-aba) com a função `ensaio_backup`. Registre apenas resultados e contagens. Encerre com `ensaio_backup down`, preservando o volume. Na próxima execução use o Compose de login normal. A pausa não integra a imagem padrão.

**Verificação do roteiro sem GitHub.** Para revisar os comandos de autorização, use um terminal isolado sem acesso às credenciais ou à rede e substitua `gh` e `docker` por funções que devolvam os valores fictícios esperados. Em Bash e Zsh, confirme que a concessão depende da conta titular, da organização correta e da ausência de acesso anterior. Para a redução, simule administração antes da pausa e recusa ao confirmar a leitura depois dela. A função que simula o contêiner não deve receber o comando de retomada. Com a leitura confirmada, espere exatamente uma retomada. Esses testes de fluxo não exercitam a propagação do papel pelo GitHub.
