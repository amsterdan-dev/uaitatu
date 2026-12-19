from pathlib import Path
import tempfile
from unittest import TestCase

from verificar_restauracao import Falha, git, verificar


class Restauracao(TestCase):
    def setUp(self):
        pasta = tempfile.TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.raiz = Path(pasta.name)
        origem = self.raiz / "origem"
        git(self.raiz, "init", "-b", "main", "origem")
        git(origem, "config", "user.name", "Exemplo")
        git(origem, "config", "user.email", "teste@example.org")
        (origem / "cartao.md").write_text("Exemplo", encoding="utf-8")
        git(origem, "add", "cartao.md")
        git(origem, "commit", "-m", "Criar")
        git(origem, "branch", "arquivo")
        git(origem, "tag", "-a", "anterior", "-m", "Antes")
        git(origem, "commit", "--allow-empty", "-m", "Mesmo conteúdo, outra revisão")
        sha = git(origem, "rev-parse", "HEAD").decode()
        self.arquivo = self.raiz / f"uaitatu-{sha}.bundle"
        git(origem, "bundle", "create", str(self.arquivo), "--all")
        self.espelho = self.raiz / "destino.git"
        git(self.raiz, "clone", "--mirror", "--no-local", str(origem), str(self.espelho))
        origem.rename(self.raiz / "offline")

    def test_confere_sem_a_origem_e_preserva_ambas_as_copias(self):
        antes = self.arquivo.read_bytes(), git(self.espelho, "show-ref")
        self.assertEqual((2, 1, 2, 1), verificar(self.arquivo, self.espelho, "main"))
        self.assertEqual(antes, (self.arquivo.read_bytes(), git(self.espelho, "show-ref")))

    def test_recusa_tag_ausente(self):
        git(self.espelho, "tag", "-d", "anterior")
        with self.assertRaisesRegex(Falha, "tags diferentes"):
            verificar(self.arquivo, self.espelho, "main")

    def test_recusa_outra_revisao_mesmo_com_arquivos_iguais(self):
        git(self.espelho, "update-ref", "refs/heads/main", "arquivo")
        with self.assertRaisesRegex(Falha, "Branches"):
            verificar(self.arquivo, self.espelho, "main")

    def test_recusa_branch_padrao_incorreta(self):
        git(self.espelho, "symbolic-ref", "HEAD", "refs/heads/arquivo")
        with self.assertRaisesRegex(Falha, "branch padrão"):
            verificar(self.arquivo, self.espelho, "main")

    def test_recusa_arquivo_truncado_ou_renomeado(self):
        outro = self.raiz / ("uaitatu-" + "0" * 40 + ".bundle")
        outro.write_bytes(self.arquivo.read_bytes())
        with self.assertRaisesRegex(Falha, "revisão"):
            verificar(outro, self.espelho, "main")
        self.arquivo.write_bytes(outro.read_bytes()[:-50])
        with self.assertRaises(Falha):
            verificar(self.arquivo, self.espelho, "main")
