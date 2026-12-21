#!/usr/bin/env python3
"""Cut the third moon kit (assets/ui/source/ui-moon-kit3.png) into assets/ui/moon/*.webp:
header banner, topbar round icons + resource bars, bottom-nav strip, home side buttons, logo frame, stage arrows,
hero ring (middle made transparent), quest tabs off/on, tags (NEW ribbon, star plaques, claimed stamp),
battle top buttons, victory / defeat ribbons, small round buttons (close, lock, ?, i)."""
import importlib.util, os
import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('k', os.path.join(os.path.dirname(__file__), 'slice_ui_moon.py'))
src = open(spec.origin, encoding='utf-8').read()
head = src[:src.index('sizes = {}')].replace("assets/ui/source/ui-spec-moon.png", "assets/ui/source/ui-moon-kit3.png").replace("OUT = 'assets/ui/spec'", "OUT = 'assets/ui/moon'")
ns = {'__file__': spec.origin}
exec(head, ns)
cut, glow_cut, save = ns['cut'], ns['glow_cut'], ns['save']

S = {}
S['header'] = save(cut((12, 8, 975, 170), thr=24), 'header')
for k, x0, x1 in [('ic-gem', 1020, 1110), ('ic-coin', 1124, 1212), ('ic-music', 1228, 1314), ('ic-gear', 1330, 1416), ('ic-globe', 1430, 1518)]:
    S[k] = save(cut((x0, 6, x1, 98), thr=26), k)
S['bar-gem'] = save(cut((995, 98, 1252, 166), thr=24), 'res-gem')
S['bar-coin'] = save(cut((1263, 98, 1522, 166), thr=24), 'res-coin')
S['navbar'] = save(cut((10, 180, 1526, 268), thr=24), 'navbar')
for k, x0, x1 in [('side-events', 20, 186), ('side-gear', 196, 358), ('side-tower', 368, 532)]:
    S[k] = save(cut((x0, 286, x1, 444), thr=24), k)
S['lily-line'] = save(cut((16, 452, 524, 532), thr=24), 'lily-line')
S['logo'] = save(cut((16, 520, 550, 698), thr=24), 'logo')
S['arrow-l'] = save(cut((528, 424, 602, 500), thr=26), 'arrow-l')
S['arrow-l-down'] = save(cut((528, 500, 602, 576), thr=26), 'arrow-l-down')
S['arrow-r'] = save(cut((940, 424, 1014, 500), thr=26), 'arrow-r')
S['arrow-r-down'] = save(cut((940, 500, 1014, 576), thr=26), 'arrow-r-down')

# hero ring: keep the gold ring and its ornaments, the scene inside becomes transparent
ring = cut((596, 262, 944, 642), thr=24)
a = np.asarray(ring).copy(); h, w = a.shape[:2]
cy, cx, r = 452 - 262, 770 - 596, 147
yy, xx = np.mgrid[:h, :w]; d = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
a[..., 3] = (a[..., 3] * np.clip((d - r) / 2.5, 0, 1)).astype('uint8')
S['hero-ring'] = save(Image.fromarray(a, 'RGBA'), 'hero-ring')

for i, k in enumerate(['daily', 'login', 'ach', 'shop']):
    y0 = 286 + i * 72.5
    S['qt-' + k] = save(cut((1022, int(y0), 1272, int(y0 + 66)), thr=24), 'qt-' + k)
    S['qt-' + k + '-on'] = save(glow_cut((1272, int(y0) - 2, 1524, int(y0 + 68))), 'qt-' + k + '-on')

S['tag-new'] = save(cut((8, 696, 212, 782), thr=24), 'tag-new')
S['tag-max'] = save(cut((213, 696, 402, 784), thr=24), 'tag-max')
S['tag-up'] = save(cut((403, 696, 568, 774), thr=24), 'tag-up')
S['stamp'] = save(cut((570, 648, 702, 788), thr=24), 'stamp')
for k, x0, x1, g in [('bt-quit', 774, 907, 0), ('bt-info', 913, 1044, 0), ('bt-speed', 1051, 1180, 0), ('bt-speed-on', 1182, 1322, 1)]:
    S[k] = save((glow_cut if g else lambda b: cut(b, thr=24))((x0, 632, x1, 706)), k)
S['win'] = save(glow_cut((12, 790, 416, 984)), 'win')
S['lose'] = save(cut((424, 790, 794, 984), thr=24), 'lose')
for k, x0, x1 in [('rb-close', 846, 942), ('rb-lock', 956, 1052), ('rb-help', 1288, 1384), ('rb-info', 1396, 1492)]:
    S[k] = save(cut((x0, 876, x1, 972), thr=26), k)
print(S)
