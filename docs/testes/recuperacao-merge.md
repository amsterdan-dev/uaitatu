# Recuperação de um merge com duas tarefas

Use a [aula 31](../curso/31-recuperacao-merge.md) para testar sem acessar contas do GitHub. Esta prova externa usa GitHub, Chrome, GitHub CLI, Python 3, Docker Compose e um consumidor de desenvolvimento. O merge e o histórico de dados ficam registrados. O [ensaio de 19/12/2026](../../MANUTENCAO.md#teste-de-merge-recuperado-após-falha) teve autorização própria.

## Antes de começar

1. Obtenha autorização para o par pessoal privado fictício, o ingresso HTTPS, as edições, os reenvios e a integração de um único arquivo novo em `main`. Não use dados de clientes. Registre localmente as pontas, as árvores completas, as tags, a seleção e as permissões das Apps. Exija um titular administrador nos dois lados, nenhuma outra conta, convite, workflow, assinante externo ou PR aberto. Verifique todas as instalações da Automations. Só o projeto de treino pode estar selecionado. Exija ausência de webhook, segredo, URL e eventos anteriores.
2. Siga a [preparação do ensaio de eventos](eventos-reais.md#preparação) com as adaptações abaixo. Mantenha um consumidor e um volume exclusivo. Para continuar da [aula 30](../curso/30-revogacao-pr.md), preserve os cinco números e todos os quadros existentes. O vínculo daquela prova deve estar revogado. Não reaproveite a pausa de revisão. Configure login, credenciais e arquivos externos protegidos como em [Automações](automacoes.md#ensaio-externo-com-duas-apps). Não imprima o diário ou os segredos.
3. Reserve uma branch nova sem referências e os nomes de dois quadros novos. Se já existirem, escolha outro par de treino compatível com o verificador. Prepare a instância local com as variáveis exportadas. A função abaixo configura o ingresso local. A saída HTTPS do back para o GitHub e a publicação restrita do ingresso devem ser verificadas em separado.

```sh
export UAITATU_MERGE_BRANCH=codex/recuperar-merge-exemplo
export UAITATU_BETA_CAPACITY=1
laboratorio_merge() {
  docker compose -p uaitatu-ensaio-merge \
    -f compose.yaml -f compose.login.yaml -f compose.vinculos.yaml \
    -f compose.automacoes.yaml -f compose.ingresso.yaml \
    -f compose.teste-merge.yaml "$@"
}
laboratorio_merge config --quiet
laboratorio_merge up -d --build --wait front ingresso
laboratorio_merge exec -T back grep -B2 FalhaMerge /app/src/UaiTatu.Infrastructure/AutomationGitHub.cs
```

O [complemento](../../compose.teste-merge.yaml) injeta [duas falhas](../../scripts/FalhaMerge.cs) na cópia do SDK. Confira uma chamada a `Antes` após salvar `Pending` e uma a `Depois` após o commit bem-sucedido. Não monte o código do back com escrita. Os marcadores em `/tmp` pertencem ao contêiner e desaparecem se ele for recriado. A falha depende da branch, da ação de merge e do ambiente Development. Não há rota HTTP de controle.

4. Entre pelo Chrome, ative o workspace existente e aprove o vínculo pelos dois lados com regras padrão, sem título nem link. Crie **Recuperacao A** e **Recuperacao B**, [prepare as colunas e o fluxo avançado](quadros.md#preparar-um-quadro-de-desenvolvimento) em cada quadro e inclua uma tarefa nova em **A fazer** em cada um. Aguarde a gravação e confira as referências no índice. Use os dois últimos números do workspace FIN. Não zere o contador. Confira que nenhum arquivo anterior mudou, salvo a adição ao índice. Em telas baixas abra o segundo formulário enquanto o aviso da gravação anterior está visível. O botão de criar deve permanecer acessível ao clique. Em dúvida, releia o Git antes de repetir.
5. Exponha somente o POST exato de eventos com TLS verificado. Execute os [testes de ingresso](ensaio-local.md#entrada-do-webhook-em-loopback) e as provas HTTPS fictícias antes de configurar o webhook. Siga os passos 7 e 8 da preparação de eventos. Só depois do ping assinado com 202 habilite exclusivamente **Pull request**. A [exceção temporária](../../DECISOES.md#encerramento-por-merge-após-falha-temporária) já terminou. Não envie eventos reais aos modos de túnel fictício ou público.

## Produzir e recuperar a falha

1. Crie a branch indicada a partir de `main` no próprio projeto de código e acrescente um arquivo de treino novo. Abra um PR em rascunho para `main`, com uma linha própria como `UaiTatu FIN-6 FIN-7`. Confira duas caixas desmarcadas e dois cartões em **Em andamento**. Torne o PR pronto. Aguarde **Em revisão** nos dois quadros. Marque ambas as caixas sem editar os identificadores ocultos. Aguarde o consumo do evento de edição e guarde o SHA completo dos dados como `testemunha`. Ele deve coincidir com `Witness` do PR, com `Observed` anterior ao merge. Confira a origem, o diff de um arquivo, a ponta da branch e a base antes de integrar.
2. Faça o merge uma vez. Em **Advanced**, confira a entrega original de fechamento com merge e resposta 202. Guarde em `entrega` o identificador numérico da entrega, distinto do número do PR. Aguarde o marcador e confira o diário no ambiente restrito. A consulta abaixo só imprime a etapa e o andamento. Use o laboratório de um vínculo e um PR. Não copie o conteúdo do diário.

```sh
estado_merge() {
  laboratorio_merge exec -T back cat /data/beta/deliveries-v1.json |
    python3 -c 'import json,sys
d=json.load(sys.stdin)
v,=d["Links"].values()
p,=v["Pulls"].values()
e=int(sys.argv[1])
print(p["Stage"], "pendente", v["Pending"]==e and v["Last"]<=d["Last"]<e,
      "concluída", v["Pending"] is None and v["Last"]==e<=d["Last"])' "$1"
}
laboratorio_merge exec -T back test -f /tmp/uaitatu-merge.interrompido
estado_merge "$entrega"
```

3. Espere `ready pendente True concluída False` e a mesma ponta dos dados. Deixe A intacta. Em B use **Atualizar do Git**, **Mover tarefa**, **Em andamento** e **Confirmar movimento**. Espere a gravação e volte para **Em revisão**. Exija dois commits consecutivos, somente a troca de caminho de B e a mesma árvore da testemunha no retorno.
4. Libere a indisponibilidade uma vez. Não reinicie o serviço nem reenvie o evento. O consumidor espera um minuto depois de cada tentativa. O tempo das chamadas se soma ao intervalo.

```sh
laboratorio_merge exec -T back touch /tmp/uaitatu-merge.disponivel
```

5. Assim que o marcador seguinte aparecer, confira a pendência outra vez e guarde a nova ponta de dados. O Git já aceitou o commit, mas a falha local interrompeu o processamento antes da confirmação no diário.

```sh
laboratorio_merge exec -T back test -f /tmp/uaitatu-merge.gravado
estado_merge "$entrega"
```

6. Aguarde a próxima consulta e repita apenas `estado_merge "$entrega"`. Exija `closed pendente False concluída True` sem novo commit. Em **Atualizar do Git**, confira A em **Encerradas (1)** com motivo de conclusão, B aberta com um aviso de histórico nos detalhes. Confira a revisão de recuperação no fluxo de A e uma chave de processamento por tarefa.
7. Reabra A em **Em revisão**. Aguarde o commit, anote a ponta e reenvie a entrega original em **Advanced**. Confira o 202 e espere o cursor global alcançar o novo ID. O vínculo conserva o ID original. A ponta precisa continuar igual e o aviso de B deve permanecer único. Use **Ignorar aviso** apenas em B. Repita a conferência com outro reenvio do original. Espere os dois cartões abertos e o aviso ausente. Guarde a ponta como `fim`.

## Conferência e limpeza

Com `dados` e `codigo` no formato `titular/repositorio`, `numero` igual ao número do PR e os dois SHAs completos, execute o [verificador somente de leitura](../../scripts/verificar_merge.py).

```sh
python3 -B scripts/verificar_merge.py "$dados" "$codigo" "$numero" "$testemunha" "$fim"
```

Ele reconstrói seis árvores em cinco commits lineares após a testemunha. Confere os arquivos de cada etapa, os dois registros de processamento, a reabertura com o mesmo Markdown e a dispensa. A comparação com a linha de base anterior à criação dos quadros, a observação das pendências e os IDs dos reenvios são conferências separadas. No projeto de código confira os dois pais do merge, a única adição e os arquivos anteriores intactos.

**Parada.** Interrompa novas gravações diante de divergência de repositório, autorização, TLS, referência, par de pais ou conteúdo. Se a entrega estiver pendente e o teste precisar ser abandonado, pare o consumidor antes de investigar. Preserve os dois históricos e o volume. Consulte a [recuperação do diário](../../MANUTENCAO.md#processamento-das-entregas) em caso de lacuna. Antes de retomar confirme o vínculo, a autorização e os registros no Git. Uma pendência pode já ter produzido o commit. Não edite o diário, não apague as chaves de processamento e não force outro merge.

**Encerramento.** Desative a assinatura de PR. Revogue o vínculo do ensaio e saia do UaiTatu. Desligue o webhook, remova a URL e o segredo temporários e confira o estado pela API. Feche o ingresso externo, descarte a identidade temporária, use `laboratorio_merge down` com os mesmos complementos e descarte as cópias temporárias das credenciais. Preserve os volumes e as chaves originais. Exclua somente a branch nova depois de confirmar o merge e o SHA da ponta. Se houver dúvida, preserve a branch e relate a pendência. Compare tags, permissões, instalações e arquivos antigos com a linha de base. Os novos quadros e o arquivo integrado permanecem. Uma falha no ensaio não autoriza reescrever o histórico.
