#!/usr/bin/env python3
"""Cut the moon orb / bar kit (assets/ui/source/ui-moon-orbs.png) into assets/ui/moon/*.webp:
6 orbs + 6 enhanced orbs, locked / poison / burning orbs, team HP frame + 3 fills, timer bar, enemy bar, 6 element-shield bars."""
import importlib.util, os
from PIL import Image

spec = importlib.util.spec_from_file_location('k', os.path.join(os.path.dirname(__file__), 'slice_ui_moon.py'))
src = open(spec.origin, encoding='utf-8').read()
head = src[:src.index('sizes = {}')].replace("assets/ui/source/ui-spec-moon.png", "assets/ui/source/ui-moon-orbs.png").replace("OUT = 'assets/ui/spec'", "OUT = 'assets/ui/moon'")
ns = {'__file__': spec.origin}
exec(head, ns)
cut, save, A = ns['cut'], ns['save'], ns['A']
import numpy as np
from scipy import ndimage


def wglow(box, core=60):
    """White sheet + glow: solid part stays opaque; the glow is un-blended from white (colour-to-alpha)."""
    x0, y0, x1, y1 = box
    a = A[y0:y1, x0:x1].astype(float)
    dist = np.sqrt(((a - 255) ** 2).sum(2))
    solid = ndimage.binary_fill_holes(ndimage.binary_opening(dist > core * 2.2, iterations=2))
    al = np.clip(((255 - a) / 255).max(2), 0, 1); al = np.where(al < 0.05, 0, al)
    fg = np.clip(255 - (255 - a) / np.maximum(al, 1e-3)[..., None], 0, 255)
    rgb = np.where(solid[..., None], a, fg); alpha = np.where(solid, 1.0, al)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype('uint8'), 'RGBA')


def hollow(im, inner):
    """Make the near-white middle of a frame transparent (inner = box inside the crop)."""
    a = np.asarray(im).copy(); x0, y0, x1, y1 = inner
    sub = a[y0:y1, x0:x1]; wh = (sub[..., :3].astype(int).min(2) > 225)
    sub[..., 3] = np.where(wh, 0, sub[..., 3]); a[y0:y1, x0:x1] = sub
    return Image.fromarray(a, 'RGBA')

S = {}
names = ['red', 'blue', 'gold', 'purple', 'dark', 'heart']
cx1 = [258, 470, 672, 878, 1083, 1290]
for n, cx in zip(names, cx1):
    S['orb-' + n] = save(cut((cx - 100, 8, cx + 100, 205), thr=24), 'orb-' + n)
for n, cx in zip(names, cx1):
    S['orb-' + n + '-enh'] = save(cut((cx - 112, 210, cx + 112, 420), thr=24), 'orb-' + n + '-enh')
S['orb-lock'] = save(cut((400, 428, 610, 625), thr=24), 'orb-lock')
S['orb-poison'] = save(cut((648, 425, 870, 625), thr=24), 'orb-poison')
S['orb-burn'] = save(wglow((890, 420, 1145, 625)), 'orb-burn')
S['bar-hp-frame'] = save(hollow(cut((20, 640, 840, 790), thr=24), (150, 25, 670, 128)), 'bar-hp-frame')
for k, y0, y1 in [('bar-hp-green', 642, 692), ('bar-hp-yellow', 694, 744), ('bar-hp-red', 745, 797)]:
    S[k] = save(cut((880, y0, 1505, y1), thr=24), k)
S['bar-timer'] = save(cut((25, 815, 840, 892), thr=24), 'bar-timer')
S['bar-enemy'] = save(cut((950, 820, 1450, 890), thr=24), 'bar-enemy')
for n, (x0, x1) in zip(names, [(12, 270), (276, 528), (528, 780), (780, 1030), (1028, 1275), (1275, 1530)]):
    S['bar-el-' + n] = save(cut((x0, 918, x1, 992), thr=24), 'bar-el-' + n)
print(S)
# the coloured middle of the fill bars (no gold caps) for bars that shrink: stretched inside the track
for k in ['bar-hp-green', 'bar-hp-yellow', 'bar-hp-red']:
    im = Image.open(os.path.join('assets/ui/moon', k + '.webp')).convert('RGBA'); w, h = im.size
    mid = im.crop((int(w * 0.09), int(h * 0.22), int(w * 0.91), int(h * 0.78)))
    S[k + '-mid'] = save(mid, k + '-mid')
print(S)
