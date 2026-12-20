#!/usr/bin/env python3
"""Slice the 6×6 equipment contact sheet into 36 WebP icons and publish them to the game.

Usage: python3 scripts/slice_equipment_sheet.py <sheet.png|jpg|webp> [--inset PX]

Sheet layout (assets/equipment/README.md): rows top→bottom = moonflower, ember, starmetal, rose, butterfly, whiteTea;
columns left→right = head, necklace, clothing, ring, earrings, relic. Any size works; it is split into an even 6×6 grid.
Each cell becomes assets/equipment/sets/<set>/<set>-<slot>.webp (256×256, quality 90).
Then the manifest statuses become "ready" and equipment-art.js READY lists every set/slot that now has art,
so the game switches from slot icons to the real art. Bump the ?v= versions in index.html / sw.js after running.
"""
import json, os, re, sys
from PIL import Image

SETS = ['moonflower', 'ember', 'starmetal', 'rose', 'butterfly', 'whiteTea']
SLOTS = ['head', 'necklace', 'clothing', 'ring', 'earrings', 'relic']

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args: sys.exit(__doc__)
    inset = int(sys.argv[sys.argv.index('--inset') + 1]) if '--inset' in sys.argv else 0
    im = Image.open(args[0]).convert('RGBA')
    W, H = im.size; cw, ch = W / 6, H / 6
    ready = {}
    for r, set_id in enumerate(SETS):
        os.makedirs(f'assets/equipment/sets/{set_id}', exist_ok=True)
        for c, slot in enumerate(SLOTS):
            box = (round(c * cw) + inset, round(r * ch) + inset, round((c + 1) * cw) - inset, round((r + 1) * ch) - inset)
            cell = im.crop(box).resize((256, 256), Image.LANCZOS)
            cell.save(f'assets/equipment/sets/{set_id}/{set_id}-{slot}.webp', 'WEBP', quality=90, method=6)
            ready.setdefault(set_id, []).append(slot)
    man_p = 'assets/equipment/equipment-sets.manifest.json'
    man = json.load(open(man_p, encoding='utf-8'))
    for s in man.get('sets', []):
        for slot, a in s.get('assets', {}).items():
            if slot in ready.get(s['id'], []): a['status'] = 'ready'
    json.dump(man, open(man_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(man_p, 'a').write('\n')
    js_p = 'equipment-art.js'; js = open(js_p, encoding='utf-8').read()
    js = re.sub(r'(// READY-BEGIN\n).*?(\n\s*// READY-END)', lambda m: m.group(1) + '  const READY = ' + json.dumps(ready) + ';' + m.group(2), js, flags=re.S)
    open(js_p, 'w', encoding='utf-8').write(js)
    print(f'sliced {sum(len(v) for v in ready.values())} icons from {W}x{H} (cell {cw:.0f}x{ch:.0f}, inset {inset})')

if __name__ == '__main__':
    main()
