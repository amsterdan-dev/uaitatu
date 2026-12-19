"""Prova HTTPS local, com credenciais fictícias e volumes descartáveis."""
from contextlib import closing
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPSConnection, HTTPException
import json
import os
from pathlib import Path
import secrets
import ssl
import subprocess
import sys
import tempfile
import time
from urllib.parse import parse_qs, urlencode, urlsplit

from analisar_cotas import percentile
from capacidade import RAIZ, exigir

ORIGEM = "https://localhost:3443"


def validar(config, projeto, pasta):
    exigir(config["name"] == projeto and set(config["services"]) == {"https", "front", "back"},
           "Projeto inesperado.")
    volumes = config["volumes"]
    exigir(set(volumes) == {"dados", "protecao"} and all(
        v["name"] == projeto + "_" + k and not v.get("external") and not v.get("driver_opts")
        for k, v in volumes.items()), "Volume fora do ensaio.")
    exigir(set(config["secrets"]) == {"oauth", "certificate", "key"} and all(
        Path(s["file"]) == pasta / k for k, s in config["secrets"].items()), "Secret externo.")
    for nome, servico in config["services"].items():
        proxy = nome == "https"
        portas = [(p["host_ip"], str(p["published"]), p["target"]) for p in servico.get("ports", [])]
        exigir(portas == ([("127.0.0.1", "3443", 8443)] if proxy else []), "Portas inesperadas.")
        exigir(servico["read_only"] and not servico.get("network_mode") and not servico.get("privileged")
               and servico["cap_drop"] == ["ALL"] and servico["restart"] == "unless-stopped"
               and servico["cpus"] == (0.25 if proxy else 1)
               and int(servico["mem_limit"]) == (64 if proxy else 512) * 2**20,
               "Isolamento ou recursos divergentes.")
        montagens = [(v["type"], v["source"], v["target"]) for v in servico.get("volumes", [])]
        esperado = {"back": [("volume", "dados", "/data"), ("volume", "protecao", "/home/app/.aspnet")],
                    "https": [("bind", str(RAIZ / "ops/candidato.conf"), "/etc/nginx/nginx.conf")]}
        exigir(sorted(montagens) == sorted(esperado.get(nome, [])), "Montagem inesperada.")
        if not proxy:
            exigir(servico["build"]["target"] == "release", "Falta compilação de entrega.")
    ambiente = config["services"]["back"]["environment"]
    exigir(ambiente == {"TRAMA_DATA_DIR": "/data", "ASPNETCORE_ENVIRONMENT": "Production",
                        "Logging__LogLevel__Microsoft": "Warning", "UAITATU_ORIGIN": ORIGEM,
                        "UAITATU_MEASURE_READS": "1", "UAITATU_BETA_CAPACITY": "0",
                        "UAITATU_GITHUB_CLIENT_ID": "ficticio",
                        "UAITATU_GITHUB_CLIENT_SECRET_FILE": "/run/secrets/oauth"},
           "Configuração da API fora do laboratório.")


def exercitar(certificado, marcador):
    contexto = ssl.create_default_context(cafile=str(certificado))

    def pedir(caminho, status, metodo="GET", **cabecalhos):
        with closing(HTTPSConnection("localhost", 3443, context=contexto, timeout=15)) as conexao:
            conexao.request(metodo, caminho, headers=cabecalhos)
            resposta = conexao.getresponse()
            exigir(resposta.status == status, f"HTTP {resposta.status} em vez de {status}.")
            return resposta.headers, resposta.read()

    def abrir(_):
        inicio = time.monotonic()
        headers, corpo = pedir("/", 200)
        exigir(b"Entrar com GitHub" in corpo and headers["X-Frame-Options"] == "DENY",
               "Página ou proteção ausente.")
        return round((time.monotonic() - inicio) * 1000, 1)

    abrir(0)
    exigir(pedir("/formato.md", 200)[1] == (RAIZ / "FORMATO.md").read_bytes(), "Guia divergente.")
    for caminho in ("/api/session", "/health", "/api/github/events"):
        pedir(caminho, 404)
    pedir("/", 421, Host="outro.example")
    inicio = "/auth/github/start"
    negado, _ = pedir(inicio, 303, "POST", Origin="https://outro.example")
    exigir(negado["Location"] == "/?login=erro" and "Set-Cookie" not in negado, "Origem aceita.")
    headers, _ = pedir(inicio, 303, "POST", Origin=ORIGEM)
    destino = urlsplit(headers["Location"])
    parametros = parse_qs(destino.query)
    cookie = headers.get("Set-Cookie", "")
    callback = "/auth/github/callback"
    exigir(destino.scheme == "https" and destino.netloc == "github.com"
           and destino.path == "/login/oauth/authorize" and parametros.get("redirect_uri") == [ORIGEM + callback]
           and parametros.get("code_challenge_method") == ["S256"] and "code_challenge" in parametros
           and "state" in parametros and cookie.startswith("uaitatu.oauth.")
           and {"secure", "httponly", "samesite=lax"} <= set(cookie.lower().split("; "))
           and "no-store" in headers.get("Cache-Control", ""), "Fluxo OAuth incompleto.")
    # Simula recusa. Nunca segue o redirecionamento nem fornece um código para troca.
    consulta = urlencode(dict(error="access_denied", state=parametros["state"][0], probe=marcador))
    fim, _ = pedir(callback + "?" + consulta, 303, Cookie=cookie.split(";")[0])
    exigir(fim["Location"] == "/?login=erro" and "uaitatu.identity=" not in fim.get("Set-Cookie", ""),
           "A recusa não encerrou o fluxo.")
    for n in (1, 4, 8):
        with ThreadPoolExecutor(n) as pool:
            tempos = list(pool.map(abrir, range(40)))
        print(f"Concorrência {n}, 40 páginas HTTPS, p50 {percentile(tempos, 50)} ms, p95 {percentile(tempos, 95)} ms")


def executar(pasta):
    projeto = "uaitatu-https-" + secrets.token_hex(8)
    marcador = secrets.token_hex(16)
    certificado = pasta / "certificate"
    chave = pasta / "key"
    oauth = pasta / "oauth"
    oauth.write_text("ficticio-" + marcador)
    oauth.chmod(0o644)  # Somente o valor fictício, dentro do diretório privado.
    subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
                    "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost",
                    "-keyout", chave, "-out", certificado], check=True, capture_output=True)
    certificado.chmod(0o644)
    subprocess.run(["setfacl", "-m", "u:101:r", chave], check=True, capture_output=True)
    env = {k: v for k, v in os.environ.items() if not k.startswith(("UAITATU_", "COMPOSE_"))}
    env.update(UAITATU_TLS_CERT_FILE=str(certificado), UAITATU_TLS_KEY_FILE=str(chave),
               UAITATU_GITHUB_CLIENT_SECRET_FILE=str(oauth), UAITATU_GITHUB_CLIENT_ID="ficticio")
    compose = ["docker", "compose", "--env-file", "/dev/null", "-p", projeto,
               "-f", "compose.ensaio.yaml", "-f", "compose.candidato.yaml"]

    def rodar(*args):
        resultado = subprocess.run([*compose, *args], cwd=RAIZ, env=env, capture_output=True, timeout=600)
        exigir(resultado.returncode == 0, f"Falha no Compose durante {args[0]} do projeto {projeto}.")
        return resultado.stdout

    validar(json.loads(rodar("config", "--format", "json")), projeto, pasta)
    exigir(not rodar("ps", "-aq").strip() and not rodar("volumes", "-q").strip(), "Projeto já existe.")
    print("Projeto descartável", projeto, flush=True)
    try:
        rodar("up", "--build", "--wait", "--wait-timeout", "100")
        exercitar(certificado, marcador)
        for servico in ("back", "front", "https"):
            pico, limite, mortes = rodar("exec", "-T", servico, "sh", "-ec",
                "cd /sys/fs/cgroup && cat memory.peak memory.max && awk '/^oom_kill /{print $2}' memory.events").split()
            teto = 64 if servico == "https" else 512
            exigir(int(limite) == teto * 2**20 and int(mortes) == 0, "Limite ou memória insuficiente.")
            print(f"{servico} pico {int(pico) / 2**20:.1f} de {teto} MiB")
        arquivos = ["/data/beta/prova", "/home/app/.aspnet/prova"]
        rodar("exec", "-T", "back", "sh", "-ec", "mkdir -p /data/beta && printf %s " + marcador
              + " | tee " + " ".join(arquivos))
        exigir(marcador.encode() not in rodar("logs", "--no-color"), "Marcador nos logs.")
        rodar("up", "--force-recreate", "--no-build", "--wait", "--wait-timeout", "100")
        exigir(rodar("exec", "-T", "back", "cat", *arquivos) == (marcador * 2).encode(),
               "Falha na persistência dos volumes.")
        with closing(HTTPSConnection("localhost", 3443, context=ssl.create_default_context(cafile=str(certificado)),
                             timeout=15)) as conexao:
            conexao.request("GET", "/")
            exigir(conexao.getresponse().status == 200, "Falha após recriação.")
        print("TLS, guia, bloqueios, OAuth fictício, privacidade e recriação conferidos.")
    finally:
        rodar("down", "--volumes", "--rmi", "local")


if __name__ == "__main__":
    try:
        with tempfile.TemporaryDirectory(prefix="uaitatu-https-") as local:
            executar(Path(local))
    except (HTTPException, OSError, subprocess.SubprocessError, KeyError, TypeError):
        sys.exit("Confira Docker local, OpenSSL, ACLs, porta 3443 e o certificado.")
    except ValueError as erro:
        sys.exit(str(erro))
