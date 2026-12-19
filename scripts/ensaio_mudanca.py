"""Exercita o transporte local entre dois volumes Docker exclusivamente descartáveis."""
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile

from estado_servidor import ARQUIVOS, comparar, conferir

RAIZ = Path(__file__).resolve().parents[1]


def docker(*args, dados=None, tempo=90):
    resultado = subprocess.run(["docker", *args], input=dados, capture_output=True,
                               cwd=RAIZ, timeout=tempo, check=True)
    return resultado.stdout


def ensaiar(pasta):
    projeto = "uaitatu-mudanca-" + secrets.token_hex(10)
    imagem = projeto + "-back"
    print("Projeto descartável", projeto, flush=True)
    volumes = []
    docker("compose", "--env-file", "/dev/null", "-p", projeto,
           "-f", "compose.ensaio.yaml", "build", "back", tempo=900)
    try:
        for nome in ("origem", "destino"):
            volume = projeto + "-" + nome
            conferir(not docker("volume", "ls", "-q", "--filter", "name=^" + volume + "$").strip())
            docker("volume", "create", "--label", "uaitatu.ensaio=" + projeto, volume)
            volumes.append(volume)

        def executar(volume, comando, dados=None, leitura=False):
            montagem = f"type=volume,src={volume},dst=/data" + (",readonly" if leitura else "")
            return docker("run", "--rm", "-i", "--network", "none", "--read-only", "--cap-drop", "ALL",
                          "--security-opt", "no-new-privileges", "--mount", montagem,
                          "--entrypoint", "sh", imagem, "-ec", comando, dados=dados)

        def copiar_para_pasta(volume, destino):
            destino.mkdir(mode=0o700)
            for arquivo in ARQUIVOS:
                conteudo = executar(volume, f"cat /data/beta/{arquivo}", leitura=True)
                (destino / arquivo).write_bytes(conteudo)

        def instalar(volume, origem):
            # Nunca mesclar um cadastro com um diário preexistente.
            executar(volume, "umask 077; mkdir /data/beta")
            for arquivo in ARQUIVOS:
                executar(volume, f"umask 077; set -C; cat > /data/beta/{arquivo}", (origem / arquivo).read_bytes())

        origem, destino = volumes
        amostra = pasta / "amostra"
        amostra.mkdir()
        (amostra / ARQUIVOS[0]).write_bytes(b'{"Released":0,"Entries":[],"Links":[]}')
        (amostra / ARQUIVOS[1]).write_bytes(b'{"Last":7,"Links":{},"Since":"2026-01-01T00:00:00Z"}')
        instalar(origem, amostra)
        envio, retorno = pasta / "envio", pasta / "retorno"
        copiar_para_pasta(origem, envio)
        comparar(amostra, envio)
        instalar(destino, envio)
        try:
            instalar(destino, envio)
        except subprocess.CalledProcessError:
            pass
        else:
            raise ValueError("Destino reutilizado.")
        copiar_para_pasta(destino, retorno)
        comparar(envio, retorno)
        executar(destino, "test -w /data/beta && test -w /data/beta/deliveries-v1.json")
        print("Dois volumes distintos, bytes preservados, gravação permitida e reinstalação recusada.")
    finally:
        for volume in volumes:
            dono = docker("volume", "inspect", "--format", '{{index .Labels "uaitatu.ensaio"}}', volume)
            conferir(dono.decode().strip() == projeto)
            docker("volume", "rm", volume)
        docker("image", "rm", imagem)


if __name__ == "__main__":
    try:
        with tempfile.TemporaryDirectory(prefix="uaitatu-mudanca-") as local:
            ensaiar(Path(local))
    except (OSError, subprocess.SubprocessError, ValueError):
        sys.exit("Ensaio inconclusivo. Confira o Docker e a limpeza do projeto descartável indicado.")
