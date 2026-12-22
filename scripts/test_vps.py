"""Contrato entre o exemplo de configuração e a instalação da VPS."""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class VpsTest(unittest.TestCase):
    def setUp(self):
        template = (ROOT / "ops/vps.env.example").read_text()
        self.example = dict(re.findall(r"^(UAITATU_\w+)=(.*)$", template, re.M))
        self.compose = (ROOT / "compose.vps.yaml").read_text()

    def test_example_covers_compose(self):
        self.assertEqual(set(self.example), set(re.findall(r"\$\{(UAITATU_\w+):", self.compose)))

    def test_new_installation_keeps_admissions_closed(self):
        self.assertEqual("0", self.example["UAITATU_BETA_CAPACITY"])
        self.assertIn("${UAITATU_BETA_CAPACITY:-0}", self.compose)

    def test_credentials_are_separate_file_references(self):
        paths = [v for k, v in self.example.items() if k.endswith("_FILE")]
        self.assertEqual(6, len(paths))
        self.assertEqual(len(paths), len(set(paths)))
        for path in paths:
            self.assertEqual(Path("/etc/uaitatu"), Path(path).parent)
