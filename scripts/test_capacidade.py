import unittest

from capacidade import validar


class Isolamento(unittest.TestCase):
    def setUp(self):
        self.back, self.front = [
            dict(build={"target": "release"}, read_only=True, networks={"default": None},
                 cpus=1, mem_limit="536870912", pids_limit=128) for _ in range(2)]
        self.back["environment"] = {"TRAMA_DATA_DIR": "/data", "ASPNETCORE_ENVIRONMENT": "Production",
                                    "Logging__LogLevel__Microsoft": "Warning"}
        self.front["environment"] = {"UAITATU_API_URL": "http://back:8080"}
        self.back["volumes"] = [
            dict(type="volume", source="dados", target="/data"),
            dict(type="volume", source="protecao", target="/home/app/.aspnet")]
        self.config = dict(name="ensaio", services=dict(front=self.front, back=self.back),
                           networks=dict(default=dict(name="ensaio_default", internal=True)),
                           volumes={k: dict(name="ensaio_" + k) for k in ("dados", "protecao")})

    def test_apenas_projeto_novo(self):
        validar(self.config, "ensaio")
        with self.assertRaises(ValueError):
            validar(self.config, "outro")

    def test_rejeita_desvios_antes_de_subir(self):
        for alvo, chave, valor in (
            (self.front, "ports", ["3001:3001"]),
            (self.back, "secrets", ["chave"]),
            (self.back, "cpus", 2),
            (self.back, "privileged", True),
            (self.back["environment"], "UAITATU_BETA_CAPACITY", "1"),
            (self.back["volumes"][0], "type", "bind"),
            (self.front["environment"], "UAITATU_API_URL", "https://example.org"),
            (self.config["volumes"]["dados"], "external", True),
            (self.config["volumes"]["dados"], "name", "existente"),
            (self.config["networks"]["default"], "internal", False),
        ):
            with self.subTest(chave=chave):
                anterior = alvo.copy()
                alvo[chave] = valor
                with self.assertRaises(ValueError):
                    validar(self.config, "ensaio")
                alvo.clear()
                alvo.update(anterior)
