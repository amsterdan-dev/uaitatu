"""Confere a primeira ativação em repositório privado de ensaio. Faz somente leituras no GitHub."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys

import verificar_escrita as git
from verificar_escrita import exigir, Falha

INDICE = "quadros/workspace.json"


def conferir(repo, anterior, ponta, sigla):
    exigir(ponta and ponta != anterior, "O commit de ativação não foi encontrado. Verifique o destino antes de repetir.")
    commit = git.consultar(f"{repo}/git/commits/{ponta}")
    pais = [pai["sha"] for pai in commit["parents"]]
    exigir(commit["sha"] == ponta and pais == ([anterior] if anterior else []),
           "A revisão inicial e o novo commit não são consecutivos.")
    arquivos = git.arvore(repo, ponta)
    indice = arquivos.pop(INDICE, None)
    exigir(indice and indice[0] == "100644", "Índice ausente ou modo incorreto.")
    exigir(arquivos == (git.arvore(repo, anterior) if anterior else {}),
           "Outros arquivos foram adicionados, removidos ou alterados.")
    dados = json.loads(git.texto(repo, indice[1]))
    exigir(dados == dict(schema=2, prefix=sigla, lastNumber=0, numbers={})
           and type(dados["lastNumber"]) is int and type(dados["schema"]) is int,
           "O índice não corresponde à sigla e ao contador inicial.")


def preservados(nomes, destino):
    """Compare apenas os repositórios indicados na CLI, sem ler seus arquivos."""
    resultados = {}
    for nome in nomes:
        repo = git.caminho_repo(nome)
        dados = git.consultar(repo)
        chave = str(dados["id"])
        exigir(dados["id"] != destino and chave not in resultados,
               "Use repositórios distintos entre si e diferentes do destino.")
        referencias = git.referencias(repo)
        resumo = [dados["owner"]["id"], dados["default_branch"], referencias]
        resultados[chave] = [dados["visibility"], hashlib.sha256(json.dumps(resumo, sort_keys=True).encode()).hexdigest()]
    return resultados


def conferir_readme_inicial(repo, ponta, arquivos):
    exigir(arquivos.keys() == {"README.md"} and arquivos["README.md"][0] == "100644",
           "O ensaio com README inicial exige apenas README.md como arquivo regular na raiz.")
    commit = git.consultar(f"{repo}/git/commits/{ponta}")
    exigir(commit["sha"] == ponta and commit["parents"] == [],
           "O README precisa estar no único commit inicial do ensaio.")


def executar(args):
    exigir(not args.readme_inicial or args.etapa == "antes",
           "Use --readme-inicial somente para conferir o ponto de partida.")
    exigir(args.revisao is None or args.etapa == "depois",
           "Informe a revisão confirmada somente ao repetir a etapa depois.")
    repo = git.caminho_repo(args.repositorio)
    dados = git.consultar(repo)
    exigir(dados["visibility"] == "private" and not dados["archived"] and dados["permissions"]["admin"],
           "Use um destino privado de ensaio que você administra.")
    if args.organizacao is not None:
        esperado = args.organizacao.casefold()
        titular = dados["owner"]
        exigir(esperado == args.repositorio.split("/")[0].casefold()
               and titular.get("type") == "Organization"
               and titular.get("login", "").casefold() == esperado,
               "O destino deve pertencer à organização indicada. Confira o titular no GitHub.")
    branch = dados["default_branch"]
    branches = git.consultar(repo + "/branches?per_page=2")
    exigir(isinstance(branches, list) and (not branches or (
        len(branches) == 1 and branches[0]["name"] == branch and branches[0]["protected"] is False)),
        "Use um repositório novo, vazio ou só com a branch padrão sem proteção.")
    ponta = branches[0]["commit"]["sha"] if branches else None
    exigir(not branches or re.fullmatch("[0-9a-f]{40}", ponta), "Revisão inválida na branch padrão.")
    base = dict(id=dados["id"], titular=dados["owner"]["id"], branch=branch, ponta=ponta)
    if args.organizacao is not None:
        base["organizacao"] = esperado
    if args.preservar:
        base["preservados"] = preservados(args.preservar, dados["id"])
    if args.etapa == "antes":
        arquivos = git.arvore(repo, ponta) if ponta else {}
        if args.readme_inicial:
            conferir_readme_inicial(repo, ponta, arquivos)
        exigir(arquivos.keys() <= {"README.md", "LICENSE", ".gitignore"} and
               all(modo in ("100644", "100755") for modo, _ in arquivos.values()),
               "Há conteúdo fora do ensaio. Preserve os arquivos e escolha outro destino.")
        with os.fdopen(os.open(args.registro, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as saida:
            json.dump(base, saida)
        print(f"Ponto de partida registrado. Total de arquivos iniciais — {len(arquivos)}.")
        return

    inicial = json.loads(args.registro.read_text())
    exigir(isinstance(inicial, dict), "Registro inicial inválido.")
    exigir(inicial.get("organizacao") == base.get("organizacao"),
           "Repita a mesma opção --organizacao do registro inicial.")
    exigir(inicial.get("preservados") == base.get("preservados"),
           "Confira a lista de repositórios preservados, sua visibilidade, titularidade, branches e tags.")
    anterior = inicial["ponta"]
    exigir(inicial == dict(base, ponta=anterior) and
           (anterior is None or re.fullmatch("[0-9a-f]{40}", anterior)),
           "Confira o registro, o repositório, o titular e a branch.")
    if args.etapa == "intacto":
        exigir(ponta == anterior, "A revisão mudou. Examine o histórico antes de continuar.")
        print("A revisão inicial permanece intacta.")
        return
    exigir(re.fullmatch("[A-Z][A-Z0-9]{1,11}", args.sigla), "Informe a sigla esperada em maiúsculas.")
    if args.revisao is not None:
        exigir(ponta == args.revisao, "A revisão mudou após a ativação. Confira o histórico.")
    conferir(repo, anterior, ponta, args.sigla)
    print("Um único commit acrescentou o índice inicial. Arquivos anteriores preservados.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("etapa", choices=["antes", "intacto", "depois"])
    parser.add_argument("repositorio")
    parser.add_argument("registro", type=Path)
    parser.add_argument("--sigla", default="FIN")
    parser.add_argument("--organizacao", metavar="LOGIN",
                        help="Exija a mesma organização titular em todas as etapas do ensaio")
    parser.add_argument("--readme-inicial", action="store_true",
                        help="Na etapa antes, exija um único commit com apenas README.md no modo 100644")
    parser.add_argument("--revisao", help="SHA completo do commit de ativação já conferido, para testar a reabertura")
    parser.add_argument("--preservar", action="append", default=[], metavar="TITULAR/REPO",
                        help="Compare as referências de outro repositório. Repita a opção para cada um.")
    try:
        executar(parser.parse_args())
    except Falha as erro:
        sys.exit(str(erro))
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError, IndexError):
        sys.exit("Confira a conta no gh, o GitHub e o registro local. Não sobrescreva um registro anterior.")
