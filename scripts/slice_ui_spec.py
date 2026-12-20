#!/usr/bin/env python3
"""Cut the 'inner-frame safe' UI spec sheet (assets/ui/source/ui-spec-safe.png) into assets/ui/spec/*.webp.
Backgrounds are removed by colour distance from the sheet's dark purple, keeping every enclosed pixel opaque
(holes filled), so frames get soft transparent edges and nothing of the sheet shows.
Buttons are rebuilt as left cap + text-free middle column + right cap, so the label baked into the sheet is gone."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = Image.open('assets/ui/source/ui-spec-safe.png').convert('RGB')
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
    bg = np.median(edge, 0)
    dist = np.sqrt(((a - bg) ** 2).sum(2))
    solid = ndimage.binary_fill_holes(ndimage.binary_opening(dist > core, iterations=1))
    al = np.clip(((a - bg) / np.maximum(255 - bg, 1)).max(2), 0, 1)
    al = np.where(al < 0.06, 0, al)
    fg = np.clip(bg + (a - bg) / np.maximum(al, 1e-3)[..., None], 0, 255)
    rgb = np.where(solid[..., None], a, fg)
    alpha = np.where(solid, 1.0, al)
    alpha = np.maximum(alpha, ndimage.uniform_filter(solid.astype(float), 3) * 0.999)
    rgb = np.where((alpha > 0)[..., None], rgb, 0)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype('uint8'), 'RGBA')


def save(im, name, scale=2):
    if scale != 1: im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    im.save(f'{OUT}/{name}.webp', 'WEBP', quality=92)
    return im.size


sizes = {}
# 4. rarity plaques
for k, (x0, x1) in {'UR': (1115, 1235), 'SR': (1246, 1368), 'R': (1379, 1502)}.items():
    sizes['rar-' + k] = save(cut((x0, 156, x1, 209)), 'rar-' + k)
# 3. quest laurels / checkboxes
sizes['laurel'] = save(cut((702, 168, 803, 278)), 'laurel')
sizes['laurel-done'] = save(glow_cut((804, 164, 908, 280)), 'laurel-done')
sizes['box'] = save(cut((912, 182, 990, 254)), 'box')
sizes['box-done'] = save(cut((997, 180, 1078, 256)), 'box-done')
# 11. crown (leader mark)
sizes['crown'] = save(cut((932, 778, 988, 828), thr=30), 'crown')
# 7. progress-bar end gem
sizes['bar-gem'] = save(cut((612, 433, 645, 476)), 'bar-gem')
# 8. dividers
sizes['div-line'] = save(cut((612, 580, 992, 614)), 'div-line')
sizes['div-scroll'] = save(cut((612, 614, 992, 650)), 'div-scroll')
sizes['div-rose'] = save(cut((610, 648, 996, 692)), 'div-rose')

# 1. buttons (normal / selected / pressed): left cap 38..112, middle column at x=112, right cap 258..331
for k, (y0, y1) in {'btn': (160, 221), 'btn-on': (225, 292), 'btn-down': (297, 360)}.items():
    full = glow_cut((30, y0, 340, y1)) if k == 'btn-on' else cut((30, y0, 340, y1), thr=24)
    L = full.crop((0, 0, 112 - 30, full.height)); M = full.crop((112 - 30, 0, 113 - 30, full.height)).resize((16, full.height))
    R = full.crop((258 - 30, 0, full.width, full.height))
    im = Image.new('RGBA', (L.width + M.width + R.width, full.height)); im.paste(L, (0, 0)); im.paste(M, (L.width, 0)); im.paste(R, (L.width + M.width, 0))
    sizes[k] = save(im, k)

# 6. panels (normal / glow): smear the bottom vine away so the stretched bottom edge stays clean
for k, x0 in {'panel': 34, 'panel-glow': 306}.items():
    p = glow_cut((x0, 430, x0 + 262, 550)) if 'glow' in k else cut((x0, 430, x0 + 262, 550), thr=24)
    arr = np.asarray(p).copy()
    # bottom strip between the left ornament and the rose: copy one clean column across
    clean = 104 - 34
    arr[97:118, clean + 1:190 - 34] = arr[97:118, clean:clean + 1]
    sizes[k] = save(Image.fromarray(arr, 'RGBA'), k)

print(sizes)
