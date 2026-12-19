"""Confere por GET o ensaio com proteção clássica de main, sem ler o corpo dos cartões."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

from verificar_escrita import Falha, caminho_repo, consultar, exigir, referencias


def conferir(nome):
    repo = caminho_repo(nome)
    dados = consultar(repo)
    exigir(dados["default_branch"] == "main" and dados["permissions"]["admin"] is True
           and dados["permissions"]["push"] is True and dados["archived"] is False,
           "Confira a branch padrão, o repositório de treino e o acesso administrativo com escrita.")
    regras = consultar(repo + "/branches/main/protection")
    revisao = regras.get("required_pull_request_reviews") or {}
    aprovacoes = revisao.get("required_approving_review_count", 0)
    exigir(type(aprovacoes) is int and aprovacoes >= 1, "Exigência de PR com aprovação não confirmada.")
    exigir((regras.get("enforce_admins") or {}).get("enabled") is True,
           "A proteção precisa valer também para administradores.")
    for chave in ("allow_force_pushes", "allow_deletions"):
        exigir((regras.get(chave) or {}).get("enabled") is False,
               "Confirme o bloqueio de envio forçado e de exclusão da branch.")
    excecoes = revisao.get("bypass_pull_request_allowances") or {}
    exigir(not any(excecoes.values()), "Há exceções que permitem contornar a revisão.")
    refs = referencias(repo)
    sha, protegida = refs["branches"]["main"]
    exigir(protegida is True, "O indicador de proteção de main não foi confirmado.")
    arvore = consultar(f"{repo}/git/trees/{sha}?recursive=1")
    exigir(arvore["truncated"] is False, "Árvore incompleta.")
    arquivos = [item for item in arvore["tree"] if item["type"] == "blob"]
    exigir(any(item["path"].startswith("quadros/") and item["path"].endswith("/quadro.md")
               for item in arquivos), "O ensaio requer um quadro existente.")
    exigir(consultar(repo + "/pulls?state=all&per_page=1") == [], "Use um ambiente de treinamento sem PRs anteriores.")
    ponta = consultar(repo + "/branches/main")
    exigir(ponta["protected"] is True and ponta["commit"]["sha"] == sha, "A branch mudou durante a consulta.")
    return dict(id=dados["id"], visibilidade=dados["visibility"], referencias=refs,
                aprovacoes=aprovacoes, arvore=arvore["sha"], arquivos=len(arquivos))


def executar(etapa, nome, registro):
    resumo = conferir(nome)
    if etapa == "antes":
        with os.fdopen(os.open(registro, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as saida:
            json.dump(resumo, saida)
    else:
        exigir(json.loads(registro.read_text()) == resumo, "O destino, as referências, a proteção ou a árvore mudaram.")
        print("Mesmas referências, proteção verificada e árvore de dados.")
    print(f"PR obrigatório inclusive para administradores. Aprovações exigidas: {resumo['aprovacoes']}. "
          f"Arquivos: {resumo['arquivos']}. Nenhum PR.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("etapa", choices=["antes", "depois"])
    parser.add_argument("repositorio")
    parser.add_argument("registro", type=Path)
    args = parser.parse_args()
    try:
        executar(args.etapa, args.repositorio, args.registro)
    except Falha as erro:
        sys.exit(str(erro))
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError, AttributeError):
        sys.exit("Prova inconclusiva. Confira registro, acesso e respostas do GitHub.")
