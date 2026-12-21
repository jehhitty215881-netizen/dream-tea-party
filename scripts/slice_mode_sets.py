#!/usr/bin/env python3
"""Slice the three mode-exclusive gear sheets (assets/equipment/source/mode-<mode>-sheet.png) into
assets/equipment/sets/<setId>/<setId>-<slot>.webp: inside the gold frames only (inset), padded square with the
cell's dark background, rounded corners (no white edges), 256px WebP. Frame lines were measured per sheet.
Rows = the 6 sets in MODE_SET_DEFS order; columns = head, necklace, clothing, ring, earrings, relic.
Afterwards equipment-art.js READY is updated so the game uses the art."""
import json, os, re
import numpy as np
from PIL import Image, ImageDraw
SLOTS = ['head', 'necklace', 'clothing', 'ring', 'earrings', 'relic']
SHEETS = {
    'puzzle': dict(sets=['pzCombo', 'pzTime', 'pzHeart', 'pzColor', 'pzShield', 'pzBoss'],
                   XL=[254, 438, 612, 793, 962, 1119], XR=[430, 603, 785, 954, 1111, 1289],
                   YT=[163, 322, 478, 627, 775, 925], YB=[312, 468, 618, 766, 916, 1065]),
    'tap': dict(sets=['tpBig', 'tpFever', 'tpCombo', 'tpHeart', 'tpRage', 'tpBoss'],
                XL=[255, 431, 603, 780, 954, 1119], XR=[423, 595, 772, 945, 1112, 1289],
                YT=[166, 325, 481, 637, 790, 940], YB=[313, 470, 626, 780, 929, 1083]),
    'chain': dict(sets=['chTime', 'chLong', 'chRhythm', 'chHeart', 'chFirst', 'chBoss'],
                  XL=[320, 489, 641, 803, 962, 1116], XR=[479, 633, 795, 951, 1106, 1275],
                  YT=[121, 281, 441, 601, 759, 917], YB=[272, 431, 592, 750, 907, 1068]),
    # 2026-12-21 元素套裝(assets/equipment/source/element-sheet.png;炎 潮 雷 風 霜 花)
    'element': dict(file='element-sheet.png', ins=16, sets=['elFire', 'elWater', 'elThunder', 'elWind', 'elIce', 'elGrass'],
                    XL=[37, 247, 456, 665, 867, 1060], XR=[222, 429, 639, 842, 1034, 1230],
                    YT=[37, 234, 432, 629, 823, 1017], YB=[201, 400, 598, 792, 985, 1191]),
}
INS, RAD = 9, 44
mask = Image.new('L', (1024, 1024), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, 1023, 1023), radius=RAD * 4, fill=255); mask = mask.resize((256, 256), Image.LANCZOS)
ready = {}
import sys
for mode, c in SHEETS.items():
    if len(sys.argv) > 1 and mode not in sys.argv[1:]: continue
    src = Image.open('assets/equipment/source/' + c.get('file', f'mode-{mode}-sheet.png')).convert('RGB')
    for r, sid in enumerate(c['sets']):
        os.makedirs(f'assets/equipment/sets/{sid}', exist_ok=True)
        for k, slot in enumerate(SLOTS):
            I = c.get('ins', INS); cell = src.crop((c['XL'][k] + I, c['YT'][r] + I, c['XR'][k] - I, c['YB'][r] - I)); w, h = cell.size; S = max(w, h)
            a = np.asarray(cell).astype(float)
            edge = np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3), a[:, :4].reshape(-1, 3), a[:, -4:].reshape(-1, 3)])
            lum = edge.mean(1); bg = tuple(int(x) for x in np.median(edge[lum <= np.percentile(lum, 50)], 0))
            sq = Image.new('RGB', (S, S), bg); F = 10; m = np.ones((h, w)); ramp = np.arange(1, F + 1) / F
            if h < S: m[:F, :] *= ramp[:, None]; m[-F:, :] *= ramp[::-1][:, None]
            if w < S: m[:, :F] *= ramp[None, :]; m[:, -F:] *= ramp[::-1][None, :]
            sq.paste(cell, ((S - w) // 2, (S - h) // 2), Image.fromarray((m * 255).astype('uint8')))
            im = sq.resize((256, 256), Image.LANCZOS).convert('RGBA'); im.putalpha(mask)
            im.save(f'assets/equipment/sets/{sid}/{sid}-{slot}.webp', 'WEBP', quality=90, method=6)
            ready.setdefault(sid, []).append(slot)
js = open('equipment-art.js', encoding='utf-8').read()
cur = json.loads(re.search(r'const READY = (\{.*?\});', js).group(1)); cur.update(ready)
js = re.sub(r'const READY = \{.*?\};', 'const READY = ' + json.dumps(cur) + ';', js, count=1)
open('equipment-art.js', 'w', encoding='utf-8').write(js)
print('sliced', sum(len(v) for v in ready.values()))
