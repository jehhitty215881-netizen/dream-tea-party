#!/usr/bin/env python3
"""Cut assets/ui/source/ui-moon-cards.png into assets/ui/moon/*.webp: enemy card frames (normal / selected / boss / elite,
middle made transparent), the thin enemy bar track + fills (red and 6 element colours), and the lily team-HP frame (normal / danger)."""
import importlib.util, os
import numpy as np
from PIL import Image
from scipy import ndimage

spec = importlib.util.spec_from_file_location('k', os.path.join(os.path.dirname(__file__), 'slice_ui_moon.py'))
src = open(spec.origin, encoding='utf-8').read()
head = src[:src.index('sizes = {}')].replace("assets/ui/source/ui-spec-moon.png", "assets/ui/source/ui-moon-cards.png").replace("OUT = 'assets/ui/spec'", "OUT = 'assets/ui/moon'")
ns = {'__file__': spec.origin}
exec(head, ns)
save = ns['save']
SRCA = Image.open('assets/ui/source/ui-moon-cards.png').convert('RGBA')   # this sheet already has a transparent background


def cut(box, thr=None):
    im = SRCA.crop(box); bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    return im.crop(bb) if bb else im


def hollow(im, seeds, T=70):
    """Make the inside of a frame transparent: the low-contrast area (near the sheet white, including the soft
    shading GPT paints inside) that is connected to the seed points."""
    a = np.asarray(im).copy()
    dist = np.sqrt(((a[..., :3].astype(float) - 250) ** 2).sum(2))
    low = dist < T
    lab, _ = ndimage.label(low)
    keep = np.zeros_like(low)
    for (x, y) in seeds:
        l = lab[int(y * a.shape[0]), int(x * a.shape[1])]
        if l: keep |= lab == l
    keep = ndimage.binary_dilation(keep, iterations=2)
    a[..., 3] = np.where(keep, 0, a[..., 3])
    return Image.fromarray(a, 'RGBA')


S = {}
for k, box in [('ecard', (36, 40, 366, 474)), ('ecard-on', (400, 20, 756, 486)), ('ecard-boss', (776, 0, 1140, 474)), ('ecard-elite', (1150, 12, 1510, 474))]:
    S[k] = save(cut(box), k)
L, R = (112, 748), (788, 1422)
for k, (x0, x1), (y0, y1) in [('ebar-track', L, (498, 552)), ('ebar-red', L, (567, 625)), ('ebar-gold', L, (635, 695)), ('ebar-dark', L, (703, 762)),
                              ('ebar-red2', R, (498, 552)), ('ebar-blue', R, (567, 625)), ('ebar-purple', R, (635, 695)), ('ebar-heart', R, (703, 762))]:
    S[k] = save(cut((x0, y0, x1, y1), thr=22), k)
for k, box in [('hpframe', (26, 768, 1510, 884)), ('hpframe-low', (20, 886, 1510, 1010))]:
    S[k] = save(cut(box), k)
# coloured middles of the thin bars (no gold caps), to stretch inside a track
for k in ['ebar-red', 'ebar-gold', 'ebar-dark', 'ebar-red2', 'ebar-blue', 'ebar-purple', 'ebar-heart']:
    im = Image.open(os.path.join('assets/ui/moon', k + '.webp')).convert('RGBA'); w, h = im.size
    S[k + '-mid'] = save(im.crop((int(w * 0.075), int(h * 0.3), int(w * 0.925), int(h * 0.7))), k + '-mid')
print(S)
