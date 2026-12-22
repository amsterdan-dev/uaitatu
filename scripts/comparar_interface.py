"""Compara saídas locais do relator spec do Node, sem expor nomes ou conteúdo dos testes."""
import argparse
from pathlib import Path
import re


def resumo(log):
    nomes = re.findall(r"^✔ (.+) \([\d.]+ms\)$", log, re.M)
    tempos = re.findall(r"^ℹ duration_ms ([\d.]+)$", log, re.M)
    if not nomes or len(tempos) != 1 or len(set(nomes)) != len(nomes):
        raise ValueError("Registro incompleto ou cenários repetidos.")
    for campo in ("tests", "pass", "fail", "cancelled", "skipped", "todo"):
        esperado = len(nomes) if campo in ("tests", "pass") else 0
        if re.findall(rf"^ℹ {campo} (\d+)$", log, re.M) != [str(esperado)]:
            raise ValueError(f"Total inesperado em {campo}. Confira o registro local.")
    return set(nomes), float(tempos[0]) / 1000


def comparar(antes, depois):
    originais, inicio = resumo(antes)
    finais, fim = resumo(depois)
    if originais != finais:
        raise ValueError("Os cenários mudaram. Compare os nomes antes de medir o ganho.")
    if inicio <= 0 or fim <= 0:
        raise ValueError("Tempo inválido.")
    return f"{len(finais)} cenários idênticos. De {inicio:.2f} s para {fim:.2f} s. Variação de {(fim / inicio - 1):+.1%}."


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("antes", type=Path)
    parser.add_argument("depois", type=Path)
    args = parser.parse_args()
    try:
        print(comparar(args.antes.read_text(), args.depois.read_text()))
    except ValueError as erro:
        parser.error(str(erro))
