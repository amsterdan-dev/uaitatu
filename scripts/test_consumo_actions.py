from unittest import TestCase
import consumo_actions as consumo


def trabalho(id_, segundos, estado="success"):
    return dict(id=id_, started_at="2026-12-01T12:00:00Z",
                completed_at=f"2026-12-01T12:{segundos // 60:02d}:{segundos % 60:02d}Z",
                conclusion=estado)


class Consumo(TestCase):
    def test_soma_por_trabalho_e_tentativa_inclusive_falhas(self):
        def api(caminho):
            if caminho == "runs?created=%3E%3D2026-12-01&per_page=100":
                return [{"workflow_runs": [{"id": 1}], "total_count": 2},
                        {"workflow_runs": [{"id": 2}], "total_count": 2}]
            self.assertIn("filter=all", caminho)
            if caminho.startswith("runs/1/"):
                return [{"total_count": 3, "jobs": [trabalho(1, 61, "failure")]},
                        {"jobs": [trabalho(2, 60), trabalho(3, 1, "cancelled")]}]
            return [{"total_count": 3, "jobs": [trabalho(4, 121), trabalho(5, 5, "skipped"),
                                                 dict(trabalho(6, 1), completed_at=None)]}]

        self.assertEqual(consumo.medir("2026-12-01", api), (2, 7, 1))

    def test_listagem_incompleta_nao_indica_saldo_falso(self):
        with self.assertRaises(ValueError):
            consumo.medir("2026-12-01", lambda _: [{"workflow_runs": [], "total_count": 1}])

    def test_faixas_de_alerta(self):
        self.assertIn("Dentro", consumo.aviso(199))
        self.assertIn("80%", consumo.aviso(200))
        self.assertIn("80%", consumo.aviso(249))
        self.assertIn("atingida", consumo.aviso(250))
