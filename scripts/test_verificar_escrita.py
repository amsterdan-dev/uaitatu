"""Histórico fictício. Estes testes não precisam do gh nem de acesso à rede."""
from base64 import b64encode
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

import verificar_escrita as prova


class Ensaio(TestCase):
    def setUp(self):
        pasta = TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.args = SimpleNamespace(repositorio="bia/dados", registro=Path(pasta.name) / "prova.json",
                                    origem="a-fazer", destino="concluido", original=None)
        self.branch = {"protected": False, "commit": {"sha": "base"}}
        repo = "repos/bia/dados"
        self.dados = {"private": True, "archived": False, "id": 2, "owner": {"id": 1},
                      "permissions": {"push": True}, "default_branch": "main"}
        self.api = {"user": {"id": 1, "login": "bia"}, repo: self.dados, repo + "/branches/main": self.branch}
        self.git = repo + "/git/"
        raiz = "quadros/entregas/"
        self.antes = {raiz + "quadro.md": "manifesto", raiz + "a-fazer/.gitkeep": "vazio",
                      raiz + "concluido/.gitkeep": "vazio", "README.md": "guia"}
        self.identificador = "a55b7d9c-1357-456a-b5b1-123456789abc"
        self.origem = raiz + "a-fazer/" + self.identificador + ".md"
        self.destino = raiz + "concluido/" + self.identificador + ".md"
        self.arvore("base", self.antes)
        self.arvore("criar", {**self.antes, self.origem: "novo"})
        self.arvore("mover", {**self.antes, self.destino: "novo"})
        titulo = "Teste UaiTatu 12345678"
        self.blob("novo", f'---\nid: "{self.identificador}"\ntitle: "{titulo}"\norder: 0\n---\nEnsaio de **escrita individual**.\n')
        for sha, pai, acao in [("criar", "base", "Criar"), ("mover", "criar", "Mover")]:
            self.api[self.git + "commits/" + sha] = {
                "parents": [{"sha": pai}], "message": f"{acao} tarefa: {titulo}\n\nPor @bia"}

    def arvore(self, sha, arquivos):
        self.api[self.git + "trees/" + sha + "?recursive=1"] = {
            "truncated": False, "tree": [{"path": p, "type": "blob", "mode": "100644", "sha": h}
                                         for p, h in arquivos.items()]}

    def blob(self, sha, conteudo):
        self.api[self.git + "blobs/" + sha] = {
            "sha": sha, "encoding": "base64", "content": b64encode(conteudo.encode()).decode()}

    def etapa(self, etapa="antes", ponta="base"):
        self.args.etapa = etapa
        self.branch["commit"]["sha"] = ponta
        with patch.object(prova, "consultar", side_effect=self.api.__getitem__), \
                patch.object(prova.secrets, "token_hex", return_value="12345678"), redirect_stdout(StringIO()):
            prova.executar(self.args)

    def test_historico_completo_e_registro_exclusivo(self):
        self.etapa()
        self.assertEqual(self.args.registro.stat().st_mode & 0o777, 0o600)
        with self.assertRaises(FileExistsError):
            self.etapa()
        self.etapa("criacao", "criar")
        self.etapa("movimento", "mover")

    def test_recusa_destino_publico_protegido_ou_sem_escrita(self):
        for objeto, campo, valor in [(self.dados, "private", False), (self.branch, "protected", True),
                                     (self.dados["permissions"], "push", False)]:
            with self.subTest(campo=campo), patch.dict(objeto, {campo: valor}), self.assertRaises(prova.Falha):
                self.etapa()
        self.assertFalse(self.args.registro.exists())

    def test_recusa_indice_coluna_ocupada_ou_renumeracao(self):
        self.blob("antigo", "---\norder: 2\n---\n")
        for caminho in ["quadros/workspace.json", self.destino, "quadros/entregas/outra/a.md"]:
            self.arvore("base", {**self.antes, caminho: "antigo"})
            with self.subTest(caminho=caminho), self.assertRaises(prova.Falha):
                self.etapa()

    def test_recusa_arquivo_anterior_alterado_e_copia_na_origem(self):
        self.etapa()
        for extra in [{"README.md": "outro"}, {self.origem: "novo"}, {self.destino: "alterado"}]:
            self.arvore("mover", {**self.antes, self.destino: "novo", **extra})
            with self.subTest(extra=extra), self.assertRaises(prova.Falha):
                self.etapa("movimento", "mover")

    def test_recusa_commit_intermediario_ou_identificacao_incorreta(self):
        self.etapa()
        commit = self.api[self.git + "commits/criar"]
        for mudanca in [{"parents": [{"sha": "outro"}]}, {"message": commit["message"] + "2"}]:
            with patch.dict(commit, mudanca), self.assertRaises(prova.Falha):
                self.etapa("movimento", "mover")

    def test_recusa_corpo_inesperado(self):
        self.etapa()
        self.blob("novo", "---\norder: 0\n---\nDescrição de outro cartão")
        with self.assertRaises(prova.Falha):
            self.etapa("criacao", "criar")

    def restaurada(self):
        self.api["repos/bia/dados/commits/criar"] = {"author": {"id": 1}}
        self.args.original = "bia/original"
        fonte = "repos/bia/original"
        self.api[fonte] = {**self.dados, "id": 3}
        self.api[fonte + "/git/trees/base?recursive=1"] = self.api[self.git + "trees/base?recursive=1"]
        self.fonte = {"name": "main", "commit": {"sha": "base"}, "protected": False}
        self.branch["name"] = "main"
        self.extra = {"name": "arquivo", "commit": {"sha": "antiga"}, "protected": True}
        for repo, principal in [(fonte, self.fonte), ("repos/bia/dados", self.branch)]:
            self.api[repo + "/branches?per_page=100&page=1"] = [principal, dict(self.extra)]
            self.api[repo + "/git/matching-refs/tags/"] = [{"ref": "refs/tags/v1", "object": {"sha": "tag"}}]

    def test_restaurada_admite_criacao_unica_com_outra_coluna_ocupada(self):
        self.restaurada()
        self.antes[self.destino] = "antigo"
        self.blob("antigo", "---\norder: 0\n---\n")
        self.arvore("base", self.antes)
        self.api["repos/bia/original/git/trees/base?recursive=1"] = self.api[self.git + "trees/base?recursive=1"]
        self.arvore("criar", {**self.antes, self.origem: "novo"})
        self.etapa()
        self.etapa("criacao", "criar")
        with self.assertRaises(prova.Falha):
            self.etapa("movimento", "mover")
        self.args.original = None
        with self.assertRaises(prova.Falha):
            self.etapa("criacao", "criar")

    def test_restaurada_recusa_mesmo_id_e_referencias_diferentes(self):
        self.restaurada()
        with patch.dict(self.api["repos/bia/original"], id=2), self.assertRaises(prova.Falha):
            self.etapa()
        with patch.dict(self.fonte["commit"], sha="diferente"), self.assertRaises(prova.Falha):
            self.etapa()
        with patch.dict(self.api[self.git + "matching-refs/tags/"][0]["object"], sha="outra"), self.assertRaises(prova.Falha):
            self.etapa()
        self.assertFalse(self.args.registro.exists())

    def test_restaurada_recusa_alteracoes_fora_da_main_da_copia(self):
        self.restaurada()
        self.etapa()
        for objeto, mudanca in [
            (self.fonte["commit"], {"sha": "criar"}),
            (self.fonte, {"protected": True}),
            (self.api["repos/bia/original"], {"id": 5}),
            (self.api["repos/bia/original/git/matching-refs/tags/"][0]["object"], {"sha": "outra"}),
            (self.api["repos/bia/dados/branches?per_page=100&page=1"][1], {"commit": {"sha": "outra"}}),
        ]:
            with self.subTest(mudanca=mudanca), patch.dict(objeto, mudanca), self.assertRaises(prova.Falha):
                self.etapa("criacao", "criar")

    def test_restaurada_exige_autor_da_conta_mesmo_com_mensagem_correta(self):
        self.restaurada()
        self.etapa()
        for autor in [None, {"id": 4}]:
            with patch.dict(self.api["repos/bia/dados/commits/criar"], author=autor), self.assertRaises(prova.Falha):
                self.etapa("criacao", "criar")
