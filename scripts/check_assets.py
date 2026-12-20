#!/usr/bin/env python3
"""Asset check for the static site (run from the repo root; exits 1 on any error).

Checks
  1. Every local file that index.html / sw.js / *.css reference exists (img, audio, css, js, svg, webp …).
  2. Every character in DC.art (parsed from index.html) has its full art and cut-out art on disk.
  3. Character art is WebP, square for full art, and not oversized (> 1024 px edge or > 400 KB warns).
  4. Audio files referenced exist and are not empty.
  5. sw.js CORE list only names files that exist (a missing one breaks the offline install).

Usage: python3 scripts/check_assets.py [--strict]   (--strict turns warnings into errors)
"""
import os, re, sys, json
from urllib.parse import urlparse, unquote

ROOT = os.getcwd()
STRICT = '--strict' in sys.argv
errors, warns = [], []

def local(ref):
    if not ref or ref.startswith(('data:', 'http:', 'https:', '//', '#', 'blob:', 'mailto:', 'javascript:')):
        return None
    path = unquote(urlparse(ref).path)
    if not path or '${' in path or path.endswith('/'):
        return None
    return os.path.normpath(os.path.join(ROOT, path.lstrip('./') if path.startswith('./') else path.lstrip('/')))

def read(p):
    with open(p, encoding='utf-8', errors='replace') as f:
        return f.read()

html = read('index.html')
sw = read('sw.js') if os.path.exists('sw.js') else ''
css_files = [f for f in os.listdir('.') if f.endswith('.css')]

refs = set()
EXT = r'(?:webp|png|jpe?g|gif|svg|mp3|ogg|m4a|wav|css|js|json|webmanifest|woff2?|ttf)'
for m in re.finditer(r'''(?:src|href)\s*=\s*["']([^"']+)["']''', html):
    refs.add(m.group(1))
for m in re.finditer(r'''["'`]((?:\./)?(?:img|audio|assets)/[^"'`\s)]+?\.''' + EXT + r''')(?:\?[^"'`]*)?["'`]''', html):
    refs.add(m.group(1))
for f in css_files:
    for m in re.finditer(r'''url\(\s*["']?([^"')]+)["']?\s*\)''', read(f)):
        refs.add(m.group(1))

missing = sorted({r for r in refs if (p := local(r)) and not os.path.exists(p)})
for r in missing:
    errors.append('missing file referenced by page/css: ' + r)

# sw.js CORE
core = re.search(r'const CORE\s*=\s*\[(.*?)\];', sw, re.S)
if core:
    for r in re.findall(r'''["']([^"']+)["']''', core.group(1)):
        p = local(r)
        if p and not os.path.exists(p):
            errors.append('sw.js CORE names a missing file (offline install breaks): ' + r)

# character art: the JSON object assigned to DC.art in index.html
art = {}
m = re.search(r'DC\.art\s*=\s*(\{.*?\n\})\s*;', html, re.S)
if m:
    try:
        for cid, a in json.loads(m.group(1)).items():
            art[cid] = (a.get('src'), a.get('cut'))
    except ValueError as e:
        errors.append('DC.art in index.html is not valid JSON: %s' % e)
else:
    warns.append('could not find DC.art in index.html (skipped character art checks)')

try:
    from PIL import Image
except ImportError:
    Image = None
    warns.append('Pillow not installed: image size checks skipped (pip install Pillow)')

for cid, (src, cut) in sorted(art.items()):
    for kind, ref in (('art', src), ('cut', cut)):
        if not ref:
            if kind == 'art':
                errors.append(f'{cid}: no full art')
            continue
        p = local(ref)
        if not p or not os.path.exists(p):
            errors.append(f'{cid}: {kind} missing on disk: {ref}')
            continue
        if not p.endswith('.webp'):
            warns.append(f'{cid}: {kind} is not WebP: {ref}')
        kb = os.path.getsize(p) / 1024
        if kb > 400:
            warns.append(f'{cid}: {kind} is {kb:.0f} KB (> 400 KB, slow on phones): {ref}')
        if Image:
            try:
                with Image.open(p) as im:
                    w, h = im.size
                if kind == 'art' and w != h:
                    warns.append(f'{cid}: full art is not square ({w}x{h}); face crops assume square')
                if max(w, h) > 1024:
                    warns.append(f'{cid}: {kind} is {w}x{h} (> 1024 px edge)')
            except Exception as e:  # unreadable image
                errors.append(f'{cid}: {kind} unreadable: {ref} ({e})')

# audio
for r in sorted(r for r in refs if re.search(r'\.(mp3|ogg|m4a|wav)(\?|$)', r)):
    p = local(r)
    if p and os.path.exists(p) and os.path.getsize(p) < 1024:
        errors.append('audio file is (nearly) empty: ' + r)

for w in warns:
    print('WARN ', w)
for e in errors:
    print('ERROR', e)
print(json.dumps({'refs': len(refs), 'characters': len(art), 'errors': len(errors), 'warnings': len(warns)}))
sys.exit(1 if errors or (STRICT and warns) else 0)
