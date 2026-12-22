# Reverter uma entrega e reabrir apenas uma tarefa

A [regra do beta](../../DECISOES.md#reversão-de-uma-entrega-de-código) deixa a reabertura a cargo da equipe. Para treinar sem contas reais, siga a [aula 32](../curso/32-reversao.md). O procedimento abaixo exige autorização própria. A autorização do [ensaio de 19/12/2026](../../MANUTENCAO.md#teste-de-reversão-de-uma-entrega) foi pontual.

## Preparação e efeitos

1. Reserve um par pessoal privado com dados exclusivamente fictícios. O titular precisa administrar os dois lados e ter escrita nos dados. Obtenha autorização para o ingresso HTTPS, as duas integrações em `main`, dois cartões, a reabertura do primeiro e o reenvio. Os commits, o quadro e os dois PRs ficam no histórico. O segundo PR desfaz somente a adição feita pelo primeiro.
2. Siga a [preparação do laboratório de eventos](eventos-reais.md#preparação). Aplique as verificações de contas, instalações, chaves e seleção. Não use outro colaborador, convite, assinante externo, workflow, PR aberto ou processo concorrente. Guarde em área restrita as pontas, árvores, tags, acessos e configuração inicial. O webhook deve começar desligado, sem endereço, segredo ou assinatura de eventos. A Automations precisa atender somente ao projeto de treino.
3. Para continuar da [recuperação de merge](recuperacao-merge.md), mantenha os dados já numerados, sem zerar o índice. O vínculo anterior deve estar revogado. Use um projeto Compose novo, um volume exclusivo e um único consumidor. Não inclua os complementos de injeção de falhas. Configure as [duas Apps e os caminhos externos](automacoes.md#ensaio-externo-com-duas-apps), o login local e a capacidade de teste antes de iniciar. A função prepara a entrada local. Valide também a saída do back para o GitHub.

```sh
export UAITATU_BETA_CAPACITY=1
laboratorio_reversao() {
  docker compose -p uaitatu-ensaio-reversao \
    -f compose.yaml -f compose.login.yaml -f compose.vinculos.yaml \
    -f compose.automacoes.yaml -f compose.ingresso.yaml "$@"
}
laboratorio_reversao config --quiet
laboratorio_reversao up -d --build --wait front ingresso
```

4. Entre pelo Chrome, valide o workspace existente e aprove o vínculo pelos dois lados. Deixe título e link desligados e mantenha o destino padrão. Exponha apenas o POST de eventos no ingresso HTTPS autorizado com certificado conferido. Valide os casos HTTP e HTTPS sintéticos e o ping assinado conforme os passos 7 e 8 do laboratório de eventos. Assine apenas **Pull request** depois do ping 202. Não reutilize uma URL de ensaio anterior ou os modos de túnel para dados públicos e fictícios.
5. Crie o quadro **Reversao controlada** e [prepare as colunas e o fluxo avançado](quadros.md#preparar-um-quadro-de-desenvolvimento). Se o nome ou o caminho já existir, pare e escolha outro laboratório compatível. Crie duas tarefas novas ao final de **A fazer**. Confirme a origem, o índice, os IDs e a preservação do restante do repositório. Os exemplos usam FIN-8 e FIN-9. Substitua pelos dois últimos números reservados para esse quadro, em ordem de criação.

## Entrega e reversão

Acompanhe cada entrega em **Advanced** e confira o consumo antes de concluir o efeito. Um 202 por si só comprova o recebimento. A cada etapa, compare a ponta da branch de dados e releia o quadro com **Atualizar do Git**. O consumidor espera um minuto após cada tentativa.

1. Abra uma branch nova a partir da ponta inicial do projeto de código. Acrescente um único arquivo de treino novo em um commit. Abra um PR interno em rascunho para `main` com `UaiTatu FIN-8 FIN-9` em linha própria na descrição. Aguarde os dois cartões em **Em andamento** e duas caixas desmarcadas. Passe para pronto. Confira **Em revisão** e marque as duas caixas preservando os comentários ocultos. Aguarde o consumo da edição. Guarde a revisão completa dos dados em `revisao`, o número do primeiro PR em `entrega` e os caminhos dos dois Markdown.
2. Confira autor, origem, base, ponta e alteração de um único arquivo. Faça **Create a merge commit**. Guarde o ID numérico da entrega original de fechamento com merge. Confira os dois pais no projeto de código. Nos dados, exija um commit que remove os dois Markdown ativos e registra duas conclusões e duas chaves em `fluxo.json`. Ambas as conclusões apontam para a revisão guardada. O índice fica igual. Anote a ponta de dados após a conclusão.
3. A partir da nova ponta de código, crie outra branch. Faça um commit inverso que retire exclusivamente o arquivo de treino do primeiro PR. É possível usar `git revert -m 1` no merge em um clone isolado, depois de conferir o primeiro pai. Verifique que a árvore proposta é idêntica à anterior à entrega. Não use reset ou envio forçado. Abra outro PR interno para `main`, sem referências de tarefas no nome da branch ou na descrição. Confira o rascunho e o estado pronto. A descrição deve permanecer sem caixas, e os dados, na mesma revisão.
4. Confira que a base continua no primeiro merge e que o único arquivo retirado é o novo, com o mesmo hash. Integre com commit de merge. Guarde o número do segundo PR em `reversao`. Confirme o consumo do segundo fechamento, a árvore de código original, a mesma ponta dos dados e as duas tarefas ainda em **Encerradas (2)**.
5. Selecione o grupo da primeira referência e confira que o destino inicial é **Em revisão**. Escolha **Em andamento** apenas nesse grupo. A seleção da segunda deve continuar em **Em revisão**. Acione **Reabrir FIN-8** uma vez. Espere a confirmação. Guarde a ponta dos dados em `fim`. Confirme o mesmo identificador, número e conteúdo na coluna escolhida, a outra conclusão intacta em **Encerradas (1)** e as duas chaves de processamento presentes.
6. Reenvie uma vez a entrega original de fechamento do primeiro PR pelo painel **Advanced** ou pela API da App. Confira o ID guardado no passo 2, o número do PR e a branch da entrega. O fechamento mais recente é o da reversão. Se o identificador divergir, pare antes do reenvio e consulte os dois eventos originais. Confira o 202 e aguarde o cursor global alcançar o novo ID. A posição do vínculo e a revisão dos dados devem permanecer iguais. Releia pelo Kanban. Confira a primeira tarefa aberta uma única vez e a segunda concluída.

## Verificação independente

Informe `dados` e `codigo` no formato `titular/repositorio`, os números dos dois PRs e os dois SHAs completos dos dados. Com GitHub CLI autenticada como titular, rode o [verificador somente de leitura](../../scripts/verificar_reversao.py).

```sh
python3 -B scripts/verificar_reversao.py "$dados" "$codigo" "$entrega" "$reversao" "$revisao" "$fim"
```

A conferência usa revisões imutáveis. Ela exige dois merges consecutivos, cada um com um commit de origem, e dois commits nos dados desde a revisão guardada. Compara árvores, modos, conteúdo, encerramentos e chaves. A comprovação de que o consumidor viu o segundo PR e o reenvio exige a observação do diário durante o teste. Para conferir sem imprimir payloads ou o diário inteiro, use a função abaixo com o ID numérico de cada entrega na variável `evento`. O campo de avanço do vínculo deve ser verdadeiro para o fechamento do segundo PR e falso para o reenvio posterior. A consulta pressupõe um único vínculo.

```sh
laboratorio_reversao exec -T back cat /data/beta/deliveries-v1.json |
  python3 -c 'import json,sys
d=json.load(sys.stdin)
v,=d["Links"].values()
e=int(sys.argv[1])
print("cursor alcançou", d["Last"]>=e, "vínculo avançou", v["Last"]>=e, "sem pendência", v["Pending"] is None)' "$evento"
```

## Parada e recuperação

Pare se mudar a base, a seleção das Apps, a autorização, os arquivos, a origem do PR ou a continuidade do diário. Preserve os volumes e os históricos. Se a resposta se perder, confira o estado dos PRs e dos commits antes de tentar novamente. Se o primeiro merge tiver sido aceito e a reversão ainda não, valide de novo a ponta e o diff inverso. Diante de alterações concorrentes, suspenda a integração até conciliá-las. Se faltar o Markdown histórico, não recrie a tarefa nem renumere o índice. Confira a revisão gravada e siga o [guia dos dados](../../FORMATO.md#regras-e-tarefas-encerradas).

Ao terminar ou interromper, desative a assinatura de eventos, revogue o vínculo do ensaio e encerre a sessão local. Remova URL e segredo temporários, desligue o webhook e confira pela API. Encerre o túnel, descarte a identidade e as cópias temporárias e execute `laboratorio_reversao down` com os mesmos complementos. Preserve os volumes e as credenciais originais. Retire apenas as branches novas já integradas após conferir os SHAs. Preserve branches com trabalho pendente e registre qualquer divergência. Compare tags, acessos, arquivos anteriores e seleção das Apps com o início.
