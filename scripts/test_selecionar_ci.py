"""Matriz do Actions, incluindo histórico Git descartável e eventos sem rede."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from unittest import TestCase

import selecionar_ci as ci

ROOT = Path(__file__).resolve().parents[1]
TODOS = {"scripts", "back", "front", "navegador", "integracao"}
INTERFACE = {"scripts", "front", "navegador", "integracao"}
SERVIDOR = {"scripts", "back", "integracao"}


class Selecao(TestCase):
    def test_documentos_e_scripts(self):
        self.assertEqual(set(ci.ETAPAS), TODOS)
        self.assertEqual(ci.selecionar(["docs/curso/40.md", "README.md"]), set())
        self.assertEqual(ci.selecionar(["BETA.md", "scripts/estado_servidor.py"]), {"scripts"})

    def test_interface_inclui_identidade_e_git(self):
        for nome in ["front/src/style.css", "front/public/uaitatu.svg", "front/tests/browser/kanban.test.mjs",
                     "front/src/routes/index.tsx", "front/package-lock.json"]:
            with self.subTest(nome=nome):
                self.assertEqual(ci.selecionar([nome]), INTERFACE)

    def test_servidor_inclui_integracao(self):
        self.assertEqual(ci.selecionar(["back/src/UaiTatu.Infrastructure/DeliveryStore.cs"]), SERVIDOR)
        self.assertEqual(ci.selecionar(["back/tests/UaiTatu.Tests/ApiTests.cs"]), SERVIDOR)

    def test_uniao_independe_da_ordem(self):
        nomes = ["back/tests/teste.cs", "front/src/style.css", "README.md"]
        self.assertEqual(ci.selecionar(nomes), TODOS)
        self.assertEqual(ci.selecionar(reversed(nomes)), TODOS)

    def test_contratos_infra_seletor_e_desconhecidos_sao_completos(self):
        for nome in ["front/src/model.ts", "front/src/server/functions.ts", "front/src/routes/api.github.events.ts",
                     "back/src/UaiTatu.Core/Model.cs", "back/src/UaiTatu.Api/WorkspaceEndpoints.cs",
                     "back/src/UaiTatu.Infrastructure/WorkspaceFiles.cs", "FORMATO.md", "front/public/formato.md",
                     "front/Dockerfile", "back/Dockerfile", "front/tests/browser/Dockerfile", "back/.dockerignore",
                     "front/railway.mjs", "front/railway.json", "back/railway.json", "ops/railway-role.sql",
                     "scripts/test_railway.py", "scripts/ensaio_publicacao.py", "front/src/routes/health.ts",
                     "front/src/routes/health_.live.ts", "front/src/routes/health_.ready.ts", "front/src/server/health.ts",
                     "compose.ui.yaml", "docker-bake.hcl", "ops/Caddyfile", ".github/workflows/verificar.yml", "scripts/selecionar_ci.py",
                     "scripts/test_selecionar_ci.py", "outra/pasta.md", "desconhecido", "docs/exemplo.sh"]:
            with self.subTest(nome=nome):
                self.assertEqual(ci.selecionar(["README.md", nome]), TODOS)

    def test_manual_tag_evento_novo_e_base_invalida(self):
        for evento in [{"GITHUB_EVENT_NAME": "workflow_dispatch"}, {"GITHUB_REF": "refs/tags/v1.0.0"},
                       {"GITHUB_EVENT_NAME": "outro"}, {"BASE_APROVADA": ""}, {"BASE_APROVADA": "--help"},
                       {"ANTES": "0" * 40}, {"FORCADO": "true"}, {"GITHUB_EVENT_NAME": "pull_request"}]:
            with self.subTest(evento=evento):
                env = dict(GITHUB_EVENT_NAME="push", GITHUB_REF="refs/heads/main",
                           BASE_APROVADA="1" * 40, GITHUB_SHA="2" * 40)
                plano, motivo = ci.no_github(env | evento)
                self.assertEqual(plano, TODOS)
                self.assertNotIn("histórico indisponível", motivo)

    def test_workflow_preserva_etapas_e_cancelamento_por_evento(self):
        texto = (ROOT / ".github/workflows/verificar.yml").read_text()
        self.assertIn("workflow_dispatch:", texto)
        self.assertIn("tags: ['v*']", texto)
        self.assertIn("fetch-depth: 0", texto)
        self.assertIn("event=push&status=success", texto)
        self.assertIn("github.event.pull_request.base.sha", texto)
        self.assertIn("github.event_name }}-${{ github.ref", texto)
        self.assertIn("cancel-in-progress: true", texto)
        self.assertNotIn("paths-ignore:", texto)
        for chave, comando in {"scripts": "unittest discover", "back": "dotnet test",
                               "front": "npm run check", "navegador": "run --rm --no-deps ui",
                               "integracao": "--exit-code-from ui"}.items():
            with self.subTest(chave=chave):
                etapa = next(e for e in texto.split("- name:") if comando in e)
                self.assertIn(f"if: steps.plano.outputs.{chave} != 'false'", etapa)
        self.assertIn("--no-build --pull never", texto)
        self.assertIn("files: docker-bake.hcl", texto)
        self.assertIn("unittest test_documentacao test_publicacao_codigo", texto)
        self.assertIn("always() && steps.quadros.outcome != 'skipped'", texto)


    def test_compilacao_unica_e_cache_sem_resultados_de_testes(self):
        workflow = (ROOT / ".github/workflows/verificar.yml").read_text()
        front = (ROOT / "front/Dockerfile").read_text()
        bake = (ROOT / "docker-bake.hcl").read_text()
        self.assertEqual(1, front.count("npm run build"))
        self.assertIn("COPY --from=publish /web/.output ./.output", front)
        self.assertIn("target: browser", (ROOT / "compose.ui.yaml").read_text())
        self.assertNotIn("npm run build", workflow)
        self.assertNotIn("docker build ", workflow)
        self.assertIn("github.event_name == 'push' && github.ref == 'refs/heads/main' && 'write'", workflow)
        self.assertIn("inputs.sem_cache && 'off'", workflow)
        self.assertEqual(2, bake.count('cache-to = CACHE_CI == "write"'))
        for stage in ("audit", "publish"):
            self.assertIn(f'no-cache-filter = ["{stage}"]', bake)
        self.assertIn("dotnet restore --locked-mode --force --no-http-cache", (ROOT / "back/Dockerfile").read_text())

    def test_planos_que_precisam_de_imagens_incluem_integracao(self):
        for plano in [ci.BACK, ci.FRONT, ci.COMPLETA]:
            self.assertIn("integracao", plano)
        etapas = (ROOT / ".github/workflows/verificar.yml").read_text().split("- name:")
        for acao in ("docker/setup-buildx-action@", "docker/bake-action@"):
            self.assertIn("if: steps.plano.outputs.integracao != 'false'", next(e for e in etapas if acao in e))


class Historico(TestCase):
    def setUp(self):
        pasta = tempfile.TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.raiz = Path(pasta.name)
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.name", "Teste")
        self.git("config", "user.email", "teste@example.invalid")
        self.git("config", "commit.gpgsign", "false")
        self.base = self.gravar("README.md")

    def git(self, *args):
        return subprocess.check_output(["git", *args], cwd=self.raiz, text=True).strip()

    def gravar(self, nome):
        caminho = self.raiz / nome
        caminho.parent.mkdir(exist_ok=True, parents=True)
        caminho.write_text("exemplo")
        self.git("add", "-A")
        self.git("commit", "-qm", "revisão")
        return self.git("rev-parse", "HEAD")

    def executar(self, esperado, **evento):
        env = dict(os.environ, GITHUB_EVENT_NAME="push", GITHUB_REF="refs/heads/main",
                   GITHUB_SHA=self.git("rev-parse", "HEAD"), BASE_APROVADA=self.base,
                   FORCADO="false", ANTES=self.base, GITHUB_OUTPUT=str(self.raiz / "resultado"),
                   GITHUB_STEP_SUMMARY=str(self.raiz / "resumo"))
        subprocess.run([sys.executable, "-B", ROOT / "scripts/selecionar_ci.py", "--github"],
                       cwd=self.raiz, env=env | evento, check=True, capture_output=True)
        linhas = (self.raiz / "resultado").read_text().splitlines()
        self.assertEqual(linhas, [f"{s}={str(s in esperado).lower()}" for s in sorted(TODOS)])
        return (self.raiz / "resumo").read_text()

    def test_envio_posterior_a_cancelamento_considera_a_primeira_mudanca(self):
        antes = self.gravar("front/src/style.css")
        self.gravar("docs/aula.md")
        self.executar(INTERFACE, ANTES=antes)

    def test_renomeacao_para_documento_cobre_a_origem_e_nao_publica_nomes(self):
        self.base = self.gravar("back/tests/antigo.cs")
        self.git("mv", "back/tests/antigo.cs", "nome com espaço\nback=false.md")
        self.gravar("docs/aula.md")
        self.assertNotIn("back=false", self.executar(SERVIDOR))

    def test_pr_cumulativo_usa_base_da_main_e_merge_proposto(self):
        self.git("switch", "-qc", "ramo")
        self.gravar("front/src/style.css")
        self.gravar("docs/aula.md")
        self.git("switch", "-q", "main")
        base_pr = self.gravar("back/tests/ja-integrado.cs")
        self.git("merge", "-q", "--no-ff", "--no-edit", "ramo")
        self.executar(INTERFACE, GITHUB_EVENT_NAME="pull_request", BASE_PR=base_pr)

    def test_sem_ancestral_seguro_roda_tudo(self):
        divergente = self.gravar("docs/a.md")
        self.git("switch", "-qc", "outra", self.base)
        self.gravar("docs/b.md")
        self.executar(TODOS, BASE_APROVADA=divergente)

    def test_so_documentacao(self):
        self.gravar("docs/a.md")
        resumo = self.executar(set())
        self.assertIn("Documentação e publicação", resumo)
        self.assertNotIn("Chromium", resumo)

    def test_remocao_de_contrato_exige_tudo(self):
        self.base = self.gravar("front/src/model.ts")
        self.git("rm", "-q", "front/src/model.ts")
        self.gravar("docs/alteracao.md")
        self.executar(TODOS)

    def test_objeto_inexistente_exige_tudo(self):
        self.gravar("docs/a.md")
        self.executar(TODOS, BASE_APROVADA="a" * 40)
