# HTTPS com o certificado no laboratório

Este manual separa a prova de transporte do [ensaio completo das duas Apps](automacoes.md#ensaio-externo-com-duas-apps). A opção externa usa [OpenTunnel](https://github.com/anomalyco/opentunnel/tree/v0.7.0) em um contêiner com prazo de dez minutos. O modo padrão do [ensaio de ingresso](../../scripts/ensaio_ingresso.py) continua local.

## Antes de abrir a rota

- Use a raiz do aplicativo em Linux x86-64, Docker Compose, Python 3, curl, tar, acesso à internet e porta 3082 livre. A rede precisa autorizar túneis. Não abra portas no roteador.
- Confirme autorização para uma rota pública temporária. O conector faz uma conexão de saída. A chave TLS nasce no contêiner e o certificado público usa um nome aleatório que pode permanecer em registros públicos. O operador do domínio controla o DNS e observa metadados, como IP e horários. A [fronteira de confiança](https://github.com/anomalyco/opentunnel/blob/v0.7.0/docs/trust-boundary.md) exige tratar qualquer requisição como externa. Restrinja a prova ao laboratório público fictício.
- Para a etapa com GitHub, confirme o repositório, a conta titular e a autorização para criar e remover o webhook. Use a CLI `gh` autenticada com administração do repositório e acesso aos webhooks. O [laboratório de PR obrigatório](../../MANUTENCAO.md#kanban-com-pr-obrigatório) deve ser público, pessoal, dedicado, com os três arquivos fictícios originais, sem webhooks ou PRs prévios. O script verifica esses requisitos estruturais. Confira separadamente que o último envio contém só dados públicos de treinamento. Suspenda outras atividades durante a prova.
- Não use esse roteiro em uma App, instalação privada, workspace de cliente ou projeto em atividade. Não publique os logs, a URL aleatória, o conteúdo das entregas ou credenciais.

## Preparar o cliente

Confira os testes sem rede. Baixe o [arquivo da versão fixada](https://github.com/anomalyco/opentunnel/releases/tag/v0.7.0) fora do projeto. Use uma subsessão de terminal para que uma falha de verificação interrompa a sequência.

```sh
python3 -B -m unittest discover -s scripts -p 'test_tls_local.py'
pasta=$(mktemp -d)
(
  set -eu
  test -d "$pasta"
  cd "$pasta"
  curl -fsSL --max-time 40 https://github.com/anomalyco/opentunnel/releases/download/v0.7.0/opentunnel-linux-x64.tar.gz -o ot.tar.gz
  echo 'd25186660cd4ea9817b873aae6702104add157ddc2894cb2e2b266d441d7cc90  ot.tar.gz' | sha256sum -c -
  tar -xOf ot.tar.gz opentunnel > opentunnel
)
```

O [módulo de TLS](../../scripts/tls_local.py) confere também o SHA-256 do executável extraído antes de montar uma cópia somente para leitura. Para atualizar a versão, confira separadamente os dois resumos, a localização do certificado público, a emissão e a exclusão da identidade. Nunca copie a chave privada do contêiner.

## Executar e conferir

1. Escolha **um** comando. O primeiro usa só o gerador fictício. O segundo inclui essa mesma verificação antes de falar com o GitHub. Substitua o exemplo pelo laboratório autorizado. Não use a opção da Cloudflare nesta prova.

```sh
python3 -B scripts/ensaio_ingresso.py --tls-local "$pasta/opentunnel"
```

```sh
python3 -B scripts/ensaio_ingresso.py --tls-local "$pasta/opentunnel" --github-publico titular/laboratorio
```

2. Anote o nome do projeto Docker descartável para conferir a limpeza. Espere 14 casos locais e sete via HTTPS. O certificado da internet deve ser válido para o nome e idêntico ao `certificate.pem` local. A API fica na rede interna, sem chaves válidas das Apps. A outra rede contém apenas a entrada Nginx e o conector.
3. Com GitHub, o [verificador](../../scripts/webhook_publico.py) cria um webhook de repositório com verificação TLS e segredo descartável, assinado para `push`. A criação gera um `ping`. O [teste de push do GitHub](https://docs.github.com/en/rest/repos/webhooks#test-the-push-repository-webhook) envia o último evento sem criar um commit. Exija 202 nos dois registros de entrega. O sucesso da chamada que solicitou o teste é insuficiente.
4. Confira remoção do webhook, preservação da árvore, das referências e da regra de revisão. O script volta a sondar o certificado, solicita exclusão da identidade e para o conector. Confira também a ausência de marcadores nos logs do Compose e as [três listas de recursos](ensaio-local.md#túnel-temporário-com-dados-fictícios). Descarte somente a pasta temporária criada para o cliente depois de conferir o caminho.

## Parada e recuperação

- Se o Docker informar esgotamento de redes, espere outros ensaios terminarem. Se persistir, confira as rotas locais e as redes do Docker antes de escolher uma faixa privada livre. Para reservar as redes do ensaio, acrescente por exemplo `--rede-interna 10.233.214.224/28` apenas se esse bloco não se sobrepuser a nenhuma rota específica. O script aceita somente blocos /28 dentro de 10.0.0.0/8. No modo local a rede usa o bloco inteiro. Com túnel o script divide esse bloco em dois /29, um para a API e outro para o transporte. Não remova redes de outros projetos.
- Em erro de DNS ou de conexão, aguarde o encerramento e verifique a limpeza antes de repetir. Em falha de certificado, não desabilite TLS. Verifique a versão e o arquivo público `certificate.pem`. O arquivo `chain.pem` guarda os certificados intermediários.
- Interrompa com Ctrl+C se o alvo, as permissões ou a exposição divergirem. O script tenta recuperar o ID de um webhook que acabou de criar pela URL aleatória exata se a resposta de criação se perdeu. Se o ID e o endereço divergirem, preserva a configuração para revisão.
- Após interrupção brusca ou resposta incerta, abra **Settings → Webhooks** no laboratório exato, inicialmente vazio. Identifique a entrada criada nessa janela, evento `push` e caminho `/api/github/events`. Desative e remova só a entrada comprovada deste ensaio. Na dúvida, preserve as demais entradas e peça revisão ao titular. Uma entrega com 401 exige verificar o segredo descartável e os bytes encaminhados. Um 202 não atesta escrita.
- Se o cliente ainda estiver rodando, confira o nome exato do contêiner `tls` e o projeto Compose aleatório. Somente dentro desse contêiner descartável, use `opentunnel delete --yes` para excluir sua identidade. Encerre o contêiner e siga a [limpeza do projeto](ensaio-local.md#túnel-temporário-com-dados-fictícios). A expiração do contêiner interrompe o acesso. Se a chave em memória já se perdeu, registre a exclusão remota como não comprovada. Não execute o comando de exclusão no perfil normal do computador.
