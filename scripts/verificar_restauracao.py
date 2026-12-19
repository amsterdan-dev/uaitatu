"""Confere um bundle e um espelho local do destino sem consultar a origem ou alterar o Git."""
import argparse
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


class Falha(Exception):
    pass


def git(pasta, *args):
    ambiente = {
        "PATH": os.environ["PATH"], "GIT_CONFIG_NOSYSTEM": "1", "GIT_CONFIG_GLOBAL": os.devnull,
        "GIT_NO_REPLACE_OBJECTS": "1", "GIT_ALLOW_PROTOCOL": "file", "GIT_TERMINAL_PROMPT": "0",
    }
    resultado = subprocess.run(
        ["git", "-c", "core.hooksPath=" + os.devnull, *args], cwd=pasta, env=ambiente,
        stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=120,
    )
    if resultado.returncode:
        raise Falha("Falha na leitura ou na integridade do Git. Confira as cópias locais.")
    return resultado.stdout.rstrip(b"\n")


def referencias(pasta):
    if (git(pasta, "rev-parse", "--is-bare-repository") != b"true" or
            git(pasta, "rev-parse", "--is-shallow-repository") != b"false" or
            (pasta / "objects/info/alternates").exists()):
        raise Falha("Use um espelho completo e independente do destino.")
    git(pasta, "fsck", "--full", "--no-progress")
    return {nome: sha for sha, nome in
            (linha.split(b" ", 1) for linha in git(pasta, "show-ref", "--heads", "--tags").splitlines())}


def verificar(arquivo, destino, branch):
    nome = re.fullmatch(r"uaitatu-([a-f0-9]{40})\.bundle", arquivo.name)
    if not nome or not arquivo.is_file() or not destino.is_dir():
        raise Falha("Confira o nome original do bundle e a pasta do espelho.")
    ref = b"refs/heads/" + branch.encode()
    with tempfile.TemporaryDirectory(prefix="uaitatu-prova-") as d:
        copia = Path(d) / "backup.git"
        git(d, "clone", "--mirror", "--", str(arquivo.resolve()), str(copia))
        git(copia, "bundle", "verify", str(arquivo.resolve()))
        esperado = referencias(copia)
        sha = nome[1].encode()
        if esperado.get(ref) != sha or git(copia, "rev-parse", "HEAD") != sha:
            raise Falha("A revisão do arquivo diverge da branch indicada.")
        if git(destino, "symbolic-ref", "HEAD") != ref:
            raise Falha("A branch padrão do destino diverge da esperada.")
        if esperado != referencias(destino):
            raise Falha("Branches ou tags diferentes. Não ative o destino antes de investigar.")
        branches = sum(chave.startswith(b"refs/heads/") for chave in esperado)
        commits = int(git(copia, "rev-list", "--count", "--branches", "--tags"))
        arquivos = git(copia, "ls-tree", "-r", "-z", "--name-only", "HEAD").count(b"\0")
        return branches, len(esperado) - branches, commits, arquivos


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("arquivo", type=Path)
    parser.add_argument("destino", type=Path, help="Espelho recém-clonado do destino")
    parser.add_argument("--branch", default="main")
    args = parser.parse_args()
    try:
        b, t, c, a = verificar(args.arquivo, args.destino, args.branch)
        print(f"Cópia íntegra e referências iguais. {b} branches, {t} tags, {c} commits e {a} arquivos na revisão.")
    except Falha as erro:
        sys.exit(str(erro))
    except (OSError, ValueError, subprocess.TimeoutExpired):
        sys.exit("Não foi possível concluir a verificação local. Confira o Git, o espaço e os arquivos.")
