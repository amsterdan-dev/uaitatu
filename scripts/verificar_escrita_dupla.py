"""Confira a autoria cruzada em um laboratório FIN já numerado. Somente GET."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys

import verificar_escrita as git
from verificar_escrita import exigir, Falha
from verificar_escrita_organizacao import RAIZ, COLUNAS, INDICE, colunas_padrao, conferir_fin1, conferir_quadro

ETAPAS = ("antes", "criar2", "mover2", "criar3", "mover3")
TITULOS = ("Conferir o roteiro de entrega", "Revisar a lista de materiais")
DESTINOS = ("em-andamento", "em-revisao")
DESCRICAO = "Ensaio de escrita em dupla."


def base(repo, arquivos):
    marcadores = {RAIZ + coluna + "/.gitkeep" for coluna in colunas_padrao(arquivos, dupla=True)}
    quadro = {INDICE, RAIZ + "quadro.md"} | marcadores
    exigir(quadro <= arquivos.keys() and len(arquivos) == len(quadro) + 1,
           "Esperado o laboratório da aula 16 com um único cartão.")
    estrutura = {p: arquivos[p] for p in quadro}
    conferir_quadro(repo, arquivos, estrutura, dupla=True)
    nome, blob = git.conferir_arquivo(estrutura, arquivos, RAIZ + "concluido/")
    return conferir_fin1(repo, arquivos, nome, blob)


def conferir(repo, inicio, ponta, quantidade, contas):
    revisoes = []
    for i in reversed(range(quantidade)):
        exigir(ponta != inicio, "Faltou uma ação. Confira o Git antes de repetir.")
        item = git.consultar(f"{repo}/commits/{ponta}")
        autor = contas[(0, 1, 1, 0)[i]]
        acao = "Mover" if i % 2 else "Criar"
        assunto = f"{acao} tarefa FIN-{2+i//2}: {TITULOS[i//2]}"
        exigir(item["sha"] == ponta and len(item["parents"]) == 1
               and (item["author"] or {}).get("id") == autor["id"]
               and item["commit"]["message"].strip() == assunto + "\n\nPor @" + autor["login"],
               "Ação, autoria, identificação privada ou parentesco divergente.")
        revisoes.append(ponta)
        ponta = item["parents"][0]["sha"]
    exigir(ponta == inicio, "Histórico diferente da base.")
    anterior = git.arvore(repo, inicio)
    indice = base(repo, anterior)
    for i, sha in enumerate(reversed(revisoes)):
        atual = git.arvore(repo, sha)
        origem = RAIZ + "a-fazer/"
        if i % 2 == 0:
            nome, blob = git.conferir_arquivo(anterior | {INDICE: atual[INDICE]}, atual, origem)
            topo, separador, corpo = git.texto(repo, blob[1]).partition("\n---\n")
            exigir(blob[0] == "100644" and separador and topo.startswith("---\n")
                   and {f'id: "{nome[:-3]}"', f'title: "{TITULOS[i//2]}"', "order: 0"} <= set(topo.splitlines())
                   and corpo.strip() == DESCRICAO, "Cartão inesperado.")
            chave = "entregas/" + nome[:-3]
            exigir(chave not in indice["numbers"], "UUID reutilizado.")
            indice["lastNumber"] += 1
            indice["numbers"][chave] = indice["lastNumber"]
            lido = json.loads(git.texto(repo, atual[INDICE][1]))
            exigir(atual[INDICE][0] == anterior[INDICE][0] and lido == indice
                   and all(type(n) is int for n in (lido["schema"], lido["lastNumber"], *lido["numbers"].values())),
                   "Índice alterado além da nova referência.")
        else:
            esperado = anterior.copy()
            esperado[RAIZ + DESTINOS[i//2] + "/" + nome] = esperado.pop(origem + nome)
            exigir(atual == esperado, "Movimento alterou o conteúdo, o índice ou outro arquivo.")
        anterior = atual
    print(f"Commits adicionais confirmados: {quantidade}. Arquivos: {len(anterior)}.")


def executar(args):
    repo = git.caminho_repo(args.repositorio)
    exigir(re.fullmatch(r"[A-Za-z0-9-]+", args.participante), "Confira a conta de teste.")
    contas = [git.consultar("user"), git.consultar("users/" + args.participante)]
    dados = git.consultar(repo)
    exigir(contas[0]["id"] != contas[1]["id"] and contas[1]["login"] == args.participante
           and dados["owner"]["type"] == "Organization" and dados["visibility"] == "private"
           and dados["full_name"] == args.repositorio and dados["permissions"]["admin"]
           and not dados["archived"] and dados["default_branch"] == "main",
           "Confira a organização, o destino privado e as duas contas.")
    refs = git.referencias(repo)
    exigir(refs["branches"].keys() == {"main"} and not refs["tags"]
           and refs["branches"]["main"][1] is False, "Esperada só main desprotegida e sem tags.")
    ponta = refs["branches"]["main"][0]
    ids = [dados["id"], dados["owner"]["id"], *(c["id"] for c in contas)]
    if args.etapa == "antes":
        conferir(repo, ponta, ponta, 0, contas)
        with os.fdopen(os.open(args.registro, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as f:
            json.dump(dict(ids=ids, inicio=ponta), f)
        return
    registro = json.loads(args.registro.read_text())
    exigir(registro["ids"] == ids and re.fullmatch("[0-9a-f]{40}", registro["inicio"]),
           "Identidade ou revisão inicial divergente.")
    conferir(repo, registro["inicio"], ponta, ETAPAS.index(args.etapa), contas)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("etapa", choices=ETAPAS)
    parser.add_argument("repositorio")
    parser.add_argument("participante")
    parser.add_argument("registro", type=Path)
    try:
        executar(parser.parse_args())
    except Falha as erro:
        sys.exit(str(erro))
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError, IndexError, AttributeError):
        sys.exit("Confira o registro e o acesso ao GitHub. Não repita a escrita sem conferir a ponta.")
