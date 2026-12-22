# Publicação do código e laboratório permanente

[Decisão](../../DECISOES.md#código-público-e-laboratório-permanente) · [registro da mudança](../../MANUTENCAO.md#publicação-do-código-e-laboratório-permanente) · [aula 39](../curso/39-publicacao-codigo.md)

## Conferir o código público

**Pré-requisitos e efeitos.** Use um navegador sem sessão para a consulta pública. Para comparar repositórios privados, use a conta titular em outra sessão. A leitura não grava dados. A execução manual do Actions consome recursos de CI e exibe os registros aos leitores do projeto. Se o repositório ainda estiver privado, confira a franquia antes de disparar uma execução. Se estiver esgotada, use as provas locais até a renovação ou a abertura segura do código. Não cole saídas privadas em issues.

1. Abra o [UaiTatu](https://github.com/caranguejo-mg/uaitatu) sem login. Confira que a página mostra o código do UaiTatu e o histórico da `main`. Compare o nome completo `caranguejo-mg/uaitatu` e o ID `1507270655` com o [registro da renomeação](../../MANUTENCAO.md#renomeação-do-repositório-para-uaitatu).
2. No clone, confira `git status -sb`, `git diff --cached --stat` e `git config --local user.email` em terminal privado. Use o endereço [noreply indicado pelo GitHub](https://docs.github.com/en/account-and-profile/reference/email-addresses-reference) para os novos commits. A configuração local só vale naquele clone. Não publique o endereço pessoal, a pasta de backup, o histórico antigo nem o conteúdo de um workspace.
3. Faça a [verificação local](../../README.md#verificar-a-entrega). O [teste do índice](../../scripts/test_publicacao_codigo.py) detecta nomes comuns de arquivos privados. Também revise o conteúdo e o histórico. Remover um arquivo do último commit não o remove das versões anteriores.
4. Abra [Verificar UaiTatu](https://github.com/caranguejo-mg/uaitatu/actions/workflows/verificar.yml). Compare o identificador da execução com `git rev-parse HEAD` na revisão enviada. Em caso de execução manual, escolha uma revisão confiável na `main`. Em **Verificar alterações**, compare as etapas com a [seleção esperada](actions.md). A execução manual testa todos os grupos. Os registros do fluxo original mostram dois trabalhos separados. O caso .NET de PostgreSQL roda no [ensaio separado da VPS](vps.md#prova-local).
5. Se houver falha, abra a primeira etapa com erro e repita o comando do [workflow](../../.github/workflows/verificar.yml) em ambiente descartável. A construção baixa dependências. Os testes de navegador usam loopback, API simulada ou Git descartável. A conta de laboratório não deve aparecer nos logs. Em caso de exposição, interrompa o fluxo, restrinja o acesso se autorizado e revogue credenciais afetadas. Siga as [orientações de remoção de dados sensíveis](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository). Reescrever uma branch não garante a eliminação de cópias anteriores.

## Conferir o histórico exposto

Trabalhe em terminal privado, sem gravar a tela ou ativar rastreamento de comandos. Separe o ID esperado do repositório, a ponta da versão revisada e os identificadores antigos em um registro privado. Confira autor e responsável pelo commit em todas as branches e tags destinadas à publicação. Antes de abrir um projeto que já recebeu dados sensíveis, resolva a exposição dos objetos antigos com o titular. Uma atualização forçada da branch pode deixar revisões acessíveis por outros caminhos.

1. Confira a visibilidade e o ID em [metadados públicos](https://api.github.com/repos/caranguejo-mg/uaitatu) sem login. O nome pode ser reutilizado. Compare a ponta da `main` com a revisão aprovada. Verifique também as referências públicas e os eventos recentes.
2. Consulte a revisão atual e depois as antigas. O exemplo usa Bash e pede um identificador completo por vez. Só imprime o estado HTTP. Não use tokens, o terminal de CI ou serviços externos para esta prova.

   ```bash
   read -rs -p 'Revisão do Git: ' revisao
   echo
   if [[ "$revisao" =~ ^[a-f0-9]{40}$ ]]; then
     curl -q -s -o /dev/null -w '%{http_code}\n' \
       "https://api.github.com/repos/caranguejo-mg/uaitatu/commits/$revisao"
   fi
   unset revisao
   ```

3. A revisão pública atual deve retornar 200. Para uma revisão retirada, espere 404 ou 422 por identificador ausente. Erro de rede, redirecionamento ou limite de consultas tornam a prova inconclusiva. Se a consulta antiga retornar 200 ou um evento expuser o histórico retirado, interrompa a publicação, restrinja o acesso com o titular e siga o procedimento de remoção de dados sensíveis. Confira caches, forks, autorizações de Apps e os clones mantidos pela equipe. Nunca publique os IDs antigos para demonstrar a falha.

## Reproduzir uma falha de restauração do NuGet

Na raiz de uma cópia limpa, com Docker, espaço livre e rede, use `docker build --no-cache --target development -t uaitatu-ci-back ./back`. A opção refaz a etapa de restauração que poderia ser reaproveitada de uma imagem antiga. Confira se `dotnet restore --locked-mode` termina com sucesso. O comando cria uma imagem local e não precisa do laboratório.

Em caso de `NU1903`, confira o aviso indicado e a dependência afetada. Mantenha a auditoria ativa. Para atualizar uma dependência direta, revise a versão em [Directory.Packages.props](../../back/Directory.Packages.props). Com o SDK do projeto, execute `dotnet restore UaiTatu.slnx --force-evaluate` dentro de `back` e examine as alterações em `packages.lock.json`. Pare se houver mudanças sem explicação. Repita o build da raiz e as [provas locais](../../README.md#verificar-a-entrega) antes de enviar. Se for necessário desfazer uma tentativa, restaure a versão central e os arquivos de bloqueio juntos na cópia de trabalho. Não distribua uma revisão com alerta pendente.

## Conferir o laboratório

O laboratório é o par privado da prova de vínculos, com o mesmo titular e dois papéis. Um repositório guarda cartões fictícios e o outro recebe código de treino, branches e PRs. O aplicativo público não deve ser vinculado ao repositório privado de dados. O [ensaio de vínculos](vinculos.md) explica as permissões. A organização de treino ficou vazia e não é necessária para a rotina.

1. Antes de usar o GitHub real, tente o [ensaio local de quadros](quadros.md#provas-automáticas) ou a [suíte de automações](automacoes.md). Para a rotina do Actions, pare aqui.
2. Com autorização para um teste real, confirme no GitHub os dois destinos privados pelo titular, ID, finalidade, branch e revisão. Compare os IDs com o registro privado do ensaio. Confira a seleção das Apps e o estado dos vínculos antes de ativá-los. Não presuma que o vínculo, o webhook, a cota ou o acesso temporário de uma sessão anterior continuam ativos.
3. Registre uma base em local privado. Use apenas novos dados fictícios e o mínimo de acesso necessário. Se o teste exigir um destino vazio, restauração em outro repositório, organização ou proteção indisponível no plano atual, não apague nem publique o par. Planeje a prova específica com autorização e descarte definidos.
4. Ao terminar, confira as mudanças no Git, remova acessos temporários, encerre a entrega de eventos e o túnel usados no ensaio e confira a revogação dos vínculos temporários. Interrompa em caso de troca de conta, divergência de revisão ou conteúdo inesperado. Compare o estado atual com a base antes de repetir qualquer escrita.

## Recuperar uma prova antiga

Use Git e a cópia privada correspondente. O arquivo contém o histórico do Git e pode incluir identificadores pessoais. Ele não restaura permissões, seleção das Apps, proteção de branch, segredos ou dados administrativos do GitHub. Cada arquivo `.refs` ao lado da cópia registra as branches e tags esperadas. Defina `arquivo` com o caminho absoluto do `.bundle` em um terminal privado.

```sh
umask 077
pasta=$(mktemp -d)
git init --bare "$pasta/verificacao.git"
git -C "$pasta/verificacao.git" bundle verify "$arquivo"
git clone --mirror "$arquivo" "$pasta/copia.git"
git -C "$pasta/copia.git" fsck --strict
git ls-remote --heads --tags "$pasta/copia.git" | diff -u "${arquivo%.bundle}.refs" -
```

Espere verificação sem erros e comparação sem diferenças. Se faltar uma referência, pare e procure a cópia correspondente. Trabalhe em diretório novo e privado. Não envie o espelho para o repositório do aplicativo nem restaure sobre o laboratório ativo.
