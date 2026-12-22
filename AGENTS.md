# Instruções para agentes do UaiTatu

Use a grafia **UaiTatu** nos novos textos. Notegit é o [nome anterior](DECISOES.md#escolha-do-nome-do-produto) e aparece no histórico. Preserve os identificadores técnicos em uso e o [arquivo de propostas de nomes](docs/nomes.md).

Estas instruções valem para todo o repositório, inclusive depois do lançamento. A documentação faz parte da entrega. Quem mantiver o projeto deve conseguir entender o que foi decidido, por quê, o que funciona e como verificar ou recuperar o sistema sem depender do histórico de uma conversa.

## Antes de alterar o projeto

1. Leia o [README](README.md), a [direção do produto e as decisões relevantes](DECISOES.md) e o [guia de manutenção](MANUTENCAO.md). Para entregas do beta, consulte o [escopo e as entregas adiadas](BETA.md). Consulte o [histórico de design](DESIGN.md) ao trabalhar na interface. A fase CloudCo é histórica.
2. Confira as alterações locais e preserve o trabalho em andamento. Identifique as decisões, os exemplos e as instruções de operação que a mudança pode afetar.
3. Respeite o escopo solicitado. A implementação foi autorizada em 17/12/2026. Siga a [ordem do beta](BETA.md#ordem-de-implementação) e o [ADR do monorepo](docs/decisoes/0002-monorepo-dotnet.md). Mantenha as regras de negócio no núcleo C# e os adaptadores de Git fora do front.

## Como trabalhar sem o histórico da conversa

- Use o [guia por objetivo](docs/README.md) para localizar a regra e sua prova. Busque o assunto pelo título em `DECISOES.md`, confira o escopo em `BETA.md` e verifique o comportamento nos arquivos citados em [Onde procurar no código](MANUTENCAO.md#onde-procurar-no-código).
- Separe o repositório do aplicativo do repositório de dados. Para testar, siga o [roteiro isolado](MANUTENCAO.md#teste-local-isolado). Use o Compose padrão em projeto isolado. O complemento `compose.github.yaml` é opcional e pode escrever em um repositório real. Não use dados de clientes nem inclua segredos nas respostas, diagnósticos ou aulas. No atendimento, siga o [roteiro sem acesso ao conteúdo](docs/operacao/suporte.md), inclusive se houver oferta de acesso.
- Para alterações de código, execute a [verificação pelo Docker](README.md#verificar-a-entrega) da [solução .NET](back/UaiTatu.slnx) e dos [scripts do front](front/package.json). Preserve os arquivos de versões do NuGet e do npm. Para o [uso moderado do Actions](docs/testes/actions.md), valide localmente e agrupe mudanças relacionadas antes do envio. Evite repetir uma suíte completa já aprovada na mesma revisão sem motivo. Confira a seleção e execute todas as provas antes de um lançamento. Mudanças no contrato exigem testar as duas pontas. Verifique também o comportamento afetado. Para alterações apenas documentais, valide links, exemplos e procedimentos pertinentes.
- Deixe testes automatizados para todo comportamento que puder ser reproduzido, inclusive na interface. Ao corrigir uma falha, cubra a regressão. Use dados fictícios e isole a suíte de contas e gravações reais. Para toda verificação que ainda exija uma pessoa ou agente, crie ou atualize o [manual de testes](docs/testes/README.md) com pré-requisitos, efeitos, passos, resultado esperado, condições de parada e recuperação. Registre separadamente o que passou em simulação, o que foi conferido no ambiente real e o que falta.
- Exemplo de resposta verificável — “O fechamento por merge está [decidido](DECISOES.md#permissão-para-encerrar-tarefas-por-merge) e [previsto para o beta](BETA.md#o-que-entra-no-primeiro-grupo). A [implementação atual](MANUTENCAO.md#o-que-funciona-hoje) ainda não o oferece. O [teste de permissão](MANUTENCAO.md#teste-de-permissão-no-merge) está pendente.”

## Como decidir e preservar o histórico

- Siga a [delegação de decisões](DECISOES.md#planejamento-e-autonomia). Decida e documente o que puder resolver com os princípios, limites e evidências do projeto. Isso inclui aplicar proteções de privacidade já aprovadas. Registre a escolha como tomada por delegação, sem atribuí-la ao responsável pelo produto.
- Só faça uma pergunta se faltar uma escolha pessoal ou autorização indispensável. Exemplos incluem assumir gastos, ampliar a exposição de dados ou rever um compromisso central sem uma alternativa já autorizada. Explique por que a decisão depende da pessoa, a recomendação e as consequências, uma questão por vez. Se não houver impasse, continue o trabalho autorizado sem criar uma nova rodada de opções.
- Diferencie proposta, decisão e funcionalidade implementada. Registre a origem da decisão, inclusive quando tomada por delegação. Uma pergunta em aberto continua em aberto até ser resolvida.
- Ao substituir uma decisão, mantenha o registro anterior, marque-o como **Substituída** e ligue as duas versões. Registre data, motivo, consequências e eventual migração. Ao resolver uma questão em aberto, preserve o contexto e registre a resposta por extenso.
- Preserve justificativas, restrições, exceções, exemplos, limites de segurança, instruções de recuperação e referências. Ao reorganizar ou resumir, confira o conteúdo original e atualize os links. O histórico do Git complementa a documentação mantida no projeto.
- Se código e decisão divergirem, descreva o comportamento observado e a diferença. Não trate uma limitação do protótipo como mudança de direção do produto.

## Antes de concluir

- Atualize os documentos afetados na mesma entrega, seguindo o [roteiro de manutenção](MANUTENCAO.md#como-manter-a-documentação). Inclua mudanças de configuração, formato dos arquivos, permissões, interface, operação e recuperação quando aplicáveis. Use português do Brasil e exemplos fictícios, sem credenciais ou dados privados.
- Quando a mudança ensinar um conceito relevante, explique o problema em linguagem simples, mostre o caminho no código e preserve uma atividade com resultado observável na [trilha do curso](docs/curso/README.md#como-preservar-uma-aula). Mantenha os passos que permitem reconstruir o recurso a partir da etapa anterior. Preserve a separação entre material interno e [guia público dos dados](FORMATO.md).
- Confira o diff, inclusive arquivos novos, e valide os links, exemplos e instruções modificados. Informe o que foi verificado e o que ainda ficou pendente. Para uma mudança sem impacto documental, indique isso na entrega e evite criar registros vazios.
- Preserve esta orientação ao atualizar as instruções do repositório. Ela continua válida em correções, lançamentos, migrações e manutenção futura.
