"""Confere links locais no formato Markdown usado na raiz e em docs/."""
from functools import lru_cache
from pathlib import Path
import re
from unittest import TestCase
from urllib.parse import unquote, urlsplit


RAIZ = Path(__file__).resolve().parents[1]


@lru_cache(maxsize=None)
def texto(arquivo):
    # Exemplos de comandos e de arquivos podem conter a sequência ](.
    return re.sub(r"^```[^\n]*\n.*?^```[ \t]*$", "", arquivo.read_text(encoding="utf-8"), flags=re.M | re.S)


@lru_cache(maxsize=None)
def ancoras(arquivo):
    titulos = re.findall(r"^#+ (.+)$", texto(arquivo), re.M)
    return {re.sub(r"[^\w -]", "", titulo.lower()).replace(" ", "-") for titulo in titulos}


class Documentacao(TestCase):
    def test_links_e_secoes_locais(self):
        documentos = [*RAIZ.glob("*.md"), *(RAIZ / "docs").rglob("*.md")]
        for arquivo in documentos:
            for link in re.findall(r"\]\(([^)\s]+)\)", texto(arquivo)):
                url = urlsplit(link)
                if url.scheme or url.netloc:
                    continue
                with self.subTest(documento=str(arquivo.relative_to(RAIZ)), link=link):
                    alvo = (arquivo.parent / unquote(url.path)).resolve() if url.path else arquivo
                    self.assertTrue(alvo.exists(), "Destino local ausente")
                    if url.fragment and alvo.suffix == ".md":
                        self.assertIn(unquote(url.fragment), ancoras(alvo), "Seção local ausente")

    def test_guia_publico_corresponde_ao_formato(self):
        original = RAIZ / "FORMATO.md"
        self.assertEqual(original.read_bytes(), (RAIZ / "front/public/formato.md").read_bytes())
        for link in re.findall(r"\]\(([^)\s]+)\)", texto(original)):
            self.assertTrue(link.startswith(("#", "https://")), link)
