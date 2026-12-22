# Escrita em dupla no Kanban privado

O [ensaio de 18/12/2026](../../MANUTENCAO.md#escrita-em-dupla-na-organização) deixou dois cartões novos e quatro commits na organização. Para conferir a prova existente, use só `provar_dupla mover3` com o registro original. Para praticar sem convite nem escrita externa, use a [aula 17](../curso/17-escrita-dupla.md).

## Antes de escrever

O teste real exige autorização para o convite, o acesso temporário de escrita a todo o histórico, as alterações reversíveis na organização, o uso da App privada, os quatro commits e a retirada do acesso. O GitHub pode enviar notificações e identificar as contas no histórico. Só use dados fictícios. Não exporte credenciais, mensagens reais ou capturas do quadro.

Use um laboratório exclusivo com um titular, uma App selecionada, um repositório privado ativo e o resultado da [primeira escrita](escrita-organizacao.md). Exija apenas `main` sem proteção e sem tags, quadro Entregas, quatro colunas após a preparação abaixo (cinco ou seis nos ensaios anteriores) e somente `FIN-1` em **Concluído**. Se já houver outros cartões, escolha outra base autorizada. Não apague nada para repetir. Confira que não há outras permissões, equipes, membros ou convites. Registre localmente os privilégios originais em **Settings → Member privileges** e a seleção da App.

Para continuar de um quadro novo de três colunas, antes de registrar a base desta prova, o titular precisa de autorização para um commit adicional de preparação. Acrescente **Em revisão** ao final via **Nova coluna**. Confirme os quatro marcadores e a preservação de FIN-1. Localize as tarefas pelo título quando o número estiver oculto. Os números são validados no Git. Se estiver reexaminando uma prova anterior, mantenha as colunas originais.

Na raiz, use Bash ou Zsh, Python 3.9+, Docker Compose e GitHub CLI autenticada como titular. Adapte os nomes fictícios e confirme projeto, volume e porta do laboratório. Para continuar uma prova, reutilize o arquivo já guardado em vez de criar outro. O [verificador](../../scripts/verificar_escrita_dupla.py) usa somente GET e guarda IDs e a revisão inicial com modo `0600`. As funções de conferência não concedem acesso nem criam commits. Os comandos de permissão nas etapas seguintes alteram o GitHub.

```sh
org=equipe
repo="$org/dados-ensaio"
participante=conta-de-treino
projeto=uaitatu-laboratorio
ambiente="$HOME/.config/uaitatu/laboratorio/login.env"
pasta=$(mktemp -d) && registro="$pasta/base.json"
provar_dupla() {
  python3 -B scripts/verificar_escrita_dupla.py "$1" "$repo" "$participante" "$registro"
}
compose_dupla() {
  docker compose -p "$projeto" --env-file "$ambiente" -f compose.yaml -f compose.login.yaml "$@"
}
papel_dupla() {
  gh api "repos/$repo/collaborators/$participante/permission" --jq '[.permission,.user.permissions.admin]'
}
```

Para iniciar uma prova nova, espere zero commits adicionais e oito arquivos.

```sh
provar_dupla antes &&
  UAITATU_BETA_CAPACITY=0 compose_dupla up -d --build --wait
```

## Quatro ações

Use [localhost:3001](http://localhost:3001). Na entrada com acesso já concedido, confira o nome da App e a saudação antes de **Consultar instalações → Verificar permissões → Abrir Kanban**. Exija o destino privado e o workspace já ativo com escrita. Ao trocar de identidade no mesmo perfil saia do UaiTatu, alterne a conta do GitHub e entre novamente. A CLI continua como titular. Feche edições em outras abas.

Crie sempre em **A fazer** com descrição `Ensaio de escrita em dupla.` e demais campos padrão. Para mover, abra o cartão pelo título, escolha **Mover tarefa → Coluna de destino** e confirme uma vez. Aguarde a resposta e confira a etapa na CLI antes de avançar.

| Ordem e conta | Ação no Chrome | Conferência por GET | Arquivos com quatro colunas |
| --- | --- | --- | --- |
| 1. Titular | Criar `Conferir o roteiro de entrega` | `provar_dupla criar2` | 8 |
| 2. Participante | Mover `FIN-2` para **Em andamento** | `provar_dupla mover2` | 8 |
| 3. Participante | Criar `Revisar a lista de materiais` | `provar_dupla criar3` | 9 |
| 4. Titular | Mover `FIN-3` para **Em revisão** após a limpeza | `provar_dupla mover3` | 9 |

**Entre 1 e 2.** Saia do UaiTatu e aplique os passos 2 e 3 da [prova C](revogacao.md#prova-c--retirar-a-leitura-mantendo-a-participação-na-organização). Zere o acesso padrão e desative a criação de repositórios antes do convite. Para uma conta exclusivamente de ensaio que já participou, escolha **No, start fresh** quando oferecido. Confira **Member**, sem equipes. A participante aceita o convite e entra na App. Exija catálogo sem o destino e permissão `none` em `papel_dupla`. Somente neste ensaio de escrita, conceda **Write** diretamente no repositório, sem administração. Com a CLI do titular, se autorizado, use o comando abaixo ou faça a mesma alteração no painel do repositório.

```sh
gh api --method PUT "repos/$repo/collaborators/$participante" -f permission=push --silent &&
  papel_dupla
```

Espere `write` e administração falsa. Na sessão participante use **Atualizar instalações** e confira o acesso ao quadro. Abra **GitHub · Repositório e acesso** e verifique que **Baixar backup** está ausente.

**Após 3, inclusive se a resposta da gravação se perder.** Retire o acesso direto sem encerrar a sessão da participante. O comando abaixo é exclusivo para a colaboração temporária criada neste ensaio.

```sh
gh api --method DELETE "repos/$repo/collaborators/$participante" --silent &&
  papel_dupla
gh api "orgs/$org/memberships/$participante" --jq '[.state,.role]'
```

Espere `none` e participação `active`, `member`. Clique em **Atualizar do Git** e em **Tentar de novo**. As duas consultas devem ocultar cartões, histórico, comando de criação e destino. Recarregue a página. A saudação continua e o catálogo deve ficar vazio. Não envie outra escrita real para testar a recusa. A [suíte da API](../../back/tests/UaiTatu.Tests/IndividualWorkspaceTests.cs) simula a retirada imediatamente antes do commit.

## Limpeza e recuperação

Mesmo se interromper, saia da sessão local e volte à conta titular no GitHub. Em **People**, cancele o convite temporário pendente ou remova somente a participação criada. Se a retirada direta falhar, confira o estado efetivo no painel e conclua a remoção. Confirme ausência de acesso, convites e colaboradores externos e presença apenas do titular antes de restaurar os privilégios originais. Compare a seleção da App. Não mude segredos ou autorizações preexistentes.

Após a etapa 4, use **Atualizar do Git**, confira FIN-1 em **Concluído**, FIN-2 em **Em andamento** e FIN-3 em **Em revisão**, uma vez cada, saia e repita `provar_dupla mover3`. Conte marcadores sem imprimir logs conforme a [prova C](revogacao.md#conferências-da-prova-c), usando `compose_dupla` e incluindo os títulos e a descrição fictícios. Encerre com `compose_dupla down` sem excluir o volume.

Se uma ação ficar incerta, pare os cliques e confira a etapa pretendida e a anterior com o mesmo registro. Se a etapa pretendida passou, não a repita. Se nenhuma passar, preserve o histórico e investigue a divergência. Um erro de rede não indica se houve gravação. Um novo commit posterior à prova também muda a ponta e impede a comparação direta. Não force a branch a voltar.
