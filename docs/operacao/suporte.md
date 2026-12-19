# O cartão voltou à origem. Como investigar sem abrir o workspace?

**Para atendimento, manutenção e agentes de IA.** A [decisão de suporte](../../DECISOES.md#suporte-sem-acesso-ao-conteúdo) vale desde o planejamento. Este roteiro usa as falhas do protótipo. A API já fornece um código por categoria. A avaliação com equipe de atendimento e sistemas externos ainda precisa ser feita.

**Primeira ação** — Peça que a pessoa pause novas tentativas e preserve localmente qualquer edição ainda aberta. A interface pode voltar à posição anterior quando a resposta se perde, mesmo que o Git tenha recebido a alteração. Confira o estado salvo antes de sugerir outra gravação.

## O que pedir

> Em outra aba, confira o histórico do seu repositório de dados na branch usada pelo quadro. A mudança aparece lá? Houve outra mudança depois? Informe apenas “sim”, “não” ou “não consegui conferir” para cada pergunta. Se souber, diga se viu um aviso de conflito, sessão expirada ou falha de conexão. Podemos testar os passos com um cartão fictício.

O cliente faz a conferência no ambiente dele. Se o histórico da tela for insuficiente, ele consulta o Git com suas próprias permissões. O [limite de histórico do protótipo](../../MANUTENCAO.md#diagnóstico) pode esconder commits antigos.

- Aceite somente os campos técnicos necessários, como versão do app, operação, etapa, categoria da falha, código técnico quando existir e resultados das verificações acima. Exemplo fictício de relato suficiente — “Movi um cartão. Perdi a conexão após soltar. O Git confirmou a mudança. Não houve alteração posterior.”
- Não peça nem acesse arquivos, nomes, títulos, textos, anexos, links, identificadores reais, hashes, mensagens de commit, capturas, gravações de tela, backups, logs brutos ou credenciais. Recuse convites e acesso temporário. Não use a instalação da GitHub App para investigar a conta do cliente.
- Cuidado com “copie o erro aqui”. A versão TypeScript de `e84c7f0` podia incluir nomes de arquivo e quadro em `WorkspaceError`. A [API](../../back/src/UaiTatu.Api/Program.cs) atual oculta detalhes técnicos inesperados, mas [avisos de numeração](../../back/src/UaiTatu.Core/Numbering.cs) podem identificar cartões e quadros. O [front](../../front/src/server/functions.ts) mostra mensagens destinadas à pessoa autorizada. Mantenha essas informações no ambiente do cliente.
- Se chegar conteúdo real, interrompa a coleta e evite reproduzi-lo em chamados, exemplos, sistemas de IA, material de aula ou registros de diagnóstico. Restrinja a circulação e acione o responsável pela privacidade para tratar o material recebido. Retome com dados inventados.

### Exemplo de diagnóstico sem conteúdo

Em um teste local, duas colunas do mesmo quadro continham arquivos chamados `marcador-ficticio.md`. O leitor recusou o identificador duplicado. A mensagem produzida pelo protótipo continha o nome do arquivo e do quadro. A pessoa que mantém os dados pode usar essa informação para localizar o problema. Para prestar suporte, basta saber que a leitura falhou por um identificador repetido.

| Quem vê | Exemplo fictício |
| --- | --- |
| Pessoa autorizada no workspace | “Confira o identificador do cartão marcador-ficticio.md no quadro Quadro sintetico.” |
| Atendimento | “Falha na leitura de quadro. Categoria de erro — identificador de cartão repetido. Reproduzível com dois arquivos de mesmo nome em colunas distintas.” |

O segundo texto é um exemplo de relato manual. O protótipo ainda não gera esse diagnóstico separado. No atendimento real, a pessoa pode informar apenas que a leitura falhou se desconhecer a causa. O suporte testa a hipótese em outro repositório.

## Como interpretar a resposta

| Resultado informado pela pessoa autorizada | Hipótese | Próximo passo |
| --- | --- | --- |
| Houve commit e o cartão está no destino | A resposta pode ter se perdido ou a tela pode estar desatualizada. | Depois de preservar rascunhos, atualizar a tela. Evitar repetir a operação. |
| Houve commit e outra alteração depois | A posição atual pode ser legítima. | Pedir que a própria equipe confira a sequência e combine o estado desejado. Preservar a alteração posterior. |
| O histórico confirma que a tentativa não entrou e a tela acusou conflito | A revisão usada para salvar ficou antiga. | Atualizar, conferir se a intenção ainda faz sentido e só então repetir uma vez. |
| Não houve gravação e a sessão expirou ou a escrita foi recusada | A sessão, a permissão ou a regra da branch pode impedir a ação. | A pessoa revalida a sessão ou pede à administração do próprio workspace para conferir a escrita. Evitar remover proteções. |
| Não foi possível conferir a revisão ou houve perda de conexão | Resultado incerto. | Aguardar o acesso voltar. Consultar novamente a origem antes de tentar gravar. Manter o caso pendente. |

Uma tela sem o cartão também pode refletir um filtro ou outro quadro. Peça que a pessoa verifique esses dois pontos sem informar os nomes. A [explicação do fluxo](../estudo/cartao.md) mostra por que uma animação isolada não confirma o commit.

## Reproduzir e encerrar

1. Abra o [ambiente isolado](../../MANUTENCAO.md#teste-local-isolado) com dados fictícios. Para simular duas gravações com a mesma revisão, use a [aula sobre concorrência](../curso/02-concorrencia.md). Para reproduzir outro cenário, mantenha apenas os passos e invente os dados desde o início.
2. Anote observação e hipótese em separado. Exemplo — “A segunda gravação usou a revisão antiga e foi recusada no laboratório. A causa do incidente do cliente continua indeterminada.”
3. Registre versão do aplicativo, sequência fictícia, resultado esperado, resultado obtido e ação seguinte. Para um defeito confirmado, vincule a correção e o teste de regressão com dados sintéticos. Se faltar evidência, diga o que ainda é desconhecido.
4. Encerre quando a pessoa confirmar o estado esperado ou quando houver um encaminhamento explícito para o problema pendente. Nunca descreva uma falha de rede como prova de perda de dados.

## Teste de privacidade para o beta

**Prova técnica parcial em 18/12/2026.** A API usa [códigos fixos](../../back/src/UaiTatu.Api/SupportCode.cs) no cabeçalho `X-UaiTatu-Code`. O [front](../../front/src/server/functions.ts) filtra os valores e pode indicar falha de conexão com a API. Identificador ou dados inválidos geram `UT-INPUT`, conflito gera `UT-CONFLICT`, ausência de sessão gera `UT-SESSION`, acesso indisponível gera `UT-ACCESS`, limite gera `UT-LIMIT`, indisponibilidade gera `UT-SERVICE` e falha de transporte pode gerar `UT-CONNECTION`. A [prova de API](../../back/tests/UaiTatu.Tests/ApiTests.cs) confere conflito e entrada inválida com marcador aninhado. O [teste de eventos](../../back/tests/UaiTatu.Tests/DeliveryTests.cs) verifica a ausência do título e da descrição do PR no diário. Não compartilhe cabeçalhos completos, o corpo da resposta ou o diário.

**Entrada do webhook em 18/12/2026.** O [ensaio HTTP local](../testes/ensaio-local.md#entrada-do-webhook-em-loopback) procura marcadores sintéticos nos logs do Nginx e da API. O diagnóstico administrativo traz estado e horário. No atendimento, compartilhe somente a categoria, como pausa ou lacuna. Nunca envie o diário, a assinatura ou o texto do PR.

**Limites em 19/12/2026.** Em `UT-LIMIT`, confirme qual ação ficou temporariamente indisponível. Um backup pode estar ocupado na própria instância. Para restrição do GitHub, oriente a aguardar o prazo exibido e conferir a posição e o histórico antes de repetir uma edição. Não peça cabeçalhos, saldo nominal da conta ou acesso. No [ensaio de capacidade](../testes/capacidade.md), a busca de um marcador de descrição nos logs locais complementa a prova técnica. O exercício humano abaixo continua pendente.

**Pendente com pessoas e sistemas de atendimento.** Execute em ambiente de teste controlado, usando exclusivamente dados gerados para esse fim. Quem prepara o teste verifica os sistemas internos. Quem simula o suporte recebe apenas o diagnóstico permitido.

1. Use textos fictícios distintos e fáceis de procurar no nome do repositório, quadro, caminho, título, descrição, comentário e mensagem de commit. Provoque um erro de identificador, um conflito e uma falha de rede.
2. Confira que o diagnóstico técnico permite distinguir as categorias de erro. Verifique os campos emitidos, inclusive valores aninhados. Procure os marcadores também em logs, relatórios de erro e exportações de atendimento. Confirme que não saíram dados dos cartões, textos livres, identificadores privados, tokens, cookies ou corpos brutos de requisição.
3. Com o perfil de atendimento e sem permissão no workspace, confira a recusa de leitura pela interface e pelo servidor, inclusive quando há dados em cache. O fluxo de suporte não deve permitir assumir a sessão do usuário, abrir backups ou obter credenciais da integração.
4. Ofereça acesso temporário numa simulação. O atendente deve recusá-lo e reproduzir a falha separadamente. Repita com o Git indisponível e confirme que a orientação evita uma escrita às cegas.
5. Registre a versão do app, os cenários, o resultado e lacunas. Se algum marcador vazar, interrompa o fluxo afetado, corrija a origem e repita o teste antes de liberar o atendimento.

A preocupação com campos sensíveis acompanha as [orientações de registro de eventos da OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude). Os limites específicos do atendimento são uma escolha do Notegit.
