# Aula 19 — O que mudou no Git ao aprovar o vínculo?

Na [aula 18](18-vinculos.md), Ana e Bruno usaram um provedor fictício. Agora uma pessoa administra os dois repositórios e as duas Apps têm instalações independentes. Depois de recusar, aprovar, desconectar, reconectar e revogar, quantos commits de configuração devem existir? Como provar que nada foi escrito no projeto de código sem abrir seus arquivos?

**Ponto de partida.** Use a revisão da etapa 3 que já tem o painel de vínculos, o índice de versão 2, o adaptador das duas Apps e a [leitura de árvores do Git](../../scripts/verificar_escrita.py). Para o exercício básico bastam Python 3 e Docker Compose. Os testes locais substituem as respostas externas e dispensam credenciais.

## Reconstrua a prova

1. Desenhe duas colunas, uma para o serviço e outra para o Git. Na primeira anote cada estado de aprovação. Na segunda anote o que deve mudar nos arquivos. Comece com o workspace já ativado para separar o commit do índice do commit do projeto.
2. Em [verificar_vinculos.py](../../scripts/verificar_vinculos.py), leia `conferir_app` e `estado`. Verifique se o cadastro tem as permissões esperadas, se a conta administra ambos e se os IDs são diferentes. Guarde titular, branch padrão, pontas, proteção e tags. O programa exige privacidade a cada execução. O arquivo de referência guarda apenas os dados necessários à comparação.
3. Em `executar`, compare a base com a leitura posterior. Só a ponta da branch padrão dos dados pode avançar. Em `conferir_commit`, exija um pai igual à revisão anterior, a conta correta e a mensagem de configuração. Compare as árvores por caminho, modo e hash, retirando da árvore nova apenas o [arquivo do projeto](../../FORMATO.md#projetos-configurados). Leia somente esse novo arquivo e confira o ID.
4. Em [test_verificar_vinculos.py](../../scripts/test_verificar_vinculos.py), procure a simulação que muda uma tag do código. Preveja a resposta antes de executar. A API fictícia não oferece a árvore do projeto. Uma tentativa de ler o código falharia no exercício.
5. No [teste do navegador](../../front/tests/browser/kanban.test.mjs), acompanhe a recusa, a aprovação conjunta, a invalidação e a nova aprovação. O simulador fornece os estados da API. A prova real do Git é independente da tela.

## Laboratório isolado

```sh
python3 -B -m unittest discover -s scripts -p 'test_verificar_vinculos.py'
docker compose -p aula19 -f compose.ui.yaml build ui
docker compose -p aula19 -f compose.ui.yaml run --rm --no-deps ui node --test --test-name-pattern 'vínculo' kanban.test.mjs
```

Espere cinco testes Python e três no Chromium. O teste da tag passa quando o verificador detecta a alteração. No fluxo normal há um único commit de configuração. O Git conserva o ID do projeto depois da revogação. A lista do serviço mostra o vínculo revogado. Abrir o Kanban continua possível.

**Variação.** Troque o autor por outra conta fictícia mantendo a árvore idêntica. Justifique por que essa evidência é insuficiente. Confira depois o teste de autoria. Se o ensaio real divergir, preserve a base privada e as duas revisões. Investigue o histórico antes de repetir uma aprovação.

**Extensão opcional.** O [manual externo](../testes/vinculos.md) ensina a cadastrar e conferir as Apps, isolar a primeira gravação e encerrar o ensaio. Compare com o [resultado do laboratório](../../MANUTENCAO.md#ensaio-real-dos-vínculos). Uma conta que administra ambos prova o percurso das duas instalações. Para investigar o isolamento entre pessoas, use o exercício da aula 18 ou um ensaio separado autorizado.

**Próximo passo.** Mantenha os eventos externos desligados. Na [aula 20](20-eventos.md), estude [quem pode associar uma tarefa privada ao PR](../../DECISOES.md#quem-pode-associar-uma-tarefa-privada-a-um-pr) antes de propor qualquer escrita.
