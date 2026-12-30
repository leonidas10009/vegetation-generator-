#!/usr/bin/env python3
"""Genera index.html a partir de src/. Uso: python3 build.py"""
import pathlib

root = pathlib.Path(__file__).parent
page = (root / 'src/page.html').read_text(encoding='utf-8')
js = '\n'.join(p.read_text(encoding='utf-8').replace("'use strict';\n", '') for p in sorted((root / 'src').glob('*.js')))
js = "'use strict';\n(() => {\n" + js + "\n})();\n"
assert '</script' not in js
libs = ['three.min.js', 'OrbitControls.js', 'GLTFExporter.js', 'GLTFLoader.js', 'OBJLoader.js']
tags = ''.join(f'<script src="lib/{n}"></script>\n' for n in libs)
html = ('<!doctype html>\n<html lang="es">\n<head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<style>body{margin:0}[hidden]{display:none!important}</style></head>\n<body>\n'
        + page + tags + '<script>\n' + js + '</script>\n</body></html>\n')
(root / 'index.html').write_text(html, encoding='utf-8')
print('index.html generado')
