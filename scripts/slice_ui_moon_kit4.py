#!/usr/bin/env python3
"""Re-cut the moon UI pieces from assets/ui/source/ui-moon-kit4.png, a sheet with a real transparent background
(the earlier kits were cut out of a dark / white sheet, which left soft halos). Same file names and canvas sizes
as before, so the CSS does not change."""
import numpy as np
from PIL import Image

SRC = Image.open('assets/ui/source/ui-moon-kit4.png').convert('RGBA')
OUT = 'assets/ui/moon'


def piece(box):
    im = SRC.crop(box); bb = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()
    return im.crop(bb) if bb else im


def fit(im, size, square=False):
    """Scale into the old canvas size (keeps aspect; centred on a transparent canvas)."""
    W, H = size
    if square:
        s = max(im.size); c = Image.new('RGBA', (s, s)); c.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); im = c
    r = min(W / im.width, H / im.height); im = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    c = Image.new('RGBA', (W, H)); c.paste(im, ((W - im.width) // 2, (H - im.height) // 2)); return c


def put(name, im, keep=True, stretch=False):
    old = Image.open(f'{OUT}/{name}.webp')
    out = im.resize(old.size, Image.LANCZOS) if stretch else fit(im, old.size, square=old.width == old.height) if keep else im
    out.save(f'{OUT}/{name}.webp', 'WEBP', quality=92); return out.size


S = {}
S['header'] = put('header', piece((10, 4, 870, 178)), stretch=True)
for n, x0, x1 in [('gem', 878, 978), ('coin', 988, 1088), ('music', 1098, 1198), ('gear', 1208, 1310), ('globe', 1320, 1424)]:
    S['ic-' + n] = put('ic-' + n, piece((x0, 6, x1, 104)))
S['res-gem'] = put('res-gem', piece((873, 106, 1200, 174)))
S['res-coin'] = put('res-coin', piece((1204, 106, 1524, 174)))
# navbar: the new strip is 10:1 (old 17:1, with the summon notch elsewhere), so the old one stays
S['lily-line'] = put('lily-line', piece((920, 174, 1446, 262)))
for n, x0, x1 in [] and [('battle', 20, 158), ('team', 165, 298), ('summon', 300, 460), ('dex', 464, 600), ('quest', 606, 742)]:   # 2026-12-21 使用者比較喜歡舊的導覽按鈕,不從這張重切
    y = (262, 407) if n == 'summon' else (282, 402)
    S['nav-' + n] = put('nav-' + n, piece((x0, y[0], x1, y[1])))
    y = (407, 545) if n == 'summon' else (416, 532)
    S['nav-' + n + '-on'] = put('nav-' + n + '-on', piece((x0, y[0], x1, y[1])))
for n, y0, y1 in [('events', 266, 358), ('gear', 358, 452), ('tower', 452, 550)]:
    S['side-' + n] = put('side-' + n, piece((762, y0, 885, y1)))
# hero ring: the moonlit scene inside becomes transparent (the character art shows through)
ring = piece((884, 242, 1172, 552)); a = np.asarray(ring).copy(); h, w = a.shape[:2]
yy, xx = np.mgrid[:h, :w]; cy, cx = h * 0.5, w * 0.5; r = min(h, w) * 0.405
d = np.sqrt(((yy - cy) / (h / w if h > w else 1)) ** 2 + (xx - cx) ** 2)
a[..., 3] = (a[..., 3] * np.clip((d - r) / 2.5, 0, 1)).astype('uint8')
# S['hero-ring'] = put('hero-ring', Image.fromarray(a, 'RGBA'))   # 2026-12-21 使用者比較喜歡舊的人物外框
S['arrow-l'] = put('arrow-l', piece((1180, 278, 1280, 376)))
S['arrow-r'] = put('arrow-r', piece((1282, 278, 1382, 376)))
S['arrow-l-down'] = put('arrow-l-down', piece((1178, 378, 1281, 480)))
S['arrow-r-down'] = put('arrow-r-down', piece((1282, 378, 1384, 480)))
for n, x0, x1 in [('close', 954, 1020), ('lock', 1022, 1086), ('help', 1218, 1282), ('info', 1282, 1346)]:
    S['rb-' + n] = put('rb-' + n, piece((x0, 782, x1, 854)))
S['win'] = put('win', piece((394, 842, 710, 996)))
S['lose'] = put('lose', piece((705, 845, 964, 992)))
print(S)
