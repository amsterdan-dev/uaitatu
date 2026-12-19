"""Prova de leitura para os três cartões do ensaio FIN. Nenhuma gravação ou entrega."""
import argparse
from functools import lru_cache
import json
import re
import subprocess
import sys

import verificar_escrita as git
from verificar_escrita import exigir, Falha

COLUNAS = {
    "inicio": ("a-fazer", "a-fazer", "a-fazer"),
    "branch": ("em-andamento", "a-fazer", "a-fazer"),
    "rascunho": ("em-andamento", "em-andamento", "a-fazer"),
    "revisao": ("em-revisao", "em-revisao", "a-fazer"),
    "marcado": ("em-revisao", "em-revisao", "a-fazer"),
    "merge": (None, "em-andamento", "a-fazer"),
}
LINHA = re.compile(r"- \[([ xX])\] UaiTatu — Encerrar (FIN-[12]) ao fazer merge <!-- uaitatu:([a-f0-9]{32}) -->")


def conferir_pr(pr, etapa, projeto):
    exigir(pr["head"]["repo"]["id"] == pr["base"]["repo"]["id"] == projeto
           and pr["base"]["ref"] == "main" and pr["head"]["ref"].startswith("fix/FIN-1-")
           and pr["draft"] is (etapa == "rascunho") and pr["merged"] is (etapa == "merge")
           and pr["state"] == ("closed" if etapa == "merge" else "open"),
           "Estado, origem ou destino do PR divergente.")
    linhas = pr["body"].splitlines()
    exigir(linhas[:3] == ["Ensaio do fluxo de revisão.", "", "UaiTatu FIN-1 FIN-2"] and len(linhas) == 5,
           "O texto original mudou ou há linhas inesperadas no PR.")
    itens = [LINHA.fullmatch(linha) for linha in linhas[3:]]
    exigir(all(itens) and len({m[3] for m in itens}) == 2 and
           {m[2]: m[1].lower() for m in itens} == {
               "FIN-1": "x" if etapa in ("marcado", "merge") else " ", "FIN-2": " "},
           "Esperava uma caixa por referência, sem detalhes privados e com a seleção prevista.")


def conferir_quadro(etapa, inicio, atual, ler, titular, chave):
    indice = "quadros/workspace.json"
    registro = json.loads(ler(inicio[indice]))
    numeros = registro["numbers"]
    exigir(registro["prefix"] == "FIN" and registro["lastNumber"] == 3
           and sorted(numeros.values()) == [1, 2, 3], "Use apenas os três cartões novos do ensaio FIN.")
    antes, depois = inicio.copy(), atual.copy()
    raiz = "quadros/ensaio-de-eventos/"
    for identificador, numero in numeros.items():
        quadro, cartao = identificador.split("/")
        exigir(quadro == "ensaio-de-eventos", "Quadro inesperado.")
        origem = antes.pop(f"{raiz}a-fazer/{cartao}.md")
        coluna = COLUNAS[etapa][numero - 1]
        if coluna is None:
            continue
        alvo = depois.pop(f"{raiz}{coluna}/{cartao}.md")
        # Os vizinhos podem mudar de posição. Só FIN-1 recebe o responsável da branch.
        def normalizar(arquivo):
            cabecalho, corpo = ler(arquivo).split("\n---", 1)
            return re.sub(r"(?m)^order: [0-9]+$", "order:", cabecalho), corpo
        original, corpo = normalizar(origem)
        final, texto = normalizar(alvo)
        if numero == 1 and etapa != "inicio":
            esperado = 'assignee: "' + titular + '"'
            exigir(esperado in final.splitlines(), "Atribuição incorreta.")
            original = re.sub(r"(?m)^assignee:.*$", esperado, original)
        exigir((original, corpo) == (final, texto), "O conteúdo de um cartão mudou além do esperado.")
    if etapa == "merge":
        fluxo = json.loads(ler(depois.pop(raiz + "fluxo.json")))
        encerrado = next(k.split("/")[1] for k, n in numeros.items() if n == 1)
        exigir([(c["id"], c["reference"], c["reason"], c["assignee"], c["column"])
                for c in fluxo["closed"]] == [(encerrado, "FIN-1", "completed", titular, "em-revisao")]
               and fluxo["notices"] == {"FIN-2": "O último PR foi integrado. Deseja encerrar a tarefa?"}
               and sorted(fluxo["processed"]) == [f"{chave}/FIN-1", f"{chave}/FIN-2"],
               "Encerramento, aviso ou registro do merge divergente.")
    exigir(antes == depois, "Apareceu uma alteração fora dos caminhos previstos.")


def conferir(etapa, dados, codigo, inicio, numero=None, revisao=None):
    exigir(all(re.fullmatch("[a-f0-9]{40}", sha) for sha in (inicio, revisao or inicio)),
           "Informe as revisões completas do laboratório.")
    d, c = git.caminho_repo(dados), git.caminho_repo(codigo)
    wd, pc = git.consultar(d), git.consultar(c)
    exigir(wd["id"] != pc["id"] and wd["owner"]["id"] == pc["owner"]["id"] == git.consultar("user")["id"]
           and all(r["private"] and r["permissions"]["admin"] and r["default_branch"] == "main"
                   for r in (wd, pc)), "Use o par pessoal privado de treinamento do titular.")
    fim = revisao or git.consultar(d + "/branches/main")["commit"]["sha"]
    if etapa not in ("inicio", "branch"):
        exigir(numero and numero > 0, "Informe o número do PR de teste.")
        conferir_pr(git.consultar(f"{c}/pulls/{numero}"), etapa, pc["id"])
    if inicio != fim:
        comparacao = git.consultar(f"{d}/compare/{inicio}...{fim}?per_page=1")
        exigir(comparacao["merge_base_commit"]["sha"] == inicio, "A revisão inicial não é ancestral do resultado.")

    @lru_cache(maxsize=16)
    def ler(arquivo):
        modo, sha = arquivo
        exigir(modo == "100644", "Esperava um arquivo comum do laboratório.")
        return git.texto(d, sha)

    conferir_quadro(etapa, git.arvore(d, inicio), git.arvore(d, fim), ler,
                    wd["owner"]["login"], f'{pc["id"]}/{numero}')
    if not revisao:
        exigir(git.consultar(d + "/branches/main")["commit"]["sha"] == fim, "A branch mudou durante a consulta.")
    print("Estado confirmado no Git para a etapa " + etapa + ".")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("etapa", choices=COLUNAS)
    parser.add_argument("dados")
    parser.add_argument("codigo")
    parser.add_argument("inicio", help="Commit dos três cartões antes da branch")
    parser.add_argument("--numero", type=int, help="Número do PR, a partir do rascunho")
    parser.add_argument("--revisao", help="Commit dos dados para conferir um estado anterior do quadro")
    args = parser.parse_args()
    try:
        conferir(**vars(args))
    except Falha as erro:
        sys.exit(str(erro))
    except (KeyError, TypeError, ValueError, OSError, subprocess.TimeoutExpired):
        sys.exit("Não foi possível confirmar o estado esperado. Confira as revisões e o acesso ao laboratório.")
