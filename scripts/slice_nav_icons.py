#!/usr/bin/env python3
"""Cut the five bottom-nav icons out of assets/ui/source/nav-icons.png (frames left out, no white edges).
Square icons get rounded corners, the centre summon crystal a circular mask. Output: assets/ui/nav/<name>.webp (192px)."""
import os
from PIL import Image, ImageDraw
src = Image.open('assets/ui/source/nav-icons.png').convert('RGB')
SIZE = 192
# (name, centre x, centre y, side, round?)  measured on the 2172x724 sheet
ICONS = [('battle', 255, 372, 244, False), ('team', 662, 372, 244, False), ('summon', 1090, 338, 276, True),
         ('dex', 1522, 372, 244, False), ('quest', 1930, 372, 244, False)]
os.makedirs('assets/ui/nav', exist_ok=True)
for name, cx, cy, side, circle in ICONS:
    h = side // 2
    im = src.crop((cx - h, cy - h, cx + h, cy + h)).resize((SIZE, SIZE), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (SIZE * 4, SIZE * 4), 0); d = ImageDraw.Draw(m)
    if circle: d.ellipse((0, 0, SIZE * 4 - 1, SIZE * 4 - 1), fill=255)
    else: d.rounded_rectangle((0, 0, SIZE * 4 - 1, SIZE * 4 - 1), radius=SIZE * 4 // 5, fill=255)
    im.putalpha(m.resize((SIZE, SIZE), Image.LANCZOS))
    im.save(f'assets/ui/nav/{name}.webp', 'WEBP', quality=90, method=6)
print('ok')
