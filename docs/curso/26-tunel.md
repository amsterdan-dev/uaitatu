# Aula 26 — Como uma mensagem chega ao seu computador por HTTPS

Imagine que Ana abriu um pedido de revisão no GitHub. Ela quer que o Kanban receba esse aviso automaticamente. O nome técnico desse aviso enviado por HTTP é *webhook*. Se o GitHub tentar acessar `127.0.0.1`, ele procura o serviço na própria máquina que faz a chamada. Como alcançar o computador de Ana?

**Desafio.** Receba uma mensagem inventada pela internet sem abrir o Kanban ao público. Preveja o que acontece ao acrescentar um espaço à mensagem depois de assiná-la. Ao final, explique o que a resposta 202 permite concluir.

## O que precisamos para o teste

Parta da [aula 25](25-fila-ensaio.md). Encerre a prova de carga e mantenha a demonstração local. Use Linux, Docker Compose, Python 3 e a porta 3082 livre. O formato dos dados permanece igual.

- **Servidor** é o programa que recebe pedidos. Aqui a API do UaiTatu roda no seu computador dentro do Docker.
- **Domínio** é um nome como `example.org`. O DNS traduz nomes para endereços de rede. A Cloudflare empresta um nome temporário para este exercício.
- **HTTPS** protege a comunicação até quem apresenta o certificado daquele nome. Neste teste, a Cloudflare recebe a mensagem e pode ler seu conteúdo. Use somente o exemplo fictício.
- **Túnel** é a conexão que o programa `cloudflared` abre de dentro do laboratório até a Cloudflare. Por ela chegam as requisições destinadas ao endereço temporário.

O remetente é o próprio script de teste. Ele percorre a internet de verdade. Um site com páginas para visitantes seria desnecessário aqui.

```text
Script → HTTPS → Cloudflare → túnel → Nginx → API do UaiTatu
                                          ↳ confere a assinatura
```

## Reconstrua o exercício

1. Examine a [entrada Nginx](../../ops/ingresso.conf). Permita encaminhar apenas POST no caminho exato `/api/github/events`. Mantenha o limite de 256 KiB. Rode `python3 -B scripts/ensaio_ingresso.py` e espere 14 casos locais. O [programa](../../scripts/ensaio_ingresso.py) usa um volume novo, chaves fictícias e um segredo aleatório.
2. Acompanhe `SERVICOS` no [módulo do túnel](../../scripts/tunel_ficticio.py). Monte a rede interna da API e a rede do conector. Coloque o Nginx nas duas. O conector alcança o Nginx e não recebe os arquivos de segredos. Deixe essa configuração fora do comando padrão.
3. Em `aguardar`, procure a indicação de conexão registrada e um nome temporário válido. O endereço pode demorar a aparecer no DNS. Por que esperar 405? Um GET nesse caminho chega à entrada certa e é recusado porque só POST pode passar.
4. Em `conferir_https`, calcule a assinatura HMAC com o segredo e os bytes da mensagem. A [API](../../back/src/UaiTatu.Api/DeliveryWorker.cs) pode repetir o cálculo com o mesmo segredo. Compare os dois últimos casos antes de rodar o teste. Qual deles conserva os bytes originais?
5. Em `provar`, localize o bloco `finally`. Ele desliga o conector mesmo se um caso falhar. Depois o script principal examina os logs locais e descarta o projeto. Siga o [manual de execução e limpeza](../testes/ensaio-local.md#túnel-temporário-com-dados-fictícios) para abrir a entrada temporária somente quando autorizado.

## Confira sua previsão

O espaço extra muda os bytes. A assinatura anterior deixa de conferir e a API responde 401. Com os bytes originais, o 202 confirma que a entrada aceitou a mensagem. O consumidor não tem chaves válidas para consultar o GitHub. Para provar uma mudança de coluna seria preciso acompanhar o processamento e conferir os dados gravados.

**Falha reproduzível sem internet.** Rode o comando abaixo. Nos [testes](../../scripts/test_tunel_ficticio.py), localize a falha de DNS seguida de 405 e o caso em que a conexão nunca se registra. No primeiro o cliente tenta outra vez. No segundo ele encerra sem enviar a mensagem. Se isso ocorrer no laboratório, confirme a limpeza no manual e volte ao ensaio local.

```sh
python3 -B -m unittest discover -s scripts -p 'test_tunel_ficticio.py'
```

**Variação.** Simule um redirecionamento para outro endereço. A solução passa se o cliente fechar a conexão sem reenviar a mensagem. Para concluir a aula, diferencie as verificações simuladas dos sete resultados HTTPS e mostre que o conector foi encerrado.

**Próxima etapa.** Guarde a configuração do Nginx e o contrato de assinatura. O [laboratório com duas Apps](../testes/automacoes.md#ensaio-externo-com-duas-apps) depende de uma entrada controlada pela equipe. O [Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) encerra aqui sua participação.
