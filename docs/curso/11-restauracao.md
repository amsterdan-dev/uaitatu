# Aula 11 — Mesmo histórico, outro workspace

**Desafio.** A equipe recuperou um backup em outro repositório. Os cartões parecem iguais, mas uma tag sumiu. O novo destino tem o mesmo commit principal da origem. Como provar que o resgate está completo? E como impedir que uma gravação preparada na aba antiga seja aplicada à cópia?

**Antes de começar.** Retome o [arquivo da aula 10](10-backup.md), a [ativação da aula 5](05-ativacao.md) e o [vínculo da aula 6](06-kanban-individual.md). Use Git, Python 3 e Docker Compose na raiz do monorepo. Os testes usam dados descartáveis, formato anterior e versão 2. Dispense credenciais. Antes da solução, preveja quem recebe a próxima vaga se já havia uma equipe esperando.

## Reconstruir a prova

1. No [teste local](../../scripts/test_verificar_restauracao.py), crie dois commits com a mesma árvore. Guarde uma segunda branch e uma tag anotada no primeiro commit. Crie o arquivo, clone o espelho em outra pasta e retire a origem do caminho. Remova a tag apenas da cópia fictícia. Uma comparação dos cartões atuais detectaria a falta?
2. No [verificador](../../scripts/verificar_restauracao.py), clone o bundle em uma pasta temporária e confira a integridade dos dois repositórios. Compare a revisão indicada no nome com a da branch de dados. Confira a branch padrão do destino e compare os pares de nome e identificador de cada branch e tag. O mesmo identificador de commit referencia a mesma árvore e os mesmos pais. Uma tag pode preservar uma história que nenhuma branch atual alcança.
3. No [teste da API](../../back/tests/UaiTatu.Tests/RestorationTests.cs), exponha dois repositórios com IDs diferentes e a mesma revisão e os mesmos arquivos no [provedor fictício](../../back/tests/UaiTatu.Tests/ActivationTests.cs). Ative a origem. Ponha outra equipe na fila e peça duas vezes a vaga da cópia. O [registro de admissões](../../back/src/UaiTatu.Infrastructure/AdmissionStore.cs) conserva a ordem. Em [BetaQueue](../../back/src/UaiTatu.Core/Activation.cs), a identidade da inscrição depende do repositório.
4. Libere primeiro o pedido anterior, depois o da cópia. Tente abrir o quadro antes da confirmação e validar sem administração. Após as recusas, confirme como administrador e observe que a [API](../../back/src/UaiTatu.Api/AccessEndpoints.cs) não inicializa um workspace existente. Compare quadros, revisão e histórico. Inverta os vínculos das abas ao editar e exportar. Ambas as operações devem falhar. Com o vínculo do destino, a edição fictícia no formato anterior usa somente a referência da cópia.
5. Na [API de teste da interface](../../front/tests/browser/fixture.mjs), simule a espera, a liberação, a prévia e uma confirmação vencida. No [Chromium](../../front/tests/browser/kanban.test.mjs), confira o cartão após reconectar, o nome da cópia no histórico e a ausência de pedido de sigla. Em caso de conflito, volte à consulta e examine a nova revisão antes de confirmar.

## Executar e explicar

```sh
python3 -B -m unittest discover -s scripts -p 'test_verificar_restauracao.py'
(
  set -e
  export COMPOSE_PROJECT_NAME="uaitatu-aula11-$(date +%s)"
  docker compose build back
  docker compose run --rm --no-deps back dotnet test --no-restore -m:1 --filter "FullyQualifiedName~GitHubLoginTests.Restoration"
  docker compose down
)
docker compose -p uaitatu-ui-aula11 -f compose.ui.yaml build ui
docker compose -p uaitatu-ui-aula11 -f compose.ui.yaml run --rm --no-deps ui
docker compose -p uaitatu-ui-aula11 -f compose.ui.yaml down
```

**Resultado em 18/12/2026.** Cinco testes locais, dois casos .NET do filtro e 21 testes de navegador na suíte completa passaram. A cópia fica na posição 2 mesmo repetindo o pedido. A primeira liberação a leva à posição 1. A próxima permite validar. A ativação não gera commit. O vínculo de leitura da origem é recusado no destino apesar da revisão idêntica.

**Falha e recuperação.** Identifique no teste a tag ausente, o arquivo truncado e a branch padrão trocada. Em um caso real, interrompa a ativação. Preserve o arquivo e compare um novo espelho. Se a cópia ganhou commits autorizados enquanto esperava, examine o histórico dessa mudança sem sobrescrevê-la. Siga o [manual externo](../testes/restauracao.md) para a prática com conta real, pausa de vagas e encerramento.

**Variação sem receita.** Acrescente uma branch secundária com um cartão que nunca entrou em `main`. Mostre que o verificador recusa um destino sem essa branch mesmo com todas as tags. Reconecte uma cópia íntegra, reinicie com as vagas pausadas e prove que a equipe conserva o acesso sem novo pedido.

**Passagem adiante.** Na [aula 12](12-escrita-restaurada.md), use os dois IDs para provar a escrita somente na cópia. Preserve a distinção entre histórico e autorização. Um projeto de código precisa de [aprovação para o novo par de repositórios](../../DECISOES.md#quem-autoriza-o-vínculo-com-um-projeto-de-código). Essa parte das automações ainda está pendente.
