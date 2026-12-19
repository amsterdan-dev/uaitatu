import json
from pathlib import Path
import unittest

from cloud_run import servicos, SEGREDOS

ROOT = Path(__file__).resolve().parents[1]


class CloudRunTest(unittest.TestCase):
    def setUp(self):
        self.example = json.loads((ROOT / "ops/cloud-run.example.json").read_text())
        self.services = servicos(**self.example)

    def test_private_scheduler_and_single_ingress(self):
        self.assertEqual({"uaitatu", "uaitatu-poll"}, set(self.services))
        for name, obj in self.services.items():
            web = name == "uaitatu"
            annotations = obj["metadata"]["annotations"]
            self.assertEqual("all" if web else "internal", annotations["run.googleapis.com/ingress"])
            self.assertEqual("false", annotations["run.googleapis.com/invoker-iam-disabled"])
            self.assertEqual("1", annotations["run.googleapis.com/maxScale"])
            template = obj["spec"]["template"]
            spec = template["spec"]
            self.assertEqual(name + "@projeto-treino.iam.gserviceaccount.com", spec["serviceAccountName"])
            self.assertEqual(8 if web else 1, spec["containerConcurrency"])
            containers = spec["containers"]
            self.assertEqual(["front", "api"] if web else ["api"], [c["name"] for c in containers])
            self.assertEqual([{"containerPort": 8080}], containers[0]["ports"])
            if web:
                self.assertNotIn("ports", containers[1])
                self.assertNotIn("volumeMounts", containers[0])
                self.assertEqual({"front": ["api"]}, json.loads(
                    template["metadata"]["annotations"]["run.googleapis.com/container-dependencies"]))
                self.assertEqual({"medium": "Memory", "sizeLimit": "128Mi"}, spec["volumes"][-1]["emptyDir"])
            api = containers[-1]
            values = {pair["name"]: pair["value"] for pair in api["env"]}
            self.assertEqual("cloud-web" if web else "cloud-poll", values["UAITATU_PROFILE"])
            self.assertEqual(str(api["startupProbe"]["httpGet"]["port"]), values["ASPNETCORE_HTTP_PORTS"])
            self.assertEqual("0", values["UAITATU_BETA_CAPACITY"])
            volumes = {v["name"]: v["secret"] for v in spec["volumes"] if "secret" in v}
            self.assertEqual(set(SEGREDOS) if web else {"data-key", "code-key", "postgres"}, set(volumes))
            for key, secret in volumes.items():
                self.assertEqual("uaitatu-" + key, secret["secretName"])
                self.assertEqual([{"key": "1", "path": "value"}], secret["items"])
                self.assertEqual("/secrets/" + key + "/value", values[SEGREDOS[key]])

    def test_invalid_configuration(self):
        for patch in (dict(vagas=True), dict(vagas=-1), dict(origem="http://teste.invalid"),
                      dict(codigo=self.example["dados"]), dict(front=self.example["back"]),
                      dict(versoes=self.example["versoes"] | {"hook": "latest"}),
                      dict(back=self.example["back"].split("@")[0] + ":latest"),
                      dict(projeto="projeto-diferente"), dict(numero="abc")):
            with self.subTest(fields=list(patch)), self.assertRaises(ValueError):
                servicos(**(self.example | patch))

    def test_own_domain_and_new_version(self):
        domain = "https://quadros.example.org"
        services = servicos(**(self.example | dict(origem=domain, vagas=3,
                            versoes=self.example["versoes"] | {"postgres": "7"})))
        for name, service in services.items():
            spec = service["spec"]["template"]["spec"]
            env = {item["name"]: item["value"] for item in spec["containers"][-1]["env"]}
            self.assertEqual(domain, env["UAITATU_ORIGIN"])
            self.assertEqual("3" if name == "uaitatu" else "0", env["UAITATU_BETA_CAPACITY"])
            self.assertEqual("7", next(v for v in spec["volumes"] if v["name"] == "postgres")["secret"]["items"][0]["key"])

    def test_vps_reference_covers_compose(self):
        import re
        template = (ROOT / "ops/vps.env.example").read_text()
        compose = (ROOT / "compose.vps.yaml").read_text()
        self.assertEqual(set(re.findall(r"^(UAITATU_\w+)=", template, re.M)),
                         set(re.findall(r"\$\{(UAITATU_\w+):", compose)))
        self.assertNotIn("cloud-poll", compose)
        self.assertIn("UAITATU_PROFILE: vps", compose)
