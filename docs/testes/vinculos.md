# Ensaio de vínculos com duas GitHub Apps

**Situação em 18/12/2026.** O [ensaio real](../../MANUTENCAO.md#ensaio-real-dos-vínculos) passou com uma conta administradora dos dois repositórios. A [variante real com dois administradores](#numeração-e-duas-contas-reais) também passou com o titular nos dois lados e a conta de teste somente no código. A [aula 18](../curso/18-vinculos.md) reproduz a prova sem credenciais. A [aula 19](../curso/19-duas-instalacoes.md) ensina a comparar a interface com o Git.

## Preparação e limites

1. Use um laboratório aprovado com repositórios fictícios dedicados. Confirme o consentimento das contas, o acesso ao histórico e a autorização para fazer o commit e os testes de desconexão. Guarde um backup independente. Anote em local privado as permissões, instalações, proteções e revisões iniciais. Reserve uma instância com volume próprio.
2. Confira em cada cadastro o Client ID e as permissões de repositórios. A App do login e dos dados precisa de **Contents · Read and write** e **Metadata · Read-only**. A UaiTatu Automations precisa de **Contents · Read-only**, **Pull requests · Read and write** e **Metadata · Read-only**. Desative as demais. Para este ensaio, mantenha os webhooks desligados. Criar Apps, ampliar acesso, convidar participantes e publicar dados exigem autorização própria.
3. Em cada instalação, confira **Only select repositories**. Escolha apenas os dados para a primeira e apenas o código para a segunda. A App de dados tem escrita em tudo que estiver selecionado. Revise a lista inteira, inclusive repositórios que o ensaio não abrirá. O servidor verifica a seleção restrita e o escopo do token de cada consulta. A revisão completa das duas listas continua manual.
4. Prepare [login individual](../../README.md#login-individual-com-github) e [complemento dos vínculos](../../README.md#projetos-vinculados). Garanta que as duas pessoas podem autorizar o login. Em uma organização, uma App privada pode limitar a participação. Ative um workspace privado de sigla FIN, com branch padrão que aceite a escrita individual. Use um projeto privado da mesma organização. Abra sessões em perfis separados. Ana administra dados e Bruno administra código. Confira o login no topo de cada tela.

## Cadastro e chaves

Em [GitHub Apps](https://github.com/settings/apps), confira o titular e a existência da App antes de cadastrar. Para a UaiTatu Automations já registrada, compare a identidade, os eventos e o escopo com o [registro de manutenção](../../MANUTENCAO.md#ensaio-real-dos-vínculos). A consulta abaixo usa a GitHub CLI autenticada, sem imprimir tokens.

```sh
gh api apps/uaitatu-automations --jq '{id, slug, titular: .owner.login, permissoes: .permissions, eventos: .events}'
```

Se for necessário reproduzir o cadastro em outro ambiente autorizado, escolha nome próprio e página pública do titular. Em **New GitHub App**, selecione **Any account** e as permissões do passo 2. Confira a opção de visibilidade após preencher o formulário. Habilite a expiração dos tokens de usuário. Deixe callback, URL de configuração, Device Flow, OAuth na instalação e webhook desativados ou vazios. Após criar, confira se **Advanced** oferece **Make private**, sem acionar essa opção.

Em **Key pairs**, reutilize a chave válida. Para uma App nova, prepare a captura do download antes de **New key**. Guarde o PEM fora do projeto e do diretório de downloads, em pasta privada. Compare a impressão digital exibida no GitHub com a saída abaixo, sem imprimir o PEM. A variável deve apontar para o caminho privado da chave de código.

```sh
openssl rsa -in "$UAITATU_CODE_KEY_FILE" -pubout -outform DER | openssl dgst -sha256 -binary | openssl base64 -A
```

Se o navegador bloquear o download, confira a lista de chaves e a pasta de destino antes de tentar de novo. Siga a [orientação do GitHub sobre chaves privadas](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/managing-private-keys-for-github-apps). Em uma troca autorizada, valide a assinatura da nova chave com `GET /app` e confira o ID. Só então revogue a chave perdida identificada pela impressão digital. Não copie JWTs, segredos ou chaves em mensagens.

No Linux, verifique o UID da API como indicado no [login individual](../../README.md#login-individual-com-github). Se o PEM da App dos dados já tiver uso em outro serviço, preserve suas permissões. Para o ensaio, faça uma cópia exclusiva em diretório temporário privado na memória, com modo 600 e ACL de leitura apenas para o UID da API. Informe o caminho da cópia em `UAITATU_DATA_KEY_FILE` e confira a leitura dentro do contêiner com `test -r`. Após encerrar os contêineres, compare a cópia com o original e descarte apenas a cópia de ensaio. Nunca monte chaves no front ou no contêiner dos testes de navegador.

Em **Install App**, escolha a conta e troque **All repositories** por **Only select repositories**. Confira o nome completo do projeto antes de **Install**. Em **Settings → Applications**, configure a App dos dados mantendo todos os destinos anteriores. Compare a seleção antes e depois. Instalar a App concede acesso conforme o escopo cadastrado, inclusive depois de revogar o vínculo no UaiTatu.

## Conferência automatizada do Git

Na raiz, com Python 3 e a CLI autenticada como a pessoa que fará o commit, substitua os dois nomes fictícios. O [verificador](../../scripts/verificar_vinculos.py) é específico da App pública de código e de dois destinos privados administrados pela conta da CLI. Para administradores sem acesso a ambos, faça a prova manual separada em cada lado. Guarde o diretório da base em local privado. O programa usa somente GET. A prova exige o cadastro sem eventos desta fase.

Após a ativação com sigla e antes da primeira aprovação, registre a base em um terminal.

```sh
pasta=$(mktemp -d)
dados=equipe/dados
codigo=equipe/backend
python3 -B scripts/verificar_vinculos.py antes "$dados" "$codigo" "$pasta/base.json"
```

Depois de **Revisar projeto**, ainda antes da aprovação, use o mesmo terminal.

```sh
python3 -B scripts/verificar_vinculos.py intacto "$dados" "$codigo" "$pasta/base.json"
```

Logo após a primeira aprovação pelo workspace, confira a única gravação e guarde a revisão.

```sh
python3 -B scripts/verificar_vinculos.py depois "$dados" "$codigo" "$pasta/base.json"
gh api "repos/$dados/commits" --jq '.[0].sha' > "$pasta/configuracao"
test -s "$pasta/configuracao"
```

Após recusar, aprovar novamente, reconectar ou revogar, repita a comparação. O último comando deve terminar com sucesso. A branch padrão e as tags do projeto precisam permanecer intactas. O script compara as referências do código sem ler seus arquivos. Uma base anterior à ativação ou um projeto já configurado exige rever o ponto de partida.

```sh
python3 -B scripts/verificar_vinculos.py depois "$dados" "$codigo" "$pasta/base.json"
test -s "$pasta/configuracao" && test "$(gh api "repos/$dados/commits" --jq '.[0].sha')" = "$(cat "$pasta/configuracao")"
```

## Percurso e prova no Git

**Variante com um titular.** Use dois repositórios privados de treinamento com README e uma conta administradora de ambos. Ative apenas o de dados. Siga o percurso abaixo alternando entre **Workspace** e **Projeto de código** na mesma conta. Após recusar o primeiro pedido, abra o registro pelo workspace e aprove de novo apenas esse lado. Aprove separadamente pelo projeto, desconecte e reconecte o workspace de ensaio, consulte os IDs no Git e aprove pelos dois lados. Revogue pelo projeto, confira o estado pelo workspace e abra o Kanban. Preserve as demais instalações e encerre a sessão. A troca de pessoas do passo 4 e o segundo workspace do passo 5 são variações independentes.


1. Bruno escolhe **Projetos vinculados**, **Projeto de código**, digita o nome completo e consulta. Compartilha apenas o nome e o ID do projeto com Ana por canal autorizado. Ana abre **Gerenciar vínculos** no workspace ativo, consulta, informa o projeto e, se faltar leitura, o ID. **Revisar projeto** deve preservar ambas as revisões.
2. Ana escolhe **Aprovar pelo workspace**. Confira o estado pendente. Compare a referência inteira do pedido nas duas sessões. Um nome oculto exige a conferência da referência por outro canal. Interrompa se houver divergência. A primeira configuração cria um commit nos dados. Confira em uma cópia atualizada, substituindo 81 pelo ID fictício em uso.

```sh
git diff --name-status HEAD^ HEAD
git show HEAD:.uaitatu/projetos/81.json
git diff --exit-code HEAD^ HEAD -- quadros
```

3. Espere só a adição do [arquivo de configuração](../../FORMATO.md#projetos-configurados), sem mudanças em cartões ou índice. Confira a autoria no GitHub e a revisão inalterada do projeto. Bruno consulta outra vez, revisa e **recusa**. Repita o pedido e aprove pelo projeto. Confira o vínculo ativo em **Revisar vínculo**, as mesmas permissões e a ausência de outro commit. Repita com uma conta administradora de ambos usando **Aprovar pelos dois lados**.
4. Em ensaio autorizado, retire a administração de Ana antes da aprovação de Bruno. O pedido deve continuar pendente. Substitua a aprovação perdida pela da nova administração. Depois da ativação, uma troca de administrador deve preservar o par. A pessoa removida perde a gestão. Revogue pelo outro lado e confira que uma aba antiga não consegue confirmar de novo.
5. Com dois workspaces de siglas diferentes vinculados ao projeto, desconecte um deles, confirme a interrupção do acesso e reconecte. Verifique o Kanban, os IDs em **Consultar configuração no Git**, a necessidade de duas novas aprovações e a independência do segundo workspace. Confirme também que uma cópia em outro repositório recupera os IDs e começa sem aprovações.
6. Em pares de teste separados, confira a [matriz de visibilidade](../../MANUTENCAO.md#teste-de-visibilidade-dos-repositórios), titular diferente, sigla repetida e branch protegida antes do primeiro commit. Prefira simulação para transferências e mudanças de visibilidade. Nunca publique o histórico de um repositório privado para testar. Se a outra instalação perder acesso, a revisão deve falhar. A revogação continua disponível pela lista do lado autorizado.

## Encerramento e recuperação

Após conflito ou perda de resposta, consulte novamente a lista, a revisão e a configuração. Se o arquivo já existir, confira o ID antes de refazer a aprovação. Se houver divergência, pare e revise a cópia. Revogue os vínculos de teste, recuse pedidos pendentes e restaure apenas as concessões e configurações temporárias autorizadas. Saia das duas sessões. Preserve o histórico, as demais instalações e os backups. Registre resultados agregados e bloqueios, sem nomes privados, chaves, recibos ou conteúdos. A [verificação de eventos](../../MANUTENCAO.md#teste-das-duas-github-apps) depende da próxima implementação.

## Numeração e duas contas reais

**Caso específico do laboratório.** O titular administra ambos os destinos. A segunda conta administra exclusivamente o código durante a prova. Use o procedimento acima para duas pessoas sem acesso cruzado. Nunca ofereça acesso ao histórico privado de uma equipe para fazer um teste.

1. Prepare dois repositórios privados novos com README na mesma organização. No de dados, adicione apenas o cartão `quadros/entregas/a-fazer/exemplo.md` no [formato do guia](../../FORMATO.md), com um campo extra fictício como `extensao: preservar`. Mantenha esse exemplo sem índice. Guarde um espelho independente e confira o HEAD dos dois repositórios. Com a CLI do titular e antes do vínculo, use os comandos abaixo em uma mesma sessão.

```sh
base=$(mktemp -d)
dados=equipe/dados
codigo=equipe/codigo
python3 -B scripts/verificar_vinculos.py legado "$dados" "$codigo" "$base/migracao.json"
```

2. Confira as duas instalações com seleção restrita. Em uma instância de login com vínculos e uma vaga, ative o workspace existente. Abra o Kanban, escolha **GitHub · Repositório e acesso → Adicionar numeração ao workspace**, digite `FIN`, gere a prévia e adie. Execute a primeira linha abaixo. Gere de novo e confira o único arquivo proposto, a chave `entregas/exemplo` e o número 1. Aprove, confirme `FIN-1` e execute as outras duas linhas.

```sh
python3 -B scripts/verificar_vinculos.py intacto "$dados" "$codigo" "$base/migracao.json"
python3 -B scripts/verificar_vinculos.py numerado "$dados" "$codigo" "$base/migracao.json"
python3 -B scripts/verificar_vinculos.py antes "$dados" "$codigo" "$base/par.json"
```

3. Pelo workspace, revise o projeto novo e aprove **somente pelo workspace**. Guarde a referência em privado. Saia do UaiTatu. Antes de convidar, confira a autorização específica, a lista de membros, os convites e as políticas iniciais. Use organização dedicada com um único titular. Restrinja o acesso padrão a nenhum e desative a criação por membros. Se a pessoa já participou, use **Start fresh** após confirmar que não há privilégios a recuperar. Convide como membro, sem equipes. Confira a conta antes de aceitar.
4. Conceda Admin só no código. Pela CLI do titular confira `gh api "repos/$codigo/collaborators/$conta/permission" --jq .permission`, substituindo `conta` pelo login de teste autorizado. Repita para cada repositório de dados. Espere `admin` no código e `none` nos demais. Interrompa e restaure os acessos se houver divergência.
5. Entre com a conta de teste, confirme a saudação e consulte **Projetos vinculados → Projeto de código**. Compare a referência inteira na lista e na revisão. Confira **Nome restrito à outra equipe** e ausência de nome dos dados e título do cartão. Aprove pelo projeto. Retire o Admin e confira `none`. Na mesma sessão, **Voltar aos vínculos** deve recusar a consulta e retirar a referência da tela.
6. Mesmo se o teste falhar, encerre a sessão de teste, volte à conta titular, remova o acesso temporário e a participação ou cancele o convite pendente. Confirme os membros e convites antes de restaurar o acesso padrão e a criação por membros. O titular deve encontrar o par ativo com a mesma referência. Revogue pelo workspace e confirme **Vínculo revogado**. Se o pedido ainda estiver pendente, recuse-o.
7. Execute `python3 -B scripts/verificar_vinculos.py depois "$dados" "$codigo" "$base/par.json"`. Exija somente o commit de configuração do titular, com o índice e o Markdown intactos e o código inalterado. Saia e pare a instância isolada. Desfaça apenas as seleções e instalações criadas para o ensaio. Confira por API e pela tela os acessos finais. Uma confirmação travada merece nova leitura antes de repetir. Para uma instalação temporária exclusiva, a App pode [retirar a própria instalação](https://docs.github.com/en/rest/apps/apps#delete-an-installation-for-the-authenticated-app) após conferir titular, IDs e seleção. Nunca apague a App nem suas chaves. Preserve os repositórios e o histórico.

O resultado com GitHub e Chrome está no [registro da prova](../../MANUTENCAO.md#duas-administrações-e-migração-real). Os testes Python usam cópias fictícias e dispensam credenciais.
