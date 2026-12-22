# UaiTatu

## Identidade vigente em 18/12/2026

O [produto](PRODUCT.md) tem uma tarefa central na tela. A pessoa precisa reconhecer a etapa de um cartão, abrir seus detalhes e verificar o que mudou no Git. O responsável forneceu a marca e definiu o vermelho de Minas, fundos neutros, cores para orientar a navegação, cantos discretos, dois temas e movimento acessível. A [decisão registrada](DECISOES.md#identidade-visual-e-movimento) separa essas exigências das escolhas de implementação.

### Espera por limite do GitHub

Em 19/12/2026, por delegação, o aviso de limite passou a explicar a espera em texto no alerta existente. Uma consulta ou um movimento sem confirmação retira a visão privada e a posição provisória. Após aguardar, a pessoa consulta o Git e confere a posição antes de decidir se precisa repetir a alteração. O backup distingue a ocupação local da espera pelo GitHub. [Prova no navegador](docs/testes/capacidade.md#backup-e-respostas-simuladas).

### Gestão de vínculos

Na conta, **Projetos vinculados** permite escolher o lado administrado por botões de opção. No workspace ativo, **Gerenciar vínculos** preenche o repositório. O painel usa os campos, botões, alertas e temas da conta. Texto e referência distinguem o último registro da revisão atual. A lista permite interromper um vínculo sem abrir o outro repositório. As ações de recusa, revogação e desconexão têm uma segunda confirmação. O foco acompanha o resultado e o painel fecha quando a aba fica oculta. A [aula 18](docs/curso/18-vinculos.md) cobre o percurso em dois perfis.

### Marca e ilustração

| Original preservado | Vetor | Uso |
| --- | --- | --- |
| [Tatu](tatu_logo_uaitatu.jpg) | [Símbolo](front/public/uaitatu.svg) | Ícone da página e identificação em telas pequenas |
| [Tatu com nome](tatu_with_name_logo_uaitatu.jpg) | [Assinatura](front/public/uaitatu-assinatura.svg) | Entrada e cabeçalho com espaço para o nome |

A vetorização com Potrace preserva cada composição. Os arquivos usam caminhos com preenchimento vermelho, vazados e fundo transparente. A assinatura guarda o desenho das letras em curvas. Para reproduzir o traçado, use os JPGs na resolução original, limiar 164, tolerância de otimização 0,32 e remoção de pontos com até seis pixels. Confira os vazios do casco, olhos, nariz e letras. Preserve o respiro mínimo dos dois `viewBox`. A aplicação colore a máscara com `--brand`, vermelho #d32e32 no claro e #ff5d60 no escuro.

O [terceiro SVG](front/src/tatu.svg) deriva do símbolo e separa as articulações. A paisagem da [Serra](front/src/Tatu.tsx) combina montanhas, árvore, sol e pássaros com cores próprias de cada tema. Ela ocupa a borda superior da entrada e o espaço livre da faixa de título. Quando faltar espaço, priorize a leitura e os controles. Os arquivos da marca interna permanecem no [arquivo histórico](docs/historico/identidade-interna/).

### Quadros configuráveis

Em 20/12/2026 o responsável escolheu um único fluxo de criação. [Configurar quadro](front/src/BoardSettings.tsx) agrupa escolhas por finalidade. A cópia explica o que será reproduzido antes da gravação. Na tarefa simples o editor ocupa só o espaço dos detalhes. Os filtros, a Lista e a aba Prazos seguem os campos ativos. Um quadro exclusivo de tabelas sem tarefas anteriores dispensa os controles próprios de tarefas.

No Kanban, cada tabela mostra título, quantidade de linhas, até três campos e três linhas. O valor em reais pode ser destacado no cartão e somado na coluna. O editor dá nome a cada célula pelo campo e pela linha. Em largura reduzida a grade rola dentro do diálogo. Mudar a coluna pelo seletor oferece uma alternativa ao arraste. Veja o [roteiro de teclado e tela estreita](docs/testes/quadros.md).

### Leitura e ação

- A [paleta](front/src/style.css) distingue página, superfície de apoio, cartão, texto e divisórias. Use Geist para controles e textos e Chivo para títulos, servidas localmente. Os controles têm raios curtos e os avatares são circulares.
- Vermelho identifica marca, ação principal e visualização ativa. Erros trazem texto de recuperação e tom próprio. Verde confirma, âmbar pede atenção e azul marca o foco no tema claro. No escuro, o foco fica azul claro e os textos coloridos recebem mais luminosidade.
- A cor de cada coluna vem do quadro. Repita o nome e o ícone nas tabelas. Mostre prioridade por bandeira e palavra, etiquetas por nome e responsáveis por iniciais e nome. Separe número da tarefa, título e metadados. A alternância de tema vale também para portais, Markdown e arraste.
- A ação vermelha do quadro cria uma coluna. Cada coluna oferece **Adicionar tarefa**, **Adicionar tabela** ou ambas as ações, conforme a configuração. Os controles de criação exigem escrita. O menu **Colunas** permite saltar pelo quadro no celular e quando há etapas fora da tela no computador.
- A preferência de tema continua em `notegit:theme`. Na primeira visita o navegador segue o sistema. A redução adicional usa `uaitatu:motion` com `off` ou `auto`. A redução do sistema sempre prevalece. Nenhuma preferência faz parte do Git do workspace.

### Ações do quadro

Em 19/12/2026, o responsável [substituiu a distribuição anterior](DECISOES.md#ações-de-criação-no-kanban). **Nova coluna** ocupa o lugar de **Nova tarefa** no cabeçalho do Kanban. Não há botão no rodapé do quadro. **Adicionar tarefa** permanece em cada coluna, e o formulário permite escolher o destino. O menu **Ações do quadro** continua disponível. Aos 30 itens, os dois caminhos para criar colunas indicam o limite. A confirmação transitória fica no topo, sem interceptar cliques, abaixo dos diálogos na ordem das camadas.

Com **Encerradas** visível, os botões ultrapassavam a tela em celulares. Agora a faixa admite quebra de linha e, até 460 px nessa situação, o seletor de coluna fica compacto e conserva o nome acessível. O diálogo devolve o foco ao controle de origem ao cancelar. Após gravar, a coluna nova recebe o foco no Kanban, mesmo se antes estivesse fora da tela.

Em 19/12/2026, o responsável pediu para retirar a barra horizontal sob o Kanban. Por delegação, a largura inicial de cada coluna passou a ter um teto de 280 px antes da distribuição do espaço livre. Assim, seis colunas cabem numa janela de 1920 px e quadros com poucas colunas ainda usam o espaço disponível. A rolagem nativa continua disponível dentro do quadro. A página, os menus e os diálogos conservam suas barras. [Como verificar a navegação](docs/testes/interface.md#navegar-sem-barra-horizontal).

A revisão do aviso de merge substituiu a faixa lateral por fundo suave e contorno no tema. O texto e a ação do aviso permanecem. Verifique ambos os temas, a navegação com teclado e a confirmação de gravação no [manual](docs/testes/interface.md#criar-colunas-e-tarefas).

### Movimento

**Legibilidade durante a entrada em 22/12/2026.** A auditoria do editor de tabelas encontrou contraste de 4,06 para 1 durante a abertura em 360 px. Por delegação, a [entrada das superfícies](front/src/Tatu.tsx) conserva o deslocamento vertical de 7 px em 220 ms e mantém a opacidade total desde o primeiro quadro. Assim o fundo do diálogo não se mistura com a camada escurecida. A preferência de redução de movimento continua a suprimir o deslocamento. O [teste no Chromium](docs/testes/quadros.md#provas-automáticas) verifica a animação e a leitura nos dois temas.

**Passeio autônomo em 19/12/2026.** Pela [decisão do responsável](DECISOES.md#passeio-do-mascote), o tatu da serra é o mesmo que visita as tarefas. A entrada mantém a caminhada e o farejo. No Kanban, depois de 3,5 a 5,7 segundos parado, ele recolhe as patas, dobra cabeça e cauda, fecha a carapaça e rola na direção da saída. As placas curvas da bola usam a mesma cor da marca. A figura encolhe, fica oculta por 180 ms e se abre no destino.

O sorteio de cartão considera bordas superiores visíveis de colunas que cabem na área do quadro. Ao sair da serra, o lado é sorteado separadamente. A caminhada de 24 px foi **substituída** a pedido do responsável em 19/12/2026. O tatu atravessa toda a largura útil antes de se enrolar. Se surge à esquerda, caminha até a direita, vira, descansa e depois rola para a esquerda. Se surge à direita, faz o inverso. A repetição do canto de chegada foi **substituída** em 19/12/2026 pela [alternância entre colunas](DECISOES.md#alternância-entre-colunas). A bola alcança a extremidade antes de sumir. Ao rolar para a direita, reaparece na esquerda do próximo cartão e caminha para a direita. Na saída seguinte, rola para a esquerda e reaparece pela direita. Se faltar destino ou se reencontrar um cartão de onde já saiu, volta à serra após o repouso. Sem cartões, a paisagem permanece em repouso. O [manual](docs/testes/interface.md#passeio-do-mascote) cobre a pausa por interação, a redução de movimento e o caso em que a paisagem fica oculta.

**Substituída em 19/12/2026.** A versão de 18/12/2026 usava as reações descritas a seguir. A [API de animação do Motion](https://motion.dev/docs/animate) conduz o passo, o mergulho, o reaparecimento, as transições de visualização e a entrada de diálogos. O tatu reage à chegada na paisagem e ao ponteiro. No Kanban, uma pausa de 420 ms sobre uma tarefa ou com foco visível pode iniciar uma visita. A figura aparece na borda superior, fareja, mergulha e pode sair na primeira tarefa visível de uma coluna vizinha. Depois de uma mudança de posição confirmada, pode visitar o destino. Não há ciclo permanente. Rolagem, digitação, clique e mudança de preferência interrompem o passeio.

A pesquisa incluiu o [avatar de formulário de Darin Senneff](https://codemyui.com/signup-password-field-reaction-yeti-mascot-login-form/) e a [mascote que reage às opções de entrega em Rive](https://rive.app/marketplace/23165-43475-target-dog-interactive-delivery-options-ui/). A ideia aproveitada foi relacionar a pose ao evento. Usamos o desenho do responsável e o Motion já presente no front. O [Impeccable](https://github.com/pbakaus/impeccable) orientou a revisão de hierarquia, contraste e movimento em uma ferramenta de uso diário.

Consulte a [aula 14](docs/curso/14-interface.md) e o [roteiro de revisão](docs/testes/interface.md). A validação visual pelo responsável, inicialmente prevista para o fim do projeto, começou com a revisão das ações do quadro.

Na demonstração numerada, a referência acompanha a tarefa no Kanban, nas visões em tabela e no editor. É possível pesquisar por sigla e número. Conflitos de numeração geram um aviso textual e ocultam a referência ambígua. Um workspace antigo continua utilizável sem número. Os temas, o editor, a movimentação otimista e os controles Kobalte permanecem na interface.

### Entrada individual em desenvolvimento

Em 17/12/2026, por delegação, a [entrada individual](README.md#login-individual-com-github) passou a usar a tela de acesso com o tatu e o seletor de tema. **Entrar com GitHub** identifica a conta. **Experimentar o UaiTatu** permite usar dados fictícios sem autorizar o login. O quadro informa que a demonstração é compartilhada e oferece o retorno à entrada ou à conta. Após entrar, a pessoa vê seu login, o limite da conexão e **Sair do UaiTatu**. A recusa oferece nova tentativa sem mostrar a resposta do provedor. A entrada por chave permanece no protótipo separado.

Em 18/12/2026, por delegação, acrescentamos **Criar meu workspace** ao lado do fluxo de consulta. Na mesma área, o [guia](front/src/RepositoryGuide.tsx) alterna entre escolha, criação e autorização, com foco no título a cada passo. O caminho existente abre a lista diretamente. Os links avisam que abrem nova aba. A lista vazia também oferece ajuda para autorizar o destino. **Cancelar guia** devolve o foco ao início do guia e **Voltar às instalações** retorna ao repositório conferido. Apenas a etapa das instruções sobrevive à ocultação da aba. A sigla e o aceite público são descartados junto com a prévia.

**Organizações em 18/12/2026, por delegação.** O passo de autorização e a ajuda oferecem duas entradas distintas para as configurações do GitHub. A pessoa escolhe pelo titular. Os links fixos abrem outra aba sem transmitir o endereço de origem. No retorno, a lista identifica cada destino pelo par titular e nome. O [teste de homônimos](front/tests/browser/kanban.test.mjs) confere a escolha e a ausência de validação para quem só pode escrever.

**Ajuste por delegação em 18/12/2026.** No [ensaio com a conta titular](MANUTENCAO.md#criação-guiada-com-a-conta-titular), o GitHub abriu o formulário com **Public** selecionado. O guia agora chama atenção para a escolha de **Private**. Na volta da navegação, a tela inicial podia mostrar controles antes de o navegador processar seus cliques. A consulta, o guia, a saída e a demonstração ficam desabilitados até o Solid montar a tela. **Entrar com GitHub** continua usando o envio normal do formulário. O [teste de interface](front/tests/browser/kanban.test.mjs) retém os scripts e depois comprova que o guia e a saída respondem.

Após o login, **Consultar instalações** mostra uma seção por titular, a permissão de conteúdo da App e os repositórios com visibilidade e indicação de arquivamento. **Verificar permissões** solicita a conferência individual e mostra administração separadamente da leitura e escrita. **Atualizar instalações** descarta a verificação anterior. Ocultar a aba limpa a lista para evitar que dados da conta anterior reapareçam depois de uma troca de sessão. A [tela](front/src/GitHubPermissions.tsx) distingue lista vazia, consulta em andamento e falha.

Ao escolher um repositório, a tela substitui a lista pelo resumo do destino e da vaga. **Voltar às instalações** descarta a prévia. A pessoa pode pedir uma vaga e acompanhar sua posição. Com a vaga liberada, a administração escolhe **Validar repositório** antes de ler os arquivos. A prévia mostra a branch e distingue a preservação dos quadros da criação de um índice com sigla. Em repositório público, **Confirmar ativação** fica indisponível até a pessoa reconhecer a exposição. O estado ativo identifica a conexão e oferece **Abrir Kanban**. Veja o [roteiro](MANUTENCAO.md#teste-da-primeira-ativação).

### Kanban individual

Em 18/12/2026, por delegação, o [quadro individual](README.md#kanban-individual) passou a mostrar a origem, a branch e o acesso junto de **Minha conta**. A demonstração mantém o aviso de dados fictícios. Na leitura, a pessoa pode abrir cartões e usar busca, lista, prazos e histórico. A interface bloqueia o arraste, o teclado de movimentação e a edição. Em branch protegida, o aviso indica o motivo. O retorno à aba cobre também os diálogos até concluir a conferência. Se o acesso falhar, a interface limpa o quadro e permite outra consulta, sem abrir a demonstração automaticamente.

Os [testes no Chromium](front/tests/browser/kanban.test.mjs) percorrem o diálogo **Mover tarefa**, inclusive em **Detalhes** na largura de 390 pixels. A [revisão humana da interface](docs/testes/README.md#revisão-humana-da-interface) complementa essa verificação com foco, contraste e arraste. O [manual da conta titular](docs/testes/escrita-individual.md) mostra como distinguir a posição exibida de uma gravação confirmada.

Em 18/12/2026, por delegação, um movimento individual sem confirmação passou a retirar a prévia e indicar a conferência no Git. A [posição relida](docs/curso/09-branch-de-dados.md) pode ser a original ou a de destino. A tela explica quando a branch está protegida e mantém o histórico acessível com leitura válida. Se o destino mudar, a tela pede a conferência da origem pela conta e oculta os dados.

### Backup no Kanban individual em 18/12/2026

Em **Repositório e acesso**, mostre **Baixar backup** somente com a administração confirmada. O aviso junto ao botão identifica a revisão abreviada, o alcance sobre todos os quadros e o risco de expor arquivos removidos. A proteção da branch mantém essa ação disponível. Durante a geração, indique o progresso com texto e impeça o segundo clique. Uma recusa de acesso retira o quadro da tela. Em caso de revisão desatualizada, ofereça a atualização antes de uma nova solicitação. A mensagem de sucesso informa o início do download. A [verificação do arquivo](FORMATO.md#como-abrir-o-backup-do-site) fica com quem guardou a cópia.

## Notegit · CloudCo

> **Referência histórica da versão interna.** Em 17/12/2026, o Notegit passou a ser um projeto independente. As instruções abaixo registram o contexto da interface existente. A marca e os requisitos da CloudCo deixaram de orientar o produto. Consulte a [direção do projeto](DECISOES.md) antes de propor mudanças.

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

## Regras e recuperação no Kanban

**18/12/2026, por delegação.** As opções menos frequentes ficam em **Ações do quadro** e em seções expansíveis nos detalhes da tarefa. **Encerradas** inclui a quantidade e permanece consultável com leitura. A reabertura apresenta a coluna sugerida e permite alterá-la antes de gravar. O aviso de merge permanece junto da tarefa até a decisão de quem tem escrita. A cópia no navegador exige escolha explícita e explica a exposição em dispositivos compartilhados.

**19/12/2026, por delegação.** Em uma janela de 1366 × 550, a confirmação transitória de uma gravação cobriu o botão de criar a tarefa seguinte. A lista de notificações agora fica abaixo da camada de fundo do diálogo. O aviso de histórico do merge continua nos detalhes do cartão. O [teste do Chromium](front/tests/browser/kanban.test.mjs) verifica o clique com a confirmação anterior ainda visível e a [aula 31](docs/curso/31-recuperacao-merge.md) explica a diferença entre os avisos.

Os campos de [fluxo](front/src/Workflow.tsx), [rascunhos](front/src/Drafts.tsx) e [numeração](front/src/NumberingPreview.tsx) usam nomes visíveis, controles nativos e as cores de texto, fundo e foco do tema. Um teste com axe encontrou contraste insuficiente na consulta de encerradas durante a transição. O texto passou a usar a cor principal. A [suíte de interface](front/tests/browser/kanban.test.mjs) cobre os fluxos e verifica o contraste de regras e encerradas. A revisão com leitor de tela e dispositivos físicos continua no [manual](docs/testes/automacoes.md#ensaio-manual-do-kanban).

## Fila e administração de projetos

**18/12/2026, por delegação.** A consulta da fila fica junto aos comandos da conta. A inscrição exige uma segunda ação. Os estados de espera e liberação têm texto e a posição fica visível enquanto a pessoa aguarda. A abertura do guia retira o resultado anterior. A demonstração continua acessível.

Na administração do workspace, o [painel de vínculos](front/src/ProjectLinks.tsx) usa a área de resultados anunciada ao leitor de tela, com título, estado do processamento, horário local quando disponível e botão de atualização por teclado. O diagnóstico usa a mesma superfície neutra dos repositórios. Texto distingue pausa, limite, atraso e histórico incompleto nos dois temas. Na revisão, título e link têm caixas independentes, legenda e aviso sobre o público do PR antes de salvar. A abertura por referência reaproveita a visualização individual do cartão e respeita somente leitura.

O [Chromium](front/tests/browser/kanban.test.mjs) cobre a fila, a escolha dos campos, a recusa ao abrir o link e o diagnóstico com teclado, movimento reduzido e 360 px. A auditoria automática complementa o [roteiro humano](docs/testes/interface.md).
