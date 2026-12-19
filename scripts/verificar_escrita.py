"""Prova somente de leitura para o ensaio individual em um workspace de treinamento sem índice."""
import argparse
import base64
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys


class Falha(Exception):
    pass


def exigir(condicao, motivo):
    if not condicao:
        raise Falha(motivo)


def consultar(caminho):
    resultado = subprocess.run(
        ["gh", "api", "--method", "GET", "--hostname", "github.com", caminho],
        capture_output=True, timeout=40, check=False,
    )
    exigir(resultado.returncode == 0, "Falha de leitura. Confira gh, a conta e a disponibilidade do GitHub.")
    return json.loads(resultado.stdout)


def arvore(repo, revisao):
    resposta = consultar(f"{repo}/git/trees/{revisao}?recursive=1")
    exigir(resposta["truncated"] is False, "Árvore incompleta.")
    return {item["path"]: (item["mode"], item["sha"]) for item in resposta["tree"]
            if item["type"] != "tree"}


def texto(repo, sha):
    blob = consultar(f"{repo}/git/blobs/{sha}")
    exigir(blob["sha"] == sha and blob["encoding"] == "base64", "Arquivo não confirmado.")
    return base64.b64decode(blob["content"]).decode("utf-8")


def preparar(repo, anterior, origem, destino):
    colunas = (origem, destino) if destino is not None else (origem,)
    exigir(all(re.fullmatch(r"[a-z0-9_-]+", coluna) for coluna in colunas),
           "Informe os identificadores das colunas, sem caminhos.")
    exigir("quadros/workspace.json" not in anterior, "Este ensaio requer um workspace sem índice.")
    quadros = [p[:-len("quadro.md")] for p in anterior if re.fullmatch(r"quadros/[^/]+/quadro.md", p)]
    exigir(len(quadros) == 1, "Use um único quadro de teste com manifesto.")
    raiz = quadros[0]
    for coluna in colunas:
        pasta = raiz + coluna + "/"
        exigir(pasta + ".gitkeep" in anterior and
               not any(p.startswith(pasta) and p.endswith(".md") for p in anterior),
               "Use apenas colunas vazias com .gitkeep para não reordenar outros arquivos.")
    # O núcleo normaliza as posições de todas as colunas após uma ação sobre cartões.
    ordens = {}
    for caminho, (_, sha) in anterior.items():
        if re.fullmatch(r"quadros/[^/]+/[^/]+/[^/]+\.md", caminho):
            cabecalho, separador, _ = texto(repo, sha).replace("\r\n", "\n").partition("\n---")
            exigir(cabecalho.startswith("---\n") and separador, "Use cartões com cabeçalho válido.")
            valor = re.search(r'^order: *"?([0-9]+)"? *$', cabecalho, re.M)
            exigir(valor, "Confira a ordem dos cartões antes do ensaio.")
            ordens.setdefault(caminho.rsplit("/", 1)[0], []).append(int(valor[1]))
    exigir(all(sorted(v) == list(range(len(v))) for v in ordens.values()),
           "Há posições que seriam renumeradas. Não prossiga com este quadro.")
    return raiz


def conferir_arquivo(antes, depois, pasta, nome=None):
    exigir(antes.items() <= depois.items(), "Um arquivo anterior foi removido ou alterado.")
    novos = depois.keys() - antes.keys()
    exigir(len(novos) == 1, "Esperado um único Markdown adicional.")
    caminho = novos.pop()
    arquivo = caminho.rsplit("/", 1)[-1]
    exigir(caminho == pasta + arquivo and re.fullmatch(r"[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\.md", arquivo)
           and (nome is None or arquivo == nome), "Destino ou identificador inesperado.")
    return arquivo, depois[caminho]


def conferir_commit(repo, sha, login, acao, titulo):
    commit = consultar(f"{repo}/git/commits/{sha}")
    exigir(len(commit["parents"]) == 1, "Histórico inesperado.")
    mensagem = commit["message"].strip()
    exigir(mensagem == f"{acao} tarefa: {titulo}\n\nPor @{login}",
           "Mensagem divergente. Confira a ação e a identificação privada antes de prosseguir.")
    return commit["parents"][0]["sha"]


def caminho_repo(nome):
    exigir(re.fullmatch(r"[A-Za-z0-9-]+/[A-Za-z0-9_-][A-Za-z0-9_.-]*", nome),
           "Informe titular/repositório.")
    return "repos/" + nome


def referencias(repo):
    branches = {}
    pagina = 1
    while True:
        itens = consultar(f"{repo}/branches?per_page=100&page={pagina}")
        for item in itens:
            exigir(item["name"] not in branches, "Lista de branches inconsistente.")
            branches[item["name"]] = [item["commit"]["sha"], item["protected"]]
        if len(itens) < 100:
            break
        pagina += 1
    tags = {item["ref"]: item["object"]["sha"] for item in consultar(repo + "/git/matching-refs/tags/")}
    return {"branches": branches, "tags": tags}


def conferir_isolamento(nome, repo, dados, ponta, inicial, anterior, salvo=None):
    original = caminho_repo(nome)
    fonte = consultar(original)
    exigir(fonte["id"] != dados["id"] and fonte["private"] and fonte["owner"]["id"] == dados["owner"]["id"]
           and fonte["default_branch"] == "main", "Confirme dois repositórios privados distintos do mesmo titular.")
    origem = referencias(original)
    copia = referencias(repo)
    exigir(origem["branches"]["main"][0] == inicial and copia["branches"]["main"][0] == ponta,
           "Revisão inesperada na origem ou na cópia.")
    exigir(arvore(original, inicial) == anterior, "A árvore da origem diverge da base restaurada.")
    registro = {"id": fonte["id"], "nome": nome, "refs": origem, "copia": copia}
    if salvo is None:
        exigir({k: v[0] for k, v in origem["branches"].items()} ==
               {k: v[0] for k, v in copia["branches"].items()} and origem["tags"] == copia["tags"],
               "Branches ou tags diferentes antes do ensaio.")
    else:
        # A única ponta que pode avançar neste ensaio é main da cópia.
        copia["branches"]["main"][0] = inicial
        exigir(registro == salvo, "Identidade, proteção, branch ou tag mudou fora da escrita prevista.")
    return registro


def executar(args):
    repo = caminho_repo(args.repositorio)
    usuario = consultar("user")
    dados = consultar(repo)
    exigir(dados["private"] and not dados["archived"] and dados["permissions"]["push"]
           and dados["owner"]["id"] == usuario["id"], "Use um repositório privado pessoal de teste com escrita.")
    exigir(dados["default_branch"] == "main", "Este roteiro usa a branch padrão main.")
    branch = consultar(repo + "/branches/main")
    exigir(not branch["protected"], "Use um destino de ensaio com gravação direta permitida.")
    ponta = branch["commit"]["sha"]
    if args.etapa == "antes":
        destino = None if args.original else args.destino
        exigir(args.origem != destino, "Escolha duas colunas diferentes.")
        anterior = arvore(repo, ponta)
        raiz = preparar(repo, anterior, args.origem, destino)
        titulo = "Teste UaiTatu " + secrets.token_hex(4)
        base = dict(id=dados["id"], ponta=ponta, raiz=raiz, origem=args.origem, destino=destino, titulo=titulo)
        if args.original:
            base["original"] = conferir_isolamento(args.original, repo, dados, ponta, ponta, anterior)
            print("Origem e cópia distintas com branches, tags e árvore inicial iguais.")
        with os.fdopen(os.open(args.registro, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as saida:
            json.dump(base, saida)
        print(f"{len(anterior)} arquivos de partida. Use o título {titulo}")
        return
    base = json.loads(args.registro.read_text())
    exigir(base["id"] == dados["id"], "O registro pertence a outro repositório.")
    if "original" in base or args.original:
        exigir(args.etapa == "criacao" and args.original and base.get("original", {}).get("nome") == args.original,
               "Repita --original com o mesmo repositório e use a etapa criacao.")
    exigir(ponta != base["ponta"], "A branch continua na revisão inicial. Confira antes de repetir.")
    login = usuario["login"]
    criacao = ponta
    if args.etapa == "movimento":
        criacao = conferir_commit(repo, ponta, login, "Mover", base["titulo"])
    pai = conferir_commit(repo, criacao, login, "Criar", base["titulo"])
    exigir(pai == base["ponta"], "Há commits intermediários. Confira o histórico sem repetir a ação.")
    anterior = arvore(repo, pai)
    if args.original:
        conferir_isolamento(args.original, repo, dados, ponta, pai, anterior, base["original"])
        autor = consultar(f"{repo}/commits/{criacao}").get("author")
        exigir(autor and autor.get("id") == usuario["id"], "O GitHub não confirmou a autoria da conta de teste.")
        print("Origem intacta. Conferidas a autoria e as demais branches, proteções e tags da cópia.")
    nome, blob = conferir_arquivo(anterior, arvore(repo, criacao), base["raiz"] + base["origem"] + "/")
    cabecalho, separador, corpo = texto(repo, blob[1]).partition("\n---\n")
    campos = cabecalho.splitlines()
    exigir(blob[0] == "100644" and separador and cabecalho.startswith("---\n")
           and f'id: "{nome[:-3]}"' in campos and f'title: "{base["titulo"]}"' in campos
           and "order: 0" in campos and corpo.strip() == "Ensaio de **escrita individual**.",
           "Confira o identificador, o título e o Markdown do cartão criado.")
    if args.etapa == "movimento":
        _, movido = conferir_arquivo(anterior, arvore(repo, ponta), base["raiz"] + base["destino"] + "/", nome)
        exigir(movido == blob, "O conteúdo ou modo do cartão mudou no movimento.")
        print("Movimento confirmado em outro commit, com mesmo arquivo, conteúdo e modo.")
    print(f"Criação e identificação privada confirmadas. {len(anterior)} arquivos anteriores intactos.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("etapa", choices=["antes", "criacao", "movimento"])
    parser.add_argument("repositorio")
    parser.add_argument("registro", type=Path)
    parser.add_argument("--origem", default="a-fazer")
    modo = parser.add_mutually_exclusive_group()
    modo.add_argument("--destino", default="concluido")
    modo.add_argument("--original", help="Repositório de origem a preservar na prova de criação única na cópia")
    try:
        executar(parser.parse_args())
    except Falha as erro:
        sys.exit(str(erro))
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError, IndexError):
        sys.exit("Falha de verificação. Confira o registro local, o acesso e a resposta da API sem expor dados.")
