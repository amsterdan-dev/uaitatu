"""Confere a entrega, a reversão e a reabertura de uma tarefa. Somente leitura."""
import argparse
import json
import re
import subprocess
import sys

import verificar_escrita as git
from verificar_escrita import exigir, Falha

RAIZ = "quadros/reversao-controlada/"
FLUXO = RAIZ + "fluxo.json"


def conferir_codigo(antes, entregue, revertido):
    novos = entregue.keys() - antes.keys()
    exigir(len(novos) == 1 and antes.items() <= entregue.items(), "A entrega deve apenas acrescentar um arquivo.")
    exigir(entregue[next(iter(novos))][0] == "100644", "Esperava um arquivo comum de treino.")
    exigir(revertido == antes, "A reversão não restaurou a árvore original do código.")


def conferir_dados(antes, encerrado, final, ler, revisao, chave):
    indice = ler(antes["quadros/workspace.json"])
    numeros = indice["numbers"]
    ultimo = indice["lastNumber"]
    exigir(indice["prefix"] == "FIN" and len(set(numeros.values())) == len(numeros)
           and max(numeros.values()) == ultimo and FLUXO not in antes, "Use um quadro FIN novo com regras padrão.")
    ids = {n: k.split("/")[1] for k, n in numeros.items() if k.startswith("reversao-controlada/")}
    exigir(set(ids) == {ultimo - 1, ultimo}, "Esperava os dois últimos números do workspace no quadro novo.")
    refs = {f"FIN-{n}": ids[n] for n in sorted(ids)}
    primeira, segunda = refs
    caminhos = {r: RAIZ + "em-revisao/" + card + ".md" for r, card in refs.items()}
    existentes = {p for p in antes if p.startswith(RAIZ) and p.count("/") == 3 and p.endswith(".md")}
    exigir(existentes == set(caminhos.values()), "Esperava as duas tarefas em revisão.")
    base = antes.copy()
    for p in caminhos.values():
        exigir(base.pop(p)[0] == "100644", "Modo do Markdown inesperado.")
    exigir(encerrado == {**base, FLUXO: encerrado[FLUXO]}, "Arquivos inesperados após a conclusão.")
    fluxo = ler(encerrado[FLUXO])
    exigir(sorted(fluxo["processed"]) == sorted(f"{chave}/{r}" for r in refs)
           and fluxo["notices"] == {}, "Chaves de processamento ou avisos inesperados.")
    registros = fluxo["closed"]
    exigir(len(registros) == 2 and {c["reference"] for c in registros} == refs.keys()
           and all(c["reason"] == "completed" and c["revision"] == revisao and c["column"] == "em-revisao"
                   and c["id"] == refs[c["reference"]] for c in registros), "Conclusões divergentes.")
    destino = RAIZ + "em-andamento/" + refs[primeira] + ".md"
    exigir(final == {**base, destino: antes[caminhos[primeira]], FLUXO: final[FLUXO]},
           "Reabertura incorreta ou mudança em arquivos alheios ao teste.")
    mantido = [c for c in registros if c["reference"] == segunda]
    exigir(ler(final[FLUXO]) == dict(fluxo, closed=mantido), "O segundo registro ou o restante do fluxo mudou.")


def conferir(dados, codigo, entrega, reversao, revisao, fim):
    exigir(0 < entrega < reversao and all(re.fullmatch("[a-f0-9]{40}", sha) for sha in (revisao, fim)),
           "Informe os números dos dois PRs em ordem e os SHAs completos dos dados.")
    d, c = map(git.caminho_repo, (dados, codigo))
    wd, pc = git.consultar(d), git.consultar(c)
    exigir(wd["id"] != pc["id"] and wd["owner"]["id"] == pc["owner"]["id"] == git.consultar("user")["id"]
           and all(r["private"] and r["permissions"]["admin"] and r["default_branch"] == "main"
                   for r in (wd, pc)), "Use o par pessoal privado do laboratório.")

    def pais(repo, sha):
        return [p["sha"] for p in git.consultar(f"{repo}/git/commits/{sha}")["parents"]]

    def merge(numero):
        pr = git.consultar(f"{c}/pulls/{numero}")
        exigir(pr["merged"] and pr["base"]["ref"] == "main" and pr["commits"] == 1
               and pr["head"]["repo"]["id"] == pr["base"]["repo"]["id"] == pc["id"], "Confira os PRs internos.")
        sha = pr["merge_commit_sha"]
        base, ponta = pais(c, sha)
        exigir(ponta == pr["head"]["sha"] and pais(c, ponta) == [base], "Origem do merge inesperada.")
        return base, sha

    inicio, versao = merge(entrega)
    base, retorno = merge(reversao)
    exigir(base == versao, "Há outra alteração entre os merges.")
    conferir_codigo(*(git.arvore(c, s) for s in (inicio, versao, retorno)))
    fechado, = pais(d, fim)
    exigir(pais(d, fechado) == [revisao], "Esperava só a conclusão e a reabertura desde a revisão.")

    def ler(arquivo):
        modo, sha = arquivo
        exigir(modo == "100644", "Arquivo de treino inesperado.")
        return json.loads(git.texto(d, sha))

    conferir_dados(*(git.arvore(d, s) for s in (revisao, fechado, fim)), ler, revisao, f'{pc["id"]}/{entrega}')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for campo in ("dados", "codigo", "entrega", "reversao", "revisao", "fim"):
        parser.add_argument(campo, type=int if campo in ("entrega", "reversao") else str)
    try:
        conferir(**vars(parser.parse_args()))
    except Falha as erro:
        sys.exit(str(erro))
    except (OSError, subprocess.SubprocessError, KeyError, IndexError, TypeError, ValueError, AttributeError):
        sys.exit("Não foi possível confirmar as revisões. Confira o par, as permissões e o histórico de treino.")
    print("Código restaurado. Uma tarefa reaberta com o mesmo Markdown e outra ainda concluída.")
