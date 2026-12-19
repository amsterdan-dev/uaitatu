"""Respostas sintéticas do GitHub para o ensaio da branch de dados."""
from contextlib import ExitStack, redirect_stdout
from io import StringIO
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import verificar_pr_obrigatorio as prova


class ProtecaoClassica(unittest.TestCase):
    def setUp(self):
        self.nome = "equipe-exemplo/quadro"
        base = "repos/" + self.nome
        self.repo = dict(default_branch="main", permissions=dict(admin=True, push=True),
                         archived=False, id=42, visibility="public")
        self.revisao = dict(required_approving_review_count=1)
        self.regra = dict(required_pull_request_reviews=self.revisao, enforce_admins=dict(enabled=True),
                          allow_force_pushes=dict(enabled=False), allow_deletions=dict(enabled=False))
        self.ponta = dict(protected=True, commit=dict(sha="abc"))
        self.arvore = dict(truncated=False, sha="xyz", tree=[dict(type="blob", path="quadros/a/quadro.md")])
        self.prs = []
        self.tags = []
        self.respostas = {
            base: self.repo,
            base + "/branches/main/protection": self.regra,
            base + "/branches?per_page=100&page=1": [dict(name="main", **self.ponta)],
            base + "/git/matching-refs/tags/": self.tags,
            base + "/git/trees/abc?recursive=1": self.arvore,
            base + "/pulls?state=all&per_page=1": self.prs,
            base + "/branches/main": self.ponta,
        }
        simulacao = ExitStack()
        self.addCleanup(simulacao.close)
        for modulo in ("verificar_pr_obrigatorio", "verificar_escrita"):
            simulacao.enter_context(patch(modulo + ".consultar", side_effect=self.respostas.__getitem__))
        simulacao.enter_context(redirect_stdout(StringIO()))
        self.arquivo = Path(simulacao.enter_context(tempfile.TemporaryDirectory())) / "registro"

    def test_compara_sem_sobrescrever(self):
        prova.executar("antes", self.nome, self.arquivo)
        self.assertEqual(self.arquivo.stat().st_mode & 0o777, 0o600)
        with self.assertRaises(FileExistsError):
            prova.executar("antes", self.nome, self.arquivo)
        prova.executar("depois", self.nome, self.arquivo)

    def test_recusa_falta_de_regra_ou_excecao(self):
        for campo, valor in [
            ("enforce_admins", {"enabled": False}),
            ("enforce_admins", None),
            ("allow_force_pushes", {"enabled": True}),
            ("allow_deletions", {"enabled": True}),
            ("required_pull_request_reviews", None),
            ("required_pull_request_reviews", {"required_approving_review_count": 0}),
            ("required_pull_request_reviews", {"required_approving_review_count": True}),
            ("required_pull_request_reviews", {**self.revisao, "bypass_pull_request_allowances": {"teams": [1]}}),
        ]:
            with self.subTest(valor=valor), patch.dict(self.regra, {campo: valor}), self.assertRaises(prova.Falha):
                prova.conferir(self.nome)

    def test_recusa_amostra_inadequada_ou_instavel(self):
        for dados, mudanca in [
            (self.repo, dict(archived=True)),
            (self.repo, dict(permissions=dict(admin=False, push=True))),
            (self.ponta, dict(protected=False)),
            (self.ponta, dict(commit=dict(sha="def"))),
            (self.arvore, dict(truncated=True)),
            (self.arvore, dict(tree=[])),
        ]:
            with self.subTest(mudanca=mudanca), patch.dict(dados, mudanca), self.assertRaises(prova.Falha):
                prova.conferir(self.nome)
        self.prs.append({"state": "closed"})
        with self.assertRaises(prova.Falha):
            prova.conferir(self.nome)

    def test_recusa_diferencas_entre_leituras(self):
        prova.executar("antes", self.nome, self.arquivo)
        for dados, mudanca in [
            (self.repo, dict(id=44)),
            (self.repo, dict(visibility="private")),
            (self.revisao, dict(required_approving_review_count=2)),
            (self.arvore, dict(sha="outra")),
        ]:
            with self.subTest(mudanca=mudanca), patch.dict(dados, mudanca), self.assertRaises(prova.Falha):
                prova.executar("depois", self.nome, self.arquivo)
        self.tags.append(dict(ref="refs/tags/v1", object=dict(sha="abc")))
        with self.assertRaises(prova.Falha):
            prova.executar("depois", self.nome, self.arquivo)
