#!/usr/bin/env python3
"""Home side buttons (活動 / 裝備 / 塔): cut each framed card out of its sheet background.
Finds the gold outer frame from brightness profiles, crops to it and applies a rounded mask that follows the frame,
so none of the striped background around the card remains. Output: assets/ui/home/<name>.webp (320px wide)."""
import numpy as np
from PIL import Image, ImageDraw
SRC = {'events': 'assets/ui/source/home-events.png', 'gear': 'assets/ui/source/home-gear.png', 'tower': 'assets/ui/source/home-tower.png'}
for name, path in SRC.items():
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(int); H, W, _ = a.shape
    L = a.mean(2); gold = (L > 170) & (a[..., 0] > a[..., 2] + 30)
    # outer frame: first/last strongly gold column on the middle third of rows, same for rows on the middle third of columns
    cols = gold[H // 3: 2 * H // 3].mean(0); rows = gold[:, W // 3: 2 * W // 3].mean(1)
    xs = np.where(cols > 0.5)[0]; ys = np.where(rows > 0.35)[0]
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    card = im.crop((x0, y0, x1 + 1, y1 + 1)); w, h = card.size
    S = 4; m = Image.new('L', (w * S, h * S), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w * S - 1, h * S - 1), radius=int(min(w, h) * 0.13 * S), fill=255)
    card = card.convert('RGBA'); card.putalpha(m.resize((w, h), Image.LANCZOS))
    out = card.resize((320, round(320 * h / w)), Image.LANCZOS); out.save(f'assets/ui/home/{name}.webp', 'WEBP', quality=90, method=6)
    print(name, (x0, y0, x1, y1), out.size)
