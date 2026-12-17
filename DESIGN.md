# Notegit · CloudCo

O Notegit é o espaço interno da CloudCo para acompanhar tarefas da equipe. Cada quadro reúne um fluxo de trabalho. Kanban, Lista e Prazos mostram as mesmas tarefas. O histórico reúne as alterações de todos os quadros do repositório.

## Identidade

- Use o logotipo da CloudCo no acesso e na assinatura junto de Notegit. A nuvem branca e os traços de onda vêm do site institucional. Reserve esses elementos para a entrada e o cabeçalho.
- Use Chivo nos títulos e Geist nos textos e controles, ambas servidas localmente. A base da marca é o azul-marinho `#061332`, com azul `#1341a9` e ciano `#9ce8ff` para ações e destaques.

## Fundos e leitura

- Use superfícies neutras na página, nos cartões, no editor Markdown e nos formulários. Use acentos localizados para destacar a informação que orienta a próxima ação.
- Use o azul da CloudCo nas ações principais, nos controles ativos e no foco. Use verde para confirmações e vermelho para erros e ações destrutivas. Identifique esses estados também com texto ou ícone.
- Aplique a cor configurada da coluna no cabeçalho do Kanban e nos indicadores da lista e do cartão. Use a mesma paleta de tons distintos nas amostras de cor, etiquetas e avatares. Mantenha os nomes e as iniciais como referência além da cor.
- Mantenha os temas claro e escuro disponíveis no login e no quadro. Na primeira visita, siga a preferência do sistema. Guarde a escolha explícita neste navegador.
- Preserve o contraste dos textos e controles nos dois temas. Use movimento discreto e respeite a preferência por movimento reduzido.

## Estrutura

- Use os componentes do Kobalte sempre que houver um equivalente e estilize a interface com Tailwind CSS. Crie componentes próprios apenas para interfaces sem equivalente na biblioteca, como o quadro Kanban.
- Use cantos retos em toda a interface, incluindo superfícies, controles, avatares e indicadores.
- Reúna a troca de quadros, o histórico, a conexão e a aparência no cabeçalho. Mostre a contagem junto da busca e preserve os filtros entre as três visualizações. Ofereça a criação de tarefas na coluna de destino.
- Organize o Kanban em colunas abertas com nome, ícone, contagem e cor. No celular, ofereça também o menu Colunas para saltar de uma etapa a outra.
- Na Lista, alinhe os campos para facilitar a comparação. Em Prazos, agrupe por data, com as tarefas sem prazo ao final. O nome da coluna é configurável pela equipe e não determina sozinho se uma tarefa foi concluída.
- Deixe o título e a alternância entre edição e visualização no cabeçalho da tarefa. Reserve a área maior para a descrição em Markdown e agrupe os detalhes e as ações na lateral. No celular, alterne entre descrição e detalhes e mantenha as ações visíveis.
- Ofereça uma alternativa ao arraste. O menu da coluna permite escolher a posição. Na tarefa, o comando Mover tarefa permite escolher a coluna e a posição. Mostre o identificador real do Markdown para copiar e localizar pela busca.

## Referências de interação

- A distinção entre o quadro, as etapas e as tarefas segue o vocabulário de ferramentas Kanban. [Trello](https://trello.com/guide/trello-101) · [Atlassian](https://www.atlassian.com/agile/kanban/boards)
- As tarefas compartilham filtros e dados entre as visualizações. [Linear, visualizações](https://linear.app/docs/board-layout) · [Linear, filtros](https://linear.app/docs/filters)
- A movimentação entre colunas reflete uma mudança na etapa da tarefa. [GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/customizing-the-board-layout) · [GitLab](https://docs.gitlab.com/user/project/issue_board/)
- Ao revisar a interface, teste a movimentação por clique, o foco visível, o tamanho dos alvos e os rótulos junto das cores. [WCAG 2.2, arraste](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) · [Foco](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) · [Alvos](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) · [Uso de cor](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
