# GitHub Actions do UaiTatu

**Referência de 22/12/2026.** O [workflow Verificar UaiTatu](../../.github/workflows/verificar.yml) testa o código do aplicativo. O serviço de hospedagem, as cotas da API do GitHub usadas pelo Kanban e o orçamento de testes são independentes. Uma execução aprovada não publica o aplicativo nem libera vagas.

Para uma alteração comum, [simule a seleção](../testes/actions.md#antes-de-enviar) antes de enviar. Para investigar uma execução, abra o [histórico no GitHub](https://github.com/caranguejo-mg/uaitatu/actions/workflows/verificar.yml) e confira o resumo da revisão. Para planejar o mês, [consulte o consumo e o cache](../testes/actions.md#acompanhar-o-consumo).

## Quando o GitHub trabalha

| Evento | Como o plano é escolhido |
| --- | --- |
| Envio normal à `main` | Compara a nova revisão com o último envio aprovado à `main` pelo mesmo workflow. Uma mudança ainda presente após falha ou cancelamento entra na comparação. |
| Abertura, reabertura ou atualização de PR para `main` | Compara a base do PR com a integração proposta pelo GitHub. |
| Primeiro envio, atualização forçada, histórico ausente ou divergente | Executa a suíte completa por segurança. |
| Tag `v*` ou solicitação manual | Executa a suíte completa. A opção manual `sem_cache` força reconstrução sem importar nem exportar cache remoto. |
| Envio a outra branch sem PR | Esse workflow não inicia uma execução por esse envio. |

O [seletor](../../scripts/selecionar_ci.py) reúne as provas de todos os caminhos modificados, inclusive arquivos removidos e os dois lados de uma renomeação. Textos comuns passam pelos cinco testes de documentação e publicação. Um script de operação leva à suíte Python, salvo se fizer parte da infraestrutura compartilhada. Front e infraestrutura C# têm planos próprios que incluem integração com Git. Contratos, núcleo, API, o próprio seletor, infraestrutura compartilhada e caminhos desconhecidos exigem o plano completo. Consulte a [matriz por caminho](../testes/actions.md#antes-de-enviar) antes de criar exceções. Uma etapa ignorada no resumo só é esperada se o plano a dispensar ou outra etapa já cobrir aqueles testes.

Cada execução usa um trabalho `Verificar alterações`, com limite de 30 minutos em `ubuntu-24.04`. Um novo envio cancela o anterior do mesmo workflow, evento e referência. Um pedido manual pode coexistir com um envio à mesma branch. Agrupe mudanças relacionadas, valide localmente e evite repetir uma prova completa já aprovada na mesma revisão. Antes de liberar, exija o plano completo da candidata.

## O que a suíte completa verifica

Resultados da [revisão 842b9e4](https://github.com/caranguejo-mg/uaitatu/commit/842b9e453d8a3aaa039115f7af4f122be5c033c1). As contagens retratam essa revisão e devem crescer com o projeto.

| Prova | Resultado | O que protege |
| --- | ---: | --- |
| [Python](../../scripts/) | 154 | Links, publicação, scripts de operação, seleção, estimativa de consumo e comparação da interface. Inclui as cinco verificações leves. |
| [Solução .NET](../../back/UaiTatu.slnx) | 256 | Regras de negócio, persistência, autorização, login e automações. O caso de PostgreSQL roda à parte. |
| [TypeScript e Vite](../../front/package.json) | Aprovados | Tipagem e compilação de produção. O aviso de tamanho de pacote continua visível. |
| [Chromium com API simulada](../../front/tests/browser/kanban.test.mjs) | 75 | Interações, temas, acessibilidade com axe-core, permissões, perda de acesso e backup. |
| [Chromium com API e Git locais](../../front/tests/browser/quadros.test.mjs) | 1 | Criação, edição, cópia e persistência em repositório descartável. |

A soma é de **486 testes aprovados** no Actions, ante 481 na primeira versão seletiva. Os cinco adicionais verificam a preparação das imagens e a comparação dos cenários. O [ensaio local separado](../testes/vps.md#prova-local) inclui PostgreSQL, HTTPS, OAuth simulado, eventos e restauração cifrada. O [ensaio local do Railway](../testes/railway.md#prova-local-sem-conta) também roda à parte. Os testes de contrato do Railway entram na suíte Python. Contar cenários ajuda a detectar omissões. A conferência dos nomes e a revisão das asserções complementam a contagem. Não foi medido percentual de linhas cobertas.

**Atualização de 24/12/2026.** A etapa de integração agora inclui o [teste HTTP do front compilado](../../front/tests/browser/health.test.mjs) junto ao cenário com Git local, em uma única execução de [Compose](../../compose.quadros.yaml). A [simulação das falhas de banco](../testes/railway.md#prova-local-sem-conta) roda separadamente. A tabela acima conserva os totais históricos.

O token do workflow tem `contents: read` e `actions: read`. A consulta de histórico precede o checkout, que não persiste credenciais. As ações de checkout, Buildx e Bake têm revisões fixas. A construção baixa dependências. Os testes em contêiner usam exemplos fictícios e rede isolada. As chaves das Apps, o laboratório privado e os dados dos workspaces ficam fora da integração contínua. As imagens são carregadas no executor, sem envio a registro e sem publicação do relatório de build como artefato. Veja os [testes de publicação](../../scripts/test_publicacao_codigo.py).

## De onde veio a economia

| Comparação | Antes | Depois | Interpretação |
| --- | --- | --- | --- |
| Texto comum | [Dois trabalhos de 77 s e 269 s](https://github.com/caranguejo-mg/uaitatu/actions/runs/51091068332) | [Um trabalho de 9 s](https://github.com/caranguejo-mg/uaitatu/actions/runs/51106797457) | De 7 para 1 minuto equivalente. O Docker ficou de fora. |
| Suíte completa, primeiro preenchimento | [365 s](https://github.com/caranguejo-mg/uaitatu/actions/runs/51095784886) | [395 s](https://github.com/caranguejo-mg/uaitatu/actions/runs/51103862190) | 30 s a mais para o trabalho inteiro. Ambos arredondam para 7 minutos. |
| Suíte completa, leitura do cache | [365 s](https://github.com/caranguejo-mg/uaitatu/actions/runs/51095784886) | [207 s](https://github.com/caranguejo-mg/uaitatu/actions/runs/51105047230) | 158 s a menos, ou 43,3%. De 7 para 4 minutos equivalentes. |

O [Docker Bake](../../docker-bake.hcl) prepara as imagens em conjunto. O Vite compila uma vez e as duas provas de navegador usam a mesma saída. O Chromium divide os casos entre dois processos no mesmo executor. Cada grupo reutiliza um servidor e um navegador. Cada teste tem novo contexto, cookies e API fictícia. As esperas pelo estado da interface e pelo cancelamento de requisições substituem as esperas por silêncio na rede.

A preparação caiu de 264 s na gravação para 71 s na leitura. O próprio Chromium simulado passou de 75 inicializações do front para duas e de 198,63 s para 71,06 s. Esses tempos já estão dentro dos trabalhos. Veja as [medições locais e remotas](../../MANUTENCAO.md#tempo-da-suíte-completa) e o [procedimento de comparação](../testes/actions.md#comparar-os-mesmos-cenários). Um envio que atualiza camadas pode levar mais tempo que a leitura manual.

## O que fica no cache

Os dois [escopos do Docker](https://docs.docker.com/build/cache/backends/gha/#scope) são `uaitatu-back-v1` e `uaitatu-front-v1`. São nomes estáveis, sem uma chave nova por commit. O BuildKit atualiza os índices e reaproveita camadas iguais, inclusive as intermediárias de `mode=max`. Versões antigas de camadas podem coexistir até a limpeza. Multiplicar o tamanho atual pelo número de execuções superestima o uso quando há reaproveitamento.

- Somente um envio à `main` que prepara imagens pode gravar. PRs, tags e execuções manuais normais leem o cache. Uma mudança só de documentação dispensa a preparação.
- A restauração inicial do NuGet e as instalações npm do app e do navegador podem ser reutilizadas. A auditoria do NuGet e a compilação do front voltam a rodar quando previstas. A tipagem e os testes são executados fora do cache.
- O projeto registrou 49 entradas com 1.739.185.808 bytes após a medição. Isso equivale a 1,74 GB decimais ou 1,62 GiB. O GitHub usa a unidade binária ao calcular a franquia. A leitura seguinte não acrescentou outra cópia de 1,74 GB.
- A [política padrão do GitHub](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching#usage-limits-and-eviction-policy) remove entradas sem acesso por mais de sete dias e libera primeiro as menos recentemente acessadas ao alcançar o limite. Se o cache desaparecer, a próxima construção pode demorar mais. Ele não serve como backup.

A [franquia de cache](https://docs.github.com/en/billing/concepts/product-billing/github-actions) é separada dos artefatos e inclui 10 GB por repositório, inclusive no privado. No limite padrão, a limpeza automática controla o espaço. Só há cobrança de cache se o limite for configurado acima da franquia e o pico horário superar a parte incluída. A tarifa consultada foi US$ 0,07 por GB excedente ao mês, proporcional às horas. Não aumentamos o limite. Confira as políticas vigentes antes de qualquer alteração.

## Se o código voltar a ser privado

O executor padrão é gratuito enquanto o aplicativo é público. Para planejar o cenário privado no [GitHub Free](https://docs.github.com/en/billing/concepts/product-billing/github-actions), usamos US$ 12 de processamento incluído por ciclo e a [tarifa Linux x64 padrão](https://docs.github.com/en/billing/reference/actions-runner-pricing) de US$ 0,006 por minuto. Isso equivale a 2.000 minutos se todo o crédito for usado nesse executor. O saldo é compartilhado com outros usos elegíveis da conta. Arredonde cada trabalho para cima antes de somar. Uma tentativa com falha ou cancelada também pode consumir tempo.

| Minutos por trabalho completo | Com todo o crédito da conta disponível | Com a meta de 250 minutos do UaiTatu |
| ---: | ---: | ---: |
| 4 | 500 | 62 |
| 5 | 400 | 50 |
| 6 | 333 | 41 |
| 7 | 285 | 35 |

Esses máximos supõem trabalhos idênticos e nenhum outro uso do respectivo orçamento. No [Ubuntu padrão](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), o ambiente público oferece quatro CPUs e 16 GB de RAM e o privado oferece duas CPUs e 8 GB. Meça novamente antes de confiar nos quatro minutos. A [meta interna](../../DECISOES.md#uso-moderado-do-github-actions) deixa margem para outros projetos e não cria um bloqueio financeiro.

**Na rotina.** Rode `python3 -B scripts/consumo_actions.py` na raiz. Aos 200 minutos equivalentes, agrupe envios e reveja repetições. Aos 250, priorize provas locais e confira o saldo da conta. Desconte do planejamento também os trabalhos curtos. Consulte o [manual de conferência](../testes/actions.md#acompanhar-o-consumo) antes de mudar visibilidade ou orçamento. A [aula 42](../curso/42-franquia-actions.md) ensina a refazer as contas sem iniciar uma execução remota.
