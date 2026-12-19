"""Provedor fictício para o verificador do primeiro commit. Dispensa rede e credenciais."""
from base64 import b64encode
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

import verificar_criacao_guiada as prova


class CriacaoGuiada(TestCase):
    def setUp(self):
        pasta = TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.args = SimpleNamespace(preservar=[], revisao=None, readme_inicial=False, organizacao=None,
                                    registro=Path(pasta.name) / "base.json", repositorio="equipe/dados", sigla="FIN")
        self.repo = "repos/equipe/dados"
        self.dados = dict(id=10, owner=dict(id=20), visibility="private", archived=False,
                          permissions=dict(admin=True), default_branch="main")
        self.branches = []
        self.api = {self.repo: self.dados, self.repo + "/branches?per_page=2": self.branches}
        self.a, self.b = "a" * 40, "b" * 40
        self.indice = dict(path=prova.INDICE, mode="100644", type="blob", sha="indice")
        self.leia = dict(path="README.md", mode="100644", type="blob", sha="guia")

    def etapa(self, nome):
        self.args.etapa = nome
        with patch.object(prova.git, "consultar", side_effect=self.api.__getitem__), redirect_stdout(StringIO()):
            prova.executar(self.args)

    def revisao(self, sha, *arquivos, anterior=None):
        self.branches[:] = [dict(name="main", protected=False, commit=dict(sha=sha))]
        pais = [dict(sha=anterior)] if anterior else []
        self.api[self.repo + "/git/commits/" + sha] = dict(sha=sha, parents=pais)
        self.api[self.repo + "/git/trees/" + sha + "?recursive=1"] = dict(truncated=False, tree=list(arquivos))
        dados = json.dumps(dict(schema=2, prefix="FIN", lastNumber=0, numbers={})).encode()
        self.api[self.repo + "/git/blobs/indice"] = dict(sha="indice", encoding="base64", content=b64encode(dados).decode())

    def test_organizacao_vincula_titular_da_previa_ate_reabertura(self):
        self.args.organizacao = "EQUIPE"
        self.dados["owner"].update(type="Organization", login="Equipe")
        self.etapa("antes")
        self.args.organizacao = None
        with self.assertRaisesRegex(prova.Falha, "--organizacao"):
            self.etapa("intacto")
        self.args.organizacao = "equipe"
        self.etapa("intacto")
        self.revisao(self.a, self.indice)
        self.etapa("depois")
        self.args.revisao = self.a
        self.dados["owner"]["id"] += 1
        with self.assertRaisesRegex(prova.Falha, "titular"):
            self.etapa("depois")

    def test_organizacao_recusa_conta_pessoal_redirecionamento_e_falta_de_administracao(self):
        for tipo, login, esperado, admin in [("User", "equipe", "equipe", True),
                                            ("Organization", "outra", "equipe", True),
                                            ("Organization", "outra", "outra", True),
                                            ("Organization", "equipe", "equipe", False)]:
            with self.subTest(tipo=tipo, login=login, esperado=esperado, admin=admin):
                self.args.organizacao = esperado
                self.dados["owner"].update(type=tipo, login=login)
                self.dados["permissions"]["admin"] = admin
                with self.assertRaises(prova.Falha):
                    self.etapa("antes")
                self.assertFalse(self.args.registro.exists())

    def test_readme_inicial_exige_o_cenario_correto_antes_de_registrar(self):
        self.args.readme_inicial = True
        with self.assertRaisesRegex(prova.Falha, "README"):
            self.etapa("antes")
        for arquivos in [[dict(self.leia, path="LICENSE")], [dict(self.leia, mode="100755")],
                         [self.leia, dict(self.leia, path=".gitignore")]]:
            self.revisao(self.a, *arquivos)
            with self.assertRaisesRegex(prova.Falha, "README"):
                self.etapa("antes")
        self.revisao(self.b, self.leia, anterior=self.a)
        with self.assertRaisesRegex(prova.Falha, "único commit"):
            self.etapa("antes")
        self.assertFalse(self.args.registro.exists())

    def test_readme_em_commit_raiz_seguido_apenas_pelo_indice(self):
        self.revisao(self.a, self.leia)
        self.args.readme_inicial = True
        self.etapa("antes")
        self.args.readme_inicial = False
        self.etapa("intacto")
        self.revisao(self.b, self.leia, self.indice, anterior=self.a)
        self.etapa("depois")
        self.args.revisao = self.b
        self.etapa("depois")
        self.api[self.repo + "/git/commits/" + self.b]["parents"].append(dict(sha="c" * 40))
        with self.assertRaisesRegex(prova.Falha, "consecutivos"):
            self.etapa("depois")

    def test_primeiro_commit_do_vazio(self):
        self.etapa("antes")
        self.assertEqual(self.args.registro.stat().st_mode & 0o777, 0o600)
        self.etapa("intacto")
        with self.assertRaises(prova.Falha):
            self.etapa("depois")
        self.revisao(self.b, self.indice)
        self.etapa("depois")
        with self.assertRaises(prova.Falha):
            self.etapa("intacto")
        self.args.sigla = "OUTRA"
        with self.assertRaises(prova.Falha):
            self.etapa("depois")

    def test_reabertura_exige_a_mesma_revisao_mesmo_com_indice_identico(self):
        self.etapa("antes")
        self.revisao(self.a, self.indice)
        self.etapa("depois")
        self.args.revisao = self.a
        self.etapa("depois")
        self.revisao(self.b, self.indice)
        with self.assertRaisesRegex(prova.Falha, "mudou após"):
            self.etapa("depois")

    def test_preservacao_confere_referencias_sem_ler_arquivos(self):
        outro = "equipe/anterior"
        caminho = "repos/" + outro
        metadados = self.api[caminho] = dict(self.dados, id=11)
        branch = dict(name="main", protected=False, commit=dict(sha=self.a))
        self.api[caminho + "/branches?per_page=100&page=1"] = [branch]
        tags = self.api[caminho + "/git/matching-refs/tags/"] = []
        self.args.preservar = [outro]
        self.etapa("antes")
        self.assertNotIn(outro, self.args.registro.read_text())
        self.etapa("intacto")
        self.revisao(self.b, self.indice)
        self.etapa("depois")
        for objeto, troca in [(branch, dict(protected=True)), (branch, dict(commit=dict(sha=self.b))),
                              (metadados, dict(visibility="public")), (metadados, dict(owner=dict(id=4))),
                              (metadados, dict(default_branch="outra"))]:
            with patch.dict(objeto, troca), self.assertRaisesRegex(prova.Falha, "preservados"):
                self.etapa("depois")
        tags.append(dict(ref="refs/tags/v1", object=dict(sha=self.a)))
        with self.assertRaisesRegex(prova.Falha, "preservados"):
            self.etapa("depois")
        self.args.preservar = []
        with self.assertRaisesRegex(prova.Falha, "preservados"):
            self.etapa("depois")

    def test_recusa_o_destino_como_repositorio_a_preservar(self):
        self.args.preservar = [self.args.repositorio]
        with self.assertRaisesRegex(prova.Falha, "distintos"):
            self.etapa("antes")
        self.assertFalse(self.args.registro.exists())

    def test_preserva_arquivo_modo_e_revisao(self):
        self.revisao(self.a, self.leia)
        self.etapa("antes")
        with self.assertRaises(FileExistsError):
            self.etapa("antes")
        self.revisao(self.b, self.leia, self.indice, anterior=self.a)
        self.etapa("depois")
        for alteracao in [[], [dict(self.leia, sha="outro")], [dict(self.leia, mode="100755")],
                          [self.leia, dict(self.leia, path="src/main.cs")]]:
            self.revisao(self.b, self.indice, *alteracao, anterior=self.a)
            with self.assertRaises(prova.Falha):
                self.etapa("depois")
        self.revisao(self.b, self.leia, self.indice, anterior="c" * 40)
        with self.assertRaises(prova.Falha):
            self.etapa("depois")

    def test_recusa_arvore_incompleta_ou_revisao_ausente(self):
        self.revisao(self.a, self.leia)
        arvore = self.api[self.repo + "/git/trees/" + self.a + "?recursive=1"]
        arvore["truncated"] = True
        with self.assertRaises(prova.Falha):
            self.etapa("antes")
        self.branches[0]["commit"]["sha"] = ""
        with self.assertRaises(prova.Falha):
            self.etapa("antes")
        self.assertFalse(self.args.registro.exists())
        self.revisao(self.a, self.leia)
        self.args.registro.write_text("[]")
        with self.assertRaisesRegex(prova.Falha, "Registro inicial inválido"):
            self.etapa("intacto")

    def test_recusa_codigo_protecao_e_troca_de_destino(self):
        self.revisao(self.a, dict(self.leia, path="src/main.cs"))
        with self.assertRaises(prova.Falha):
            self.etapa("antes")
        self.revisao(self.a, self.leia)
        self.branches[0]["protected"] = True
        with self.assertRaises(prova.Falha):
            self.etapa("antes")
        self.branches[0]["protected"] = False
        self.etapa("antes")
        for troca in [dict(id=11), dict(owner=dict(id=21)), dict(visibility="public"), dict(permissions=dict(admin=False))]:
            with patch.dict(self.dados, troca), self.assertRaises(prova.Falha):
                self.etapa("intacto")
