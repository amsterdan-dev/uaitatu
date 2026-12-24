# UaiTatu — decisões de produto

Este registro explica o comportamento esperado do produto. Uma decisão orienta o desenvolvimento, mas pode ainda aguardar implementação. O [guia de manutenção](MANUTENCAO.md) descreve o que o protótipo faz hoje. As escolhas críticas seguem o [processo de decisão](#planejamento-e-autonomia).

## Onde encontrar cada assunto

- [Monorepo, API ASP.NET Core e desenvolvimento com Docker](docs/decisoes/0002-monorepo-dotnet.md)
- [Escolha do nome do produto](#escolha-do-nome-do-produto) e [dez ideias para outros projetos](docs/nomes.md)
- [Criação guiada de repositórios no GitHub](#permissão-para-criar-repositórios-no-beta)
- [Primeira ativação por quem administra o repositório de dados](#quem-pode-ativar-um-workspace)
- [Aprovação do vínculo pelos dois repositórios](#quem-autoriza-o-vínculo-com-um-projeto-de-código)
- [Continuidade do vínculo após a troca de administradores](#troca-de-administradores-após-a-ativação-do-vínculo)
- [Escrita obrigatória para movimentar cartões por automação](#permissão-para-movimentar-cartões-por-automação)
- [Identificação de quem editou o cartão no histórico do Git](#identificação-de-quem-editou-o-cartão-no-histórico-do-git)
- [Download do backup reservado à administração do repositório](#quem-pode-baixar-o-backup-pelo-site)
- [Restauração manual com Git no primeiro beta](#restauração-do-backup-no-primeiro-beta)
- [Fila normal para um repositório restaurado após perda de acesso](#vaga-do-beta-após-perda-de-acesso-à-origem)
- [Novas aprovações após desconexão voluntária do workspace](#aprovações-após-desconexão-voluntária-do-workspace)
- [Encerramento por merge após falha temporária](#encerramento-por-merge-após-falha-temporária)
- [PRs de forks fora das automações do beta](#automações-em-prs-de-forks)
- [Branches de destino que permitem encerrar tarefas](#branches-de-destino-que-permitem-encerrar-tarefas)
- [Identificação de tarefas em PRs de entrega](#identificação-de-tarefas-em-prs-de-entrega)
- [Leitura obrigatória para associar uma tarefa privada a um PR](#quem-pode-associar-uma-tarefa-privada-a-um-pr)
- [Numeração de tarefas em um workspace](#numeração-de-tarefas-em-um-workspace)
- [Reversão de uma entrega de código](#reversão-de-uma-entrega-de-código)
- [Escopo do primeiro beta](#escopo-do-primeiro-beta) e [entregas adiadas](BETA.md#o-que-fica-para-depois)
- [Uso moderado do GitHub Actions](#uso-moderado-do-github-actions)
- [Tempo e isolamento da suíte completa](#tempo-e-isolamento-da-suíte-completa)
- [Código público e laboratório permanente](#código-público-e-laboratório-permanente) e [decisão anterior](#código-privado-e-documentação-pública-dos-dados)
- [Suporte sem acesso ao conteúdo](#suporte-sem-acesso-ao-conteúdo)
- [Público e controle dos dados](#público-e-controle-dos-dados) e [continuidade dos dados](#continuidade-dos-dados)
- [Aprovação de mudanças no formato dos arquivos](#aprovação-de-mudanças-no-formato-dos-arquivos)
- [Gravação direta na branch do workspace](#gravação-direta-na-branch-do-workspace)
- [Hospedagem e operação](#hospedagem-e-operação)
- [Beta gratuito com limites de uso](#beta-gratuito-com-limites-de-uso)
- [Orçamento de infraestrutura do beta](#orçamento-de-infraestrutura-do-beta)
- [Escolha do Railway](#escolha-do-railway)
- [Escolha da Hostinger KVM 2](#escolha-da-hostinger-kvm-2)
- [Lista de espera do beta](#lista-de-espera-do-beta)
- [Cache temporário dos cartões](#cache-temporário-dos-cartões)
- [Recuperação de rascunhos neste dispositivo](#recuperação-de-rascunhos-neste-dispositivo)
- [Backup do workspace pelo site](#backup-do-workspace-pelo-site)
- [Integrações e automações](#integrações-e-automações) e [permissões das duas GitHub Apps](#duas-github-apps-com-permissões-separadas)
- [Titular dos repositórios vinculados no beta](#titular-dos-repositórios-vinculados-no-beta)
- [Visibilidade dos vínculos no beta](#visibilidade-dos-vínculos-no-beta) e [projetos permitidos para workspaces privados](#projetos-permitidos-para-workspaces-privados)
- [Permissão para encerrar tarefas por merge](#permissão-para-encerrar-tarefas-por-merge)
- [Acesso e publicação](#acesso-e-publicação)
- [Navegação e notificações](#navegação-e-notificações)
- [Pessoas e movimentação entre quadros](#pessoas-e-movimentação-entre-quadros)
- [Modelos e recorrências](#modelos-e-recorrências)
- [Cartões e colaboração](#cartões-e-colaboração)
- [Quadros configuráveis e cartões de tabela](#quadros-configuráveis-e-cartões-de-tabela)
- [Dependências e encerramento](#dependências-e-encerramento)
- [Como vamos trabalhar](#como-vamos-trabalhar)
- [Documentação permanente](#documentação-permanente) e [estudo que orienta a organização](docs/decisoes/0001-documentacao.md)

## 17/12/2026 — Direção do projeto

O Notegit passa a ser um projeto pessoal de quem o criou. A proposta anterior de desenvolver uma ferramenta interna para a CloudCo foi encerrada.

O [guia de design da versão interna](DESIGN.md#notegit--cloudco) fica como referência histórica. A identidade visual e os requisitos da CloudCo deixam de orientar as próximas decisões.

### Escolha do nome do produto

**Decidida em 17/12/2026 pelo responsável pelo produto. O nome escolhido é UaiTatu.** A grafia é uma palavra só, com U e T maiúsculos. O nome combina a expressão mineira “uai” com o tatu. Atende à preferência por um nome brasileiro, alegre e fácil de falar, sem depender de referências a Kanban ou notas. Naquela data o tatu mineiro era uma ideia de mascote sem definição visual. **Substituída em 18/12/2026** pela [identidade fornecida pelo responsável](#identidade-visual-e-movimento).

**Nome provisório substituído.** Notegit era o nome do projeto antes desta escolha. As referências a Notegit nos registros anteriores e no protótipo identificam o mesmo produto. A adoção começou pela interface, pelo código e pelos serviços locais. Os nomes dos repositórios remotos continuam pendentes de revisão. Acompanhe os [cadastros de integrações](#visibilidade-das-instalações). O uso do Git para guardar os dados permanece inalterado.

Inicialmente o responsável queria manter “Git”, inclusive como palavra separada. Após considerar a [política da marca Git](https://git-scm.com/about/trademark), preferiu seguir sem o termo. A política restringe a fusão com outras palavras e permite expressamente a apresentação de compatibilidade no formato “Nome for Git”, observadas suas condições.

O responsável pediu que as [dez propostas originais e suas inspirações](docs/nomes.md) fossem preservadas para outros projetos. Só UaiTatu foi escolhido para este produto. A escolha não envolveu reserva de domínio nem registro de marca.

**Triagem de 17/12/2026.** A consulta ao campo `elemento_nominativo` do [arquivo bibliográfico de marcas do INPI](https://dadosabertos.inpi.gov.br/index/marcas/) de 12/12/2026 não encontrou correspondência exata para esses dez nomes após normalizar acentos, caixa, espaços e pontuação. A busca também considerou grafias próximas, uso na web e domínios sem acento em `.com.br`. Esses domínios não retornaram registro na [consulta RDAP do Registro.br](https://registro.br/RDAP). O resultado é temporal. A análise de nomes parecidos e atividades relacionadas ainda precisa ser aprofundada para o finalista, conforme o [Manual de Marcas do INPI](https://manualdemarcas.inpi.gov.br/projects/manual/wiki/5%C2%B711_An%C3%A1lise_do_requisito_da_disponibilidade_do_sinal_marc%C3%A1rio).

### Identidade visual e movimento

**Decidida em 18/12/2026 pelo responsável pelo produto.** O responsável forneceu o tatu e a assinatura, escolheu o vermelho em referência à bandeira de Minas Gerais e pediu cores que orientem a leitura sobre fundos neutros. A interface deve ter cantos pouco arredondados, uso acessível em telas simples e temas claro e escuro em todos os componentes. O pedido inclui Motion, Impeccable e a possibilidade de o tatu interagir com os cartões. A revisão pelo responsável fica para o fim das tarefas do projeto.

**Aplicação por delegação.** Em continuidade à [escolha do nome](#escolha-do-nome-do-produto), substituímos o símbolo provisório pelos dois vetores e preservamos os originais. Usamos a paisagem mineira na entrada e no espaço disponível do quadro, ícones e rótulos junto das cores e uma preferência local de movimento. O tatu tem poses articuladas e reações breves. Ele não recebe conteúdo dos cartões nem participa da autorização, do arraste ou da gravação. A criação de tarefa ganhou um atalho no Kanban. O [guia visual](DESIGN.md) documenta os detalhes. Não há migração de dados ou da preferência de tema.

**Substituída em parte em 19/12/2026.** A revisão com o responsável começou antes do encerramento do projeto. A [primeira mudança solicitada](#ações-de-criação-no-kanban) substitui o atalho de criação de tarefa no cabeçalho. Os requisitos visuais, temas e acessibilidade continuam vigentes.

**Substituída em parte em 19/12/2026.** O pedido de um [mascote autônomo](#passeio-do-mascote) substitui as reações breves aos cartões. A preferência de movimento, o isolamento dos dados e as demais escolhas de identidade continuam vigentes.

#### Passeio do mascote

**Decisão do responsável em 19/12/2026.** Um único tatu começa andando na serra. Depois de uma pausa, fecha a carapaça, sai rolando, desaparece e reaparece na borda superior de um cartão aleatório. Ao sair da paisagem, cada canto tem 50% de chance. Ele anda um pouco e para. Se parou à esquerda, o próximo cartão tem de estar em uma coluna à direita. Se parou à direita, o sentido se inverte. O passeio se repete, incluindo voltas à paisagem. Passar o ponteiro sobre uma tarefa deixa de disparar a animação.

**Aplicação por delegação.** O foco e a gravação também deixam de disparar visitas. Na primeira versão, o percurso mantinha o sentido até faltar um cartão visível adiante. Nesse ponto, o mascote voltava à paisagem e sorteava de novo. Essa regra foi **substituída em 19/12/2026** pela [alternância entre colunas](#alternância-entre-colunas). Não há rolagem automática. Em telas sem espaço para a serra, essa pausa ocorre fora de vista. O desenho continua decorativo, com a redução de movimento já existente. [Comportamento anterior e atual](DESIGN.md#movimento) · [teste](docs/testes/interface.md#passeio-do-mascote).

**Substituída em parte em 19/12/2026.** O responsável ampliou a caminhada curta para [toda a largura do cartão](DESIGN.md#movimento). O tatu cruza a borda superior e descansa no canto oposto à chegada. A próxima coluna é escolhida com base no canto de repouso. Por delegação, o número de passos e a duração acompanham a distância. A regra de sorteio na serra continua a mesma.

#### Alternância entre colunas

**Decisão do responsável em 19/12/2026.** Na [regra anterior](#passeio-do-mascote), o canto de chegada se repetia e os saltos seguiam sempre no mesmo sentido. Agora, depois de rolar até a direita, o tatu entra pela esquerda de um cartão em uma coluna à direita. Depois de rolar até a esquerda, entra pela direita em uma coluna à esquerda. Cada caminhada atravessa todo o cartão. O sorteio de canto só ocorre ao sair da serra.

**Aplicação por delegação.** Para preservar as voltas à serra mesmo quando há apenas dois cartões, o tatu completa o retorno a um cartão de onde já partiu, caminha, descansa e volta à paisagem. A falta de um destino visível na direção esperada também encerra o percurso. A [aula 14](docs/curso/14-interface.md#exercício-de-percurso) mostra a sequência e o [manual](docs/testes/interface.md#passeio-do-mascote) explica como conferir.

#### Ações de criação no Kanban

**Decisão do responsável em 19/12/2026.** Antes, **Nova tarefa** no cabeçalho iniciava o cartão na primeira coluna. **Nova coluna** ficava abaixo do quadro e no menu. Como cada coluna já oferece criação de tarefas, o botão vermelho do cabeçalho passa a ser **Nova coluna**. Retirar a ação do rodapé e manter **Adicionar tarefa** em cada etapa.

**Aplicação por delegação.** Preservar o menu de ações para as demais visualizações. Indicar o limite já definido pelo núcleo em vez de pedir um nome que não poderá ser salvo. Após criar no Kanban, levar o foco até a etapa confirmada pelo servidor. Ao cancelar, voltar ao botão. O [guia visual](DESIGN.md#ações-do-quadro) e a [prova de interface](docs/testes/interface.md#criar-colunas-e-tarefas) cobrem os detalhes. A mudança não exige migração nem amplia permissões.

## Público e controle dos dados

Qualquer pessoa ou empresa poderá usar o Notegit. O princípio central é que cada pessoa ou organização mantenha o controle dos próprios dados e possa continuar a usá-los mesmo que deixe de usar o Notegit.

### Cada workspace tem um repositório exclusivo

- Cada workspace usa um repositório do GitHub dedicado aos seus dados e histórico. O código dos projetos fica em repositórios separados.
- O titular do repositório gerencia o compartilhamento pelo GitHub. O Notegit deve respeitar as permissões de cada pessoa para consultar ou alterar os dados.
- Disponibilizar o Notegit para todos não torna públicos os dados de um workspace privado.

## Integrações e automações

### Repositórios de código compartilhados e siglas

Um workspace pode ter vários repositórios de código vinculados. Um mesmo repositório de código pode atender a vários workspaces. Cada workspace continua com seu próprio repositório de dados. No primeiro beta, os repositórios de cada vínculo devem [pertencer ao mesmo titular](#titular-dos-repositórios-vinculados-no-beta) e ter [a mesma visibilidade](#visibilidade-dos-vínculos-no-beta).

Cada workspace tem uma sigla. Ela precisa ser única entre os workspaces vinculados ao mesmo repositório de código. Workspaces que não compartilham repositórios de código podem usar a mesma sigla.

O identificador de uma tarefa combina a sigla do workspace com o número da tarefa. Por exemplo, se Financeiro e Comercial compartilham o repositório `empresa/backend`, a branch `tarefa/FIN-322` identifica a tarefa 322 do Financeiro e `tarefa/COM-322` identifica a tarefa 322 do Comercial.

### Registro e validação dos vínculos

**Decisão técnica de 18/12/2026, por delegação.** Para preservar a configuração sem transportar autorizações em uma restauração, a primeira aprovação pelo workspace grava apenas o [ID do projeto no Git](FORMATO.md#projetos-configurados). A lista privada da instância mantém um registro por par de IDs. O registro inclui instalações, titular, visibilidade, sigla, estado e versão. Um pedido pendente reserva a sigla naquele projeto para evitar aprovações concorrentes ambíguas. Recusar, revogar ou desconectar libera a reserva e conserva a intenção no Git.

Para revalidar a administração durante a segunda aprovação, guardamos ID e login de quem aprovou enquanto o pedido está pendente. Ao ativar ou encerrar o pedido, descartamos esses dados do registro. Cada ativação tem versão e instante próprios. O consumidor futuro deve conferir os dois repositórios, a versão atual e o instante do evento antes de agir. A configuração ou uma versão antiga, isoladamente, não autoriza efeitos.

A gestão admite administradores sem leitura do outro repositório. Nesse caso, a solicitação inicial exige nome completo e ID do projeto. As equipes comparam uma referência opaca do pedido por canal autorizado. Essa referência serve para conferência. A sessão, a permissão atual e a revisão protegida continuam obrigatórias para aprovar. A revogação depende só do lado que a solicita. A revisão consulta as condições atuais, enquanto a lista mostra o último registro. Uma falha de consulta impede confirmar e preserva as aprovações anteriores.

**Limites da primeira entrega.** [Validação simulada](MANUTENCAO.md#vínculos-entre-dados-e-código) e [ensaio real das duas instalações](MANUTENCAO.md#ensaio-real-dos-vínculos) com uma conta que administra ambos os lados. O [ensaio de eventos](#processamento-de-eventos-e-recuperação) usa respostas simuladas. O webhook real permanece desligado.

**Atualização em 18/12/2026.** O responsável autorizou um laboratório privado com duas contas, o convite e a limpeza. A [prova de migração e das duas aprovações](MANUTENCAO.md#duas-administrações-e-migração-real) confirmou o nome restrito, a recusa na sessão que perdeu administração e a continuidade da aprovação do repositório. O titular revogou o par ao final.

### Processamento de eventos e recuperação

**Escolhas técnicas de 18/12/2026, por delegação. Implementação local.** Para reduzir o risco de escritas forjadas e dispensar a aba aberta, o servidor confere a [assinatura do webhook](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries) e usa o [registro de entregas da própria App](https://docs.github.com/en/rest/apps/webhooks#get-a-delivery-for-an-app-webhook) como origem dos eventos. A consulta autenticada funciona mesmo quando o recebimento local falhou. Isso consome franquia da API. Um registro por instância mantém progresso, associações, revisões e marcadores técnicos. O título e o texto da tarefa e o corpo do PR ficam fora desse registro. A primeira ativação do consumidor começa com eventos futuros.

Por padrão o PR recebe apenas a referência e um marcador aleatório em comentário HTML. O servidor confere o texto antes de [atualizar a descrição](https://docs.github.com/en/rest/pulls/pulls#update-a-pull-request). O GitHub e o workspace são destinos independentes. Uma falha entre as gravações exige conferir os dois históricos. A [publicação opcional](#detalhes-do-pr-e-recuperação-do-consumidor) já tem implementação e provas locais. Mantenha as duas permissões de escrita em tokens distintos restritos a um repositório por vez.

No Git de dados, escolhemos o [arquivo opcional de fluxo](FORMATO.md#regras-e-tarefas-encerradas) para manter regras, vínculos de dependência, avisos, encerramentos e a proteção contra a repetição de um merge. A revisão anterior permite recuperar o Markdown sem duplicar o corpo em uma segunda base. A política de destinos fica no registro do vínculo junto à versão das aprovações. Após mudar a seleção, um merge anterior exige revisão manual por precaução. A cópia do workspace sozinha não transporta aprovações.

Para reconhecer uma mudança desfeita, comparamos a última alteração do caminho do cartão entre uma revisão observada antes do merge e a revisão atual. Precisamos de ancestralidade e uma referência temporal anterior ao merge. A comparação pode pedir confirmação também para uma edição anterior ao merge que ocorreu depois da observação. Essa limitação protege a tarefa quando a ordem é incerta. [Limites e operação](MANUTENCAO.md#processamento-das-entregas).

### Numeração de tarefas em um workspace

**Decidida em 17/12/2026 pelo assistente, por delegação. Implementação parcial no ambiente local.** O beta usará uma sequência compartilhada por todos os quadros do workspace. A sigla, a numeração e a referência de cada cartão ficam no Git do titular. Assim, uma cópia completa preserva os dados necessários para continuar a sequência sem consultar o servidor original.

- Criar uma tarefa reserva um número novo. Mover, renomear ou [reabrir](#retomada-de-tarefas-encerradas) conserva o número. Encerrar uma tarefa mantém o número reservado, pois um PR antigo ainda pode citá-la. Contar apenas os arquivos abertos permitiria reutilizar referências.
- Gravar o cartão e o avanço do contador no mesmo commit, conferindo a revisão da branch de dados. Se duas criações disputarem `FIN-322`, a segunda relê o estado e usa o próximo número livre. Após uma resposta perdida, verificar primeiro se o pedido já foi gravado.
- Se uma edição externa deixar dois cartões com a mesma referência, suspender as automações dessa referência e indicar o conflito a quem pode consultar o workspace. Preservar os arquivos até a correção. Nunca escolher o primeiro resultado ou renumerar silenciosamente.

**Proteção do contador em 17/12/2026, por delegação.** Um índice sem `lastNumber` e sem entradas podia ser interpretado como uma sequência iniciada em zero. Como o Git pode conter referências que já saíram do quadro, o leitor exige o contador explícito mesmo em um índice vazio. Ao atualizar uma propriedade aceita com outra capitalização, o gravador mantém a grafia existente para evitar duplicação. Workspaces antigos sem arquivo de índice continuam legíveis. Consulte a [prova e a recuperação](MANUTENCAO.md#recuperação-do-workspace-numerado).

O [índice da versão 2](FORMATO.md#como-localizar-o-número-de-uma-tarefa) já funciona na demonstração. A reabertura pelo Git e a exclusão de referências ambíguas das automações estão em teste local. O [formato atual](MANUTENCAO.md#formato-dos-dados) identifica o arquivo dentro do quadro. Acrescentar a referência do workspace a dados existentes seguirá a [migração aprovada pela administração](#aprovação-de-mudanças-no-formato-dos-arquivos). O [teste de numeração](MANUTENCAO.md#teste-de-numeração-do-workspace) cobre concorrência, restauração e conflitos.

### Nomes de branches

O Notegit reconhece o identificador completo da tarefa em qualquer posição do nome da branch. Cada equipe pode manter sua convenção de nomes, sem configurar prefixos ou padrões no Notegit.

Todas estas branches identificam a mesma tarefa `FIN-322`.

- `FIN-322`
- `fix/FIN-322`
- `feature/FIN-322-exportar-relatorio`
- `hotfix/corrigir-login-FIN-322`

### Automações padrão de cada quadro

**Substituída em parte em 20/12/2026.** A [configuração de cada quadro](#um-quadro-com-recursos-opcionais) muda o início dos quadros novos. As regras abaixo continuam disponíveis ao ativar o fluxo avançado. Quadros anteriores preservam a configuração. Registro anterior a seguir.

Cada quadro novo começa com regras de automação predefinidas para os repositórios de código vinculados. A equipe pode personalizar ou desativar cada regra naquele quadro, inclusive escolher as colunas de destino das movimentações. As alterações valem apenas para o quadro configurado.

A tabela descreve o efeito de cada evento elegível. No primeiro beta, apenas PRs com origem e destino no mesmo projeto vinculado participam dessas regras. [PRs de forks ficam de fora](#automações-em-prs-de-forks). Antes do merge, mudar um cartão de coluna exige que [quem disparou o evento tenha escrita no workspace](#permissão-para-movimentar-cartões-por-automação). As regras de atribuição e colaboração são independentes dessa verificação.

| Evento no GitHub | Ação padrão no Notegit |
| --- | --- |
| Criação de uma branch | Mover o cartão para **Em andamento** |
| Criação de uma branch para uma tarefa sem responsável principal | Atribuir a tarefa a quem criou a branch, se essa pessoa tiver acesso ao workspace |
| Abertura de um PR em rascunho | Manter o cartão em **Em andamento** |
| Abertura de um PR pronto para revisão ou mudança de rascunho para pronto | Mover o cartão para **Em revisão** |
| Abertura de um PR, inclusive em rascunho, para uma tarefa sob responsabilidade de outra pessoa | Incluir o autor do PR como colaborador se ele tiver acesso ao workspace |
| Solicitação de alterações na revisão | Mover o cartão para **Em andamento** |
| Aprovação de todos os pull requests abertos da tarefa | Mover o cartão para **Aguardando merge** |
| Fechamento do último PR aberto da tarefa sem merge | Mover o cartão de volta para **Em andamento** |
| Merge do pull request em uma [branch de destino autorizada](#branches-de-destino-que-permitem-encerrar-tarefas) | Encerrar as tarefas marcadas se quem fez o merge tiver [permissão de escrita no workspace](#permissão-para-encerrar-tarefas-por-merge) e as regras da coluna e das dependências permitirem |
| Merge com o checkbox marcado em uma branch fora da seleção | Manter o cartão aberto e [explicar o motivo](#avisos-de-encerramento-após-um-merge). As regras de movimentação continuam valendo. |
| Merge do último PR aberto da tarefa com o checkbox desmarcado | Voltar para **Em andamento** e exibir um aviso no cartão |

### Proteções independentes por coluna

A equipe pode ativar uma, ambas ou nenhuma das proteções em cada coluna, independentemente do nome.

- **Impedir movimentações automáticas** mantém o cartão na coluna quando um evento do GitHub normalmente o moveria. A equipe ainda pode movê-lo manualmente. Os próximos eventos seguem as regras da coluna de destino.
- **Impedir encerramentos automáticos** mantém a tarefa aberta e preserva seu arquivo Markdown mesmo quando o PR recebe merge com o checkbox marcado.

Por exemplo, a equipe pode bloquear apenas movimentações em **Pausado** e ativar as duas proteções em **Aguardando aprovação do cliente**.

### Avisos de encerramento após um merge

**Último PR integrado com o checkbox desmarcado**

A tarefa continua aberta. Por padrão, o cartão volta para **Em andamento**. Se a coluna atual impedir movimentações automáticas, o cartão permanece nela. Em ambos os casos, o Notegit exibe um aviso discreto no cartão.

> O último PR foi integrado. Deseja encerrar a tarefa?

Se ainda houver outro PR aberto para a mesma tarefa, o Notegit segue as regras de movimentação dos PRs restantes e não exibe esse aviso.

**Checkbox marcado e destino fora da seleção**

Quando a branch que recebeu o merge não permite encerrar a tarefa, o UaiTatu preserva o cartão e identifica o destino no aviso. Por exemplo, se apenas `main` estiver autorizada, o cartão pode exibir a mensagem abaixo.

> O PR foi integrado em `develop`. Essa branch não encerra tarefas automaticamente.

**Checkbox marcado e encerramento bloqueado pela coluna**

Se o checkbox da tarefa estava marcado e a coluna impediu o encerramento no momento do merge, o cartão continua aberto. Quando a equipe o move para uma coluna que permite encerramentos automáticos, o Notegit exibe um aviso no próprio cartão.

> O PR vinculado a esta tarefa já foi integrado.

**Checkbox marcado e permissão de escrita não confirmada**

Se o Notegit não confirmar que quem fez o merge pode editar o workspace, o cartão continua aberto e exibe o aviso de [confirmação manual](#permissão-para-encerrar-tarefas-por-merge).

> O PR foi integrado. Alguém com permissão para editar este workspace precisa confirmar o encerramento.

**Merge recuperado após uma falha temporária**

Se o cartão mudou desde o merge ou o UaiTatu não puder [comprovar que ele permaneceu inalterado](#encerramento-por-merge-após-falha-temporária), o aviso explica o motivo da revisão. Por exemplo, quando houve uma mudança confirmada, o cartão exibe a mensagem abaixo.

> Este cartão mudou depois do merge. Confira as alterações antes de encerrar a tarefa.

Os avisos oferecem as seguintes ações a quem pode editar o workspace.

- **Encerrar tarefa** permite escolher o motivo do encerramento e remove o arquivo Markdown do quadro, preservando o histórico no Git.
- **Ignorar** dispensa o aviso desse merge e mantém a tarefa aberta. As automações futuras continuam valendo.

### Movimentação de cartões com vários PRs

Para decidir a coluna de uma tarefa, o Notegit considera todos os PRs abertos ligados a ela, inclusive em repositórios diferentes. A etapa que ainda exige trabalho tem prioridade, independentemente da ordem dos eventos.

Com as automações padrão, o Notegit aplica a primeira condição válida da tabela.

| Situação dos PRs abertos da tarefa | Coluna |
| --- | --- |
| Pelo menos um PR está em rascunho ou tem alterações solicitadas ainda pendentes | **Em andamento** |
| Pelo menos um PR aguarda aprovação | **Em revisão** |
| Há pelo menos um PR aberto e todos os abertos estão aprovados | **Aguardando merge** |

Por exemplo, se o frontend recebe aprovação enquanto o backend ainda precisa de ajustes, o cartão permanece em **Em andamento**. Essa prioridade vale para a movimentação entre colunas. O encerramento segue as regras abaixo.

### Fechamento de um PR sem merge

Fechar um PR sem merge mantém a tarefa aberta, mesmo que o checkbox esteja marcado. Se ainda houver outros PRs abertos para a tarefa, o Notegit determina a coluna com base nos que restaram.

Quando o último PR aberto é fechado sem merge, o cartão volta por padrão para **Em andamento**. A equipe pode escolher outra coluna de destino ou desativar a regra por quadro. Se a coluna atual impedir movimentações automáticas, o cartão permanece nela.

### Automação de tarefas por pull request

Quando vários pull requests estão ligados à mesma tarefa, o desenvolvedor escolhe explicitamente qual deles encerra o cartão. A ordem dos merges não determina essa escolha.

1. O Notegit gera um identificador para a tarefa, por exemplo, `FIN-322`.
2. A pessoa abre um pull request entre branches [do mesmo repositório vinculado](#automações-em-prs-de-forks). Pode identificar as tarefas pelo [nome da branch de origem](#nomes-de-branches), por uma [linha explícita na descrição do PR](#identificação-de-tarefas-em-prs-de-entrega) ou pelas duas formas.
3. Ao receber o [webhook do PR](https://docs.github.com/en/webhooks/webhook-events-and-payloads#pull_request), o UaiTatu verifica [quem pode associar cada tarefa privada](#quem-pode-associar-uma-tarefa-privada-a-um-pr) e [acrescenta um checkbox desmarcado por tarefa autorizada ao fim da descrição](https://docs.github.com/en/rest/pulls/pulls#update-a-pull-request). A mesma tarefa aparece uma só vez.
4. O desenvolvedor marca o checkbox apenas no pull request que deve encerrar a tarefa. Os demais pull requests podem receber merge sem encerrar o cartão.
5. No merge, o UaiTatu verifica se a [branch de destino permite encerrar tarefas](#branches-de-destino-que-permitem-encerrar-tarefas), se a automação está ativa no quadro, se [quem fez o merge pode editar o workspace](#permissão-para-encerrar-tarefas-por-merge) e se a coluna atual e a regra de dependências permitem o encerramento. Se todas as condições forem atendidas, o UaiTatu exclui o arquivo Markdown do cartão no repositório do workspace. O histórico do Git preserva as versões anteriores. Aprovar o pull request ou fechá-lo sem merge mantém o cartão no quadro.

### Um checkbox independente por tarefa

Para ativar a automação em um repositório vinculado, a [Notegit Automations](#duas-github-apps-com-permissões-separadas) precisa de permissão para editar pull requests. A automação preserva a descrição original e os modelos da equipe. Ela dispensa alterações nos arquivos do projeto, evita duplicar o checkbox se o evento se repetir e deixa intactos os PRs sem uma tarefa identificada.

No momento do merge, o Notegit avalia a marcação e as proteções de cada cartão separadamente. Se nenhuma tarefa estiver marcada, todos os cartões continuam abertos. Os checkboxes evitam o uso de [palavras-chave que fecham issues do GitHub](https://docs.github.com/pt/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue), como `Closes #322`.

Por exemplo, a branch `fix/FIN-322-FIN-323` gera dois checkboxes, ambos inicialmente desmarcados. Se quem fizer o merge tiver escrita no workspace e as regras permitirem o encerramento, marcar apenas o primeiro encerra `FIN-322` no merge e mantém `FIN-323` aberta.

```markdown
- [x] UaiTatu — Encerrar FIN-322 ao fazer merge
- [ ] UaiTatu — Encerrar FIN-323 ao fazer merge
```

### Privacidade das tarefas nos pull requests

Por padrão, o Notegit acrescenta apenas os checkboxes com os identificadores das tarefas à descrição do PR. Quem administra o workspace pode escolher, para cada repositório de código vinculado, se o Notegit também deve incluir o título da tarefa, o link para o cartão ou ambos.

Essa escolha vale apenas para o repositório configurado e respeita as [restrições de visibilidade do beta](#visibilidade-dos-vínculos-no-beta). Quem lê o PR pode ver as informações incluídas na descrição, mesmo sem acesso ao workspace. Para abrir o cartão pelo link interno do PR, a pessoa precisa ter acesso ao workspace.

Ao oferecer título e link, a configuração deve explicar quem poderá ler esses dados no projeto. A [permissão para iniciar a associação](#quem-pode-associar-uma-tarefa-privada-a-um-pr) limita quem pode provocar essa publicação. A descrição de um PR autorizado continua visível aos leitores do projeto.

## Acesso e publicação

### Primeiro acesso sem workspace

Quem ainda não tem um workspace encontra uma tela de boas-vindas com dois caminhos.

- **Criar meu workspace** inicia a configuração do primeiro workspace e do repositório exclusivo que armazenará seus dados no GitHub. Durante o beta, quem ainda aguarda uma vaga pode se inscrever ou consultar sua situação na [lista de espera](#lista-de-espera-do-beta) antes de configurar o repositório.
- **Experimentar o Notegit** abre um quadro interativo com tarefas fictícias. A pessoa pode explorar o produto antes de fazer login, sem conectar um repositório.

### Login individual pelo GitHub

**Implementação parcial em 17/12/2026.** O responsável pediu iniciar a etapa 2 pelo login. Por delegação, adotamos o [fluxo web da GitHub App](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app) de dados, com a App privada para desenvolvimento. O retorno usa endereço fixo, proteção contra troca de navegador e PKCE com SHA-256. A API consulta a conta a cada entrada. A identidade usa o ID numérico do GitHub. O login serve para exibição e pode mudar. Não guardamos e-mail nem solicitamos escopos adicionais.

Uma instalação pode escrever em um repositório que a pessoa não pode sequer ler. Na primeira entrega a sessão individual abria somente a demonstração. O [Kanban individual](#kanban-individual-e-isolamento-entre-workspaces) agora exige a permissão vigente de cada pessoa. Combinar o login novo com a chave ou com o repositório fixo do protótipo interrompe a inicialização. A ativação pela lista de instalações está disponível em desenvolvimento. O botão **Criar meu workspace** abre a [criação guiada](#permissão-para-criar-repositórios-no-beta). A demonstração atual ainda é compartilhada no processo local, com aviso para usar dados fictícios. A [persistência por navegador](#dados-da-demonstração-e-importação-opcional) segue pendente.

**Substituída em 17/12/2026 quanto ao descarte do token de acesso** pela [consulta de permissões](#consulta-de-instalações-e-permissões). Na primeira entrega o token de usuário servia somente para consultar a identidade. Descartamos os tokens após o uso e mantemos sessões por até oito horas em memória, sem renovação automática. Sair invalida a sessão local. A revogação no GitHub ainda não encerra essa sessão por iniciativa do provedor. Antes de conectar dados, será necessário verificar a autorização atual do usuário e da instalação, tratar revogação e definir o ciclo de vida da credencial para essas consultas. O [roteiro isolado](MANUTENCAO.md#ensaio-isolado-do-login) permite testar o fluxo sem uma conta.

**Validação de 17/12/2026.** A pedido do responsável, configuramos o retorno local e geramos o primeiro segredo OAuth da UaiTatu Dev. O [login real no Chrome](MANUTENCAO.md#login-real-com-a-uaitatu-dev) confirmou a conta e a saída. Por delegação, o segredo fica em arquivo externo com leitura restrita, separado do PEM de instalação. A App pública não participou do ensaio. O consentimento no GitHub continua válido após sair do UaiTatu e não substitui a autorização por repositório.

### Consulta de instalações e permissões

**Implementada em 17/12/2026 a pedido do responsável.** Por delegação, substituímos o [descarte imediato do token de acesso](#login-individual-pelo-github). Consultar o GitHub novamente em nome da pessoa exige a credencial de usuário. Usar apenas a credencial de instalação poderia revelar repositórios fora do acesso dela. O token de acesso fica protegido pelo ASP.NET Core no registro de sessão em memória até a saída, a expiração ou o reinício da API. A validade é limitada a oito horas e ao prazo menor informado pelo provedor. O token de renovação é descartado. Não há migração de arquivos nem mudança nas permissões da App. É preciso entrar novamente após atualizar o back.

A consulta ocorre a pedido da pessoa, sem cache da lista no servidor. O [token de usuário da GitHub App](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app) limita os recursos aos acessíveis pela pessoa e pela App. A cada verificação o servidor redescobre a instalação ativa e o repositório por ID e verifica a identidade associada à permissão. A escrita depende da pessoa e da instalação e fica bloqueada em repositórios arquivados. Na conta pessoal, administração exige titularidade e papel administrativo confirmado. Na organização, exige administração do repositório. Quando faltam evidências, nenhuma permissão é confirmada.

**Consulta de papel substituída em 18/12/2026 por delegação.** Na primeira versão, o servidor buscava a permissão do login pela rota REST de colaboradores. No [ensaio com uma leitora da organização](MANUTENCAO.md#revogação-de-token-e-de-acesso-ao-repositório), o catálogo mostrava o destino e a verificação recusava o acesso. Passamos a consultar [viewerPermission](https://docs.github.com/en/graphql/reference/repos#repository) com a credencial da própria pessoa. A resposta precisa identificar a mesma conta e o mesmo repositório das consultas anteriores. O [procedimento atual](MANUTENCAO.md#consulta-de-instalações-e-permissões) preserva a regra do núcleo, as permissões da App e o formato dos dados. Não há migração. Reiniciar a API exige novo login.

O resultado informa o acesso naquele momento. A ativação revalida o acesso na confirmação. Cada leitura e gravação individual repete a conferência aplicável. A exportação repete a conferência administrativa antes de gerar e antes de entregar o arquivo. Uma resposta 401 do GitHub na consulta encerra a sessão. Ausência da instalação ou do repositório impede confirmar o acesso mesmo com a sessão válida. A perda de acesso sem nova consulta ainda não é detectada automaticamente. Veja o [ensaio e os limites](MANUTENCAO.md#consulta-de-instalações-e-permissões).

### Kanban individual e isolamento entre workspaces

**Implementado em desenvolvimento em 18/12/2026 a pedido do responsável.** Por delegação, a API resolve o par de IDs da instalação e do repositório a cada operação. Usa a credencial de usuário da App, o registro de ativação e a branch padrão atual. A ativação autoriza a entrada da equipe conforme os papéis do GitHub. Ela não dá escrita aos participantes. A demonstração e o protótipo compartilhado continuam separados.

O servidor lê os arquivos e o histórico de uma revisão fixa. Revalida o acesso antes de entregar uma resposta com dados, inclusive um conflito. Antes do commit confere a escrita e a proteção da branch. Usa o [ID da referência Git](https://docs.github.com/en/graphql/reference/git#committablebranch) e exige a revisão esperada. Cada edição deve apresentar a prova da leitura vinculada à sessão, ao destino, à branch e à revisão. Isso impede que um comando preparado em uma cópia seja aplicado em outra com o mesmo histórico. A primeira implementação dispensa cache de cartões entre requisições.

A interface mantém a escolha na memória da aba para evitar dados privados em URLs e no carregamento inicial. Ao voltar a uma aba oculta, a pessoa só volta a ver os dados após nova conferência. A saída avisa as outras abas da mesma origem sem transmitir credenciais ou conteúdo. Uma revogação externa enquanto a tela fica aberta é detectada na próxima operação. O [primeiro ensaio](MANUTENCAO.md#teste-do-kanban-individual) combinou leitura real e escritas simuladas. Depois, a [prova com a conta titular](MANUTENCAO.md#escrita-individual-com-a-conta-titular) confirmou criação e movimento em um repositório privado. Nenhum formato de dados mudou.

**Evolução em 19/12/2026 por delegação.** A primeira implementação descrita acima deu lugar ao [cache temporário de arquivos](#cache-temporário-dos-cartões) somente nas leituras do Kanban individual. Permanecem as duas verificações de permissão e a consulta ao histórico. A [medição da etapa 4](docs/operacao/primeiro-grupo.md#custo-de-consultar-o-github) mostrou que baixar os mesmos conteúdos em cada atualização consumia a maior parte das chamadas REST de um quadro com cem cartões.

**Validação por delegação em 18/12/2026.** Separamos a [revogação de um único token](https://docs.github.com/en/rest/apps/oauth-applications#delete-an-app-token) da remoção de uma colaboração. A primeira permite testar a expiração da sessão sem desfazer a autorização geral ou mudar a instalação. A segunda precisa comprovar que o recurso fica inacessível mesmo com login ainda válido. Para evitar exposição desnecessária do histórico, verificamos a autorização da App antes de dar acesso ao repositório. Na App privada da organização, a entrada como membro temporário ocorre com acesso padrão zerado e criação de repositórios desativada. Convites temporários exigem consentimento e remoção ao concluir. O [manual](docs/testes/revogacao.md) mantém a ferramenta de revogação fora das imagens e suítes comuns.

### Configuração do repositório do workspace

Ao escolher **Criar meu workspace**, a pessoa tem dois caminhos.

- **Criar repositório no GitHub** abre um passo a passo. O UaiTatu recomenda criar um repositório privado dedicado ao workspace na conta pessoal ou organização escolhida. A pessoa confirma a criação no GitHub e volta ao UaiTatu para selecionar o repositório.
- **Conectar repositório existente** permite selecionar um repositório já reservado para o UaiTatu. Se ele já contiver um workspace, a aplicação abre os dados existentes e preserva o histórico. Isso permite retomar o trabalho após migrar o repositório.

Nos dois caminhos, a pessoa confere o titular, o nome e a visibilidade do repositório selecionado. A integração de dados precisa estar autorizada nesse repositório. Depois da [confirmação de quem administra o repositório](#quem-pode-ativar-um-workspace) e da [validação do conteúdo](#validação-de-repositórios-existentes), o UaiTatu configura os arquivos do workspace novo se a gravação for permitida. Para um [repositório público](#workspaces-públicos-e-página-compartilhável), continua obrigatória a confirmação de que os dados ficarão públicos no GitHub.

### Permissão para criar repositórios no beta

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A, criação guiada no GitHub.** No primeiro beta, o titular ou uma pessoa autorizada cria o repositório no GitHub. O UaiTatu orienta a criação e configura o workspace após a conexão. A equipe aceita uma etapa extra para limitar as permissões da integração.

**Implementada em desenvolvimento em 18/12/2026, por delegação.** Mantivemos a consulta direta para quem já usa o Kanban. O [guia](front/src/RepositoryGuide.tsx) abre endereços fixos em nova aba, sem enviar dados do workspace ou da sessão do UaiTatu. Como a pessoa pode trocar de conta ou mudar a instalação no GitHub, o retorno exige nova consulta e escolha explícita. Cancelar as instruções não desfaz ações feitas no GitHub. Os dois caminhos usam a mesma fila local, conferência e confirmação administrativa. O [ensaio automatizado](MANUTENCAO.md#teste-da-criação-guiada) simula o provedor. Na mesma data, a [validação em conta pessoal](MANUTENCAO.md#criação-guiada-com-a-conta-titular) confirmou a criação em destino privado vazio e a reabertura sem outra vaga. No [segundo ensaio pessoal](MANUTENCAO.md#criação-guiada-com-readme-inicial), o repositório já tinha um README. A ativação acrescentou apenas o índice em um commit filho e conservou o arquivo inicial. Para o [ensaio em organização](MANUTENCAO.md#criação-guiada-em-organização), o responsável autorizou uma organização gratuita e uma App privada exclusiva. Por delegação, separamos as credenciais do laboratório e acrescentamos a conferência do titular ao verificador de leitura. O login real, a instalação restrita a um repositório privado, a ativação e a reabertura foram verificados. O ensaio preserva o escopo das Apps do produto.

**Substituída para o primeiro beta.** A proposta inicial era o UaiTatu criar e configurar automaticamente um repositório privado por padrão. A criação automática fica para [avaliação posterior](BETA.md#o-que-fica-para-depois). O [fluxo vigente](#configuração-do-repositório-do-workspace) preserva a escolha da conta pessoal ou organização, a recomendação de visibilidade privada e o caminho para repositórios existentes.

A [integração de dados planejada](#duas-github-apps-com-permissões-separadas) terá escrita em `Contents` para gravar arquivos. No beta, não solicitará `Repository creation` nem `Administration` para criar repositórios. Caso a criação automática seja retomada, o GitHub prevê a permissão específica `Repository creation` com escrita tanto para [contas pessoais](https://docs.github.com/en/rest/repos/repos#create-a-repository-for-the-authenticated-user) quanto para [organizações](https://docs.github.com/en/rest/repos/repos#create-an-organization-repository).

| Opção | Consequência para o primeiro beta |
| --- | --- |
| A. Criação guiada no GitHub | O UaiTatu orienta a pessoa a criar o repositório privado no GitHub e voltar para conectá-lo. A integração mantém as permissões previstas e a criação automática fica para depois. |
| B. Criação pelo UaiTatu | A integração de dados solicita também a permissão de criar repositórios. Após a pessoa confirmar o titular, o nome e a visibilidade, o UaiTatu cria o repositório, privado por padrão. |

### Quem pode ativar um workspace

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A. Implementada no ensaio local.** Somente quem administra o repositório de dados pode confirmar a primeira ativação de um workspace no UaiTatu. Em uma conta pessoal, cabe ao titular. Em uma organização, basta ter acesso administrativo ao repositório em questão. A regra vale tanto para repositórios novos quanto para os que já contêm um workspace e serão conectados pela primeira vez.

Por exemplo, uma empresa já autorizou a integração em `empresa/tarefas` e recebeu uma vaga no beta. Ana pode gravar arquivos ali, mas não administra o repositório. Ela precisa aguardar a ativação por alguém com acesso administrativo. Depois, Ana poderá editar cartões conforme suas permissões, sem nova aprovação para entrar e sem consumir outra [vaga](#lista-de-espera-do-beta).

Assim, a equipe controla quando o serviço começa a operar em seu repositório. O servidor deve conferir a [permissão da pessoa no repositório](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization) ao confirmar a ativação. Se não puder confirmar o acesso administrativo, mantém o workspace inativo e os arquivos intactos. As [permissões da GitHub App](#duas-github-apps-com-permissões-separadas) permanecem iguais.

**Implementação em 17/12/2026, por delegação.** O responsável pediu a primeira ativação na etapa 2. Para evitar confirmar um destino que mudou, a prévia usa a branch padrão e vale dez minutos na sessão que a solicitou. A API volta a verificar a instalação, a identidade, o papel, o titular, a visibilidade e a revisão. Um repositório público exige confirmação expressa mesmo se já houver um workspace. A ativação não publica uma página compartilhável. Uma troca de titular, de instalação ou de visibilidade de um workspace ativo bloqueia a associação até revisão. O [roteiro local](MANUTENCAO.md#teste-da-primeira-ativação) distingue a prova com a conta real dos casos simulados.

Para preservar os dados, a confirmação de um workspace reconhecido só registra a ativação no serviço. Um repositório novo recebe apenas o [índice de numeração](FORMATO.md) com a sigla escolhida, sem quadros fictícios. Nesta etapa tratamos qualquer indicação de proteção da branch como motivo para evitar a escrita. Isso pode restringir uma branch que permite commits diretos. O [tratamento preciso das proteções](#gravação-direta-na-branch-do-workspace) continua pendente. O [acesso individual](#kanban-individual-e-isolamento-entre-workspaces) já aplica esse limite.

#### Alternativas de ativação consideradas

| Opção | Consequência |
| --- | --- |
| A. Apenas quem administra o repositório de dados | O titular da conta pessoal ou alguém com acesso administrativo ao repositório da organização confirma a ativação. A equipe pode precisar aguardar essa pessoa. |
| B. Qualquer pessoa com escrita no repositório de dados | Quem já pode gravar arquivos consegue iniciar o workspace sem outra pessoa. A equipe delega também a decisão de ativar o serviço a quem tem escrita. |

### Validação de repositórios existentes

Antes de criar um workspace, o Notegit verifica se o repositório selecionado já contém um workspace do Notegit. Nesse caso, abre o workspace existente sem reinicializá-lo. Se a branch exigir um PR para gravar, aplica o [modo somente leitura](#gravação-direta-na-branch-do-workspace). Se detectar um formato antigo, segue o [processo de aprovação da migração](#aprovação-de-mudanças-no-formato-dos-arquivos). Abrir ou reconectar o workspace não autoriza a conversão.

Para iniciar um novo workspace, o Notegit aceita repositórios vazios ou que contenham apenas arquivos convencionais de inicialização, como `README.md`, `LICENSE` e `.gitignore`. Esses arquivos são preservados.

Se encontrar outros conteúdos, o Notegit mantém o repositório intacto, explica por que ele é incompatível e oferece a opção de selecionar outro repositório ou criar um novo.

### Workspaces públicos e página compartilhável

O Notegit aceita repositórios privados e públicos para armazenar workspaces. Ao escolher um repositório público, a pessoa precisa confirmar que entende que qualquer pessoa poderá consultar os dados do workspace no GitHub.

Quem administra um workspace público pode publicar uma página compartilhável no Notegit. A publicação exige confirmação explícita. Qualquer pessoa com o link pode consultar a página sem login, em modo somente leitura.

Quem administra o workspace escolhe quais quadros aparecem na página pública e pode gerar um link individual para cada quadro publicado. O link abre diretamente o quadro escolhido, também sem login e em modo somente leitura.

A seleção vale apenas para a página do Notegit. Os arquivos de todos os quadros continuam acessíveis no repositório público do GitHub, inclusive quando a página está desativada.

### Campos visíveis nos cartões públicos

Quem administra o workspace pode escolher, em cada quadro publicado, quais campos os visitantes veem no Notegit. A mesma configuração vale para o acesso pela página do workspace e pelo link individual do quadro.

| Campo | Visibilidade padrão |
| --- | --- |
| Identificador | Visível |
| Título | Visível |
| Descrição Markdown | Visível |
| Status | Visível |
| Etiquetas | Visível |
| Prioridade | Oculto |
| Responsáveis | Oculto |
| Prazos | Oculto |
| Branches e pull requests | Oculto |

Ocultar um campo na interface do Notegit não altera o conteúdo nem a visibilidade dos arquivos no repositório público do GitHub.

### Visualizações dos quadros públicos

Para cada quadro publicado, quem administra o workspace escolhe quais visualizações habilitar entre **Kanban**, **Lista** e **Prazos** e define qual delas aparece primeiro. Os visitantes podem alternar entre as visualizações habilitadas, sempre em modo somente leitura.

Todas as visualizações respeitam a visibilidade dos campos definida para o quadro. A visualização **Prazos** só pode ficar habilitada enquanto o campo de prazos estiver público.

### Busca, filtros e links em quadros públicos

Os visitantes podem buscar cartões por texto, aplicar filtros e compartilhar um link que reproduz a busca e os filtros selecionados. Por exemplo, um projeto pode incluir no README um link para os cartões com a etiqueta `bug` na coluna **Em andamento**.

A busca e os filtros consideram apenas os campos públicos do quadro. Ao abrir um link compartilhado, o Notegit respeita as configurações de visibilidade atuais, inclusive se um campo tiver sido ocultado depois da criação do link.

### Página pública de um cartão

Cada cartão de um quadro publicado pode ser compartilhado por um link público próprio. O link abre uma página dedicada à tarefa, sem exigir login e em modo somente leitura.

A página exibe apenas os campos que o quadro permite mostrar no momento da consulta. Quando a descrição está pública, o Notegit apresenta o Markdown formatado. O botão **Ver quadro completo** leva à página pública do quadro.

### Links públicos de tarefas encerradas

Enquanto o quadro permanecer publicado, o mesmo link continua abrindo a página do cartão após o encerramento. O Notegit recupera do histórico do Git a última versão do cartão antes da remoção do arquivo Markdown. A página indica a data e o motivo do encerramento, respeitando a visibilidade dos campos. Somente tarefas com o motivo **Concluída** são apresentadas como entregues.

A página respeita as configurações de visibilidade vigentes no momento da consulta. Se o administrador ocultar um campo depois do encerramento, esse campo também deixa de aparecer na página da tarefa encerrada.

### Histórico público de tarefas encerradas

Os visitantes podem encontrar tarefas encerradas pela busca e pelos filtros do quadro público. Quem administra o workspace também pode habilitar ou desabilitar a seção **Encerradas** em cada quadro publicado.

A seção agrupa as tarefas por mês e ano de encerramento, das mais recentes para as mais antigas. Cada item leva à página pública do cartão. A lista, a busca e os filtros respeitam os campos visíveis no quadro.

Quem administra o workspace escolhe, em cada quadro publicado, quais motivos de encerramento aparecem na seção **Encerradas**, na busca e nos filtros públicos. A mesma seleção vale para os três. Por padrão, entre as tarefas encerradas, os visitantes encontram apenas as concluídas.

| Motivo | Exibir no histórico, na busca e nos filtros públicos por padrão |
| --- | --- |
| Concluída | Sim |
| Cancelada | Não |
| Duplicada | Não |
| Não planejada | Não |

Desabilitar a seção remove a lista cronológica. A busca e os filtros públicos continuam respeitando a seleção de motivos do quadro.

Enquanto o quadro permanecer publicado, os links individuais continuam funcionando mesmo para tarefas com motivos ocultos. Por exemplo, se a equipe ocultar **Cancelada**, uma tarefa cancelada sai da lista e dos resultados públicos. Quem tiver o link direto ainda poderá consultar os campos públicos do cartão.

### Dados da demonstração e importação opcional

O Notegit salva o quadro de demonstração localmente no navegador para que a pessoa possa continuar o teste depois de fechar a página. O quadro distingue as tarefas criadas pela pessoa dos exemplos fictícios.

Ao criar o primeiro workspace, a pessoa escolhe o que deseja levar para o GitHub.

- **Importar apenas as tarefas que criei** leva as tarefas criadas durante o teste e deixa de fora os exemplos fictícios.
- **Importar o quadro completo** leva as colunas e todas as tarefas do quadro, inclusive os exemplos que ainda estiverem nele.
- **Começar do zero** cria o workspace sem importar dados da demonstração.

O Notegit só envia dados da demonstração ao GitHub quando a pessoa escolhe uma das opções de importação.

## Navegação e notificações

### Página inicial e preferência de entrada

Ao voltar ao Notegit sem seguir um link direto, a pessoa vê por padrão uma página inicial personalizada. Ela reúne **Minhas tarefas**, destaca as tarefas atrasadas e as próximas do vencimento e mostra os quadros favoritos e recentes, as atividades recentes e os workspaces disponíveis.

Nas preferências individuais, cada pessoa pode manter a página inicial como tela de entrada, escolher um quadro específico ou voltar sempre ao último quadro acessado.

### Abrangência da busca global

Ao abrir a busca global com `Ctrl + K`, a pessoa pesquisa por padrão em todos os quadros do workspace atual. Ela pode selecionar outro workspace específico ou pesquisar em todos os workspaces aos quais tem acesso. A seleção vale tanto para tarefas abertas quanto para encerradas.

### Busca e comandos na mesma janela

A janela de `Ctrl + K` usa um único campo para buscar tarefas e encontrar ações rápidas. Os resultados aparecem agrupados por categoria, como **Tarefas** e **Comandos**. A pessoa pode digitar o nome de uma ação diretamente, sem precisar de um prefixo.

Por exemplo, ao digitar “relatório”, a pessoa pode encontrar cartões sobre relatórios. Ao digitar “criar”, pode encontrar os comandos **Criar tarefa** e **Criar quadro**, além dos cartões que contêm esse termo. Outros exemplos de comandos são **Trocar workspace**, **Minhas tarefas**, **Alternar tema** e **Abrir histórico**.

### Central de notificações

O ícone de sino abre uma central de notificações dedicada. Cada pessoa pode distinguir as notificações lidas das não lidas, filtrar a lista e configurar suas preferências individuais.

Por padrão, a central reúne as notificações de todos os workspaces aos quais a pessoa tem acesso e identifica a origem de cada aviso. A pessoa pode filtrar a lista por workspace e silenciar cada workspace individualmente. Essas preferências valem apenas para quem as configurou.

A central reúne avisos sobre atribuições de tarefas, prazos próximos, inclusões de colaboradores, falhas de automação e encerramentos que aguardam confirmação. Os avisos de encerramento também continuam visíveis nos respectivos cartões.

### Canais de notificação da primeira versão

A central do Notegit é o canal padrão. Cada pessoa pode ativar também as notificações do navegador. Quem preferir manter esses alertas desativados continua recebendo os avisos na central.

O envio de notificações por e-mail fica fora da primeira versão e poderá ser reavaliado no futuro.

### Preferências de notificações do navegador

Ao ativar as notificações do navegador, cada pessoa começa com a seleção recomendada abaixo e pode ativar ou desativar cada tipo de alerta individualmente. Essas preferências valem apenas para o navegador. Os avisos continuam disponíveis na central do Notegit.

| Evento | Alerta inicial no navegador |
| --- | --- |
| Tarefa atribuída a mim | Ativado |
| Prazo próximo | Ativado |
| Prazo vencido | Ativado |
| Falha de automação | Ativado |
| Solicitação de encerramento | Ativado |
| Movimentação de cartão | Desativado |
| Alteração de descrição | Desativado |
| Inclusão de colaboradores | Desativado |

### Privacidade das notificações do navegador

Cada pessoa escolhe o nível de detalhe dos alertas do navegador.

- **Genérico (padrão)** mostra o nome do Notegit e o tipo de evento, como “Uma nova tarefa foi atribuída a você”. O aviso omite o workspace, o identificador e o título do cartão, além dos nomes das pessoas envolvidas.
- **Detalhado** pode incluir o nome do workspace, o identificador e o título do cartão e o nome de quem realizou a ação.

### Silenciamento por workspace

Ao silenciar um workspace, a pessoa pode escolher **por 1 hora**, **por 8 horas**, **até amanhã**, **por 7 dias**, **até uma data personalizada** ou **até reativar manualmente**. Nas opções com prazo, os avisos voltam automaticamente ao fim do período escolhido.

Enquanto um workspace estiver silenciado, a central continua registrando os novos avisos dele. Esses avisos ficam fora da lista principal e do contador do sino. Para consultá-los, basta selecionar o workspace silenciado no filtro da central.

### Resumo ao fim do silenciamento

Quando o prazo termina ou a pessoa reativa os avisos manualmente, a central agrupa as notificações ainda não lidas daquele período em um único resumo por workspace. Se não houver avisos pendentes, o resumo não aparece. As novas notificações voltam a aparecer normalmente.

O resumo mostra a quantidade de avisos por tipo, como tarefas atribuídas, tarefas encerradas e prazos vencidos. Ele ocupa uma única entrada na lista principal e conta como uma notificação no sino.

- **Ver todas** abre a lista de notificações incluídas no resumo.
- **Marcar como lidas** marca o resumo e os avisos agrupados como lidos, sem afetar notificações posteriores ou de outros workspaces.

## Pessoas e movimentação entre quadros

### Responsável principal, colaboradores e Minhas tarefas

Cada cartão pode ter um único responsável principal e vários colaboradores. O responsável principal responde pela entrega e os colaboradores participam da execução.

Para ambos os papéis, a equipe pode selecionar uma conta do GitHub com acesso ao workspace ou digitar o nome de alguém, inclusive de uma pessoa externa. A interface distingue uma conta vinculada de um nome preenchido manualmente. Registrar um nome não envia convite nem concede acesso ao workspace.

**Minhas tarefas** reúne os cartões em que a conta do GitHub usada para entrar no Notegit aparece como responsável principal ou como colaboradora. A lista indica o papel da pessoa em cada cartão. Um nome digitado manualmente não cria esse vínculo, mesmo que coincida com o nome ou o login da pessoa.

### Atribuição padrão de novas tarefas

Cada quadro define o que acontece quando alguém cria um cartão sem escolher o responsável principal. A equipe pode selecionar uma das três opções.

- Deixar a tarefa sem responsável.
- Atribuir a tarefa a quem criou o cartão.
- Atribuir a tarefa a uma pessoa específica definida nas configurações do quadro.

Se a pessoa escolher um responsável ao criar o cartão, essa escolha prevalece sobre o padrão do quadro.

### Atribuição automática pela criação de uma branch

Quando alguém cria uma branch em um repositório vinculado, o Notegit verifica cada tarefa identificada no nome da branch. Se o cartão estiver sem responsável principal e a conta do GitHub de quem criou a branch tiver acesso ao workspace, essa pessoa assume a tarefa como responsável principal.

A automação preserva qualquer responsável já definido, inclusive um nome preenchido manualmente. A regra vem ativada por padrão e a equipe pode desativá-la por quadro, independentemente da regra que move o cartão para **Em andamento**.

### Inclusão automática de colaboradores

Quando a tarefa já tem outro responsável principal, o Notegit inclui como colaborador quem abre um PR vinculado à tarefa, desde que essa pessoa tenha acesso ao workspace. Criar a branch por si só mantém a lista de colaboradores inalterada. A equipe pode desativar essa automação por quadro.

Por exemplo, se Ana é responsável por `FIN-322` e Bruno cria a branch `feature/FIN-322`, Ana continua responsável. Bruno entra como colaborador assim que abre o PR, mesmo em rascunho. Se ele abrir outros PRs para a mesma tarefa, seu nome aparece uma única vez.

Se esse for o único PR da tarefa, o cartão permanece na coluna **Em andamento** enquanto o PR estiver em rascunho. Quando Bruno marcar o PR como pronto para revisão, o cartão passa para **Em revisão** se Bruno tiver [escrita no workspace](#permissão-para-movimentar-cartões-por-automação) e as regras do quadro e da coluna permitirem. Com acesso somente de leitura, Bruno pode entrar como colaborador sem provocar a mudança de coluna.

### Mover e duplicar tarefas entre quadros

O menu do cartão oferece as ações **Mover** e **Duplicar** para levar uma tarefa a outro quadro do mesmo workspace.

| Informação | Mover | Duplicar |
| --- | --- | --- |
| Cartão original | Passa para o quadro de destino | Permanece no quadro de origem |
| Identificador | Mantém o mesmo | A cópia recebe um novo identificador |
| Descrição Markdown | Preservada | Selecionada para cópia por padrão |
| Histórico | Preservado | A cópia inicia seu próprio histórico |
| Dependências | Preservadas | A pessoa escolhe se deseja copiá-las |

Ao mover ou duplicar uma tarefa, o Notegit pré-seleciona a coluna do quadro de destino que tem o mesmo nome da coluna de origem. Se não houver uma coluna com esse nome, pré-seleciona a primeira coluna do quadro de destino. Em ambos os casos, a pessoa pode escolher outra coluna antes de confirmar.

### Campos incluídos na duplicação

Ao escolher **Duplicar**, a pessoa pode marcar ou desmarcar cada campo antes de confirmar. A seleção inicial determina quais dados a nova tarefa recebe do cartão original.

| Campo | Copiar por padrão |
| --- | --- |
| Título | Sim |
| Descrição Markdown | Sim |
| Etiquetas | Sim |
| Prioridade | Sim |
| Responsável principal | Não |
| Colaboradores | Não |
| Prazo | Não |
| Dependências | Não |

O identificador e o histórico ficam fora dessa seleção. A cópia sempre recebe um novo identificador e inicia seu próprio histórico.

Se a pessoa optar por não copiar o **Responsável principal**, o Notegit mostra a atribuição sugerida pela regra do quadro de destino. Antes de confirmar a duplicação, a pessoa pode aceitar a sugestão, escolher outro responsável ou deixar a cópia sem responsável. A escolha vale apenas para a nova tarefa.

## Modelos e recorrências

### Modelos de tarefas

A equipe pode criar um modelo do zero ou salvar um cartão existente como modelo. O modelo pode incluir descrição em Markdown, checklist, etiquetas e prioridade predefinida.

Ao salvar o modelo, a pessoa escolhe onde ele estará disponível.

- **Neste quadro** disponibiliza o modelo apenas no quadro escolhido.
- **Em todo o workspace** permite usar o mesmo modelo em qualquer quadro do workspace.

O Notegit armazena os modelos como arquivos Markdown no repositório do workspace. Assim, a equipe pode consultar o histórico de alterações e levar os modelos junto com as tarefas ao migrar o repositório.

### Tarefas recorrentes a partir de modelos

A equipe pode agendar a criação periódica de cartões a partir de um modelo. Para cada recorrência, escolhe uma das duas modalidades.

- **Automática** — na data programada, o Notegit cria um novo cartão a partir do modelo.
- **Com confirmação** — na data programada, o Notegit envia uma notificação perguntando se deve criar o cartão daquela ocorrência. O cartão só é criado após a confirmação.

### Versão do modelo nas recorrências

A questão era como uma alteração no modelo deveria afetar séries já configuradas. Algumas equipes precisam aplicar a revisão mais recente do procedimento. Outras precisam repetir uma versão específica. A equipe escolhe, para cada recorrência, qual versão do modelo usar na criação dos próximos cartões.

- **Modelo dinâmico (padrão)** usa a versão mais recente do modelo a cada criação.
- **Modelo fixo** usa a versão escolhida no histórico do Git, mesmo que a equipe edite o modelo depois.

Nos dois modos, as alterações no modelo preservam os cartões já criados. Por exemplo, se a equipe acrescentar uma etapa ao checklist de manutenção, apenas os novos cartões das recorrências dinâmicas receberão essa etapa automaticamente.

### Destinatários dos pedidos de confirmação

Na modalidade **Com confirmação**, a equipe pode selecionar uma ou mais pessoas para receber os pedidos de cada recorrência. Quem cria a recorrência já vem pré-selecionado e pode alterar a lista.

### Ações na notificação de uma ocorrência

Cada destinatário pode escolher uma das três ações enquanto o pedido estiver pendente.

- **Criar tarefa** cria um único cartão para a ocorrência e resolve o pedido para todos. Mesmo que duas pessoas confirmem ao mesmo tempo, o Notegit cria apenas um cartão.
- **Ignorar para mim** dispensa apenas a notificação de quem escolheu a ação. Os demais destinatários ainda podem responder ao pedido.
- **Pular ocorrência** pede uma confirmação adicional e avisa que a decisão afeta toda a equipe. Após a confirmação, o pedido é encerrado para todos sem criar o cartão. A ocorrência pulada não conta para o limite da série e as próximas datas permanecem agendadas.

### Validade dos pedidos de confirmação

Quando chega a próxima ocorrência da mesma série, o pedido anterior sem resposta expira automaticamente. Um pedido expirado não pode mais ser confirmado, não gera cartão e não conta para o limite de ocorrências.

### Recorrências com cartões pendentes

Para cada recorrência, a equipe escolhe o que fazer se houver um cartão aberto de uma ocorrência anterior da mesma série.

- **Seguir a programação (padrão)** — na modalidade automática, o Notegit cria um novo cartão. Na modalidade com confirmação, envia o pedido de confirmação normalmente.
- **Pular a ocorrência** — o Notegit deixa passar aquela data sem criar um cartão nem solicitar confirmação. Na próxima data programada, verifica novamente se há pendências.

Cartões de outras recorrências não interferem nessa decisão, mesmo que usem o mesmo modelo.

### Prazos de tarefas recorrentes

A equipe escolhe uma regra de vencimento para cada recorrência. O Notegit usa a data programada de cada ocorrência como referência e oferece seis opções.

- Sem prazo.
- No mesmo dia da ocorrência.
- Após um número definido de dias corridos.
- Após um número definido de dias úteis.
- Em um dia da semana escolhido pela equipe.
- No último dia do mês.

Por exemplo, para um relatório semanal programado para segunda-feira, a equipe pode escolher sexta-feira como dia de entrega.

### Calendário de dias úteis do workspace

Na primeira versão, cada workspace terá um calendário próprio, salvo em seu repositório Git. A equipe escolhe quais dias da semana são úteis e cadastra os feriados manualmente. O cálculo de prazos em dias úteis considera apenas os dias da semana selecionados e exclui os feriados cadastrados.

Por exemplo, se a equipe trabalha de segunda a sexta e cadastrou a próxima segunda-feira como feriado, um prazo de um dia útil a partir de sexta-feira vence na terça-feira.

### Ajuste de vencimentos em dias não úteis

Para cada recorrência, a equipe escolhe o que fazer quando o vencimento cai em um dia não útil no calendário do workspace.

- **Manter a data original (padrão)** preserva o vencimento calculado.
- **Antecipar** muda o vencimento para o dia útil anterior.
- **Adiar** muda o vencimento para o próximo dia útil.

O ajuste altera apenas o vencimento do cartão. A data programada para criar a tarefa ou solicitar confirmação permanece a mesma.

### Edição de tarefas recorrentes

Ao editar uma ocorrência, a pessoa escolhe a quais datas a mudança se aplica. O Notegit preserva o histórico das ocorrências passadas.

- **Apenas esta ocorrência** limita a mudança à ocorrência selecionada.
- **Esta e as próximas ocorrências** aplica a mudança a partir da ocorrência selecionada, inclusive.
- **Todas as ocorrências futuras da série** aplica a mudança a partir da próxima ocorrência agendada, mesmo que ela seja anterior à selecionada.

Por exemplo, se as próximas reuniões estão marcadas para os dias 7, 14 e 21 e a pessoa edita o horário da reunião do dia 14, a primeira opção altera apenas o dia 14. A segunda altera as reuniões do dia 14 em diante. A terceira já altera a do dia 7 e todas as seguintes.

### Pausa e retomada de recorrências

A equipe pode pausar uma série por um período determinado, até uma data específica ou até que alguém a reative manualmente. Nas duas primeiras opções, a série volta a ficar ativa automaticamente ao fim da pausa.

Durante a pausa, o Notegit ignora as ocorrências previstas para o período. Ao retomar a série, segue a programação a partir da próxima ocorrência, sem criar cartões nem enviar pedidos de confirmação referentes às datas que passaram.

### Encerramento de recorrências

Ao criar uma recorrência, a equipe escolhe quando a série termina.

- **Sem data de término** — a série continua até que alguém a encerre manualmente.
- **Em uma data específica** — a equipe define a data final da série.
- **Após um número de ocorrências** — a série termina quando o Notegit cria a quantidade de cartões definida pela equipe.

Cada cartão da série conta uma vez, no momento da criação. Datas puladas por pausa ou por pendências anteriores e pedidos de confirmação que não geram cartão ficam fora da contagem.

Por exemplo, se uma série mensal tem limite de 12 cartões e dois dos primeiros 12 meses passam sem criação, a contagem fica em 10 de 12. A série segue o calendário normal até criar os dois cartões restantes.

### Fuso horário das recorrências

Por padrão, cada recorrência segue o fuso horário do workspace. A equipe pode escolher outro fuso para uma recorrência específica sem alterar os demais agendamentos. O fuso da recorrência determina quando o Notegit cria o cartão ou envia o pedido de confirmação.

Quando o fuso da pessoa difere do fuso da recorrência, o Notegit exibe o horário local em destaque. A pessoa pode consultar o horário original e o fuso do agendamento em uma dica de contexto (tooltip) ou nos detalhes da tarefa. A conversão para o horário local mantém o agendamento original.

## Cartões e colaboração

### Checklists e subtarefas

A descrição do cartão aceita checklists interativos em Markdown. A equipe pode marcar e desmarcar os itens diretamente no cartão. O estado de cada item fica no próprio arquivo, com a sintaxe `- [ ]` ou `- [x]`.

Quando uma etapa precisa de acompanhamento próprio, a equipe pode criar uma subtarefa ou converter um item do checklist em subtarefa. Cada subtarefa tem um arquivo Markdown independente, vinculado ao cartão principal, com identificador, responsável, prioridade, prazo e status próprios.

### Progresso do cartão principal

O cartão mostra dois indicadores independentes. Cada um apresenta a contagem e o percentual, com um rótulo legível mesmo sem cor.

| Indicador | Exemplo | Como calcular |
| --- | --- | --- |
| Checklist | 3 de 5 · 60% | Itens marcados entre os itens do checklist do próprio cartão |
| Subtarefas | 1 de 3 · 33% | Subtarefas concluídas entre as subtarefas diretas abertas e concluídas |

Se um grupo estiver vazio, seu indicador fica oculto. O Notegit arredonda os percentuais para o inteiro mais próximo e evita combinar os dois grupos em uma média. A contagem mede etapas concluídas, sem estimar horas de trabalho.

- Ao converter um item em subtarefa, o Notegit substitui o item por uma referência à subtarefa na descrição. A etapa passa a contar somente no indicador de subtarefas.
- Subtarefas encerradas como **Cancelada**, **Duplicada** ou **Não planejada** continuam no histórico e ficam fora da conta. Ao reabrir uma subtarefa, ela volta a contar como aberta.
- Completar os dois indicadores mantém o cartão principal aberto. A conclusão segue as ações e automações de encerramento já definidas. O vínculo com uma subtarefa só bloqueia a conclusão se houver uma dependência explícita e a regra de bloqueio estiver ativa.

### Comentários e menções

Cada cartão reúne uma conversa em ordem cronológica. Os comentários aceitam Markdown, registram autoria e data e podem receber respostas. Uma edição aparece sinalizada. A descrição do cartão permanece separada da conversa.

Uma menção a uma conta com acesso ao workspace gera um aviso na central com link para o comentário. Mencionar alguém não altera responsáveis, colaboradores ou permissões. Os comentários não aparecem na página pública do Notegit. Em um repositório público, os arquivos da conversa continuam públicos no GitHub.

### Etiquetas e campos personalizados

Um cartão pode receber várias etiquetas. A equipe reutiliza as etiquetas do workspace e pode filtrar por elas. Cada etiqueta exibe seu nome além da cor.

Os campos personalizados pertencem ao quadro e podem ser de texto, número, data, seleção ou caixa de seleção. Ficam ocultos na página pública por padrão. Ao mover uma tarefa, o Notegit preserva valores sem campo correspondente no destino e permite consultá-los nos detalhes do cartão.

### Quadros configuráveis e cartões de tabela

**Direção definida pelo responsável em 20/12/2026.** Permitir que cada equipe escolha quais recursos aparecem no quadro e nos cartões. Atender também ao uso doméstico e escolar, com linguagem que faça sentido fora do desenvolvimento de software. Incluir cartões que contenham tabelas editáveis. Deixar de fora o acesso à câmera e à localização do aparelho. Preservar o uso normal da interface pelo navegador no celular.

**Exemplo proposto pelo responsável.** Uma casa pode ter um quadro de tarefas e outro de despesas. No de despesas, cada coluna do quadro representa um mês, a ação é **Adicionar tabela** e cada cartão reúne vários lançamentos. Por exemplo, a tabela Mercado de janeiro contém uma linha por compra. Mover o cartão para fevereiro levaria a tabela inteira. A visualização Lista atual mostra uma tarefa por linha e continua sendo útil no quadro de tarefas.

**Proposta substituída.** Veja a [decisão de 20/12/2026](#um-quadro-com-recursos-opcionais). Registro original da proposta em discussão. Começar com um tipo de cartão por quadro. Um modelo de despesas poderia sugerir descrição, valor, pagamento e totais. Esses campos seriam escolhas do modelo. Uma turma poderia usar uma tabela de materiais com item, quantidade e responsável. Ocultar um campo deve preservar os valores. Ainda falta decidir se tarefas e tabelas podem coexistir na mesma coluna, como configurar as tabelas de um quadro e como guardar os dados de forma portável.

**Estado à época.** A proposta ainda não está no app e não altera o [escopo do primeiro beta](#escopo-do-primeiro-beta). Antes de implementar, definir a etapa e o formato, respeitando as [regras de migração](#aprovação-de-mudanças-no-formato-dos-arquivos). Para validar o conceito, usar dados fictícios e conferir se uma edição altera apenas a tabela e os totais do mês correspondente.

### Um quadro com recursos opcionais

**Decisão do responsável em 20/12/2026.** Há um só caminho para criar um quadro, sem modelos prontos. Nas configurações, cada equipe escolhe os recursos e os campos. Tarefas e tabelas podem existir juntas, inclusive na mesma coluna. Para reaproveitar uma configuração, copiar um quadro existente com ou sem cartões. É a resposta à [proposta anterior](#quadros-configuráveis-e-cartões-de-tabela). O objetivo é poder usar tanto um quadro escolar simples quanto o fluxo de uma equipe de desenvolvimento.

**Implementação por delegação.** Começar com A fazer, Em andamento e Concluído, tarefas com descrição, responsável e prazo. Prioridade, etiqueta, tabelas e fluxo avançado são opcionais. O título e a coluna continuam essenciais. Manter ao menos um tipo disponível para criar. Desabilitar a criação de um tipo mantém seus cartões editáveis. Ocultar campos conserva seus valores e os retira das consultas da interface. Essa escolha pertence ao quadro e vale para todos os participantes. O acesso aos arquivos continua regido pelo repositório.

O fluxo avançado reúne referências, dependências, encerramento e [automações](#automações-padrão-de-cada-quadro). Desativá-lo pausa o processamento daquele quadro e preserva as regras. O histórico das encerradas permanece acessível. Um desenvolvedor pode criar as colunas de revisão e aprovação ou escolher destinos existentes. Tabelas ficam fora da numeração e dos PRs. Nas tarefas, a reserva de números segue a regra do workspace mesmo com a referência oculta.

Cada tabela define seus campos. Os totais opcionais usam um campo em reais por tabela e somam os cartões visíveis da coluna. Copiar mantém descrição, cor, opções, colunas na mesma ordem e regras. A cópia começa vazia por padrão. Com cartões, leva todos os ativos, inclusive valores ocultos, e gera identidades próprias. Encerramentos, dependências, colaboradores derivados de PRs, avisos e eventos processados pertencem às tarefas de origem. Ambos os quadros permanecem no mesmo workspace e sob as mesmas permissões.

**Compatibilidade e prova.** Usar [chaves opcionais no Markdown](FORMATO.md#recursos-do-quadro-e-cartões-de-tabela), sem converter arquivos existentes ao abrir. Preservar o comportamento anterior nos quadros sem configuração explícita. A [aprovação de migrações](#aprovação-de-mudanças-no-formato-dos-arquivos) continua em vigor. Consulte o [manual](docs/testes/quadros.md) e a [aula 38](docs/curso/38-quadros.md).

### Imagens, anexos e portabilidade

Arquivos adicionados a um cartão ficam no repositório do workspace e usam referências relativas no Markdown. Mover o cartão entre colunas preserva os vínculos. Antes de anexar um arquivo a um repositório público, a interface avisa que ele poderá ser consultado pelo GitHub, mesmo que o quadro não esteja publicado no Notegit.

### Importação do Trello e do Jira

A importação por arquivo começa por uma prévia. A equipe confere a correspondência entre listas ou status e colunas, revisa responsáveis e vê quais dados não puderam ser convertidos. A gravação só ocorre após confirmação. Ao repetir uma importação, o Notegit sinaliza possíveis duplicatas com base na origem e no identificador original.

## Dependências e encerramento

### Vínculos e dependências entre tarefas

Na primeira versão, uma tarefa pode depender de outra do mesmo quadro ou de qualquer outro quadro do mesmo workspace. Dependências entre workspaces diferentes ficam fora desta versão. Assim, cada workspace mantém suas dependências no próprio repositório Git.

Os cartões mostram o tipo de vínculo com cada tarefa associada. Por exemplo, se a integração do frontend (`FIN-323`) depende da API de pagamentos (`FIN-322`), os dois cartões mostram a mesma dependência em sentidos opostos.

| Indicador no cartão | Significado |
| --- | --- |
| Relacionada a | As tarefas compartilham contexto, sem exigir uma ordem de execução. |
| Bloqueada por | `FIN-323` depende de `FIN-322`. |
| Bloqueia | `FIN-322` precisa ser concluída para liberar `FIN-323`. |
| Duplicada de | O cartão aponta para a tarefa original. |

A regra **Impedir conclusão com dependências pendentes** vem desativada por padrão. Os indicadores aparecem mesmo com a regra desativada. Quando ativa, a regra bloqueia apenas o motivo **Concluída** enquanto houver pelo menos uma dependência pendente em **Bloqueada por**. Isso vale tanto para a conclusão manual quanto para a automática por merge, mesmo com o checkbox marcado.

A equipe pode encerrar a tarefa como **Cancelada**, **Duplicada** ou **Não planejada** sem concluir as dependências. Para marcar uma duplicata, é preciso indicar a tarefa original e garantir que a transferência dos vínculos não crie um ciclo.

### Prevenção de dependências circulares

Antes de criar, alterar ou transferir uma dependência, o Notegit verifica se alguma tarefa passaria a depender de si mesma, direta ou indiretamente. Se detectar um ciclo, impede a operação e mostra visualmente a sequência de tarefas que formaria o ciclo. A pessoa pode revisar e corrigir os vínculos na mesma tela antes de tentar novamente.

Essa validação também se aplica à transferência automática de dependências ao encerrar uma duplicata. Se a transferência criar um ciclo, o cartão permanece aberto e os vínculos originais são preservados até a correção.

### Dependência cancelada

Se a equipe cancelar a tarefa que bloqueia outra, o Notegit mantém a dependência pendente até que a equipe decida como resolver a situação. O cartão dependente exibe o aviso mesmo quando a regra de impedir a conclusão está desativada.

> **Dependência cancelada**
>
> A tarefa FIN-322 foi cancelada.

No cartão dependente (`FIN-323`), a equipe pode escolher uma das três ações.

- **Remover dependência** desfaz o vínculo com `FIN-322` e preserva as demais dependências.
- **Substituir dependência** permite escolher outra tarefa no lugar de `FIN-322`.
- **Cancelar esta tarefa** permite cancelar `FIN-323` diretamente pelo aviso, sem remover a dependência de `FIN-322`.

### Motivos de encerramento

Na primeira versão, todos os quadros usam os mesmos quatro motivos predefinidos. Ao encerrar uma tarefa manualmente, a pessoa escolhe um deles.

| Motivo | Quando usar |
| --- | --- |
| Concluída | A equipe terminou o trabalho previsto. |
| Cancelada | A equipe desistiu de uma tarefa que havia planejado. |
| Duplicada | Outro cartão já representa a mesma tarefa. |
| Não planejada | A equipe avaliou a solicitação e decidiu não incluí-la no planejamento. |

Quando o merge de um PR encerra automaticamente uma tarefa, o Notegit registra o motivo **Concluída**. A primeira versão não oferece motivos personalizados.

### Vínculo obrigatório para tarefas duplicadas

Ao escolher o motivo **Duplicada**, a pessoa precisa selecionar a tarefa original antes de confirmar o encerramento. O Notegit registra o vínculo entre os cartões. Quem tem acesso a ambos pode abrir a tarefa original a partir do cartão encerrado.

Por exemplo, ao encerrar `FIN-355` como duplicada de `FIN-322`, o Notegit mantém o vínculo com `FIN-322` para que a equipe possa acompanhar o andamento da solicitação original.

### Transferência de dependências para a tarefa original

Quando uma tarefa é encerrada como **Duplicada**, o Notegit atualiza automaticamente os cartões que dependiam dela. Em cada cartão, o vínculo **Bloqueada por** passa a apontar para a tarefa original. O histórico registra a substituição, com os identificadores da duplicata e da original.

Por exemplo, se `FIN-323` depende de `FIN-322` e a equipe encerra `FIN-322` como duplicada de `FIN-300`, o cartão `FIN-323` passa a depender de `FIN-300`.

### Duplicata pública com tarefa original não publicada

Se o quadro da tarefa original não estiver publicado no Notegit, a página pública da duplicata exibe uma mensagem no lugar do link. O aviso omite o identificador, o título, o nome do quadro e os demais dados da tarefa original.

> **Tarefa duplicada**
>
> Esta solicitação já está sendo acompanhada em outra tarefa, sem página pública no Notegit.

### Consulta de tarefas encerradas

O menu de cada quadro dá acesso à seção **Encerradas**, que reúne as tarefas encerradas daquele quadro. Essas tarefas também aparecem na busca global do Notegit. A equipe pode pesquisar por identificador, título, responsável e período de encerramento.

Por exemplo, ao buscar `FIN-322`, a pessoa pode abrir o cartão encerrado para consultá-lo, reabrir a tarefa ou criar uma tarefa relacionada.

### Retomada de tarefas encerradas

Ao consultar uma tarefa encerrada, a pessoa pode escolher entre duas ações.

- **Reabrir tarefa** restaura o arquivo Markdown do cartão original a partir do histórico do Git. O cartão volta ao quadro com o mesmo identificador.
- **Criar tarefa relacionada** cria um cartão com um novo identificador e um vínculo com a tarefa original, que permanece encerrada.

Por exemplo, se faltou parte da entrega de `FIN-322`, a equipe pode reabrir `FIN-322`. Se o cliente pediu uma melhoria depois da entrega, a equipe pode criar uma nova tarefa vinculada a `FIN-322`.

### Reversão de uma entrega de código

**Decidida em 17/12/2026 pelo assistente, por delegação. Reabertura manual validada em 19/12/2026.** No beta, desfazer o código de um merge não reabre automaticamente as tarefas encerradas. Uma reversão pode ser parcial ou temporária e a entrega original pode reunir trabalhos de equipes diferentes. A equipe decide quais cartões retomar pela ação [Reabrir tarefa](#retomada-de-tarefas-encerradas), com escrita no workspace.

Por exemplo, se o merge concluiu `FIN-322` e `FIN-323` e só a primeira precisa de correção, a equipe reabre `FIN-322` com seu número original. A segunda continua encerrada. Reprocessar o merge original não volta a fechar a primeira. O reconhecimento automático de reversões fica para [avaliação futura](BETA.md#possibilidades-sem-compromisso-de-entrega).

**Ensaio autorizado em 19/12/2026.** O responsável autorizou dois PRs no par privado fictício, duas tarefas, a reabertura de uma delas, o reenvio e a limpeza. A exceção de OpenTunnel valeu apenas para essa execução, com chave TLS local e domínio e metadados sob controle do provedor. A App de código recebeu apenas eventos de PR, sem ampliação de permissões nem convites.

Por delegação, usamos o [mesmo quadro para as duas tarefas](docs/testes/reversao.md), o que permite conferir a seleção independente de destino em cada registro. O PR inverso desfez apenas o arquivo de treino e não incluiu referências de tarefas. O [resultado](MANUTENCAO.md#teste-de-reversão-de-uma-entrega) preserva a decisão inicial. Não há reconhecimento automático de reversões, migração ou alteração no contrato dos dados.

### Coluna de destino na reabertura

Cada quadro tem uma coluna padrão de reabertura que a equipe pode configurar. Ao escolher **Reabrir tarefa**, a pessoa vê essa coluna pré-selecionada e pode escolher outra do mesmo quadro antes de confirmar. A escolha vale apenas para aquela reabertura e mantém o padrão do quadro para as próximas.

## Continuidade dos dados

O repositório do workspace guarda os dados necessários para reconstruir os quadros, incluindo cartões, vínculos, comentários, modelos e configurações compartilhadas. Cada coluna continua sendo uma pasta e cada cartão, um arquivo Markdown. Mover ou renomear um cartão preserva seu identificador. A leitura e a gravação preservam campos de metadados desconhecidos para permitir o uso de outros editores.

Se duas pessoas editarem o mesmo cartão, o Notegit preserva o rascunho local durante a edição. Quando as alterações forem incompatíveis, a interface mostra a versão salva e o rascunho para que a pessoa possa conciliá-los antes de gravar. Para [recuperar um rascunho depois de fechar a aba](#recuperação-de-rascunhos-neste-dispositivo), a pessoa precisa ativar a opção no dispositivo. Uma importação ou migração deve preservar os dados de origem.

## Como vamos trabalhar

### Planejamento e autonomia

Em 17/12/2026, o responsável pelo produto definiu que, durante a etapa de planejamento, as decisões ficam na documentação. As mudanças no código ficam para depois da conversa.

**Início da implementação em 17/12/2026.** O responsável autorizou o desenvolvimento na [ordem do beta](BETA.md#ordem-de-implementação), mantendo a documentação como parte de cada entrega. Também escolheu C# com ASP.NET Core, monorepo e Docker para dispensar instalações locais de Node e .NET. O [ADR 0002](docs/decisoes/0002-monorepo-dotnet.md) registra as escolhas técnicas por delegação, a passagem do servidor TypeScript para C# e as limitações atuais.

**Orientação inicial de 17/12/2026.** O responsável delegou as escolhas de rotina e reservou para si decisões críticas sobre controle dos dados, privacidade, custos recorrentes, escopo central e ações difíceis de reverter.

**Orientação atualizada pelo responsável em 17/12/2026.** O assistente continua decidindo e registrando por delegação sempre que os princípios do produto, as decisões anteriores e as evidências permitirem escolher. Um assunto importante pode ter resposta clara. Por exemplo, preservar o acesso definido pelo titular já orienta a [associação de tarefas privadas](#quem-pode-associar-uma-tarefa-privada-a-um-pr).

Só cabe consultar o responsável quando faltar uma escolha ou autorização que dependa dele, como aceitar um gasto acima do [teto do beta](#orçamento-de-infraestrutura-do-beta), permitir nova exposição de dados ou resolver um conflito entre compromissos centrais. Nesse caso, apresentar uma questão de cada vez, a recomendação e as consequências. Dúvidas que dependem de testes ficam nos roteiros de validação. A delegação mantém a fase de planejamento e as [instruções de documentação para agentes](AGENTS.md#como-decidir-e-preservar-o-histórico).

Em 17/12/2026, o responsável escolheu permitir [modelos fixos ou dinâmicos nas recorrências](#versão-do-modelo-nas-recorrências) e [checklists com conversão em subtarefas](#checklists-e-subtarefas). Por delegação, o assistente definiu os [indicadores de progresso](#progresso-do-cartão-principal), comentários, etiquetas, campos personalizados, anexos, importação e [continuidade dos dados](#continuidade-dos-dados). Essas escolhas de produto aguardam implementação.

### Documentação permanente

Decisão do responsável pelo produto em 17/12/2026. Quem mantém o Notegit, inclusive agentes, deve documentar as mudanças durante toda a vida do projeto, mesmo depois do lançamento. O objetivo é permitir que novos mantenedores entendam as escolhas e operem o sistema sem precisar recuperar conversas antigas.

Cada mudança deve atualizar os documentos afetados na mesma entrega. Ao rever uma decisão, preserve a justificativa original, indique a substituição e vincule a nova decisão, com data, motivo e impacto. Preserve também exemplos, limitações, instruções de operação e recuperação. O [guia de manutenção](MANUTENCAO.md#como-manter-a-documentação) detalha o processo e o [AGENTS.md](AGENTS.md) o comunica aos agentes do repositório.

Em 17/12/2026, o responsável definiu também que a documentação deve servir ao seu estudo do domínio, aos agentes de IA, à manutenção de longo prazo e à criação de um curso do zero à produção. Por delegação, adotamos a [estratégia de documentação](docs/decisoes/0001-documentacao.md). O [índice por objetivo](docs/README.md) orienta a leitura. Para cada conceito importante, preserve o problema que o motivou, um exemplo e uma forma de verificar o aprendizado. O material de ensino acompanha o estágio real do produto e a [decisão sobre publicação](#código-privado-e-documentação-pública-dos-dados).

**Orientação permanente do responsável pelo produto em 18/12/2026.** Automatizar o que puder ser reproduzido, inclusive na interface. Cada teste que ainda depender de uma pessoa ou agente precisa de um [manual executável](docs/testes/README.md) com resultado observável e recuperação. A regra vale também para manutenção e correções.

**Aplicação por delegação em 18/12/2026.** Para que cada execução possa testar o navegador sem gravar em uma conta, usamos Chromium com Playwright em [ambiente isolado](compose.ui.yaml), com servidor do front compilado e API simulada. As dependências de teste têm versões próprias. A suíte C# continua verificando as regras do servidor. No [ensaio externo autorizado](docs/testes/escrita-individual.md), um verificador independente consulta o GitHub em modo de leitura e compara as árvores após cada ação. As confirmações na conta real continuam fora da rotina automatizada.

## Hospedagem e operação

### Serviço hospedado pelo Notegit

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementação pendente.** Para a primeira versão, foi escolhida a **opção A**. O Notegit hospedará e operará o site e o servidor. O projeto assume a disponibilidade do serviço e os custos de infraestrutura. A instalação do servidor pelo cliente fica fora da primeira versão.

O objetivo é permitir que qualquer pessoa ou empresa comece pelo navegador, sem administrar um servidor ou criar sua própria GitHub App. O serviço poderá receber eventos do GitHub e executar recorrências mesmo com o navegador fechado.

- **O Notegit** registra e mantém [duas GitHub Apps com permissões separadas](#duas-github-apps-com-permissões-separadas). Seu servidor processa os dados autorizados, inclusive os de repositórios privados.
- **Quem administra a conta pessoal ou organização** instala a integração dos workspaces e, se quiser automações, a integração dos projetos. Cada workspace continua em um repositório dedicado sob o controle do titular.
- **Cada participante** entra no site com sua conta do GitHub. O Notegit respeita as permissões individuais no workspace. A instalação da integração pela organização não concede acesso a todos os participantes.

O [protótipo atual](MANUTENCAO.md#o-que-funciona-hoje) ainda usa uma chave compartilhada e um repositório por instância. A configuração da GitHub App privada no [roteiro de teste](README.md#conectar-um-repositório-privado-do-github) serve ao desenvolvimento local.

#### Alternativas consideradas

| Opção | Consequência |
| --- | --- |
| A. Site operado pelo Notegit | A pessoa acessa pelo navegador sem instalar o sistema. O projeto assume os custos e a operação do serviço, cujo servidor processa os dados autorizados, inclusive de repositórios privados. |
| B. Instalação própria | Cada pessoa ou empresa mantém o serviço no ambiente que escolher e assume sua configuração, disponibilidade e atualizações. |
| C. Ambos desde o lançamento | A pessoa escolhe onde executar o sistema. O projeto precisa manter e testar os dois modos desde a primeira versão. |

#### Hospedagem e cotas da API do GitHub

Esclarecimento de 17/12/2026 para avaliar as opções. A hospedagem define quem fornece processamento, memória e tráfego do servidor. Em A, o Notegit arca com esses recursos. Em B, cada operador mantém sua própria infraestrutura.

O [protótipo](back/src/UaiTatu.Infrastructure/GitHubRepository.cs) lê e grava os dados com o token da instalação da GitHub App. Com essa autenticação, o GitHub contabiliza o limite primário por instalação. Se duas organizações instalarem a mesma integração, cada uma terá sua própria cota, mesmo com um site compartilhado. Cinco workspaces atendidos pela mesma instalação compartilham a cota dela. Mudar apenas o servidor mantém essa contabilidade.

Chamadas com token de usuário consomem a cota desse usuário. Para estimar capacidade, considere separadamente [requisições REST](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api), [pontos GraphQL](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api) e limites secundários. Uma ação na interface pode gerar várias chamadas.

### Cache temporário dos cartões

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementação parcial no protótipo.** Foi escolhida a **opção B**. O repositório do workspace continua sendo a fonte oficial dos dados. Depois de atender uma solicitação ou processar um evento, o servidor pode manter títulos, descrições e comentários apenas em memória, por poucos minutos. Assim, consultas próximas reutilizam dados sem criar uma segunda cópia permanente no Notegit.

O conteúdo dos cartões fica fora de bancos de dados, índices persistentes de busca, logs e backups do serviço. Registros técnicos de sessões e automações são tratados separadamente e também devem omitir esse conteúdo. O histórico continua disponível no Git do titular.

#### Regras de funcionamento

- O prazo conta a partir da leitura no GitHub. Consultar o cache não prolonga a validade da cópia. Ao expirar, o servidor descarta a entrada e volta à origem quando necessário.
- O servidor separa os dados por instalação, repositório e revisão. Uma gravação ou mudança de revisão invalida a versão anterior para consultas ao estado atual.
- Antes de exibir conteúdo, inclusive na busca, o serviço verifica a permissão vigente ou as regras de publicação da página pública. Quem perdeu acesso a um workspace privado deixa de receber seus dados mesmo que ainda estejam em memória. Se a autorização não puder ser confirmada, o conteúdo privado permanece indisponível.
- Ao desconectar um repositório ou remover a instalação, o serviço descarta as entradas correspondentes. O cache não serve para recuperar um repositório perdido.

Essas regras orientam a implementação. O [guia de manutenção](MANUTENCAO.md#cache-do-github-no-protótipo) registra as diferenças em relação ao código atual.

**Aplicação no Kanban individual em 19/12/2026 por delegação.** Escolhemos duas restrições adicionais para evitar que uma sessão herde a cópia de outra e limitar a pressão na memória da instância. Cada entrada pertence a uma sessão e conta específicas, incluindo a versão da conexão, a identidade do destino, a branch e a revisão. O prazo absoluto de dois minutos começa antes de buscar a árvore. O primeiro orçamento local é de 64 entradas e 16 MiB estimados por processo, com descarte das mais antigas. São parâmetros de engenharia para [medir em laboratório](docs/testes/leituras-repetidas.md), sem efeito sobre vagas ou tamanho do workspace.

Os comandos, a migração, o backup, a ativação e as automações permanecem independentes dessa cópia. O servidor volta ao GitHub para verificar permissões e consultar o histórico. Uma falha de autorização ou revisão divergente impede a entrega da leitura. A remoção externa é detectada ao consultar o GitHub. A cópia de uma sessão sem atividade vence pelo temporizador. Reiniciar a API esvazia o cache. Não há migração de dados.

#### Opções de retenção consideradas

| Opção | Efeito para quem usa o Notegit |
| --- | --- |
| A. Descartar o conteúdo após cada operação | O servidor volta a consultar o GitHub sempre que precisar do conteúdo. Isso pode tornar a busca em vários quadros mais lenta. |
| B. Manter uma cópia temporária apenas em memória | Consultas próximas podem reutilizar os dados por poucos minutos. A cópia expira e não é gravada em banco, logs ou backups do serviço. |
| C. Manter um índice persistente para busca | O serviço guarda dados pesquisáveis entre reinicializações. Isso pode acelerar buscas em históricos extensos e exige regras de atualização e exclusão dos dados retidos. |

### Backup do workspace pelo site

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementada no modo individual em 18/12/2026.** Foi escolhida a **opção B**. Na primeira versão, [quem administra o repositório de dados](#quem-pode-baixar-o-backup-pelo-site) poderá baixar pelo site uma cópia do workspace com o histórico completo do Git. O download será manual. O backup agendado em um serviço externo fica para avaliação futura.

O objetivo é permitir que a equipe recupere o trabalho mesmo se perder acesso à conta ou ao repositório de origem. A administração poderá fazer a cópia sem operar o Git pela linha de comando nem autorizar outro serviço. Para se proteger, a equipe precisa guardar o arquivo em um local que continue acessível se perder a conta do GitHub e repetir o download periodicamente. A recuperação alcança a revisão do último backup guardado.

#### Alcance e recuperação

- O download abrange o repositório de dados inteiro, inclusive quadros não publicados, anexos versionados e versões antigas de cartões encerrados. Os repositórios de código vinculados ficam fora da cópia.
- O servidor confirma que a pessoa administra o repositório de dados antes de gerar a cópia e novamente antes de entregar o arquivo. Se não puder confirmar a permissão, bloqueia a operação e descarta os arquivos temporários. A interface avisa que o histórico pode conter dados removidos da versão atual.
- O titular recebe o arquivo com a identificação da revisão exportada. O Notegit não mantém uma cópia permanente do backup no servidor, em conformidade com a [decisão de retenção](#cache-temporário-dos-cartões).
- A cópia deve permitir reconstruir o repositório sem acesso à origem. Depois de restaurar o histórico em outro repositório, o titular pode [conectá-lo como workspace existente](#configuração-do-repositório-do-workspace). O [guia de manutenção](MANUTENCAO.md#validação-do-download-planejado) descreve como verificar a recuperação.

**Escolha técnica por delegação em 18/12/2026.** O [Git bundle](https://git-scm.com/docs/git-bundle) com todas as referências anunciadas conserva o histórico alcançável em um arquivo que o Git consegue clonar sem rede. Um ZIP da árvore atual perderia versões anteriores. A revisão no nome é a da branch padrão aberta. As demais referências são as do espelho obtido na solicitação. O servidor restaura a cópia em espaço temporário e compara as referências antes da entrega. Não há endereço reutilizável para buscar o arquivo.

Para limitar o consumo no ambiente de desenvolvimento, cada processo da API prepara uma cópia por vez, dentro do prazo de 45 segundos da operação individual. O arquivo final pode ter até 32 MiB. O [Compose de login](compose.login.yaml) reserva um limite de 128 MiB em memória para a área temporária. Se faltar espaço ou prazo, a operação falha sem entregar parte do histórico. O [espelho pelo Git](FORMATO.md#como-guardar-uma-cópia-com-o-histórico) continua disponível. A capacidade da hospedagem ainda precisa de medição. A escolha preserva a [restauração manual](#restauração-do-backup-no-primeiro-beta) e dispensa armazenamento permanente e permissões novas.

#### Quem pode baixar o backup pelo site

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A. Implementada no modo individual em 18/12/2026.** Somente quem administra o repositório de dados pode solicitar e baixar o backup pelo UaiTatu. A regra vale para repositórios privados e públicos, inclusive quando a branch está em [modo somente leitura](#gravação-direta-na-branch-do-workspace). Isso concentra a exportação na administração e limita o processamento de cópias completas durante o [beta com orçamento restrito](#orçamento-de-infraestrutura-do-beta).

Por exemplo, Ana tem leitura de todo o repositório de dados. Mesmo que receba escrita para editar cartões ou administre um projeto de código vinculado, ela continua sem acesso ao botão **Baixar backup** pelo site enquanto não administrar o repositório de dados. Um link público para um quadro ou cartão também não autoriza o download.

A escolha vale apenas para o download pelo UaiTatu. Quem tem [leitura no GitHub](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization) pode [clonar o repositório com o histórico](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository) conforme as regras da conta. O [guia de cópia independente](FORMATO.md#como-guardar-uma-cópia-com-o-histórico) continua disponível.

**Validação por delegação em 18/12/2026.** Com autorização específica do responsável para conceder administração temporária no laboratório, separamos a retirada desse papel da perda de leitura. A [prova real](MANUTENCAO.md#revogação-administrativa-durante-o-backup) usa uma pausa na cópia descartável do contêiner para confirmar a alteração antes da segunda consulta. Mantivemos a autorização, o prazo e o formato do backup. O ensaio não recolhe arquivos já entregues.

##### Alternativas de acesso ao download

| Opção | Consequência no primeiro beta |
| --- | --- |
| A. Apenas quem administra o repositório de dados | A administração controla quem solicita a exportação pelo site. Se estiver indisponível, os demais participantes precisam recorrer ao Git para fazer a própria cópia. |
| B. Qualquer participante com leitura do repositório completo | Integrantes autorizados podem guardar uma cópia sem depender de um administrador nem usar o terminal. Mais pessoas podem solicitar ao serviço a preparação de um arquivo potencialmente grande. |

#### Alternativas de backup consideradas

| Opção | Consequência |
| --- | --- |
| A. Guia de backup e restauração | O titular usa ferramentas Git seguindo o [guia de manutenção](MANUTENCAO.md#cópia-e-recuperação). Exige familiaridade com Git. |
| B. Download pelo site | Uma pessoa autorizada baixa o workspace com o histórico e guarda o arquivo em local independente. Precisa repetir o download para atualizar a cópia. |
| C. Download e backup agendado | Além do download, a equipe configura um destino externo sob seu controle. O serviço precisa de autorização para enviar as cópias e deve avisar sobre falhas. |

#### Restauração do backup no primeiro beta

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A, restauração manual com Git.** O [download pelo site](#quem-pode-baixar-o-backup-pelo-site) está disponível no modo individual. A recuperação usa o [guia independente do UaiTatu](FORMATO.md#como-enviar-o-histórico-a-um-novo-repositório). Assim a equipe pode recuperar os dados mesmo que o serviço esteja fora do ar. A equipe pode precisar de ajuda com o terminal, mas o servidor dispensa o recebimento e o processamento de backups para restauração.

Por exemplo, uma empresa perdeu o acesso à conta original do GitHub e guardou a última cópia do workspace. A equipe preserva essa cópia, confere o histórico localmente e envia os dados pelo Git a um repositório vazio criado no [fluxo guiado](#permissão-para-criar-repositórios-no-beta). Se o destino já tiver dados, a equipe interrompe o envio. A recuperação pelo Git independe da fila. Após a [liberação de uma nova vaga para o destino](#vaga-do-beta-após-perda-de-acesso-à-origem), quem administra o novo repositório escolhe **Conectar repositório existente** e confirma a [primeira ativação](#quem-pode-ativar-um-workspace).

A autorização de automações vale para o [par de repositórios aprovado](#quem-autoriza-o-vínculo-com-um-projeto-de-código). Os arquivos recuperados preservam a informação dos vínculos, mas um repositório novo precisa da aprovação correspondente. A restauração pelo navegador fica para [avaliação posterior](BETA.md#o-que-fica-para-depois). O [ensaio local](MANUTENCAO.md#ensaio-de-restauração-em-outro-repositório) cobre a transferência com Git. O [ensaio de 18/12/2026](MANUTENCAO.md#restauração-e-reconexão-no-github) confirmou a transferência e a reconexão pelo fluxo de ativação existente, com criação manual do destino. O [guia](#permissão-para-criar-repositórios-no-beta) foi implementado depois desse ensaio. As aprovações das automações continuam pendentes.

**Escolha técnica por delegação em 18/12/2026.** Para demonstrar a recuperação sem depender do acesso à origem, o verificador compara o arquivo guardado com um espelho novo do destino. Confere integridade, branch padrão e nomes e identificadores de todas as branches e tags. Arquivos atuais iguais podem esconder revisões antigas ausentes. O primeiro ensaio real conservou as referências originais da cópia. O teste com provedor simulado demonstrou a escrita específica do destino. Em um [segundo ensaio autorizado](MANUTENCAO.md#escrita-no-workspace-restaurado), a conta titular criou um cartão no destino. A partir dessa gravação, o critério de preservação passa a ser o histórico inicial intacto com a única adição esperada na cópia.

##### Alternativas de restauração consideradas

| Opção | Consequência |
| --- | --- |
| A. Restaurar com Git seguindo o guia e reconectar pelo UaiTatu | A equipe recupera e confere o histórico localmente, envia os dados ao novo repositório e o conecta como workspace existente. O guia precisa cobrir o envio ao destino. A equipe pode precisar de ajuda com o terminal. |
| B. Oferecer também a restauração pelo site | A administração seleciona o arquivo e confirma o repositório vazio no UaiTatu. O fluxo facilita a recuperação para quem não usa Git, mas exige validar o arquivo, o destino, a preservação do histórico e o custo de processamento antes da abertura do beta. |

### Beta gratuito com limites de uso

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementação pendente.** Foi escolhida a **opção A**. O Notegit será gratuito para pessoas e empresas durante o beta. O projeto operará a [hospedagem](#serviço-hospedado-pelo-notegit) com o [teto de R$ 0 por mês](#orçamento-de-infraestrutura-do-beta). A primeira versão terá limites de uso e ficará sem cobrança ou assinatura.

O objetivo é validar o produto e medir o custo por workspace ativo antes de decidir se haverá planos pagos ou gratuidade permanente. O titular continua com seu repositório e histórico independentemente do modelo comercial futuro.

#### Orientações para o beta

Os limites serão definidos a partir do orçamento e do consumo observado. A interface deve informar qual limite foi atingido, o que fica temporariamente indisponível e quando a pessoa poderá tentar novamente. Atingir um limite não gera cobrança automática nem remove dados do repositório. Para acompanhar o consumo, use métricas agregadas de operação e respeite as [regras de retenção](#cache-temporário-dos-cartões).

#### Alternativas de financiamento consideradas

| Opção | Consequência |
| --- | --- |
| A. Beta gratuito com limites de uso | O projeto cobre os custos iniciais e mede o consumo antes de definir preços. É preciso limitar o uso para respeitar o orçamento disponível. |
| B. Plano gratuito e plano pago desde o lançamento | Pessoas e empresas podem começar sem pagar. A equipe precisa definir os limites de cada plano e implementar a cobrança antes de lançar. |
| C. Assinatura após um período de teste | O uso contínuo do site exige pagamento. A cobrança precisa estar pronta no lançamento e pode reduzir a adesão inicial. |

### Orçamento de infraestrutura do beta

**Substituída em parte em 19/12/2026** pela [escolha da Hostinger KVM 2](#escolha-da-hostinger-kvm-2). O teto de custo zero deixa de ser requisito para escolher a plataforma. Preservamos a medição antes de abrir vagas e o controle de consumo.

**Decidida em 17/12/2026 pelo responsável pelo produto. Viabilidade técnica pendente de validação.** Foi escolhida a **opção A**. O teto de gastos com infraestrutura durante o beta é de **R$ 0 por mês**. O projeto usará recursos gratuitos ou já disponíveis sem custo adicional. O objetivo é testar o produto e medir o consumo real antes de assumir despesas recorrentes.

O teto abrange o site, o servidor, o tráfego e o processamento em segundo plano. O serviço deve operar sem cobrança automática por excedentes. Se a capacidade disponível se tornar insuficiente, a equipe deve limitar a entrada de novos workspaces e priorizar os já ativos. Qualquer gasto exige uma nova decisão do responsável pelo produto.

Antes da abertura do beta, a equipe precisa [validar a capacidade disponível](MANUTENCAO.md#validação-da-infraestrutura-do-beta), inclusive o processamento de eventos do GitHub com o navegador fechado. A verificação de recorrências, inicialmente prevista para a abertura, passa para a etapa em que esse recurso for liberado, conforme o [escopo do primeiro beta](#escopo-do-primeiro-beta). Ainda não há provedor escolhido nem quantidade de workspaces validada.

**Aplicação por delegação em 19/12/2026.** A [revisão da etapa 4](docs/operacao/primeiro-grupo.md) mantém a entrada pública pausada. O custo por leitura variou com a quantidade de conteúdos distintos no ensaio do GitHub simulado. O Git local não mede a franquia da pessoa, o tráfego remoto ou a permanência do servidor. A análise de planos gratuitos é uma triagem. Faltam recuperação no ambiente escolhido e comprovação do teto sem créditos temporários. Para respeitar as restrições do provedor, a [operação individual orienta a espera](MANUTENCAO.md#limite-de-consultas-do-github) e o consumidor espaça as tentativas. Essa escolha mantém o orçamento, a ordem da fila e as permissões vigentes.

#### Hospedagem privada para medir a etapa 4

A [decisão vigente](#escolha-do-railway) mantém o ensaio local e a portabilidade.

**Substituída em parte** pelo [adiamento da implantação externa](#adiamento-da-implantação-externa). A prioridade de testar a Oracle agora deixou de valer. O laboratório local continua disponível.

**Decidida por delegação em 19/12/2026.** Investigar primeiro uma VM ARM64 Oracle Cloud Always Free, na [configuração e nos limites examinados](docs/operacao/primeiro-grupo.md#hospedagem-examinada-em-19122026). O conjunto permite avaliar a API, o front e discos persistentes na mesma máquina. A escassez regional, a possível retomada por ociosidade e a falta de redundância impedem assumir continuidade. A escolha vale para ensaio privado, sem contratação, compra de domínio, migração de dados, publicação ou ampliação de acesso. Se a conta, os recursos em uso ou a região não permitirem custo máximo zero, interromper antes da criação. Avaliar outra opção dentro do orçamento.

Separar o [ensaio HTTPS sem credenciais reais](docs/testes/hospedagem.md) da leitura no laboratório privado do GitHub. Manter uma única instância, porta local, entrada pausada e comandos individuais bloqueados no perfil de medição. Os contadores opcionais retêm agregados sem conteúdo ou identidade. Saldos incompatíveis ficam desconhecidos. O titular autorizou o retorno temporário da App de desenvolvimento para a rodada local e sua remoção ao final. A [prova](MANUTENCAO.md#hospedagem-privada-e-cotas-reais) não altera o formato dos dados nem a autorização normal por operação.

#### Mudança de servidor do UaiTatu

A [decisão vigente](#escolha-do-railway) mantém o ensaio local e a portabilidade.

**Substituída em parte** pelo [adiamento da implantação externa](#adiamento-da-implantação-externa). A etapa de hospedagem gratuita deixou de ser necessária. A portabilidade permanece como requisito.

**Direção definida pelo responsável em 19/12/2026.** O UaiTatu precisa ser fácil de transportar. Usar hospedagem gratuita na fase inicial e planejar uma VPS da Hostinger quando houver orçamento. A data é aberta. O plano futuro não autoriza contratar serviços, migrar dados ou assumir despesas. Mantemos o [teto de R$ 0](#orçamento-de-infraestrutura-do-beta) e a [primeira candidata gratuita](#hospedagem-privada-para-medir-a-etapa-4). O projeto continua responsável pela operação centralizada.

**Aplicação por delegação.** Preservar a implantação Linux com Docker Compose e o armazenamento independente dos serviços proprietários do provedor. Recompilar a mesma revisão para a arquitetura de destino, manter os repositórios e as Apps e transferir o cadastro e o diário do mesmo instante com os escritores parados. Guardar cópia cifrada recuperável fora da máquina e credenciais separadas. Preferir endereço estável sob controle da equipe para o login, os eventos e os links de PR. A mudança admite janela de manutenção e novo login. A [prova local](MANUTENCAO.md#ensaio-de-mudança-de-servidor) cobre o transporte dos arquivos e a retomada simulada. A recuperação externa e a troca entre provedores continuam pendentes.

#### Adiamento da implantação externa

**Substituída em 19/12/2026** pela [escolha da Hostinger KVM 2](#escolha-da-hostinger-kvm-2).

**Decidido pelo responsável em 19/12/2026.** Adiar o deploy até que o responsável esteja trabalhando e confirme a retomada. A decisão substitui a [prioridade da Oracle](#hospedagem-privada-para-medir-a-etapa-4) e a [passagem por uma hospedagem gratuita](#mudança-de-servidor-do-uaitatu). Evita assumir despesas ou adaptar o serviço a um provedor temporário. O desenvolvimento e os ensaios locais podem continuar com Docker Compose. A entrada pública segue pausada.

Não há implantação externa a migrar. Na retomada, reavaliar a VPS da Hostinger, o orçamento e as [condições do primeiro grupo](docs/operacao/primeiro-grupo.md). O teto atual de R$ 0 permanece até nova decisão. A retomada exige confirmação antes de contratar ou publicar.

#### Escolha da Hostinger KVM 2

**Substituída em 22/12/2026** pela [escolha do Railway](#escolha-do-railway). Os ensaios de produção em Docker continuam úteis como provas locais.

**Decisão do responsável em 19/12/2026.** Usar exclusivamente a VPS Hostinger KVM 2 para hospedar o UaiTatu. O responsável adotou esse plano como padrão para seus projetos. A escolha substitui o [adiamento](#adiamento-da-implantação-externa), a [prioridade da Oracle](#hospedagem-privada-para-medir-a-etapa-4) e a exigência de [custo máximo zero](#orçamento-de-infraestrutura-do-beta) na seleção. Mantemos a [portabilidade](#mudança-de-servidor-do-uaitatu) para conseguir recuperar o serviço em outra máquina. A contratação, a região e a data de publicação ainda não foram confirmadas.

**Aplicação por delegação.** Preparar a [primeira instalação na VPS](docs/testes/vps.md#primeira-instalação-na-vps) com as duas imagens Linux de produção e o [Docker Compose](compose.vps.yaml). Só o Caddy publica portas. A API consulta entregas do GitHub com o navegador fechado. Os quadros continuam no GitHub. O PostgreSQL interno guarda a fila, os vínculos, o diário e as pausas por cota. Uma troca de processo pode exigir novo login, pois as sessões e os tokens ficam na memória. O desenvolvimento local continua independente.

**Consequências.** Não há instalação externa a migrar. A escolha não autoriza contratar em nome do titular, publicar, transferir credenciais ou liberar vagas. Confirmar os custos, inclusive renovação e cópias externas. Uma máquina sozinha pode falhar. Antes de abrir o [primeiro grupo](docs/operacao/primeiro-grupo.md), medir a capacidade e testar a [restauração isolada](docs/testes/vps.md#recuperar-em-outra-vps) com a origem indisponível. A [prova local](MANUTENCAO.md#hospedagem-na-vps) não mede a capacidade contratada.

#### Escolha do Railway

**Decisão do responsável em 22/12/2026.** Adotar o Railway para hospedar o UaiTatu e deixar de administrar uma VPS. Esta escolha substitui a [Hostinger KVM 2](#escolha-da-hostinger-kvm-2). Mantemos a portabilidade dos dados, a separação dos repositórios e a recuperação independente do provedor.

**Avaliação inicial.** A [revisão do código](MANUTENCAO.md#prontidão-para-o-railway) identificou dependências do Compose da VPS. A instalação de produção da VPS não chegou a ser publicada. Não há migração externa em curso. A escolha do destino não altera o orçamento do GitHub Actions, nem autoriza gastos, transferência de credenciais, publicação ou abertura do beta.

**Implementação por delegação em 22/12/2026.** O responsável pediu a preparação e o envio do código sem implantação. Adotamos dois serviços Docker e um PostgreSQL dedicado. Só o front poderá receber tráfego público. Manteremos uma API ativa continuamente para o consumidor e as sessões em memória, com uma réplica até validar outro arranjo. A API usa variáveis protegidas, host privado, TLS e papel restrito no banco. A separação evita entregar as chaves ao front. Os dados do usuário continuam no GitHub. Após reiniciar a API, pode ser preciso entrar novamente.

A [prova local e o roteiro de retorno](docs/testes/railway.md) preservam a alternativa em Docker. Uma cópia cifrada do estado operacional deve poder ser recuperada fora do provedor. Custos, domínio, transferência de credenciais, eventos reais e abertura de vagas continuam sujeitos à validação e autorização. O [Actions](docs/operacao/github-actions.md) continua dedicado à verificação.

**Saúde dos serviços em 24/12/2026.** A pedido do responsável, separar processo, prontidão e compatibilidade. Por delegação, usar `/health/live` como caminho contínuo do Railway nos dois serviços e conferir `/health/ready` separadamente antes da abertura e durante a operação. A [verificação contínua](https://docs.railway.com/deployments/healthchecks) pode reiniciar réplicas com falhas repetidas. Uma indisponibilidade do PostgreSQL depois da partida deve alertar a operação sem provocar reinicializações em cadeia. O compromisso é verificar explicitamente a prontidão, inclusive no front. A API ainda exige o banco na inicialização.

**Substituída em 24/12/2026.** A orientação inicial de apontar **Railway Config File** para cada `railway.json` e usar `/health` foi substituída pela [configuração manual do painel](docs/testes/railway.md#saúde-dos-serviços). O [formato antigo](https://docs.railway.com/config-as-code) tornou-se indisponível para serviços novos. Os arquivos permanecem como referência. Essa mudança não exige migração do banco nem de quadros.

#### Alternativas de orçamento consideradas

| Opção | Consequência |
| --- | --- |
| A. R$ 0 por mês | Usar apenas recursos já disponíveis ou gratuitos, sem excedentes pagos. Se a capacidade for insuficiente, limitar a entrada de novos workspaces ou rever o orçamento. |
| B. Teto mensal definido pelo responsável | Considerar também opções pagas dentro do valor indicado, com controle de consumo para evitar gastos acima do teto. |

### Lista de espera do beta

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementação parcial no ensaio local.** Foi escolhida a **opção C**. Qualquer pessoa ou empresa poderá se inscrever. O Notegit liberará novos workspaces em grupos, por ordem de inscrição, conforme a capacidade disponível dentro do [orçamento de R$ 0 por mês](#orçamento-de-infraestrutura-do-beta).

Cada vaga permite criar um workspace ou conectar um pela primeira vez. A [primeira ativação](#quem-pode-ativar-um-workspace) cabe a quem administra o repositório de dados. Quem entra em um workspace já ativo segue as permissões do GitHub e dispensa uma nova vaga. Por exemplo, uma equipe de cinco pessoas que usará um único workspace precisa de uma inscrição.

**Ensaio de 17/12/2026, por delegação.** Para testar a ativação sem abrir o beta, usamos uma fila no volume da API local. O ID do repositório identifica o pedido da equipe. Isso evita duplicar vagas entre participantes e mantém uma cópia com outro ID independente da origem. A configuração começa sem novas liberações. Uma vaga de desenvolvimento foi usada no ensaio. Ainda falta permitir a inscrição antes de escolher um repositório e medir a capacidade para o primeiro grupo público. Veja a [operação e os limites](MANUTENCAO.md#teste-da-primeira-ativação).

**Complemento em 18/12/2026, por delegação.** A fila local agora aceita uma [reserva antes da escolha](README.md#fila-do-beta). Para evitar duas ordens concorrentes, a nova opção usa a mesma sequência dos pedidos por repositório. Uma conta autenticada pode ter uma reserva pessoal livre. O registro guarda só seu ID numérico do GitHub enquanto ainda não há destino. O pedido explícito para um destino disponível substitui a reserva no lugar e descarta o ID pessoal. Pedidos existentes da equipe continuam no lugar e não consomem outra reserva. Essa escolha dispensa convite e compartilhamento de um código. O limite de vagas se aplica ao conjunto. A fila pública segue fechada.

#### Funcionamento da fila

- Enquanto aguarda, a pessoa pode consultar a situação da inscrição no site e [experimentar a demonstração](#primeiro-acesso-sem-workspace) sem conectar um repositório. Ao receber a vaga, pode prosseguir para a [configuração do workspace](#configuração-do-repositório-do-workspace).
- Repetir o mesmo pedido preserva a posição original na fila. Depois de receber a vaga, a pessoa ainda precisa das permissões do GitHub para criar ou conectar o repositório.
- Antes de liberar outro grupo, a equipe mede o consumo dos workspaces ativos e [confere a capacidade disponível](MANUTENCAO.md#validação-da-infraestrutura-do-beta). Se precisar pausar as liberações, preserva a ordem da fila e prioriza os workspaces em uso.

#### Vaga do beta após perda de acesso à origem

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A, fila normal. Validada na fila de desenvolvimento em 18/12/2026. A fila pública continua pendente.** Se uma equipe perder acesso à origem e [restaurar o histórico em outro repositório](#restauração-do-backup-no-primeiro-beta), a primeira conexão do destino ao UaiTatu exige uma nova vaga, na ordem normal de inscrição. O backup não transfere a vaga nem dá prioridade na fila.

Por exemplo, a equipe recuperou `empresa-antiga/tarefas` em `empresa-nova/tarefas`. Enquanto aguarda, já pode consultar e editar os arquivos pelo Git. Quando a vaga for liberada, quem administra o destino confirma a ativação. Os demais participantes entram conforme as permissões no novo repositório, sem precisar de inscrições individuais.

O pedido para o destino não desativa a origem, não transfere suas autorizações nem interrompe suas automações. Assim, uma pessoa com uma cópia antiga não pode retirar a vaga de uma equipe que continua usando a origem. A equipe em recuperação pode precisar esperar para voltar a usar o site. O primeiro beta não terá código de transferência de vaga.

##### Alternativas de recuperação da vaga

| Opção | Consequência |
| --- | --- |
| A. Seguir a fila normal no primeiro beta | A equipe solicita uma nova vaga para o destino. Pode consultar e editar os arquivos pelo Git enquanto espera. A conexão anterior permanece independente. |
| B. Permitir transferir a vaga com um código de recuperação | A administração guarda antecipadamente um código separado do backup. Ao usá-lo e comprovar que administra o destino, transfere a vaga. O workspace anterior perde o acesso ao serviço e suas automações param. A equipe precisará proteger e poder revogar esse código. |

#### Alternativas de entrada consideradas

| Opção | Consequência |
| --- | --- |
| A. Entrada aberta até o limite | Qualquer pessoa pode conectar um workspace enquanto houver capacidade. Quando as vagas acabarem, os interessados precisarão tentar novamente mais tarde. |
| B. Apenas por convite | O projeto escolhe quem pode iniciar um workspace. Há mais controle sobre os testes e menos diversidade de participantes. |
| C. Inscrição aberta e liberação em grupos | Qualquer pessoa ou empresa pode se inscrever. Os workspaces entram por ordem de inscrição, à medida que a equipe confirma capacidade para o próximo grupo. |

## Escopo do primeiro beta

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementação parcial no protótipo.** Foi escolhida a **opção B**. O primeiro grupo da lista de espera poderá testar o Kanban com dados no próprio GitHub e as automações de desenvolvimento. A jornada começa com o login individual e inclui permissões, workspace em repositório próprio, cartões Markdown, movimentação, histórico, backup e o fluxo de uma tarefa desde a criação da branch até o merge de um PR com a tarefa marcada.

O objetivo é validar cedo o controle dos dados e a integração com o trabalho dos desenvolvedores. As regras de acesso e as proteções contra movimentação ou encerramento indevido acompanham as automações desde a abertura. O [plano do beta](BETA.md) detalha o que validar e [o que fica para depois](BETA.md#o-que-fica-para-depois), incluindo recorrências, notificações, subtarefas e páginas públicas. A seleção do primeiro grupo preserva as demais decisões da primeira versão.

### Alternativas de escopo consideradas

| Opção | O que o primeiro grupo poderá testar |
| --- | --- |
| A. Kanban com dados no GitHub | Login individual, permissões, workspace em repositório próprio, cartões Markdown, movimentação, histórico e download do backup. Permite testar o uso diário mais cedo. |
| B. Kanban e automações de desenvolvimento | Tudo de A e o fluxo de uma tarefa em um repositório de código vinculado, da criação da branch ao encerramento por merge com a tarefa marcada no PR. Exige validar as regras de proteção antes de liberar o grupo. |
| C. Primeira versão completa | Aguardar também os demais recursos previstos, como recorrências, notificações e páginas públicas. O primeiro grupo poderá testar mais fluxos, mas levará mais tempo para começar. |

## Duas GitHub Apps com permissões separadas

**Decidida em 17/12/2026 pelo responsável pelo produto. [Implementação local dos vínculos](#registro-e-validação-dos-vínculos) em 18/12/2026. Eventos em teste isolado.** Foi escolhida a **opção B** para o primeiro beta. A equipe poderá usar o Kanban sem dar acesso ao código dos projetos. O Notegit mantém as duas integrações e o cliente escolhe os repositórios. A escolha preserva o [modelo de hospedagem](#serviço-hospedado-pelo-notegit).

| GitHub App | Onde instalar | Permissões e finalidade |
| --- | --- | --- |
| **Notegit** | Somente nos repositórios de dados dos workspaces | `Contents` com leitura e escrita para consultar e gravar os arquivos dos quadros. A [criação guiada](#permissão-para-criar-repositórios-no-beta) dispensa a permissão de criar repositórios. |
| **Notegit Automations** | Opcional, somente nos repositórios de código selecionados | `Contents` com leitura para [receber a criação de branches](https://docs.github.com/en/webhooks/webhook-events-and-payloads#create) e `Pull requests` com leitura e escrita para [acrescentar o checkbox à descrição do PR](https://docs.github.com/en/rest/pulls/pulls#update-a-pull-request). Sem permissão de escrita em `Contents`. |

### Visibilidade das instalações

**Orientação técnica de 17/12/2026, por delegação.** Manter a integração pessoal de desenvolvimento privada, em **Only on this account**, com instalação no repositório de teste. O [ensaio real](MANUTENCAO.md#ensaio-de-movimentação-no-github) confirmou que isso basta para validar o armazenamento naquela conta. Nenhuma configuração de visibilidade foi alterada no ensaio.

**Recomendação aprovada pelo responsável pelo produto em 17/12/2026.** Manter a App privada de testes e criar dois [cadastros públicos no GitHub](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app) com **Any account**, cada um com credenciais próprias e as permissões correspondentes. Começar pela **UaiTatu**, destinada aos repositórios de dados dos workspaces. A **UaiTatu Automations** ficará para a etapa de automações e será opcional. Esses são os nomes previstos para as integrações chamadas Notegit e Notegit Automations no registro original.

**Nome da integração de desenvolvimento em 17/12/2026.** O responsável pediu a renomeação da App privada existente. Por delegação, o nome escolhido foi **UaiTatu Dev**. A intenção é identificar o ambiente de teste e conservar o cadastro, a chave, as permissões e a instalação existentes. A separação evita dar à chave de teste acesso às instalações de outras pessoas.

**Estado em 17/12/2026.** A App privada foi renomeada para **UaiTatu Dev**. O backend confirmou a leitura com a instalação original. Após o bloqueio inicial da revisão automática, o responsável confirmou a autorização para criar a **UaiTatu** com **Any account**, escrita e leitura de conteúdo e somente leitura de metadados. O cadastro público foi criado e validado pela API, sem instalação ou ligação ao backend nesta etapa. A criação da **UaiTatu Automations** continua adiada. Consulte o [roteiro de conferência](MANUTENCAO.md#conferência-dos-cadastros-no-github). O atendimento a outras contas permanece pendente.

O GitHub permite [alterar a visibilidade de um cadastro existente](https://docs.github.com/en/apps/maintaining-github-apps/modifying-a-github-app-registration#changing-the-visibility-of-a-github-app) em **Advanced → Make public**. Enquanto houver instalações em outras contas, o retorno ao modo privado fica bloqueado. A [visibilidade da integração](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/making-a-github-app-public-or-private) determina quem pode instalá-la. Os titulares continuam escolhendo os [repositórios autorizados](https://docs.github.com/en/apps/using-github-apps/reviewing-and-modifying-installed-github-apps). A instalação não publica esses repositórios. Login, autorização individual e isolamento entre workspaces continuam necessários no UaiTatu.

**Atualização em 18/12/2026.** A pedido do responsável, cadastramos a UaiTatu Automations pública com as permissões aprovadas. Por delegação, isolamos o [ensaio real](MANUTENCAO.md#ensaio-real-dos-vínculos) em dois repositórios privados novos com dados fictícios e preservamos a UaiTatu Dev para login e dados. O responsável autorizou a substituição e revogação da chave cujo download falhou. O cadastro da App opcional não habilita eventos. A aprovação de um vínculo e a instalação de uma App têm ciclos independentes. Revogar o vínculo mantém a seleção de repositórios feita no GitHub.

### Como as duas integrações trabalham juntas

Por exemplo, a **Notegit Automations** recebe o evento de merge de um PR em `empresa/backend` para a tarefa `FIN-322`. O servidor confere o vínculo com o workspace, a marcação do PR, a [permissão de quem fez o merge](#permissão-para-encerrar-tarefas-por-merge), as [proteções do quadro](#proteções-independentes-por-coluna) e as dependências. Se as regras permitirem o encerramento, a **Notegit** registra a alteração em `empresa/financeiro-tarefas`. Cada operação usa a credencial da integração correspondente.

A separação segue a [orientação do GitHub sobre permissões mínimas](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/best-practices-for-creating-a-github-app#select-the-minimum-permissions-required). Ela depende de [selecionar os repositórios corretos](https://docs.github.com/en/apps/using-github-apps/reviewing-and-modifying-installed-github-apps) em cada instalação. Dar à **Notegit** acesso a todos os repositórios da conta também lhe concederia escrita nos arquivos dos projetos. O fluxo de configuração deve explicar esse risco e orientar a seleção explícita dos repositórios de dados.

Se a equipe remover a **Notegit Automations**, os projetos afetados deixam de disparar automações. Os cartões e o acesso manual ao Kanban continuam disponíveis enquanto a **Notegit** mantiver acesso ao workspace. Se a integração de dados perder acesso, a integração de automações não poderá substituí-la.

### Alternativas de integração consideradas

| Opção | Consequência |
| --- | --- |
| A. Uma GitHub App para as duas funções | Uma instalação por conta simplifica a configuração. Se a instalação abranger o workspace e os projetos, a [permissão de gravar arquivos também alcança os projetos](https://docs.github.com/en/apps/using-github-apps/reviewing-and-modifying-installed-github-apps). É possível [restringir os tokens de instalação](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app) sem reduzir o que a instalação recebeu. |
| B. Duas GitHub Apps mantidas pelo Notegit | A primeira recebe acesso de escrita aos arquivos apenas dos repositórios de dados selecionados. Quem quiser automações instala a segunda nos projetos, com leitura de arquivos e permissão para editar PRs. Isso exige uma configuração adicional para usar automações. |

## Titular dos repositórios vinculados no beta

**Decidida em 17/12/2026 pelo responsável pelo produto. [Implementação local dos vínculos](#registro-e-validação-dos-vínculos) em 18/12/2026. Eventos em teste isolado.** Foi escolhida a **opção A**. No primeiro beta, o repositório de dados do workspace e cada projeto de código vinculado devem pertencer à mesma conta pessoal ou à mesma organização do GitHub. A regra vale mesmo quando uma pessoa administra as duas contas.

Por exemplo, `empresa/tarefas` pode ser vinculado a `empresa/backend`. Já o vínculo entre `consultoria/tarefas` e `cliente/backend` fica para uma etapa posterior. Assim, o primeiro beta evita que eventos de um cliente alterem os cartões de outra organização ou que identificadores de tarefas da consultoria sejam publicados nos PRs do cliente.

### Como aplicar a regra

- O servidor verifica o titular ao criar o vínculo e antes de executar automações. A instalação das [duas GitHub Apps](#duas-github-apps-com-permissões-separadas) por si só não cria vínculos nem concede aos participantes acesso a um repositório privado.
- Se uma transferência deixar os repositórios com titulares diferentes, o Notegit suspende as automações daquele vínculo, inclusive eventos pendentes, e informa o motivo no workspace. Os dados existentes e os demais vínculos válidos ficam preservados.
- A restrição vale para as automações entre repositórios. O titular ainda pode [migrar o workspace](#backup-do-workspace-pelo-site) para outra conta e conectar projetos compatíveis no destino.

### Alternativas de vínculo consideradas

| Opção | Consequência |
| --- | --- |
| A. Mesmo titular no primeiro beta | Os dois repositórios precisam pertencer à mesma conta pessoal ou à mesma organização. Vários workspaces desse titular podem compartilhar projetos. A consultoria do exemplo teria de aguardar uma etapa posterior. |
| B. Titulares diferentes mediante aprovação dos dois lados | Cada lado autoriza o vínculo específico e pode revogá-lo. O primeiro beta atende também consultorias e equipes de organizações diferentes, mas exige validar essas aprovações e revogações antes da abertura. |

### Quem autoriza o vínculo com um projeto de código

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção B, aprovações independentes. [Implementação local dos vínculos](#registro-e-validação-dos-vínculos) em 18/12/2026. Eventos em teste isolado.** Cada vínculo precisa da aprovação de quem administra o repositório de dados e de quem administra o projeto de código. A mesma pessoa pode confirmar os dois lados de uma vez se administrar ambos.

Por exemplo, Ana administra `empresa/tarefas` e Bruno administra `empresa/backend`. Os dois repositórios são privados, pertencem à mesma organização e já têm as [integrações necessárias](#duas-github-apps-com-permissões-separadas). Ana solicita o vínculo e confirma o lado do workspace. Bruno aprova pelo projeto. Nenhum dos dois precisa receber acesso administrativo ao repositório do outro.

1. A aprovação vale apenas para o par de repositórios indicado. Um segundo workspace que use o mesmo projeto precisa de um vínculo próprio.
2. Enquanto faltar uma aprovação, o pedido fica pendente. A integração não movimenta nem encerra cartões, não atribui pessoas e não edita PRs por esse vínculo. Uma recusa mantém o vínculo inativo.
3. Antes da ativação, o servidor confirma as permissões administrativas de cada lado, a disponibilidade das integrações, o [mesmo titular](#titular-dos-repositórios-vinculados-no-beta) e a [mesma visibilidade](#visibilidade-dos-vínculos-no-beta). Se alguma condição não puder ser confirmada, o vínculo permanece inativo.
4. O vínculo ativo permite executar as regras do quadro, respeitando as permissões individuais, as proteções das colunas e a [autorização para encerrar tarefas por merge](#permissão-para-encerrar-tarefas-por-merge). Aprovar o vínculo não concede aos participantes acesso ao outro repositório.

Essa escolha permite que equipes com responsabilidades separadas usem automações sem ampliar o acesso administrativo de ninguém. Em contrapartida, o UaiTatu precisa acompanhar os pedidos pendentes. A restrição a repositórios do mesmo titular continua valendo no primeiro beta.

#### Alternativas de aprovação consideradas

| Opção | Consequência no primeiro beta |
| --- | --- |
| A. Uma mesma pessoa precisa administrar os dois repositórios | Uma única confirmação ativa o vínculo. Se ninguém tiver esse acesso nos dois repositórios, o vínculo fica indisponível. |
| B. Permitir aprovações separadas | Ana e Bruno podem aprovar cada um pelo seu repositório. O vínculo permanece inativo até as duas aprovações. Quem já administra ambos pode confirmar de uma vez. |

### Troca de administradores após a ativação do vínculo

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A, manter o vínculo ativo. [Implementação local dos vínculos](#registro-e-validação-dos-vínculos) em 18/12/2026. Eventos em teste isolado.** Depois da [aprovação dos dois lados](#quem-autoriza-o-vínculo-com-um-projeto-de-código), a autorização permanece vinculada ao par de repositórios. A troca de administradores dispensa nova aprovação e permite que o trabalho da equipe continue sem depender da conta de quem autorizou a integração.

Por exemplo, meses depois de aprovar o vínculo entre `empresa/tarefas` e `empresa/backend`, Bruno sai da empresa e perde o acesso ao projeto. Ele deixa de poder administrar o vínculo pelo projeto. As automações continuam funcionando para a equipe, sem depender das credenciais de Bruno. A nova administração assume o vínculo existente e pode revogá-lo.

- **Antes da ativação**, o servidor ainda precisa confirmar a permissão administrativa dos dois lados. Uma aprovação pendente de quem perdeu essa permissão precisa ser substituída antes de ativar o vínculo.
- **Após a ativação**, o acesso de cada pessoa segue suas permissões atuais. A aprovação anterior não mantém privilégios individuais. Continuam valendo as regras de [titularidade](#como-aplicar-a-regra), [visibilidade](#se-a-visibilidade-mudar) e [acesso das integrações](#como-as-duas-integrações-trabalham-juntas).
- **Se a administração de qualquer um dos lados revogar o vínculo**, as automações desse par param, inclusive para eventos ainda pendentes. Cartões, histórico e outros vínculos válidos ficam preservados.

#### Alternativas para a troca de administradores

| Opção | Consequência |
| --- | --- |
| A. Manter a aprovação do repositório | As automações continuam até que a administração de um dos lados revogue o vínculo ou outra condição de funcionamento deixe de valer. A nova administração assume o vínculo existente. |
| B. Exigir nova aprovação do lado afetado | Quando o UaiTatu detectar que a pessoa que aprovou deixou de administrar o repositório, suspende as automações desse vínculo até outra pessoa com acesso administrativo confirmar pelo mesmo lado. |

### Aprovações após desconexão voluntária do workspace

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A. [Implementação local dos vínculos](#registro-e-validação-dos-vínculos) em 18/12/2026. Eventos em teste isolado.** Quando a administração desconecta voluntariamente um workspace do UaiTatu, as aprovações de todos os vínculos desse workspace com projetos de código perdem a validade. Assim, reconectar o Kanban não volta a autorizar alterações em cartões e PRs sem o conhecimento das duas equipes.

Por exemplo, a administração desconecta `empresa/tarefas` e, seis meses depois, reconecta o mesmo repositório. Ainda que `empresa/backend` continue com o mesmo titular e a mesma visibilidade, os administradores dos dois repositórios precisam aprovar novamente o vínculo. Quem administra ambos pode confirmar de uma vez.

1. Ao desconectar, o UaiTatu interrompe as automações daquele workspace, invalida também as aprovações de pedidos incompletos e descarta o [cache dos cartões](#cache-temporário-dos-cartões). Os arquivos, as configurações versionadas e o histórico permanecem no Git. Outros workspaces vinculados ao mesmo projeto continuam independentes.
2. Ao reconectar, a equipe pode usar o Kanban conforme suas permissões. A configuração recuperada indica quais projetos estavam vinculados. Cada vínculo permanece inativo até a [nova aprovação dos dois lados](#quem-autoriza-o-vínculo-com-um-projeto-de-código).
3. As novas aprovações valem para eventos futuros. Eventos pendentes da autorização anterior ou ocorridos durante a desconexão não podem alterar cartões nem PRs após a reconexão.

A regra se aplica à desconexão deliberada do workspace. Uma falha temporária de comunicação ou a [troca de administradores](#troca-de-administradores-após-a-ativação-do-vínculo) não equivale a uma desconexão voluntária. A restauração em outro repositório já exige aprovação para o novo par.

#### Alternativas de reconexão consideradas

| Opção | Consequência |
| --- | --- |
| A. Encerrar as aprovações ao desconectar | As configurações versionadas ficam no Git. Ao reconectar, o Kanban pode ser usado sem automações até que os dois lados aprovem cada vínculo novamente. Quem administra ambos pode confirmar de uma vez. |
| B. Suspender e guardar as aprovações | O serviço mantém o registro técnico das aprovações. Ao reconectar o mesmo par de repositórios, as automações podem voltar sem nova aprovação do projeto, após conferir as permissões, as instalações, o titular, a visibilidade e eventuais revogações. |

### Automações em PRs de forks

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A. Implementação local em 18/12/2026, com [provas isoladas](docs/testes/automacoes.md).** No primeiro beta, o UaiTatu ignora PRs de forks. Para participar das automações, as branches de origem e de destino do PR precisam pertencer ao mesmo repositório de código com [vínculo ativo](#quem-autoriza-o-vínculo-com-um-projeto-de-código). Isso evita associar contribuições externas a tarefas por coincidência de identificador e dispensa uma etapa de aprovação por contribuição.

Por exemplo, os repositórios públicos `empresa/tarefas` e `empresa/backend` têm um vínculo ativo. Uma pessoa de fora cria a branch `tarefa/FIN-322` em sua própria cópia do projeto e [abre um PR a partir desse fork](https://docs.github.com/pt/pull-requests/how-tos/create-pull-requests/creating-a-pull-request-from-a-fork) para `empresa/backend`. A equipe pode revisar e integrar o código no GitHub. Se a contribuição resolver a tarefa, alguém com escrita no workspace atualiza o cartão manualmente.

- Conferir a origem e o destino antes de associar tarefas. Se não for possível confirmar os dois repositórios, deixar o PR e os cartões intactos até esclarecer a origem.
- Um PR de fork não recebe checkbox, título ou link do cartão. Não atribui pessoas, não adiciona colaboradores e fica fora da [contagem de PRs abertos](#movimentação-de-cartões-com-vários-prs), inclusive ao identificar o último PR da tarefa.
- Nenhum evento desse PR movimenta ou encerra cartões nem gera pedidos de confirmação, mesmo com um checkbox inserido à mão, um merge feito por alguém com escrita no workspace ou a [recuperação do evento após uma falha](#encerramento-por-merge-após-falha-temporária).

#### Alternativas para contribuições externas

| Opção | Consequência |
| --- | --- |
| A. Automatizar apenas PRs com origem e destino no próprio projeto vinculado | O UaiTatu ignora PRs de forks. Não acrescenta checkboxes, não os considera no cálculo da coluna e não encerra tarefas por esses merges. A equipe atualiza o cartão manualmente. |
| B. Permitir que a equipe associe um PR de fork a uma tarefa | Alguém com escrita no workspace e acesso ao projeto vinculado confirma a associação no UaiTatu antes do merge. A partir daí, o PR pode receber o checkbox e participar das automações pelas regras habituais. O beta precisa oferecer esse fluxo de confirmação. |

A associação manual de um PR externo fica para [avaliação futura](BETA.md#possibilidades-sem-compromisso-de-entrega). O [teste de origem do PR](MANUTENCAO.md#teste-de-origem-do-pr) compara duas branches de mesmo nome em repositórios diferentes.

## Permissão para movimentar cartões por automação

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A. Implementação local em 18/12/2026, com [provas isoladas](docs/testes/automacoes.md).** Antes do merge, uma branch ou um PR só pode provocar uma mudança de coluna se o UaiTatu confirmar que a conta responsável pelo evento tem permissão de escrita no repositório de dados do workspace. A regra preserva o mesmo limite de acesso da movimentação manual.

Por exemplo, um desenvolvedor pode gravar código em `empresa/backend`, mas tem apenas leitura em `empresa/tarefas`. Ele cria a branch `tarefa/FIN-322` e abre um PR pronto para revisão. Mesmo com o vínculo ativo e a coluna liberada, o cartão permanece onde estava. A equipe pode precisar atualizar o quadro manualmente.

- Verificar a conta que realizou cada ação, inclusive em revisões e fechamentos de PRs sem merge. Se outra pessoa pedir alterações em um PR, vale a permissão de quem pediu as alterações. A permissão do autor do PR ou da integração não substitui essa verificação.
- Conferir a escrita em cada workspace afetado antes de mover o cartão. Se a conta não puder ser identificada ou a permissão não puder ser confirmada, manter a coluna atual. A mesma regra vale para robôs.
- Com escrita confirmada, respeitar o vínculo ativo, as [regras do quadro](#automações-padrão-de-cada-quadro), as [proteções por coluna](#proteções-independentes-por-coluna) e os [demais PRs da tarefa](#movimentação-de-cartões-com-vários-prs).
- A escolha trata apenas de movimentações anteriores ao merge. Permanecem as regras de [atribuição](#atribuição-automática-pela-criação-de-uma-branch), [colaboração](#inclusão-automática-de-colaboradores) e [encerramento por merge](#permissão-para-encerrar-tarefas-por-merge).

### Alternativas de permissão para movimentar

| Opção | Consequência |
| --- | --- |
| A. Exigir escrita no workspace | O cartão só muda de coluna se o UaiTatu confirmar que a pessoa que disparou o evento pode editá-lo no workspace. A equipe precisará atualizar o quadro por outro meio quando o colaborador só puder editar o código. |
| B. Aceitar também escrita no projeto de código | As regras do quadro podem mover o cartão quando a pessoa tem escrita no projeto vinculado, mesmo sem escrita no workspace. Assim, alguém que não pode arrastar o cartão na interface poderá provocar a mudança por uma branch ou um PR. |

## Permissão para encerrar tarefas por merge

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementação local em 18/12/2026, com [provas isoladas](docs/testes/automacoes.md).** Foi escolhida a **opção B**. O encerramento automático exige que a conta que fez o merge tenha permissão de escrita no repositório de dados do workspace. A regra preserva o controle da equipe sobre o encerramento mesmo quando o projeto de código e o workspace têm colaboradores diferentes.

Por exemplo, Ana pode editar `empresa/tarefas` e marca o checkbox no PR. Se Bruno fizer o merge em `empresa/backend` e tiver apenas leitura em `empresa/tarefas`, o cartão permanece aberto. A permissão de Ana e a da GitHub App não substituem a de Bruno.

### Confirmação no cartão

- Para cada tarefa marcada, o servidor verifica a permissão no workspace correspondente. Continuam valendo a ativação da automação, as proteções da coluna e a regra de dependências.
- Quando a permissão de quem fez o merge estiver ausente ou não puder ser confirmada, o Notegit preserva o arquivo Markdown e mostra um [aviso no cartão](#avisos-de-encerramento-após-um-merge). A mesma regra vale para robôs e contas não identificadas.
- Ao confirmar manualmente, o servidor verifica a permissão atual de quem confirma e aplica as regras de encerramento manual. Quem só pode ler não pode confirmar. A repetição do evento não duplica avisos nem encerra uma tarefa que aguarda confirmação.

### Alternativas de autorização consideradas

| Opção | Consequência |
| --- | --- |
| A. Confiar no merge do projeto vinculado | A autorização para encerrar vem da automação configurada no quadro. O cartão pode ser encerrado mesmo que quem fez o merge não possa editá-lo diretamente. |
| B. Exigir permissão de escrita no workspace | O cartão só é encerrado automaticamente se o Notegit confirmar que quem fez o merge pode editar o workspace. Caso contrário, o cartão permanece aberto com um aviso para alguém com permissão confirmar o encerramento. |

### Encerramento por merge após falha temporária

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A. Implementação local em 18/12/2026, com [provas isoladas](docs/testes/automacoes.md).** Ao recuperar um merge após uma falha temporária, o UaiTatu só encerra automaticamente uma tarefa se puder comprovar que o cartão permaneceu inalterado desde o merge e que todas as regras de encerramento continuam atendidas. Assim, a equipe só precisa revisar os casos em que a automação pode desconsiderar trabalho posterior ou alguma condição exige confirmação.

Por exemplo, o serviço fica indisponível às 10h. Às 10h15, a equipe integra um PR com o checkbox de `FIN-322` marcado. Às 11h, o UaiTatu recupera o evento. Se alguém moveu o cartão às 10h30 e o devolveu à coluna original às 10h40, a tarefa continua aberta e aguarda confirmação. A posição final esconde as duas movimentações.

1. Verificar se o vínculo permaneceu válido. A recuperação não reativa eventos invalidados por [desconexão voluntária](#aprovações-após-desconexão-voluntária-do-workspace) ou [revogação do vínculo](#troca-de-administradores-após-a-ativação-do-vínculo).
2. Avaliar separadamente cada tarefa [marcada no momento do merge](#um-checkbox-independente-por-tarefa). Confirmar a [autorização da branch de destino](#branches-de-destino-que-permitem-encerrar-tarefas), a escrita de quem fez o merge no workspace, a automação ativa, as proteções da coluna, as dependências e a [possibilidade de gravar](#comportamento-durante-o-bloqueio). Os bloqueios continuam valendo.
3. Conferir o histórico do cartão até a gravação. Uma alteração em outra tarefa, por si só, não impede o encerramento. Se houve edição ou movimentação do cartão, mesmo desfeita, ou se faltar evidência sobre o período, preservar o Markdown e pedir [confirmação no cartão](#confirmação-no-cartão). Se a revisão mudar antes de gravar, reavaliar com a versão atual.
4. Processar cada par de merge e tarefa uma única vez. Repetir a entrega não duplica avisos ou encerramentos, não substitui uma confirmação pendente ou ignorada e não encerra novamente uma tarefa reaberta.

**Validação de 19/12/2026.** O responsável autorizou um merge de treino no par pessoal privado fictício, dois cartões em quadros distintos, intervenções manuais, reenvios e a limpeza. A exceção de OpenTunnel ficou restrita a essa execução. O provedor controla o domínio e observa metadados. A chave TLS ficou local. A Automations recebeu somente eventos de PR, sem convites ou ampliação de permissões.

Por delegação, o [laboratório](docs/testes/recuperacao-merge.md) provoca uma falha de transporte depois de persistir a pendência e outra depois de o Git aceitar a escrita. A injeção fica restrita à cópia de desenvolvimento para permitir os movimentos pelo Kanban e observar o consumidor normal. O [registro](MANUTENCAO.md#teste-de-merge-recuperado-após-falha) separa a nova tentativa do reenvio pelo provedor. A regra de produto, o formato dos dados e o processo de produção permanecem os mesmos.

#### Alternativas após uma falha temporária

| Opção | Consequência |
| --- | --- |
| A. Encerrar automaticamente se o cartão não mudou | Se o serviço comprovar que a tarefa não foi alterada desde o merge e que todas as condições de encerramento continuam atendidas, conclui a tarefa. Se houve edição, movimentação ou dúvida sobre a versão, pede confirmação no cartão. |
| B. Pedir confirmação em todo merge recuperado após a falha | Uma pessoa com escrita revisa e confirma o encerramento de cada tarefa elegível. A equipe mantém controle sobre o momento da conclusão, mas pode acumular confirmações após uma interrupção. |

O [roteiro de recuperação](MANUTENCAO.md#teste-de-merge-recuperado-após-falha) cobre cartões com históricos diferentes no mesmo PR, inclusive quando a equipe altera um deles durante o processamento.

### Branches de destino que permitem encerrar tarefas

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A. Implementação local em 18/12/2026, com [provas isoladas](docs/testes/automacoes.md).** No primeiro beta, apenas merges nas branches de destino selecionadas podem encerrar tarefas automaticamente. Ao configurar o vínculo, o UaiTatu seleciona inicialmente só a branch padrão do projeto de código. Quem administra o workspace pode mudar essa seleção para cada projeto vinculado. Isso evita encerrar uma tarefa durante os testes e permite que cada equipe escolha em qual etapa considera o trabalho concluído.

Por exemplo, em `empresa/backend` a equipe usa `testes` para validar mudanças e `main` para integrar o trabalho concluído. Se apenas `main` estiver selecionada, o merge de `tarefa/FIN-322` em `testes` mantém a tarefa aberta mesmo com o checkbox marcado. Outra equipe que conclui o trabalho em `develop` pode autorizar essa branch no próprio vínculo.

#### Aplicação da regra no beta

- Conferir a branch que de fato recebeu o merge. Se o destino mudou depois da abertura do PR, vale o destino final. A configuração é independente da [branch de dados do workspace](#gravação-direta-na-branch-do-workspace).
- Aplicar a seleção do vínculo de cada tarefa. Mesmo em um destino permitido, continuam obrigatórios o checkbox marcado naquele PR, a permissão de quem fez o merge e as demais condições de encerramento.
- Uma branch fora da seleção permite as demais automações, inclusive as movimentações. Com o checkbox marcado, o cartão permanece aberto com um [aviso](#avisos-de-encerramento-após-um-merge). A equipe pode encerrar manualmente ou usar outro PR identificado e marcado para um destino permitido.
- Por delegação, o assistente definiu que ampliar a seleção só vale para merges futuros. Na [recuperação de um evento](#encerramento-por-merge-após-falha-temporária), o destino precisa ter sido autorizado no momento do merge e continuar autorizado. Em caso de dúvida, preservar o cartão para revisão.

#### Alternativas de destino consideradas

| Opção | Consequência |
| --- | --- |
| A. Limitar o encerramento a destinos escolhidos pela equipe | A branch padrão do projeto vem selecionada. A administração pode escolher outros destinos por vínculo, como `develop`. Se `testes` estiver fora da seleção, a tarefa continua aberta. A equipe precisa de um PR identificado e marcado para um destino autorizado ou pode encerrar a tarefa manualmente. |
| B. Aceitar qualquer branch de destino no projeto vinculado | O checkbox pode encerrar a tarefa já no merge para `testes`. Dispensa configuração, mas exige que a equipe deixe o checkbox desmarcado nas integrações intermediárias. |

O [teste da branch de destino](MANUTENCAO.md#teste-da-branch-de-destino-do-pr) cobre um merge intermediário, a entrega final e configurações diferentes entre workspaces. A [exclusão de PRs de forks](#automações-em-prs-de-forks) continua valendo em qualquer destino.

### Identificação de tarefas em PRs de entrega

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A. Implementação local em 18/12/2026, com [provas isoladas](docs/testes/automacoes.md).** No primeiro beta, o UaiTatu aceita uma lista explícita de tarefas na descrição do PR, além dos identificadores no [nome da branch de origem](#nomes-de-branches). Assim, uma equipe pode entregar várias tarefas juntas sem mudar sua convenção de branches.

Por exemplo, a equipe integrou `tarefa/FIN-322` e `tarefa/FIN-323` em `develop`. Apenas `main` permite encerramentos. Como `develop` não contém identificadores, quem abre o PR de `develop` para `main` escreve a linha abaixo na descrição.

```text
UaiTatu FIN-322 FIN-323
```

O UaiTatu acrescenta [dois checkboxes desmarcados](#um-checkbox-independente-por-tarefa). As marcações de PRs anteriores não passam para o PR final. Se a equipe marcar só `FIN-322` e as condições permitirem o encerramento, o merge conclui `FIN-322` e mantém `FIN-323` aberta.

#### Como interpretar a descrição

Por delegação, o assistente definiu as regras abaixo para evitar associações acidentais e preservar as escolhas da equipe quando a descrição mudar.

1. Ler linhas próprias da descrição com a palavra `UaiTatu` seguida de um ou mais identificadores completos separados por espaços. Ignorar menções em texto livre, exemplos em blocos de código, citações, comentários HTML e os próprios checkboxes. Um comentário na conversa do PR também fica de fora.
2. Verificar [quem introduziu cada referência privada](#quem-pode-associar-uma-tarefa-privada-a-um-pr) antes de consultar o cartão. Reunir as referências autorizadas da descrição e da branch de origem no [workspace vinculado pela sigla](#repositórios-de-código-compartilhados-e-siglas). Uma referência repetida gera um único checkbox. Preservar o texto, o modelo do PR e as marcações das tarefas que continuarem identificadas.
3. Ao editar a lista, incluir cada nova tarefa desmarcada. Se um identificador sair da lista e ainda estiver na branch, manter sua marcação. Se desaparecer de ambas as fontes, retirar apenas o checkbox gerado para ele. Uma marcação antiga não pode encerrar uma tarefa removida. Se a equipe voltar a incluí-la, ela começa desmarcada.
4. No merge, considerar somente tarefas identificadas e marcadas naquele momento. Respeitar a [origem do PR](#automações-em-prs-de-forks), o [destino permitido](#branches-de-destino-que-permitem-encerrar-tarefas), as [permissões](#permissão-para-encerrar-tarefas-por-merge) e as proteções de cada cartão. Uma edição posterior não autoriza encerramentos retroativos.

O [roteiro de validação](MANUTENCAO.md#teste-da-lista-de-tarefas-no-pr) cobre o fluxo de entrega, a edição da lista e a repetição de eventos.

#### Alternativas de identificação no PR

| Opção | Consequência |
| --- | --- |
| A. Aceitar também uma lista explícita na descrição do PR | Por exemplo, a linha `UaiTatu FIN-322 FIN-323` identifica as duas tarefas. O UaiTatu acrescenta um checkbox desmarcado por tarefa. A equipe marca apenas as que deseja encerrar nesse merge. Menções em texto livre ficam de fora. |
| B. Usar somente o nome da branch de origem | A equipe mantém o fluxo atual. Para automatizar o encerramento, precisa usar uma branch de entrega com os identificadores no nome. Se mantiver `develop` como origem, encerra os cartões manualmente. |

### Quem pode associar uma tarefa privada a um PR

**Decidida em 17/12/2026 pelo assistente, por delegação. Opção A. Implementação local em 18/12/2026, com [provas isoladas](docs/testes/automacoes.md).** O UaiTatu só associa uma tarefa privada se confirmar que a conta que indicou a referência pode ler o repositório de dados correspondente. Isso preserva o [controle de acesso do titular](#cada-workspace-tem-um-repositório-exclusivo). Até um checkbox sem título pode confirmar que uma tarefa existe.

Por exemplo, os repositórios privados `empresa/backend` e `empresa/financeiro` têm um vínculo aprovado. Bruno pode editar o projeto de código, mas não pode ler o workspace Financeiro. Ele inclui `UaiTatu FIN-322` na descrição de um PR interno. O UaiTatu preserva o texto de Bruno e ignora a referência. O resultado visível para ele é idêntico se a tarefa existir ou não.

#### Aplicação por referência

1. No nome da branch, considerar quem criou ou renomeou a branch introduzindo o identificador. Na descrição, considerar quem acrescentou o identificador ao abrir ou editar o PR. Conferir a leitura no workspace de cada sigla antes de procurar a tarefa, inclusive com [cache ativo](#cache-temporário-dos-cartões).
2. Se a autoria ou a permissão não puder ser confirmada, a referência não produz checkbox, título, link, comentário, aviso de existência ou mudança no cartão. A integração, quem revisa e quem faz o merge não emprestam suas permissões a quem incluiu o identificador.
3. Uma pessoa autorizada pode fazer nova indicação explícita pela descrição. Corrigir outro trecho do PR, conceder acesso depois ou repetir um evento antigo não valida a indicação ignorada. Se houver duas fontes para a mesma tarefa, basta uma indicação válida e ainda presente. Uma fonte rejeitada sozinha não mantém a associação.
4. A associação permite aplicar as regras de [atribuição e colaboração](#atribuição-automática-pela-criação-de-uma-branch). Mover o cartão exige [escrita de quem disparou a movimentação](#permissão-para-movimentar-cartões-por-automação). Encerrar pelo merge exige [escrita de quem fez o merge](#permissão-para-encerrar-tarefas-por-merge), além das demais condições. A [visibilidade do conteúdo já publicado](#privacidade-das-tarefas-nos-pull-requests) permanece a do PR.

#### Alternativas para a associação privada

| Opção | Consequência |
| --- | --- |
| A. Exigir leitura de quem indicou a tarefa | Se o UaiTatu não confirmar que a pessoa pode ler o workspace, ignora a referência sem revelar se a tarefa existe. Alguém com acesso pode indicar a tarefa depois. |
| B. Confiar na autorização do vínculo | O UaiTatu aceita a referência e acrescenta o checkbox se a tarefa existir. Isso facilita o trabalho entre equipes, mas confirma a existência do cartão e pode revelar o título ou o link, conforme a configuração. |

O [teste de referências privadas](MANUTENCAO.md#teste-de-referências-privadas-em-prs) compara os resultados para tarefas existentes e inexistentes e para dois workspaces no mesmo PR.

## Identificação de quem editou o cartão no histórico do Git

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção B. Implementada no Kanban individual em 18/12/2026 e verificada com provedor simulado. Criação e movimento também verificados com a conta titular em repositório privado pessoal e no [workspace privado da organização](MANUTENCAO.md#escrita-individual-na-organização). A [validação com duas contas](MANUTENCAO.md#escrita-em-dupla-na-organização) confirmou a identificação de quem moveu o cartão da outra.** Nas ações manuais sobre cartões, o UaiTatu acrescentará o login do GitHub da pessoa autenticada à mensagem do commit somente quando o repositório de dados for privado. Assim, a equipe pode identificar quem solicitou a mudança mesmo após migrar o repositório, sem divulgar o login automaticamente em workspaces públicos.

Por exemplo, Ana move manualmente o cartão `FIN-322` para **Em revisão**. As mensagens abaixo ilustram a mesma ação nos dois tipos de repositório.

| Visibilidade do repositório de dados | Mensagem do commit |
| --- | --- |
| Privado | `Mover FIN-322 para Em revisão` e, no corpo, `Por @ana-exemplo`. |
| Público | `Mover FIN-322 para Em revisão`, sem identificação adicional da pessoa. |

O servidor usa o login da sessão autenticada, independentemente de quem esteja atribuído ao cartão. O UaiTatu não acrescenta o e-mail pessoal à mensagem em nenhum dos casos. Vale a visibilidade do repositório de dados ao gravar, mesmo que o quadro não tenha uma página compartilhável. Se não puder confirmar que o repositório é privado, o serviço omite o login. As verificações de acesso e escrita continuam obrigatórias.

O [protótipo](back/src/UaiTatu.Infrastructure/GitHubRepository.cs) usa a credencial da integração. O GitHub determina a [autoria do commit](https://docs.github.com/en/graphql/reference/commits#authorship) pela credencial usada. O login na mensagem identifica quem pediu a alteração na interface. Essa decisão não altera a autoria técnica do commit, os campos preenchidos nos cartões ou as regras das automações.

**Aplicação por delegação em 18/12/2026.** O Kanban individual usa a credencial da pessoa para limitar a gravação aos recursos autorizados. O GitHub pode identificar essa conta nos metadados do commit inclusive em repositório público. A regra de omissão do login público vale para o texto acrescentado pelo UaiTatu. Uma divergência de visibilidade com a ativação bloqueia a operação até revisão.

### Alternativas de identificação consideradas

| Opção | Consequência |
| --- | --- |
| A. Incluir o login em todos os workspaces | A autoria da ação fica fácil de consultar no Git, inclusive por qualquer pessoa que leia um repositório público. |
| B. Incluir o login somente nos privados | A equipe mantém a identificação no histórico privado. Nos públicos, o UaiTatu registra a ação sem acrescentar o login. |
| C. Omitir o login em todos os workspaces | A mensagem registra a ação. Quem consultar apenas o commit da integração não terá um campo indicando a pessoa que a solicitou. |

**Limite de privacidade.** As mensagens acompanham o [histórico do Git](https://git-scm.com/docs/git-log) e os [backups](#backup-do-workspace-pelo-site). Se o titular tornar um repositório privado [público](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories#about-repository-visibility), os logins gravados em commits anteriores também poderão ficar visíveis. A regra se aplica às novas gravações e preserva o histórico existente.

## Projetos permitidos para workspaces privados

**Decidida em 17/12/2026 pelo responsável pelo produto. [Implementação local dos vínculos](#registro-e-validação-dos-vínculos) em 18/12/2026. Eventos em teste isolado.** Foi escolhida a **opção A**. No primeiro beta, um workspace privado só poderá ser vinculado a projetos de código privados do [mesmo titular](#titular-dos-repositórios-vinculados-no-beta). O vínculo com projetos públicos fica para [avaliação posterior](BETA.md#o-que-fica-para-depois).

Mesmo que uma branch pública já contenha `FIN-322`, acrescentar automaticamente o checkbox ao PR poderia confirmar a existência dessa tarefa privada. Por isso, ocultar o título e o link não abre uma exceção à regra. A equipe continua podendo usar um [repositório público para os dados do próprio workspace](#workspaces-públicos-e-página-compartilhável).

### Se a visibilidade mudar

O servidor confere a visibilidade dos dois repositórios ao criar o vínculo e antes de executar automações. Se qualquer um mudar de visibilidade e os dois passarem a ter [visibilidades diferentes](#visibilidade-dos-vínculos-no-beta), o Notegit suspende as automações desse vínculo, inclusive as pendentes. Se não conseguir verificar a visibilidade, aguarda a verificação antes de agir.

O aviso no workspace explica o motivo e orienta a equipe a revisar informações já incluídas nos PRs e no histórico dos cartões. Em um workspace público, o aviso omite detalhes do projeto privado. A suspensão evita novas alterações e não apaga o que já foi publicado. Os cartões, o histórico e os outros vínculos válidos ficam preservados.

### Alternativas de visibilidade consideradas

| Opção | Consequência |
| --- | --- |
| A. Adiar o vínculo entre workspace privado e projeto público | O beta permite que workspaces privados se conectem apenas a projetos privados. Equipes que desenvolvem em público terão de esperar para usar essa combinação. |
| B. Permitir com confirmação e divulgação limitada | Quem administra o workspace aceita explicitamente a exposição do identificador. Para esse vínculo, o Notegit inclui apenas o checkbox com o identificador, sem título nem link, mesmo que a [regra geral](#privacidade-das-tarefas-nos-pull-requests) permita esses campos. |

## Visibilidade dos vínculos no beta

**Decidida em 17/12/2026 pelo responsável pelo produto. [Implementação local dos vínculos](#registro-e-validação-dos-vínculos) em 18/12/2026. Eventos em teste isolado.** Foi escolhida a **opção A**. Um workspace público só poderá receber automações de projetos públicos no primeiro beta. Junto com a [decisão sobre workspaces privados](#projetos-permitidos-para-workspaces-privados), isso estabelece a mesma regra nos dois sentidos.

| Repositório do workspace | Projeto privado | Projeto público |
| --- | --- | --- |
| Privado | Permitido | Adiado |
| Público | Adiado | Permitido |

As combinações permitidas também exigem o [mesmo titular](#titular-dos-repositórios-vinculados-no-beta), as permissões necessárias e um vínculo explícito. A visibilidade considerada é a dos repositórios no GitHub. A publicação de uma página no Notegit é uma decisão separada.

Por exemplo, se `empresa/roadmap` for público e `empresa/backend` for privado, uma movimentação para **Em revisão** poderia revelar quando o trabalho interno entrou em revisão. A equipe poderá atualizar o planejamento manualmente e escolher quando divulgar o progresso. Se um vínculo existente passar a ter essa combinação, aplicam-se as [regras de suspensão](#se-a-visibilidade-mudar).

### Alternativas para workspaces públicos

| Opção | Consequência |
| --- | --- |
| A. Adiar também esse vínculo | No primeiro beta, projetos e workspaces só poderão ser vinculados quando tiverem o mesmo titular e a mesma visibilidade. A equipe ainda poderá atualizar o planejamento público manualmente. |
| B. Permitir com confirmação e limitar os dados publicados | A administração autoriza publicar mudanças de status no workspace. A automação omite nomes de pessoas, repositórios, branches, detalhes e links de PRs, inclusive nas mensagens de commit. O status e o momento da alteração continuam públicos. |

## Aprovação de mudanças no formato dos arquivos

**Estado da entrega.** Há [prévia e confirmação pelo terminal](MANUTENCAO.md#validação-e-recuperação-de-migrações) para cópias locais. A sessão compartilhada não autoriza migrações. A aprovação individual foi implementada em 18/12/2026 e testada com [provedor simulado](back/tests/UaiTatu.Tests/RemoteMigrationTests.cs). No repositório privado, a mensagem registra o login de quem aprovou. No público, o GitHub identifica a autoria da operação individual.

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementação parcial no ambiente local.** Foi escolhida a **opção B**. Quando uma versão do Notegit precisar converter arquivos existentes para um formato novo, quem administra o workspace deverá aprovar a migração antes de qualquer gravação da conversão.

Por exemplo, uma mudança no cabeçalho dos cartões pode afetar centenas de arquivos Markdown e outras ferramentas que a equipe usa para lê-los. A equipe precisa conhecer o impacto antes de autorizar a mudança. A edição cotidiana de cartões no formato atual continua seguindo as permissões normais.

### Prévia, aprovação e recuperação

1. O Notegit apresenta o formato atual e o novo, a revisão do Git analisada, os arquivos afetados e uma prévia das diferenças. A pessoa pode [baixar o backup do workspace](#backup-do-workspace-pelo-site), aprovar ou adiar.
2. Enquanto aguarda aprovação, a equipe pode consultar os dados compatíveis. O Notegit suspende apenas as gravações que dependem da conversão, inclusive automações, e informa o motivo. Editar um cartão ou receber um evento do GitHub não dispara a migração.
3. Antes de gravar, o servidor confere novamente a permissão de administração e a revisão aprovada. Se o repositório tiver mudado, gera uma nova prévia e solicita nova aprovação.
4. A migração usa um commit exclusivo e preserva o conteúdo, os identificadores, os vínculos, os metadados desconhecidos e o histórico. O Notegit registra quem aprovou e identifica o commit para facilitar a conferência.
5. Se a conversão falhar antes do commit, a revisão original permanece intacta. Se uma falha for detectada depois, a recuperação deve preservar o histórico e as edições posteriores, conforme o [roteiro de manutenção](MANUTENCAO.md#validação-e-recuperação-de-migrações).

### Alternativas de migração consideradas

| Opção | Consequência |
| --- | --- |
| A. Atualizar automaticamente na primeira gravação que exigir o novo formato | A equipe continua trabalhando sem aguardar aprovação. Uma edição simples pode disparar uma conversão em todo o workspace. |
| B. Exigir aprovação de quem administra o workspace | O Notegit mostra uma prévia dos arquivos e das mudanças previstas. Até a aprovação, a leitura compatível continua disponível e as gravações que dependem da conversão ficam suspensas. |

## Gravação direta na branch do workspace

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementação parcial no protótipo.** Foi escolhida a **opção A**. No primeiro beta, o Notegit gravará as alterações do workspace por commit direto na branch de dados. Isso mantém a agilidade do Kanban e evita pedir à integração de dados permissão para abrir PRs.

Se a branch [exigir revisão por pull request](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-pull-request-reviews-before-merging) para a gravação da integração, o workspace ficará **somente para leitura**. O Notegit respeitará as proteções configuradas. A regra se limita ao repositório de dados. As [automações de PRs](#automação-de-tarefas-por-pull-request) nos projetos de código continuam no beta.

**Aplicação por delegação em 18/12/2026.** O Kanban individual usa o indicador [`protected` do GitHub](https://docs.github.com/en/rest/branches/branches#get-a-branch) na branch padrão do repositório de dados. Adotamos o bloqueio conservador para respeitar regras sem ampliar as permissões da integração. O indicador não identifica sozinho uma exigência de PR nem todas as exceções de uma regra. A distinção mais precisa continua pendente. A [prova integral em um workspace protegido](MANUTENCAO.md#kanban-com-pr-obrigatório) confirmou o bloqueio desde a ativação.

**Ensaio de 18/12/2026.** O responsável autorizou o repositório público com dados fictícios novos, uma aprovação obrigatória inclusive para administradores e a conexão à UaiTatu Dev com uma vaga local. Por delegação, isolamos a ativação em outro projeto Compose para preservar as vagas dos privados e consultamos a regra detalhada com a CLI de quem administra o treino. A App continua usando apenas suas permissões existentes. A regra diz respeito à branch dos dados. A revisão de PRs em projetos de código faz parte de outra etapa.

Após uma tentativa de mover cartão ou coluna sem confirmação, a interface descarta a prévia e tenta uma leitura independente com a sessão vigente. Só exibe a nova posição após conferir o acesso e a origem. Isso evita duplicar uma operação aceita cuja resposta se perdeu. Na escrita GraphQL, um erro de permissão junto de uma disputa de revisão interrompe a tentativa. Essa escolha preserva a gravação direta e não adiciona permissões ou mudanças no formato.

### Comportamento durante o bloqueio

- O aviso identifica a branch e explica a restrição. Quem tiver leitura poderá consultar os quadros e o histórico. [Quem administra o repositório de dados](#quem-pode-baixar-o-backup-pelo-site) também poderá baixar o backup pelo site. A interface desabilita alterações e arrastes que dependam de gravação.
- Se a restrição surgir durante uma movimentação e o GitHub recusar o commit, o cartão volta à posição confirmada e a interface explica o motivo. Uma falha de conexão sem confirmação exige conferir a revisão antes de tentar novamente.
- Enquanto a branch exigir PR, as automações não poderão mover ou encerrar cartões nesse workspace. Um merge no projeto de código não comprova que o cartão foi salvo. A interface informa quando a alteração não foi aplicada.
- A edição volta após o servidor confirmar que a gravação direta está disponível e que a pessoa tem permissão de escrita. A [aprovação de migrações](#aprovação-de-mudanças-no-formato-dos-arquivos) continua obrigatória para mudanças de formato.

### Alternativas de gravação consideradas

| Opção | Efeito para a equipe |
| --- | --- |
| A. Gravação direta no primeiro beta | O Notegit edita o quadro quando a branch permite commits diretos da integração. Se ela exigir um PR, o workspace fica disponível para consulta, conforme as permissões de leitura, com uma explicação sobre a restrição. |
| B. Aceitar também gravações por PR | Quando a branch exigir revisão, o Notegit propõe a alteração em um PR no repositório de dados. A mudança fica pendente até o merge. A integração de dados precisaria de [permissão para criar PRs](https://docs.github.com/en/rest/pulls/pulls#create-a-pull-request). |

## Recuperação de rascunhos neste dispositivo

**Decidida em 17/12/2026 pelo responsável pelo produto. Implementação local em 18/12/2026, com [provas isoladas](docs/testes/automacoes.md).** Foi escolhida a **opção B**. A recuperação será opcional e ficará **desativada por padrão**. Cada pessoa poderá ativá-la para sua conta no navegador e dispositivo em uso. A escolha permite recuperar uma descrição longa após perder a conexão e fechar a aba, sem guardar automaticamente textos privados em computadores compartilhados.

### Como recuperar uma edição

1. Com a opção desativada, o rascunho permanece na memória da aba durante a edição, inclusive em caso de conflito. Ao ativar a opção, a pessoa é informada de que uma cópia ficará no perfil local do navegador e poderá ser perdida se os dados do site forem apagados.
2. O navegador guarda o rascunho por conta, workspace e cartão, junto da revisão usada como base. A cópia fica separada do [cache do servidor](#cache-temporário-dos-cartões), do histórico do Git e do backup do workspace. A preferência não se propaga para outros dispositivos.
3. Ao voltar, a pessoa precisa estar autenticada na mesma conta e o Notegit verifica novamente o acesso ao workspace antes de mostrar qualquer conteúdo do rascunho. Se a verificação falhar, o conteúdo fica oculto. Uma falha temporária de conexão permite tentar novamente depois.
4. A pessoa pode recuperar ou descartar a edição. Se o cartão tiver mudado, ela poderá [comparar as versões](#continuidade-dos-dados). Recuperar o texto não gera um commit. Para gravar, continuam valendo a permissão de escrita e as [regras da branch](#gravação-direta-na-branch-do-workspace).
5. O navegador remove a cópia correspondente após a confirmação da gravação ou o descarte explícito. Ao desativar a opção, o Notegit informa se ainda há rascunhos locais e pede confirmação antes de apagá-los.

### Alternativas de recuperação consideradas

| Opção | Efeito para a pessoa |
| --- | --- |
| A. Manter apenas na memória da aba | A pessoa pode tentar salvar novamente enquanto a aba estiver aberta. Se a fechar, perde o texto ainda não salvo. |
| B. Oferecer recuperação opcional neste dispositivo | A pessoa escolhe se autoriza o navegador a guardar o rascunho localmente. Ao voltar, precisa entrar na mesma conta e ainda ter acesso ao workspace para recuperar o texto. |

## Código público e laboratório permanente

**Decidida pelo responsável em 22/12/2026.** Tornar público o repositório do aplicativo UaiTatu, conservar o nome técnico `notegit`, adotar GitHub Actions e manter apenas o laboratório permanente. Esta decisão substitui a [restrição anterior de visibilidade durante o beta](#código-privado-e-documentação-pública-dos-dados). A especificação pública dos dados continua independente do serviço. A decisão sobre uma licença de distribuição continua em aberto. Publicar o código não abre vagas, não implanta o site nem permite usar o repositório do aplicativo como destino de dados.

**Substituída apenas quanto ao nome do repositório.** A escolha de manter `notegit` deu lugar à [renomeação para `uaitatu`](#nome-do-repositório-do-aplicativo). As demais decisões continuam vigentes.

O responsável autorizou reescrever os cinco commits anteriores com o endereço `noreply` do GitHub e atualizar a `main` com verificação da ponta remota. Uma cópia privada preserva a história anterior. As referências históricas dentro dos guias acompanham o novo identificador da revisão anterior ao monorepo. Não publique o arquivo de correspondência nem o backup.

**Complemento autorizado pelo responsável em 22/12/2026.** Uma revisão antiga permaneceu consultável fora da `main` durante a primeira abertura. Para separar os históricos, recriar o repositório público no mesmo endereço, com novo ID, e enviar somente a branch revisada. Manter o original privado durante a troca e removê-lo após conferir a cópia privada e a nova publicação. Referências pelo nome continuam no mesmo endereço. Integrações vinculadas ao ID antigo exigem nova verificação. Acompanhe o [registro da troca](MANUTENCAO.md#publicação-do-código-e-laboratório-permanente).

**Por delegação.** Reservar um par privado do mesmo titular, um repositório de dados e outro de código fictício, para os ensaios de vínculos e eventos. Conservar o histórico dos ensaios desativados em arquivos Git locais privados. Não manter destinos remotos individuais por exercício. Quando o caso exigir uma organização, branch protegida ou repositório vazio, planejar um ensaio específico e uma limpeza própria. A [política de visibilidade dos vínculos](#visibilidade-dos-vínculos-no-beta) continua valendo.

O [fluxo de integração contínua](.github/workflows/verificar.yml) usa executores Linux padrão com leitura do código e sem segredos dos laboratórios. O [GitHub oferece Actions também no privado](https://docs.github.com/en/billing/concepts/product-billing/github-actions), com franquia conforme o plano. Os executores hospedados padrão são gratuitos em repositórios públicos. A [aula 39](docs/curso/39-publicacao-codigo.md) distingue a execução de testes da implantação de um servidor.

### Nome do repositório do aplicativo

**Decidida pelo responsável em 22/12/2026.** Usar [`uaitatu`](https://github.com/caranguejo-mg/uaitatu) para alinhar o endereço do código ao nome do produto. A decisão substitui o nome técnico mantido na [publicação inicial](#código-público-e-laboratório-permanente). Preservar o ID do repositório e o histórico. Atualizar os [remotos dos clones e os links](MANUTENCAO.md#renomeação-do-repositório-para-uaitatu). Os nomes históricos, as preferências já gravadas e os repositórios de laboratório continuam válidos.

### Uso moderado do GitHub Actions

[Guia de operação, economia e cenário privado](docs/operacao/github-actions.md) · [Medições](MANUTENCAO.md#tempo-da-suíte-completa) · [Exercício de planejamento](docs/curso/42-franquia-actions.md)

**Decisão do responsável em 22/12/2026.** Preservar a cobertura dos testes, priorizar provas locais e selecionar os trabalhos remotos de acordo com as alterações. Agrupar envios e evitar repetições desnecessárias. A meta mensal de planejamento é de 250 minutos equivalentes para o aplicativo. Ela considera outros projetos e uma reserva caso o código volte a ser privado. Os limites financeiros e alertas da conta são independentes dessa meta.

**Substituída.** A [primeira configuração](https://github.com/caranguejo-mg/uaitatu/blob/219f4d5428ba5a4fd8a5b1ba4cb04636bd26ca89/.github/workflows/verificar.yml) executava dois trabalhos completos até em atualizações de texto. A [configuração seletiva](.github/workflows/verificar.yml) mantém as provas e muda quando são executadas. A [decisão de publicação](#código-público-e-laboratório-permanente) continua vigente.

**Por delegação.** Usar uma máquina Linux por execução e somar os grupos de testes por arquivo. Para não perder mudanças de envios interrompidos, comparar a `main` com o último envio aprovado pelo mesmo workflow. A permissão adicional `actions: read` permite consultar esse histórico. O PR compara a integração proposta à respectiva base. Executar tudo para contratos, configuração compartilhada, histórico incerto, caminhos desconhecidos, tags `v*` e solicitações manuais. Antes de liberar, exigir uma prova completa da revisão candidata. A [aula 40](docs/curso/40-actions.md) demonstra a regressão que queremos evitar e o [manual](docs/testes/actions.md) explica a medição.

### Tempo e isolamento da suíte completa

**Decisão do responsável em 22/12/2026.** Reduzir o tempo da suíte completa preservando os cenários e suas verificações. Continua valendo a [seleção por alteração](#uso-moderado-do-github-actions). **Substituída** a preparação da [versão anterior](https://github.com/caranguejo-mg/uaitatu/blob/ac2650eae35a3976d7987ae7b8942a50b35a9e4d/.github/workflows/verificar.yml), que compilava o front duas vezes e iniciava um servidor para cada cenário simulado.

**Por delegação.** Manter um único trabalho e dividir o Chromium em dois processos nele. Cada processo reutiliza apenas a infraestrutura do front e do navegador. Cada cenário recebe uma API fictícia e um contexto limpos. Preservar o modo em série para diagnóstico e a integração separada com o Git. Medir os nomes, as falhas e o tempo da suíte antes de calcular o ganho.

O [Bake](docker-bake.hcl) compartilha as camadas das imagens e entrega uma compilação do front às duas provas. Apenas o envio à `main` alimenta o cache do projeto. O conteúdo reutilizável fica limitado aos contextos públicos de build, sem credenciais ou dados de laboratório. Executar novamente a auditoria do NuGet na prova .NET, a compilação do front, a tipagem e os testes selecionados. A [opção manual sem cache](docs/testes/actions.md#medir-a-suíte-completa) permite investigar problemas sem limpar o cache de outros projetos. Não há migração de dados.

## Código privado e documentação pública dos dados

**Substituída em 22/12/2026 quanto à visibilidade do código.** Consulte [código público e laboratório permanente](#código-público-e-laboratório-permanente). Abaixo, o registro original.

**Decidida em 17/12/2026 pelo responsável pelo produto.** Foi escolhida a **opção A**. O código-fonte do Notegit ficará privado durante o beta. A abertura do código e a escolha de uma licença poderão ser reavaliadas depois da validação do produto. O projeto continua hospedando o serviço e cada titular mantém o controle sobre os dados e a visibilidade do seu workspace.

O projeto disponibilizará publicamente a especificação dos arquivos e as instruções de cópia e recuperação. Uma equipe deve conseguir interpretar e recuperar seus dados sem acesso ao código do Notegit e sem depender da disponibilidade do site.

O [guia do formato](FORMATO.md) já acompanha o front em `/formato.md` e tem teste sem sessão. Ele cobre o formato atual do protótipo. Antes do beta, será preciso conferir a versão efetivamente entregue e publicar o guia separadamente. As atualizações devem preservar as instruções para formatos anteriores e incluir orientações de migração. Esta decisão não altera a visibilidade de nenhum repositório.

### Alternativas de distribuição consideradas

| Opção | Consequência |
| --- | --- |
| A. Código privado durante o beta | Publicar a especificação dos arquivos e as instruções de recuperação. A equipe pode reavaliar a abertura do código depois de validar o produto. |
| B. Código aberto desde o beta | Preparar o código para publicação, escolher uma licença e documentar como revisar e contribuir. A comunidade poderá examinar a implementação das integrações e propor mudanças. |

## Suporte sem acesso ao conteúdo

**Decidida em 17/12/2026 pelo responsável pelo produto. Opção A. Validação técnica pendente para o beta.** O suporte investigará falhas com diagnósticos técnicos sem conteúdo, códigos de erro e exemplos fictícios. O produto não dará ao suporte uma forma de abrir workspaces privados, assumir a identidade de um cliente ou consultar o conteúdo por outros meios, mesmo a pedido de quem administra o workspace.

### O suporte poderá abrir um workspace privado?

Se um cartão aparecer na coluna errada, a pessoa com acesso confere o histórico no próprio ambiente. Ela pode informar se houve uma gravação e reproduzir os passos com cartões fictícios. O suporte não pede convites, cópias dos arquivos, capturas do quadro, credenciais ou logs brutos. O processamento automático dos arquivos pelo serviço continua sujeito às [regras de retenção](#cache-temporário-dos-cartões).

Esta escolha preserva o controle do titular e evita um canal adicional de acesso. Certos problemas poderão demorar mais para ser reproduzidos. Se faltarem evidências, o suporte registra a limitação e propõe um teste isolado. O [roteiro de atendimento e validação](docs/operacao/suporte.md) detalha os cuidados, inclusive para agentes de IA.

### Alternativas de suporte consideradas

| Opção | Consequência |
| --- | --- |
| A. Suporte sem acesso ao conteúdo privado | O suporte usa códigos de erro, informações técnicas sem conteúdo dos cartões e exemplos fictícios. Alguns problemas exigirão que o cliente ajude a reproduzi-los. |
| B. Acesso temporário autorizado | Quem administra o workspace pode conceder leitura a uma pessoa específica do suporte por um período limitado. O produto precisará registrar as consultas, permitir revogação e encerrar o acesso automaticamente. |

O assistente recomendou **A** para o primeiro beta pela possibilidade de investigar problemas sem criar um caminho adicional de acesso aos dados privados dos clientes. A alternativa de acesso temporário foi descartada.

### Detalhes do PR e recuperação do consumidor

**Escolhas de implementação em 18/12/2026 por delegação.** Complemento ao [processamento de eventos](#processamento-de-eventos-e-recuperação). Os novos campos são opcionais. Preserve os volumes juntos antes de atualizar o consumidor único. Se precisar voltar a uma versão antiga, desligue o consumidor e mantenha a cópia atual até conferir a compatibilidade dos diários e das reservas.

- A administração do workspace pode habilitar título, link ou ambos por par ativo após revisar as condições. Começam desligados a cada nova aprovação do par. O instante da escolha evita publicar detalhes novos por causa de eventos atrasados. A opção exige leitura confirmada no evento, mantém títulos em texto literal e só gera link com origem HTTPS validada. O fragmento contém IDs técnicos e a referência, sem credencial. A sessão e a autorização no workspace continuam obrigatórias. A descrição publicada pode permanecer no histórico do projeto. Uma mudança de opção não reescreve os checkboxes já emitidos.
- Cada marcador com dados adicionais incorpora o resumo SHA-256 do trecho gerado para reconhecer uma edição da linha sem gravar o título no diário. A marcação original sem dados continua aceita. A mudança da branch de origem ou a exclusão invalida marcadores exclusivos daquela branch. Uma indicação independente no corpo continua valendo. Exigimos evidência da criação autorizada da nova branch. Uma renomeação sem essa evidência pode exigir indicar a tarefa na descrição.
- Uma [revisão dispensada](https://docs.github.com/en/webhooks/webhook-events-and-payloads#pull_request_review) afeta só o ID vigente da pessoa que revisou. A permissão de mover vem de quem dispensou. Sincronizar ou reabrir invalida aprovações locais e preserva pedidos de mudança ainda em vigor. O resultado orienta a coluna. A elegibilidade para merge é determinada pelo GitHub.
- Para separar o recebimento do restante do serviço, o [proxy opcional](compose.ingresso.yaml) aceita apenas POST no caminho exato em loopback, com teto igual ao da API. Essa preparação não publica a demonstração nem contrata hospedagem. Os [ensaios de entrega](docs/testes/ensaio-local.md) usam imagens compiladas e limites de recursos escolhidos para repetibilidade local. A quantidade de vagas depende das medidas no candidato real.
- Para recuperar entregas, usamos o [cursor da API](https://docs.github.com/en/rest/apps/webhooks#list-deliveries-for-an-app-webhook) em até vinte páginas de cem por consulta. Esse teto limita o custo de procurar a última entrega. A [janela recente do GitHub](https://docs.github.com/en/webhooks/testing-and-troubleshooting-webhooks/viewing-webhook-deliveries) é finita. Se o último ID puder ter expirado por inatividade, só admitimos uma fronteira temporal com uma consulta completa recente. Sem evidência, paramos antes do primeiro efeito. O [diagnóstico da instância](MANUTENCAO.md#processamento-das-entregas) informa categoria e instante para a administração dos dados. Evitamos contagens e identificação de outros projetos.

### Túnel temporário para dados fictícios

**Decisão por delegação em 18/12/2026.** O responsável delegou a escolha de como avaliar HTTPS sem contratar infraestrutura. Escolhemos o [Quick Tunnel da Cloudflare](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) para uma [prova opcional](docs/testes/ensaio-local.md#túnel-temporário-com-dados-fictícios). Ele fornece um nome temporário sem conta ou domínio próprio. O endereço é público enquanto o conector funciona, pode mudar a cada execução e não tem garantia de disponibilidade. Por isso, o ensaio padrão continua local.

A Cloudflare termina o HTTPS e pode observar o corpo, a assinatura e os metadados de rede. O script só envia uma mensagem inventada e assina com um segredo recém-gerado. A API fica numa rede interna, com chaves inválidas e volume próprio. Somente o Nginx compartilha uma rede com o conector. O script encerra o acesso após a prova. Nenhuma migração ou alteração das instalações existentes é necessária.

Essa escolha se limita ao transporte fictício. Para [eventos das Apps](docs/testes/automacoes.md#ensaio-externo-com-duas-apps), mantemos o requisito de HTTPS sob controle da equipe e a proibição de encaminhar eventos privados a serviços de terceiros. A hospedagem do beta permanece em aberto.

### HTTPS local para o laboratório público

**Decisão por delegação em 18/12/2026.** O responsável pediu uma prova com entregas do GitHub a custo zero e delegou a escolha do meio. O computador de teste tinha IPv6 público e IPv4 local. A [documentação do GitHub](https://docs.github.com/en/webhooks/about-webhooks) ainda excluía IPv6 para envio de webhooks. Evitamos mudar o roteador ou contratar um endereço.

Para o [laboratório público fictício](docs/testes/tls-local.md), usamos [OpenTunnel v0.7.0](https://github.com/anomalyco/opentunnel/tree/v0.7.0) com uma rota aleatória. A chave privada do certificado fica no cliente local em memória temporária. O cliente termina o TLS e envia a requisição ao Nginx numa rede Docker exclusiva. Comparamos o certificado público local ao apresentado pela internet e mantivemos a validação TLS no GitHub. Essa comparação é uma observação do nosso cliente. O GitHub valida o certificado de forma independente.

O serviço de encaminhamento controla o domínio, a emissão e o encaminhamento, observa metadados de conexão e pode deixar de oferecer a rota. Não há compromisso de disponibilidade ou de custo futuro. Limitamos a prova a um webhook temporário de repositório público, com dados inventados, sem aprovar hospedagem ou exposição de eventos privados. O [Quick Tunnel](#túnel-temporário-para-dados-fictícios) continua restrito a mensagens geradas pelo script. O [ensaio das duas Apps](docs/testes/automacoes.md#ensaio-externo-com-duas-apps) mantém a exigência de revisar todas as instalações e autorizar os efeitos. Não há mudança no formato dos dados nem migração.

### Exceção para eventos do par privado de treinamento

**Autorizada pelo responsável em 18/12/2026 e encerrada na mesma data.** A [decisão do laboratório público](#https-local-para-o-laboratório-público) limitava a prova ao webhook de um repositório com dados inventados. Essa entrega não aparece no histórico da GitHub App usado pelo consumidor. Para validar o ciclo inteiro, o titular autorizou explicitamente uma exceção temporária para um único par privado fictício, com vínculo, cartões, branches, PR e merge de treinamento. Não houve convites, publicação, ampliação de permissões ou gastos. O [registro de manutenção](MANUTENCAO.md#automações-reais-de-branch-pr-e-merge) inclui a restauração da configuração.

**Execução por delegação.** Confirmamos uma instalação da App de código com um único projeto, a chave TLS local e o certificado externo. O provedor do túnel controla o domínio e pode observar metadados de conexão. Não recebeu os PEMs das Apps. A rota ficou limitada ao receptor assinado. O back usou uma rede com saída para o GitHub, separada do conector. A autorização não se estende a outros repositórios ou novas execuções. A restrição para dados privados em operação e a [decisão sobre o Quick Tunnel](#túnel-temporário-para-dados-fictícios) continuam vigentes.

No login individual, a página de entrada passa a declarar `same-origin` para que o POST do formulário carregue a origem necessária à proteção contra requisições de outro site. O transporte OAuth mantém `no-referrer` e a API continua exigindo a origem exata. A [regressão no navegador](docs/curso/03-login-github.md#quando-o-teste-http-passa-e-o-botão-falha) motivou a correção. Não há mudança de formato, credenciais ou permissões.

### Revisão temporária em duas contas

**Autorizada pelo responsável em 18/12/2026 e encerrada na mesma data.** A [exceção anterior](#exceção-para-eventos-do-par-privado-de-treinamento) já havia terminado. O responsável autorizou nova execução no mesmo par pessoal privado fictício, com OpenTunnel, TLS local e convites temporários à conta de treinamento. O operador do domínio pode observar metadados. O convite permite escrita e leitura do histórico de cada repositório. O acesso começou só no código e foi ampliado aos dados depois da primeira revisão. Não houve ampliação das permissões das Apps.

Por delegação, usamos um projeto Compose separado com outro volume, um PR sem merge e somente os eventos de PR e revisão. Preservamos o diário anterior e os históricos. A [prova com duas contas](MANUTENCAO.md#revisões-reais-com-duas-contas) confirmou a [regra de autorização por evento](#permissão-para-movimentar-cartões-por-automação). A autorização terminou com a retirada dos dois acessos, do vínculo e da exposição externa. Não altera os critérios de produção nem autoriza nova execução.

### Revogação de escrita em uma entrega pendente

**Correção por delegação em 19/12/2026.** A [escrita de quem realizou a ação](#permissão-para-movimentar-cartões-por-automação) continua obrigatória. Uma perda de acesso observada pelo consumidor limita a própria entrega em todas as tentativas seguintes. A permissão concedida depois não deve transformar o pedido antigo em uma nova autorização. Antes da correção, o diário podia preservar a escrita inicial quando a comparação seguinte falhava. Três testes reproduziram a gravação indevida após devolver a escrita.

Para preservar o estado anterior à tentativa, o consumidor recarrega o último diário salvo, exige a mesma versão de vínculo e o mesmo evento pendente, reduz leitura e escrita conforme a permissão observada e interrompe o ciclo. Não avança o cursor nessa recusa. Mantivemos os campos existentes. Não há migração ou mudança de permissão das Apps. A medida depende de a perda ser observada e registrada. Não torna atômicas a leitura da permissão e a escrita no GitHub.

**Exceção autorizada pelo responsável e encerrada em 19/12/2026.** A [autorização da aula anterior](#revisão-temporária-em-duas-contas) havia terminado. A nova prova usou o mesmo par privado fictício, convites temporários com escrita para a conta de treino, acesso aos históricos, OpenTunnel com chave TLS local e exposição de metadados ao operador do domínio. Por delegação, isolamos a pausa na cópia de desenvolvimento e limitamos a escuta a PR e revisão. O titular retirou o acesso aos dados durante a pausa. O [registro de manutenção](MANUTENCAO.md#revogação-durante-o-processamento-de-uma-revisão) documenta o fechamento sem merge e a limpeza. Não autoriza novas execuções.
