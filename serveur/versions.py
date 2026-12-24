#!/usr/bin/env python3
"""Marque chaque fichier du jeu avec son empreinte, pour que le navigateur prenne toujours la dernière version.

À lancer avant chaque mise en ligne de docs/zbam : python3 serveur/versions.py
"""
import hashlib, json, re
from pathlib import Path

JEU = Path(__file__).resolve().parent.parent / 'docs' / 'zbam'
marque = lambda f: hashlib.sha256(f.read_bytes()).hexdigest()[:8]
page = JEU / 'index.html'
html = re.sub(r'<script type="importmap">.*?</script>\n', '', page.read_text('utf8'), flags=re.S)
fichiers = {'./' + f.relative_to(JEU).as_posix(): f for f in sorted((JEU / 'js').rglob('*.js'))}
carte = json.dumps({'imports': {n: f'{n}?v={marque(f)}' for n, f in fichiers.items()}}, separators=(',', ':'))
html = re.sub(r'href="style\.css[^"]*"', f'href="style.css?v={marque(JEU / "style.css")}"', html)
html = re.sub(r'src="js/intro\.js[^"]*"', f'src="js/intro.js?v={marque(JEU / "js/intro.js")}"', html)
html = html.replace('</head>', f'<script type="importmap">{carte}</script>\n</head>', 1)
page.write_text(html, 'utf8')
print(len(fichiers), 'fichiers marqués')
