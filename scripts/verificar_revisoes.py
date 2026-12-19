"""Conferência somente de leitura do PR de treinamento e do histórico do quadro."""
import argparse
import json
import re
import subprocess
import sys

from verificar_escrita import Falha, arvore, caminho_repo, consultar, exigir, texto

ETAPAS = ("inicio", "rascunho", "pronto", "sem_escrita", "ajustes", "correcao", "aprovacao", "fechamento")
COLUNAS = ("a-fazer", "em-andamento", "em-revisao", "em-revisao", "em-andamento",
           "em-andamento", "aguardando-merge", "em-andamento")


def conferir_pr(pr, pareceres, projeto, titular, revisor):
    exigir(pr["base"]["repo"]["id"] == pr["head"]["repo"]["id"] == projeto
           and pr["base"]["ref"] == "main" and pr["user"]["login"] == titular
           and pr["state"] == "closed" and pr["merged"] is False,
           "Esperava um PR interno do titular fechado sem integrar.")
    exigir(titular.casefold() != revisor.casefold() and len(pareceres) == 3
           and all(r["user"]["login"] == revisor for r in pareceres)
           and [r["state"] for r in pareceres] == ["CHANGES_REQUESTED", "CHANGES_REQUESTED", "APPROVED"]
           and len({r["id"] for r in pareceres}) == 3,
           "Esperava dois pedidos e uma aprovação distintos da mesma segunda conta.")
    primeiro, segundo, ultimo = [r["commit_id"] for r in pareceres]
    exigir(primeiro == segundo and segundo != ultimo and ultimo == pr["head"]["sha"],
           "Os pedidos devem preceder a correção e a aprovação deve valer para a ponta final.")
    linhas = pr["body"].splitlines()
    exigir(len(linhas) == 4 and linhas[:3] == ["Ensaio de treinamento. Fechar sem integrar.", "", "UaiTatu FIN-4"]
           and re.fullmatch(r"- \[ \] UaiTatu — Encerrar FIN-4 ao fazer merge <!-- uaitatu:[0-9a-f]{32} -->", linhas[3]),
           "Descrição ou caixa de FIN-4 divergente.")


def conferir_dados(revisoes, carregar, commit, ler):
    exigir(len(revisoes) == len(ETAPAS) and all(re.fullmatch("[0-9a-f]{40}", r) for r in revisoes),
           "Informe as oito revisões completas em ordem.")
    base = carregar(revisoes[0]).copy()
    raiz = "quadros/ensaio-de-eventos/"
    indice = json.loads(ler(base["quadros/workspace.json"][1]))
    ids = [chave for chave, numero in indice["numbers"].items() if numero == 4]
    exigir(indice["prefix"] == "FIN" and len(ids) == 1 and
           re.fullmatch(r"ensaio-de-eventos/[a-f0-9-]+", ids[0]), "Referência FIN-4 inesperada.")
    nome = ids[0].split("/")[1] + ".md"

    def cartao(arvore_atual, coluna):
        pasta = raiz + coluna + "/"
        arquivo = arvore_atual.pop(pasta + nome, None)
        exigir(arquivo and arquivo[0] == "100644", "Cartão ausente ou irregular em " + coluna + ".")
        ordem = sum(p.startswith(pasta) and p.endswith(".md") for p in arvore_atual)
        cabecalho, separador, corpo = ler(arquivo[1]).partition("\n---")
        exigir(separador and re.findall(r"(?m)^order: (.*)$", cabecalho) == [str(ordem)],
               "Esperava o cartão no fim da coluna " + coluna + ".")
        return re.sub(r"(?m)^order: [0-9]+$", "order:", cabecalho), corpo

    conteudo = cartao(base, COLUNAS[0])
    for i, sha in enumerate(revisoes[1:], 1):
        anterior = revisoes[i - 1]
        if i in (3, 5):
            exigir(sha == anterior, "Houve gravação inesperada em " + ETAPAS[i] + ".")
            continue
        registro = commit(sha)
        exigir([p["sha"] for p in registro["parents"]] == [anterior]
               and registro["author"]["type"] == "Bot"
               and registro["commit"]["message"].splitlines()[0] == "Aplicar automações do quadro",
               "Sequência ou autoria divergente em " + ETAPAS[i] + ".")
        atual = carregar(sha).copy()
        exigir(cartao(atual, COLUNAS[i]) == conteudo and atual == base,
               "Caminho ou conteúdo divergente em " + ETAPAS[i] + ".")


def executar(dados, codigo, numero, revisor, revisoes):
    d, c = caminho_repo(dados), caminho_repo(codigo)
    titular = consultar("user")
    workspace, projeto = consultar(d), consultar(c)
    exigir(numero > 0 and workspace["id"] != projeto["id"]
           and all(repo["private"] and repo["owner"]["id"] == titular["id"]
                   and repo["permissions"]["admin"] and repo["default_branch"] == "main"
                   for repo in (workspace, projeto)), "Use o par privado pessoal do titular.")
    caminho = f"{c}/pulls/{numero}"
    conferir_pr(consultar(caminho), consultar(caminho + "/reviews?per_page=100"),
                projeto["id"], titular["login"], revisor)
    conferir_dados(revisoes, lambda sha: arvore(d, sha), lambda sha: consultar(d + "/commits/" + sha),
                   lambda sha: texto(d, sha))
    print("Pareceres, correção, fechamento sem merge e cinco movimentos conferidos.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dados")
    parser.add_argument("codigo")
    parser.add_argument("numero", type=int)
    parser.add_argument("revisor")
    parser.add_argument("revisoes", nargs=8, metavar="SHA", help=", ".join(ETAPAS))
    try:
        executar(**vars(parser.parse_args()))
    except Falha as erro:
        sys.exit(str(erro))
    except (KeyError, TypeError, ValueError, IndexError, OSError, subprocess.TimeoutExpired):
        sys.exit("Não foi possível confirmar a prova. Confira entradas e acesso ao laboratório.")
