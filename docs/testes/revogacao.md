# Revogação no Kanban individual

O [resultado de 18/12/2026](../../MANUTENCAO.md#revogação-de-token-e-de-acesso-ao-repositório) distingue dois efeitos em três roteiros. Revogar um token testa a validade da sessão. Remover uma colaboradora testa o acesso a um repositório mesmo com login válido. Execute cada prova separadamente. A suíte de rotina usa [pessoas e credenciais fictícias](../curso/08-revogacao.md).

## Preparar as provas

Use um projeto de desenvolvimento exclusivo, com o [login individual](../../README.md#login-individual-com-github) e um workspace privado de treinamento já ativo. Pare instâncias concorrentes na mesma porta e no mesmo volume. Use a conta titular, Docker Compose, Bash ou Zsh e GitHub CLI autenticado. Não troque credenciais. Não use o complemento do protótipo nem libere vagas. Não crie, edite ou arraste cartões. As provas exigem somente leituras do Kanban.

Antes e depois, compare localmente as pontas, proteções e árvore pelo [procedimento de ativação](../../MANUTENCAO.md#teste-da-primeira-ativação). Exija árvore completa. Confira os colaboradores e convites pendentes em **Settings → Collaborators** no repositório de dados. Se já houver um vínculo com a participante, escolha outro ambiente. Registre apenas quantidades, estado da interface, sucesso ou falha e encerramento. Não copie cartões, logins, URLs de retorno, cookies, tokens ou logs brutos.

## Prova A — invalidar um único token

**Efeito real.** O [complemento de teste](../../compose.revogacao.yaml) solicita ao GitHub a [revogação de um token](https://docs.github.com/en/rest/apps/oauth-applications#delete-an-app-token). Use apenas uma nova sessão autorizada para esse fim. A primeira leitura bem-sucedida do Kanban pelo login indicado provoca a solicitação assim que a API termina de enviar a resposta. Cada reinício do processo prepara outra execução. Não compartilhe a instância. A autorização geral da App, o segredo, o PEM e a instalação devem permanecer disponíveis.

1. Na raiz, substitua o login fictício pelo titular de teste, sem arroba. Use o projeto em que a vaga está ativa. Se precisar de outro nome, ajuste todos os comandos. A inicialização recria a API e encerra sessões locais antigas.

```sh
export UAITATU_REVOGAR_LOGIN=conta-exemplo
ensaio_token() {
  docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml -f compose.revogacao.yaml "$@"
}
ensaio_token up -d --build --force-recreate
```

2. Aguarde a compilação do front. Entre em [localhost:3001](http://localhost:3001) com a conta indicada. Use **Consultar instalações → Verificar permissões → Abrir Kanban**. Confira a origem e o modo de acesso. Mantenha a aba visível. A primeira tela pode continuar exibindo a versão que já havia sido entregue.
3. No mesmo terminal, procure somente o resultado do ensaio. Espere uma ocorrência de HTTP 204. Se faltar ou houver outro status, pare e confira o login escolhido, a leitura e a disponibilidade do GitHub. Não imprima os demais logs nem remova a autorização inteira para compensar.

```sh
ensaio_token logs --no-log-prefix back | grep '^Ensaio de revogação individual'
```

4. Use **Atualizar do Git**. Se a aba ficou oculta, voltar a ela já pode disparar a verificação. Espere **Entrar com GitHub**, sem dados privados. Recarregue e confirme a entrada anônima. Entre novamente no mesmo processo e abra o quadro. A leitura deve funcionar com a nova sessão. Saia pela conta.
5. Mesmo em falha, desative a prova. O comando abaixo preserva o volume. Para a prova B, inicie o login comum.

```sh
ensaio_token down
unset UAITATU_REVOGAR_LOGIN
unset -f ensaio_token
```

**Como funciona.** O complemento monta [RevogarSessao.cs](../../scripts/RevogarSessao.cs) somente na cópia do SDK no contêiner. Insere a chamada em [IndividualWorkspace](../../back/src/UaiTatu.Api/IndividualWorkspace.cs) após a verificação final de leitura, antes de compilar. A ferramenta só atua em Development, uma vez por processo, com o login selecionado e um token de usuário da App. Envia a solicitação diretamente ao GitHub, sem seguir redirecionamentos. Não altera a árvore do aplicativo no computador, não cria uma rota e não persiste a credencial. O tratamento da próxima consulta é o mesmo da API comum. Remova o contêiner com o comando acima, pois apenas pará-lo mantém a cópia instrumentada.

## Prova B — retirar o acesso de uma pessoa

**Efeito real.** Convites expõem o histórico privado e podem enviar uma notificação. Em [repositório pessoal privado](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/permission-levels-for-a-personal-account-repository), uma colaboração concede escrita. Para testar leitura sem escrita, use um ambiente de organização com papel de leitura ou o simulador. Confirme o consentimento, a conta exata e a autorização para convidar e remover antes de compartilhar. Use perfis separados do navegador. Duas abas no mesmo perfil compartilham sessão.

Se as pessoas estiverem em perfis separados e apenas um deles for visível ao agente, combine três conferências com a participante. Registre quais foram relatadas e quais foram observadas diretamente. Basta descrever o resultado, sem compartilhar capturas ou dados do quadro.

| Momento | Confirmação necessária no perfil participante |
| --- | --- |
| Antes do convite | A saudação corresponde à conta combinada. A consulta terminou com sucesso e o destino de teste está ausente. |
| Após aceitar | A nova consulta encontra o destino privado exato, a verificação não indica administração e o Kanban abre. Mantenha a sessão aberta. |
| Após remover | A nova leitura e a tentativa seguinte não recuperam os dados. O login continua válido e o destino some do catálogo. |

Uma saudação isolada comprova apenas o login. Se a participante não puder continuar, encerre o acesso temporário antes de adiar. A conta titular deve continuar conseguindo atualizar o quadro.

1. Inicie a instância comum e mantenha a App restrita ao destino de treino.

```sh
UAITATU_BETA_CAPACITY=0 docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml up -d --build
```

2. No perfil titular, entre e abra o quadro. No perfil participante, acesse [localhost:3001](http://localhost:3001) e escolha **Entrar com GitHub**. Cada pessoa confirma a própria identidade e consentimento. Se só um perfil estiver conectado ao agente, a participante conduz seu login no outro perfil. Nunca transfira cookies. **Antes de convidar**, confirme que a outra conta consegue autorizar a App e que ainda não vê o destino ao consultar as instalações.
3. Confira a [visibilidade da App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/making-a-github-app-public-or-private). A UaiTatu Dev é privada e de titularidade pessoal. No [ensaio com a conta externa](../../MANUTENCAO.md#revogação-de-token-e-de-acesso-ao-repositório), o GitHub mostrou 404 na autorização. Nesse caso interrompa antes de enviar o convite. Uma colaboração no repositório pessoal não torna a pessoa titular da App. Registre a recusa separadamente de uma revogação. Uma App pública habilitada para o ensaio exige sua própria configuração OAuth, instalação e ativação em projeto separado. Preserve a App privada e o registro de ativação existente.
4. Apenas se a entrada funcionar, o titular convida a conta autorizada no repositório de treino. A participante aceita no perfil dela e usa **Atualizar instalações → Verificar permissões → Abrir Kanban**. Confira o mesmo quadro, o acesso conforme o papel e a ausência de administração para a participante. Mantenha ambas as sessões abertas. Não salve alterações.
5. O titular [remove apenas a colaboração temporária](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/removing-a-collaborator-from-a-personal-repository). Confirme no GitHub que não há colaboração nem convite residual. Na sessão participante, use **Atualizar do Git**. A tela deve limpar quadro, cartões e histórico. **Tentar de novo** não deve recuperar o conteúdo. Volte à conta e consulte as instalações novamente. O destino não deve aparecer. Na sessão titular, a atualização deve continuar funcionando.
6. Se houver demora de propagação, registre o intervalo e o resultado de cada leitura. Uma falha de rede é inconclusiva. Se a nova consulta ainda mostrar dados após remoção confirmada, interrompa e investigue em ambiente isolado. O GitHub não apaga cópias obtidas anteriormente. Em qualquer interrupção, cancele somente o convite pendente deste ensaio ou remova a colaboração temporária já aceita. Preserve acessos anteriores.
7. Saia do UaiTatu nos dois perfis. Compare o Git e o estado dos convites com a preparação. Encerre sem apagar volumes.

```sh
docker compose -p uaitatu-login --env-file .env.login -f compose.yaml -f compose.login.yaml down
```

## Prova C — retirar a leitura mantendo a participação na organização

Uma [App privada da organização](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/making-a-github-app-public-or-private) exige que a pessoa pertença à organização para autorizar o login. Separe o vínculo com a organização da permissão no repositório. O [laboratório da criação guiada](../../MANUTENCAO.md#criação-guiada-em-organização) usa outra App e outro volume. Este roteiro exige a autorização das duas pessoas para o convite, o acesso temporário, a remoção e as alterações reversíveis nas permissões. Não use uma organização com outros membros, repositórios de clientes, equipes ou convites existentes.

1. Confira no painel a conta administradora. Registre as permissões originais em **Settings → Member privileges**, membros, colaboradores, convites, referências e árvore completa. Reabra o Compose da organização com zero vagas e o arquivo de login próprio, usando os comandos abaixo. Confirme o acesso do titular ao Kanban. Com dois perfis, mantenha a sessão do titular para comparar. Com um único perfil, saia do UaiTatu antes de entrar com outra conta. Confira a saudação a cada entrada. A troca no GitHub por si só não altera a sessão do UaiTatu. Nesse caso registre a comparação como sequencial.
2. Em **Member privileges**, ajuste a permissão padrão de repositórios para **None** e desabilite a criação de repositórios pelos membros. Confira as duas configurações antes de convidar pelo painel **People**. Convide exclusivamente a conta combinada como membro comum, sem equipe. Se a CLI recusar o convite por falta de escopo, confirme se há pendência antes de tentar pelo painel. Não aumente permissões da CLI para este ensaio.
3. Após aceitar o convite, a participante entra pelo login da App da organização e consulta as instalações. Confira a ausência do destino. O catálogo pode mostrar a organização sem o repositório. Se houver acesso prévio, interrompa e investigue a origem.
4. Conceda somente **Read** à participante no repositório privado autorizado. Confira o papel efetivo em **Settings → Collaborators and teams**. Na mesma sessão da participante use **Atualizar instalações → Verificar permissões → Abrir Kanban**. A App pode ter escrita em conteúdo e a pessoa ver **Somente leitura**. Confirme o mesmo cartão, ausência de administração e de criação de tarefas. Abra **GitHub · Repositório e acesso**, confira que **Baixar backup** não aparece e feche a janela. Não grave nada. Se só a listagem funcionar, investigue a [consulta do papel](../../MANUTENCAO.md#consulta-de-instalações-e-permissões) e recomece a prova de leitura sem elevar privilégios.
5. Retire apenas o acesso direto ao repositório, mantendo a pessoa na organização. Confirme a ausência da permissão e o vínculo de membro ainda ativo. Sem sair, reiniciar a API ou trocar a conta do UaiTatu, clique em **Atualizar do Git** e depois em **Tentar de novo**. Espere **Acesso não confirmado** sem repositório, cartões ou histórico. Recarregue a página e use **Consultar instalações**. Confira que a saudação continua correta e o destino desapareceu. Uma sessão encerrada ou erro de rede não comprova perda seletiva de leitura.
6. Mesmo diante de falha, encerre a sessão da participante. No GitHub, volte à conta titular. Cancele o convite pendente ou retire o acesso direto e remova o membro temporário em **People**. Confira a seleção de uma única conta antes de **Remove from organization**. Confira que restou apenas o titular e que não há convites nem colaboradores externos. Só então restaure os privilégios originais. Compare membros, permissões, seleção da App, referências e árvore com a preparação. Verifique novamente o Kanban do titular. Saia e encerre o Compose da organização preservando o volume.

### Conferências da prova C

Adapte os valores fictícios ao laboratório autorizado. Use o nome do projeto da ativação original e confira o volume antes de subir. A CLI do titular permanece autenticada separadamente do Chrome. Os comandos `gh` abaixo só consultam o estado. Execute a função de conferência depois da concessão e depois da retirada da leitura, antes de remover a participação.

```sh
projeto=uaitatu-laboratorio
ambiente="$HOME/.config/uaitatu/laboratorio/login.env"
org=equipe
repo="$org/dados-ensaio"
participante=conta-de-treino
compose_prova_leitura() {
  docker compose -p "$projeto" --env-file "$ambiente" -f compose.yaml -f compose.login.yaml "$@"
}
conferir_papel_temporario() {
  gh api "repos/$repo/collaborators/$participante/permission" --jq .permission &&
    gh api "orgs/$org/memberships/$participante" --jq '[.state,.role]'
}
UAITATU_BETA_CAPACITY=0 compose_prova_leitura up -d --build --wait
```

Espere `read` e depois `none` na primeira consulta de `conferir_papel_temporario`. A segunda deve manter `active` e `member` nas duas chamadas. Uma recusa da CLI exige conferência pelo painel. Se a permissão continuar ativa, verifique vínculos por equipe e a permissão padrão antes de interpretar o resultado. Não remova vínculos preexistentes.

Após o passo 6, conte os marcadores nos logs disponíveis e encerre o ambiente. Se a contagem for positiva, proteja os registros e siga a [orientação de recuperação](../../MANUTENCAO.md#login-real-com-a-uaitatu-dev). Uma amostra sem ocorrências não comprova ausência de qualquer vazamento.

```sh
(
  set -eo pipefail
  compose_prova_leitura logs --no-log-prefix |
    awk -v conta="$participante" -v nome="${repo#*/}" 'index($0,conta) || index($0,nome) || /[?&]code=|[?&]state=|access_token|client_secret=|Authorization: Bearer|quadros\// {n++} END {print n+0}'
)
compose_prova_leitura down
```
