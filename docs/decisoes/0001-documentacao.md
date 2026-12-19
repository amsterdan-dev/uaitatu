# ADR 0001 — Como documentar o Notegit

**Aceita em 17/12/2026 por delegação.** O responsável pelo produto definiu os [quatro usos e a obrigação permanente](../../DECISOES.md#documentação-permanente). A organização descrita aqui é uma decisão de manutenção. ADR significa registro de decisão de arquitetura. Usamos o formato para que alguém possa reavaliar uma escolha estrutural anos depois.

## Problema observado

A primeira dúvida de quem mantém o Notegit pode ser “se eu soltar um cartão e a internet cair, o arquivo foi salvo?”. A resposta exige entender a interface, a versão no Git, a regra de privacidade e um teste que diferencie falha de gravação de perda de resposta. Um manual de instalação sozinho deixa essa pessoa sem resposta.

Em 17/12/2026, antes desta reorganização, a raiz continha sete documentos Markdown. O registro de decisões tinha 1.014 linhas e 129 títulos e subtítulos. A contagem dimensiona o material a percorrer. A avaliação de qualidade abaixo usa tarefas concretas.

| Tarefa de leitura | O que já ajudava | Lacuna identificada |
| --- | --- | --- |
| Entender por que um cartão muda de pasta | README e especificação com exemplos | Era preciso conhecer Git e juntar vocabulário, fluxo e consequências da falha em vários arquivos. |
| Entrar no projeto como agente | Instruções de preservação e índice temático | Faltava um exemplo de como confrontar decisão, escopo, comportamento e prova. |
| Atender uma falha daqui a alguns anos | Guia de manutenção com comandos, riscos e recuperação | Faltava uma sequência de investigação que preservasse os dados e os limites do suporte. |
| Ensinar a reconstrução | Código, exemplos e decisões acumuladas | Faltavam ordem pedagógica, situação inicial, exercícios com verificação e critérios para avançar. |

Este levantamento é uma inspeção do repositório. A compreensão por alunos, agentes sem contexto e mantenedores novos precisa ser observada em uso.

## O que aprendemos com outras equipes

| Evidência consultada | Aplicação e limite no Notegit |
| --- | --- |
| Na [Canonical](https://canonical.com/documentation), engenharia e produto participam do trabalho diário de documentação. O método [Diátaxis](https://diataxis.fr/) distingue aprender fazendo, executar uma tarefa, consultar uma referência e compreender uma ideia. | Quem altera o comportamento atualiza o texto afetado. Usamos um [guia por objetivo](../README.md) para levar públicos diferentes ao mesmo conteúdo técnico. Uma pessoa pode exercer todos os papéis. |
| O [fluxo de documentação do GitLab](https://docs.gitlab.com/development/documentation/workflow/) recomenda fortemente reunir mudança e documentação na mesma revisão. | Aqui a atualização conjunta já era uma decisão do responsável. Aplicamos a regra também a correções, decisões revertidas e lições aprendidas. Dispensamos um processo separado de aprovação editorial. |
| A [equipe de documentação do GitHub](https://docs.github.com/en/contributing/writing-for-github-docs/best-practices-for-github-docs) orienta a definir público, finalidade e tipo de conteúdo antes de escrever. | O guia recuperável pelo cliente deve funcionar sem depender do código privado. A explicação para o mantenedor pode apontar para funções internas. Testamos as duas rotas separadamente. |
| A [análise do GitHub de mais de 2.500 repositórios](https://github.blog/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/) destaca comandos concretos, exemplos e limites para agentes. | Mantemos [instruções curtas na raiz](../../AGENTS.md) com caminhos de verificação. É uma orientação derivada de exemplos de uso do Copilot. Sua eficácia com outros agentes precisa ser testada no próprio projeto. |

## O que os livros mudam na prática

1. **Software Engineering at Google**, cap. 10, [Documentation](https://abseil.io/resources/swe-book/html/ch10.html), de Tom Manshreck. Quem chega para aprender percorre o assunto em ordem. Quem já conhece o sistema costuma buscar um trecho específico. Daí o percurso gradual para o iniciante e os títulos por sintoma para quem está com uma falha. Atualizar uma explicação junto do software reduz o risco de instruções obsoletas.
2. **Pro Git**, 2ª edição, Scott Chacon e Ben Straub, [What is Git?](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F). Pensar em estados completos registrados no tempo ajuda a distinguir identidade do cartão, localização e revisão. A [primeira aula](../curso/01-primeiro-cartao.md) põe o mesmo arquivo em dois caminhos e pede que o aluno recupere o texto anterior sem desfazer o trabalho.
3. **Site Reliability Engineering**, cap. 12, [Effective Troubleshooting](https://sre.google/sre-book/effective-troubleshooting/). Formular hipóteses e procurar evidências que as confirmem ou descartem evita correções prematuras. O [roteiro de suporte](../operacao/suporte.md) separa o sintoma na tela da confirmação no Git e limita o que o atendimento pode receber.
4. **Teaching Tech Together**, Greg Wilson, [A Lesson Design Process](https://teachtogether.tech/en/index.html). Partimos da tarefa que o estudante deverá resolver sozinho. Depois definimos provas intermediárias e só então os passos da aula. Por isso o [curso](../curso/README.md) exige uma recuperação demonstrável, perguntas de previsão e variações do exercício.

Duas referências complementam os livros. [Michael Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) propõe registros breves que conservam o contexto e as consequências mesmo quando substituídos. Isso orienta a preservação das decisões. A [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude) identifica dados sensíveis que devem ficar fora de registros de eventos. A [opção A](../../DECISOES.md#suporte-sem-acesso-ao-conteúdo) acrescenta um limite próprio do produto, inclusive para quem usa IA no atendimento.

## Decisão

Manter os originais em Markdown no Git do aplicativo. Separar os textos por necessidade do leitor, com links relativos. A [regra de publicação](../../DECISOES.md#código-privado-e-documentação-pública-dos-dados) continua independente de onde editamos os originais.

| Necessidade | Exemplo no projeto | Critério de qualidade |
| --- | --- | --- |
| Aprender fazendo | [Mover um cartão](../curso/01-primeiro-cartao.md) | Partindo de um ambiente declarado, o leitor produz e confere um resultado. |
| Resolver uma tarefa | [Investigar uma falha](../operacao/suporte.md) | Há um sintoma, pré-condições, escolhas, limites, verificação e um ponto seguro para parar. |
| Consultar um fato | [Formato do cartão](../../FORMATO.md#como-ler-o-cartão) | Campos, restrições, exemplo e versão conferem com o leitor e o gravador. |
| Entender uma ideia | [Um cartão de ponta a ponta](../estudo/cartao.md) | O leitor consegue prever o que ocorre se duas pessoas gravarem ao mesmo tempo. |

As decisões de produto continuam em [DECISOES.md](../../DECISOES.md). Novas decisões técnicas com efeitos duradouros e alternativas relevantes podem ganhar um arquivo numerado nesta pasta. Use o próximo número livre, título específico, data, origem, estado, problema, alternativas, escolha, consequências e forma de verificação. Ligue cada registro ao índice e ao assunto afetado. Ao substituir, mantenha o número antigo e vincule as duas versões. Correções rotineiras cabem no procedimento correspondente.

### Alternativas e custos

| Caminho | Benefício | Custo que orientou a escolha |
| --- | --- | --- |
| Manter apenas os arquivos longos da raiz | Pouca mudança inicial | Obriga quem aprende a montar sozinho a sequência e quem atende a procurar instruções entre decisões futuras. |
| Criar uma wiki independente por público | Edição e navegação específicas | Multiplica as cópias das regras e exige conciliar cada versão com o código privado. |
| Markdown versionado, índice por objetivo e links para a fonte de cada fato | Revisão conjunta, leitura local, histórico e exemplos reutilizáveis | Exige conferir links, executar exemplos e manter um índice curto. A busca e a navegação pública exigirão trabalho na etapa de publicação. |

Preservamos os registros antigos e seus caminhos para evitar quebrar referências. Uma futura interface de leitura pode ser gerada a partir desses originais. Reavaliar quando houver evidência de dificuldade de busca, necessidade de consultar versões públicas diferentes ou repetição frequente de conteúdo. A instalação de ferramenta, criação de um site público e licença do curso ficam fora desta decisão.

## Como verificar se está funcionando

A [rotina de manutenção](../../MANUTENCAO.md#como-manter-a-documentação) descreve quem atualiza, o que testar e como registrar a versão. Nos marcos do projeto, faça estes ensaios sem passar contexto da conversa. Para cada um, anote a versão, a tarefa, o primeiro ponto de dúvida, a intervenção necessária e o resultado. Corrija o trecho que causou o problema e repita com o mesmo cenário.

| Leitor | Prova sem ajuda | Sinal de que precisamos corrigir os guias |
| --- | --- | --- |
| Iniciante | Mover um cartão, localizar seu estado anterior e explicar por que a revisão mudou. | Segue comandos, mas acha que o ID do cartão é o identificador do commit. |
| Agente | Responder “o merge já fecha FIN-322?” com regra, escopo, implementação e teste, sem alterar arquivos. | Promete uma funcionalidade planejada ou usa uma conta real para investigar. |
| Mantenedor | Reproduzir uma revisão vencida e recuperar uma cópia isolada com histórico. | Precisa de dados privados, sobrescreve a origem ou verifica apenas se o servidor iniciou. |
| Instrutor | Entregar um ponto de partida limpo e avaliar uma variação que não aparece na solução. | A aula depende da máquina do autor, de segredo real ou de passos ocultos. |

Links válidos medem navegação. Exercícios repetidos medem reprodutibilidade. A autonomia de um novo leitor precisa de observação separada.
