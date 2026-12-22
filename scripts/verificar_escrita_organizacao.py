"""Verifique a primeira escrita numerada no laboratório privado. Somente GET no GitHub."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys

import verificar_escrita as git
from verificar_criacao_guiada import INDICE, conferir, preservados
from verificar_escrita import exigir, Falha

RAIZ = "quadros/entregas/"
COLUNAS = ("backlog", "a-fazer", "em-andamento", "em-revisao", "concluido")
TITULO = "Conferir entrega de exemplo"
ETAPAS = ("antes", "quadro", "criacao", "movimento")
ASSUNTOS = ("Criar quadro: Entregas", f"Criar tarefa FIN-1: {TITULO}", f"Mover tarefa FIN-1: {TITULO}")


def historico(repo, usuario, inicio, ponta, quantidade):
    revisoes = []
    for assunto in reversed(ASSUNTOS[:quantidade]):
        exigir(ponta != inicio, "Falta uma ação. Confira o histórico antes de repetir.")
        item = git.consultar(f"{repo}/commits/{ponta}")
        mensagem = assunto if assunto == ASSUNTOS[0] else f'{assunto}\n\nPor @{usuario["login"]}'
        exigir(item["sha"] == ponta and len(item["parents"]) == 1
               and (item["author"] or {}).get("id") == usuario["id"]
               and item["commit"]["message"].strip() == mensagem,
               "Confira a ação, a autoria no GitHub, a mensagem e o número de pais.")
        revisoes.append(ponta)
        ponta = item["parents"][0]["sha"]
    exigir(ponta == inicio, "Há outra revisão entre a ativação e o quadro.")
    return list(reversed(revisoes))


def colunas_padrao(arquivos, dupla=False):
    if RAIZ + "backlog/.gitkeep" not in arquivos:
        simples = ("a-fazer", "em-andamento", "concluido")
        return (*simples, "em-revisao") if dupla else simples
    if RAIZ + "aguardando-merge/.gitkeep" in arquivos:
        return (*COLUNAS[:-1], "aguardando-merge", COLUNAS[-1])
    return COLUNAS


def conferir_quadro(repo, inicio, quadro, dupla=False):
    manifesto = RAIZ + "quadro.md"
    colunas = colunas_padrao(quadro, dupla)
    marcadores = {RAIZ + coluna + "/.gitkeep" for coluna in colunas}
    exigir(quadro.keys() == {INDICE, manifesto} | marcadores and quadro[INDICE] == inicio[INDICE]
           and all(modo == "100644" for modo, _ in quadro.values()),
           "Esperados o índice intacto, o manifesto e os marcadores.")
    vazio = quadro[RAIZ + "a-fazer/.gitkeep"][1]
    exigir(all(quadro[p][1] == vazio for p in marcadores) and git.texto(repo, vazio) == "",
           "Os marcadores devem estar vazios.")
    texto = git.texto(repo, quadro[manifesto][1])
    exigir(re.findall(r'^id: "([^"]+)"$', texto, re.M) == ["entregas"]
           and 'name: "Entregas"' in texto.splitlines()
           and re.findall(r'^ *- id: "([^"]+)"$', texto, re.M) == list(colunas),
           "Confira o quadro Entregas e as colunas padrão.")


def conferir_fin1(repo, arquivos, nome, blob):
    chave = "entregas/" + nome[:-3]
    indice = json.loads(git.texto(repo, arquivos[INDICE][1]))
    exigir(arquivos[INDICE][0] == "100644"
           and indice == dict(schema=2, prefix="FIN", lastNumber=1, numbers={chave: 1})
           and all(type(n) is int for n in (indice["schema"], indice["lastNumber"], indice["numbers"][chave])),
           "O índice precisa atribuir somente FIN-1 ao cartão criado.")
    topo, separador, corpo = git.texto(repo, blob[1]).partition("\n---\n")
    exigir(blob[0] == "100644" and separador and topo.startswith("---\n")
           and {f'id: "{nome[:-3]}"', f'title: "{TITULO}"', "order: 0"} <= set(topo.splitlines())
           and corpo.strip() == "Ensaio de **escrita individual**.", "Cartão divergente.")
    return indice


def conferir_cartao(repo, quadro, criacao, movimento=None):
    base = quadro | {INDICE: criacao[INDICE]}
    nome, blob = git.conferir_arquivo(base, criacao, RAIZ + "a-fazer/")
    conferir_fin1(repo, criacao, nome, blob)
    if movimento is not None:
        _, movido = git.conferir_arquivo(base, movimento, RAIZ + "concluido/", nome)
        exigir(movido == blob, "Conteúdo ou modo alterado no movimento.")


def executar(args):
    repo = git.caminho_repo(args.repositorio)
    usuario = git.consultar("user")
    dados = git.consultar(repo)
    titular = dados["owner"]
    exigir(titular["type"] == "Organization" and dados["full_name"].casefold() == args.repositorio.casefold()
           and dados["visibility"] == "private" and not dados["archived"] and dados["permissions"]["push"]
           and dados["default_branch"] == "main", "Use a organização e o destino privado de treino com escrita.")
    refs = git.referencias(repo)
    exigir(refs["branches"].keys() == {"main"} and not refs["tags"]
           and refs["branches"]["main"][1] is False, "Esperada somente main sem proteção e sem tags.")
    ponta = refs["branches"]["main"][0]
    identidade = dict(repo=dados["id"], titular=titular["id"], usuario=usuario["id"],
                      preservados=preservados(args.preservar, dados["id"]))
    if args.etapa == "antes":
        conferir(repo, None, ponta, "FIN")
        with os.fdopen(os.open(args.registro, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as saida:
            json.dump(dict(identidade, inicio=ponta), saida)
        print("Base confirmada. Apenas o índice FIN vazio no commit raiz.")
        return
    registro = json.loads(args.registro.read_text())
    inicio = registro.pop("inicio")
    exigir(registro == identidade and re.fullmatch("[0-9a-f]{40}", inicio),
           "Mudança de conta, titular, destino ou referências preservadas.")
    revisoes = historico(repo, usuario, inicio, ponta, ETAPAS.index(args.etapa))
    quadro, *cartao = [git.arvore(repo, sha) for sha in revisoes]
    conferir_quadro(repo, git.arvore(repo, inicio), quadro)
    if cartao:
        conferir_cartao(repo, quadro, *cartao)
    print(f"Etapa {args.etapa} confirmada. Commits individuais após a ativação — {len(revisoes)}.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("etapa", choices=ETAPAS)
    parser.add_argument("repositorio")
    parser.add_argument("registro", type=Path)
    parser.add_argument("--preservar", action="append", default=[], metavar="TITULAR/REPO")
    try:
        executar(parser.parse_args())
    except Falha as erro:
        sys.exit(str(erro))
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError, IndexError, AttributeError):
        sys.exit("Confira o acesso, a revisão e o registro local. Preserve a prova anterior.")
