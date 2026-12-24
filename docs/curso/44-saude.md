# Aula 44 — O banco caiu. Quem deve reiniciar?

**Desafio.** A página da feira da escola abre, mas a API deixou de consultar o PostgreSQL. Sua equipe precisa identificar a falha sem perder as sessões de quem já entrou. Faça uma previsão para cada serviço. O que deve acontecer quando o banco voltar? Como sua resposta muda se a própria API parar?

## O que cada rota mede

Retome a [aula 43](43-railway.md). O ponto de partida é a [versão que tinha apenas uma rota](https://github.com/amsterdan-dev/uaitatu/tree/5b230cd4c0bfad56bbae27b33357e0cc1d96d719). Execute os exercícios na revisão que contém esta aula. Para reconstruir a solução, compare as duas versões em uma cópia local de estudo.

- **Processo**. A pergunta de `GET /health/live` é se o serviço que recebeu o pedido consegue responder. A API não precisa consultar o banco. O front responde sem consultar a API.
- **Prontidão**. A pergunta de `GET /health/ready` é se as dependências essenciais verificadas estão disponíveis. Na hospedagem, o caminho é navegador → front → API → PostgreSQL. O GitHub não participa dessa consulta.
- **Compatibilidade**. O caminho `GET /health` continua atendendo quem já o usava. No Railway ele acompanha a prontidão. No desenvolvimento e na VPS a API manteve a resposta histórica do processo. Veja a [matriz completa](../testes/railway.md#saúde-dos-serviços).

## Reconstrução

1. Em [Program.cs](../../back/src/UaiTatu.Api/Program.cs), encontre a conferência do banco antes da abertura da porta. Preserve essa validação. Uma senha incorreta na partida impede a API de iniciar. Uma queda do banco após o início permite observar o processo ainda em funcionamento.
2. Em [ServiceHealth](../../back/src/UaiTatu.Api/ServiceHealth.cs), registre o teste do PostgreSQL com a etiqueta `ready` nos perfis hospedados. Use [CheckAsync](../../back/src/UaiTatu.Infrastructure/PostgresState.cs) para conferir o papel, os privilégios e as duas linhas. O teste recebe dois segundos para a consulta. A rota de processo responde diretamente. A rota de prontidão filtra a etiqueta e converte falhas em `503` sem expor diagnósticos.
3. No front, compare os arquivos de [processo](../../front/src/routes/health_.live.ts), [prontidão](../../front/src/routes/health_.ready.ts) e [compatibilidade](../../front/src/routes/health.ts). O [código do servidor](../../front/src/server/health.ts) define o caminho interno, limita a espera a três segundos e rejeita redirecionamentos. Explique por que seria perigoso copiar o cabeçalho de autorização de um visitante nessa chamada.
4. Nos [testes da API](../../back/tests/UaiTatu.Tests/ApiTests.cs), simule uma falha e conte as consultas. No [teste do front compilado](../../front/tests/browser/health.test.mjs), faça o destino responder com erro, redirecionar, demorar e por fim se recuperar. Confirme que a resposta pública não inclui o corpo recebido.

## Exercício com banco descartável

Confira os [pré-requisitos e a limpeza](../testes/railway.md#prova-local-sem-conta). A partir da raiz do projeto, use apenas o simulador. Não execute comandos de parada em ambientes reais. Não é necessário conectar um repositório ao Railway, abrir portas ou obter segredos.

```sh
python3 -B scripts/selecionar_ci.py front/src/routes/health_.ready.ts
python3 -B scripts/ensaio_publicacao.py --railway
```

O primeiro comando deve selecionar a suíte completa. No segundo, localize as chamadas `health` do [ensaio](../../scripts/ensaio_publicacao.py) e as comparações em [prova_publicacao.mjs](../../scripts/prova_publicacao.mjs). Antes de conferir o resultado abaixo, anote os códigos HTTP esperados para a queda e a volta do banco. Espere a mensagem de conferência das falhas e a confirmação final da restauração. O script encerra os serviços temporários.

## Solução comentada

Quando o banco para, a API e o front respondem `200` em `live` e `503` em `ready`. Assim que a dependência volta, as duas rotas de prontidão voltam a `200` sem reiniciar a API nem o front. Ao interromper a API, ela deixa de responder. O front mantém `200` em `live` e devolve `503` em `ready`. A diferença entre uma resposta `503` e uma conexão recusada ajuda a localizar a falha.

No [Railway com verificação contínua](https://docs.railway.com/deployments/healthchecks), uma rota com falhas repetidas pode levar ao reinício do serviço. A recomendação para o painel é `/health/live`, com uma conferência separada de `/health/ready`. Essa escolha exige um cuidado adicional. O painel pode indicar processo saudável mesmo com a aplicação indisponível. Confira a prontidão antes de abrir o acesso e acompanhe-a durante a operação.

**Variação.** Em uma cópia de estudo, faça a API simulada responder `200` com uma mensagem privada. A resposta pública precisa continuar sendo somente `ok`, sem cache nem cookie. Depois, faça o simulador retornar um redirecionamento. O front deve retornar `503` sem visitar o novo endereço. Desfaça as mudanças de estudo.

**Próxima prova.** Com autorização para o destino, siga o [roteiro no provedor](../testes/railway.md#conferência-no-destino). Registre apenas horários, status e contagens de reinício. A verificação de saúde não substitui login, leitura de quadro e processamento de uma entrega de treino.
