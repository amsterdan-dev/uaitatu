"""Sem internet, credenciais ou Docker. As respostas do GitHub são simuladas."""
from contextlib import redirect_stdout
import hashlib
from io import StringIO
from pathlib import Path
import ssl
import subprocess
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import Mock, patch

import ensaio_ingresso
import tls_local
import webhook_publico as hook

HOST = "0123456789abcdef.ensaio.opentunnel.xyz"
NOME = "pessoa/projeto"
CAMINHO = f"repos/{NOME}/hooks"
URL = f"https://{HOST}{tls_local.ROTA}"
ALVO = {"id": 9, "config": {"url": URL, "insecure_ssl": "0"}, "events": ["push"], "active": True}


class Certificado(TestCase):
    def test_rede_da_api_e_separada_do_conector(self):
        with TemporaryDirectory() as pasta:
            cliente = Path(pasta) / "cliente"
            cliente.write_bytes(b"teste")
            with patch.object(tls_local, "DIGEST", hashlib.sha256(b"teste").hexdigest()):
                servicos = tls_local.preparar(cliente, Path(pasta))
                self.assertIn("internal: true", servicos)
                local = ensaio_ingresso.redes("10.2.3.128/28", False)
                self.assertIn("subnet: 10.2.3.128/28", local)
                self.assertNotIn("transporte", local)
                redes = ensaio_ingresso.redes("10.2.3.128/28", True)
                self.assertIn("subnet: 10.2.3.128/29", redes)
                self.assertIn("subnet: 10.2.3.136/29", redes)
                conector = servicos.split("  tls:")[1].split("\nnetworks:")[0]
                self.assertIn("networks: [transporte]", conector)
                self.assertNotIn("secrets:", conector)
                self.assertNotIn("ports:", conector)
                for rede in ("10.2.3.0/24", "127.0.0.0/28", "8.8.8.0/28"):
                    with self.assertRaises(ValueError):
                        ensaio_ingresso.redes(rede, True)

    def test_rejeita_binario_desconhecido_antes_do_docker(self):
        with TemporaryDirectory() as pasta, patch("subprocess.run") as iniciar:
            cliente = Path(pasta) / "outro"
            cliente.write_bytes(b"ficticio")
            with self.assertRaises(ValueError):
                ensaio_ingresso.executar(cliente=cliente)
            iniciar.assert_not_called()

    def test_sem_tls_local_nao_aceita_github(self):
        for nuvem in (False, True):
            with self.assertRaises(ValueError):
                ensaio_ingresso.executar(nuvem, repositorio=NOME)

    @patch("tls_local.http.client.HTTPSConnection")
    def test_rejeita_dominio_parecido(self, abrir):
        for destino in (HOST + ".example.com", "outro@" + HOST, "teste.trycloudflare.com"):
            with self.assertRaises(ValueError):
                tls_local.consultar(destino, "GET", "/", certificado=b"folha")
        abrir.assert_not_called()

    @patch("tls_local.http.client.HTTPSConnection")
    def test_certificado_diferente_interrompe_antes_do_envio(self, abrir):
        canal = abrir.return_value
        canal.sock.getpeercert.return_value = b"outro"
        with self.assertRaisesRegex(RuntimeError, "diferente"):
            tls_local.consultar(HOST, "POST", tls_local.ROTA, b"teste", certificado=b"folha")
        canal.request.assert_not_called()
        canal.close.assert_called_once()

    @patch("tls_local.time.sleep")
    def test_aceita_somente_falha_transitoria(self, dormir):
        tls_local.aguardar(HOST, Mock(side_effect=[ssl.SSLEOFError(), 405]))
        with self.assertRaises(ssl.SSLCertVerificationError):
            tls_local.aguardar(HOST, Mock(side_effect=ssl.SSLCertVerificationError()))
        dormir.assert_called_once()

    def test_url_inesperada_encerra_o_cliente(self):
        compose = Mock(return_value=b"https://exemplo.invalid")
        with redirect_stdout(StringIO()), self.assertRaisesRegex(RuntimeError, "rota"):
            tls_local.provar(compose, b"teste", NOME)
        self.assertEqual(compose.call_args_list[-2].args[-3:], ("opentunnel", "delete", "--yes"))
        self.assertEqual(compose.call_args.args, ("stop", "-t", "3", "tls"))

    @patch("tls_local.aguardar")
    @patch("tls_local.tunel_ficticio.conferir_https")
    def test_confere_certificado_da_rota_e_nao_a_cadeia(self, conferir, aguardar):
        def compose(*args, **kwargs):
            if "cat" in args:
                self.assertTrue(args[-1].endswith("/certificate.pem"))
                return ssl.DER_cert_to_PEM_cert(b"folha").encode()
            if "route" in args:
                return f"https://{HOST}\n".encode()
        with redirect_stdout(StringIO()):
            tls_local.provar(compose, b"teste", None)
        self.assertEqual(conferir.call_args.args[2].keywords["certificado"], b"folha")


class TransporteGitHub(TestCase):
    @patch("webhook_publico.subprocess.run")
    def test_segredo_somente_na_entrada_padrao(self, executar):
        executar.return_value = subprocess.CompletedProcess([], 0, stdout=b"{}")
        hook.alterar("POST", CAMINHO, {"secret": "descartavel"})
        self.assertNotIn("descartavel", str(executar.call_args.args))
        self.assertIn(b"descartavel", executar.call_args.kwargs["input"])
        self.assertNotIn("GH_DEBUG", executar.call_args.kwargs["env"])


class RepositorioPublico(TestCase):
    def setUp(self):
        self.dados = dict(visibility="public", private=False, full_name=NOME, id=42,
                          permissions=dict(admin=True), owner=dict(id=1))
        self.quadro = dict(id=42, visibilidade="public", arquivos=3, arvore="inicial")
        self.hooks = []
        self.eventos = [{"event": "ping", "status_code": 202}]
        self.consultar = self.substituir("consultar", self.ler)
        self.alterar = self.substituir("alterar", self.escrever)
        self.conferir = self.substituir("conferir", lambda _: self.quadro.copy())

    def substituir(self, nome, funcao):
        alvo = patch.object(hook, nome, side_effect=funcao)
        self.addCleanup(alvo.stop)
        return alvo.start()

    def ler(self, caminho):
        return {"repos/" + NOME: self.dados, "user": {"id": 1}, CAMINHO: self.hooks,
                CAMINHO + "/9/deliveries": self.eventos}[caminho]

    def escrever(self, metodo, caminho, corpo=None):
        if (metodo, caminho) == ("POST", CAMINHO):
            self.assertEqual(corpo["config"]["insecure_ssl"], "0")
            self.assertEqual(corpo["config"]["url"], URL)
            self.assertEqual(corpo["events"], ["push"])
            self.hooks.append(ALVO)
            return ALVO
        if (metodo, caminho) == ("POST", CAMINHO + "/9/tests"):
            self.eventos.append({"event": "push", "status_code": 202})
            return
        self.assertEqual((metodo, caminho), ("DELETE", CAMINHO + "/9"))
        self.hooks.remove(ALVO)

    def provar(self):
        with redirect_stdout(StringIO()):
            hook.provar(NOME, HOST, b"ficticio")

    def test_confirma_as_duas_entregas_e_confere_estado_final(self):
        self.provar()
        self.assertEqual(self.alterar.call_count, 3)
        self.assertEqual(self.conferir.call_count, 2)
        self.assertEqual(self.hooks, [])

    def test_interrompe_antes_de_escrever_se_privado_de_terceiro_ou_com_hook(self):
        for campo, valor in (("private", True), ("owner", {"id": 2}), ("visibility", "internal")):
            with patch.dict(self.dados, {campo: valor}), self.assertRaises(hook.Falha):
                self.provar()
        self.hooks.append(ALVO)
        with self.assertRaises(hook.Falha):
            self.provar()
        self.alterar.assert_not_called()

    def test_erro_de_assinatura_remove_somente_nosso_webhook(self):
        self.eventos[0]["status_code"] = 401
        with self.assertRaisesRegex(hook.Falha, "202"):
            self.provar()
        self.assertEqual(self.hooks, [])
        self.assertEqual(self.alterar.call_count, 2)

    def test_recupera_id_quando_resposta_de_criacao_se_perde(self):
        outro = {"id": 12, "config": {"url": "https://api.example.org/"}}
        def perder(metodo, caminho, corpo=None):
            self.escrever(metodo, caminho, corpo)
            if metodo == "POST":
                self.hooks.append(outro)
                raise subprocess.TimeoutExpired("gh", 25)
        self.alterar.side_effect = perder
        with self.assertRaises(subprocess.TimeoutExpired):
            self.provar()
        self.assertEqual(self.hooks, [outro])

    def test_nao_remove_se_a_url_do_id_mudou(self):
        self.hooks.append({"id": 9, "config": {"url": "https://api.example.org/"}})
        with self.assertRaises(hook.Falha):
            hook.remover(CAMINHO, URL, 9)
        self.alterar.assert_not_called()

    def test_detecta_mudanca_da_arvore(self):
        self.conferir.side_effect = [self.quadro, dict(self.quadro, arvore="mudou")]
        with self.assertRaisesRegex(hook.Falha, "estado"):
            self.provar()
        self.assertEqual(self.hooks, [])
