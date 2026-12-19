# Criação guiada no GitHub

Roteiro para uma pessoa ou agente autorizado. A [aula 15](../curso/15-criacao-guiada.md) cobre o fluxo sem rede externa. Aqui a criação, a mudança da seleção da App e a ativação **têm efeitos reais**. Faça somente as etapas autorizadas em contas de treinamento com dados fictícios. O cancelamento antes de criar pode ser testado sozinho.

## Antes de começar

- Confira o [cadastro da App](../../MANUTENCAO.md#conferência-dos-cadastros-no-github). Espere `Contents` com leitura e escrita e `Metadata` com leitura, sem `Repository creation` nem `Administration`. A permissão administrativa da pessoa no destino é outra verificação.
- Para a conta pessoal use a UaiTatu Dev apenas no titular dessa App privada. Para uma organização use uma App de teste que possa ser instalada nela, com login próprio já configurado e aprovação da administração. Confira as [restrições de instalação do GitHub](https://docs.github.com/pt/apps/using-github-apps/installing-your-own-github-app). Se faltar uma App compatível, deixe esse caso pendente. Preserve a visibilidade, as credenciais e os repositórios das instalações existentes.
- Use o [modo individual](../../README.md#login-individual-com-github) e uma porta livre que corresponda ao retorno cadastrado. Confirme a conta do navegador e da CLI com `gh api user --jq .login` localmente. Use Python 3 e GitHub CLI já autenticada para leitura. Não compartilhe a saída, o registro ou telas privadas.
- Na raiz do aplicativo, no mesmo terminal Bash ou Zsh, inicie um projeto isolado para **cada destino**. Anote o nome do projeto para o encerramento. A vaga é local. Não combine com `compose.github.yaml`.

```sh
ambiente=.env.login
titular=()
# Para a organização, adapte e descomente as duas linhas seguintes antes de subir.
# ambiente="$HOME/.config/uaitatu/laboratorio/login.env"
# titular=(--organizacao equipe)
projeto="uaitatu-guia-$(date +%s)"
UAITATU_BETA_CAPACITY=1 docker compose -p "$projeto" --env-file "$ambiente" -f compose.yaml -f compose.login.yaml up -d --build
```

## Destino de uma organização

1. Use uma organização de teste já autorizada. Criação de organização, aceite de termos e cadastro de App precisam de autorização própria. Não convide pessoas para esta prova. Confira titular e plano. Se a conta não puder criar repositórios privados, pare e peça a ação à administração.
2. Antes de subir o Compose, escolha o arquivo de login da App da organização e o login da organização no bloco acima. Para uma App privada nova, em **Settings → Developer settings → GitHub Apps** da organização, configure a [mesma proteção do login](../../README.md#login-individual-com-github), apenas para essa conta. Confira em **Advanced** que a opção disponível é **Make public**, sem acioná-la. Guarde o arquivo de ambiente e os segredos em diretório privado separado. A API local só precisa do arquivo do segredo OAuth e do Client ID. Preserve a configuração pessoal.
3. Siga as etapas abaixo com `cenario=()`. Em **Owner**, escolha a organização explicitamente. Espere até que o nome da organização apareça no botão. No [ensaio real](../../MANUTENCAO.md#criação-guiada-em-organização), a visibilidade mudou quando o GitHub terminou de trocar o titular. Confira **Private** e deixe **Add README** desligado. Use o nome completo em `destino`. O parâmetro `--organizacao` acompanha todas as consultas. O verificador exige o tipo `Organization`, compara os logins do caminho e da resposta e confere os IDs do titular e do repositório contra o registro inicial. Para este ensaio vazio, espere zero arquivos e nenhuma branch antes da ativação.
4. Em **Organizações em nova aba**, escolha **Settings** da organização e abra **Installed GitHub Apps**. A lista pode estar vazia mesmo com a App já registrada. Para a primeira instalação, abra o cadastro em **Developer settings**, escolha a App e clique em **Install App**. Confira o titular novamente. O GitHub pode trazer **All repositories** marcado. Selecione **Only select repositories** e apenas o novo destino. Se houver uma instalação anterior, preserve a seleção existente. Em caso de aprovação pendente, aguarde. Não amplie a seleção para contornar a espera.
5. A vaga pertence ao repositório. Se a consulta mostrar escrita sem administração, espere a ausência de **Validar repositório**. A pessoa que administra o repositório precisa entrar na própria sessão e verificar o mesmo destino. Para reproduzir essa divisão sem conceder acesso real a terceiros, use a [prática da aula 15](../curso/15-criacao-guiada.md#prática--titular-e-administração).

## Referências dos outros repositórios

Antes de abrir o guia, identifique os destinos de teste já selecionados e autorizados para comparação. Para incluir um ou mais, adapte a linha comentada abaixo. Mantenha a mesma lista nas três etapas. Se não houver outros destinos, use a lista vazia. A conferência da seleção da App continua separada.

```sh
preservar=()
# preservar=(--preservar equipe/origem --preservar equipe/copia)
```

A opção `--preservar` coleta o ID, a visibilidade e um resumo do titular, branch padrão, pontas, sinais de proteção e tags de cada repositório indicado. Dispensa leitura dos cartões. O registro é feito em `antes`, antes de alterar a instalação. Não inclua o novo destino nessa lista.

Para cobrir também a criação no GitHub, confira os resumos antes de abrir o formulário e depois da reabertura, como no [ensaio com a conta titular](../../MANUTENCAO.md#criação-guiada-com-a-conta-titular). Na raiz, com a lista acima preenchida, guarde a primeira comparação em memória no terminal. Não publique os resumos.

```sh
resumo_dos_repositorios() {
  python3 -B - "${preservar[@]}" <<'PYTHON'
import json, sys
sys.path.insert(0, "scripts")
from verificar_criacao_guiada import preservados
print(json.dumps(preservados(sys.argv[2::2], None), sort_keys=True))
PYTHON
}
inicio=$(resumo_dos_repositorios)
```

Interrompa se o comando falhar. Com lista vazia, o resultado é `{}` e a prova fica restrita ao destino.

## Destino com README inicial

Escolha **um cenário por ensaio**. Para repetir a [prova com README](../../MANUTENCAO.md#criação-guiada-com-readme-inicial), use a primeira linha do bloco. Para o [destino vazio](../../MANUTENCAO.md#criação-guiada-com-a-conta-titular), substitua a primeira linha pela segunda sem o comentário. Use outro projeto Compose, destino e registro para cada caso.

```sh
cenario=(--readme-inicial)
# cenario=()
```

A opção vale apenas para `antes`. Ela verifica que o único commit não tem pais e contém só `README.md` na raiz com modo `100644`. A revisão guardada identifica essa árvore. As etapas seguintes comparam o destino com essa revisão. Se a prova inicial falhar, confira o titular e os arquivos no GitHub. Preserve o repositório e não tente apagar arquivos ou reescrever o histórico para simular um início diferente.

## Criação e volta

1. Entre no UaiTatu. Com o teclado, abra **Criar meu workspace** e **Criar repositório no GitHub**. Confira se cada título recebe o foco e se o link avisa sobre a nova aba. Abra o formulário, feche sem confirmar e use **Cancelar guia**. O foco deve voltar a **Criar meu workspace**. Confira que a lista do GitHub e a instalação ficaram iguais. Para leitores de tela e ampliação, use também o [manual de interface](interface.md).
2. Reabra o guia. No [formulário do GitHub](https://github.com/new), confira o titular e escolha um nome livre. Em **Choose visibility**, mude **Public** para **Private** se necessário e confira mais uma vez antes de criar. Para o caso com README ligue **Add README**, deixe **No .gitignore** e **No license** e confira **SHA-1**. Para o destino vazio deixe também **Add README** desligado. Confirme a [criação no GitHub](https://docs.github.com/pt/repositories/creating-and-managing-repositories/creating-a-new-repository). Não envie backup durante este ensaio.
3. Antes da ativação, substitua o exemplo pelo destino autorizado. O [verificador](../../scripts/verificar_criacao_guiada.py) usa apenas GET. Ele confere a administração da conta da CLI, a visibilidade privada, a ausência de branches ou a existência de uma única branch padrão sem proteção e os arquivos iniciais. Guarda IDs, branch e revisão em arquivo local novo com modo `0600`. Interrompa se houver falha.

```sh
destino='equipe/tarefas-ensaio'
pasta=$(mktemp -d)
registro="$pasta/inicio.json"
python3 -B scripts/verificar_criacao_guiada.py antes "$destino" "$registro" "${titular[@]}" "${cenario[@]}" "${preservar[@]}"
```

4. Volte à aba do guia e escolha **Já criei o repositório**. Se a instalação usa seleção explícita, consulte antes de acrescentar o destino. Confira que ele está ausente. Abra **O repositório não aparece?**. Confira a [instalação da mesma App](https://docs.github.com/pt/apps/using-github-apps/reviewing-and-modifying-installed-github-apps) nas configurações do titular. Se já houver seleção de repositórios, registre localmente os anteriores, acrescente só o destino autorizado e confira que os demais continuam selecionados. Não amplie para todos. Na organização, aguarde a aprovação quando exigida.
5. De volta ao UaiTatu, consulte as instalações. Se a aba tiver recarregado, use a consulta direta. Se o destino faltar, escolha **O repositório não aparece?**, confira sessão, conta, acesso e instalação e consulte de novo. Não selecione outro repositório por aproximação.
6. Confira titular, nome, **Privado**, administração e escrita. Solicite a vaga somente para o destino correto. Com a vaga liberada, valide. Confira a branch e a previsão de criar apenas o índice. Digite `FIN`, volte às instalações e comprove que a revisão ficou intacta. Voltar mantém a vaga.

```sh
python3 -B scripts/verificar_criacao_guiada.py intacto "$destino" "$registro" "${titular[@]}" "${preservar[@]}"
```

7. Verifique as permissões, valide outra vez e confira o campo de sigla vazio. Informe `FIN` e confirme uma vez. Antes de criar qualquer quadro, verifique o resultado.

```sh
python3 -B scripts/verificar_criacao_guiada.py depois "$destino" "$registro" "${titular[@]}" --sigla FIN "${preservar[@]}"
```

8. No GitHub, espere um commit sem pais no destino que começou vazio. No caso com README espere dois commits no total. O segundo deve ter o primeiro como único pai. Confira na lista de arquivos que a última alteração de `README.md` aponta para o commit inicial e a pasta `quadros` para a ativação. O verificador compara caminhos, modos e identificadores dos arquivos, incluindo o README. Só pode surgir `quadros/workspace.json` com versão 2, sigla `FIN`, contador zero e mapa vazio. Abra o Kanban e confira **Seus quadros começam aqui**. Para comprovar que a reconexão preserva a revisão exata, siga a etapa abaixo.

## Reabertura sem novas vagas

1. Registre no terminal o SHA completo do commit já verificado. Confira localmente que corresponde ao commit da ativação. Com README, use a revisão do segundo commit. Saia pelo link **Minha conta** e pelo botão **Sair do UaiTatu**. Espere a entrada anônima. Use o mesmo projeto e volume.

```sh
revisao=$(gh api "repos/$destino/commits?per_page=1" --jq '.[0].sha')
UAITATU_BETA_CAPACITY=0 docker compose -p "$projeto" --env-file "$ambiente" -f compose.yaml -f compose.login.yaml up -d --no-deps --wait back
```

2. Se o projeto já estava encerrado, para simplesmente reabrir um workspace ativo use o comando a seguir **no lugar** do reinício acima. Defina antes `projeto` com o nome original. Para repetir a comparação automatizada mantenha também o registro, a lista de preservação e o SHA já verificado.

```sh
UAITATU_BETA_CAPACITY=0 docker compose -p "$projeto" --env-file "$ambiente" -f compose.yaml -f compose.login.yaml up -d --build --wait
```

3. Aguarde o front iniciar. O Compose pode indicar o contêiner em execução antes de o site responder. Se a conexão for recusada, espere a inicialização e recarregue a entrada. Entre de novo e aguarde os controles ficarem disponíveis. Escolha **Criar meu workspace**, **Conectar repositório existente** e verifique o mesmo destino. Espere **Workspace ativo** sem outro pedido ou sigla. Abra o Kanban sem criar nada. Se a tela solicitar nova ativação, pare e confira o projeto, o volume e a identidade do repositório.

```sh
python3 -B scripts/verificar_criacao_guiada.py depois "$destino" "$registro" "${titular[@]}" --sigla FIN --revisao "$revisao" "${preservar[@]}"
```

4. A prova deve continuar passando. Outro commit com conteúdo idêntico precisa falhar. Se a lista de preservação foi preenchida, compare também os resumos do início do ensaio.

```sh
fim=$(resumo_dos_repositorios) && test -n "$inicio" && test "$inicio" = "$fim" && echo "Referências preservadas"
```

Espere a confirmação no terminal. Se houver divergência nos outros repositórios, confira a lista e o histórico com os responsáveis antes de atribuir a mudança ao aplicativo. As comparações observam dois instantes e não excluem mudanças revertidas entre as leituras.

## Limites e recuperação

- Se **Authorize** ficar desabilitado no GitHub, confira a conta, a App e o retorno. Deixe a autorização para o titular na própria janela. Se a tentativa expirar, reinicie em **Entrar com GitHub**. A saudação com o login esperado confirma o retorno ao UaiTatu. Continue pelo guia. Não recrie a App nem envie códigos ou credenciais.
- Se os botões continuarem desabilitados após o login, aguarde o carregamento. Se a tela não responder, abra o console do navegador e procure localmente por `Failed to fetch dynamically imported module`. Não copie endereços ou dados da sessão. Se o módulo falhou, recarregue a entrada. Confirme a conta e consulte a lista novamente. Se o workspace já estiver ativo, abra o Kanban sem repetir a ativação. Em caso de resposta incerta, confira o Git antes de decidir. O [teste em Chromium](../../front/tests/browser/kanban.test.mjs) bloqueia os scripts, libera o carregamento e confere que a reabertura usa somente consultas.
- Para testar um workspace existente com cartões, compare as referências antes e depois conforme a [primeira ativação](../../MANUTENCAO.md#teste-da-primeira-ativação). Para restaurar, use o [manual específico](restauracao.md) antes de conectar. O verificador acima é exclusivo para inicialização, sem outros escritores durante a prova.
- Para código incompatível, recusa da exposição pública, mudança de revisão e branch protegida, rode os [testes isolados](../curso/15-criacao-guiada.md). Espere zero gravações na recusa. A proteção impede criar o índice e permite consultar um workspace reconhecido com [PR obrigatório](pr-obrigatorio.md). Não publique dados ou reduza proteções para reproduzir os casos.
- Se a resposta se perder, pare antes de repetir a confirmação. Confira a branch e execute `depois`. Se o índice já existir, consulte novamente e espere um workspace reconhecido. Se `intacto` passar, valide outra vez. Se ambos falharem, investigue o histórico e a identidade do destino. Preserve os dados e o registro inicial. Não force envio nem sobrescreva o registro.
- Saia do UaiTatu. Encerre só o projeto deste ensaio, conservando o volume. O repositório e o acesso concedido no GitHub persistem. Se a remoção do acesso temporário tiver sido combinada, retire apenas esse destino e confira a seleção anterior. Guarde o registro fora do projeto enquanto necessário. Relate apenas cenário, resultado e pendências.

```sh
docker compose -p "$projeto" --env-file "$ambiente" -f compose.yaml -f compose.login.yaml down
```
