"""Regressões da comparação de relatórios locais do navegador."""
from unittest import TestCase

from comparar_interface import comparar


LOG = """✔ Tema claro (360px) (380.25ms)
✔ Login (500ms)
ℹ tests 2
ℹ suites 0
ℹ pass 2
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1000
"""


class Comparacao(TestCase):
    def test_ordem_pode_mudar(self):
        linhas = LOG.splitlines()
        linhas[:2] = reversed(linhas[:2])
        depois = "\n".join(linhas).replace("1000", "750")
        self.assertIn("-25.0%", comparar(LOG, depois))

    def test_mesma_contagem_com_substituicao_ou_duplicacao(self):
        for outro in ("Tema claro (360px)", "Sair"):
            with self.subTest(outro=outro), self.assertRaises(ValueError):
                comparar(LOG, LOG.replace("Login", outro))

    def test_recusa_falha_omissao_e_relatorio_parcial(self):
        for campo in ("fail", "cancelled", "skipped", "todo", "tests", "pass", "duration_ms"):
            with self.subTest(campo=campo), self.assertRaises(ValueError):
                comparar(LOG, LOG.replace("ℹ " + campo, "ℹ outro"))
