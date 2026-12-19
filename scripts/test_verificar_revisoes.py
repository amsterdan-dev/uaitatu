"""Cenários sem rede para o ensaio de duas contas."""
import json
from unittest import TestCase

from verificar_escrita import Falha
from verificar_revisoes import conferir_dados, conferir_pr


class Revisoes(TestCase):
    def setUp(self):
        self.pr = dict(base=dict(repo=dict(id=42), ref="main"), head=dict(repo=dict(id=42), sha="novo"),
                       state="closed", merged=False, user=dict(login="ana"),
                       body="Ensaio de treinamento. Fechar sem integrar.\n\nUaiTatu FIN-4\n"
                            "- [ ] UaiTatu — Encerrar FIN-4 ao fazer merge <!-- uaitatu:" + "a" * 32 + " -->")
        self.pareceres = [dict(id=i, user=dict(login="bia"), state=estado, commit_id=sha)
                          for i, (estado, sha) in enumerate([("CHANGES_REQUESTED", "antigo"),
                                                            ("CHANGES_REQUESTED", "antigo"),
                                                            ("APPROVED", "novo")], 1)]
        self.shas = [str(i) * 40 for i in (1, 2, 3, 3, 4, 4, 5, 6)]
        self.commits = {}
        self.arvores = {}
        raiz = "quadros/ensaio-de-eventos/"
        self.controle = raiz + "em-andamento/abc.md"
        self.arquivos = {"indice": json.dumps(dict(prefix="FIN", numbers={"ensaio-de-eventos/def": 4})),
                         "zero": "---\norder: 0\n---\nTexto\norder: 0",
                         "um": "---\norder: 1\n---\nTexto\norder: 0"}
        for i, coluna in enumerate(["a-fazer", "em-andamento", "em-revisao", "em-andamento",
                                   "aguardando-merge", "em-andamento"], 1):
            sha = str(i) * 40
            self.commits[sha] = dict(author=dict(type="Bot"), parents=[dict(sha=str(i - 1) * 40)],
                                     commit=dict(message="Aplicar automações do quadro"))
            self.arvores[sha] = {"quadros/workspace.json": ("100644", "indice"),
                                 self.controle: ("100644", "fixo"),
                                 raiz + coluna + "/def.md": ("100644", "um" if coluna == "em-andamento" else "zero")}

    def validar(self):
        conferir_dados(self.shas, self.arvores.get, self.commits.get, self.arquivos.get)

    def test_ciclo_completo(self):
        conferir_pr(self.pr, self.pareceres, 42, "ana", "bia")
        self.validar()

    def test_recusa_autoria_repeticao_e_aprovacao_antiga(self):
        for mudanca in (dict(user=dict(login="ana")), dict(id=1), dict(commit_id="antigo"), dict(state="COMMENTED")):
            with self.subTest(mudanca=mudanca), self.assertRaises(Falha):
                conferir_pr(self.pr, self.pareceres[:2] + [dict(self.pareceres[2], **mudanca)], 42, "ana", "bia")

    def test_recusa_merge_fork_e_texto_adicional(self):
        for mudanca in (dict(merged=True), dict(head=dict(repo=dict(id=12))), dict(body=self.pr["body"] + " título")):
            with self.subTest(mudanca=mudanca), self.assertRaises(Falha):
                conferir_pr(dict(self.pr, **mudanca), self.pareceres, 42, "ana", "bia")

    def test_sem_gravacao_no_pedido_sem_escrita_e_na_correcao(self):
        for i in (3, 5):
            with self.subTest(i=i), self.assertRaises(Falha):
                conferir_dados(self.shas[:i] + ["a" * 40] + self.shas[i+1:],
                               self.arvores.get, self.commits.get, self.arquivos.get)

    def test_recusa_mudanca_em_vizinho(self):
        self.arvores[self.shas[-1]][self.controle] = ("100644", "alterado")
        with self.assertRaises(Falha):
            self.validar()

    def test_confere_posicao_e_preserva_order_no_corpo(self):
        for texto in ("---\norder: 0\n---\nTexto\norder: 0", "---\norder: 1\n---\nTexto\norder: 1"):
            self.arquivos["um"] = texto
            with self.subTest(texto=texto), self.assertRaises(Falha):
                self.validar()

    def test_recusa_commit_intermediario(self):
        self.commits[self.shas[-1]]["parents"] = [dict(sha="f" * 40)]
        with self.assertRaises(Falha):
            self.validar()
