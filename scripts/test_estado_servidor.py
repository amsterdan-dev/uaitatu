from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from unittest import TestCase

import estado_servidor as estado


class Mudanca(TestCase):
    def setUp(self):
        pasta = tempfile.TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.origem = Path(pasta.name) / "origem"
        self.origem.mkdir()
        self.cadastro, self.diario = estado.ARQUIVOS
        (self.origem / self.cadastro).write_text('{"Released":1,"Entries":[{}]}')
        (self.origem / self.diario).write_text('{"Last":1,"Links":{"versao":{"Pending":2}}}')
        self.destino = shutil.copytree(self.origem, self.origem.parent / "novo")

    def test_dois_diretorios(self):
        estado.comparar(self.origem, self.destino)
        with self.assertRaises(ValueError):
            estado.comparar(self.origem, self.origem)

    def test_nao_aceita_diario_de_outro_instante(self):
        (self.destino / self.diario).write_text('{"Last":2,"Links":{}}')
        with self.assertRaises(ValueError):
            estado.comparar(self.origem, self.destino)

    def test_nao_aceita_arquivo_temporario_ou_extra(self):
        (self.origem / (self.cadastro + ".tmp")).touch()
        with self.assertRaises(ValueError):
            estado.comparar(self.origem, self.destino)

    def test_nao_aceita_arquivo_ausente_ou_link_para_origem(self):
        arquivo = self.destino / self.cadastro
        arquivo.unlink()
        with self.assertRaises(ValueError):
            estado.comparar(self.origem, self.destino)
        arquivo.symlink_to(self.origem / self.cadastro)
        with self.assertRaises(ValueError):
            estado.comparar(self.origem, self.destino)

    def test_erro_nao_expoe_conteudo_ou_caminho(self):
        (self.destino / self.cadastro).write_text("marcador-privado")
        processo = subprocess.run([sys.executable, "-B", estado.__file__, self.origem, self.destino],
                                 capture_output=True, text=True)
        self.assertNotEqual(0, processo.returncode)
        self.assertNotIn("marcador-privado", processo.stderr + processo.stdout)
        self.assertNotIn(str(self.destino), processo.stderr + processo.stdout)
