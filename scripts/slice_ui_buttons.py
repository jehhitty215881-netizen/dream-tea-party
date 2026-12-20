#!/usr/bin/env python3
"""Cut the 5 button rows (main / tab / large / capsule / check-chip) x (normal / selected) out of
assets/ui/source/ui-sheet-1.png into assets/ui/btn/*.webp. Each piece is located by its gold border, trimmed tight,
and given a pill / rounded alpha mask so nothing of the sheet background shows."""
import os
import numpy as np
from PIL import Image, ImageDraw
src = Image.open('assets/ui/source/ui-sheet-1.png').convert('RGB')
OUT = 'assets/ui/btn'; os.makedirs(OUT, exist_ok=True)
# (name, approx x0,y0,x1,y1) taken from the sheet; refined below by the gold-border bounding box
ROWS = {'main': (78, 134), 'tab': (146, 200), 'large': (205, 262), 'capsule': (266, 316), 'chip': (322, 370)}
COLS = {'': (186, 372), '-on': (380, 572)}
def gold_bbox(box):
    a = np.asarray(src.crop(box)).astype(int)
    m = (a[..., 0] > 190) & (a[..., 1] > 140) & (a[..., 2] < 150) & (a[..., 0] - a[..., 2] > 70)
    ys, xs = np.where(m)
    return box[0] + xs.min(), box[1] + ys.min(), box[0] + xs.max() + 1, box[1] + ys.max() + 1
def mask(w, h, r):
    s = 4; m = Image.new('L', (w * s, h * s), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w * s - 1, h * s - 1), radius=int(r * s), fill=255)
    return m.resize((w, h), Image.LANCZOS)
for row, (y0, y1) in ROWS.items():
    for suf, (x0, x1) in COLS.items():
        bx = gold_bbox((x0, y0, x1, y1)); im = src.crop(bx).convert('RGBA'); w, h = im.size
        k = 3; im = im.resize((w * k, h * k), Image.LANCZOS); w, h = im.size
        im.putalpha(mask(w, h, h * (0.5 if row != 'main' else 0.42))); im.save(f'{OUT}/{row}{suf}.webp', 'WEBP', quality=90)
        print(row + suf, bx, im.size)


# bottom-right corner rose (with its gold corner line) for panel frames; alpha from brightness + saturation
box = (222, 498, 318, 574); a = np.asarray(src.crop(box)).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b); lum = (r + g + b) / 3
alpha = np.clip((lum - 95) * 3.2, 0, 255) * np.clip((sat - 35) * 0.2, 0, 1)
Image.fromarray(np.dstack([a.astype('uint8'), alpha.astype('uint8')]), 'RGBA').resize((192, 152), Image.LANCZOS).save(f'{OUT}/rose.webp', quality=92)
