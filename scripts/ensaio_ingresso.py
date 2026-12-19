"""Executa o contrato HTTP no loopback, com segredos descartáveis e PEMs inválidos."""
import argparse
import hashlib
import hmac
import http.client
import ipaddress
import os
from pathlib import Path
import secrets
import signal
import subprocess
import tempfile

import tunel_ficticio
import tls_local


def conferir(porta, segredo):
    rota = "/api/github/events"
    corpo = '{"teste":"ação fictícia"}'.encode()
    assinatura = "sha256=" + hmac.new(segredo, corpo, hashlib.sha256).hexdigest()
    marcador = "teste-ficticio-ingresso"
    casos = [
        ("POST", rota, corpo, assinatura, 202),
        ("POST", rota, corpo + b" ", assinatura, 401),
        ("POST", rota, corpo, "", 401),
        ("POST", rota, b"x" * (256 * 1024 + 1), assinatura, 413),
        ("GET", rota, b"", "", 405),
        ("POST", rota + "?" + marcador, corpo, assinatura, 404),
        ("POST", rota + "/", corpo, assinatura, 404),
        ("POST", "/api/github/waitlist", corpo, assinatura, 404),
        ("GET", "/api/workspace", b"", "", 404),
        ("POST", "/api/github/%65vents", corpo, assinatura, 404),
        ("POST", "/api/github/../github/events", corpo, assinatura, 404),
        ("GET", "/health", b"", "", 404),
        ("GET", "/", b"", "", 404),
    ]
    for indice, (metodo, caminho, dados, prova, esperado) in enumerate(casos, 1):
        canal = http.client.HTTPConnection("127.0.0.1", porta, timeout=10)
        try:
            cabecalhos = {"Cookie": "teste=" + marcador}
            if prova:
                cabecalhos["X-Hub-Signature-256"] = prova
            canal.request(metodo, caminho, dados, cabecalhos)
            resposta = canal.getresponse()
            if resposta.status != esperado or resposta.getheader("Cache-Control") != "no-store":
                raise RuntimeError(f"Caso {indice}, HTTP {resposta.status}. Confira o isolamento e os cabeçalhos.")
            if marcador.encode() in resposta.read() or resposta.getheader("Set-Cookie"):
                raise RuntimeError("A resposta expôs dados inesperados.")
        finally:
            canal.close()
    canal = http.client.HTTPConnection("127.0.0.1", porta, timeout=10)
    try:
        canal.putrequest("POST", rota)
        canal.putheader("Content-Length", str(len(corpo)))
        canal.putheader("X-Hub-Signature-256", assinatura)
        canal.putheader("X-Hub-Signature-256", assinatura)
        canal.endheaders(corpo)
        if canal.getresponse().status != 401:
            raise RuntimeError("Assinatura repetida não foi recusada.")
    finally:
        canal.close()
    print(f"{len(casos) + 1} casos HTTP aprovados.")
    return marcador


def redes(rede, transporte):
    faixa = ipaddress.IPv4Network(rede)
    if faixa.prefixlen != 28 or not faixa.subnet_of(ipaddress.IPv4Network("10.0.0.0/8")):
        raise ValueError("Escolha um bloco /28 livre na faixa privada 10.0.0.0/8.")
    # Reserva todo o bloco apenas para a prova. Cada rede recebe gateway e dois serviços.
    internas = dict(zip(("default", "transporte"), faixa.subnets())) if transporte else {"default": faixa}
    return "networks:\n" + "".join(
        f"  {nome}:\n    ipam:\n      config:\n        - subnet: {bloco}\n"
        for nome, bloco in internas.items())


def executar(tunel=False, *, cliente=None, repositorio=None, rede=None):
    if (tunel and cliente) or (repositorio and not cliente):
        raise ValueError("O GitHub de teste exige exclusivamente o modo TLS local.")
    raiz = Path(__file__).resolve().parents[1]
    projeto = "uaitatu-ingresso-" + secrets.token_hex(5)
    with tempfile.TemporaryDirectory(prefix="uaitatu-ingresso-") as pasta:
        env = dict(os.environ)
        for nome in list(env):
            if nome.startswith(("COMPOSE_", "UAITATU_", "TRAMA_")):
                del env[nome]
        env.update(UAITATU_GITHUB_CLIENT_ID="login-ficticio", UAITATU_CODE_CLIENT_ID="codigo-ficticio",
                   UAITATU_BETA_CAPACITY="0", UAITATU_HOOK_PORT="3082")
        segredo = secrets.token_hex(32).encode()
        for campo in ("GITHUB_CLIENT_SECRET", "DATA_KEY", "CODE_KEY", "HOOK"):
            arquivo = Path(pasta) / campo
            arquivo.write_bytes(segredo if campo == "HOOK" else b"apenas-ensaio-sem-chave")
            arquivo.chmod(0o644)  # Somente arquivos fictícios dentro do diretório privado.
            env[f"UAITATU_{campo}_FILE"] = str(arquivo)
        base = ["docker", "compose", "--env-file", os.devnull, "-p", projeto]
        for nome in ("compose", "compose.login", "compose.vinculos", "compose.automacoes", "compose.ingresso"):
            base += ["-f", nome + ".yaml"]
        if tunel or cliente:
            extra = Path(pasta) / "tunel.yaml"
            extra.write_text(tls_local.preparar(cliente, Path(pasta)) if cliente else tunel_ficticio.SERVICOS)
            base += ["-f", str(extra)]
        if rede is not None:
            personalizado = Path(pasta) / "redes.yaml"
            personalizado.write_text(redes(rede, bool(tunel or cliente)))
            base += ["-f", str(personalizado)]
        # O ensaio nunca monta credenciais pessoais nem inicia o front.
        def compose(*args, capturar=False):
            erros = subprocess.STDOUT if args[0] == "logs" else subprocess.PIPE
            return subprocess.run([*base, *args], cwd=raiz, env=env, check=True,
                                  stderr=erros if capturar else None,
                                  stdout=subprocess.PIPE if capturar else None).stdout

        compose("config", "--quiet")
        try:
            compose("up", "-d", "--build", "--wait", "back", "ingresso")
            marcador = conferir(3082, segredo)
            servicos = ["back", "ingresso"]
            if tunel:
                tunel_ficticio.provar(compose, segredo)
                servicos.append("tunel")
            if cliente:
                tls_local.provar(compose, segredo, repositorio)
                servicos.append("tls")
            logs = compose("logs", "--no-color", *servicos, capturar=True)
            if any(item in logs for item in (marcador.encode(), segredo, "fictícia".encode(), b"uaitatu-https-ficticio")):
                raise RuntimeError("Marcador de privacidade encontrado nos logs.")
            print("Sem marcadores privados nos logs da prova.")
        finally:
            compose("down", "--volumes")


if __name__ == "__main__":
    opcoes = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    modos = opcoes.add_mutually_exclusive_group()
    modos.add_argument("--tunel-ficticio", action="store_true",
                        help="Abre temporariamente a entrada de ensaio via Cloudflare usando dados inventados.")
    modos.add_argument("--tls-local", type=Path, metavar="EXECUTAVEL",
                       help="Testa OpenTunnel com certificado no contêiner descartável.")
    opcoes.add_argument("--github-publico", metavar="TITULAR/REPOSITORIO",
                        help="Cria e remove um webhook real no laboratório público, só com --tls-local.")
    opcoes.add_argument("--rede-interna", help="Bloco privado /28 livre em 10.0.0.0/8 para as redes descartáveis do ensaio.")
    args = opcoes.parse_args()
    if args.github_publico is not None and (not args.tls_local or not args.github_publico):
        opcoes.error("--github-publico exige --tls-local e um repositório de treino.")

    def interromper(*_):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, interromper)
    executar(args.tunel_ficticio, cliente=args.tls_local, repositorio=args.github_publico, rede=args.rede_interna)
