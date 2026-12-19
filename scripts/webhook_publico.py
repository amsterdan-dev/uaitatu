"""Ensaio opcional no laboratório público com PR obrigatório. Não usa as Apps."""
import json
import os
import subprocess
import time

from tls_local import NOME, ROTA
from verificar_escrita import Falha, caminho_repo, consultar, exigir
from verificar_pr_obrigatorio import conferir


def alterar(metodo, caminho, corpo=None):
    comando = ["gh", "api", "--hostname", "github.com", "--method", metodo, caminho]
    if corpo is not None:
        comando += ["--input", "-"]
    # O segredo segue pela entrada padrão, nunca em argumentos ou no terminal.
    resultado = subprocess.run(comando, timeout=25, capture_output=True,
                               input=json.dumps(corpo).encode() if corpo is not None else None,
                               env={k: v for k, v in os.environ.items() if k != "GH_DEBUG"})
    exigir(resultado.returncode == 0, "Falha na operação de webhook do GitHub.")
    return json.loads(resultado.stdout) if resultado.stdout.strip() else None


def esperar(caminho, evento):
    for _ in range(15):
        for item in consultar(caminho + "/deliveries"):
            if item["event"] == evento and item.get("status_code") is not None:
                exigir(item["status_code"] == 202, f"O GitHub não confirmou HTTP 202 para {evento}.")
                print(f"Entrega {evento} confirmada pelo GitHub com HTTP 202.", flush=True)
                return
        time.sleep(2)
    raise Falha(f"Prazo esgotado para confirmar {evento}.")


def remover(hooks, url, identificador):
    # Uma falha de rede durante a criação pode ocultar o ID retornado.
    for _ in range(3):
        try:
            todos = consultar(hooks)
            nossos = [h for h in todos if h.get("config", {}).get("url") == url]
            if not nossos and not any(h["id"] == identificador for h in todos):
                return
            if len(nossos) != 1 or (identificador is not None and nossos[0]["id"] != identificador):
                break
            alvo = nossos[0]["id"]
            if type(alvo) is not int or alvo < 1:
                break
            alterar("DELETE", f"{hooks}/{alvo}")
            if not any(h["id"] == alvo for h in consultar(hooks)):
                return
        except (Falha, subprocess.TimeoutExpired, OSError):
            time.sleep(2)
    raise Falha("Confira imediatamente em Settings → Webhooks a remoção da entrada criada neste ensaio.")


def provar(nome, host, segredo):
    exigir(NOME.fullmatch(host), "Rota do laboratório inválida.")
    repo = caminho_repo(nome)
    dados = consultar(repo)
    exigir(dados["visibility"] == "public" and dados["private"] is False
           and dados["full_name"] == nome and dados["owner"]["id"] == consultar("user")["id"]
           and dados["permissions"]["admin"] is True, "Use somente seu laboratório público pessoal.")
    hooks = repo + "/hooks"
    exigir(consultar(hooks) == [], "Use o laboratório sem webhooks existentes.")
    anterior = conferir(nome)
    exigir(anterior["visibilidade"] == "public" and anterior["arquivos"] == 3
           and anterior["id"] == dados["id"], "O laboratório público mudou.")
    url = "https://" + host + ROTA
    config = dict(url=url, content_type="json", insecure_ssl="0", secret=segredo.decode())
    identificador = None
    try:
        novo = alterar("POST", hooks, dict(name="web", active=True, events=["push"], config=config))
        identificador = novo["id"]
        exigir(type(identificador) is int and identificador > 0 and novo["config"]["url"] == url
               and novo["config"]["insecure_ssl"] == "0" and novo["events"] == ["push"]
               and novo["active"] is True, "Configuração inesperada do webhook.")
        caminho = f"{hooks}/{identificador}"
        esperar(caminho, "ping")
        alterar("POST", caminho + "/tests")
        esperar(caminho, "push")
    finally:
        remover(hooks, url, identificador)
    exigir(consultar(hooks) == [] and anterior == conferir(nome), "Confira o estado do laboratório após o teste.")
    print("Webhook removido. Mesmas referências, árvore e proteção de main.", flush=True)
