# Retirar a escrita durante a revisão de um PR

**Pergunta.** O que acontece quando a conta perde a escrita depois que o servidor já preparou o movimento? Use o [teste local da aula 30](../curso/30-revogacao-pr.md) para a rotina. A prova externa altera acessos reais e exige autorização específica. A [execução de 19/12/2026](../../MANUTENCAO.md#revogação-durante-o-processamento-de-uma-revisão) já foi encerrada.

## Preparação do laboratório

1. Aplique os [limites do ensaio com duas contas](revisoes.md#preparação-e-limites) e a [preparação das duas Apps](eventos-reais.md#preparação). Adapte somente o cenário. Use um par de repositórios pessoais privados fictícios, um titular e uma conta de revisão sem acesso inicial. Os convites dão leitura do histórico e escrita. O GitHub pode notificar os participantes. O cartão, o histórico do PR e os commits ficam registrados. Não use clientes, outras instalações, colaboradores, workflows ou automações externas.
2. Registre, em local restrito, as pontas, tags, árvores, convites, colaboradores, permissões e seleção das Apps. Confira webhook desligado, URL, segredo e eventos ausentes. Suspenda outras edições. O ambiente anterior precisa estar inativo e o vínculo antigo revogado. Preserve os volumes. Nunca troque de diário para ignorar uma lacuna de uma integração ativa.
3. Use Docker Compose com a imagem de desenvolvimento, GitHub CLI com o titular, Chrome, Python 3 e a configuração de [login e vínculos](../../README.md#projetos-vinculados). Aponte os arquivos de credenciais e o segredo temporário por caminhos externos protegidos. Configure a origem de login e uma vaga local. Use um projeto exclusivo. O exemplo pressupõe as variáveis configuradas no terminal local e uma conta fictícia chamada `bia`. Substitua pelo login autorizado, sem arroba.

```sh
export UAITATU_REVIEWER=bia
export UAITATU_BETA_CAPACITY=1
laboratorio_revisao() {
  docker compose -p uaitatu-ensaio-revogacao \
    -f compose.yaml -f compose.login.yaml -f compose.vinculos.yaml \
    -f compose.automacoes.yaml -f compose.ingresso.yaml \
    -f compose.teste-revogacao-pr.yaml "$@"
}
laboratorio_revisao config --quiet
laboratorio_revisao up -d --build --wait front ingresso
```

O [complemento de teste](../../compose.teste-revogacao-pr.yaml) injeta a [pausa](../../scripts/PausaRevisao.cs) apenas no código copiado para o contêiner do SDK. Não monte a árvore do código do back com escrita. Ele aguarda o primeiro pedido de alterações da conta indicada com movimento gravável. A pausa ocorre depois de obter a referência de escrita e antes da última comparação de permissão. O controle usa arquivos locais no contêiner, sem endpoint HTTP. Nesse intervalo a operação segura o acesso exclusivo ao registro de admissões. Não tente consultar o painel ou o Kanban antes de liberar a pausa.

4. Ative o workspace existente. Para reproduzir a numeração, parta do fim da [aula 29](../curso/29-revisoes.md). Crie uma tarefa fictícia ao final de **A fazer**. Confira a adição exclusiva do Markdown e a atualização do índice. Use a referência real nos próximos passos, sem reiniciar contadores ou reutilizar cartões. Aprove pelos dois lados, com regras padrão, sem título e sem link.
5. Exponha somente o POST de eventos em HTTPS autorizado. Confira certificado, assinatura, ping e seleção completa antes de ativar apenas **Pull request** e **Pull request review**. O comando acima prepara o ingresso local. O [encaminhamento específico do laboratório](../../DECISOES.md#revogação-de-escrita-em-uma-entrega-pendente) não faz parte da configuração padrão. Não use os modos de túnel público ou fictício para eventos privados.
6. Crie uma branch exclusiva sem referência no nome e adicione um único arquivo fictício. Abra um PR interno em rascunho para main com `UaiTatu FIN-5` em linha própria na descrição. Aguarde **Em andamento** e uma caixa desmarcada. Torne o PR pronto e aguarde **Em revisão**. Convide a segunda conta para os dois repositórios e aceite com ela. Confirme escrita efetiva em ambos antes do parecer. Verifique que os eventos anteriores já foram consumidos. Guarde o SHA dos dados, a árvore e a descrição atual do PR para comparação.

## Pausa, recusa e nova tentativa

Prepare os comandos antes de enviar a revisão. Em **Files changed**, a segunda conta confere o arquivo e envia **Request changes** uma vez. Se houver erro de interface, consulte a lista de revisões antes de repetir. Em **Advanced**, confira a entrega original `pull_request_review.submitted`, o 202 e a autoria. Use o ID numérico da entrega obtido pela API autenticada da App na variável `entrega`. Não use o número do PR, o ID do parecer ou o GUID. Não copie payloads nem imprima o diário. O [verificador local](../../scripts/verificar_revogacao_pr.py) exige exatamente um vínculo no diário e um PR.

```sh
conferir_diario_revisao() {
  laboratorio_revisao exec -T back cat /data/beta/deliveries-v1.json |
    python3 -B scripts/verificar_revogacao_pr.py "$1" "$entrega"
}
laboratorio_revisao exec -T back test -f /tmp/uaitatu-revisao.pausada
conferir_diario_revisao pausa
```

- **Pausa.** Espere o arquivo aparecer. A entrega deve estar pendente, com leitura e escrita e o último PR salvo em `ready`. Confira outra vez a escrita nos dois destinos e o SHA inicial. Se algo divergir, pare. Pelo titular retire **somente** a conta de teste dos colaboradores dos dados. Confirme que ela não tem acesso nem convite pendente nos dados, mantém escrita no código e o SHA continua o mesmo. Só então libere a pausa.
- **Recusa.** O consumidor deve detectar a mudança, gravar a redução e pausar até a próxima consulta. Rode a conferência durante essa janela. Se ainda estiver processando, aguarde alguns segundos e consulte novamente. Uma conferência tardia não substitui a evidência da recusa.

```sh
laboratorio_revisao exec -T back touch /tmp/uaitatu-revisao.liberar
conferir_diario_revisao recusa
```

- **Retomada.** Após o próximo ciclo, o diário deve ter avançado, sem pendência, com parecer `changes` e sem escrita. Confira que o painel voltou a indicar consulta concluída. Releia o Git e use **Atualizar do Git** no Kanban. Exija o mesmo SHA, árvore e descrição do PR, com uma única tarefa em **Em revisão**. O parecer foi recebido, mas não autorizou um commit.

```sh
conferir_diario_revisao retomada
```

## Interrupção e encerramento

A espera tem limite de três minutos por tentativa. O prazo vencido interrompe a tentativa. A operação pode voltar a aguardar no próximo ciclo. Se o arquivo de pausa continuar presente após o prazo, não deduza que a mesma tentativa continua em andamento. Confira o diário e o horário antes de agir. Se faltar prova da revogação, não crie o arquivo de liberação. Pare o back, desligue os eventos, retire os acessos, preserve o diário e investigue a [recuperação das entregas](../../MANUTENCAO.md#processamento-das-entregas). Não reative a escrita no meio da prova. Não force reenvios. Em caso de falha do túnel, encerre a exposição e confirme a limpeza nas configurações do GitHub.

Depois da retomada confirmada, retire o acesso ao código. Confira ambos os destinos. Pelo titular feche o PR sem merge. Aguarde o evento de fechamento e um novo commit automático em **Em andamento**. Compare o pai com o SHA registrado antes da revisão. Preserve todos os demais cartões, dados e arquivos anteriores. Remova somente a branch de ensaio depois de confirmar a ponta e a ausência de outro trabalho. Siga a [limpeza das duas contas](revisoes.md#parada-e-limpeza), revogue o vínculo, desligue o encaminhamento, descarte os segredos temporários e encerre com `laboratorio_revisao down` sem remover volumes. A pausa não deve permanecer em uso normal.
