"""Prova destrutiva apenas em um projeto novo e descartável, sem portas, conta ou rede externa."""
import base64
import re
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile

from cloud_run import servicos

ROOT = Path(__file__).resolve().parents[1]


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def trial(folder):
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
    run("openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
        "-subj", "/CN=db", "-addext", "subjectAltName=DNS:db",
        "-out", folder / "db.crt", "-keyout", folder / "db.key")
    (folder / "postgres").write_text("Host=db;Database=uaitatu;Username=uaitatu_app;SSL Mode=VerifyFull;"
                                     "Root Certificate=/tls/db.crt;Password=" + (folder / "DB_PASSWORD").read_text())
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
    services["https"].pop("ports")
    for network in cfg["networks"].values():
        network["internal"] = True
    # Redes sem gateway do host, em blocos de documentação. Não consumir pools de outros projetos.
    for key, block in (("aplicacao", "192.0.2.0/28"), ("dados", "198.51.100.0/28")):
        cfg["networks"][key].update(ipam={"config": [{"subnet": block}]},
            driver_opts={"com.docker.network.bridge.gateway_mode_ipv4": "isolated"})
    for service in services.values():
        service["restart"] = "no"
    services["db"]["volumes"].extend([f"{folder / n}:/tls/{n}:ro" for n in ("db.crt", "db.key")])
    services["db"]["entrypoint"] = ["sh", "-ec", """
        cp /tls/db.key /tmp/server.key
        chmod 600 /tmp/server.key
        chown postgres /tmp/server.key
        exec docker-entrypoint.sh postgres -c ssl=on -c ssl_cert_file=/tls/db.crt -c ssl_key_file=/tmp/server.key
    """]
    manifests = servicos(**json.loads((ROOT / "ops/cloud-run.example.json").read_text()))
    files = {"postgres": "postgres", "oauth": "GITHUB_CLIENT_SECRET", "hook": "HOOK",
             "data-key": "DATA_KEY", "code-key": "CODE_KEY"}
    for name, service in manifests.items():
        site = name == "uaitatu"
        spec = service["spec"]["template"]["spec"]
        api = spec["containers"][-1]
        variables = {item["name"]: item["value"] for item in api["env"]}
        variables["K_SERVICE"] = name
        mounts = [f"{folder / 'db.crt'}:/tls/db.crt:ro"]
        for item in api["volumeMounts"]:
            if item["name"] in files:
                mounts.append(f"{folder / files[item['name']]}:{item['mountPath']}/value:ro")
        port = api["startupProbe"]["httpGet"]["port"]
        services["api" if site else "poll"] = {
            "image": project + "-back", "networks": ["dados"], "environment": variables,
            "volumes": mounts, "tmpfs": ["/ram:size=128m,mode=1777"], "depends_on": {"db": {"condition": "service_healthy"}},
            "healthcheck": {"test": ["CMD", "curl", "-fsS", f"http://127.0.0.1:{port}/health"],
                            "interval": "3s", "retries": 20}}
        if site:
            variables = {item["name"]: item["value"] for item in spec["containers"][0]["env"]}
            variables["PORT"] = str(spec["containers"][0]["ports"][0]["containerPort"])
            services["site"] = {"image": project + "-front", "network_mode": "service:api", "environment": variables,
                                "depends_on": {"api": {"condition": "service_healthy"}},
                                "healthcheck": {"test": ["CMD", "node", "-e",
                                    "fetch('http://127.0.0.1:8080/').then(r=>process.exit(r.ok?0:1))"],
                                    "interval": "3s", "retries": 20}}
    services["tests"] = {"image": project + "-tests", "networks": ["dados"], "secrets": ["app_password"],
                         "environment": {"UAITATU_TEST_DB": "isolated", "DOTNET_PROCESSOR_COUNT": "2"}}
    file = folder / "compose.json"
    file.write_text(json.dumps(cfg))

    def compose(*args, data=None, step=None):
        return run(*base, file, *args, data=data, step=step or args[0])

    def sql(query, db="uaitatu"):
        return compose("exec", "-T", "db", "psql", "-U", "postgres", "-d", db,
                       "-v", "ON_ERROR_STOP=1", "-Atc", query, step="PostgreSQL").strip()

    def probe(target, origin):
        script = (ROOT / "scripts/prova_publicacao.mjs").read_bytes()
        if target == "front":
            ca = compose("exec", "-T", "https", "cat", "/data/caddy/pki/authorities/local/root.crt")
            script = script.replace(b"CERT_FICTICIO", base64.b64encode(ca))
        compose("exec", "-T", target, "node", "--input-type=module", "-", origin,
                data=script.replace(b"SEGREDO_FICTICIO", marker.encode()), step="HTTP " + target)

    reviewed = json.loads(compose("config", "--format", "json"))
    require(all(n["internal"] and not n.get("external") for n in reviewed["networks"].values())
            and all(not s.get("ports") for s in reviewed["services"].values()), "Isolamento incompleto.")
    require(not compose("ps", "-aq").strip() and not compose("volumes", "-q").strip(), "Projeto em uso.")
    images = []
    try:
        for tag, context, target in (("tests", "back", "development"), ("back", "back", "release"),
                                     ("front", "front", "release")):
            image = project + "-" + tag
            run("docker", "build", "--target", target, "-t", image, context, step="build " + tag)
            images.append(image)
        compose("up", "--wait", "--wait-timeout", "100", "db", step="iniciar banco")
        print("PostgreSQL pronto", flush=True)
        passed = compose("run", "--rm", "--no-deps", "tests", "dotnet", "test", "--no-restore", "-m:1",
                         "--filter", "FullyQualifiedName~PostgresSerializes", step="integração .NET")
        require(b"Passed!" in passed and b"Skipped:     0" in passed, "Integração não executada.")
        print("Concorrência, rollback, retomada e pausa por cota conferidos", flush=True)
        compose("up", "--wait", "--wait-timeout", "100", "site", "poll", step="iniciar serviços de nuvem")
        probe("site", "https://uaitatu-123456789012.us-central1.run.app")
        print("Site, API lateral, OAuth, webhook e serviço separado conferidos", flush=True)
        compose("stop", "site", "api", "poll")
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
        compose("up", "--wait", "--wait-timeout", "100", "https", step="iniciar VPS")
        probe("front", "https://localhost")
        sql("ALTER DATABASE origem ALLOW_CONNECTIONS true", "postgres")
        require(before == sql(digest) == sql(digest, "origem"), "Dados divergentes.")
        require(marker.encode() not in compose("logs", "--no-color"), "Marcador nos registros.")
        print("Restauração cifrada sem acesso à origem, HTTPS na VPS e origem intacta confirmados.")
    finally:
        compose("down", "--volumes", "--timeout", "5")
        if images:
            run("docker", "image", "rm", *images)


if __name__ == "__main__":
    try:
        with tempfile.TemporaryDirectory(prefix="uaitatu-publicacao-") as tmp:
            trial(Path(tmp))
    except (OSError, subprocess.SubprocessError):
        sys.exit("Confira o Docker e os recursos descartáveis do projeto indicado.")
    except ValueError as error:
        sys.exit(str(error))
