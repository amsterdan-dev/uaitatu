# Ensaio de branch, PR e merge com duas GitHub Apps

**Efeito.** O teste grava um quadro, três tarefas e automações no Git de dados. No projeto de código ficam um arquivo fictício, o histórico de um PR e um merge. Haverá registros de entrega no GitHub. Use somente repositórios dedicados, sem dados de clientes, com autorização para todos esses efeitos e para a ativação temporária do webhook. O [resultado de 18/12/2026](../../MANUTENCAO.md#automações-reais-de-branch-pr-e-merge) distingue a prova com uma conta das variantes com duas pessoas.

## Preparação

1. Na raiz do aplicativo, rode a [suíte isolada](automacoes.md#prova-automática-em-docker) e os [14 casos locais](ensaio-local.md#entrada-do-webhook-em-loopback). Instale Docker Compose, Python 3, Git e GitHub CLI. No navegador e na CLI use o mesmo titular. Não mostre tokens, segredos, nomes privados ou conteúdos de eventos em relatórios.
2. Siga o [laboratório de vínculos](vinculos.md). Use dois repositórios pessoais privados com `main`, mesmo titular, acesso administrativo, sem PR, colaborador, assinante externo ou workflow que dispare outro serviço. Verifique as permissões e a lista **completa** de instalações da App de código. Exija apenas uma instalação com **Only select repositories**, apontando somente ao projeto fictício. Confira que não há eventos, webhook, URL ou segredo prévios. Se houver diferença, pare. Não substitua a configuração de outra prova.
3. Registre em local restrito as referências, árvores, configuração, estado do vínculo, seleção das Apps e projeto Compose. Use um workspace de treinamento ativo e vazio, índice de versão 2 com sigla FIN e contador zero. É possível usar um par previamente revogado com a configuração já gravada. Não reinicialize o índice nem apague cartões para repetir. O par usado em 18/12/2026 agora tem histórico e não atende mais à condição inicial.
4. Siga a [configuração das duas Apps](automacoes.md#ensaio-externo-com-duas-apps) com um único consumidor, chaves separadas e segredo aleatório de pelo menos 32 bytes em arquivo externo restrito. Use um volume exclusivo e porta local de login que corresponda ao callback da App. Não compartilhe o diário entre instâncias. Em rede restrita confirme que o back alcança o GitHub por HTTPS.
5. Entre pelo botão **Entrar com GitHub**. Se a tela retornar erro imediatamente, verifique a [origem do formulário](../curso/03-login-github.md#quando-o-teste-http-passa-e-o-botão-falha). Abra o Kanban selecionado, crie **Ensaio de eventos**, [prepare as colunas e o fluxo avançado](quadros.md#preparar-um-quadro-de-desenvolvimento) e inclua três tarefas fictícias em **A fazer**. Espere cada confirmação do Git. Se uma resposta se perder, releia antes de repetir. Confira FIN-1, FIN-2 e FIN-3. Guarde o SHA de 40 caracteres após a terceira gravação.
6. Na seleção de instalações, use **Gerenciar vínculos**, consulte, revise e aprove pelos dois lados. Deixe título e link do PR desligados e mantenha o destino padrão. Feche a aba do Kanban. Não desconecte o workspace.
7. Publique apenas a entrada Nginx de treinamento com TLS sob controle da equipe. Verifique o certificado e os [sete casos HTTPS](ensaio-local.md#túnel-temporário-com-dados-fictícios) com mensagens inventadas. Não use a opção `--tunel-ficticio` com eventos reais. Os comandos do [laboratório público](tls-local.md) criam outro ambiente com chaves inválidas e não ativam as Apps. A [exceção privada de 18/12/2026](../../DECISOES.md#exceção-para-eventos-do-par-privado-de-treinamento) foi pontual. Uma nova exceção exige nova autorização.
8. Em [GitHub Apps](https://github.com/settings/apps), abra a **UaiTatu Automations**. Siga a [configuração oficial](https://docs.github.com/en/apps/maintaining-github-apps/modifying-a-github-app-registration). Ative a URL exata terminada em `/api/github/events`, com TLS verificado, JSON e segredo idêntico ao da API. Sem configuração, a API de webhook da App pode retornar 404. Se for necessário cadastrar primeiro a URL, deixe a lista de eventos vazia até definir o segredo pela [API autenticada da própria App](https://docs.github.com/en/rest/apps/webhooks#update-a-webhook-configuration-for-an-app). Passe o valor em memória, sem argumento de terminal, histórico ou log. Confira `ping` com 202 em **Advanced**. Um primeiro ping sem assinatura deve ser recusado. Reenvie-o após configurar o segredo.
9. Em **Permissions & events**, assine exclusivamente **Create**, **Delete**, **Pull request** e **Pull request review**. Não amplie permissões. Reconfira a seleção, o vínculo ativo e o início do diário antes de criar a branch. O consumidor consulta o GitHub a cada minuto. O processamento pode durar mais de um ciclo. Um 202 não substitui a leitura do histórico, dos arquivos e do PR.

## Roteiro com verificador de leitura

O [verificador](../../scripts/verificar_eventos.py) usa somente consultas GET, sem credenciais das Apps. Os comandos abaixo são exemplos. Substitua os nomes pelos destinos autorizados. Defina `inicio` com a revisão registrada depois da terceira tarefa. Defina `numero` com o número do PR na abertura. Execute cada etapa antes de passar à próxima, com o PR no estado indicado.

```sh
dados=titular/dados-treino
codigo=titular/codigo-treino
inicio=$(gh api "repos/$dados/branches/main" --jq .commit.sha)
python3 -B scripts/verificar_eventos.py inicio "$dados" "$codigo" "$inicio"
```

1. Crie `fix/FIN-1-ensaio-automacoes` a partir da ponta conhecida de `main` do código. Acrescente um único arquivo novo de treinamento nessa branch. Aguarde FIN-1 em **Em andamento** e atribuída ao titular. FIN-2 e FIN-3 permanecem em **A fazer**. Rode a etapa `branch`.
2. Abra um PR rascunho dessa branch para `main` do mesmo projeto. Cole o trecho abaixo como descrição completa. Não acrescente texto ao final. Se o plano não oferecer rascunho, registre o limite e não marque essa etapa como validada.

```text
Ensaio do fluxo de revisão.

UaiTatu FIN-1 FIN-2
```

3. Aguarde ambas em **Em andamento** e uma caixa desmarcada por referência, sem títulos ou links. A ordem visual pode variar. Rode `rascunho`. Marque o PR como pronto. Aguarde as duas em **Em revisão** e rode `revisao`.
4. Marque apenas FIN-1. Em **Advanced**, solicite reenvio da entrega original de abertura. Confira o 202, a leitura pelo consumidor, a mesma revisão de dados e as duas caixas sem duplicação. Em projeto exclusivo do titular, uma revisão fictícia **Comment** deve manter **Em revisão**. Não solicite revisão externa. Rode `marcado`.
5. Verifique que a ponta de `main` do código não mudou, que a branch tem apenas o arquivo de treinamento e que a tarefa selecionada não foi editada. Aguarde o consumo das entregas anteriores. Integre o PR pelo commit conferido. Compare os dois pais do merge. Rode `merge` depois do processamento. Espere somente FIN-1 em **Encerradas**, FIN-2 em **Em andamento** com aviso e FIN-3 em **A fazer**. Confira também o quadro no navegador sem dispensar o aviso.
6. Após comprovar que a branch foi integrada, que sua ponta continua a mesma e que não há outros PRs abertos, remova somente a branch criada para a prova. Confirme a entrega `delete`, o consumo e a ausência de novo commit nos dados. Preserve os históricos e o arquivo integrado.

```sh
python3 -B scripts/verificar_eventos.py branch "$dados" "$codigo" "$inicio"
# Depois de abrir o PR, substitua 1 pelo número observado.
numero=1
python3 -B scripts/verificar_eventos.py rascunho "$dados" "$codigo" "$inicio" --numero "$numero"
python3 -B scripts/verificar_eventos.py revisao "$dados" "$codigo" "$inicio" --numero "$numero"
python3 -B scripts/verificar_eventos.py marcado "$dados" "$codigo" "$inicio" --numero "$numero"
python3 -B scripts/verificar_eventos.py merge "$dados" "$codigo" "$inicio" --numero "$numero"
```

A opção `--revisao` permite conferir um commit específico dos dados. A consulta do PR sempre observa seu estado atual. O script confere os caminhos e o conteúdo dos cartões abertos. No merge, compara a referência, o identificador, a coluna anterior, o motivo e o responsável de FIN-1 com o registro de encerramento. Também exige a pergunta exata sobre o encerramento de FIN-2. Uma mudança na posição dos vizinhos pode reescrever o campo `order`. Para conferir a autoria dos commits, examine também a lista de commits de dados desde `inicio`. Em um ciclo como o ensaiado, espere quatro commits da App de dados.

## Parada e recuperação

Interrompa se a seleção, o acesso ou o histórico mudar, se outra instalação aparecer ou se o prazo do endereço estiver perto do fim. Em inconsistência, pause o consumidor e preserve o diário e os dois históricos antes de investigar. Não reenvie uma entrega como substituto de reconciliação. A App distingue reenvios. Uma nova entrega genuína pode escrever no Git.

Desmarque os quatro eventos, salve e confirme a lista vazia. Desligue **Active** e retire apenas a URL e o segredo temporários. Verifique na tela e pela API. Uma resposta 404 isolada não comprova a restauração. Revogue o vínculo de teste, saia do UaiTatu e encerre o encaminhamento e a instância sem remover volumes. Remova as cópias temporárias de credenciais depois de parar os serviços. Compare chaves originais, seleção, permissões, referências e arquivos. Se perder a sessão, interrompa a exposição local imediatamente e conclua a limpeza no GitHub com o titular. Em nova ativação, o histórico anterior pode estar inacessível. Em caso de lacuna preserve o diário e siga a [recuperação das entregas](../../MANUTENCAO.md#processamento-das-entregas).
