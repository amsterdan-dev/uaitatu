"""Proteções mínimas para o código público, sem consultar o GitHub nem abrir o .env."""
from pathlib import Path, PurePosixPath
import re
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]


def local_only(name):
    path = PurePosixPath(name.lower())
    return (bool({".aws", ".kanban-data", "repo.git", ".ssh", "node_modules"} & set(path.parts))
            or (path.name.startswith(".env") and not path.name.endswith(".example"))
            or (path.name.endswith(".env") or path.name in {".git-credentials", "id_rsa", "id_ed25519"})
            or path.suffix in {".bundle", ".pem", ".p12", ".pfx", ".key", ".dump", ".sqlite", ".sqlite3"})


class PublicacaoCodigo(unittest.TestCase):
    def test_distingue_exemplos_de_arquivos_locais(self):
        for name in [".env", ".env.login", "dados/login.env", "backup.BUNDLE", "app.pem",
                     "chaves/id_ed25519", "dados/repo.git/HEAD", ".kanban-data/quadro.md"]:
            self.assertTrue(local_only(name), name)
        for name in [".env.example", "ops/vps.env.example", "docs/testes/backup.md"]:
            self.assertFalse(local_only(name), name)

    @unittest.skipUnless((ROOT / ".git").exists(), "A cópia não inclui o índice do Git")
    def test_indice_sem_dados_locais(self):
        paths = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode().split("\0")
        self.assertFalse(any(local_only(p) for p in paths if p),
                         "Há arquivo local no índice. Revise a lista em ambiente privado antes de enviar.")

    def test_ci_sem_credenciais_de_laboratorio(self):
        workflow = (ROOT / ".github/workflows/verificar.yml").read_text()
        self.assertIn("permissions:\n  contents: read", workflow)
        self.assertNotRegex(workflow, r"pull_request_target|secrets[.\[]|: write|self-hosted|compose\.github")
        actions = re.findall(r"uses:\s*(\S+)", workflow)
        self.assertCountEqual([action.split("@")[0] for action in actions],
                              ["actions/checkout", "docker/setup-buildx-action", "docker/bake-action"])
        self.assertTrue(all(re.fullmatch(r"[a-z/-]+@[a-f0-9]{40}", action) for action in actions))
        self.assertEqual(1, workflow.count("persist-credentials: false"))
        self.assertIn("push: false", workflow)
        self.assertIn("DOCKER_BUILD_RECORD_UPLOAD: 'false'", workflow)
