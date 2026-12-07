#!/usr/bin/env python3
"""Uruchom po dodaniu lub zmianie działu:  python3 narzedzia/aktualizuj_sw.py
Wpisuje do sw.js listę wszystkich plików aplikacji i podbija wersję,
dzięki czemu iPad pobierze nowe materiały i będą działały bez internetu."""
import os, re, json, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'archiwum', 'narzedzia', '.git', 'node_modules'}
EXT = ('.html', '.js', '.png', '.webmanifest', '.json', '.svg', '.jpg', '.css')
assets = ['./']
for d, dirs, files in os.walk(ROOT):
    dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS and not x.startswith(('.', '_')))
    for f in sorted(files):
        if f == 'sw.js' or f.startswith(('.', '_')) or not f.endswith(EXT):
            continue
        rel = os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/')
        assets.append(rel)
        if f == 'index.html' and d != ROOT:
            assets.append(os.path.relpath(d, ROOT).replace(os.sep, '/') + '/')
p = os.path.join(ROOT, 'sw.js')
s = open(p, encoding='utf-8').read()
ver = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
s = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{ver}';", s)
s = re.sub(r"const ASSETS = \[.*?\];", 'const ASSETS = ' + json.dumps(assets, ensure_ascii=False, indent=2) + ';', s, flags=re.S)
open(p, 'w', encoding='utf-8').write(s)
print(f'sw.js: wersja {ver}, plików: {len(assets)}')
