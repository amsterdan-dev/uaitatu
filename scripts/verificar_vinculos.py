"""Compara dois repositórios privados de ensaio antes e após o vínculo. Somente GET."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys

import verificar_escrita as git
from verificar_escrita import exigir, Falha


def conferir_app(app):
    exigir(app["id"] == 6284747 and app["slug"] == "uaitatu-automations"
           and app["name"] == "UaiTatu Automations" and app["owner"]["login"] == "caranguejo-mg"
           and app["permissions"] == {"contents": "read", "metadata": "read", "pull_requests": "write"}
           and app["events"] == [], "Confira a identidade, as permissões e os eventos da App de código.")


def estado(nome):
    repo = git.caminho_repo(nome)
    dados = git.consultar(repo)
    exigir(dados["full_name"].casefold() == nome.casefold() and dados["visibility"] == "private"
           and dados["permissions"]["admin"] and not dados["archived"] and not dados["disabled"],
           "Confira o destino privado e a administração atual.")
    refs = git.referencias(repo)
    branch = dados["default_branch"]
    exigir(branch in refs["branches"], "Branch padrão ausente.")
    return dict(id=dados["id"], titular=dados["owner"]["id"], tipo=dados["owner"]["type"],
                branch=branch, refs=refs)


def ponta(estado_repo):
    return estado_repo["refs"]["branches"][estado_repo["branch"]][0]


def conferir_commit(repo, antes, depois, projeto, autor, migracao=False):
    exigir(antes != depois and re.fullmatch("[0-9a-f]{40}", depois), "Falta o commit de configuração.")
    mensagem = "Numerar workspace FIN" if migracao else "Configurar projeto do workspace"
    if migracao:
        mensagem += "\n\nAprovação de @" + git.consultar("user")["login"]
    commit = git.consultar(f"{repo}/commits/{depois}")
    exigir(commit["sha"] == depois and [p["sha"] for p in commit["parents"]] == [antes]
           and (commit["author"] or {}).get("id") == autor
           and commit["commit"]["message"].strip() == mensagem,
           "Confira a autoria, a mensagem e a sequência de commits.")
    original = git.arvore(repo, antes)
    atual = git.arvore(repo, depois)
    caminho = "quadros/workspace.json" if migracao else f".uaitatu/projetos/{projeto}.json"
    arquivo = atual.pop(caminho, None)
    exigir(caminho not in original and arquivo and arquivo[0] == "100644" and original == atual,
           "Apenas o arquivo novo previsto pode mudar.")
    if migracao:
        previsto = dict(schema=2, prefix="FIN", lastNumber=1, numbers={"entregas/exemplo": 1})
        exigir(json.loads(git.texto(repo, arquivo[1])) == previsto, "Índice diferente da prévia de ensaio.")
        return
    esperado = json.dumps(dict(schema=1, repository=projeto), separators=(",", ":")) + "\n"
    exigir(git.texto(repo, arquivo[1]) == esperado, "Arquivo de configuração divergente.")


def executar(args):
    conferir_app(git.consultar("apps/uaitatu-automations"))
    autor = git.consultar("user")["id"]
    dados = estado(args.dados)
    codigo = estado(args.codigo)
    exigir(dados["id"] != codigo["id"] and dados["titular"] == codigo["titular"]
           and dados["tipo"] == codigo["tipo"] and not dados["refs"]["branches"][dados["branch"]][1],
           "Use dois repositórios do mesmo titular e uma branch de dados sem proteção.")
    atual = dict(autor=autor, dados=dados, codigo=codigo)
    repo = git.caminho_repo(args.dados)
    if args.etapa in ("antes", "legado"):
        arquivos = git.arvore(repo, ponta(dados))
        exigir(f".uaitatu/projetos/{codigo['id']}.json" not in arquivos, "Projeto já configurado.")
        if args.etapa == "legado":
            exigir("quadros/workspace.json" not in arquivos and
                   "quadros/entregas/a-fazer/exemplo.md" in arquivos, "Use o exemplo anterior à numeração.")
        else:
            exigir("quadros/workspace.json" in arquivos, "Use um workspace numerado.")
        with os.fdopen(os.open(args.registro, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as saida:
            json.dump(atual, saida)
        print("Base privada registrada sem ler o conteúdo do projeto de código.")
        return
    inicial = json.loads(args.registro.read_text())
    anterior = ponta(inicial["dados"])
    nova = ponta(dados)
    if args.etapa in ("depois", "numerado"):
        inicial["dados"]["refs"]["branches"][inicial["dados"]["branch"]][0] = nova
    exigir(inicial == atual, "Mudança inesperada na conta, nos repositórios, nas branches ou nas tags.")
    if args.etapa in ("depois", "numerado"):
        conferir_commit(repo, anterior, nova, codigo["id"], autor, args.etapa == "numerado")
        print("Um commit individual verificado. Arquivos anteriores e referências de código preservados.")
    else:
        print("Prévia sem alteração nas referências.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("etapa", choices=["legado", "numerado", "antes", "intacto", "depois"])
    parser.add_argument("dados")
    parser.add_argument("codigo")
    parser.add_argument("registro", type=Path)
    try:
        executar(parser.parse_args())
    except Falha as erro:
        sys.exit(str(erro))
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError, IndexError):
        sys.exit("Confira a conta no gh, o acesso ao GitHub e o registro local. Preserve a base inicial.")
