# notegit

Kanban interno em TanStack Start e Solid. O Git guarda os dados e o histórico.

## Rodar localmente

Com Node 22.12 ou superior e Git instalados:

```sh
npm ci
npm run dev
```

Abra [localhost:3001](http://localhost:3001). Sem configuração, o app cria um repositório Git local com quadros de demonstração em `.kanban-data/repo.git`. A pasta `nextjs-jira-clone/` contém o projeto de referência.

Para rodar a versão compilada, use `npm run build` e `npm start`. Os scripts escutam apenas no endereço local.

## Conectar um repositório privado do GitHub

1. Na organização, crie um repositório privado de teste inicializado com um README. Escolha uma branch de teste que permita commits diretos da integração.
2. Em **Settings → Developer settings → GitHub Apps → New GitHub App**, registre a integração na organização. Em **Where can this GitHub App be installed?**, selecione **Only on this account**. Use a URL da organização como **Homepage URL**. Para este teste, desative **Active** em **Webhook** e deixe **Callback URL** vazia.
3. Em **Repository permissions**, configure **Contents → Read and write**. O GitHub concede **Metadata → Read-only** automaticamente. Em **Install App**, escolha a organização, **Only select repositories** e o repositório de teste.
4. Anote o **App ID** e gere uma chave privada `.pem` nas configurações da GitHub App. Guarde o arquivo fora do projeto, com acesso restrito ao usuário do servidor. No Linux, use `chmod 600 /caminho/da/chave.pem`.
5. Preencha `.env` com `TRAMA_GITHUB_REPO=organizacao/repositorio`, `TRAMA_GITHUB_BRANCH`, `TRAMA_GITHUB_APP_ID` e `TRAMA_GITHUB_APP_PRIVATE_KEY_FILE` com o caminho absoluto do arquivo. Deixe a chave compartilhada `TRAMA_ACCESS_KEY` para o teste local. Ao operar por HTTPS, configure `TRAMA_SECURE_COOKIE=true`.

Reinicie o notegit, entre com a chave local e crie uma tarefa fictícia. Mova o cartão para outra coluna e confira o commit na branch. REST lê os arquivos de uma revisão, e GraphQL grava a mudança de caminho inteira em um commit. Quando uma gravação concorrente avança a branch, o app atualiza o quadro para você conferir e tentar de novo. O Octokit descobre o ID da instalação no repositório e renova o token temporário.

O teste local usa chave compartilhada. A implantação para a equipe ainda precisa de autenticação individual e proteção de acesso no ambiente de hospedagem.

## Arquivos no Git

```text
quadros/
  infraestrutura/
    quadro.md
    a-fazer/
      .gitkeep
      automatizar-backups.md
    em-andamento/
      .gitkeep
```

Cada coluna é uma pasta. Cada cartão é um arquivo Markdown dentro da pasta da sua coluna. Arrastar um cartão entre colunas muda o caminho do arquivo em um commit. O YAML no início do cartão guarda título, ordem, prazo, responsável, etiqueta e prioridade. O restante é a descrição em Markdown.

O `quadro.md` registra nome e descrição da tela, as cores e a ordem das colunas. É possível começar com pastas e Markdown simples, sem esse arquivo. Dentro de `quadros/<nome-da-tela>/`, use pastas com nomes como `a-fazer` e arquivos com nomes como `revisar-acessos.md`. O app usa o primeiro título Markdown ou o nome do arquivo como título do cartão. A primeira alteração pelo app registra a configuração da tela. Git não guarda pastas vazias, por isso o app cria `.gitkeep` nas colunas que adiciona.

Para migrar, copie o repositório com o histórico e aponte a configuração para o novo endereço usando um token autorizado no destino. Mantenha também uma cópia do Git fora do GitHub para recuperar o trabalho caso a organização perca acesso.
