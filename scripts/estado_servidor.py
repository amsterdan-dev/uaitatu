"""Confere os dois arquivos operacionais de instâncias paradas, sem mostrar os dados."""
from hashlib import sha256
import json
from pathlib import Path
import sys

ARQUIVOS = ("admissions-v1.json", "deliveries-v1.json")


def conferir(condicao):
    if not condicao:
        raise ValueError("Estado incompleto ou divergente.")


def impressao(pasta):
    conferir(not pasta.is_symlink() and pasta.is_dir())
    conferir({p.name for p in pasta.iterdir()} == set(ARQUIVOS))
    resumo = sha256()
    for nome in ARQUIVOS:
        caminho = pasta / nome
        conferir(not caminho.is_symlink() and caminho.is_file() and caminho.stat().st_nlink == 1)
        dados = caminho.read_bytes()
        objeto = json.loads(dados)
        conferir(isinstance(objeto, dict))
        if nome == ARQUIVOS[0]:
            conferir(type(objeto.get("Released")) is int and isinstance(objeto.get("Entries"), list))
        else:
            conferir(type(objeto.get("Last")) is int and isinstance(objeto.get("Links"), dict))
        # Hash dos dois arquivos na ordem fixa, sem depender do nome do volume ou da CPU.
        resumo.update(sha256(dados).digest())
    return resumo.digest()


def comparar(origem, destino):
    conferir(not origem.samefile(destino))
    antes = impressao(origem)
    conferir(antes == impressao(destino) == impressao(origem))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Uso: python3 -B scripts/estado_servidor.py PASTA_BETA_ORIGEM PASTA_BETA_RESTAURADA")
    try:
        comparar(Path(sys.argv[1]), Path(sys.argv[2]))
    except (OSError, ValueError, RecursionError):
        sys.exit("Cópia não confirmada. Mantenha o destino parado e confira o manual de mudança.")
    print("Cadastro e diário idênticos nas duas pastas.")
