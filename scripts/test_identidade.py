"""Verifica as marcas vetoriais, as articulações e o contraste das cores básicas."""
from pathlib import Path
import re
from unittest import TestCase
from xml.etree import ElementTree

FRONT = Path(__file__).resolve().parents[1] / 'front'


def luminancia(hexadecimal):
    canais = [valor / 255 for valor in bytes.fromhex(hexadecimal)]
    r, g, b = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in canais]
    return .2126 * r + .7152 * g + .0722 * b


class Identidade(TestCase):
    def test_vetores_autonomos(self):
        for nome in ('public/uaitatu.svg', 'public/uaitatu-assinatura.svg', 'src/tatu.svg'):
            with self.subTest(arquivo=nome):
                svg = ElementTree.parse(FRONT / nome).getroot()
                self.assertEqual(len(svg.attrib['viewBox'].split()), 4)
                self.assertTrue(svg.findall('.//{*}path'))
                for elemento in svg.iter():
                    self.assertIn(elemento.tag.split('}')[-1], ('svg', 'g', 'path', 'title', 'desc'))
                    for atributo, valor in elemento.attrib.items():
                        self.assertFalse(atributo.startswith('on') or 'href' in atributo or 'url(' in valor)
                if nome.startswith('public/'):
                    self.assertTrue(svg.attrib.get('aria-label'))
                    self.assertEqual(svg.find('.//{*}path').attrib['fill'], '#d32e32')
                else:
                    self.assertEqual(svg.attrib.get('aria-hidden'), 'true')
                    self.assertCountEqual([parte.attrib['data-part'] for parte in svg.findall('.//*[@data-part]')],
                                          ['head', 'shell', 'tail', 'paw', 'fore', 'hind', 'back'])

    def test_contraste_dos_pares_de_texto(self):
        css = (FRONT / 'src/style.css').read_text()
        for tema, seletor in [('claro', ':root {'), ('escuro', ":root[data-kb-theme='dark'] {")]:
            bloco = css.split(seletor, 1)[1].split('}', 1)[0]
            cores = dict(re.findall(r'--([a-z-]+): #([0-9a-f]{3,6});', bloco))

            def luz(nome):
                cor = cores[nome]
                return luminancia(cor if len(cor) == 6 else ''.join(c * 2 for c in cor))

            def conferir(texto, fundo):
                with self.subTest(tema=tema, texto=texto, fundo=fundo):
                    escuro, claro = sorted((luz(texto), luz(fundo)))
                    self.assertGreaterEqual((claro + .05) / (escuro + .05), 4.5)

            for texto in ('ink', 'muted', 'action', 'focus', 'danger', 'amber', 'green', 'blue', 'pink', 'violet', 'slate'):
                for fundo in ('canvas', 'surface', 'card'):
                    conferir(texto, fundo)
            for cor in ('action', 'danger'):
                conferir('on-' + cor, cor)
                conferir('on-' + cor, cor + '-hover')
            for cor in ('success', 'danger', 'action'):
                conferir(cor, cor + '-fill')
