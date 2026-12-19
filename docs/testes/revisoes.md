# Revisões de PR com duas contas

**Objetivo.** Observar dois pedidos de alterações no mesmo commit, uma correção e a aprovação da nova ponta. A permissão que muda é a escrita da segunda conta no repositório de dados. A [aula 29](../curso/29-revisoes.md) reproduz o raciocínio sem usar contas. Consulte o [resultado real](../../MANUTENCAO.md#revisões-reais-com-duas-contas).

## Preparação e limites

- Exija autorização do titular para os convites, o acesso temporário ao histórico privado com escrita, o PR com pareceres, a conexão HTTPS e a limpeza. Os convites podem enviar notificações. O histórico dos pareceres e o cartão criado permanecem. A [autorização de 18/12/2026](../../DECISOES.md#revisão-temporária-em-duas-contas) já terminou.
- Use duas contas de treino e um par pessoal privado e exclusivo. O titular administra ambos. A segunda conta começa sem acesso. Confira no GitHub a conta ativa, as referências, árvores, permissões, ausência de convites, outros colaboradores, assinantes externos, workflows e PRs abertos. Pare se houver dados alheios ou uma instalação adicional da Automations. Suspenda outras edições.
- Para usar o [verificador](../../scripts/verificar_revisoes.py), prepare o estado **final** do [ensaio anterior](eventos-reais.md), com FIN-1 encerrada, FIN-2 em **Em andamento** com aviso e FIN-3 em **A fazer**. Preserve a configuração e o índice na versão 2 com contador 3. Não apague dados nem reutilize a numeração para repetir o teste. O laboratório real já avançou.
- Siga a [preparação de HTTPS e das Apps](eventos-reais.md#preparação) com as adaptações abaixo. Somente uma instância pode processar o par. Nesta prova usamos outro projeto Compose e volume independente, uma vaga local, conexão do workspace existente e nova aprovação conjunta do vínculo antes de qualquer evento do projeto. Preserve o diário anterior. Não use volume novo para contornar uma lacuna de uma integração ativa.
- Deixe título e link desligados, regras padrão e colunas sem proteção. Assine somente **Pull request** e **Pull request review** depois de testar a assinatura do ping. Verifique novamente a seleção e os acessos das Apps. A CLI do titular e o Chrome da segunda conta devem permanecer identificáveis durante toda a prova.

## Procedimento

Em cada linha aguarde a entrega no GitHub, o processamento pelo consumidor e a leitura da branch de dados. Na tela do vínculo confira o diagnóstico. Com acesso operacional, compare o último ID consumido no diário com a entrega e confira que não há efeito pendente. Não divulgue o diário. Registre o SHA de dados em cada ponto, inclusive quando se repetir. O consumidor consulta a API periodicamente e uma entrega pode exigir mais de um ciclo.

| Variável | Ação | Resultado esperado em FIN-4 |
| --- | --- | --- |
| `inicio` | Pelo Kanban do titular, crie **Revisão fictícia em dupla** no fim de **A fazer**, sem responsável. Compare com a árvore anterior. | Novo Markdown e atualização do índice. Nenhuma outra mudança. |
| `rascunho` | Crie uma branch exclusiva a partir de main, com um arquivo de texto novo contendo “Exemplo de revisao”. Abra PR rascunho para main com a descrição indicada abaixo. | **Em andamento** e uma única caixa desmarcada sem detalhes privados. |
| `pronto` | Convide a segunda conta apenas para o código. Aceite com ela e confirme ausência de acesso aos dados. O titular torna o PR pronto. | **Em revisão**. |
| `sem` | Na segunda conta, abra **Files changed**, confira o arquivo e use **Submit review → Request changes**. Peça a correção da acentuação. | **Em revisão**, mesmo SHA de `pronto` após o consumo. |
| `ajustes` | Só agora convide a segunda conta para os dados. Aceite, confirme escrita e o mesmo SHA. Envie **novo** pedido sobre o mesmo commit. | **Em andamento**. |
| `correcao` | O titular corrige apenas a branch do PR para “Exemplo de revisão”. Espere o evento `synchronize`. | **Em andamento**, mesmo SHA de `ajustes`. |
| `aprovacao` | A segunda conta confere o diff e usa **Submit review → Approve** sobre a nova ponta. | **Aguardando merge**, uma única vez. |
| `fim` | Volte ao titular. Confira que só houve dois commits na branch e um arquivo novo. Feche o PR sem integrar. | **Em andamento**, tarefa aberta, sem alterar main do código. |

Use este texto como descrição completa do rascunho. A App acrescentará a caixa.

```text
Ensaio de treinamento. Fechar sem integrar.

UaiTatu FIN-4
```

A cada movimento use **Atualizar do Git** no Kanban. Confira também os cartões vizinhos, a quantidade de encerradas e o aviso anterior. Não clique no aviso nem na caixa do PR. No GitHub confira a autoria dos três pareceres. Em falha de envio consulte a conversa do PR e a lista de revisões antes de repetir. Se a aceitação de um convite redirecionar para 404, confira a permissão efetiva pelo titular e abra novamente o destino antes de enviar outro convite.

## Conferência de leitura

Use Python 3 e GitHub CLI autenticada como titular. Na raiz do aplicativo, adapte os nomes fictícios. Registre cada variável quando a etapa terminar, em um terminal local sem gravação pública. O exemplo mostra como capturar a primeira.

```sh
dados=ana/dados-treino
codigo=ana/codigo-treino
numero=2
revisor=bia
ponta_dados_revisoes() { gh api "repos/$dados/branches/main" --jq .commit.sha; }
inicio=$(ponta_dados_revisoes)
```

Para registrar a etapa seguinte, use `rascunho=$(ponta_dados_revisoes)` e prossiga na ordem da tabela. Após coletar as oito revisões, execute a conferência. Não preencha por dedução as etapas sem mudança.

```sh
python3 -B scripts/verificar_revisoes.py "$dados" "$codigo" "$numero" "$revisor" \
  "$inicio" "$rascunho" "$pronto" "$sem" "$ajustes" "$correcao" "$aprovacao" "$fim"
```

Espere cinco commits automáticos consecutivos após a criação. O script compara a referência, o último lugar na coluna, o restante do Markdown, todos os demais arquivos, o PR e os pareceres. As permissões históricas, o recebimento, o consumo e a limpeza exigem conferência separada durante o teste.

## Parada e limpeza

Pare em caso de divergência de conta, permissões, arquivos, ponta, entrega, certificado ou estado do diário. Pause o consumidor em caso de inconsistência. Preserve o volume e siga a [recuperação](../../MANUTENCAO.md#processamento-das-entregas). Um reenvio não substitui uma revisão nova.

Mesmo em interrupção, retire apenas os acessos e convites criados nesta execução. Confira os colaboradores e convites restantes. Feche o PR de teste sem merge. Remova a branch temporária somente se ela ainda apontar ao commit conferido e não houver outro trabalho nela. Preserve os históricos, o cartão e os volumes. Confira main e tags nos dois repositórios. Desligue as duas assinaturas e siga o [encerramento do webhook](eventos-reais.md#parada-e-recuperação), incluindo revogar o vínculo, restaurar a conta do titular, encerrar a sessão local e excluir a identidade do túnel.
