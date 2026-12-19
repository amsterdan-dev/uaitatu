import unittest
from unittest.mock import patch

import verificar_merge as prova


class Recuperacao(unittest.TestCase):
    def setUp(self):
        a, b = ("quadros/recuperacao-" + letra for letra in "ab")
        self.primeira = a + "/em-revisao/um.md"
        self.segunda = b + "/em-revisao/dois.md"
        inicio = {self.primeira: "um", self.segunda: "dois",
                  "quadros/workspace.json": "indice", "antigo": "preservado"}
        ida = inicio.copy()
        ida[b + "/em-andamento/dois.md"] = ida.pop(self.segunda)
        aceito = inicio.copy()
        del aceito[self.primeira]
        aceito[a + "/fluxo.json"] = "fechada"
        aceito[b + "/fluxo.json"] = "aviso"
        reaberto = aceito.copy()
        reaberto[self.primeira] = "um"
        reaberto[a + "/fluxo.json"] = "aberta"
        fim = reaberto.copy()
        fim[b + "/fluxo.json"] = "dispensado"
        self.estados = list(enumerate([inicio, ida, inicio.copy(), aceito, reaberto, fim]))
        fechado = dict(id="um", reference="FIN-6", revision=2, reason="completed", column="em-revisao")
        aberta = dict(closed=[], notices={}, processed=["81/5/FIN-6"])
        dispensado = dict(closed=[], notices={}, processed=["81/5/FIN-7"])
        self.blobs = dict(indice=dict(prefix="FIN", lastNumber=7,
                                      numbers={"recuperacao-a/um": 6, "recuperacao-b/dois": 7}),
                          fechada=dict(aberta, closed=[fechado]), aberta=aberta, dispensado=dispensado,
                          aviso=dict(dispensado, notices={"FIN-7": "Confira o histórico."}))

    def verificar(self):
        prova.conferir_estados(self.estados, self.blobs.__getitem__, "81/5")

    def test_recuperacao(self):
        self.verificar()

    def test_perda_duplicacao_ou_edicao(self):
        for etapa, caminho in [(1, self.primeira), (2, "antigo"), (3, self.primeira),
                              (4, self.segunda), (5, self.primeira), (5, "outro.md")]:
            with self.subTest(etapa=etapa, caminho=caminho):
                orig = self.estados[etapa][1]
                self.estados[etapa] = (etapa, {**orig, caminho: "inesperado"})
                with self.assertRaises(prova.Falha):
                    self.verificar()
                self.estados[etapa] = (etapa, orig)

    def test_encerramento_duplicado(self):
        self.blobs["fechada"]["closed"] *= 2
        with self.assertRaises(prova.Falha):
            self.verificar()

    def test_chave_duplicada(self):
        self.blobs["aviso"]["processed"] *= 2
        with self.assertRaises(prova.Falha):
            self.verificar()

    def test_aviso_recriado(self):
        self.blobs["dispensado"] = self.blobs["aviso"]
        with self.assertRaises(prova.Falha):
            self.verificar()

    def test_commit_a_mais(self):
        respostas = [dict(id=i, owner={"id": 1}, private=True, permissions={"admin": True},
                          default_branch="main") for i in (42, 81)]
        origem = {"repo": {"id": 81}, "ref": "main"}
        respostas.extend([{"id": 1}, {"merged": True, "base": origem, "head": origem}])
        respostas.extend({"parents": [{"sha": str(i) * 40}]} for i in range(5, 0, -1))
        with patch.object(prova.git, "consultar", side_effect=respostas), self.assertRaisesRegex(prova.Falha, "cinco"):
            prova.conferir("ana/dados", "ana/codigo", 5, "0" * 40, "6" * 40)
