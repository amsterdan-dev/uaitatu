# Mudar o UaiTatu de servidor

Para os perfis com PostgreSQL, use a [mudança do Cloud Run para a VPS](cloud-run.md#mudança-para-a-vps). Esta prova cobre os arquivos da instalação local anterior. Este roteiro vale também para uma saída antecipada do provedor. [Resultados](../../MANUTENCAO.md#ensaio-de-mudança-de-servidor) · [aula 36](../curso/36-mudanca-servidor.md).

## Prova descartável

Em Linux com Docker local, Compose v2 e Python 3.10+, confirme o contexto e use na raiz um nome de projeto livre. A compilação pode acessar os registros de pacotes. Os testes usam respostas simuladas e arquivos fictícios. Não habilite as Apps.

```sh
python3 -B -m unittest discover -s scripts -p test_estado_servidor.py
python3 -B scripts/ensaio_mudanca.py
docker compose --env-file /dev/null -p uaitatu-aula36 build back
docker compose --env-file /dev/null -p uaitatu-aula36 run --rm --no-deps back dotnet test --no-restore -m:1 --filter FullyQualifiedName~ServerMovePreservesQueue
docker compose --env-file /dev/null -p uaitatu-aula36 down --volumes
```

O [ensaio de volumes](../../scripts/ensaio_mudanca.py) usa a imagem de entrega, dois volumes aleatórios, processos sem rede e uma pasta temporária. Confere os bytes, o acesso de gravação do usuário da API e a recusa de um diretório já criado. Não aceita nomes de volumes do operador. Em falha, pare e confira resíduos pelo nome impresso e pelo rótulo `uaitatu.ensaio` antes de remover somente recursos daquela execução. A última linha do bloco limpa apenas o projeto descartável da aula.

O [teste em C#](../../back/tests/UaiTatu.Tests/ServerMoveTests.cs) usa pastas distintas, duas pessoas aguardando, um workspace ativo e um merge pendente em duas situações. Espere a mesma versão do vínculo, posições 1 e 2, última entrega avançando de 1 para 2, pendência limpa, um ajuste de PR e dois commits ao todo, um de revisão e um de conclusão. A pasta de origem fica intacta. O [verificador](../../scripts/estado_servidor.py) compara cópias locais e recusa conteúdo alterado, pastas idênticas, links de arquivos, arquivos ausentes ou adicionais e JSON sem a estrutura mínima. A comparação não comprova que a origem está atualizada.

## Ensaio entre máquinas

**Pendente.** Use um laboratório autorizado com duas máquinas, dados fictícios, instalação e login válidos e responsável capaz de reverter o encaminhamento. A preparação privada da [aula 35](hospedagem.md) bloqueia escritas e eventos. Para a prova completa, prepare a configuração das duas Apps em isolamento. Não habilite o consumidor secundário. Uma troca de VPS não exige criar outro repositório, repetir a ativação ou convidar os usuários novamente.

| Parte | Ação |
| --- | --- |
| Código | Recompile a mesma revisão no destino, conferindo arquitetura da CPU, versões, volumes e usuário da API. O pacote privado da aula 35 serve ao ensaio HTTPS. Preserve também os arquivos da implantação autorizada. |
| Cartões e histórico | Continuam nos repositórios GitHub de cada equipe. Compare as revisões. O backup administrativo do workspace recupera o Git da equipe. |
| Estado da instância | Para a instalação com automações, transfira juntos `/data/beta/admissions-v1.json` e `/data/beta/deliveries-v1.json`. Guardam fila, ativações, vínculos, aprovações e andamento das entregas. Uma instância sem diário requer diagnóstico antes de usar o roteiro. |
| Proteção e credenciais | Preserve cópia cifrada independente dos volumes de dados e de proteção existentes. Reponha as credenciais das Apps, OAuth, webhook e TLS por canal protegido, fora do pacote e do Git. Confira acesso do usuário do contêiner. Nunca transporte sessões ou caches. Após reinício, faça novo login. |
| Endereço | Prefira conservar um domínio controlado pela equipe quando disponível. Se mudar, revise HTTPS, origem, callback, webhook, guia, links de tarefas publicados nos PRs e rascunhos locais no endereço anterior. Uma nova origem pode impedir o acesso aos rascunhos. |

1. Antes da mudança, teste restauração de uma cópia cifrada fora da máquina original, guarde as chaves à parte e confirme custo e disponibilidade dos dois lados. Confira os prazos do provedor antes de depender de créditos. Um plano gratuito pode expirar antes da data prevista para contratar a VPS.
2. Reserve uma janela de manutenção. Confirme a versão, vagas, posições, vínculos, permissões e última entrega em local privado. Peça para salvarem edições e resolverem rascunhos. Pause novas admissões. O teto zero mantém os acessos anteriores. Bloqueie tráfego de escrita, aguarde operações em andamento e pare API e consumidor. Impeça que reiniciem automaticamente na origem. Registre a hora da parada. Não use `down --volumes` em uma instalação real.
3. Com a origem parada, capture a pasta `beta` inteira do volume de dados e a cópia independente dos volumes. Se houver `.tmp`, arquivos inesperados ou dúvida sobre a última gravação, suspenda e investigue. Não descarte pendências. Use canal autenticado e cifrado para transferir a cópia. Use um volume novo no destino e crie o diretório `beta` como o usuário da API. Se já existir, pare. Nunca mescle arquivos de momentos diferentes.
4. Antes de ligar o destino, releia os arquivos do novo volume. Compare com a origem parada em duas pastas privadas distintas de uma estação autorizada. Por exemplo, com os dois contêineres parados, use `docker cp NOME:/data/beta CAMINHO_NOVO` em cada máquina para obter as cópias, sempre em área protegida e com caminho final inexistente. Reúna as cópias por SSH, conferindo a identidade dos hosts. Execute na raiz da estação:

```sh
python3 -B scripts/estado_servidor.py /area-protegida/origem /area-protegida/destino
```

5. Só prossiga com a mensagem de igualdade. Confira separadamente proteção e segredos. Suba uma única API no destino, primeiro com tráfego externo fechado e consumidor desabilitado. Valide saúde, guia, novo login, fila, leitura e vínculos. Altere apenas os endereços autorizados. Ao retomar o consumidor, confira a [continuidade do diário](../../MANUTENCAO.md#processamento-das-entregas) e a revisão dos repositórios antes de reenviar algo. Valide uma tarefa fictícia, evento e reenvio. Procure lacunas e duplicação. Só depois reabra tráfego e restaure a política de entrada aprovada.
6. Registre duração, lacunas, resultado da recuperação e custos sem dados pessoais. Mantenha a origem desligada até concluir a observação. Descarte cópias de trabalho e encerre os recursos anteriores somente após confirmar a recuperação e obter autorização para a retirada. Preserve a cópia de segurança externa.

**Retorno seguro.** Antes da primeira alteração no destino, desligue-o, confira o diário e o Git e restaure os endereços e a instância anterior. Se o destino já gravou algo, inclusive avanço do diário, congele-o e trate seu estado como a versão mais recente. Faça nova cópia consistente e concilie as entregas antes de reativar o servidor anterior. Se perdeu a origem, restaure o último backup independente e avalie a lacuna com o GitHub. Um histórico incompleto exige intervenção. Nunca opere dois consumidores nem reinicie com uma fila vazia.
