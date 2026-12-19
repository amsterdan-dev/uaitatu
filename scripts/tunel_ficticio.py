"""Prova opcional do transporte HTTPS. Nenhum evento ou credencial do GitHub."""
import hashlib
import hmac
import http.client
import re
import socket
import ssl
import time

# Sobreposição criada apenas no projeto temporário do ensaio de ingresso.
# O conector não participa da rede da API nem recebe os arquivos de segredos.
SERVICOS = """\
services:
  ingresso:
    networks: [default, transporte]
  tunel:
    image: cloudflare/cloudflared@sha256:1984c699f48667554b8249e4f4953bf3d217ec20a9f6974a3770fb79712087e4
    command: ["tunnel", "--no-autoupdate", "--protocol", "http2", "--url", "http://ingresso:8081"]
    networks: [transporte]
    read_only: true
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    pids_limit: 64
    mem_limit: 128m
    logging:
      options:
        max-size: "1m"
        max-file: "1"
networks:
  default:
    internal: true
  transporte: {}
"""

ROTA = "/api/github/events"
HOST = re.compile(rb"https://([a-z0-9][a-z0-9-]{0,62}\.trycloudflare\.com)(?=[ \t\r\n|]|$)")


def consultar(host, metodo, caminho, corpo=b"", assinatura=""):
    if not HOST.fullmatch(("https://" + host).encode()):
        raise ValueError("Destino fora do domínio temporário.")
    canal = http.client.HTTPSConnection(host, timeout=8)
    try:
        headers = {"Content-Type": "application/json"}
        if assinatura:
            headers["X-Hub-Signature-256"] = assinatura
        canal.request(metodo, caminho, corpo, headers)
        resposta = canal.getresponse()
        if 300 <= resposta.status < 400 or resposta.getheader("Set-Cookie") or resposta.getheader("Location"):
            raise RuntimeError("Recebemos cookie ou redirecionamento inesperado.")
        return resposta.status
    finally:
        canal.close()


def conferir_https(host, segredo, cliente=None):
    cliente = cliente or consultar
    corpo = b'{"teste":"uaitatu-https-ficticio"}'
    assinatura = "sha256=" + hmac.new(segredo, corpo, hashlib.sha256).hexdigest()
    casos = [
        ("GET", "/", b"", "", 404),
        ("GET", "/health", b"", "", 404),
        ("GET", "/api/workspace", b"", "", 404),
        ("GET", ROTA, b"", "", 405),
        ("POST", ROTA, corpo, "", 401),
        ("POST", ROTA, corpo + b" ", assinatura, 401),
        ("POST", ROTA, corpo, assinatura, 202),
    ]
    for indice, (metodo, caminho, dados, prova, esperado) in enumerate(casos, 1):
        resultado = cliente(host, metodo, caminho, dados, prova)
        if resultado != esperado:
            raise RuntimeError(f"Caso HTTPS {indice}, esperado {esperado}, recebido {resultado}.")
    print(f"{len(casos)} casos HTTPS aprovados com dados fictícios.")


def aguardar(compose):
    inicio = time.monotonic()
    limite = inicio + 90
    estado = "sem registro de conexão"
    while time.monotonic() < limite:
        logs = compose("logs", "--no-color", "tunel", capturar=True)
        destino = HOST.search(logs)
        if destino and b"Registered tunnel connection" in logs:
            host = destino[1].decode()
            # Consultar cedo demais pode deixar uma resposta negativa no cache DNS.
            if time.monotonic() - inicio < 15:
                time.sleep(2)
                continue
            try:
                status = consultar(host, "GET", ROTA)
                if status == 405:
                    return host
                if status not in (502, 503, 504, 530):
                    raise RuntimeError(f"Sondagem HTTPS inesperada, HTTP {status}.")
                estado = f"HTTP {status}"
            except ssl.SSLError:
                raise
            except socket.gaierror:
                estado = "nome temporário ainda indisponível no DNS"
            except (OSError, http.client.HTTPException):
                estado = "conexão HTTPS ainda indisponível"
        elif b"failed to request quick Tunnel" in logs or b"Error unmarshaling" in logs:
            raise RuntimeError("O provedor não concedeu um túnel temporário.")
        elif destino:
            estado = "sem conexão à rede do provedor"
        time.sleep(2)
    raise RuntimeError("Prazo do túnel esgotado, " + estado + ".")


def provar(compose, segredo):
    try:
        compose("up", "-d", "--no-deps", "tunel")
        conferir_https(aguardar(compose), segredo)
    except (OSError, http.client.HTTPException) as erro:
        raise RuntimeError(f"Falha de transporte HTTPS ({type(erro).__name__}).") from None
    finally:
        compose("stop", "-t", "3", "tunel")
