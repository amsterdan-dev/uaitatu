"""Confere cinco commits do ensaio de recuperação, sem alterar o GitHub."""
import argparse
import json
import re
import subprocess
import sys
from functools import lru_cache

import verificar_escrita as git
from verificar_escrita import exigir, Falha


def conferir_estados(estados, ler, chave):
    # A sequência começa na testemunha do PR pronto e termina depois de ignorar o aviso.
    (_, inicio), (_, ida), (volta, retorno), (_, aceito), (_, reaberto), (_, fim) = estados
    indice = ler(inicio["quadros/workspace.json"])
    numeros = indice["numbers"]
    ultimo = indice["lastNumber"]
    exigir(indice["prefix"] == "FIN" and len(set(numeros.values())) == len(numeros)
           and max(numeros.values()) == ultimo, "Numeração inesperada.")
    caminhos, fluxos, refs = [], [], []
    for letra, numero in zip("ab", (ultimo - 1, ultimo)):
        quadro = "recuperacao-" + letra
        ids = [k.split("/")[1] for k, n in numeros.items() if n == numero and k.startswith(quadro + "/")]
        exigir(len(ids) == 1, "Confira a numeração dos dois quadros de treino.")
        caminhos.append(f"quadros/{quadro}/em-revisao/{ids[0]}.md")
        fluxos.append(f"quadros/{quadro}/fluxo.json")
        refs.append(f"FIN-{numero}")
    a, b = caminhos
    exigir(all(p in inicio for p in caminhos) and not any(p in inicio for p in fluxos),
           "Use dois quadros novos com as regras padrão.")
    esperado = inicio.copy()
    destino = b.replace("/em-revisao/", "/em-andamento/")
    exigir(destino not in inicio, "Destino ocupado.")
    esperado[destino] = esperado.pop(b)
    exigir(ida == esperado and retorno == inicio, "A ida e a volta devem preservar todos os arquivos.")
    for etapa, arvore in enumerate((aceito, reaberto, fim)):
        restante = arvore.copy()
        primeiro, segundo = [ler(restante.pop(p)) for p in fluxos]
        esperado = inicio.copy()
        if etapa == 0:
            esperado.pop(a)
            registros = primeiro["closed"]
            exigir(len(registros) == 1, "Esperava um encerramento.")
            item = registros[0]
            exigir(item["reference"] == refs[0] and item["reason"] == "completed"
                   and item["revision"] == volta and item["column"] == "em-revisao"
                   and a.endswith("/" + item["id"] + ".md"), "Encerramento incorreto.")
        else:
            exigir(not primeiro["closed"], "A reabertura não foi preservada.")
        exigir(restante == esperado, "Cartão ausente, duplicado ou alteração fora do ensaio.")
        exigir(not segundo["closed"] and not primeiro["notices"], "Efeito no cartão incorreto.")
        avisos = segundo["notices"]
        exigir((list(avisos) == [refs[1]] and "histórico" in avisos[refs[1]]) if etapa < 2 else avisos == {},
               "Aviso de histórico divergente.")
        for fluxo, ref in zip((primeiro, segundo), refs):
            exigir(fluxo["processed"] == [f"{chave}/{ref}"], "Registro ausente ou duplicado.")
        if etapa == 0:
            base_a, base_b = primeiro, segundo
        else:
            exigir(primeiro == dict(base_a, closed=[]) and segundo == (
                base_b if etapa == 1 else dict(base_b, notices={})), "Mudança inesperada nos fluxos.")


def conferir(dados, codigo, numero, testemunha, fim):
    exigir(numero > 0 and all(re.fullmatch("[a-f0-9]{40}", s) for s in (testemunha, fim)),
           "Informe o PR e duas revisões completas.")
    d, c = map(git.caminho_repo, (dados, codigo))
    wd, pc = git.consultar(d), git.consultar(c)
    exigir(wd["id"] != pc["id"] and wd["owner"]["id"] == pc["owner"]["id"] == git.consultar("user")["id"]
           and all(r["private"] and r["permissions"]["admin"] and r["default_branch"] == "main"
                   for r in (wd, pc)), "Use o par pessoal privado de treino do titular.")
    pr = git.consultar(f"{c}/pulls/{numero}")
    exigir(pr["merged"] and pr["base"]["ref"] == "main"
           and pr["head"]["repo"]["id"] == pr["base"]["repo"]["id"] == pc["id"], "Confira o PR interno.")
    revisoes = [fim]
    for _ in range(5):
        pais = git.consultar(f"{d}/git/commits/{revisoes[-1]}")["parents"]
        exigir(len(pais) == 1, "Histórico de dados não linear.")
        revisoes.append(pais[0]["sha"])
    exigir(revisoes[-1] == testemunha, "Esperava exatamente cinco commits desde a revisão observada.")

    @lru_cache(maxsize=10)
    def ler(arquivo):
        modo, sha = arquivo
        exigir(modo == "100644", "Arquivo de treino inesperado.")
        return json.loads(git.texto(d, sha))

    conferir_estados([(s, git.arvore(d, s)) for s in reversed(revisoes)], ler, f'{pc["id"]}/{numero}')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for campo in ("dados", "codigo", "numero", "testemunha", "fim"):
        parser.add_argument(campo, type=int if campo == "numero" else str)
    try:
        conferir(**vars(parser.parse_args()))
    except Falha as erro:
        sys.exit(str(erro))
    except (OSError, subprocess.SubprocessError, KeyError, IndexError, TypeError, ValueError, AttributeError):
        sys.exit("Não foi possível confirmar o histórico. Confira o acesso e o formato dos dados.")
    print("Cinco commits confirmados. Duas tarefas preservadas, um encerramento e um aviso dispensado.")
