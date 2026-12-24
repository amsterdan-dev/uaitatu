"""Contrato da configuração de publicação, sem segredos, conta ou chamadas de rede."""
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


def variables(service):
    template = (ROOT / "ops" / f"railway-{service}.env.example").read_text()
    return dict(row.split("=", 1) for row in template.splitlines() if row and not row.startswith("#"))


class Railway(unittest.TestCase):
    def test_servicos_continuos_com_saude_e_reinicio_limitado(self):
        for folder in ("front", "back"):
            with self.subTest(service=folder):
                cfg = json.loads((ROOT / folder / "railway.json").read_text())
                self.assertEqual(cfg["$schema"], "https://railway.com/railway.schema.json")
                self.assertEqual(cfg["build"], {"builder": "DOCKERFILE"})
                self.assertEqual(cfg["deploy"], {
                    "numReplicas": 1, "sleepApplication": False, "healthcheckPath": "/health/live",
                    "healthcheckTimeout": 120, "restartPolicyType": "ON_FAILURE",
                    "restartPolicyMaxRetries": 5, "overlapSeconds": 0, "drainingSeconds": 30,
                })

    def test_producao_por_padrao_e_desenvolvimento_explicito(self):
        local = (ROOT / "compose.yaml").read_text()
        for folder, cmd in (("front", ["node", "railway.mjs"]), ("back", ["dotnet", "UaiTatu.Api.dll", "--railway"])):
            with self.subTest(service=folder):
                dockerfile = (ROOT / folder / "Dockerfile").read_text()
                stage = dockerfile.rsplit("\nFROM ", 1)[-1]
                self.assertTrue(stage.startswith("release AS railway\n"))
                self.assertEqual(json.loads(stage.rsplit("CMD ", 1)[-1]), cmd)
                self.assertNotIn("ARG ", dockerfile)
                self.assertIn(f"context: ./{folder}\n      target: development", local)

    def test_segredos_em_branco_apenas_na_api(self):
        self.assertEqual(variables("front"), {
            "PORT": "3001", "UAITATU_API_URL": "http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}",
        })
        api = variables("api")
        self.assertEqual(api["PORT"], "8080")
        self.assertEqual(api["UAITATU_BETA_CAPACITY"], "0")
        self.assertEqual(api["UAITATU_ORIGIN"], "https://uaitatu.example.invalid")
        for name in ("GITHUB_CLIENT_ID", "CODE_CLIENT_ID", "DB_PASSWORD", "GITHUB_CLIENT_SECRET",
                     "DATA_PEM", "CODE_PEM", "WEBHOOK_SECRET"):
            self.assertEqual(api["UAITATU_" + name], "")
        self.assertEqual(api["UAITATU_DB_HOST"], "${{Postgres.RAILWAY_PRIVATE_DOMAIN}}")
        self.assertEqual(api["UAITATU_DB_PORT"], "${{Postgres.PGPORT}}")
        self.assertEqual(api["UAITATU_DB_NAME"], "${{Postgres.PGDATABASE}}")
        self.assertNotIn("DATABASE_URL", api)
        self.assertNotIn("PGPASSWORD", api)
