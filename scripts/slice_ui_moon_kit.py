#!/usr/bin/env python3
"""Cut the moon kit (assets/ui/source/ui-moon-kit2.png: nav buttons + element badges; ui-moon-kit1.png: summon-result frame + title bar) into assets/ui/spec/*.webp.
Backgrounds are removed by colour distance from the sheet's dark purple, keeping every enclosed pixel opaque
(holes filled), so frames get soft transparent edges and nothing of the sheet shows.
Buttons are rebuilt as left cap + text-free middle column + right cap, so the label baked into the sheet is gone."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = Image.open('assets/ui/source/ui-moon-kit2.png').convert('RGB')
OUT = 'assets/ui/moon'; os.makedirs(OUT, exist_ok=True)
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
NAV = {'battle': ((28, 42, 172, 194), (180, 42, 322, 194)), 'team': ((350, 42, 484, 194), (490, 42, 627, 194)),
       'summon': ((628, 6, 848, 208), (840, 4, 1050, 210)), 'dex': ((1063, 42, 1197, 194), (1198, 42, 1332, 194)),
       'quest': ((1363, 42, 1497, 194), (1503, 42, 1642, 194))}
for k, (off, on) in NAV.items():
    sizes['nav-' + k] = save(cut(off, thr=26), 'nav-' + k)
    sizes['nav-' + k + '-on'] = save(glow_cut(on), 'nav-' + k + '-on')
EL = ['purple', 'blue', 'gold', 'red', 'heart', 'dark', 'poison']
for i, k in enumerate(EL):
    x0 = 46 + i * 179.5
    sizes['el-' + k] = save(cut((int(x0), 210, int(x0 + 178), 377), thr=26), 'el-' + k)

# kit1 is on a white sheet: white -> transparent (colour-to-alpha against white), the frame's hollow middle included
SRC1 = np.asarray(Image.open('assets/ui/source/ui-moon-kit1.png').convert('RGB')).astype(float)
def white_cut(box, hollow=False):
    """White paper -> transparent, but only the white that is connected to the outside (and, for a hollow frame,
    to the middle): white lily petals stay opaque."""
    x0, y0, x1, y1 = box
    a = SRC1[y0:y1, x0:x1]
    white = a.min(2) > 226
    lab, n = ndimage.label(white)
    keep = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    if hollow:
        h, w = lab.shape
        keep |= set(np.unique(lab[h // 3:2 * h // 3, w // 4:3 * w // 4]))
    keep.discard(0)
    bg = np.isin(lab, list(keep))
    bg = ndimage.binary_dilation(bg, iterations=2) & (a.min(2) > 200) | bg
    al = 1 - ndimage.uniform_filter(bg.astype(float), 3)
    al[~ndimage.binary_dilation(bg, iterations=2)] = 1
    return Image.fromarray(np.dstack([a, al * 255]).astype('uint8'), 'RGBA')
sizes['result-frame'] = save(white_cut((632, 666, 1084, 978), hollow=True), 'result-frame')
sizes['title-bar'] = save(white_cut((1096, 670, 1500, 760)), 'title-bar')
print(sizes)

# normalise the nav buttons: every frame (alpha > 200) gets the same width and sits centred on the same bottom line,
# with the glow of the selected version around it, so all ten pictures line up when shown at one size
def normalise(name, frame_w, canvas):
    im = Image.open(f'{OUT}/{name}.webp').convert('RGBA'); a = np.asarray(im)
    lab, n = ndimage.label(a[..., 3] > 200)                   # the frame = biggest solid piece (ignore stray specks)
    big_id = np.argmax(np.bincount(lab.ravel())[1:]) + 1
    ys, xs = np.where(lab == big_id)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    k = frame_w / (x1 - x0)
    big = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    cx, by = (x0 + x1) / 2 * k, y1 * k
    W, H = canvas
    out = Image.new('RGBA', (W, H)); out.alpha_composite(big, (round(W / 2 - cx), round(H - 8 - by)))
    out.save(f'{OUT}/{name}.webp', 'WEBP', quality=92)
for k in ['battle', 'team', 'dex', 'quest']:
    for s in ('', '-on'):
        normalise(f'nav-{k}{s}', 236, (300, 300))
for s in ('', '-on'):
    normalise(f'nav-summon{s}', 380, (440, 440))
