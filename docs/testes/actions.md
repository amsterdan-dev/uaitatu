# Testes seletivos no GitHub Actions

[Decisão](../../DECISOES.md#uso-moderado-do-github-actions) · [Workflow](../../.github/workflows/verificar.yml) · [Aula 40](../curso/40-actions.md)

## Antes de enviar

Use um clone do aplicativo, Git, Python 3.10 ou superior e Docker Compose v2 para as provas de código. Confira a branch, a revisão e o destino com `git status -sb` e `git remote -v`. Faça as [provas locais](../../README.md#verificar-a-entrega) com dados fictícios. Agrupe mudanças relacionadas. Trabalho experimental pode ficar local ou em uma branch sem PR. Evite criar commits apenas para medir o fluxo.

Para prever a seleção sem rede, passe os caminhos relativos à raiz, incluindo a origem e o destino de renomeações. Sem argumentos, a simulação mostra o plano completo.

```sh
python3 -B scripts/selecionar_ci.py docs/curso/40-actions.md
python3 -B scripts/selecionar_ci.py scripts/consumo_actions.py
python3 -B scripts/selecionar_ci.py front/src/style.css
python3 -B scripts/selecionar_ci.py back/src/UaiTatu.Infrastructure/DeliveryStore.cs
python3 -B scripts/selecionar_ci.py front/src/model.ts
python3 -B -m unittest discover -s scripts -p 'test_*.py'
```

O [seletor](../../scripts/selecionar_ci.py) soma as necessidades de todos os arquivos. A prova de documentação e publicação confere links, cópia do guia de dados, arquivos locais no índice e restrições do workflow. A suíte Python completa já inclui essa prova e confere também identidade visual, scripts e seleção.

| Mudança | Provas esperadas |
| --- | --- |
| Somente Markdown da raiz ou de `docs/` | Documentação e publicação. O contrato de dados abaixo é a exceção. |
| Scripts Python de operação | Suíte Python. |
| Testes .NET e implementação de infraestrutura C# | Python, .NET e Chromium com API e Git locais. |
| Interface, CSS, imagens do front, dependências e testes do front | Python, tipagem, build, Chromium com API simulada e com API e Git locais. |
| Contrato, API, núcleo, infraestrutura compartilhada, seletor ou caminho desconhecido | Suíte completa. |
| Execução manual, tag `v*`, primeiro envio, envio forçado ou histórico incerto | Suíte completa. |

A API e o núcleo contêm tipos compartilhados com o navegador. Por precaução, entram integralmente no grupo de contrato, junto com `FORMATO.md` e sua cópia, serialização Markdown, arquivos de workspace, `model.ts`, servidor do front e rotas de autenticação e eventos. O grupo compartilhado inclui Dockerfiles, Compose, `ops/`, configuração central do .NET e o workflow. Confira a lista exata no seletor sempre que criar uma nova fronteira entre o back e o front.

## Verificar no GitHub

**Efeitos.** Um envio para `main`, um PR aberto, reaberto ou atualizado com destino a `main`, uma tag iniciada por `v` ou uma solicitação manual pode criar uma execução. A conta titular pode consumir franquia em repositório privado. Os registros ficam visíveis aos leitores do projeto. Não use segredos, os repositórios de laboratório nem dados de clientes. Não publique uma tag de treino para fazer esta conferência.

1. Em [Verificar UaiTatu](https://github.com/caranguejo-mg/uaitatu/actions/workflows/verificar.yml), abra a revisão esperada. Leia o resumo da seleção e as etapas do trabalho **Verificar alterações**. O resumo mostra a origem da comparação e as provas escolhidas. O trabalho usa uma única máquina Ubuntu. Testes de navegador podem demorar mais para começar porque as etapas são sequenciais.
2. Em um envio normal, confira a revisão anterior na lista de envios bem-sucedidos da `main`. O fluxo consulta a [API de execuções](https://docs.github.com/en/rest/actions/workflow-runs#list-workflow-runs-for-a-workflow) antes do checkout. Se o envio anterior falhou ou foi cancelado, as mudanças ainda presentes entram na comparação seguinte. O PR usa sua base e o resultado da integração proposto pelo GitHub. Um novo envio à mesma referência cancela o anterior do mesmo evento. O teste manual fica em grupo separado.
3. Compare o resultado com a tabela. Em uma mudança restrita a textos, espere só as conferências leves, desde que a referência tenha sido confirmada e não haja outra mudança acumulada. O Git compara os dois estados completos, contando exclusões e os dois lados de uma mudança de nome. Não há filtro que descarte o workflow inteiro. Confira também que nenhuma etapa prevista foi pulada por uma falha anterior.
4. Antes de um lançamento, exija o resultado completo na revisão candidata. Se ainda não existir, escolha **Run workflow** na referência confiável e confira Python, .NET, tipagem, build e as duas provas no Chromium. Uma tag `v*` também seleciona tudo. Evite pedir outra execução manual se a mesma revisão já passou pela suíte completa. A [prova de PostgreSQL e restauração](vps.md#prova-local) continua local. O Actions não faz deploy.
5. Em caso de erro ou seleção insuficiente, pare a entrega. Confira o evento, os identificadores e o primeiro erro. Repita localmente a etapa afetada. Corrija o [teste de seleção](../../scripts/test_selecionar_ci.py) junto com a regra e confirme a suíte completa. Se a consulta de histórico falhar, o plano já é completo. Uma falha ao executar o seletor deve deixar a execução vermelha. Se precisar reverter o fluxo, recupere em conjunto o YAML, o seletor e os testes de uma revisão conhecida. Confira os nomes de verificações obrigatórias na proteção de branch antes de trocar o trabalho.

## Acompanhar o consumo

Na máquina local, com [GitHub CLI](https://cli.github.com/) autenticado e leitura de Actions, execute o comando abaixo.

```sh
python3 -B scripts/consumo_actions.py
```

O [relatório](../../scripts/consumo_actions.py) consulta a lista paginada de execuções do UaiTatu criadas desde o primeiro dia do mês em UTC e os respectivos trabalhos, inclusive tentativas anteriores. Soma os minutos de cada trabalho concluído, arredondando cada duração para cima. Falhas e cancelamentos com duração contam. Trabalhos sem duração final ficam sinalizados. O comando não dispara testes nem lê os logs. Se houver erro de acesso ou a paginação estiver incompleta, confira o GitHub antes de estimar um saldo.

**Meta de planejamento.** Acompanhe 250 minutos mensais equivalentes no Linux padrão. Ao chegar a 200, agrupe os envios e reveja repetições. A partir de 250, priorize desenvolvimento local e confira a franquia antes de novos envios. Os avisos aparecem ao executar o comando. Eles não desativam provas necessárias. A meta não reserva parte da franquia da conta.

A estimativa inclui tempo público gratuito. Retenção, virada de mês e reexecuções de entregas antigas podem afetar a conta. O desempenho de uma [máquina privada](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) pode ser diferente. Consulte a [regra de cobrança](https://docs.github.com/en/billing/concepts/product-billing/github-actions) e o [arredondamento por trabalho](https://docs.github.com/en/billing/reference/actions-runner-pricing) antes de converter minutos em dinheiro.

**Conferência da conta.** Com o titular, abra [Budgets and alerts](https://github.com/settings/billing/budgets). Verifique os alertas de franquia de 90% e 100%, o escopo que cobre o projeto e a interrupção de gastos extras do Actions em US$ 0. O bloqueio financeiro se aplica a excedentes pagos. Acompanhe separadamente os minutos do projeto. Não eleve o teto para executar um teste. Se o limite interromper a validação, execute as provas locais e registre a pendência remota até a renovação. Uma mudança de orçamento pode afetar outros projetos. Consulte as [instruções do GitHub](https://docs.github.com/en/billing/how-tos/set-up-budgets) antes de qualquer ajuste autorizado.
