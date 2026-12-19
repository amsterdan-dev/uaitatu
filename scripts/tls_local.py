"""Entrada temporária com TLS encerrado no contêiner do laboratório."""
from functools import partial
import hashlib
import http.client
import json
import re
import socket
import ssl
import subprocess
import time

import tunel_ficticio

# OpenTunnel v0.7.0, executável Linux x64 extraído do arquivo oficial verificado.
DIGEST = "6bb1ec65849ed5047f543a04d7a8941cf4309684a6b0cb3fb14398c9ac30f055"
NOME = re.compile(r"[a-f0-9]{16}\.[a-z0-9-]{1,63}\.opentunnel\.xyz")
ROTA = tunel_ficticio.ROTA
SERVICOS = """\
services:
  ingresso:
    networks: [default, transporte]
  tls:
    image: nginx:stable-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
    entrypoint: ["sleep", "600"]
    user: "65532:65532"
    networks: [transporte]
    read_only: true
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    pids_limit: 48
    mem_limit: 128m
    environment:
      HOME: /tmp
      XDG_RUNTIME_DIR: /tmp
    tmpfs: ["/tmp:mode=1777,size=12m"]
    volumes:
      - type: bind
        source: EXECUTAVEL
        target: /usr/bin/opentunnel
        read_only: true
networks:
  default:
    internal: true
  transporte: {}
"""


def preparar(cliente, pasta):
    dados = cliente.read_bytes()
    if hashlib.sha256(dados).hexdigest() != DIGEST:
        raise ValueError("Executável diferente da versão verificada do OpenTunnel.")
    copia = pasta / "opentunnel"
    servicos = SERVICOS.replace("EXECUTAVEL", json.dumps(str(copia).replace("$", "$$")))
    with copia.open("xb") as saida:
        saida.write(dados)
    copia.chmod(0o555)
    return servicos


def consultar(host, metodo, caminho, corpo=b"", assinatura="", *, certificado):
    if not NOME.fullmatch(host):
        raise ValueError("Nome de túnel inválido.")
    canal = http.client.HTTPSConnection(host, timeout=8, context=ssl.create_default_context())
    try:
        canal.connect()
        if canal.sock.getpeercert(binary_form=True) != certificado:
            raise RuntimeError("A internet apresentou um certificado diferente do local.")
        cabecalhos = {"Content-Type": "application/json"}
        if assinatura:
            cabecalhos["X-Hub-Signature-256"] = assinatura
        canal.request(metodo, caminho, corpo, cabecalhos)
        resposta = canal.getresponse()
        if (300 <= resposta.status < 400 or resposta.getheader("Location")
                or resposta.getheader("Set-Cookie") or resposta.getheader("Cache-Control") != "no-store"):
            raise RuntimeError("Resposta inesperada na entrada pública.")
        return resposta.status
    finally:
        canal.close()


def aguardar(host, cliente):
    for _ in range(30):
        try:
            if cliente(host, "GET", ROTA) != 405:
                raise RuntimeError("A entrada não recusou o GET como previsto.")
            return
        except (socket.gaierror, TimeoutError, ConnectionRefusedError, ConnectionResetError,
                ssl.SSLEOFError, http.client.RemoteDisconnected):
            time.sleep(2)
    raise RuntimeError("Rota temporária indisponível. Confira DNS e conexão.")


def provar(compose, segredo, repositorio):
    def chamar(*args):
        return compose("exec", "-T", "tls", "timeout", "120", *args, capturar=True)

    compose("up", "-d", "--no-deps", "tls")
    try:
        try:
            saida = chamar("opentunnel", "route", "add", "ingresso:8081")
            urls = [linha[8:] for linha in saida.decode().splitlines() if linha.startswith("https://")]
            if len(urls) != 1 or not NOME.fullmatch(urls[0]):
                raise RuntimeError("O cliente não anunciou uma rota aleatória reconhecida.")
            host = urls[0]
            certificado = chamar("cat", "/tmp/.local/share/opentunnel/default/certificate.pem")
            folha = ssl.PEM_cert_to_DER_cert(certificado.decode())
            cliente = partial(consultar, certificado=folha)
            aguardar(host, cliente)
            tunel_ficticio.conferir_https(host, segredo, cliente)
            print("Certificado externo idêntico ao local, com cadeia e nome válidos.", flush=True)
            if repositorio:
                import webhook_publico
                webhook_publico.provar(repositorio, host, segredo)
                aguardar(host, cliente)
        except subprocess.CalledProcessError:
            raise RuntimeError("Falha do cliente TLS. Confira instalação, certificado e rede.") from None
        finally:
            chamar("opentunnel", "delete", "--yes")
            print("Identidade temporária excluída.", flush=True)
    finally:
        compose("stop", "-t", "3", "tls")
