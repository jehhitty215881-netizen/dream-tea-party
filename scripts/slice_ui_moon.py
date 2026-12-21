#!/usr/bin/env python3
"""Cut the 方案 B 月光星海 UI sheet (assets/ui/source/ui-spec-moon.png) into assets/ui/spec/*.webp.
Backgrounds are removed by colour distance from the sheet's dark purple, keeping every enclosed pixel opaque
(holes filled), so frames get soft transparent edges and nothing of the sheet shows.
Buttons are rebuilt as left cap + text-free middle column + right cap, so the label baked into the sheet is gone."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = Image.open('assets/ui/source/ui-spec-moon.png').convert('RGB')
OUT = 'assets/ui/spec'; os.makedirs(OUT, exist_ok=True)
A = np.asarray(SRC).astype(np.int16)


def cut(box, thr=26, soft=5, pad=0):
    """box → RGBA with the dark sheet background made transparent."""
    x0, y0, x1, y1 = box
    a = A[y0:y1, x0:x1]
    edge = np.concatenate([a[:2].reshape(-1, 3), a[-2:].reshape(-1, 3), a[:, :2].reshape(-1, 3), a[:, -2:].reshape(-1, 3)])
    bg = np.median(edge, 0)
    dist = np.sqrt(((a - bg) ** 2).sum(2))
    solid = ndimage.binary_fill_holes(dist > thr)
    alpha = np.clip((dist - thr * 0.55) * soft, 0, 255)
    alpha[solid] = 255
    alpha = ndimage.uniform_filter(alpha, 2) if soft < 4 else alpha
    return Image.fromarray(np.dstack([a.astype('uint8'), alpha.astype('uint8')]), 'RGBA')


def glow_cut(box, core=70):
    """For glowing pieces: the solid frame stays opaque; the halo around it is un-blended from the sheet colour
    (colour-to-alpha), so it glows over any background instead of carrying a dark box with it."""
    x0, y0, x1, y1 = box
    a = A[y0:y1, x0:x1].astype(float)
    edge = np.concatenate([a[:2].reshape(-1, 3), a[-2:].reshape(-1, 3), a[:, :2].reshape(-1, 3), a[:, -2:].reshape(-1, 3)])
    bg = np.percentile(edge, 8, axis=0)   # the sheet colour, not the glow that reaches the crop edge
    dist = np.sqrt(((a - bg) ** 2).sum(2))
    lum = a.mean(2); solid = ndimage.binary_fill_holes(ndimage.binary_opening((dist > core) & (lum > bg.mean() + 40), iterations=1))
    al = np.clip(((a - bg) / np.maximum(255 - bg, 1)).max(2), 0, 1)
    al = np.where(al < 0.06, 0, al)
    fg = np.clip(bg + (a - bg) / np.maximum(al, 1e-3)[..., None], 0, 255)
    rgb = np.where(solid[..., None], a, fg)
    alpha = np.where(solid, 1.0, al)
    alpha = np.maximum(alpha, ndimage.uniform_filter(solid.astype(float), 3) * 0.999)
    h, w = alpha.shape                                   # fade the halo out before the crop edge, so no box shows
    yy, xx = np.mgrid[:h, :w]; edge_d = np.minimum.reduce([yy, xx, h - 1 - yy, w - 1 - xx]).astype(float)
    alpha = np.where(solid, alpha, alpha * np.clip(edge_d / 12, 0, 1))
    rgb = np.where((alpha > 0)[..., None], rgb, 0)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype('uint8'), 'RGBA')


def save(im, name, scale=2):
    if scale != 1: im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    im.save(f'{OUT}/{name}.webp', 'WEBP', quality=92)
    return im.size


sizes = {}
for k, (x0, x1) in {'UR': (1053, 1197), 'SR': (1210, 1342), 'R': (1353, 1480)}.items():
    sizes['rar-' + k] = save(cut((x0, 581, x1, 625)), 'rar-' + k)
sizes['laurel'] = save(cut((1143, 166, 1242, 258)), 'laurel')
sizes['laurel-done'] = save(glow_cut((1246, 164, 1344, 260)), 'laurel-done')
sizes['box'] = save(cut((1348, 181, 1427, 252)), 'box')
sizes['box-done'] = save(glow_cut((1436, 176, 1516, 256)), 'box-done')
sizes['bar-gem'] = save(cut((857, 339, 891, 379)), 'bar-gem')
sizes['div-line'] = save(cut((1198, 343, 1516, 376)), 'div-line')
sizes['div-scroll'] = save(cut((1198, 388, 1516, 427)), 'div-scroll')
sizes['div-rose'] = save(cut((1198, 466, 1516, 517)), 'div-rose')
sizes['crown'] = save(cut((872, 800, 932, 850), thr=30), 'crown')

# buttons: left cap / one clean column / right cap (the fleur-de-lis in the middle is dropped; the label goes there)
# every piece is rebuilt at the same layout as the purple sheet (cap 82 + 16 + cap 82, height ~61) so the CSS slices still fit
for k, (box, lcap, col, rcap, glow) in {
        'btn': ((326, 176, 482, 242), 382, 384, 428, False),
        'btn-on': ((484, 168, 652, 248), 540, 543, 590, True),
        'btn-down': ((649, 176, 797, 242), 695, 697, 745, False)}.items():
    full = glow_cut(box) if glow else cut(box, thr=24)
    x0 = box[0]
    L = full.crop((0, 0, lcap - x0, full.height)); M = full.crop((col - x0, 0, col - x0 + 1, full.height))
    R = full.crop((rcap - x0, 0, full.width, full.height))
    h = 61 if not glow else 67
    def fit(im, w): return im.resize((w, h), Image.LANCZOS)
    L, R = fit(L, 82), fit(R, 82); M = M.resize((16, h))
    im = Image.new('RGBA', (180, h)); im.paste(L, (0, 0)); im.paste(M, (82, 0)); im.paste(R, (98, 0))
    sizes[k] = save(im, k)

# panels: crop, smear the vine left of the lily, then scale to the purple layout (262 x 120) so the CSS slices still fit
for k, (box, glow) in {'panel': ((330, 338, 582, 421), False), 'panel-glow': ((584, 330, 832, 424), True)}.items():
    p = glow_cut(box) if glow else cut(box, thr=24)
    arr = np.asarray(p).copy(); x0, y0 = box[0], box[1]
    c = (378 if not glow else 632) - x0; e = (492 if not glow else 742) - x0
    arr[400 - y0 - (0 if not glow else -4):, c + 1:e] = arr[400 - y0 - (0 if not glow else -4):, c:c + 1]
    sizes[k] = save(Image.fromarray(arr, 'RGBA').resize((262, 120), Image.LANCZOS), k)
print(sizes)


# text tags (the words are part of the art): 出戰中 / 穿戴中 / 期間限定 / NEW
for k, (x0, x1, y0, y1) in {'tag-team': (1025, 1142, 626, 670), 'tag-worn': (1148, 1264, 626, 670),
                            'tag-lim': (1274, 1395, 626, 670), 'tag-new-word': (1405, 1510, 624, 678)}.items():
    sizes[k] = save(cut((x0, y0, x1, y1), thr=26), k)
print({k: sizes[k] for k in sizes if k.startswith('tag')})
