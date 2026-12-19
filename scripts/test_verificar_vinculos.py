"""Provas locais do ensaio de vínculos. Sem chaves nem acesso à rede."""
import base64
from contextlib import redirect_stdout
from copy import deepcopy
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

import verificar_vinculos as prova


class Vinculos(TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.args = SimpleNamespace(dados="equipe/dados", codigo="equipe/codigo",
                                    registro=Path(temp.name) / "base.json")
        self.a, self.b = "a" * 40, "b" * 40
        self.repo = "repos/equipe/dados"
        self.app = dict(id=6284747, name="UaiTatu Automations", slug="uaitatu-automations",
                        owner=dict(login="caranguejo-mg"), events=[],
                        permissions=dict(contents="read", metadata="read", pull_requests="write"))
        self.api = {"user": dict(id=3, login="titular"), "apps/uaitatu-automations": self.app}
        for nome, numero in [(self.args.dados, 41), (self.args.codigo, 81)]:
            repo = "repos/" + nome
            self.api[repo] = dict(id=numero, full_name=nome, visibility="private", disabled=False, archived=False,
                                  owner=dict(id=7, type="Organization"), permissions=dict(admin=True), default_branch="main")
            self.api[repo + "/branches?per_page=100&page=1"] = [dict(name="main", protected=False, commit=dict(sha=self.a))]
            self.api[repo + "/git/matching-refs/tags/"] = []
        self.original = dict(path="quadros/workspace.json", mode="100644", type="blob", sha="indice")
        self.api[self.repo + f"/git/trees/{self.a}?recursive=1"] = dict(truncated=False, tree=[self.original])
        self.novo = dict(path=".uaitatu/projetos/81.json", mode="100644", type="blob", sha="config")
        self.arquivos = [self.original.copy(), self.novo]
        self.api[self.repo + f"/git/trees/{self.b}?recursive=1"] = dict(truncated=False, tree=self.arquivos)
        self.commit = dict(sha=self.b, parents=[dict(sha=self.a)], author=dict(id=3),
                           commit=dict(message="Configurar projeto do workspace"))
        self.api[self.repo + "/commits/" + self.b] = self.commit
        self.blob = dict(sha="config", encoding="base64",
                         content=base64.b64encode(b'{"schema":1,"repository":81}\n').decode())
        self.api[self.repo + "/git/blobs/config"] = self.blob

    def etapa(self, nome):
        self.args.etapa = nome
        with patch.object(prova.git, "consultar", side_effect=lambda rota: deepcopy(self.api[rota])), redirect_stdout(StringIO()):
            prova.executar(self.args)

    def ativar(self):
        self.etapa("antes")
        self.api[self.repo + "/branches?per_page=100&page=1"][0]["commit"]["sha"] = self.b

    def test_previa_e_confirmacao_repetida_preservam_a_base(self):
        self.etapa("antes")
        self.etapa("intacto")
        self.assertEqual(self.args.registro.stat().st_mode & 0o777, 0o600)
        with self.assertRaises(FileExistsError):
            self.etapa("antes")
        self.api[self.repo + "/branches?per_page=100&page=1"][0]["commit"]["sha"] = self.b
        with self.assertRaises(prova.Falha):
            self.etapa("intacto")
        self.etapa("depois")
        self.etapa("depois")

    def test_rejeita_escopo_maior_e_eventos_antecipados(self):
        self.app["permissions"]["contents"] = "write"
        with self.assertRaises(prova.Falha):
            self.etapa("antes")
        self.app["permissions"]["contents"] = "read"
        self.app["events"].append("push")
        with self.assertRaises(prova.Falha):
            self.etapa("antes")

    def test_interrompe_se_projeto_mudar(self):
        self.ativar()
        self.api["repos/equipe/codigo/git/matching-refs/tags/"].append(dict(ref="refs/tags/v1", object=dict(sha=self.b)))
        with self.assertRaises(prova.Falha):
            self.etapa("depois")

    def test_rejeita_autoria_diferente_e_commit_intermediario(self):
        self.ativar()
        self.commit["author"] = None
        with self.assertRaises(prova.Falha):
            self.etapa("depois")
        self.commit["author"] = dict(id=3)
        self.commit["parents"][0]["sha"] = "c" * 40
        with self.assertRaises(prova.Falha):
            self.etapa("depois")

    def test_rejeita_mudanca_no_indice_e_id_incorreto(self):
        self.ativar()
        self.arquivos[0]["sha"] = "outro"
        with self.assertRaises(prova.Falha):
            self.etapa("depois")
        self.arquivos[0] = self.original
        self.blob["content"] = base64.b64encode(b'{"schema":1,"repository":82}\n').decode()
        with self.assertRaises(prova.Falha):
            self.etapa("depois")

    def test_migracao_exige_apenas_indice_da_previa(self):
        self.original.update(path="quadros/entregas/a-fazer/exemplo.md")
        self.arquivos[0] = self.original.copy()
        self.novo.update(path="quadros/workspace.json")
        self.commit["commit"]["message"] = "Numerar workspace FIN\n\nAprovação de @titular"
        indice = b'{"schema":2,"prefix":"FIN","lastNumber":1,"numbers":{"entregas/exemplo":1}}'
        self.blob["content"] = base64.b64encode(indice).decode()
        self.etapa("legado")
        self.etapa("intacto")
        self.api[self.repo + "/branches?per_page=100&page=1"][0]["commit"]["sha"] = self.b
        self.etapa("numerado")
        self.arquivos[0]["mode"] = "100755"
        with self.assertRaises(prova.Falha):
            self.etapa("numerado")
        self.arquivos[0] = self.original.copy()
        self.blob["content"] = base64.b64encode(indice.replace(b"FIN", b"DEV")).decode()
        with self.assertRaises(prova.Falha):
            self.etapa("numerado")
