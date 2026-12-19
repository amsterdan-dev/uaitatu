# Restaurar o backup em outro repositório e reconectar

Este ensaio cria uma cópia privada independente, inclui o destino na instalação de desenvolvimento e consome uma vaga local. A [aula 11](../curso/11-restauracao.md) cobre a regressão sem conta ou rede externa durante os testes. Para a prova real, use só um histórico fictício cujo envio integral à conta e à instalação escolhidas esteja autorizado.

## Preparar e transferir

1. Guarde o original intacto, fora do aplicativo. Use uma pasta privada, uma duplicata do arquivo recebido pelo [procedimento de backup](backup.md) e o [guia público de abertura](../../FORMATO.md#como-abrir-o-backup-do-site). Confira revisão, integridade, branch padrão e referências. Se tiver acesso à origem, guarde também a comparação inicial do manual de backup. O envio deve partir do espelho do arquivo.
2. Use a conta de treinamento e confira quais integrações, equipes e políticas têm acesso automático a novos repositórios. Confira se as branches ou tags incluem workflows que possam rodar ao enviar. Interrompa se houver efeitos ou acessos não autorizados.
3. Crie um **novo repositório privado vazio** no GitHub. Não use fork, modelo, README, licença ou inicialização. Confirme que o titular é o esperado e o ID difere do da origem. Pela CLI já autenticada, o exemplo abaixo mostra apenas os critérios de conferência e o ID. Substitua o nome fictício.

```sh
novo='equipe-exemplo/dados-recuperados'
gh api "repos/$novo" --jq '{id, private, visibility, fork, archived, admin: .permissions.admin}'
```

4. Espere `private` verdadeiro, visibilidade privada, administração confirmada, sem fork e sem arquivamento. Siga o [envio atômico do guia público](../../FORMATO.md#como-enviar-o-histórico-a-um-novo-repositório). Uma consulta vazia precisa terminar sem erro. Se houver uma referência, não envie nada. Não use envio forçado nem `push --mirror`. Depois de um erro de rede, consulte novamente o destino antes de decidir se o envio ocorreu.
5. Confira a branch padrão do novo repositório. Se o nome diferir do exemplo, ajuste `--branch` a seguir. Guarde o caminho do monorepo em `app`, o nome absoluto do arquivo original em `arquivo` e a URL privada do novo destino em `destino`. Trabalhe em pasta de ensaio fora do aplicativo. Não inclua tokens na URL.

```sh
app='/caminho/do/aplicativo'
arquivo='/pasta/privada/uaitatu-0123456789abcdef0123456789abcdef01234567.bundle'
destino="https://github.com/${novo:?informe o destino}.git"
git clone --mirror "$destino" conferencia.git &&
  python3 -B "$app/scripts/verificar_restauracao.py" "$arquivo" conferencia.git --branch main
```

Use Git e Python 3 em ambiente confiável. A [comparação](../../scripts/verificar_restauracao.py) usa uma cópia temporária local do arquivo e um espelho recém-obtido do destino. O diretório temporário do sistema deve ser privado e ter espaço suficiente. No Linux do ensaio usamos `TMPDIR=/dev/shm` para manter a cópia temporária em memória. O script verifica integridade, revisão do nome, branch padrão e identificadores de branches e tags. Ele não consulta o GitHub nem confirma sozinho a visibilidade ou a atualidade do espelho. Pare em caso de divergência.

## Reconectar pela fila normal

1. No GitHub, abra **Settings → Applications → Installed GitHub Apps → UaiTatu Dev → Configure** na conta de treinamento. Confira a identidade da App. Se o GitHub pedir nova autenticação, o titular confirma no próprio GitHub. Preserve **Only select repositories**, mantenha a origem e as outras seleções autorizadas e acrescente só o novo destino. Salve e confira a seleção. Se não puder administrar a instalação, pare antes de ampliar qualquer permissão. Uma recusa pela API de [inclusão na instalação](https://docs.github.com/en/rest/apps/installations#add-a-repository-to-an-app-installation) pode exigir o painel do titular.
2. Suba o ambiente do [manual de backup](backup.md#1-preparar-uma-origem-de-treinamento) com novas vagas pausadas. Em **Consultar instalações**, confira os dois nomes, escolha o novo destino e verifique a visibilidade e a administração. Use **Solicitar vaga para este repositório** uma vez. Consulte de novo para acompanhar a posição. Se a origem estiver acessível, confirme que continua ativa.
3. Em ambiente dedicado, confira as reservas e os pedidos anteriores. O [limite de desenvolvimento](../../MANUTENCAO.md#teste-da-primeira-ativação) é o total. Libere apenas a próxima vaga autorizada, na ordem da fila. O exemplo a seguir pressupõe uma vaga usada pela origem e um único pedido pendente, o da cópia. No volume que já contém as duas ativações, pule a liberação. Não edite o registro. Ao reiniciar o back, faça login novamente.

```sh
UAITATU_BETA_CAPACITY=2 docker compose -p uaitatu-login --env-file .env.login \
  -f compose.yaml -f compose.login.yaml up -d --no-deps --wait back
```

4. Confira a [prévia e a ativação](../../FORMATO.md#4-abra-o-workspace-restaurado). Se a revisão mudou, confira no Git os commits feitos enquanto aguardava. Refaça a prévia apenas após validar as mudanças. Se o destino estiver ativo, abra o Kanban sem novo pedido. Confira nome, branch, quadro, cartão conhecido e histórico. A interface mostra até vinte revisões recentes de `quadros/`. Use o verificador para a comparação completa.
5. Saia, volte a pausar as liberações no mesmo terminal com `ambiente_backup up -d --no-deps --wait back` e entre de novo. A função do manual fixa o limite em zero. Confirme **Workspace ativo**, abra, use **Atualizar do Git** e compare as revisões novamente. Faça um novo clone em outra pasta e repita a comparação anterior. Confira a origem e encerre pelo [manual de backup](backup.md#5-encerrar).

## Limites e recuperação

Por padrão, preserve o destino igual ao arquivo. A escrita exclusiva na cópia tem [teste automatizado](../../back/tests/UaiTatu.Tests/RestorationTests.cs) e [manual para a prova real](escrita-restaurada.md). Se houver autorização para alterar um destino de treinamento, guarde a comparação antes de editar. Crie um cartão fictício só nele, confira o novo commit e verifique que a origem continua intacta. A partir dessa edição, a divergência entre a cópia e o arquivo original é esperada. Não apague commits para repetir a prova.

Em caso de erro, mantenha as cópias e as ativações anteriores. Confirme conta, seleção, visibilidade, branch padrão, instalação e vaga. Se o envio estiver incompleto, investigue antes de usar outro destino vazio. A reconexão não autoriza projetos vinculados. Registre data, contagens, diferença ou igualdade entre referências, modo da fila e pendências. Não registre segredos, identificadores privados, conteúdo ou o bundle.
