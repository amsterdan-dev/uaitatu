import unittest
from unittest.mock import patch

import verificar_reversao as prova


class Reversao(unittest.TestCase):
    def setUp(self):
        self.base = {"antigo": ("100644", "original"), "quadros/workspace.json": ("100644", "indice")}
        self.antes = self.base.copy()
        registros = []
        numeros = {"outro/antiga": 1}
        for n, card in [(8, "um"), (9, "dois")]:
            numeros["reversao-controlada/" + card] = n
            self.antes[prova.RAIZ + "em-revisao/" + card + ".md"] = ("100644", card)
            registros.append(dict(reference=f"FIN-{n}", id=card, reason="completed", revision="a" * 40,
                                   column="em-revisao", title="Teste"))
        self.fechado = {**self.base, prova.FLUXO: ("100644", "fim")}
        self.destino = prova.RAIZ + "em-andamento/um.md"
        self.final = {**self.base, prova.FLUXO: ("100644", "seletivo"), self.destino: ("100644", "um")}
        fluxo = dict(closed=registros, notices={}, processed=["81/5/FIN-9", "81/5/FIN-8"])
        self.docs = dict(indice=dict(prefix="FIN", lastNumber=9, numbers=numeros), fim=fluxo,
                         seletivo=dict(fluxo, closed=registros[1:]))
        self.codigo = {"anterior": ("100644", "velho")}
        self.entrega = {**self.codigo, "treino": ("100644", "novo")}

    def verificar(self):
        prova.conferir_dados(self.antes, self.fechado, self.final, lambda arq: self.docs[arq[1]], "a" * 40, "81/5")

    def test_duas_conclusoes_e_reabertura_seletiva(self):
        self.verificar()
        prova.conferir_codigo(self.codigo, self.entrega, self.codigo)

    def test_reversao_parcial_ou_mudanca_anterior(self):
        for arvore in (self.entrega, {}, {"anterior": ("100755", "velho")}):
            with self.subTest(arvore=arvore), self.assertRaises(prova.Falha):
                prova.conferir_codigo(self.codigo, self.entrega, arvore)
        with self.assertRaises(prova.Falha):
            prova.conferir_codigo(self.codigo, {**self.entrega, "outro": ("100644", "n")}, self.codigo)

    def test_reabertura_errada_ou_mudanca_em_arquivo_antigo(self):
        for caminho in (self.destino, prova.RAIZ + "em-andamento/dois.md", "antigo", "quadros/workspace.json"):
            with self.subTest(caminho=caminho), patch.dict(self.final, {caminho: ("100644", "dois")}), self.assertRaises(prova.Falha):
                self.verificar()

    def test_preserva_conclusao_e_chaves(self):
        for campo, valor in [("closed", []), ("closed", self.docs["fim"]["closed"][:1]),
                             ("processed", ["81/5/FIN-9"]), ("notices", {"FIN-8": "repetida"})]:
            with self.subTest(campo=campo), patch.dict(self.docs["seletivo"], {campo: valor}), self.assertRaises(prova.Falha):
                self.verificar()

    def test_mesma_tarefa_encerrada_duas_vezes(self):
        self.docs["fim"]["closed"][1] = self.docs["fim"]["closed"][0]
        with self.assertRaises(prova.Falha):
            self.verificar()

    def test_commit_intermediario_entre_merges(self):
        respostas = [dict(id=i, owner={"id": 1}, private=True, permissions={"admin": True},
                          default_branch="main") for i in (42, 81)]
        respostas.append({"id": 1})
        for base, ponta, merge in [("inicio", "um", "entrega"), ("intruso", "dois", "reversao")]:
            respostas.extend([dict(merged=True, commits=1, merge_commit_sha=merge,
                                   base=dict(ref="main", repo=dict(id=81)), head=dict(sha=ponta, repo=dict(id=81))),
                               dict(parents=[dict(sha=base), dict(sha=ponta)]), dict(parents=[dict(sha=base)])])
        with patch.object(prova.git, "consultar", side_effect=respostas), self.assertRaisesRegex(prova.Falha, "entre os merges"):
            prova.conferir("ana/dados", "ana/codigo", 5, 6, "a" * 40, "b" * 40)
