"""Ensaio do verificador com árvores, identidades e histórico fictícios."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

import verificar_escrita_organizacao as prova


class EscritaOrganizacao(TestCase):
    def setUp(self):
        pasta = TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.args = SimpleNamespace(repositorio="equipe/dados", registro=Path(pasta.name) / "base.json", preservar=[])
        repo = "repos/equipe/dados"
        self.dados = dict(id=2, owner=dict(id=7, type="Organization"), full_name="equipe/dados",
                          archived=False, visibility="private", permissions=dict(push=True), default_branch="main")
        self.base, self.quadro, self.criacao, self.movimento = [c * 40 for c in "abcd"]
        self.refs = dict(branches={"main": [self.base, False]}, tags={})
        self.api = {"user": dict(login="bia", id=1), repo: self.dados,
                    repo + "/git/commits/" + self.base: dict(sha=self.base, parents=[])}
        self.commits = []
        pai = self.base
        for sha, mensagem in [(self.quadro, "Criar quadro: Entregas"),
                              (self.criacao, "Criar tarefa FIN-1: Conferir entrega de exemplo\n\nPor @bia"),
                              (self.movimento, "Mover tarefa FIN-1: Conferir entrega de exemplo\n\nPor @bia")]:
            item = dict(sha=sha, author=dict(id=1), parents=[dict(sha=pai)], commit=dict(message=mensagem))
            self.commits.append(item)
            self.api[repo + "/commits/" + sha] = item
            pai = sha
        raiz = "quadros/entregas/"
        ident = "a55b7d9c-1357-456a-b5b1-123456789abc"
        self.de = raiz + "a-fazer/" + ident + ".md"
        self.para = raiz + "concluido/" + ident + ".md"
        self.chave = "entregas/" + ident
        inicio = {prova.INDICE: ("100644", "zero")}
        quadro = {**inicio, raiz + "quadro.md": ("100644", "manifesto")}
        for coluna in prova.COLUNAS:
            quadro[raiz + coluna + "/.gitkeep"] = ("100644", "vazio")
        numerado = {**quadro, prova.INDICE: ("100644", "um")}
        self.blob = ("100644", "cartao")
        self.trees = {self.base: inicio, self.quadro: quadro, self.criacao: {**numerado, self.de: self.blob},
                      self.movimento: {**numerado, self.para: self.blob}}
        self.textos = {
            "vazio": "",
            "zero": json.dumps(dict(schema=2, prefix="FIN", lastNumber=0, numbers={})),
            "um": json.dumps(dict(schema=2, prefix="FIN", lastNumber=1, numbers={self.chave: 1})),
            "manifesto": 'id: "entregas"\nname: "Entregas"\ncolumns:\n' +
                         "".join(f'- id: "{c}"\n' for c in prova.COLUNAS),
            "cartao": f'---\nid: "{ident}"\ntitle: "Conferir entrega de exemplo"\norder: 0\n---\nEnsaio de **escrita individual**.'
        }

    def etapa(self, etapa):
        self.args.etapa = etapa
        self.refs["branches"]["main"][0] = list(self.trees)[prova.ETAPAS.index(etapa)]
        with patch.object(prova.git, "consultar", side_effect=self.api.__getitem__), \
                patch.object(prova.git, "referencias", return_value=self.refs), \
                patch.object(prova.git, "arvore", side_effect=lambda _, sha: self.trees[sha].copy()), \
                patch.object(prova.git, "texto", side_effect=lambda _, sha: self.textos[sha]), redirect_stdout(StringIO()):
            prova.executar(self.args)

    def test_quadro_configuravel(self):
        colunas = ("a-fazer", "em-andamento", "concluido")
        for tree in self.trees.values():
            for coluna in set(prova.COLUNAS) - set(colunas):
                tree.pop(prova.RAIZ + coluna + "/.gitkeep", None)
        self.textos["manifesto"] = 'id: "entregas"\nname: "Entregas"\ncolumns:\n' + "".join(
            f'- id: "{c}"\n' for c in colunas)
        for etapa in prova.ETAPAS:
            self.etapa(etapa)

    def test_quadro_com_aguardando_merge(self):
        for tree in self.trees.values():
            if prova.RAIZ + "quadro.md" in tree:
                tree[prova.RAIZ + "aguardando-merge/.gitkeep"] = ("100644", "vazio")
        self.textos["manifesto"] = self.textos["manifesto"].replace(
            '- id: "concluido"', '- id: "aguardando-merge"\n- id: "concluido"')
        for etapa in prova.ETAPAS:
            self.etapa(etapa)

    def test_tres_commits_e_releitura_sem_sobrescrever_a_base(self):
        self.etapa("antes")
        self.assertEqual(self.args.registro.stat().st_mode & 0o777, 0o600)
        with self.assertRaises(FileExistsError):
            self.etapa("antes")
        for etapa in ("quadro", "criacao", "movimento", "movimento"):
            self.etapa(etapa)

    def test_recusa_destino_pessoal_publico_sem_escrita_ou_com_protecao(self):
        for campos in [dict(owner=dict(type="User")), dict(visibility="public"),
                       dict(permissions=dict(push=False)), dict(full_name="equipe/outro")]:
            with patch.dict(self.dados, campos), self.assertRaises(prova.Falha):
                self.etapa("antes")
        self.refs["branches"]["main"][1] = True
        with self.assertRaises(prova.Falha):
            self.etapa("antes")
        self.assertFalse(self.args.registro.exists())

    def test_troca_de_titular_ou_conta_interrompe_o_ensaio(self):
        self.etapa("antes")
        for dados in [self.dados, self.dados["owner"], self.api["user"]]:
            with patch.dict(dados, id=99), self.assertRaises(prova.Falha):
                self.etapa("quadro")

    def test_autoria_mensagem_e_parentesco_sao_independentes(self):
        self.etapa("antes")
        for item in self.commits:
            for falha in [dict(author=None), dict(author=dict(id=2)), dict(commit=dict(message="Outra ação")),
                          dict(parents=[dict(sha=self.base), dict(sha=self.criacao)])]:
                with patch.dict(item, falha), self.assertRaises(prova.Falha):
                    self.etapa("movimento")
        with patch.dict(self.commits[0]["commit"], message="Criar quadro: Entregas\n\nPor @bia"), self.assertRaises(prova.Falha):
            self.etapa("quadro")

    def test_quadro_nao_deve_mudar_o_indice(self):
        self.etapa("antes")
        self.trees[self.quadro][prova.INDICE] = ("100644", "um")
        with self.assertRaises(prova.Falha):
            self.etapa("quadro")

    def test_contador_e_chave_precisam_corresponder_ao_cartao(self):
        self.etapa("antes")
        for contador, numeros in [(2, {self.chave: 1}), (1, {"outro/id": 1}), (1, {self.chave: True})]:
            self.textos["um"] = json.dumps(dict(schema=2, prefix="FIN", lastNumber=contador, numbers=numeros))
            with self.assertRaises(prova.Falha):
                self.etapa("criacao")

    def test_movimento_recusa_copia_mudanca_de_conteudo_modo_ou_indice(self):
        self.etapa("antes")
        for diferenca in [{self.de: self.blob}, {self.para: ("100644", "editado")},
                          {self.para: ("100755", "cartao")}, {prova.INDICE: ("100644", "outro")}]:
            with patch.dict(self.trees[self.movimento], diferenca), self.assertRaises(prova.Falha):
                self.etapa("movimento")
