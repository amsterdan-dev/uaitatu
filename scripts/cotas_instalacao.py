"""Sonda opcional de franquias de uma instalação autorizada. Nunca imprime tokens."""
from base64 import urlsafe_b64encode
from contextlib import closing
from http.client import HTTPSConnection, HTTPException
import json
from pathlib import Path
import re
import subprocess
import sys
import time

from analisar_cotas import check, natural


def encode(value):
    return urlsafe_b64encode(value).rstrip(b"=")


def sign(app, key):
    now = int(time.time())
    claims = dict(iat=now-60, exp=now+240, iss=app)
    content = encode(b'{"alg":"RS256","typ":"JWT"}') + b"." + encode(json.dumps(claims).encode())
    signature = subprocess.run(["openssl", "dgst", "-sha256", "-sign", key, "-passin", "pass:"],
                               input=content, capture_output=True, timeout=10, check=True).stdout
    return (content + b"." + encode(signature)).decode("ascii")


def request(token, path, method="GET", payload=None):
    headers = {"Authorization": "Bearer " + token, "User-Agent": "UaiTatu",
               "Accept": "application/vnd.github+json", "Content-Type": "application/json"}
    with closing(HTTPSConnection("api.github.com", timeout=15)) as connection:
        connection.request(method, path, json.dumps(payload) if payload else None, headers)
        response = connection.getresponse()
        check(response.status == {"GET": 200, "POST": 201, "DELETE": 204}[method])
        if method != "DELETE":
            return json.loads(response.read())


def probe(jwt, app, repo, repo_id, send=request):
    check(re.fullmatch(r"[a-zA-Z0-9-]+/[a-zA-Z0-9_.-]+", repo) and repo.split("/")[1] not in (".", ".."))
    check(type(repo_id) is int and repo_id > 0)
    installation = send(jwt, "/repos/" + repo + "/installation")
    identifier = installation["id"]
    check(type(identifier) is int and identifier > 0 and installation["app_id"] == app
          and installation["repository_selection"] == "selected" and installation["suspended_at"] is None)
    scope = {"repository_ids": [repo_id], "permissions": {"metadata": "read"}}
    issued = send(jwt, f"/app/installations/{identifier}/access_tokens", "POST", scope)
    token = issued["token"]
    try:
        check(issued["permissions"] == scope["permissions"])
        repos = issued["repositories"]
        check(len(repos) == 1 and repos[0]["id"] == repo_id and repos[0]["private"] is True
              and repos[0]["full_name"] == repo)
        limits = send(token, "/rate_limit")["resources"]
        result = {}
        for kind in ("core", "graphql"):
            budget = limits[kind]
            left, limit = budget["remaining"], budget["limit"]
            check(natural(left) and natural(limit) and left <= limit and limit > 0)
            result[kind] = dict(limit=limit, remaining=left)
        return result
    finally:
        try:
            send(token, "/installation/token", "DELETE")
        except Exception as error:
            raise RuntimeError("Revogação não confirmada. Aguarde a expiração antes de repetir.") from error


def main():
    if len(sys.argv) != 5:
        sys.exit("Uso: python3 -B scripts/cotas_instalacao.py ID_APP CAMINHO_PEM DONO/REPO ID_REPO")
    try:
        app = int(sys.argv[1])
        key = Path(sys.argv[2]).resolve(strict=True)
        check(app > 0 and key.is_file() and not key.is_relative_to(Path(__file__).resolve().parents[1]))
        print(json.dumps(probe(sign(app, key), app, sys.argv[3], int(sys.argv[4]))))
    except RuntimeError:
        sys.exit("Revogação não confirmada. Aguarde a expiração antes de repetir.")
    except (OSError, ValueError, TypeError, LookupError, HTTPException, subprocess.SubprocessError):
        sys.exit("Sonda interrompida. Confira instalação selecionada, escopo e disponibilidade.")


if __name__ == "__main__":
    main()
