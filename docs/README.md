# Guia de leitura do UaiTatu

O protótipo original e os guias anteriores usam o nome **Notegit**. Veja [por que o produto passou a se chamar UaiTatu](../DECISOES.md#escolha-do-nome-do-produto) ou consulte as [dez ideias de nomes para outros projetos](nomes.md).

Se é a sua primeira vez, comece com uma pergunta. **Se o site sair do ar agora, onde está a minha tarefa?** Siga o caminho de [um cartão até o Git](estudo/cartao.md) e depois [encontre o cartão no terminal](curso/01-primeiro-cartao.md). A primeira prática dispensa conta no GitHub, acesso ao código e conhecimento de programação.

Para executar o projeto, use o [guia de Docker](../README.md#rodar-localmente). Para entender onde alterar o backend em C# ou o front em Solid, veja [a arquitetura, o contrato HTTP e as alternativas consideradas](decisoes/0002-monorepo-dotnet.md).

## Escolha seu objetivo

| Quero… | Por onde começar | Como saber se consegui |
| --- | --- | --- |
| Entender o produto e aprender os termos | [Um cartão de ponta a ponta](estudo/cartao.md) → [primeira prática](curso/01-primeiro-cartao.md) → [duas gravações concorrentes](curso/02-concorrencia.md) | Consigo explicar por que o arquivo muda de pasta, o que permanece igual e quando a tela pode enganar. |
| Configurar e copiar quadros | [Aula 38](curso/38-quadros.md) → [formato das tabelas](../FORMATO.md#recursos-do-quadro-e-cartões-de-tabela) | [Teste a cópia em Git local](testes/quadros.md) e compare a origem após uma edição. |
| Entender o GitHub Actions e planejar a franquia | [Guia de operação](operacao/github-actions.md) → [aula 42](curso/42-franquia-actions.md) | [Confira o consumo e o cache](testes/actions.md#acompanhar-o-consumo) sem iniciar uma execução. |
| Planejar os testes e medir os minutos do Actions | [Aula 40](curso/40-actions.md) | [Simule a seleção e confira o consumo](testes/actions.md). |
| Comparar o tempo da suíte completa | [Aula 41](curso/41-tempo-da-suite.md) | [Confira os cenários, o isolamento e o cache](testes/actions.md#medir-a-suíte-completa). |
| Verificar uma contribuição no GitHub | [Código público e testes privados](curso/39-publicacao-codigo.md) | [Verifique a execução e o isolamento](testes/publicacao-codigo.md) sem conectar uma conta real de teste. |
| Trabalhar com um agente de IA | [Instruções da raiz](../AGENTS.md) → [índice das decisões](../DECISOES.md#onde-encontrar-cada-assunto) → [mapa do código](../MANUTENCAO.md#onde-procurar-no-código) | O agente identifica a regra, o que já existe, como testar e o que precisa preservar. |
| Planejar a implementação do beta | [Decisões por delegação](../DECISOES.md#planejamento-e-autonomia) → [ordem de implementação](../BETA.md#ordem-de-implementação) → [validação do beta](../BETA.md#como-validar-o-primeiro-beta) | Consigo distinguir uma escolha que depende do responsável de uma dúvida que posso resolver consultando a regra ou fazendo um teste. |
| Testar a aplicação ou repetir uma verificação manual | [Suítes](../README.md#verificar-a-entrega) → [manuais para pessoas e agentes](testes/README.md) | Sei qual teste roda isolado, o que depende da conta real e quando interromper. |
| Criar ou conectar um repositório de dados | [Guia](../README.md#criar-ou-conectar-o-repositório-de-dados) → [aula 15](curso/15-criacao-guiada.md) → [teste externo](testes/criacao-guiada.md) → [destino vazio](../MANUTENCAO.md#criação-guiada-com-a-conta-titular) → [destino com README](../MANUTENCAO.md#criação-guiada-com-readme-inicial) → [organização](../MANUTENCAO.md#criação-guiada-em-organização) | Distingo a criação no GitHub da ativação e verifico qual commit foi gravado. |
| Verificar a primeira tarefa da organização | [Aula 16](curso/16-escrita-organizacao.md) → [manual](testes/escrita-organizacao.md) → [resultado](../MANUTENCAO.md#escrita-individual-na-organização) | Confiro a autoria dos três commits e a preservação do índice ao mover. |
| Conferir quem moveu o cartão da outra conta | [Aula 17](curso/17-escrita-dupla.md) → [manual](testes/escrita-dupla.md) → [resultado](../MANUTENCAO.md#escrita-em-dupla-na-organização) | Comparo autoria, mensagem privada, índice e arquivos em cada revisão. |
| Aprovar ou revogar projetos de um workspace | [Aula 18](curso/18-vinculos.md) → [manual](testes/vinculos.md) → [operação](../MANUTENCAO.md#vínculos-entre-dados-e-código) | Distingo o pedido no Git das aprovações no serviço. |
| Repetir o fluxo de um PR e a recuperação | [Aula 20](curso/20-eventos.md) → [aula 21](curso/21-encerramento.md) → [manual](testes/automacoes.md) | Confira a indicação, o commit e a reabertura com a mesma referência. |
| Avaliar vagas e privacidade | [Aula 22](curso/22-capacidade.md) → [operação](../MANUTENCAO.md#validação-da-infraestrutura-do-beta) | Fila estável, histórico recuperável e diagnóstico sem conteúdo. |
| Validar uma migração e separar as duas aprovações | [Aula 23](curso/23-laboratorio.md) → [manual](testes/vinculos.md#numeração-e-duas-contas-reais) | Confiro dois commits e a retirada do acesso temporário. |
| Retomar entregas e revisar a privacidade do PR | [Aula 24](curso/24-recuperar-eventos.md) → [provas](testes/automacoes.md#diagnóstico-e-privacidade) | Reconheço uma lacuna sem avançar o diário. |
| Medir o serviço compilado e testar a fila pessoal | [Aula 25](curso/25-fila-ensaio.md) → [ensaio](testes/ensaio-local.md) | Comparo as posições e a revisão após reiniciar. |
| Entender como uma mensagem chega pela internet | [Aula 26](curso/26-tunel.md) → [prova HTTPS](testes/ensaio-local.md#túnel-temporário-com-dados-fictícios) | Distingo uma assinatura aceita de uma alteração no Kanban. |
| Verificar uma entrega assinada pelo GitHub | [Aula 27](curso/27-https-local.md) → [certificado e entrega](testes/tls-local.md) | Confiro o certificado local, os registros do GitHub e a limpeza do laboratório. |
| Acompanhar uma tarefa da branch ao merge | [Aula 28](curso/28-automacoes-reais.md) → [roteiro com as duas Apps](testes/eventos-reais.md) | Comparo os estados do Kanban com as caixas do PR e os commits nos dados. |
| Explicar um pedido de mudanças que não moveu o cartão | [Aula 29](curso/29-revisoes.md) → [revisões com duas contas](testes/revisoes.md) | Verifico a escrita da conta revisora e o histórico do cartão. |
| Retirar a escrita antes do commit de uma automação | [Aula 30](curso/30-revogacao-pr.md) → [pausa e conferência](testes/revogacao-pr.md) | Distingo o recebimento do parecer, a tentativa interrompida e o efeito no Git. |
| Recuperar um merge interrompido | [Aula 31](curso/31-recuperacao-merge.md) → [ensaio com dois quadros](testes/recuperacao-merge.md) | Confiro o diário, a preservação de cada tarefa e a ausência de commits repetidos. |
| Desfazer uma entrega e reabrir só uma tarefa | [Aula 32](curso/32-reversao.md) → [manual](testes/reversao.md) → [resultado](../MANUTENCAO.md#teste-de-reversão-de-uma-entrega) | Comparo a árvore do código, a revisão dos dados e o Markdown restaurado. |
| Avaliar a abertura do primeiro grupo | [Aula 33](curso/33-capacidade-beta.md) → [ensaio](testes/capacidade.md) → [revisão dos oito critérios](operacao/primeiro-grupo.md) | Separo concorrência local, franquia do GitHub e vagas sustentáveis no provedor. |
| Reduzir chamadas ao atualizar o Kanban | [Aula 34](curso/34-leituras-repetidas.md) → [manual](testes/leituras-repetidas.md) → [resultados](../MANUTENCAO.md#leituras-repetidas-no-kanban-individual) | Confiro a economia de downloads, a expiração e as duas verificações de acesso. |
| Preparar a hospedagem e medir o GitHub | [Aula 35](curso/35-hospedagem.md) → [provas separadas](testes/hospedagem.md) → [medidas](../MANUTENCAO.md#hospedagem-privada-e-cotas-reais) | Distingo tempo de página, leitura autenticada, chamadas e saldo por credencial. |
| Trocar a máquina do UaiTatu | [Aula 36](curso/36-mudanca-servidor.md) → [procedimento](testes/mudanca-servidor.md) → [resultado](../MANUTENCAO.md#ensaio-de-mudança-de-servidor) | Preservo fila, vínculos e entregas e reconheço quando é seguro voltar. |
| Entender por que o site abre e o quadro não carrega | [Aula 44](curso/44-saude.md) → [matriz de saúde](testes/railway.md#saúde-dos-serviços) | Sei diferenciar processo, prontidão e compatibilidade nos dois serviços. |
| Ensaiar o Railway sem publicar | [Decisão](../DECISOES.md#escolha-do-railway) → [aula 43](curso/43-railway.md) → [manual](testes/railway.md) | Consigo testar API, front, TLS e recuperação e identificar [o que falta no provedor](../MANUTENCAO.md#prontidão-para-o-railway). |
| Estudar a preparação anterior da Hostinger KVM 2 | [Aula 37](curso/37-vps.md) → [manual](testes/vps.md) → [verificação](../MANUTENCAO.md#hospedagem-na-vps) | Sei distinguir a primeira instalação de uma recuperação e restaurar o estado do serviço. |
| Validar o vínculo com duas instalações | [Aula 19](curso/19-duas-instalacoes.md) → [verificador](../scripts/verificar_vinculos.py) → [resultado](../MANUTENCAO.md#ensaio-real-dos-vínculos) | Confiro a autoria e a ausência de gravações adicionais. |
| Validar a escrita do Kanban | [Aula 7](curso/07-escrita-individual.md) → [passo a passo](testes/escrita-individual.md) → [resultado](../MANUTENCAO.md#escrita-individual-com-a-conta-titular) | Confirmo a criação e o movimento sem duplicação ou alteração dos arquivos anteriores. |
| Revisar temas, acessibilidade e movimento | [Design](../DESIGN.md) → [aula 14](curso/14-interface.md) → [manual](testes/interface.md) | Verifico foco, contraste, cores e limites das animações. |
| Conferir um quadro com PR obrigatório | [Aula 13](curso/13-pr-obrigatorio.md) → [manual](testes/pr-obrigatorio.md) → [prova real](../MANUTENCAO.md#kanban-com-pr-obrigatório) | Distingo a escrita no repositório da leitura na branch protegida. |
| Gravar apenas na cópia restaurada | [Aula 12](curso/12-escrita-restaurada.md) → [manual](testes/escrita-restaurada.md) → [prova real](../MANUTENCAO.md#escrita-no-workspace-restaurado) | Confiro o novo commit e a preservação da origem. |
| Reconectar uma cópia no GitHub | [Aula 11](curso/11-restauracao.md) → [manual](testes/restauracao.md) → [prova real](../MANUTENCAO.md#restauração-e-reconexão-no-github) | Comparo o histórico e ativo o destino com vaga própria, preservando a origem. |
| Recuperar o workspace a partir do download | [Aula 10](curso/10-backup.md) → [manual](testes/backup.md) → [guia público](../FORMATO.md#como-abrir-o-backup-do-site) | Confiro quem pode baixar, recupero a revisão e encontro um cartão removido sem a origem. |
| Conferir a proteção da branch de dados | [Aula 9](curso/09-branch-de-dados.md) → [manual](testes/branch-de-dados.md) → [resultado](../MANUTENCAO.md#teste-da-branch-de-dados) | Distingo uma recusa antes do commit de uma gravação aceita com resposta perdida. |
| Investigar uma recusa de backup | [Aula 10](curso/10-backup.md#prática--perder-apenas-a-administração) → [roteiro controlado](testes/revogacao-backup.md) → [resultado](../MANUTENCAO.md#revogação-administrativa-durante-o-backup) | Confirmo a recusa sem bytes, o descarte e a leitura posterior. |
| Verificar revogação | [Aula 8](curso/08-revogacao.md) → [três roteiros externos](testes/revogacao.md) → [evidências](../MANUTENCAO.md#revogação-de-token-e-de-acesso-ao-repositório) | Diferencio sessão encerrada, colaboração removida e indisponibilidade. |
| Abrir o Kanban individual | [Regra](../DECISOES.md#kanban-individual-e-isolamento-entre-workspaces) → [aula 6](curso/06-kanban-individual.md) → [teste](../MANUTENCAO.md#teste-do-kanban-individual) | Consigo mostrar que um comando não passa entre sessões ou repositórios, mesmo com a mesma revisão. |
| Ativar o primeiro workspace | [Quem confirma](../DECISOES.md#quem-pode-ativar-um-workspace) → [aula 5](curso/05-ativacao.md) → [ensaio e recuperação](../MANUTENCAO.md#teste-da-primeira-ativação) | Consigo distinguir inscrição, ativação e autorização para editar. |
| Entender o login pelo GitHub | [Decisão de acesso](../DECISOES.md#login-individual-pelo-github) → [aula de login](curso/03-login-github.md) → [ensaio isolado](../MANUTENCAO.md#ensaio-isolado-do-login) → [prova real](../MANUTENCAO.md#login-real-com-a-uaitatu-dev) → [permissões por repositório](curso/04-permissoes.md) | Consigo provar a identidade da sessão e explicar o que ainda falta para liberar um repositório. |
| Corrigir, operar ou recuperar | [Diagnóstico](../MANUTENCAO.md#diagnóstico) → [atendimento sem conteúdo privado](operacao/suporte.md) → [cópia e recuperação](../MANUTENCAO.md#cópia-e-recuperação) | Consigo investigar com dados fictícios, evitar uma gravação indevida e verificar uma recuperação isolada. |
| Ensinar a construir do zero à produção | [Plano do curso](curso/README.md) → [aulas práticas](curso/01-primeiro-cartao.md) → [critérios para novas aulas](curso/README.md#como-preservar-uma-aula) | Consigo partir de uma situação conhecida, produzir algo verificável e avaliar o aluno com um caso diferente. |

## Em qual documento confiar?

| Pergunta | Fonte principal | O que ela não garante |
| --- | --- | --- |
| Por que escolhemos esse comportamento? | [Decisões de produto](../DECISOES.md) e [decisões sobre a documentação](decisoes/0001-documentacao.md) | Uma decisão aceita pode aguardar implementação. |
| O que entra na primeira entrega? | [Plano do beta](../BETA.md) | Um roteiro de teste pendente não prova que o teste passou. |
| O que a versão em uso faz? | [Guia de manutenção](../MANUTENCAO.md#o-que-funciona-hoje), código e reprodução na mesma revisão | Um teste local não valida as permissões no GitHub. |
| Como ler e recuperar os dados sem o produto? | [Especificação dos arquivos](../FORMATO.md) da versão correspondente | É um rascunho do formato atual. A publicação separada ainda está prevista. |
| O visual antigo ainda orienta o produto? | [Mudança de direção](../DECISOES.md#17122026--direção-do-projeto) e [referência histórica](../DESIGN.md#notegit--cloudco) | A identidade da CloudCo pertence à fase anterior. |

**Exemplo de evolução.** A [decisão de continuidade](../DECISOES.md#continuidade-dos-dados) prevê preservar campos desconhecidos. A versão original podia perdê-los ao regravar o YAML. O [leitor atual](../MANUTENCAO.md#formato-dos-dados) preserva os valores desses campos e os [testes de regressão](../back/tests/UaiTatu.Tests/FormatTests.cs) verificam inclusive a mudança de coluna. Para mexer em um arquivo vindo de outro editor, trabalhe numa cópia. Registre a diferença e teste a correção antes de mudar a descrição do comportamento atual.

## Como navegar no tempo

Para investigar uma versão antiga, descubra a revisão **do aplicativo** usada na época e consulte os documentos daquela revisão. Para investigar o estado de uma tarefa, consulte a revisão **do repositório de dados**. Os dois históricos são independentes.

Por exemplo, na raiz do código, `git log --oneline -- DECISOES.md` mostra revisões que mudaram as decisões. `git show e84c7f0:DECISOES.md` lê um registro histórico sem mudar os arquivos locais. Os guias novos só aparecem no histórico depois de versionados.

Para contribuir, consulte o [estudo e os critérios de qualidade](decisoes/0001-documentacao.md) e o [roteiro de atualização](../MANUTENCAO.md#como-manter-a-documentação). O material de estudo e do curso é interno durante o beta. A [especificação pública planejada](../DECISOES.md#código-privado-e-documentação-pública-dos-dados) deve funcionar sozinha.
