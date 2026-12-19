"""Laboratório fictício sem GitHub, navegador ou Docker."""
import json
from unittest import TestCase
from unittest.mock import patch

import verificar_eventos as prova
from verificar_escrita import Falha

RAIZ = "quadros/ensaio-de-eventos/"
INTRO = "Ensaio do fluxo de revisão.\n\nUaiTatu FIN-1 FIN-2\n"
LINHA = "- [{0}] UaiTatu — Encerrar FIN-{1} ao fazer merge <!-- uaitatu:{2} -->"


def item(numero, marcado=False):
    return LINHA.format("x" if marcado else " ", numero, str(numero) * 32)


def pr(texto):
    return dict(head=dict(repo=dict(id=8), ref="fix/FIN-1-ensaio"),
                base=dict(repo=dict(id=8), ref="main"), draft=False, merged=False, state="open", body=texto)


def arquivo(n, ordem, pessoa=""):
    return f'---\nid: "t{n}"\norder: {ordem}\nassignee: "{pessoa}"\n---\nTexto {n}'


def inicial():
    return {
        "quadros/workspace.json": json.dumps(
            dict(prefix="FIN", lastNumber=3, numbers={f"ensaio-de-eventos/t{i}": i for i in (1, 2, 3)})),
        "README.md": "Preservar",
        **{RAIZ + f"a-fazer/t{i}.md": arquivo(i, i) for i in (1, 2, 3)}
    }


class Prova(TestCase):
    def test_caixas_independentes_da_ordem_visual(self):
        for linhas in ((item(1, True), item(2)), (item(2), item(1, True))):
            prova.conferir_pr(pr(INTRO + "\r\n".join(linhas)), "marcado", 8)

    def test_recusa_duplicacao_exposicao_e_troca_de_selecao(self):
        for texto in (item(1, True), item(2, True), item(2) + " texto", item(2) + "\n" + item(1),
                      item(2).replace("2" * 32, "1" * 32)):
            with self.subTest(texto=texto), self.assertRaises(Falha):
                prova.conferir_pr(pr(INTRO + item(1, True) + "\n" + texto), "marcado", 8)

    def test_recusa_fork_ou_destino_diferente(self):
        for lado, campo, valor in (("head", "repo", dict(id=9)), ("base", "ref", "outra")):
            pull = pr(INTRO + item(1) + "\n" + item(2))
            pull[lado][campo] = valor
            with self.assertRaises(Falha):
                prova.conferir_pr(pull, "revisao", 8)

    def validar(self, etapa, atual):
        prova.conferir_quadro(etapa, inicial(), atual, lambda valor: valor, "ana", "8/4")

    def test_recusa_destino_incorreto_antes_de_ler_arquivos(self):
        dados = dict(id=7, owner=dict(id=1, login="ana"), private=True,
                     permissions=dict(admin=True), default_branch="main")
        for alteracao in (dict(id=7), dict(owner=dict(id=2)), dict(private=False),
                          dict(permissions=dict(admin=False)), dict(default_branch="outra")):
            projeto = {**dados, "id": 8, **alteracao}
            with self.subTest(alteracao=alteracao), patch.object(
                    prova.git, "consultar", side_effect=[dados, projeto, {"id": 1}]), self.assertRaises(Falha):
                prova.conferir("inicio", "ana/dados", "ana/codigo", "a" * 40)

    def test_rascunho_e_revisao_exigem_os_dois_cartoes_na_mesma_coluna(self):
        for etapa, coluna in (("rascunho", "em-andamento"), ("revisao", "em-revisao"),
                              ("marcado", "em-revisao")):
            atual = inicial()
            for n in (1, 2):
                del atual[RAIZ + f"a-fazer/t{n}.md"]
                atual[RAIZ + f"{coluna}/t{n}.md"] = arquivo(n, n - 1, "ana" if n == 1 else "")
            self.validar(etapa, atual)
            atual[RAIZ + "a-fazer/t2.md"] = arquivo(2, 2)
            with self.subTest(etapa=etapa), self.assertRaises(Falha):
                self.validar(etapa, atual)

    def test_branch_reordena_vizinhos_e_atribui_so_o_primeiro(self):
        atual = inicial()
        del atual[RAIZ + "a-fazer/t1.md"]
        atual[RAIZ + "em-andamento/t1.md"] = arquivo(1, 1, "ana")
        atual[RAIZ + "a-fazer/t3.md"] = arquivo(3, 2)
        self.validar("branch", atual)
        for chave in (RAIZ + "a-fazer/t3.md", RAIZ + "em-andamento/t1.md", "README.md"):
            with self.subTest(chave=chave), self.assertRaises(Falha):
                self.validar("branch", {**atual, chave: atual[chave] + " alterado"})

    def test_merge_separa_encerramento_e_aviso(self):
        atual = inicial()
        del atual[RAIZ + "a-fazer/t1.md"]
        del atual[RAIZ + "a-fazer/t2.md"]
        atual[RAIZ + "em-andamento/t2.md"] = arquivo(2, 1)
        registro = dict(id="t1", reference="FIN-1", reason="completed", assignee="ana", column="em-revisao")
        fluxo = dict(closed=[registro],
                     notices={"FIN-2": "O último PR foi integrado. Deseja encerrar a tarefa?"},
                     processed=["8/4/FIN-1", "8/4/FIN-2"])
        atual[RAIZ + "fluxo.json"] = json.dumps(fluxo)
        self.validar("merge", atual)
        for campo, falha in (("notices", {}), ("notices", {"FIN-2": "Outro aviso"}),
                             ("closed", []), ("closed", [dict(registro, id="t3")]),
                             ("closed", [dict(registro, assignee="outra")]), ("processed", ["8/4/FIN-1"])):
            atual[RAIZ + "fluxo.json"] = json.dumps({**fluxo, campo: falha})
            with self.subTest(campo=campo), self.assertRaises(Falha):
                self.validar("merge", atual)
