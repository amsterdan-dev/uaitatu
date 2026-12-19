"""Confere o diário do laboratório isolado de um PR sem imprimir identificadores."""
import argparse
import json
import sys

from verificar_escrita import exigir, Falha


def conferir(diario, etapa, entrega):
    exigir(type(entrega) is int and entrega > 0, "Informe o ID numérico da entrega da revisão.")
    vinculo, = diario["Links"].values()
    pr, = vinculo["Pulls"].values()
    antes = etapa in ("pausa", "recusa")
    exigir(antes or etapa == "retomada", "Etapa desconhecida.")
    if antes:
        exigir(vinculo["Pending"] == entrega and 0 < vinculo["Last"] < entrega
               and vinculo["Last"] <= diario["Last"] < entrega and pr["Stage"] == "ready",
               "A revisão deveria estar pendente, com o PR pronto no último registro salvo.")
    else:
        exigir(vinculo["Pending"] is None and vinculo["Last"] == entrega <= diario["Last"]
               and pr["Stage"] == "changes", "A entrega ainda não foi concluída ou outra já avançou.")
    esperado = etapa == "pausa"
    exigir(vinculo["Read"] is esperado and vinculo["Write"] is esperado,
           "O acesso registrado não corresponde à etapa.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("etapa", choices=["pausa", "recusa", "retomada"])
    parser.add_argument("entrega", type=int, help="ID da entrega original, não o número do PR")
    args = parser.parse_args()
    try:
        conferir(json.load(sys.stdin), args.etapa, args.entrega)
    except Falha as erro:
        sys.exit(str(erro))
    except (ValueError, KeyError, AttributeError, TypeError, OSError):
        sys.exit("Confira o diário de uma instância com um único vínculo e um único PR de treino.")
    print("Diário confirmado na etapa " + args.etapa + ".")
