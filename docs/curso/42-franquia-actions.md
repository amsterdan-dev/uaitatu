# Aula 42 — Quantas suítes cabem no mês?

**Desafio.** Sua equipe planejou 62 execuções completas de quatro minutos. No meio do mês, dez envios de documentação também passaram pelo GitHub. Ainda cabe tudo na meta de 250 minutos? O cache de 1,74 GB será gravado inteiro 62 vezes?

## Antes de calcular

Retome a [aula 41](41-tempo-da-suite.md) e a [revisão de partida](https://github.com/caranguejo-mg/uaitatu/tree/24231f70ee58b8ed5dccd7d49c83114c161b8637). Use Python 3.10 ou superior na raiz. O exercício é local, sem conta, edição do workflow ou gasto de crédito. A [tabela de cenários](../operacao/github-actions.md#se-o-código-voltar-a-ser-privado) separa a meta do projeto da franquia da conta.

Um **trabalho** ocupa uma máquina. As etapas de um trabalho compartilham o tempo dessa máquina. No plano antigo, os trabalhos de 77 e 269 segundos começavam em paralelo. O GitHub arredonda cada trabalho para o minuto seguinte quando há fração. O novo fluxo reúne as etapas em um trabalho e abre dois processos de teste dentro dele.

## Construir a estimativa

1. Leia `medir` em [consumo_actions.py](../../scripts/consumo_actions.py). Identifique a consulta das tentativas, a conversão de horário, a exclusão dos trabalhos pulados e o arredondamento. O relatório usa o mês civil em UTC. O painel da conta usa o ciclo de cobrança.
2. Antes de executar, preveja o resultado para dois trabalhos de 61 segundos. Some os segundos primeiro e depois faça o cálculo por trabalho. Qual versão perde um minuto?
3. Refaça a projeção usando os tempos observados na [medição](../../MANUTENCAO.md#medição-de-22122026). O último exemplo considera dez envios leves de nove segundos, cada um com seu próprio trabalho.

```sh
python3 -B - <<'AULA'
from math import ceil
def minutos(*trabalhos):
    return sum(ceil(segundos / 60) for segundos in trabalhos)

assert minutos(61, 61) == 4 and minutos(122) == 3
assert minutos(77, 269) == 7
assert minutos(365) == minutos(395) == 7
assert minutos(207) == 4
assert minutos(395, 207) == 11
assert 2000 // minutos(207) == 500
leves = 10 * minutos(9)
assert 62 * minutos(207) + leves == 258
print("Suítes que cabem depois dos dez envios", (250 - leves) // minutos(207))
AULA
python3 -B -m unittest discover -s scripts -p 'test_consumo_actions.py'
```

**Solução.** Os dez envios consomem dez minutos equivalentes. Sobram 240, suficientes para 60 suítes de quatro minutos. A previsão original chegaria a 258. Se as 60 suítes incluírem um primeiro preenchimento de sete minutos e as outras durarem quatro, o total sobe a 253. Nesse caso cabem 59 suítes, incluindo a primeira.

**Provoque uma falha.** No bloco acima, em uma cópia de estudo, troque o retorno por `return ceil(sum(trabalhos) / 60)`. A primeira verificação falha. Restaure a soma dos arredondamentos e repita. Os [testes do estimador](../../scripts/test_consumo_actions.py) também verificam uma página incompleta, cancelamentos e os avisos em 200 e 250 minutos.

## Por que o espaço não segue a mesma conta?

Abra o [Bake](../../docker-bake.hcl) e localize `cache-from` e `cache-to`. No [workflow](../../.github/workflows/verificar.yml), descubra qual evento permite escrever. O Docker reutiliza camadas iguais e o volume varia com o conteúdo. Dez envios de documentação não escrevem cache. Uma troca de dependência pode acrescentar camadas. A primeira leitura registrou 49 entradas somando 1.739.185.808 bytes. Divida por 1.000.000.000 e por 1.073.741.824. Os mesmos dados ocupam 1,74 GB decimais ou 1,62 GiB.

**Variação.** Considere uma equipe que já usou 47 minutos equivalentes. Reserve 15 minutos para revisões curtas e calcule quantas execuções de seis minutos ainda cabem. Confira o resto da divisão e explique por que ele não representa crédito financeiro. Para concluir, identifique no [manual](../testes/actions.md#conferir-o-cache-sem-executar-o-workflow) como conferir o espaço sem iniciar um build. O exercício termina sem serviços ou dados para limpar.

Na [aula 43](43-railway.md), use a mesma suíte para verificar uma mudança de hospedagem e descubra o que exige um ensaio separado com banco de dados.
