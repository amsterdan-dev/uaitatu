# Primeiro grupo do UaiTatu

**Avaliação de 19/12/2026. Entrada pública pausada.** Mantemos zero novas liberações. O número de workspaces sustentáveis ainda é desconhecido. A [escolha do Cloud Run](../../DECISOES.md#cloud-run-e-futura-vps) substituiu a exigência inicial de custo zero. Ainda falta medir e aprovar o custo de operação. A avaliação não alterou instalações, credenciais, repositórios do GitHub ou vagas existentes.

## Revisão dos oito critérios

A numeração corresponde ao [roteiro do beta](../../BETA.md#como-validar-o-primeiro-beta). As provas reais vêm dos laboratórios autorizados das etapas 2 e 3. A primeira rodada foi local. A rodada seguinte mediu uma sessão contra o GitHub real a partir de uma API local. Nenhum dos ensaios anteriores mantém autorização de acesso temporário ou túnel ativo.

| Critério | Evidência disponível | O que falta antes de abrir |
| --- | --- | --- |
| 1. Entrada e acesso | [Criação guiada](../testes/criacao-guiada.md) pessoal e em organização, instalação, ativação, [duas contas](../testes/escrita-dupla.md) e [revogação](../testes/revogacao.md) reais. Fila e pausa em simulação. | Ensaiar a fila de ponta a ponta no destino, incluindo reserva anterior à instalação, retomada, identidade e revogação com a configuração pública. |
| 2. Kanban e histórico | Escrita real, [PR obrigatório](../../MANUTENCAO.md#teste-da-branch-de-dados) em repositório público e [rascunhos](../../MANUTENCAO.md#teste-de-recuperação-de-rascunhos), concorrência, conflito e recuperação em testes locais. | Conferir a [autoria nas duas visibilidades](../../MANUTENCAO.md#teste-de-identificação-nas-mensagens-de-commit) e interrupção de uma alteração no ambiente candidato. A branch pública protegida só demonstrou leitura. Repetir a recuperação opcional de rascunhos em dois perfis. |
| 3. Vínculo e eventos | [Duas administrações](../../MANUTENCAO.md#duas-administrações-e-migração-real), [branch, PR, checkbox e reenvios](../testes/eventos-reais.md) com Apps reais. | Repetir com navegador fechado e servidor ocioso. Exercitar entregas durante troca de administração, desconexão, novas aprovações e mudanças de titular e visibilidade. |
| 4. Regras antes do merge | [Revisões de duas contas](../../MANUTENCAO.md#revisões-reais-com-duas-contas), fechamento sem merge e [perda de escrita durante o processamento](../../MANUTENCAO.md#revogação-durante-o-processamento-de-uma-revisão) reais. | Completar a [matriz de eventos](../testes/automacoes.md) no destino. Separar fork, dois PRs ativos, dispensa de revisão, troca de origem, referências privadas, proteções e dependências. |
| 5. Conclusão e retomada | [Merge interrompido](../../MANUTENCAO.md#teste-de-merge-recuperado-após-falha), [reversão e reabertura seletiva](../testes/reversao.md) com dados reais de treino. | Exercitar destinos alternativos, permissões de quem integra e retomada após perda do servidor. Validar retenção das entregas e tratamento de lacunas. |
| 6. Portabilidade e infraestrutura | [Revogação no backup](../../MANUTENCAO.md#revogação-administrativa-durante-o-backup), [restauração e reconexão](../testes/restauracao.md) reais. [Carga, backup concorrente e restauração](../testes/capacidade.md) locais. | Medir acesso e download simultâneos por HTTPS, custo total, tráfego, espaço temporário, limites das Apps e recuperação do banco no provedor. |
| 7. Guia público | [Guia](../../FORMATO.md) conferido byte a byte no front compilado sem login. [Recuperação local do formato numerado](../../MANUTENCAO.md#recuperação-do-workspace-numerado). | Conferir URL pública definitiva e restauração independente com o guia e o bundle da versão publicada. |
| 8. Atendimento | Códigos fixos e testes com conteúdo sintético em API, diário, navegador e logs locais. | Fazer o [exercício de suporte](suporte.md#teste-de-privacidade-para-o-beta) com pessoas e sistemas reais de atendimento, usando somente marcadores de treino. |

As duas Apps estão cadastradas. O OAuth de desenvolvimento e os webhooks temporários não comprovam a operação permanente. Ainda é preciso configurar callback, segredo, URL de eventos, HTTPS e restrições de acesso do ambiente de entrega. O risco de uma edição simultânea da descrição durante o PATCH e as condições de continuidade do diário estão no [guia operacional](../../MANUTENCAO.md#processamento-das-entregas). [Recorrências e demais entregas adiadas](../../BETA.md#o-que-fica-para-depois) permanecem fora desta avaliação.

## O que a carga local revelou

A [rodada compilada](../../MANUTENCAO.md#capacidade-local-e-opções-de-hospedagem) terminou 450 leituras e 90 criações sem perder o estado no reinício. Com cem cartões, passar de oito para dezesseis clientes aumentou o p95 de 818 para 1.869 ms. A vazão permaneceu próxima de 12 leituras por segundo. A CPU da API esteve próxima do teto de um núcleo nesses dois lotes e o pico de memória acumulado ficou em 86,4 MiB dos 512 MiB configurados. A variação após reiniciar e o custo externo abaixo impedem converter os dezesseis clientes em vagas.

## Custo de consultar o GitHub

O [teste de integração](../../back/tests/UaiTatu.Tests/GitHubCapacityTests.cs) ativa um repositório fictício e muda a revisão e só então começa a contar as chamadas de uma leitura completa e de sete repetições. A árvore legada tem um Markdown por cartão, sem índice ou arquivos auxiliares. Há duas páginas de instalações e duas de repositórios. Com [autorização antes da leitura e antes da entrega](../../back/src/UaiTatu.Infrastructure/IndividualRepository.cs), cada conferência usa quatro páginas, os detalhes do repositório, a branch e uma consulta GraphQL. Somam-se árvore, histórico e um download por conteúdo distinto.

| Cartões | Conteúdos distintos | Chamadas REST | Consultas GraphQL |
| ---: | ---: | ---: | ---: |
| 10 | 10 | 24 | 2 |
| 100 | 1 | 15 | 2 |
| 100 | 100 | 114 | 2 |
| 500 | 500 | 514 | 2 |

O [leitor](../../back/src/UaiTatu.Infrastructure/GitHubActivation.cs) agrupa por SHA em lotes de até seis e limita a 500 arquivos gerenciados, 256 KiB por arquivo e 4 MiB no total. Índice, configuração e outros arquivos também ocupam esse espaço. A [operação individual](../../back/src/UaiTatu.Api/AccessEndpoints.cs) tem até 45 segundos, encurtados pela sessão. O simulador responde em memória. O limite de arquivos não garante que uma leitura remota termine a tempo.

Na medição original de cem conteúdos distintos, oito leituras completas pela mesma pessoa consumiam **912 chamadas REST e 16 consultas GraphQL**. A [franquia REST pessoal de referência](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) é compartilhada e costuma ser de 5.000 chamadas por hora. Quarenta e três leituras completas iguais gastariam 4.902 chamadas, antes de gravações e outros usos. Há limites secundários, [pontos do GraphQL](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api) e orçamentos separados das instalações. Contar consultas GraphQL não mede pontos. O consumidor também consulta o registro de entregas em segundo plano. Contabilize esse tráfego mesmo sem usuários conectados.

### Mesma revisão dentro de dois minutos

**Comparação em 19/12/2026 com provedor simulado.** O [cache em memória](../../MANUTENCAO.md#leituras-repetidas-no-kanban-individual) evita a árvore e os downloads repetidos. Cada atualização ainda consulta o histórico e faz duas verificações de acesso. A coluna anterior projeta oito vezes o custo de uma leitura completa da aula 33. A coluna atual soma oito operações sequenciais medidas pelo teste de integração.

| Cartões | Conteúdos distintos | REST antes | REST agora | Economia |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 10 | 192 | 115 | 77 |
| 100 | 1 | 120 | 106 | 14 |
| 100 | 100 | 912 | 205 | 707 |
| 500 | 500 | 4.112 | 605 | 3.507 |

Os quatro casos conservaram 16 consultas GraphQL. No exemplo de cem conteúdos, a economia de 77,5% depende de uma sessão, mesma revisão, sete repetições dentro do prazo e espaço disponível. Uma sessão diferente, uma edição ou expiração pode exigir nova leitura completa. Duas consultas simultâneas que começam sem cópia podem fazer os mesmos downloads. A simulação não mede a latência de rede nem a franquia efetivamente debitada.

### Uma sessão com o GitHub real

Em 19/12/2026 a [medição local com acesso remoto](../../MANUTENCAO.md#hospedagem-privada-e-cotas-reais) somou 79 chamadas REST e 16 consultas GraphQL nas oito primeiras leituras de seis conteúdos distintos. As sete repetições ainda levaram de 4,11 a 4,72 segundos no servidor. Antes de ampliar a carga, investigue o tempo das conferências de acesso e do histórico, preservando as duas verificações. Não use o saldo da instalação para prever quanto a pessoa pode consultar. O [manual](../testes/hospedagem.md) separa as provas e explica o tratamento de janelas incompatíveis.

**Prioridade técnica.** Medir no [ambiente candidato](../testes/capacidade.md#ensaio-no-ambiente-candidato) a distribuição de arquivos, os intervalos entre atualizações, o custo de leitura inicial, repetições, escrita e eventos e a memória total com várias sessões. Seguir o [roteiro de revogação com cache](../testes/leituras-repetidas.md#ensaio-externo-antes-da-abertura). A medição de Git local está [registrada separadamente](../../MANUTENCAO.md#capacidade-local-e-opções-de-hospedagem).

## Hospedagem examinada em 19/12/2026

**Triagem histórica com teto zero.** A [configuração atual](../testes/cloud-run.md) usa uma chamada agendada para o processamento com o navegador fechado. Inclua também o banco, a rede, os segredos, o agendador, as imagens, os registros e as cópias na estimativa.

| Opção | Evidência do fornecedor | Avaliação |
| --- | --- | --- |
| [Render gratuito](https://render.com/docs/free) | 750 horas mensais por workspace, suspensão após 15 minutos sem tráfego de entrada e disco local efêmero. | Os dois serviços separados sempre ativos pediriam 1.488 horas no pior mês. A suspensão interrompe a consulta independente de eventos e o disco local perde o estado operacional. Descartado nesse arranjo. |
| [Cloud Run](https://docs.cloud.google.com/run/docs/configuring/billing-settings) | CPU por requisição não sustenta a consulta contínua em repouso. A cobrança por instância considera o ciclo de vida. Mesmo o [limite de gastos](https://docs.cloud.google.com/billing/docs/how-to/budgets-spend-caps) pode ser aplicado com atraso e gerar excedente cobrado. | Falta garantia de custo máximo zero para todo o conjunto, inclusive armazenamento e rede. Descartado nesse arranjo. |
| [Oracle Cloud Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) | A1 ARM com 1.500 horas de OCPU e 9.000 GB-h por mês, armazenamento em bloco de 200 GB incluindo inicialização e saída de 10 TB por mês. Há risco de indisponibilidade regional e retomada por ociosidade em sete dias. [Condições da conta e do período de teste](https://www.oracle.com/cloud/free/faq/). | Candidata para investigação, sem contratação. Uma VM com 2 OCPUs e 6 GB por 744 h usaria 1.488 horas de OCPU e 4.464 GB-h. Sobram só 12 horas de OCPU para sobreposição no mês. Conferir recursos já usados, conta sem migração paga, ARM, TLS, cópias e recuperação após retomada. |

Por [delegação](../../DECISOES.md#hospedagem-privada-para-medir-a-etapa-4), a Oracle foi a primeira candidata ao [ensaio privado](../testes/hospedagem.md#ensaio-na-oracle-cloud). O [adiamento da implantação](../../DECISOES.md#adiamento-da-implantação-externa) suspendeu essa investigação. As cotas podem mudar. Revalidar antes de criar recursos. Não contar créditos promocionais, disponibilidade de uma máquina pessoal ou um túnel temporário como serviço contínuo. Uma VM isolada é ponto único de falha. A cópia do Git do participante não recupera a fila, os vínculos ou o diário do UaiTatu.

## Saída do provedor

A [direção do produto](../../DECISOES.md#cloud-run-e-futura-vps) prevê uma VPS da Hostinger quando houver orçamento. A data de migração está aberta. Mantenha o ambiente local independente de APIs exclusivas de hospedagem. O [roteiro de portabilidade](../testes/mudanca-servidor.md) já passou entre volumes locais com dados fictícios. Falta demonstrar a recuperação externa entre máquinas. Conta, preço e capacidade da VPS futura serão avaliados na época da contratação.

## Condições para voltar a avaliar vagas

1. Confirmar custos, alertas e procedimento de parada. Verificar HTTPS controlado, uma única implantação ativa e recuperação independente da tabela `public.uaitatu_state_v1` e das chaves protegidas. Na instalação antiga os arquivos correspondentes são `/data/beta/admissions-v1.json` e `/data/beta/deliveries-v1.json`. Guardar credenciais separadamente. Reinício exige novo login.
2. Aplicar o [manual no ambiente candidato](../testes/capacidade.md#ensaio-no-ambiente-candidato), concluir os oito itens e registrar falhas e recuperação. Medir picos e consumo sustentado por operação. Para cada franquia descontar uso fixo, consumo dos ativos e margem de recuperação antes de dividir pelo custo adicional de um workspace no mesmo período. Usar o menor resultado e conferir à parte as cotas por pessoa e instalação.
3. Até haver evidência, manter `UAITATU_BETA_CAPACITY=0`. O valor é um teto acumulado de liberações. Reduzi-lo pausa novas liberações e conserva as anteriores. Confirmar a fila antes e depois da mudança. Registrar revisão, tamanho proposto, margem e critério de parada antes de abrir qualquer grupo.
