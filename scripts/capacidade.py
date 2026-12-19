"""Mede somente a composição compilada local em um projeto novo, sem portas e sem Apps."""
import hashlib
import json
from pathlib import Path
import re
import secrets
import subprocess
import sys

RAIZ = Path(__file__).resolve().parents[1]


def exigir(condicao, mensagem):
    if not condicao:
        raise ValueError(mensagem)


def validar(config, projeto):
    exigir(config["name"] == projeto and set(config["services"]) == {"back", "front"},
           "Composição ou nome inesperado.")
    redes = config["networks"]
    exigir(set(redes) == {"default"} and redes["default"].get("internal") is True
           and redes["default"]["name"] == projeto + "_default" and not redes["default"].get("external"), "A rede deve ser interna.")
    volumes = config["volumes"]
    exigir(set(volumes) == {"dados", "protecao"} and all(
        v["name"] == projeto + "_" + k and not v.get("external") and not v.get("driver_opts")
        for k, v in volumes.items()), "Volume fora do ensaio.")
    for nome, servico in config["services"].items():
        exigir(servico["build"]["target"] == "release" and not servico.get("ports")
               and not servico.get("secrets") and not servico.get("network_mode")
               and set(servico["networks"]) == {"default"} and servico.get("read_only") is True
               and not servico.get("privileged"), "Serviço fora do isolamento.")
        exigir(servico["cpus"] == 1 and int(servico["mem_limit"]) == 512 * 2**20
               and servico["pids_limit"] == 128, "Limites de recursos divergentes.")
        montagens = sorted((v["type"], v["source"], v["target"]) for v in servico.get("volumes", []))
        esperado = [("volume", "dados", "/data"), ("volume", "protecao", "/home/app/.aspnet")]
        exigir(montagens == (esperado if nome == "back" else []), "Montagem inesperada.")
        ambiente = {"TRAMA_DATA_DIR": "/data", "ASPNETCORE_ENVIRONMENT": "Production",
                    "Logging__LogLevel__Microsoft": "Warning"} if nome == "back" else {"UAITATU_API_URL": "http://back:8080"}
        exigir(servico["environment"] == ambiente, "Variável inesperada na composição.")


def executar():
    projeto = "uaitatu-carga-" + secrets.token_hex(8)
    compose = ["docker", "compose", "--env-file", "/dev/null", "-p", projeto,
               "-f", "compose.ensaio.yaml", "-f", "compose.capacidade.yaml"]

    def rodar(*args, entrada=None, tempo=240):
        resultado = subprocess.run([*compose, *args], cwd=RAIZ, input=entrada, capture_output=True, timeout=tempo)
        exigir(resultado.returncode == 0, "Falha no Compose durante " + args[0] + ". Confira a saúde e as versões.")
        return resultado.stdout

    def back(comando):
        return rodar("exec", "-T", "back", "sh", "-ec", comando).decode().strip()

    def node(arquivo, *args):
        return json.loads(rodar("exec", "-T", "front", "node", "--input-type=module", "-", *args,
                               entrada=(RAIZ / "scripts" / arquivo).read_bytes()))

    def ponta():
        valor = back("git --git-dir=/data/repo.git rev-parse HEAD")
        exigir(re.fullmatch("[a-f0-9]{40}", valor), "Revisão inválida.")
        return valor

    def recursos():
        # O pico é cumulativo durante a vida do cgroup, não por requisição.
        pico, uso, eventos = back("""cd /sys/fs/cgroup
test "$(cat memory.max)" = 536870912
test "$(cat pids.max)" = 128
awk '$1 != $2 {exit 1}' cpu.max
cat memory.peak
awk '/^usage_usec /{print $2}' cpu.stat
awk '/^oom_kill /{print $2}' memory.events""").split()
        exigir(int(eventos) == 0, "Processo encerrado por falta de memória.")
        return int(pico), int(uso)

    def lote(clientes, revisao, fase):
        _, inicio = recursos()
        r = node("carga_local.mjs", "ler", revisao, str(clientes))
        pico, fim = recursos()
        exigir(r["cartoes"] == (10 if fase == "base" else 100), "Quantidade de cartões divergente.")
        exigir(r["leituras"] == clientes * 10 and ponta() == revisao, "Lote ou ponta divergente.")
        resumo = r.pop("digest")
        print(json.dumps(dict(fase=fase, **r, cpu_api_ms=round((fim - inicio) / 1000),
                              pico_api_mib=round(pico / 2**20, 1))), flush=True)
        return resumo

    validar(json.loads(rodar("config", "--format", "json")), projeto)
    exigir(not rodar("ps", "-aq").strip() and not rodar("volumes", "-q").strip(), "Projeto já existente.")
    print("Projeto descartável", projeto, flush=True)
    try:
        rodar("up", "--build", "--wait", "-d", tempo=900)
        guia = hashlib.sha256((RAIZ / "FORMATO.md").read_bytes()).hexdigest()
        node("ensaio_local.mjs", guia)
        inicio = ponta()
        lote(8, inicio, "base")
        carga = node("carga_local.mjs", "ampliar", inicio, "1")
        marcador = carga.pop("marker").encode()
        atual = ponta()
        exigir(inicio != atual and back(f"git --git-dir=/data/repo.git rev-list --count {inicio}..{atual}") == "90",
               "A ampliação deveria gerar exatamente 90 commits.")
        print(json.dumps(carga), flush=True)
        resumo = lote(1, atual, "ampliado")
        for clientes in [4, 8, 16]:
            exigir(lote(clientes, atual, "ampliado") == resumo, "Conteúdo divergente entre lotes.")
        exigir(marcador not in rodar("logs", "--no-color"), "Marcador fictício nos logs. Suspenda o ensaio.")
        rodar("restart")
        rodar("up", "--wait", "--no-build", "-d")
        exigir(ponta() == atual, "A revisão mudou após o reinício.")
        exigir(lote(8, atual, "reinicio") == resumo, "Conteúdo divergente após reiniciar.")
        back("git --git-dir=/data/repo.git fsck --full")
        exigir(marcador not in rodar("logs", "--no-color"), "Marcador fictício nos logs após reiniciar.")
        print("Integridade, reinício e ausência do marcador nos logs confirmados.")
    finally:
        rodar("down", "--volumes")


if __name__ == "__main__":
    try:
        executar()
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError) as erro:
        sys.exit(str(erro) if type(erro) is ValueError else "Ensaio inconclusivo. Confira Docker Compose e cgroup v2.")
