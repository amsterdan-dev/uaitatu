# Aula 27 — Como provar que foi o GitHub que entregou a mensagem

Na [aula 26](26-tunel.md), nosso próprio programa criou e assinou uma mensagem. Agora Ana quer verificar se o GitHub consegue fazer o mesmo sem mandar um commit novo. Ela também quer saber quem consegue ler o aviso enquanto ele viaja.

**Desafio.** Antes de começar, preveja o que acontece se o domínio tiver um certificado válido, mas diferente do que está no laboratório. Depois explique quais evidências servem para comprovar uma entrega, uma mudança de arquivo e uma mudança no Kanban.

## Onde fica a chave

Na conexão HTTPS, o servidor apresenta um certificado público e prova que possui a chave privada correspondente. Com o [OpenTunnel](https://github.com/anomalyco/opentunnel), o programa no computador gera a chave. O serviço de encaminhamento usa o nome de destino para transportar a conexão ainda cifrada até esse programa.

```text
GitHub → conexão HTTPS → encaminhador → cliente local que abre a mensagem
                                                 ↓
                                       Nginx → API → resposta 202
```

O domínio ainda pertence ao provedor. Ele pode observar endereços, horários e volume de tráfego. Quem controla o domínio também controla para onde o nome aponta. Por isso usamos um repositório de treinamento público e um cliente temporário. O teste compara o certificado visto pelo nosso programa com o certificado local. O GitHub faz sua própria verificação de HTTPS.

Há ainda um segundo segredo. O GitHub assina o corpo do aviso com um segredo que ele compartilha com nossa API. A [API](../../back/src/UaiTatu.Api/DeliveryWorker.cs) recalcula a assinatura antes de aceitar o corpo. A chave do certificado e o segredo de assinatura têm funções diferentes.

## Construa a prova

1. Parta do [ensaio de ingresso](../../scripts/ensaio_ingresso.py) da aula anterior. Mantenha o modo local como padrão e os 14 casos. Não altere o formato do workspace. No [novo módulo](../../scripts/tls_local.py), procure `preparar`. Separe a rede interna da API da rede de transporte. Só o Nginx precisa das duas.
2. Em `consultar`, confira a cadeia, o nome e a igualdade do certificado **antes** de enviar o corpo. O arquivo público `certificate.pem` identifica o destino. Tentar comparar com a cadeia intermediária ou com outro certificado interrompe o envio, mesmo que o navegador confie no emissor.
3. Reutilize os sete casos HTTPS. Preveja os resultados de uma mensagem intacta e da mesma mensagem com um espaço adicional. A API deve aceitar a primeira e recusar a segunda.
4. No [verificador](../../scripts/webhook_publico.py), guarde o estado inicial do laboratório com PR obrigatório. Exija o titular, um repositório público sem outros webhooks e a confirmação das regras. Crie a configuração temporária. Primeiro espere a entrega automática de `ping`. Depois peça ao GitHub que reenvie o último `push`. Observe como o script consulta o código de cada entrega e remove somente a entrada criada por ele.
5. Compare as referências e a árvore final com as iniciais. Desligue o conector, descarte a instância de teste e volte ao modo local. Para executar a parte externa, siga o [manual com os requisitos, comandos e recuperação](../testes/tls-local.md).

## Experimente uma falha sem acessar a internet

```sh
python3 -B -m unittest discover -s scripts -p 'test_tls_local.py' -v
```

Localize o [teste de resposta perdida](../../scripts/test_tls_local.py). A conexão falha depois que o GitHub simulado cria o webhook. Mesmo sem receber o ID, o verificador reencontra a URL aleatória e remove só o item correspondente. **Variação.** Imagine que um administrador mudou a URL durante o teste. Qual ação preserva o trabalho dele? O caso de divergência deve terminar sem excluir a entrada e pedir conferência.

**Critério de saída.** Dois registros de entrega com 202 mostram que a entrada aceitou as mensagens. As mesmas referências e árvore mostram que o teste preservou o Git. Para provar que um cartão mudou, falta observar o consumidor da App, o commit nos dados e a nova coluna no quadro. Essa prova segue o [roteiro das duas Apps](../testes/automacoes.md#ensaio-externo-com-duas-apps) com autorização própria. A [aula 28](28-automacoes-reais.md) mostra o resultado e ensina a verificar os cartões sem uma conta real.
