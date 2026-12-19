# Aula 35 — Quanto custa atualizar o quadro?

Ana abriu um quadro de treino e clicou mais sete vezes em **Atualizar do Git**. Em seguida saiu para um café. Ao voltar, pediu nova atualização. Na primeira abertura o servidor consultou uma árvore, baixou seis conteúdos diferentes e fez outras nove chamadas REST. Cada leitura também exigiu duas consultas GraphQL.

**Desafio.** Preveja o total de chamadas antes e depois do café, supondo uma pausa de três minutos. Mostre como medir sem guardar nome, token, endereço do repositório ou texto do quadro. A tela de entrada responde rápido por HTTPS. Isso permite convidar oito pessoas?

## Partida e ferramentas

Comece na [aula 34](34-leituras-repetidas.md), com cache de dois minutos por sessão e revisão, mesmos arquivos Markdown e nenhuma migração. A impressão inicial da implementação começa por `dbf72d0a`. Use o ambiente Linux do [manual](../testes/hospedagem.md#servidor-descartável-sem-conta). Para esta prática não é preciso ter conta, cartão, servidor ou domínio.

Um servidor executa o código. O domínio dá um nome ao endereço. O TLS autentica a conexão e protege a comunicação. Neste exercício, o nome é localhost. O Docker mantém três processos separados. O Nginx recebe HTTPS e encaminha ao front Node.js com TanStack Start e Solid. O front conversa com a API ASP.NET Core. Só o servidor em C# conversa com o GitHub para ler o quadro.

## Reconstrução

1. No [adaptador de acesso](../../back/src/UaiTatu.Infrastructure/GitHubAccess.cs), localize as duas chamadas ao cliente HTTP. Passe um [contador opcional](../../back/src/UaiTatu.Infrastructure/GitHubReadMetrics.cs) por operação e registre cada resposta antes da verificação de limite. Separe histórico, árvore e conteúdo. Conte também as respostas GraphQL. Faça a soma sob exclusão mútua, pois os downloads podem terminar fora de ordem. Preserve apenas valores numéricos e indicadores.
2. Antes de escrever o teste, preveja o saldo quando duas respostas chegam com 4.980 e 4.999 na mesma janela. Guarde o menor. Troque o instante de renovação em uma resposta. Agora descarte o saldo conjunto. Veja os [casos em C#](../../back/tests/UaiTatu.Tests/GitHubReadMetricsTests.cs). Uma resposta sem cabeçalhos válidos também torna o saldo inconclusivo.
3. Na [API](../../back/src/UaiTatu.Api/AccessEndpoints.cs), escolha o modo de laboratório por configuração. Bloqueie os comandos individuais antes de chamar o domínio. Inicie o cronômetro por leitura autenticada, entregue o contador ao adaptador e publique um resumo apenas ao concluir a leitura com sucesso. Um erro não vira uma leitura de zero milissegundos. Teste também o fluxo normal com a configuração ausente.
4. Sobre o Compose da aula 33, remova a publicação direta do front. No [complemento privado](../../compose.candidato.yaml), limite CPU e memória, separe os volumes e monte arquivos externos de credenciais. Configure o [Nginx](../../ops/candidato.conf) para aceitar apenas o endereço esperado. Desative registros de acesso e bloqueie a API direta. No [ensaio](../../scripts/ensaio_candidato.py), gere um certificado local, confira a recusa de login e compare a cópia do guia. Recrie os contêineres. Explique por que os arquivos de prova sobrevivem quando os processos desaparecem.
5. Faça uma previsão para a latência de oito clientes. Na raiz, rode os comandos abaixo. O segundo gera um projeto descartável e o encerra automaticamente.

```sh
python3 -B -m unittest discover -s scripts -p test_candidato.py
python3 -B scripts/ensaio_candidato.py
```

Anote p50 e p95. Ordenando 40 tempos, o método do [analisador](../../scripts/analisar_cotas.py) usa o 20º e o 38º. Com sete repetições, o p95 é o maior tempo. Evite prever a experiência de toda uma equipe com tão poucas medidas.

## Erro para investigar

Em uma cópia local dos [testes Python](../../scripts/test_candidato.py), faça a nona leitura usar zero árvores e zero arquivos. Rode apenas o teste que esperava a expiração. Ele deve recusar a série. Verifique se houve uma atualização adicional ou se o relógio ainda estava dentro da janela. Restaure a amostra final com uma árvore e seis arquivos, rode novamente e confirme a aprovação. Consultas malformadas devem falhar sem mostrar o conteúdo da entrada.

## Solução comentada

Antes do café, `16 + 7 × 9 = 79` chamadas REST e `8 × 2 = 16` consultas GraphQL. O prazo expirou. Some 16 e 2 para obter **95 e 18**. Fazer oito leituras completas exigiria 128 chamadas REST no mesmo cenário. A diferença de 49 representa uma projeção com base nos downloads evitados. Cada clique ainda confere o acesso e a revisão.

No [ensaio real](../../MANUTENCAO.md#hospedagem-privada-e-cotas-reais), a mediana das repetições foi de 4.423 ms no servidor. A página inicial local mede outra operação. O saldo do GitHub CLI, o do login da pessoa e o da instalação têm contextos diferentes. Pode haver franquias compartilhadas, outros usos e instantes de renovação diferentes. Uma consulta GraphQL pode custar vários pontos. Mantenha o beta fechado até avaliar as [pendências](../operacao/primeiro-grupo.md).

**Variação para entregar.** Calcule o total se a revisão mudar antes da quarta consulta e continuar com seis conteúdos distintos. Justifique quantas árvores serão baixadas e como detectar a mudança sem registrar a revisão. Para corrigir, exija duas árvores nas oito leituras iniciais, 86 chamadas REST, 16 consultas GraphQL e uma explicação de por que o analisador da série original rejeitaria esse caso. Uma árvore extra sozinha não distingue revisão nova de expiração ou descarte.

**Próxima prática.** Siga para a [aula 36 em Docker local](36-mudanca-servidor.md) e a [preparação atual para o Cloud Run](37-cloud-run.md). Confira a revisão final no registro de manutenção. Se a Oracle voltar a ser avaliada, leve o [pacote privado](../../scripts/pacote_candidato.py) para a [prova no destino](../testes/hospedagem.md#ensaio-na-oracle-cloud) somente quando o ambiente estiver autorizado. As provas opcionais com sessão e instalação reais seguem o mesmo manual. Registre erros e latência sem identificadores, encerre os acessos e remova os retornos temporários criados. A prova pública e a recuperação da máquina ainda precisam ser executadas.
