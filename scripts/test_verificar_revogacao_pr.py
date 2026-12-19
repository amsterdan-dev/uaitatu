"""Provas fictícias da leitura do diário durante uma revisão."""
from unittest import TestCase

from verificar_revogacao_pr import conferir, Falha


def diario(**mudancas):
    registro = dict(Last=7, Pending=8, Read=False, Write=False, Pulls={"3": {"Stage": "ready"}})
    return dict(Last=7, Links={"treino": {**registro, **mudancas}})


class Revogacao(TestCase):
    def test_tres_fases_da_mesma_entrega(self):
        conferir(diario(Read=True, Write=True), "pausa", 8)
        conferir(diario(), "recusa", 8)
        retomada = diario(Last=8, Pending=None, Pulls={"3": {"Stage": "changes"}})
        retomada["Last"] = 8
        conferir(retomada, "retomada", 8)

    def test_recusa_permissao_inicial_ausente_ou_escrita_retida(self):
        with self.assertRaises(Falha):
            conferir(diario(Read=True), "pausa", 8)
        for campo in ("Read", "Write"):
            with self.subTest(campo=campo), self.assertRaises(Falha):
                conferir(diario(**{campo: True}), "recusa", 8)

    def test_recusa_avanco_parcial_e_entrega_diferente(self):
        for mudanca in (dict(Last=8), dict(Pending=9), dict(Pulls={"3": {"Stage": "changes"}})):
            with self.subTest(mudanca=mudanca), self.assertRaises(Falha):
                conferir(diario(**mudanca), "recusa", 8)

    def test_pendente_nao_e_concluida(self):
        with self.assertRaises(Falha):
            conferir(diario(), "retomada", 8)
