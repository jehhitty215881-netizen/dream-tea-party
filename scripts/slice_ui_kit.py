#!/usr/bin/env python3
"""Cut small UI pieces out of assets/ui/source/ui-kit.png into assets/ui/kit/*.webp.
Buttons / element badges keep their own frame and get a rounded or circular mask; stars and gems are cut out of
the dark background (soft alpha from brightness), so nothing of the sheet background shows."""
import os
import numpy as np
from PIL import Image, ImageDraw
src = Image.open('assets/ui/source/ui-kit.png').convert('RGB')
OUT = 'assets/ui/kit'; os.makedirs(OUT, exist_ok=True)
BTN = {'plus': (1261, 506, 1332, 574), 'lock': (1359, 506, 1431, 574), 'check': (1467, 506, 1539, 574), 'close': (1568, 506, 1641, 574)}
ELEM = {'fire': 1179, 'ice': 1257, 'leaf': 1331, 'thunder': 1405, 'water': 1479, 'dark': 1554, 'light': 1628}
CUT = {'star': (312, 712, 366, 766), 'gem-purple': (602, 706, 672, 790), 'gem-gold': (680, 706, 748, 790), 'gem-blue': (753, 706, 820, 790), 'gem-silver': (825, 706, 893, 790)}
def mask(size, circle, r=0.22):
    m = Image.new('L', (size * 4, size * 4), 0); d = ImageDraw.Draw(m)
    if circle: d.ellipse((2, 2, size * 4 - 3, size * 4 - 3), fill=255)
    else: d.rounded_rectangle((2, 2, size * 4 - 3, size * 4 - 3), radius=int(size * 4 * r), fill=255)
    return m.resize((size, size), Image.LANCZOS)
for k, box in BTN.items():
    im = src.crop(box).resize((96, 96), Image.LANCZOS).convert('RGBA'); im.putalpha(mask(96, False)); im.save(f'{OUT}/{k}.webp', 'WEBP', quality=92)
for k, cx in ELEM.items():
    cy, r = 624, 31
    im = src.crop((cx - r, cy - r, cx + r, cy + r)).resize((96, 96), Image.LANCZOS).convert('RGBA'); im.putalpha(mask(96, True)); im.save(f'{OUT}/el-{k}.webp', 'WEBP', quality=92)
for k, box in CUT.items():
    im = src.crop(box); a = np.asarray(im).astype(float)
    bg = np.median(np.concatenate([a[:2].reshape(-1, 3), a[-2:].reshape(-1, 3), a[:, :2].reshape(-1, 3), a[:, -2:].reshape(-1, 3)]), 0)
    dist = np.sqrt(((a - bg) ** 2).sum(2))
    alpha = np.clip((dist - 28) * 5, 0, 255).astype('uint8')
    rgba = np.dstack([a.astype('uint8'), alpha])
    out = Image.fromarray(rgba, 'RGBA'); w, h = out.size; s = 96 / max(w, h)
    out = out.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    c = Image.new('RGBA', (96, 96), (0, 0, 0, 0)); c.alpha_composite(out, ((96 - out.width) // 2, (96 - out.height) // 2)); c.save(f'{OUT}/{k}.webp', 'WEBP', quality=92)
print('ok', len(os.listdir(OUT)))
