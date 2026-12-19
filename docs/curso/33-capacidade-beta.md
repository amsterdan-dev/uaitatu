# Aula 33 — Quantas vagas cabem no beta?

Na [aula 32](32-reversao.md), o Git provou o que aconteceu com duas tarefas. Agora Ana quer convidar mais equipes. O computador leu dezesseis cópias de um quadro ao mesmo tempo. Bruno sugere oferecer dezesseis vagas.

**Desafio.** Descubra o que muda quando o quadro cresce de dez para cem cartões. Explique a Bruno como uma pessoa sozinha pode gastar quase toda a sua franquia de consultas. Entregue uma tabela com a duração, o custo no GitHub, o resultado da restauração e as provas que ainda faltam.

## Prepare a bancada

Comece pelo código da aula 32, com o formato 2, os limites da [aula 22](22-capacidade.md) e as imagens da [aula 25](25-fila-ensaio.md). Use Linux, Docker Compose, Python 3 e Git. O Node 24, o .NET 10 e o navegador Chromium rodam dentro das imagens. Os exercícios locais dispensam conta no GitHub. A [ficha da medição](../../MANUTENCAO.md#capacidade-local-e-opções-de-hospedagem) identifica a versão usada.

Antes de executar, faça duas previsões. Se dez cartões virarem cem, o tempo será dez vezes maior? Se cem arquivos tiverem o mesmo texto, quantas vezes o servidor precisa baixar aquele conteúdo?

## Construa o exercício em quatro passos

1. Sobre [compose.ensaio.yaml](../../compose.ensaio.yaml), retire as portas com `!reset []` e marque a rede interna como em [compose.capacidade.yaml](../../compose.capacidade.yaml). No [controlador Python](../../scripts/capacidade.py), sorteie um nome e confira os serviços, volumes, recursos e variáveis antes de criar dados. [Testes negativos](../../scripts/test_capacidade.py) mostram por que o controlador recusa uma montagem do computador ou URL inesperada.
2. Parta da [leitura simples](../../scripts/ensaio_local.mjs). No [cliente de carga](../../scripts/carga_local.mjs), guarde a revisão inicial. Crie cada cartão com um novo identificador, usando a revisão devolvida pela operação anterior. Distribua os cartões pelos três quadros. Só depois dispare os leitores com `Promise.all`. Cada cliente espera sua resposta antes de pedir outra. Compare o estado inteiro e repita depois de reiniciar. Execute na raiz do projeto.

```sh
python3 -B scripts/capacidade.py
```

3. Leia [CapacityTests](../../back/tests/UaiTatu.Tests/CapacityTests.cs). Inicie o bundle antes das consultas paralelas, mantenha as posições da fila com o teto zerado, restaure em outra pasta e confira a ponta da branch e a integridade dos objetos. Compare o tamanho do bundle com o total de bytes de resposta. Um guarda objetos e histórico comprimidos. O outro soma todas as cópias recebidas.
4. No [teste da integração](../../back/tests/UaiTatu.Tests/GitHubCapacityTests.cs), faça o provedor fictício gerar caminhos distintos. Varie quantos identificadores de conteúdo, os SHAs, aparecem na árvore. Use `Interlocked.Increment` porque vários downloads podem terminar juntos. Conte REST e GraphQL separadamente, depois da ativação. Execute o [filtro do .NET e do navegador](../testes/capacidade.md#backup-e-respostas-simuladas).

## Leia as medidas

Anote uma linha por lote. Use as colunas cartões, clientes simultâneos, leituras, p95, máximo, bytes e pico de memória. Ordene os tempos do menor para o maior. Em 80 leituras, a posição 76 cobre 95% da amostra. Ainda há quatro observações depois dela. Compare os dois lotes de oito clientes com cem cartões. Ambos devem devolver o mesmo quadro. A duração pode variar com caches, aquecimento e outras tarefas da máquina.

Siga uma atualização no [adaptador individual](../../back/src/UaiTatu.Infrastructure/IndividualRepository.cs). Ele confere acesso antes de ler e antes de entregar. Com as páginas do exemplo há seis chamadas REST por conferência. Some árvore e histórico. O [leitor](../../back/src/UaiTatu.Infrastructure/GitHubActivation.cs) baixa cada conteúdo distinto uma vez dentro dessa leitura.

**Conferência.** Cem caminhos idênticos em conteúdo custam 12 + 2 + 1 = 15 chamadas REST. Cem conteúdos distintos custam 114. Ambos exigem duas consultas GraphQL. Em 43 atualizações do segundo quadro, uma pessoa consumiria 4.902 das 5.000 chamadas REST da [hipótese de referência](../operacao/primeiro-grupo.md#custo-de-consultar-o-github). Outros aplicativos podem consumir o mesmo saldo. O ensaio local mede o servidor lendo Git em disco. Uma vaga dá entrada a uma equipe inteira.

## Reproduza a falha e a recuperação

No simulador, devolva 403 sem indicação de cota e depois 403 com saldo zero e horário de reposição. Veja a [classificação](../../back/src/UaiTatu.Infrastructure/GitHubRateLimitException.cs). O primeiro nega acesso. O segundo orienta a esperar. Em ambos o conteúdo privado fica retido. Para um erro de limite dentro de uma resposta GraphQL 200, verifique também o corpo estruturado antes de aceitar os dados.

No [teste do Chromium](../../front/tests/browser/kanban.test.mjs) procure `limite do GitHub`. Uma movimentação normalmente aciona uma leitura se a resposta for inconclusiva. Durante uma restrição, essa leitura gastaria outra chamada e esconderia o aviso. A [função do servidor](../../front/src/server/functions.ts) valida o tempo de espera. A [tela](../../front/src/routes/index.tsx) abandona a posição provisória e aguarda a pessoa consultar de novo. Confira uma tentativa de movimento, zero releituras imediatas e o cartão original após a recuperação simulada. Na operação real, espere e confira o histórico antes de decidir repetir. Já o [consumidor de eventos](../../back/src/UaiTatu.Api/DeliveryWorker.cs) pode retomar sozinho pelo diário e aumenta o intervalo após limites repetidos.

## Resolva sem receita

Uma equipe recarrega um quadro de cem arquivos com vinte conteúdos distintos doze vezes por hora. No cenário de duas páginas, calcule REST e GraphQL. A resposta deve explicar por que os outros oitenta caminhos aparecem no quadro mesmo sem oitenta downloads adicionais. Confira seu raciocínio com a fórmula acima e varie os dados de teste localmente.

**Critério de conclusão.** A tabela precisa separar execução local, GitHub simulado e hospedagem pendente. Aponte pelo menos uma prova de recuperação e uma condição de parada. Confronte a proposta de dezesseis vagas com o [orçamento e a revisão dos oito critérios](../operacao/primeiro-grupo.md). Sem consumo sustentado, custos garantidos e recuperação no destino, mantenha a fila pausada. Leve a tabela e o [manual](../testes/capacidade.md) à próxima rodada. A execução local encerra os serviços de carga e dispensa qualquer túnel.

**Passagem para a aula 34.** Os valores desta aula descrevem leituras completas antes da otimização. Agora compare a primeira leitura com [sete atualizações da mesma revisão](34-leituras-repetidas.md). A primeira leitura de cada sessão continua seguindo a conta que você aprendeu aqui.
