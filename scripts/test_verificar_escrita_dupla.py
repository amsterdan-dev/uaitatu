"""Quatro commits simulados com duas identidades e o cartão anterior preservado."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

import verificar_escrita_dupla as prova


class EscritaDupla(TestCase):
    def setUp(self):
        pasta = TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.args = SimpleNamespace(repositorio="equipe/dados", participante="ana",
                                    registro=Path(pasta.name) / "base.json")
        repo = "repos/equipe/dados"
        self.api = {
            "user": dict(id=1, login="bia"), "users/ana": dict(id=2, login="ana"),
            repo: dict(id=5, owner=dict(id=8, type="Organization"), full_name="equipe/dados",
                       permissions=dict(admin=True), default_branch="main", visibility="private", archived=False),
        }
        self.shas = [c * 40 for c in "abcde"]
        self.trees, self.commits = {}, []
        self.textos = {"vazio": "", "quadro": 'id: "entregas"\nname: "Entregas"\n' +
                       "".join(f'- id: "{c}"\n' for c in prova.COLUNAS)}
        raiz = prova.RAIZ
        tree = {raiz + c + "/.gitkeep": ("100644", "vazio") for c in prova.COLUNAS}
        tree[raiz + "quadro.md"] = ("100644", "quadro")
        numeros = {}
        for n, titulo in enumerate(("Conferir entrega de exemplo", *prova.TITULOS), 1):
            ident = f"00000000-1234-4567-8888-{n:012d}"
            numeros["entregas/" + ident] = n
            self.textos[f"indice{n}"] = json.dumps(dict(schema=2, prefix="FIN", lastNumber=n, numbers=numeros))
            tree[prova.INDICE] = ("100644", f"indice{n}")
            corpo = "Ensaio de **escrita individual**." if n == 1 else prova.DESCRICAO
            self.textos[ident] = f'---\nid: "{ident}"\ntitle: "{titulo}"\norder: 0\n---\n{corpo}'
            destino = ("concluido", "em-andamento", "em-revisao")[n-1]
            caminho = raiz + destino + "/" + ident + ".md"
            if n == 1:
                self.anterior = caminho
                tree[caminho] = ("100644", ident)
                self.trees[self.shas[0]] = tree.copy()
                continue
            origem = raiz + "a-fazer/" + ident + ".md"
            tree[origem] = ("100644", ident)
            for acao, login in zip(("Criar", "Mover"), ("bia", "ana") if n == 2 else ("ana", "bia")):
                if acao == "Mover":
                    tree[caminho] = tree.pop(origem)
                sha = self.shas[len(self.commits)+1]
                item = dict(sha=sha, author=dict(id=1 if login == "bia" else 2),
                            parents=[dict(sha=self.shas[len(self.commits)])],
                            commit=dict(message=f"{acao} tarefa FIN-{n}: {titulo}\n\nPor @{login}"))
                self.api[repo + "/commits/" + sha] = item
                self.commits.append(item)
                self.trees[sha] = tree.copy()
        self.refs = dict(branches={"main": [self.shas[0], False]}, tags={})

    def etapa(self, etapa):
        self.args.etapa = etapa
        self.refs["branches"]["main"][0] = self.shas[prova.ETAPAS.index(etapa)]
        with patch.object(prova.git, "consultar", side_effect=self.api.__getitem__), \
                patch.object(prova.git, "referencias", return_value=self.refs), \
                patch.object(prova.git, "arvore", side_effect=lambda _, sha: self.trees[sha].copy()), \
                patch.object(prova.git, "texto", side_effect=lambda _, sha: self.textos[sha]), redirect_stdout(StringIO()):
            prova.executar(self.args)

    def test_quadro_configuravel(self):
        colunas = ("a-fazer", "em-andamento", "concluido", "em-revisao")
        for tree in self.trees.values():
            for coluna in set(prova.COLUNAS) - set(colunas):
                tree.pop(prova.RAIZ + coluna + "/.gitkeep", None)
        self.textos["quadro"] = 'id: "entregas"\nname: "Entregas"\ncolumns:\n' + "".join(
            f'- id: "{c}"\n' for c in colunas)
        for etapa in prova.ETAPAS:
            self.etapa(etapa)

    def test_quadro_com_aguardando_merge(self):
        for tree in self.trees.values():
            if prova.RAIZ + "quadro.md" in tree:
                tree[prova.RAIZ + "aguardando-merge/.gitkeep"] = ("100644", "vazio")
        self.textos["quadro"] = self.textos["quadro"].replace(
            '- id: "concluido"', '- id: "aguardando-merge"\n- id: "concluido"')
        for etapa in prova.ETAPAS:
            self.etapa(etapa)

    def test_etapas_e_releitura(self):
        for etapa in (*prova.ETAPAS, "mover3"):
            self.etapa(etapa)
        self.assertEqual(self.args.registro.stat().st_mode & 0o777, 0o600)
        with self.assertRaises(FileExistsError):
            self.etapa("antes")

    def test_recusa_mesma_conta_ou_participante_substituida(self):
        with patch.dict(self.api["users/ana"], id=1), self.assertRaises(prova.Falha):
            self.etapa("antes")
        self.etapa("antes")
        with patch.dict(self.api["users/ana"], id=9), self.assertRaises(prova.Falha):
            self.etapa("mover3")

    def test_recusa_autoria_texto_ou_pai_incorreto(self):
        self.etapa("antes")
        item = self.commits[1]
        for troca in [dict(author=dict(id=1)), dict(author=None), dict(parents=[dict(sha=self.shas[0])]),
                      dict(commit=dict(message=item["commit"]["message"].replace("@ana", "@bia")))]:
            with patch.dict(item, troca), self.assertRaises(prova.Falha):
                self.etapa("mover3")

    def test_recusa_alteracao_transitoria_em_fin1_ou_copia_no_movimento(self):
        self.etapa("antes")
        for i in range(1, 5):
            with patch.dict(self.trees[self.shas[i]], {self.anterior: ("100644", "alterado")}), self.assertRaises(prova.Falha):
                self.etapa("mover3")
        tree = self.trees[self.shas[2]]
        tree.update(self.trees[self.shas[1]])
        with self.assertRaises(prova.Falha):
            self.etapa("mover3")

    def test_recusa_indice_renumerado_ou_movimento_que_reescreve_indice(self):
        self.etapa("antes")
        indice = json.loads(self.textos["indice3"])
        indice["numbers"][next(iter(indice["numbers"]))] = 4
        with patch.dict(self.textos, indice3=json.dumps(indice)), self.assertRaises(prova.Falha):
            self.etapa("mover3")
        self.trees[self.shas[4]][prova.INDICE] = ("100644", "outro")
        with self.assertRaises(prova.Falha):
            self.etapa("mover3")
