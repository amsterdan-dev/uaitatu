"""Prova destrutiva apenas em um projeto novo e descartável, sem portas, conta ou rede externa."""
import argparse
import base64
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def simulate_railway(services, folder):
    services.pop("https")
    db, api, front = (services[key] for key in ("db", "back", "front"))
    db["volumes"] = [v for v in db["volumes"] if not v["target"].endswith("/20-iniciar.sh")]
    db["secrets"] = [s for s in db["secrets"] if s["source"] != "app_password"]
    db["networks"]["dados"] = {"aliases": ["postgres.railway.internal"]}
    api["networks"]["aplicacao"] = {"aliases": ["api.railway.internal"]}
    api.pop("secrets")
    # Make unintended writes visible even when the production service has a writable filesystem.
    api["read_only"] = False
    api["environment"] = {
        "PORT": "8391", "RAILWAY_PROJECT_ID": "ficticio", "UAITATU_ORIGIN": "https://uaitatu.example.invalid",
        "UAITATU_BETA_CAPACITY": "0", "UAITATU_GITHUB_CLIENT_ID": "cliente-dados",
        "UAITATU_CODE_CLIENT_ID": "cliente-projetos",
        "UAITATU_GITHUB_CLIENT_SECRET": (folder / "GITHUB_CLIENT_SECRET").read_text(),
        "UAITATU_DATA_PEM": (folder / "DATA_KEY").read_text(), "UAITATU_CODE_PEM": (folder / "CODE_KEY").read_text(),
        "UAITATU_WEBHOOK_SECRET": (folder / "HOOK").read_text(),
        "UAITATU_DB_HOST": "postgres.railway.internal", "UAITATU_DB_PORT": "5432",
        "UAITATU_DB_NAME": "uaitatu", "UAITATU_DB_PASSWORD": (folder / "DB_PASSWORD").read_text(),
    }
    api["healthcheck"]["test"] = ["CMD", "curl", "-fsS", "http://127.0.0.1:8391/health/live"]
    front["environment"] = {"PORT": "3491", "UAITATU_API_URL": "http://api.railway.internal:8391"}
    api["shm_size"] = 64 * 1024 * 1024
    front["healthcheck"]["test"] = [
        "CMD", "node", "-e", "fetch('http://127.0.0.1:3491/health/live').then(r=>process.exit(r.ok?0:1))"]
    services["tests"]["environment"]["UAITATU_TEST_RAILWAY"] = "1"


def trial(folder, railway=False):
    project = "uaitatu-publicacao-" + secrets.token_hex(8)
    print("Projeto descartável", project, flush=True)
    env = {k: v for k, v in os.environ.items() if not k.startswith(("COMPOSE_", "UAITATU_"))}
    env.update(UAITATU_DOMAIN="localhost", UAITATU_CODE_CLIENT_ID="cliente-projetos",
               UAITATU_GITHUB_CLIENT_ID="cliente-dados", UAITATU_BACK_IMAGE=project + "-back",
               UAITATU_FRONT_IMAGE=project + "-front")
    marker = secrets.token_hex(24)

    def run(*args, data=None, step=None):
        result = subprocess.run(args, env=env, cwd=ROOT, input=data, capture_output=True, timeout=900)
        if result.returncode and step and step.startswith("HTTP "):
            reason = re.search(rb"Error: Falha: ([a-zA-Z0-9/ ._-]+)", result.stderr)
            if reason:
                raise ValueError(reason.group(1).decode())
        require(result.returncode == 0, "Falha na etapa " + (step or args[0]) + ".")
        return result.stdout

    for name in ("DB_ADMIN", "DB_PASSWORD", "GITHUB_CLIENT_SECRET", "CODE_KEY", "DATA_KEY", "HOOK"):
        path = folder / name
        if name.endswith("_KEY"):
            run("openssl", "genrsa", "-out", path, "2048")
        else:
            path.write_text(marker if name == "HOOK" else secrets.token_hex(32))
        env["UAITATU_" + name + "_FILE"] = str(path)
    # Segredos exclusivamente fictícios em diretório temporário privado.
    for file in folder.iterdir():
        file.chmod(0o644)
    base = ["docker", "compose", "--env-file", "/dev/null", "-p", project, "-f"]
    cfg = json.loads(run(*base, "compose.vps.yaml", "config", "--format", "json"))
    services = cfg["services"]
    require(set(services) == {"back", "front", "https", "db"}, "Serviços inesperados.")
    require(all(not s.get("ports") for k, s in services.items() if k != "https"), "Exposição inesperada.")
    require(all(v["name"] == project + "_" + k and not v.get("external") and not v.get("driver_opts")
                for k, v in cfg["volumes"].items()), "Volume externo.")
    require({int(p["published"]) for p in services["https"].pop("ports")} == {80, 443},
            "Portas diferentes das reservadas ao Caddy.")
    require(cfg["networks"]["dados"]["internal"] and set(services["db"]["networks"]) == {"dados"}
            and set(services["back"]["networks"]) == {"dados", "aplicacao"}
            and all(set(services[k]["networks"]) == {"aplicacao"} and not services[k].get("secrets")
                    for k in ("front", "https")), "Isolamento do banco ou dos segredos incorreto.")
    require(services["back"]["environment"]["UAITATU_PROFILE"] == "vps", "Perfil inesperado.")
    for network in cfg["networks"].values():
        network["internal"] = True
    # Redes sem gateway do host, em blocos de documentação. Não consumir pools de outros projetos.
    for key, block in (("aplicacao", "192.0.2.0/28"), ("dados", "198.51.100.0/28")):
        cfg["networks"][key].update(ipam={"config": [{"subnet": block}]},
            driver_opts={"com.docker.network.bridge.gateway_mode_ipv4": "isolated"})
    for service in services.values():
        service["restart"] = "no"
    services["tests"] = {"image": project + "-tests", "networks": ["dados"], "secrets": ["app_password"],
                         "environment": {"UAITATU_TEST_DB": "isolated", "DOTNET_PROCESSOR_COUNT": "2"}}
    if railway:
        simulate_railway(services, folder)
    file = folder / "compose.json"
    file.write_text(json.dumps(cfg))

    def compose(*args, data=None, step=None):
        return run(*base, file, *args, data=data, step=step or args[0])

    def sql(query, db="uaitatu"):
        return compose("exec", "-T", "db", "psql", "-U", "postgres", "-d", db,
                       "-v", "ON_ERROR_STOP=1", "-Atc", query, step="PostgreSQL").strip()

    def health(mode):
        compose("exec", "-T", "front", "node", "--input-type=module", "-", mode,
                *(["--railway"] if railway else []),
                data=(ROOT / "scripts/prova_publicacao.mjs").read_bytes(), step="HTTP " + mode)

    def probe():
        compose("up", "--wait", "--wait-timeout", "100", "front" if railway else "https", step="iniciar serviços")
        script = (ROOT / "scripts/prova_publicacao.mjs").read_bytes()
        if not railway:
            ca = compose("exec", "-T", "https", "cat", "/data/caddy/pki/authorities/local/root.crt")
            script = script.replace(b"CERT_FICTICIO", base64.b64encode(ca))
        compose("exec", "-T", "front", "node", "--input-type=module", "-", *(["--railway"] if railway else []),
                data=script.replace(b"SEGREDO_FICTICIO", marker.encode()).replace(b"CODIGO_FICTICIO", marker.encode()),
                step="HTTP local")
        compose("exec", "-T", "back", "sh", "-ec", 'test ! -e "$HOME/.aspnet/DataProtection-Keys"',
                step="chaves de sessão somente em memória")

    reviewed = json.loads(compose("config", "--format", "json"))
    require(all(n["internal"] and not n.get("external") for n in reviewed["networks"].values())
            and all(not s.get("ports") for s in reviewed["services"].values()), "Isolamento incompleto.")
    require(not compose("ps", "-aq").strip() and not compose("volumes", "-q").strip(), "Projeto em uso.")
    images = []
    try:
        for tag, context, target in (("tests", "back", "development"), ("back", "back", "release"),
                                     ("front", "front", "release")):
            image = project + "-" + tag
            options = [] if railway and tag != "tests" else ["--target", target]
            run("docker", "build", *options, "-t", image, context, step="build " + tag)
            images.append(image)
        if railway:
            for option, expected in (("UAITATU_API_URL=https://outro.invalid", b"endere"),
                                     ("PORT=0", b"PORT"), ("PGPASSWORD=ficticio", b"credenciais")):
                result = subprocess.run(
                    ["docker", "run", "--rm", "--network", "none", "-e", "UAITATU_API_URL=http://api.railway.internal:8391",
                     "-e", option, project + "-front"], env=env, capture_output=True, timeout=15)
                require(result.returncode != 0 and expected in result.stderr, "Configuração indevida do front aceita.")
        compose("up", "--wait", "--wait-timeout", "100", "db", step="iniciar banco")
        if railway:
            run("openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
                "-subj", "/CN=postgres.railway.internal", "-keyout", folder / "server.key", "-out", folder / "server.crt")
            for name in ("server.key", "server.crt"):
                compose("exec", "-T", "--user", "postgres", "db", "sh", "-c",
                        f'umask 077; cat > "$PGDATA/{name}"', data=(folder / name).read_bytes())
            sql("ALTER SYSTEM SET ssl='on'")
            sql("SELECT pg_reload_conf()")
            compose("exec", "-T", "db", "psql", "-X", "-U", "postgres", "-d", "uaitatu", "-v", "ON_ERROR_STOP=1",
                    data=(ROOT / "ops/railway-role.sql").read_bytes() +
                    b"\\password uaitatu_app\n" + ((folder / "DB_PASSWORD").read_bytes() + b"\n") * 2,
                    step="papel do Railway")
            require(sql("SHOW ssl") == b"on", "TLS inativo.")
        require(sql("""SELECT name FROM public.uaitatu_state_v1
                    WHERE status='starting' AND checked_at IS NULL AND retry_at IS NULL
                      AND consecutive_limits=0 AND has_table_privilege('uaitatu_app','public.uaitatu_state_v1','SELECT')
                      AND has_table_privilege('uaitatu_app','public.uaitatu_state_v1','UPDATE')
                    ORDER BY name""") == b"admissions\ndeliveries", "Inicialização do banco incorreta.")
        print("PostgreSQL inicializado com cadastro e diário", flush=True)
        passed = compose("run", "--rm", "--no-deps", "tests", "dotnet", "test", "--no-restore", "-m:1",
                         "--filter", "FullyQualifiedName~PostgresSerializes", step="integração .NET")
        require(b"Passed!" in passed and b"Skipped:     0" in passed, "Integração não executada.")
        print("Concorrência, rollback, retomada e pausa por cota conferidos", flush=True)
        probe()
        if railway:
            require(sql("SELECT bool_and(ssl) FROM pg_stat_ssl JOIN pg_stat_activity USING(pid) "
                        "WHERE usename='uaitatu_app'") == b"t", "Conexão sem TLS.")
            sql("GRANT DELETE ON public.uaitatu_state_v1 TO uaitatu_app")
            health("--db-down")
            sql("REVOKE DELETE ON public.uaitatu_state_v1 FROM uaitatu_app")
            probe()
            print("Railway simulado, TLS no banco, permissões, portas, OAuth e webhook conferidos", flush=True)
        else:
            print("HTTPS, OAuth, API e webhook da VPS conferidos", flush=True)
        # No restart policy in this disposable project. Recovery must happen in the original processes.
        health("--health-only")
        compose("stop", "db")
        health("--db-down")
        compose("up", "--wait", "--wait-timeout", "100", "db", step="recuperar o banco")
        health("--health-only")
        compose("stop", "back")
        health("--api-down")
        print("Saúde por processo, queda e recuperação do banco e indisponibilidade da API conferidas", flush=True)
        compose("stop", "front", "back", *([] if railway else ["https"]))
        digest = "SELECT name,encode(sha256(body),'hex'),status,checked_at,retry_at,consecutive_limits FROM public.uaitatu_state_v1 ORDER BY name"
        before = sql(digest)
        require(len(before.splitlines()) == 2 and sql("SELECT status FROM public.uaitatu_state_v1 WHERE name='deliveries'") == b"limited",
                "Estado incompleto.")
        archive = compose("exec", "-T", "db", "pg_dump", "-U", "postgres", "-Fc", "--no-owner", "--no-acl",
                          "-t", "public.uaitatu_state_v1", "uaitatu")
        cert, key = folder / "backup.crt", folder / "backup.key"
        run("openssl", "req", "-x509", "-newkey", "rsa:3072", "-nodes", "-days", "1",
            "-subj", "/CN=backup", "-out", cert, "-keyout", key)
        sealed = run("openssl", "cms", "-encrypt", "-binary", "-aes-256-gcm", "-outform", "DER",
                     "-recip", cert, "-keyopt", "rsa_padding_mode:oaep", "-keyopt", "rsa_oaep_md:sha256",
                     data=archive, step="cifrar a cópia")
        del archive
        sql("ALTER DATABASE uaitatu RENAME TO origem", "postgres")
        sql("ALTER DATABASE origem ALLOW_CONNECTIONS false", "postgres")
        decrypt = ["openssl", "cms", "-decrypt", "-binary", "-inform", "DER", "-recip", cert, "-inkey", key]
        damaged = sealed[:-1] + bytes([sealed[-1] ^ 1])
        try:
            run(*decrypt, data=damaged)
        except ValueError:
            pass
        else:
            raise ValueError("Cópia alterada aceita.")
        archive = run(*decrypt, data=sealed, step="abrir a cópia íntegra")
        sql("CREATE DATABASE uaitatu", "postgres")
        compose("exec", "-T", "db", "pg_restore", "-U", "postgres", "--single-transaction", "--no-owner",
                "--no-acl", "-d", "uaitatu", data=archive)
        sql("GRANT SELECT, UPDATE ON public.uaitatu_state_v1 TO uaitatu_app")
        require(before == sql(digest), "Restauração divergente.")
        probe()
        sql("ALTER DATABASE origem ALLOW_CONNECTIONS true", "postgres")
        require(before == sql(digest) == sql(digest, "origem"), "Dados divergentes.")
        require(marker.encode() not in compose("logs", "--no-color"), "Marcador nos registros.")
        print("Restauração cifrada sem acesso à origem, serviços ativos e origem intacta confirmados.")
    finally:
        compose("down", "--volumes", "--timeout", "5")
        if images:
            run("docker", "image", "rm", *images)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--railway", action="store_true", help="Simular as imagens padrão e a rede privada do Railway")
    args = parser.parse_args()
    try:
        with tempfile.TemporaryDirectory(prefix="uaitatu-publicacao-") as tmp:
            trial(Path(tmp), args.railway)
    except (OSError, subprocess.SubprocessError):
        sys.exit("Confira o Docker e os recursos descartáveis do projeto indicado.")
    except ValueError as error:
        sys.exit(str(error))
