import json
import unittest

from analisar_cotas import analyze


class ReadTest(unittest.TestCase):
    def setUp(self):
        def budget(n):
            return dict(calls=n, samples=n, changed=False, remaining=4000, limit=5000)
        self.rows = [dict(ms=i + 1, trees=t, blobs=6*t, histories=1, rest=budget(9+7*t),
                          graph=budget(2)) for i, t in enumerate([1]+[0]*7+[1])]

    def report(self):
        return analyze(["outro serviço"] + ["UAITATU_READ " + json.dumps(r) for r in self.rows])

    def test_cold_warm_expired(self):
        self.rows[0]["rest"].update(changed=True, remaining=None, limit=None)
        report = self.report()
        self.assertEqual((5, 8), (report["warm_p50_ms"], report["warm_p95_ms"]))
        self.assertEqual(79, report["rest"]["first_eight_calls"])
        self.assertEqual(95, report["rest"]["total_calls"])
        self.assertEqual(1, report["rest"]["unknown_balances"])
        self.assertEqual(18, report["graph"]["total_calls"])

    def test_no_balance_on_partial_sample(self):
        self.rows[-1]["rest"].update(samples=1)
        with self.assertRaises(ValueError):
            self.report()
        self.rows[-1]["rest"].update(remaining=None)
        self.assertIsNone(self.report()["rest"]["last_balance"])

    def test_extra_read_or_missing_expiry(self):
        self.rows.append(self.rows[1])
        with self.assertRaises(ValueError):
            self.report()
        del self.rows[-2]
        with self.assertRaises(ValueError):
            self.report()

    def test_untrusted_fields(self):
        for key, value in [("ms", True), ("blobs", -1), ("ms", "privado"), ("extra", "privado")]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                analyze(["UAITATU_READ " + json.dumps(r | {key: value}) for r in self.rows])


class InstallationTest(unittest.TestCase):
    def setUp(self):
        self.calls = []
        self.grants = {"metadata": "read"}
        self.budget = {"limit": 5000, "remaining": 4980, "private": "privado"}

    def send(self, token, path, method="GET", payload=None):
        self.calls.append((token, path, method, payload))
        if path == "/repos/time/treino/installation":
            return dict(id=5, app_id=1, repository_selection="selected", suspended_at=None)
        if path == "/app/installations/5/access_tokens":
            self.assertEqual({"repository_ids": [2], "permissions": {"metadata": "read"}}, payload)
            return dict(token="temporario", permissions=self.grants,
                        repositories=[dict(id=2, private=True, full_name="time/treino")])
        if path == "/rate_limit":
            return dict(resources=dict(core=self.budget, graphql=self.budget))
        self.assertEqual(("temporario", "/installation/token", "DELETE"), (token, path, method))

    def run_probe(self):
        from cotas_instalacao import probe
        return probe("app", 1, "time/treino", 2, self.send)

    def test_scoped_token(self):
        result = self.run_probe()
        self.assertNotIn("privado", str(result))
        self.assertEqual(4980, result["core"]["remaining"])
        self.assertEqual("DELETE", self.calls[-1][2])

    def test_revoke_on_excess_permission(self):
        self.grants["contents"] = "write"
        with self.assertRaises(ValueError):
            self.run_probe()
        self.assertEqual(["GET", "POST", "DELETE"], [c[2] for c in self.calls])

    def test_invalid_budget(self):
        self.budget["remaining"] = 6000
        with self.assertRaises(ValueError):
            self.run_probe()
        self.assertEqual("DELETE", self.calls[-1][2])


class PackageTest(unittest.TestCase):
    def test_private_build_inputs_only(self):
        import io
        import tarfile
        from pacote_candidato import empacotar
        destino = io.BytesIO()
        empacotar(destino)
        destino.seek(0)
        with tarfile.open(fileobj=destino) as tar:
            names = tar.getnames()
            for name in ("back/Dockerfile", "front/package-lock.json", "front/public/formato.md", "front/src/tatu.svg",
                         "scripts/ensaio_candidato.py", "ops/candidato.conf"):
                self.assertIn(name, names)
            self.assertEqual(4, sum(n.endswith("packages.lock.json") for n in names))
            self.assertFalse(any(n.endswith((".pem", ".bundle")) or ".env" in n or ".git/" in n
                                 or n.startswith(("docs/", "front/tests/", "front/node_modules/"))
                                 for n in names))
            self.assertTrue(all(a.isfile() and a.mode == (0o644 if a.name == "ops/candidato.conf" else 0o600) for a in tar))
