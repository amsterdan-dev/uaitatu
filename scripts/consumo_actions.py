"""Estima minutos de máquina do UaiTatu. Executar localmente, com gh autenticado."""
from datetime import datetime, timezone
import json
import math
import subprocess
import sys

META = 250
API = "repos/caranguejo-mg/uaitatu/actions/"


def consultar(caminho):
    # --paginate segue as páginas do próprio GitHub. Nunca solicita logs ou faturamento.
    resposta = subprocess.check_output(["gh", "api", "--paginate", "--slurp", API + caminho],
                                       stderr=subprocess.PIPE)
    return json.loads(resposta)


def listar(caminho, campo, api):
    paginas = api(caminho)
    itens = {item["id"]: item for pagina in paginas for item in pagina[campo]}
    if len(itens) != paginas[0]["total_count"]:
        raise ValueError("listagem incompleta")
    return itens.values()


def medir(inicio, api=consultar):
    execucoes = listar(f"runs?created=%3E%3D{inicio}&per_page=100", "workflow_runs", api)
    minutos = pendentes = 0
    for execucao in execucoes:
        # Inclui trabalhos de tentativas anteriores e de execuções com falha.
        caminho = f"runs/{int(execucao['id'])}/jobs?filter=all&per_page=100"
        for job in listar(caminho, "jobs", api):
            if not job["started_at"] or not job["completed_at"]:
                pendentes += 1
                continue
            if job["conclusion"] == "skipped":
                continue
            inicio_job, fim = (datetime.fromisoformat(job[c].replace("Z", "+00:00"))
                               for c in ("started_at", "completed_at"))
            if fim < inicio_job:
                raise ValueError("horários inconsistentes")
            minutos += math.ceil((fim - inicio_job).total_seconds() / 60)
    return len(execucoes), minutos, pendentes


def aviso(minutos):
    if minutos >= META:
        return "Meta atingida. Confira a franquia da conta e priorize as provas locais."
    if minutos >= META * 0.8:
        return "Atenção, pelo menos 80% da meta. Agrupe os próximos envios."
    return "Dentro da meta de planejamento."


def main():
    inicio = datetime.now(timezone.utc).date().replace(day=1).isoformat()
    try:
        quantidade, minutos, pendentes = medir(inicio)
    except (OSError, subprocess.CalledProcessError, ValueError, TypeError, KeyError, IndexError):
        sys.exit("Não foi possível conferir os dados. Verifique o gh, as permissões e a paginação.")
    print(f"{quantidade} execuções criadas desde {inicio} (UTC).")
    print(f"{minutos} de {META} minutos estimados. Trabalhos sem duração final: {pendentes}.")
    print(aviso(minutos))
    print("A estimativa inclui execuções públicas gratuitas. Consulte a cobrança no painel do GitHub.")


if __name__ == "__main__":
    main()
