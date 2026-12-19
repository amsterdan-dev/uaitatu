"""Renderiza dois serviços v1 sem autenticar, enviar código ou criar recursos."""
import argparse
import json
from pathlib import Path
import re

SEGREDOS = {
    "postgres": "UAITATU_POSTGRES_FILE",
    "data-key": "UAITATU_DATA_KEY",
    "code-key": "UAITATU_CODE_KEY",
    "oauth": "UAITATU_GITHUB_CLIENT_SECRET_FILE",
    "hook": "UAITATU_WEBHOOK_SECRET_FILE",
}


def validar(valor, expressao):
    if not isinstance(valor, str) or not re.fullmatch(expressao, valor):
        raise ValueError("Confira os identificadores e os digests, sem inserir credenciais.")


def ambiente(pares):
    return [{"name": nome, "value": valor} for nome, valor in pares.items()]


def servicos(projeto, numero, regiao, front, back, dados, codigo, versoes, vagas=0, origem=None):
    validar(projeto, r"[a-z][a-z0-9-]{4,28}[a-z0-9]")
    validar(numero, r"[1-9][0-9]{4,19}")
    validar(regiao, r"[a-z]+-[a-z]+[0-9]+")
    for identificador in (dados, codigo):
        validar(identificador, r"[a-zA-Z0-9_-]{4,64}")
    if dados == codigo or type(vagas) is not int or vagas < 0 or vagas > 2147483647:
        raise ValueError("Confira as duas Apps e o teto acumulado de vagas.")
    for imagem in (front, back):
        validar(imagem, re.escape(f"{regiao}-docker.pkg.dev/{projeto}/") + r"[a-z0-9-]+/[a-z0-9-]+@sha256:[0-9a-f]{64}")
    if front == back or set(versoes) != set(SEGREDOS):
        raise ValueError("Confira as imagens e as versões dos cinco segredos.")
    for versao in versoes.values():
        validar(versao, r"[1-9][0-9]*")
    origem = origem or f"https://uaitatu-{numero}.{regiao}.run.app"
    validar(origem, r"https://(?:[a-z0-9][a-z0-9-]*\.)+[a-z0-9-]+")
    resultado = {}
    for site in (True, False):
        nome = "uaitatu" if site else "uaitatu-poll"
        porta = 8081 if site else 8080
        variaveis = {
            "UAITATU_PROFILE": "cloud-web" if site else "cloud-poll",
            "UAITATU_ORIGIN": origem, "ASPNETCORE_HTTP_PORTS": str(porta),
            "ASPNETCORE_ENVIRONMENT": "Production", "Logging__LogLevel__Microsoft": "Warning",
            "UAITATU_GITHUB_CLIENT_ID": dados, "UAITATU_CODE_CLIENT_ID": codigo,
            "UAITATU_BETA_CAPACITY": str(vagas if site else 0),
        }
        volumes, montagens = [], []
        for chave, variavel in SEGREDOS.items():
            if not site and chave in ("hook", "oauth"):
                continue
            raiz = "/secrets/" + chave
            variaveis[variavel] = raiz + "/value"
            volumes.append({"name": chave, "secret": {"secretName": "uaitatu-" + chave,
                            "items": [{"key": versoes[chave], "path": "value"}]}})
            montagens.append({"name": chave, "mountPath": raiz})
        anotacoes = {"autoscaling.knative.dev/minScale": "0", "autoscaling.knative.dev/maxScale": "1",
                     "run.googleapis.com/execution-environment": "gen2", "run.googleapis.com/cpu-throttling": "true"}
        if site:
            variaveis["TRAMA_SECURE_COOKIE"] = "true"
        api = {"name": "api", "image": back, "env": ambiente(variaveis), "volumeMounts": montagens,
               "resources": {"limits": {"cpu": "1", "memory": "1Gi"}},
               "startupProbe": {"httpGet": {"path": "/health", "port": porta},
                                "periodSeconds": 3, "timeoutSeconds": 2, "failureThreshold": 30}}
        containers = [api]
        if site:
            volumes.append({"name": "ram", "emptyDir": {"medium": "Memory", "sizeLimit": "128Mi"}})
            montagens.append({"name": "ram", "mountPath": "/ram"})
            anotacoes["run.googleapis.com/container-dependencies"] = '{"front":["api"]}'
            anotacoes["run.googleapis.com/sessionAffinity"] = "true"
            containers.insert(0, {"name": "front", "image": front, "ports": [{"containerPort": 8080}],
                                  "resources": {"limits": {"cpu": "1", "memory": "512Mi"}},
                                  "env": ambiente({"UAITATU_API_URL": "http://127.0.0.1:8081",
                                                    "UAITATU_EVENTS": "1", "HOST": "0.0.0.0"})})
        else:
            api["ports"] = [{"containerPort": porta}]
        resultado[nome] = {
            "apiVersion": "serving.knative.dev/v1", "kind": "Service",
            "metadata": {"name": nome, "annotations": {"run.googleapis.com/ingress": "all" if site else "internal",
                                                       "run.googleapis.com/invoker-iam-disabled": "false",
                                                       "run.googleapis.com/maxScale": "1"}},
            "spec": {"template": {"metadata": {"annotations": anotacoes},
                                  "spec": {"serviceAccountName": f"{nome}@{projeto}.iam.gserviceaccount.com",
                                           "timeoutSeconds": 120, "containerConcurrency": 8 if site else 1,
                                           "containers": containers, "volumes": volumes}},
                     "traffic": [{"latestRevision": True, "percent": 100}]}}
    return resultado


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path)
    parser.add_argument("saida", type=Path)
    args = parser.parse_args()
    try:
        manifests = servicos(**json.loads(args.config.read_text()))
        args.saida.mkdir(mode=0o700)
        for name, service in manifests.items():
            (args.saida / (name + ".yaml")).write_text(json.dumps(service, indent=2) + "\n")
    except (OSError, ValueError, TypeError, KeyError):
        parser.error("Confira configuração, imagens por digest e pasta de saída nova.")
