# Aula 43 — A página abriu. O quadro está disponível?

**Desafio.** A página de entrada aparece. O banco está ligado. Por engano, o usuário do banco recebeu permissão para excluir registros. Como fazer a aplicação detectar o problema e demonstrar a recuperação sem publicar o site?

Retome a [aula 42](42-franquia-actions.md) e a [prova da VPS](37-vps.md). A [revisão de partida](https://github.com/caranguejo-mg/uaitatu/tree/24231f70ee58b8ed5dccd7d49c83114c161b8637) contém as imagens de produção, o PostgreSQL e a primeira versão do ensaio. Para reproduzir o resultado pronto, trabalhe na revisão que contém esta aula. Para reconstruir, compare as duas revisões numa cópia de estudo. Veja os [pré-requisitos do laboratório](../testes/railway.md#prova-local-sem-conta). Não é preciso criar conta, iniciar servidor público, enviar código ou obter credenciais.

## Desenhe o caminho

Imagine que uma escola quer acompanhar a organização de uma feira. Se o serviço reiniciar, a comissão pode entrar de novo. Perder a lista de quadros liberados ou repetir uma automação seria um problema maior.

| Informação | Onde fica | Se a API for substituída |
| --- | --- | --- |
| Tarefas e tabelas da feira | Repositório de dados no GitHub | O histórico continua disponível com as permissões corretas. |
| Fila, liberações, vínculos e diário | PostgreSQL persistente | A nova instância consulta o mesmo estado. |
| Sessão e cache | Memória da API | É preciso entrar de novo. |
| Senhas, segredo de assinatura e chaves das Apps | Cofre e variáveis privadas da API | A nova instância precisa recebê-los. Guarde a cópia independente. |

Desenhe três caixas. A primeira recebe o navegador, a segunda confere identidade e permissões, a terceira guarda o estado operacional. Ligue o front à API, a API ao PostgreSQL e a API ao GitHub. Marque qual caixa continua consultando entregas quando o último navegador fecha. Preveja o que aconteceria se ela adormecesse.

## Monte a solução por partes

1. Compare os Dockerfiles de [front](../../front/Dockerfile) e [back](../../back/Dockerfile). Use `release` como base da etapa final `railway`. No [Compose local](../../compose.yaml), selecione `development` explicitamente. O mesmo repositório continua permitindo editar código localmente e iniciar o aplicativo compilado em produção.
2. Leia os exemplos históricos de [front](../../front/railway.json) e [back](../../back/railway.json). Para serviços novos, configure as raízes e as opções pelo [painel](../testes/railway.md#preparação-para-um-ensaio-autorizado). Cada contêiner precisa escutar a porta de seu processo. Na [entrada do front](../../front/railway.mjs), valide a porta e aceite apenas a API interna. Nos [modelos do front](../../ops/railway-front.env.example) e [da API](../../ops/railway-api.env.example), acompanhe onde a porta e o DNS se encontram. Evite dependência circular usando o domínio HTTPS conhecido como origem.
3. Em [Deployment](../../back/src/UaiTatu.Api/Deployment.cs), valide o perfil e separe chaves de dados e de automações. Siga o segredo de OAuth até [GitHubLogin](../../back/src/UaiTatu.Api/GitHubLogin.cs) e os PEMs até [LinkGitHub](../../back/src/UaiTatu.Infrastructure/LinkGitHub.cs). Compare uma chave em memória com um caminho de arquivo. O front não precisa de nenhum dos dois.
4. Leia [estado.sql](../../ops/estado.sql) e [railway-role.sql](../../ops/railway-role.sql). Há duas linhas criadas pelo proprietário. O papel da API precisa consultar e atualizar essas linhas. Em [PostgresState](../../back/src/UaiTatu.Infrastructure/PostgresState.cs), exija o host privado, TLS e o papel restrito. Verifique as condições em `CheckAsync`. A senha é um campo da conexão e pode conter pontuação.
5. Ligue a consulta à rota de prontidão na [API](../../back/src/UaiTatu.Api/ServiceHealth.cs). A [rota do front](../../front/src/routes/health_.ready.ts) traduz a resposta para `ok` ou indisponibilidade, com limite de três segundos. O visitante não precisa saber qual servidor ou permissão falhou.
6. Reaproveite o [ensaio de publicação](../../scripts/ensaio_publicacao.py) com um modo que simula os dois nomes internos, usa as portas 3491 e 8391 e fornece chaves descartáveis. Localize a concessão e a retirada de `DELETE`. Antes de rodar, escreva os três códigos HTTP que espera observar.

## Faça a prova

```sh
python3 -B -m unittest discover -s scripts -p 'test_railway.py'
python3 -B scripts/selecionar_ci.py front/railway.json
python3 -B scripts/ensaio_publicacao.py --railway
```

**Resultado esperado.** Os três [testes de configuração](../../scripts/test_railway.py) passam. O seletor inclui a suíte completa, pois a configuração afeta a comunicação dos dois serviços. O último comando executa a prova separada com banco descartável e termina confirmando a restauração e a origem intacta. O teste de [concorrência no PostgreSQL](../../back/tests/UaiTatu.Tests/DeploymentTests.cs) usa dois clientes. A [prova HTTP](../../scripts/prova_publicacao.mjs) verifica o início do login sem seguir o redirecionamento para o GitHub.

**Solução comentada.** A sequência em `/health/ready` é `200 → 503 → 200`. O primeiro teste indica que o front conseguiu consultar a API e o banco com o papel correto. A permissão extra reprova a verificação. A retirada da permissão devolve a resposta saudável. Nessa experiência, nenhuma linha precisa ser excluída. A API que consulta entregas precisa continuar ativa entre visitas. Saúde HTTP, entrega recebida e tarefa movimentada são três evidências diferentes.

**Falha e recuperação.** Em uma cópia de estudo, troque apenas a porta interna do front no simulador para um valor diferente do da API. A prontidão do front falha, enquanto `/health/live` continua respondendo. Compare o endereço com a porta da API, desfaça sua edição e repita o ensaio. O script limpa o projeto isolado. Em interrupção forçada, siga o [procedimento de limpeza](../testes/railway.md#prova-local-sem-conta). Nunca conceda permissões extras a um banco real para repetir a aula.

**Variação.** Acrescente ao ensaio um caso de falta de `UPDATE`. A solução deve detectar a falha, restaurar a permissão original e confirmar a igualdade do estado após a recuperação. Explique por que ter uma cópia do repositório de tarefas seria insuficiente para recuperar a fila.

**Passagem adiante.** Guarde o diagrama, os códigos observados e o resultado agregado, sem credenciais. Nenhum serviço externo precisa ficar ligado. Na [aula 44](44-saude.md), descubra como localizar a falha sem reiniciar os serviços. A próxima prova externa usa os mesmos arquivos, o [manual no destino](../testes/railway.md#conferência-no-destino) e os [critérios para o primeiro grupo](../operacao/primeiro-grupo.md). Certificado público, custo, capacidade e uma entrega das Apps no Railway continuam pendentes.
