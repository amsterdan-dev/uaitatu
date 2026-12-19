"""Testes sem Docker, DNS ou internet para a entrada HTTPS descartável."""
from contextlib import redirect_stdout
import hashlib
import hmac
from io import StringIO
from pathlib import Path
import socket
import ssl
import subprocess
from unittest import TestCase
from unittest.mock import Mock, call, patch

import ensaio_ingresso
import tunel_ficticio as tunel


HOST = "exemplo-aleatorio.trycloudflare.com"
LOG = f"|  https://{HOST}  |\nRegistered tunnel connection".encode()


class Transporte(TestCase):
    @patch("tunel_ficticio.http.client.HTTPSConnection")
    def test_destinos_estranhos_sao_recusados_antes_da_conexao(self, conectar):
        for host in ("localhost", HOST + ".example.org", "usuario@" + HOST,
                     HOST + "/rota", "a." + HOST, HOST + ":88", HOST + "?chave"):
            with self.subTest(host=host), self.assertRaises(ValueError):
                tunel.consultar(host, "GET", "/")
            self.assertIsNone(tunel.HOST.search(f"| https://{host} |".encode()))
        self.assertIsNone(tunel.HOST.search(f"http://{HOST}".encode()))
        conectar.assert_not_called()

    @patch("tunel_ficticio.http.client.HTTPSConnection")
    def test_nao_segue_redirecionamento_nem_aceita_cookie(self, conectar):
        for header in ("Location", "Set-Cookie"):
            canal = conectar.return_value
            canal.getresponse.return_value.status = 200
            canal.getresponse.return_value.getheader.side_effect = lambda nome: nome == header
            with self.assertRaises(RuntimeError):
                tunel.consultar(HOST, "GET", "/")
            canal.close.assert_called_once()
            canal.request.assert_called_once_with("GET", "/", b"", {"Content-Type": "application/json"})
            conectar.reset_mock()

    @patch("tunel_ficticio.consultar", side_effect=[404, 404, 404, 405, 401, 401, 202])
    def test_assinatura_sobre_os_bytes_exatos(self, consultar):
        with redirect_stdout(StringIO()):
            tunel.conferir_https(HOST, b"descartavel")
        sem, alterado, valido = [evento.args for evento in consultar.call_args_list[-3:]]
        self.assertEqual(sem[-1], "")
        self.assertEqual(valido[:3], (HOST, "POST", tunel.ROTA))
        self.assertEqual(alterado[-1], valido[-1])
        self.assertNotEqual(alterado[-2], valido[-2])
        self.assertEqual(valido[-1], "sha256=" + hmac.new(b"descartavel", valido[-2], hashlib.sha256).hexdigest())

    @patch("tunel_ficticio.time.sleep")
    @patch("tunel_ficticio.time.monotonic", side_effect=[0, 1, 1, 16, 16, 20, 20])
    @patch("tunel_ficticio.consultar", side_effect=[socket.gaierror(), 405])
    def test_aguarda_publicacao_dns(self, consultar, relogio, dormir):
        self.assertEqual(tunel.aguardar(Mock(return_value=LOG)), HOST)
        self.assertEqual(consultar.call_args_list, [call(HOST, "GET", tunel.ROTA)] * 2)

    @patch("tunel_ficticio.time.sleep")
    @patch("tunel_ficticio.time.monotonic", side_effect=[0, 1, 91])
    @patch("tunel_ficticio.consultar")
    def test_sem_registro_expira_sem_envio(self, consultar, relogio, dormir):
        with self.assertRaisesRegex(RuntimeError, "Prazo"):
            tunel.aguardar(Mock(return_value=LOG.splitlines()[0]))
        consultar.assert_not_called()

    @patch("tunel_ficticio.time.sleep")
    @patch("tunel_ficticio.time.monotonic", side_effect=[0, 16, 16])
    @patch("tunel_ficticio.consultar", return_value=200)
    def test_get_liberado_interrompe_antes_de_enviar_corpo(self, consultar, relogio, dormir):
        compose = Mock(return_value=LOG)
        with self.assertRaisesRegex(RuntimeError, "HTTP 200"):
            tunel.provar(compose, b"descartavel")
        consultar.assert_called_once_with(HOST, "GET", tunel.ROTA)
        dormir.assert_not_called()
        self.assertEqual(compose.call_args, call("stop", "-t", "3", "tunel"))

    @patch("tunel_ficticio.aguardar", return_value=HOST)
    def test_para_conector_ao_terminar_ou_falhar(self, aguardar):
        for resultado in (None, ssl.SSLError(), KeyboardInterrupt(), RuntimeError("status")):
            compose = Mock()
            with patch("tunel_ficticio.conferir_https", side_effect=resultado):
                if resultado is None:
                    tunel.provar(compose, b"teste")
                else:
                    with self.assertRaises(KeyboardInterrupt if isinstance(resultado, KeyboardInterrupt) else RuntimeError):
                        tunel.provar(compose, b"teste")
            self.assertEqual(compose.call_args_list, [
                call("up", "-d", "--no-deps", "tunel"), call("stop", "-t", "3", "tunel")])


class Isolamento(TestCase):
    @patch("ensaio_ingresso.subprocess.run")
    @patch("ensaio_ingresso.conferir", return_value="marcador")
    @patch("tunel_ficticio.provar")
    def test_padrao_continua_local(self, provar, conferir, executar):
        executar.return_value.stdout = b""
        with redirect_stdout(StringIO()):
            ensaio_ingresso.executar()
        provar.assert_not_called()
        for evento in executar.call_args_list:
            self.assertNotIn("tunel", " ".join(evento.args[0]))
            self.assertEqual(evento.kwargs["env"]["UAITATU_BETA_CAPACITY"], "0")

    @patch("ensaio_ingresso.subprocess.run")
    @patch("ensaio_ingresso.conferir", side_effect=RuntimeError("falha local"))
    @patch("tunel_ficticio.provar")
    def test_falha_local_impede_publicacao_e_descarta_ambiente(self, provar, conferir, executar):
        with self.assertRaisesRegex(RuntimeError, "falha local"):
            ensaio_ingresso.executar(tunel=True)
        provar.assert_not_called()
        comando = executar.call_args.args[0]
        self.assertEqual(comando[-2:], ["down", "--volumes"])
        self.assertFalse(Path(executar.call_args.kwargs["env"]["UAITATU_HOOK_FILE"]).exists())

    @patch("ensaio_ingresso.subprocess.run")
    @patch("ensaio_ingresso.conferir", return_value="marcador")
    @patch("tunel_ficticio.provar")
    def test_verifica_logs_do_tunel_antes_de_descartar(self, provar, conferir, executar):
        executar.return_value.stdout = b"uaitatu-https-ficticio"
        with self.assertRaisesRegex(RuntimeError, "privacidade"):
            ensaio_ingresso.executar(tunel=True)
        provar.assert_called_once()
        self.assertEqual(executar.call_args_list[-2].args[0][-3:], ["back", "ingresso", "tunel"])
        self.assertEqual(executar.call_args_list[-2].kwargs["stderr"], subprocess.STDOUT)
        self.assertEqual(executar.call_args.args[0][-2:], ["down", "--volumes"])
