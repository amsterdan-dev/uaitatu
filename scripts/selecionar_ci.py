"""Escolhe provas por caminho. Nunca imprime nomes de arquivos recebidos do Git."""
import argparse
import os
import re
import subprocess

# A conferência de documentos e da publicação faz parte de todos os planos.
DOCUMENTOS = frozenset()
PYTHON = frozenset({"scripts"})
BACK = PYTHON | {"back", "integracao"}
FRONT = PYTHON | {"front", "navegador", "integracao"}
COMPLETA = FRONT | BACK
ETAPAS = {
    "scripts": "Suíte Python completa",
    "back": "Testes .NET",
    "front": "Tipagem e compilação do front",
    "navegador": "Chromium com API simulada",
    "integracao": "Chromium com API e Git locais",
}

CONTRATOS = {
    "FORMATO.md", "front/public/formato.md", "front/src/model.ts",
    "front/src/routes/health.ts", "front/src/routes/health_.live.ts", "front/src/routes/health_.ready.ts",
    "front/src/routes/api.github.events.ts", "front/src/routes/auth.github.$action.ts",
    "back/src/UaiTatu.Infrastructure/Markdown.cs",
    "back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs",
}
INFRA = {"Dockerfile", ".dockerignore", "global.json", "Directory.Build.props",
         "Directory.Packages.props", "UaiTatu.slnx", "railway.json", "railway.mjs"}
SELETOR = {"scripts/selecionar_ci.py", "scripts/test_selecionar_ci.py",
           "scripts/test_publicacao_codigo.py", "scripts/test_railway.py",
           "scripts/ensaio_publicacao.py"}


def por_arquivo(nome):
    if (nome in CONTRATOS or nome in SELETOR or nome.rsplit("/", 1)[-1] in INFRA
            or nome.startswith(("front/src/server/", "back/src/UaiTatu.Api/",
                                "back/src/UaiTatu.Core/"))):
        return COMPLETA
    if nome.endswith(".md") and ("/" not in nome or nome.startswith("docs/")):
        return DOCUMENTOS
    if nome.startswith("scripts/") and nome.endswith(".py"):
        return PYTHON
    if nome.startswith("front/"):
        return FRONT
    if nome.startswith(("back/tests/", "back/src/UaiTatu.Infrastructure/")):
        return BACK
    # Inclui .github, ops, Compose e caminhos que ainda não conhecemos.
    return COMPLETA


def selecionar(nomes):
    plano = DOCUMENTOS
    for nome in nomes:
        plano = plano | por_arquivo(nome)
    return plano


def entre_revisoes(base, ponta):
    if not all(re.fullmatch(r"[0-9a-f]{40}", sha) and sha != "0" * 40
               for sha in (base, ponta)):
        return COMPLETA, "referência ausente ou inválida"
    try:
        subprocess.run(["git", "merge-base", "--is-ancestor", base, ponta],
                       check=True, stderr=subprocess.PIPE)
        # Sem detecção de renomeações, tanto o caminho retirado quanto o novo contam.
        dados = subprocess.check_output(
            ["git", "diff", "--no-ext-diff", "--no-renames", "--name-only",
             "-z", base, ponta, "--"], stderr=subprocess.PIPE)
    except (OSError, subprocess.CalledProcessError):
        return COMPLETA, "histórico indisponível ou divergente"
    nomes = [os.fsdecode(item) for item in dados.split(b"\0") if item]
    return selecionar(nomes), f"{len(nomes)} caminhos entre {base[:8]} e {ponta[:8]}"


def no_github(env):
    evento = env.get("GITHUB_EVENT_NAME")
    if evento == "pull_request":
        # O checkout do evento é o merge proposto. A base inclui os avanços da main.
        base = env.get("BASE_PR", "")
    elif evento == "push" and env.get("GITHUB_REF") == "refs/heads/main":
        if env.get("FORCADO") == "true" or env.get("ANTES") == "0" * 40:
            return COMPLETA, "primeiro envio ou atualização forçada"
        # Um push anterior pode ter sido cancelado ou ter falhado.
        base = env.get("BASE_APROVADA", "")
    else:
        return COMPLETA, "execução manual, lançamento ou evento desconhecido"
    return entre_revisoes(base, env.get("GITHUB_SHA", ""))


def saidas(plano):
    return "\n".join(f"{nome}={str(nome in plano).lower()}" for nome in sorted(COMPLETA))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--github", action="store_true", help="usa os dados do workflow")
    parser.add_argument("arquivos", nargs="*", help="caminhos relativos à raiz para simular")
    args = parser.parse_args()
    if args.github:
        plano, motivo = no_github(os.environ)
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as destino:
            print(saidas(plano), file=destino)
    elif args.arquivos:
        plano, motivo = selecionar(args.arquivos), "simulação local"
    else:
        plano, motivo = COMPLETA, "sem caminhos informados"
    resumo = "Verificações do UaiTatu — " + motivo + "\n\n- Documentação e publicação\n"
    resumo += "".join(f"- {titulo}\n" for nome, titulo in ETAPAS.items() if nome in plano)
    print(resumo)
    if args.github and os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as destino:
            print(resumo, file=destino)


if __name__ == "__main__":
    main()
