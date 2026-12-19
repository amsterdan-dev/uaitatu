# Kanban em uma branch que exige PR

Use este roteiro para reproduzir a [prova com a conta titular](../../MANUTENCAO.md#kanban-com-pr-obrigatório). Ele confere o GitHub, a ativação e o arquivo salvo pelo navegador. Para testar escritas recusadas, use exclusivamente o simulador da [aula 13](../curso/13-pr-obrigatorio.md).

## Escolher o destino

Prefira o repositório público fictício já conectado. A conta precisa ter administração e escrita, a UaiTatu Dev precisa estar instalada nele e a CLI deve estar autenticada como a mesma pessoa. Confira localmente o titular. Use o projeto Compose que guarda a ativação desse ambiente. A porta 3001 deve estar livre. Mantenha os repositórios privados fora do ensaio.

**Para montar outra amostra do zero**, obtenha autorização de publicação e de conexão. A identidade do titular e o histórico ficarão públicos. Crie um repositório vazio, sem fork, e prepare uma pasta nova com Git e branch `main`. Use somente dados inventados e confira a identidade de autoria antes de publicar. No ensaio, um único commit continha estes três arquivos no [formato do quadro](../../FORMATO.md).

1. Em `quadros/ensaio/quadro.md`, salve o manifesto abaixo.
2. Em `quadros/ensaio/a-fazer/conferir-revisao.md`, salve o cartão do segundo bloco.
3. Crie `quadros/ensaio/concluido/.gitkeep` vazio. Confira os três caminhos e o diff antes de enviar a primeira revisão.

```md
---
schema: 1
id: ensaio
name: Ensaio de leitura
color: blue
columns:
  - {id: a-fazer, name: A fazer, color: violet}
  - {id: concluido, name: Concluído, color: green}
---

Quadro de demonstração com dados fictícios.
```

```md
---
id: conferir-revisao
order: 0
title: Conferir revisão do exemplo
assignee: ''
tag: exemplo
priority: medium
due: ''
---

Consultar a **branch protegida** e conferir o histórico.
```

No GitHub, em **Settings → Branches**, crie uma [proteção clássica](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) para `main`. Exija PR e uma aprovação. Aplique a regra aos administradores, sem exceções, envio forçado ou exclusão. Salve e releia a configuração. Nas instalações da conta, abra **Configure** da UaiTatu Dev. Mantenha **Only select repositories** e os destinos anteriores. Acrescente só o novo e confira a seleção salva. Não altere credenciais. Se o plano ou o acesso impedir esse preparo, mantenha os demais repositórios como estão e registre a limitação.

## Registrar a partida e iniciar

Use Bash ou Zsh na raiz do aplicativo com Git, Python 3, GitHub CLI, Docker Compose e o [login configurado](../../README.md#login-individual-com-github). Substitua o nome fictício. Pare em qualquer erro. O [verificador](../../scripts/verificar_pr_obrigatorio.py) só envia GET. Ele exige uma [regra clássica consultável](https://docs.github.com/en/rest/branches/branch-protection#get-branch-protection), pelo menos uma aprovação, aplicação a administradores, ausência de exceções de revisão, bloqueio de envio forçado e exclusão da branch e nenhum PR anterior. Um conjunto de regras isolado exige outra prova.

```sh
umask 077
prova=$(mktemp -d)
destino='equipe-exemplo/dados-pr'
python3 -B scripts/verificar_pr_obrigatorio.py antes "$destino" "$prova/registro.json"
```

Para retomar a ativação existente, mantenha zero. Somente na primeira ativação autorizada em ambiente novo, escolha um nome de projeto exclusivo e altere `vagas` para 1. Guarde o nome para retomar com zero depois. O complemento temporário compila o front sem modificar a configuração do aplicativo.

```sh
projeto=uaitatu-pr-login
vagas=0
cat > "$prova/front.yaml" <<'YAML'
services:
  front:
    command: ["sh", "-ec", "npm run build && HOST=0.0.0.0 PORT=3001 exec node .output/server/index.mjs"]
YAML
ambiente_pr() {
  UAITATU_BETA_CAPACITY="$vagas" docker compose -p "$projeto" --env-file .env.login \
    -f compose.yaml -f compose.login.yaml -f "$prova/front.yaml" "$@"
}
ambiente_pr up -d --build
ambiente_pr exec -T front node tests/login.mjs http://localhost:3001
```

Se a compilação ainda estiver em andamento, espere o servidor ficar disponível e repita apenas o teste HTTP. Mantenha o terminal para a conferência final.

## Conferir no navegador

1. Abra [o UaiTatu local](http://localhost:3001). Entre com a conta titular e confirme a UaiTatu Dev. Consulte as instalações e verifique as permissões do destino. Espere visibilidade pública, administração e **Leitura e escrita**.
2. Se já estiver ativo, siga direto para **Abrir Kanban**. Na primeira vez, solicite a vaga e valide o repositório. Confira `main`, **Protegida, somente leitura** e um quadro existente sem migração. Pare se aparecer pedido de sigla, criação de índice ou outro destino. Confira a confirmação desabilitada antes do aceite público. Após conferir a exposição autorizada, marque o aceite e confirme.
3. Abra o Kanban. Espere **Somente leitura · Branch protegida**, ações do quadro desabilitadas e ausência de criação de coluna e tarefa. Abra o cartão em **A fazer**. Confira o negrito, edição desabilitada e ausência de movimento e exclusão. Se aparecer alguma ação de escrita disponível, pare sem acioná-la.
4. Feche a tarefa, abra o histórico e confira o commit de preparação. Volte, use **Atualizar do Git** e confirme que o aviso e a posição permanecem.
5. Abra **GitHub · Repositório e acesso → Baixar backup**. Confira a conclusão do download. Use pasta vazia para preservar o nome original. Saia pelo menu da conta e encerre o ambiente mesmo em caso de falha.

## Conferir o arquivo e encerrar

```sh
ambiente_pr down
python3 -B scripts/verificar_pr_obrigatorio.py depois "$destino" "$prova/registro.json"
sha=$(gh api "repos/$destino/branches/main" --jq .commit.sha)
arquivo="$HOME/Downloads/uaitatu-$sha.bundle"
git clone --mirror "https://github.com/$destino.git" "$prova/espelho.git"
python3 -B scripts/verificar_restauracao.py "$arquivo" "$prova/espelho.git"
```

Ajuste a pasta do download se necessário. Espere a mesma identidade, visibilidade, referências, árvore e quantidade de aprovações, nenhum PR e cópia íntegra. Para a amostra, espere uma branch, nenhuma tag, um commit e três arquivos. Essa comparação observa dois momentos. Ela não detecta toda alteração temporária entre as leituras nem registra todas as regras administrativas.

**Em caso de divergência**, preserve o registro inicial, o histórico e o download. Confira autorização, destino, revisão e regras sem republicar arquivos ou tentar gravar. Se a ativação sumir, confira o nome do projeto e o volume antes de solicitar vaga. Use uma pasta nova para repetir. Preserve a seleção da App, a proteção da branch e o volume. Ao concluir a conferência, descarte apenas o espelho e os auxiliares temporários próprios do ensaio. Registre o resultado sem credenciais, caminhos pessoais ou dados privados.
