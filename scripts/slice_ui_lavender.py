#!/usr/bin/env python3
"""Cut the lavender & silver kit (assets/ui/source/ui-lavender-kit.png, transparent background) into assets/ui/moon/*.webp,
keeping the old file names and canvas sizes so the CSS stays the same. Bottom-nav buttons and the home hero ring are not
taken from this sheet (the player prefers the old shapes; they were only recoloured by retheme_lavender.py)."""
from PIL import Image

SRC = Image.open('assets/ui/source/ui-lavender-kit.png').convert('RGBA')
OUT = 'assets/ui/moon'


def piece(box):
    """Crop, drop stray bits of neighbouring pieces (small separate blobs), trim to what is left."""
    import numpy as np
    from scipy import ndimage
    im = SRC.crop(box); a = np.asarray(im).copy()
    m = ndimage.binary_dilation(a[..., 3] > 10, iterations=2)
    lab, n = ndimage.label(m)
    if n > 1:
        sizes = ndimage.sum(m, lab, range(1, n + 1)); keep = np.isin(lab, [i + 1 for i, v in enumerate(sizes) if v >= sizes.max() * 0.08])
        a[..., 3] = np.where(keep, a[..., 3], 0)
    im = Image.fromarray(a, 'RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()
    return im.crop(bb) if bb else im


def fit(im, size, square=False):
    W, H = size
    if square:
        s = max(im.size); c = Image.new('RGBA', (s, s)); c.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); im = c
    r = min(W / im.width, H / im.height); im = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    c = Image.new('RGBA', (W, H)); c.paste(im, ((W - im.width) // 2, (H - im.height) // 2)); return c


def put(name, im, stretch=False):
    old = Image.open(f'{OUT}/{name}.webp')
    out = im.resize(old.size, Image.LANCZOS) if stretch else fit(im, old.size, square=old.width == old.height)
    out.save(f'{OUT}/{name}.webp', 'WEBP', quality=92); return out.size


S = {}
S['header'] = put('header', piece((8, 2, 872, 186)), stretch=True)
for n, x0, x1 in [('gem', 880, 992), ('coin', 998, 1112), ('music', 1124, 1238), ('gear', 1250, 1366), ('globe', 1378, 1496)]:
    S['ic-' + n] = put('ic-' + n, piece((x0, 10, x1, 122)))
S['res-gem'] = put('res-gem', piece((858, 124, 1189, 194)), stretch=True)
S['res-coin'] = put('res-coin', piece((1190, 124, 1528, 194)), stretch=True)
S['lily-line'] = put('lily-line', piece((908, 196, 1486, 262)))
for n, y0, y1 in [('events', 270, 362), ('gear', 362, 452), ('tower', 452, 548)]:
    S['side-' + n] = put('side-' + n, piece((770, y0, 895, y1)))
S['arrow-l'] = put('arrow-l', piece((1204, 286, 1297, 380)))
S['arrow-r'] = put('arrow-r', piece((1297, 286, 1390, 380)))
S['arrow-l-down'] = put('arrow-l-down', piece((1204, 386, 1299, 484)))
S['arrow-r-down'] = put('arrow-r-down', piece((1299, 386, 1394, 484)))
for n, x0, x1 in [('close', 958, 1027), ('lock', 1026, 1091), ('help', 1219, 1284), ('info', 1283, 1348)]:
    S['rb-' + n] = put('rb-' + n, piece((x0, 786, x1, 856)))
S['win'] = put('win', piece((398, 852, 714, 998)))
S['lose'] = put('lose', piece((716, 843, 990, 997)))
S['hpframe'] = put('hpframe', piece((1186, 659, 1531, 723)), stretch=True)
print(S)
