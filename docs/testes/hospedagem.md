# Hospedagem privada e cotas do GitHub

O [manual do Cloud Run](cloud-run.md) cobre o destino atual. Este roteiro conserva as medições locais e a investigação histórica da Oracle.

Etapa 4, 19/12/2026. [Resultados e pendências](../../MANUTENCAO.md#hospedagem-privada-e-cotas-reais) · [aula 35](../curso/35-hospedagem.md) · [critérios de liberação](../operacao/primeiro-grupo.md).

Use três provas separadas. A primeira testa o servidor sem conta. A segunda usa uma única sessão de treino no GitHub. A terceira consulta a franquia de uma instalação. Nenhuma delas abre o beta. Não combine os complementos com o Compose de produção experimental, as automações ou um repositório de clientes.

## Servidor descartável sem conta

Use Linux, Docker local com Compose v2 recente, cgroup v2 com `memory.peak`, Python 3.10+, OpenSSL, `setfacl`, sistema com ACL e porta 3443 livre. Confira o contexto do Docker antes de rodar. Execute na raiz. A montagem de arquivos individuais pressupõe que o daemon veja o mesmo diretório temporário do operador. As imagens e pacotes podem precisar da rede na compilação.

```sh
python3 -B -m unittest discover -s scripts -p 'test_candidato.py'
python3 -B scripts/ensaio_candidato.py
```

O [ensaio](../../scripts/ensaio_candidato.py) usa [imagens de entrega](../../compose.ensaio.yaml), [limites, volumes e segredos externos](../../compose.candidato.yaml) e [Nginx](../../ops/candidato.conf). Um projeto aleatório recebe dados, proteção de chaves e rede próprios. Só 127.0.0.1:3443 fica publicado. A API e o front permanecem internos. O teste cria em pasta privada um segredo inventado e um certificado de um dia com nome localhost. O UID 101 da imagem fixa do Nginx recebe leitura da chave temporária. O cliente confia apenas no certificado de teste durante a prova. Não instale esse certificado no sistema nem ignore alertas do navegador.

1. Confira o nome descartável impresso. Espere página inicial, guia idêntico a [FORMATO.md](../../FORMATO.md), host estranho recusado com 421 e caminhos de API, saúde e eventos bloqueados com 404.
2. O cliente não segue o redirecionamento ao GitHub. Verifica origem inválida, callback HTTPS, PKCE S256, cookie de correlação protegido e recusa simulada sem sessão. Qualquer divergência encerra o ensaio.
3. Após aquecer a página, há 40 pedidos por nível de concorrência, com uma conexão TLS nova por pedido. Compare p50 e p95 em ms, picos acumulados por serviço e ausência de encerramento por memória. Esses tempos incluem rede local e corpo HTML. JavaScript, renderização, login e chamadas externas ficam fora da carga.
4. Espere preservação dos marcadores dos dois volumes na recriação, resposta HTTPS e ausência do marcador de teste nos logs anteriores à recriação. O teste encerra o projeto e remove os volumes criados, inclusive em falhas tratadas. Imagens base e cache de build podem permanecer.

Em interrupção abrupta, confira `docker compose ls --all`, os rótulos e volumes do projeto aleatório impresso. Pare e remova apenas os contêineres, rede, volumes e pasta temporária daquele ensaio. Não use limpeza global. Se o acesso à chave falhar, confira ACL e UID na imagem antes de repetir. Se um marcador surgir em log, suspenda o uso de credenciais reais e revise o encaminhamento. Não publique logs brutos.

## Uma sessão real em leitura

Exige uma App privada já configurada, login autorizado, repositório privado fictício ativo com ao menos um arquivo gerenciado e volume exclusivo de treino com subdiretório `beta`. Use o [login individual](../../README.md#login-individual-com-github) já ensaiado. Confira que o arquivo local de ambiente aponta para o cliente e o arquivo de segredo corretos, sem exibir valores. Use uma porta livre, um projeto Compose novo e uma janela isolada. Cookies de localhost podem circular entre portas. Feche outras sessões locais da App e mantenha serviços não relacionados intactos.

1. Confira conta, App e [retornos permitidos](https://docs.github.com/en/apps/creating-github-apps/setting-up-a-github-app/about-the-user-authorization-callback-url). Se precisar adicionar um endereço, obtenha autorização específica, registre a lista anterior em local privado e adicione apenas o novo retorno após verificar a porta. Para o exemplo, use `http://localhost:3187/auth/github/callback` somente na App de desenvolvimento. Não remova retornos preexistentes. Confira as permissões e o volume externo antes de subir. Pare se houver outra pessoa usando o laboratório.
2. Anote a ponta da branch em local privado antes de entrar. Por exemplo, use `gh api repos/DONO/REPO/commits/main --jq .sha` no destino previamente conferido. Compare em memória ou em arquivos temporários privados. Consulte `gh api rate_limit --jq '.resources|{core,graphql}'` para referência da credencial do CLI. Interrompa se não houver saldo para o roteiro e margem para os demais usos.
3. Adapte o nome do volume e confirme que o projeto abaixo está livre. Execute na mesma sessão de terminal.

```sh
export UAITATU_MEASURE_PORT=3187
export UAITATU_LAB_VOLUME=treino_workspace
medir_uaitatu() {
  docker compose -p uaitatu-medicao35 --env-file .env.login \
    -f compose.ensaio.yaml -f compose.medicao.yaml "$@"
}
medir_uaitatu up --build --wait
```

4. Em `http://localhost:3187`, entre com a conta de treino. Consulte instalações, verifique permissões no destino ativo e abra o Kanban uma vez. Clique sete vezes em **Atualizar do Git**, aguardando a conclusão de cada uma dentro de dois minutos da primeira. Evite alternar abas, pois voltar à tela pode gerar consulta adicional. Depois de mais de dois minutos desde a primeira leitura, atualize uma última vez. Não edite nem abra a demonstração.
5. Confira a soma. O [analisador](../../scripts/analisar_cotas.py) exige nove operações com histórico, uma árvore no início e no fim, mesma contagem de downloads nesses dois pontos e sete atualizações sem árvore nem arquivos. Ele descarta linhas alheias. Não identifica autor, revisão ou falhas de interface. Anote erros separadamente e invalide rodadas com falha, usuários simultâneos ou revisão alterada.

```sh
medir_uaitatu logs --no-color --no-log-prefix back | python3 -B scripts/analisar_cotas.py
```

6. Confira novamente o saldo do CLI e a ponta. Saia por **Minha conta** e **Sair do UaiTatu**. Remova da App apenas o endereço temporário criado para o ensaio e recarregue a tela para conferir a lista original. Execute `medir_uaitatu down --volumes` somente nesse projeto novo após confirmar que `admissoes` é externo. Confira `docker volume inspect "$UAITATU_LAB_VOLUME" --format '{{.Name}}'`. Descarte os arquivos de comparação. Não apague o cadastro de treino.

O [complemento de medição](../../compose.medicao.yaml) monta só o subdiretório de admissões do volume de treino em leitura. `UAITATU_MEASURE_READS=1` bloqueia comandos individuais, fila, vínculos, ativação e backup com 403 no filtro de operações, inclusive se aparecerem botões de administração. Login, saída e demonstração local continuam possíveis. O modo não limita a permissão concedida no GitHub. Não use como instância pública.

**Parada e recuperação.** Em permissão inesperada, erro de rede, limite, resposta inconsistente ou endereço errado, suspenda as consultas. Execute o encerramento do passo 6 mesmo em caso de falha. Se o login não responder, encerre o serviço e confira a remoção do retorno antes de reutilizar a porta. Preserve o Git e investigue diferenças sem desfazer commits. Respeite a espera do provedor. Se faltar telemetria coerente, mantenha o saldo como desconhecido.

## Cota independente da instalação

Use somente com autorização sobre a App e um repositório privado de laboratório selecionado na instalação. Substitua os dois números de exemplo pelos IDs numéricos corretos. A chave PEM existente deve estar fora do projeto, protegida e legível pelo operador. Não cole o conteúdo no terminal ou na documentação.

```sh
python3 -B scripts/cotas_instalacao.py 123 /caminho/externo/app.pem equipe/treino 456
```

A [sonda](../../scripts/cotas_instalacao.py) usa OpenSSL para assinar o JWT da App, confere a instalação, solicita [token temporário](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app) de um repositório com somente Metadata Read, valida o escopo e consulta [GET /rate_limit](https://docs.github.com/en/rest/rate-limit/rate-limit). Exibe limites e saldos numéricos somente após [revogar o próprio token](https://docs.github.com/en/rest/apps/installations#revoke-an-installation-access-token). Não grava credencial nem consulta arquivos. A emissão e revogação geram atividade no GitHub. O token de login do usuário permanece independente. Se a resposta de emissão se perder ou a revogação falhar, pare e aguarde a expiração do token de instalação, normalmente em uma hora. Preserve a chave da App e quaisquer outros tokens. Um saldo primário alto não garante ausência de limites secundários.

## Ensaio na Oracle Cloud

**[Ensaio adiado](../../DECISOES.md#adiamento-da-implantação-externa).** Roteiro de referência caso a Oracle volte a ser considerada. Esta fase é privada. Uma máquina virtual (VM) é um computador remoto. O domínio público só entra em uma fase posterior, junto do certificado permanente e dos eventos. O objetivo inicial é repetir o teste descartável na CPU real da região.

1. O titular acessa o console. Cadastro, documentos, meio de verificação, termos e escolha da região principal ficam com ele. Confira a [FAQ da conta](https://www.oracle.com/cloud/free/faq/) e os [limites do dia](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm). Não migre para plano pago. Verifique saldo, recursos já alocados e ausência de custo automático em computação, disco, backups, IP, rede e tráfego. Créditos de avaliação e alertas de orçamento não bastam. Em dúvida, pare antes de criar.
2. Na região principal, procure uma única VM.Standard.A1.Flex Linux ARM64 elegível como Always Free com 2 OCPUs, 6 GB e disco inicial de 50 GB. Em 744 horas, reserve 1.488 horas de OCPU e 4.464 GB-h. A estimativa de dezembro deixa só 12 horas de OCPU para todos os demais usos. Some os discos preexistentes aos 50 GB. Se não houver capacidade ou se faltar margem, mantenha tudo desligado. Não abra segunda máquina nem substitua por formato cobrado.
3. Use uma rede de ensaio isolada, acesso administrativo SSH por chave restrito à origem do operador e verificação da identidade do servidor. Não abra as portas do aplicativo à internet. Confirme `uname -m` com resultado `aarch64`, Docker e Compose para ARM64, pré-requisitos do teste e espaço livre. Não copie credenciais, volumes, pasta de trabalho ou dados de usuários.
4. Gere o pacote **local** pelo comando abaixo. O [empacotador](../../scripts/pacote_candidato.py) cria um arquivo privado temporário e imprime o SHA-256 e o caminho. Revise a lista com `tar -tzf CAMINHO` e confira os arquivos de origem. A seleção reduz o material a transferir, sem garantir que o código esteja livre de segredos. O pacote contém código privado. Transfira apenas para máquina autorizada sob controle da equipe, via SSH com identidade conferida. Compare `sha256sum CAMINHO` nos dois lados antes de extrair em pasta nova. Nunca envie para um repositório público.

```sh
python3 -B scripts/pacote_candidato.py
```

5. Na pasta extraída, confira se `ops/candidato.conf` tem modo 0644 e permite leitura pelo Nginx sem privilégios. Esse arquivo não contém chaves. Mantenha restritos os outros arquivos. Na VM execute `python3 -B scripts/ensaio_candidato.py`. Compare com a prova local e registre CPU, memória, disco, disponibilidade, latência e saída em bytes no provedor. O cliente roda na própria VM. Para uma prova posterior a partir da estação, use encaminhamento SSH local `ssh -N -L 127.0.0.1:3443:127.0.0.1:3443 operador@servidor` com uma implantação privada mantida durante a medição e certificado validado para localhost. O teste descartável se encerra sozinho.
6. Descarte as cópias privadas de treino após conferir a limpeza. Encerre apenas os recursos criados para o teste sem apagar volumes preexistentes. Confira inventário, reserva de disco, IPs e custo acumulado no console. Registre a indisponibilidade caso a conta ou a região impeça o ensaio. Recriar contêineres com discos existentes não prova recuperação após perda de VM.

Antes de abrir vagas, faça o [roteiro completo no destino](capacidade.md#ensaio-no-ambiente-candidato) em ambiente próprio, inclusive recuperação de cópia independente, medição das duas Apps, escrita, concorrência, eventos em repouso e revogação. A VM pode ser retomada por ociosidade. Não gere tráfego artificial para impedir a retomada. A configuração entregue bloqueia eventos e alterações individuais de propósito. Não a publique nem desative essas barreiras para obter uma aprovação.
