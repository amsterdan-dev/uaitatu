"""Produz localmente um arquivo privado para repetir a prova na arquitetura de destino."""
import hashlib
import io
from pathlib import Path
import sys
import tarfile
import tempfile

from capacidade import RAIZ, exigir

FIXOS = (
    "FORMATO.md", "compose.ensaio.yaml", "compose.candidato.yaml", "ops/candidato.conf",
    "scripts/ensaio_candidato.py", "scripts/analisar_cotas.py", "scripts/capacidade.py",
    "back/.dockerignore", "back/Dockerfile", "back/global.json", "back/UaiTatu.slnx",
    "back/Directory.Build.props", "back/Directory.Packages.props",
    "front/.dockerignore", "front/Dockerfile", "front/package.json", "front/package-lock.json",
    "front/public/formato.md", "front/tsconfig.json", "front/vite.config.ts",
)


def caminhos():
    arquivos = {RAIZ / nome for nome in FIXOS}
    for pasta, extensoes in (("back/src", (".cs", ".csproj")), ("back/tests", (".csproj",)),
                             ("front/src", (".ts", ".tsx", ".css", ".svg")), ("front/public", (".svg",))):
        for arq in (RAIZ / pasta).rglob("*"):
            partes = arq.relative_to(RAIZ).parts
            if any(p.startswith(".") or p in {"obj", "bin", "node_modules"} for p in partes):
                continue
            if arq.suffix in extensoes or (pasta.startswith("back/") and arq.name == "packages.lock.json"):
                arquivos.add(arq)
    return sorted(arquivos)


def incluir(tar, caminho):
    exigir(caminho.resolve() == caminho and caminho.is_file(), "Arquivo ausente ou link inesperado.")
    nome = caminho.relative_to(RAIZ).as_posix()
    conteudo = caminho.read_bytes()
    exigir(b"PRIVATE KEY-----" not in conteudo, "Possível chave no pacote.")
    info = tarfile.TarInfo(nome)
    info.size = len(conteudo)
    info.mode = 0o644 if nome == "ops/candidato.conf" else 0o600
    tar.addfile(info, io.BytesIO(conteudo))


def empacotar(destino):
    with tarfile.open(fileobj=destino, mode="w:gz") as tar:
        for caminho in caminhos():
            incluir(tar, caminho)


if __name__ == "__main__":
    with tempfile.NamedTemporaryFile(prefix="uaitatu-privado-", suffix=".tar.gz", delete=False) as pacote:
        try:
            empacotar(pacote)
        except BaseException:
            Path(pacote.name).unlink(missing_ok=True)
            raise
        pacote.seek(0)
        print(hashlib.sha256(pacote.read()).hexdigest(), pacote.name)
