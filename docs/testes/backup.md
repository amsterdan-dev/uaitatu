# Backup administrativo e recuperação

Use este manual para conferir a integração com o GitHub e o arquivo recebido por um navegador real. Para rotina sem credenciais, execute a [aula 10](../curso/10-backup.md). A [prova registrada](../../MANUTENCAO.md#validação-do-download-planejado) distingue o que já passou do que ainda exige um destino ou participantes autorizados.

## 1. Preparar uma origem de treinamento

Use um workspace ativo com arquivos fictícios. Não compartilhe o arquivo, a tela de confirmação OAuth ou saídas privadas. Não altere permissões da origem para fazer a prova básica. Para um ensaio completo, use uma origem preparada com dois quadros, um anexo no Git, uma branch adicional e uma tag anotada. Guarde o caminho e a revisão de um cartão removido em commit posterior.

Confira a [configuração da UaiTatu Dev](../../README.md#login-individual-com-github) e a porta livre. No mesmo projeto de login autorizado, mantenha as vagas em zero. Para reproduzir o ensaio com o front compilado, execute em Bash ou Zsh na raiz do aplicativo, com Docker Compose, Git e GitHub CLI já autorizada para leitura. O complemento temporário abaixo contém apenas o comando de inicialização.

```sh
umask 077
prova=$(mktemp -d)
cat > "$prova/front.yaml" <<'YAML'
services:
  front:
    command: ["sh", "-ec", "npm run build && HOST=0.0.0.0 PORT=3001 exec node .output/server/index.mjs"]
YAML
ambiente_backup() {
  UAITATU_BETA_CAPACITY=0 docker compose -p uaitatu-login --env-file .env.login \
    -f compose.yaml -f compose.login.yaml -f "$prova/front.yaml" "$@"
}
ambiente_backup up -d --build
ambiente_backup exec -T front node tests/login.mjs http://localhost:3001
```

Mantenha o mesmo terminal. Substitua o exemplo pela origem de treino e confira a branch padrão. Use uma pasta privada fora do projeto para as comparações. Interrompa diante de qualquer erro. A árvore do exemplo usa `main`.

```sh
set -o pipefail
origem='equipe-exemplo/dados-treino'
registrar_origem() {
  gh api "repos/$origem/branches" --paginate \
    --jq '.[] | [.name,.commit.sha,.protected] | @tsv' | LC_ALL=C sort &&
  gh api "repos/$origem/git/trees/main?recursive=1" \
    --jq 'if .truncated then error("árvore incompleta") else .tree[] | [.path,.sha,.mode] | @tsv end' | LC_ALL=C sort
}
registrar_origem > "$prova/antes"
```

## 2. Conferir o download em uma única aba

1. Abra [o ambiente local](http://localhost:3001), entre com a conta titular, consulte as instalações e verifique as permissões do destino. Confirme **Workspace ativo** e o repositório antes de abrir o Kanban. Se faltar a ativação, pare e confira o projeto Compose.
2. Abra **GitHub · Repositório e acesso** pelo teclado. Verifique o foco, a revisão abreviada e o aviso sobre quadros privados e arquivos removidos. Confira a leitura também em largura estreita e nos dois temas.
3. Acione **Baixar backup** uma vez. Mantenha a aba visível. Espere o botão desabilitado durante a geração e o início do download. Confira o arquivo no navegador, inclusive a extensão e a revisão completa. A notificação do site sozinha não prova que o dispositivo salvou os bytes.
4. Compare a origem e a área temporária quando nenhuma outra geração estiver em andamento.

```sh
registrar_origem > "$prova/depois" && cmp "$prova/antes" "$prova/depois"
ambiente_backup exec -T back sh -c 'find /dev/shm -maxdepth 1 -name "uaitatu-*" | wc -l'
ambiente_backup logs --no-log-prefix | awk '/[?&]code=|[?&]state=|access_token|client_secret=|Authorization: (Basic|Bearer)|quadros\/|ghu_/{n++} END{print n+0}'
```

Espere comparação silenciosa e duas contagens zero. A busca por marcadores conhecidos é parcial. Diante de falha, preserve a cópia anterior e investigue sem publicar o log. Para testar cancelamento, inicie outra geração e feche a aba antes de receber o arquivo. Após o término da operação, repita a conferência dos temporários. Se o download terminar antes do fechamento, registre o caso como inconclusivo.

## 3. Recuperar sem a origem

Em uma pasta privada nova, use uma duplicata do arquivo e siga apenas o [guia público](../../FORMATO.md#como-abrir-o-backup-do-site), com a rede desligada ou em um ambiente sem acesso à origem. Não desative o acesso real de ninguém. Confira integridade, revisão, branches e tags. Abra a cópia recuperada, confira os dois quadros e o anexo e use `git -C recuperado show REVISAO:CAMINHO` com o caminho e a revisão antigos para localizar o cartão removido. Uma origem sem esse exemplo só comprova o conteúdo presente no ensaio.

Para simular o envio local em pasta nova, execute `git init --bare -b main destino.git` e use `destino="$PWD/destino.git"` no lugar da URL fictícia do [procedimento de envio](../../FORMATO.md#como-enviar-o-histórico-a-um-novo-repositório). Confira o resultado em outro clone. O segundo envio pelo bloco com verificação de destino vazio deve parar antes do push.

## 4. Ensaios externos separados

- **Papéis e proteção.** Com perfis autorizados, repita em repositórios de treino privado e público. Quem só lê, escreve ou administra outro projeto não vê o botão. Em uma branch já protegida com PR obrigatório, a administração do repositório de dados pode baixar mesmo sem editar. Teste o acesso direto pela suíte isolada, sem copiar cookies de pessoas.
- **Revogação durante a geração.** Siga o [ensaio com pausa controlada](revogacao-backup.md) para reproduzir a retirada entre as duas consultas. Use uma organização de treinamento e uma segunda conta com administração temporária já autorizada. Outra pessoa com administração permanece no controle. Durante **Gerando backup**, reduza o papel da conta em teste para leitura. Se o GitHub confirmar a redução antes da nova consulta, espere recusa sem arquivo, retirada do quadro e zero temporários. Se a geração terminar antes, não conte como prova da revogação. Repita em ambiente controlado ou use a simulação determinística da aula. Restaure somente a configuração de treino combinada e encerre as duas sessões.
- **Reconexão externa.** Siga o [manual da restauração](restauracao.md). Só faça o envio real com autorização para uma cópia integral em outro repositório privado vazio. Siga o guia público, confira as referências e a branch padrão. Solicite uma [vaga própria para o destino](../../MANUTENCAO.md#teste-da-lista-de-espera). Quando liberada, confirme a ativação como existente, confira o histórico e só então teste uma edição autorizada no destino. Compare novamente a origem. A nova aprovação para projetos vinculados depende da implementação das automações. Pare se o destino já contiver referências ou a prévia propuser inicializar dados.

## 5. Encerrar

Volte a **Minha conta**, saia e recarregue para confirmar a entrada anônima. Execute `ambiente_backup down` sem remover volumes. Preserve o arquivo do titular em local protegido. Descarte apenas as cópias temporárias criadas para o ensaio, inclusive a pasta de comparação apontada por `$prova`. Registre data, modo, tipos de permissão, contagens, igualdade das revisões e pendências. Omita nomes reais, conteúdo, caminhos privados, credenciais e arquivos de backup.
