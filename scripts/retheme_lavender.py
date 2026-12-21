#!/usr/bin/env python3
"""2026-12-21 暮光紫銀: move the moonlight blue-and-gold UI to lavender and silver
(reference sheet: assets/ui/source/ui-lavender-ref.png).

* star-sea blue (about 190°–255°) → lavender violet (262°), a little softer and lighter;
* gold trims (about 25°–65°, saturated) → silver with a faint lavender tint.
Applied to colour literals in the stylesheets / SVG frames / injected CSS strings, and to the UI pictures.
Kept as they are: puzzle orbs and element badges (their colour is the element), rarity plates and UR / SR / R rules,
the coloured bar fills (green / yellow / red, element bars) and monster / character / gear art.
Running it twice does nothing more: shifted colours are no longer blue or gold."""
import colorsys, glob, os, re, sys
import numpy as np
import cv2

LAV = 262.0


def band(h, a0, a1, b0, b1):
    """1 inside [a1, b0], tapering to 0 at a0 and b1."""
    if a1 <= h <= b0: return 1.0
    if a0 < h < a1: return (h - a0) / (a1 - a0)
    if b0 < h < b1: return (b1 - h) / (b1 - b0)
    return 0.0


def shift_hsv(h, s, v):
    wb = band(h, 185, 195, 250, 258) if s >= 0.06 else 0.0
    wg = band(h, 22, 30, 58, 68) if s >= 0.22 else 0.0
    if wb:
        h = h + wb * (LAV - h); s = s * (1 - 0.22 * wb); v = min(1.0, v * (1 + 0.12 * wb) + 0.02 * wb)
    elif wg:
        h = h + wg * (LAV - h); s = s * (1 - 0.86 * wg); v = min(1.0, v * (1 + 0.04 * wg))
    return h, s, v


def shift_rgb(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    h2, s2, v2 = shift_hsv(h * 360, s, v)
    if (h2, s2, v2) == (h * 360, s, v): return r, g, b
    r2, g2, b2 = colorsys.hsv_to_rgb((h2 % 360) / 360, s2, v2)
    return round(r2 * 255), round(g2 * 255), round(b2 * 255)


HEX = re.compile(r'#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b')
RGB = re.compile(r'rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})(\s*[,/][^)]*)?\)')


def hex_sub(m):
    t = m.group(1)
    if len(t) in (3, 4): full = ''.join(c * 2 for c in t[:3]); a = t[3] * 2 if len(t) == 4 else ''
    else: full = t[:6]; a = t[6:]
    r, g, b = (int(full[i:i + 2], 16) for i in (0, 2, 4))
    r2, g2, b2 = shift_rgb(r, g, b)
    if (r2, g2, b2) == (r, g, b): return m.group(0)
    return '#%02x%02x%02x%s' % (r2, g2, b2, a)


def rgb_sub(m):
    r, g, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
    r2, g2, b2 = shift_rgb(r, g, b)
    if (r2, g2, b2) == (r, g, b): return m.group(0)
    rest = m.group(4) or ''
    return f'rgba({r2},{g2},{b2}{rest})' if rest else f'rgb({r2},{g2},{b2})'


def shift_text(css):
    return RGB.sub(rgb_sub, HEX.sub(hex_sub, css))


KEEP_SEL = re.compile(r'(\bUR\b|\bSR\b|\bSSR\b|rUR|r-UR|r-SR|r-R\b|\.ur\b|rar-|data-r=|\.orb\.o\d|\.orb\.(enh|burn|lock)|\.orb > i|\.orb i\b|\.lgo\b|orb-dot|rt-orb|pc-orb|o-(red|blue|gold|purple|dark|heart|poison)|\.el-(fire|water|thunder|wind|ice|grass)|el-aura|el-sh|\.o\d|--o[12]|hp-g|pz-hp > i|pz-timer > i|u-hp > i|\.gold\b|eg-b|el-ic)', re.I)


def shift_css(css):
    out, i = [], 0
    for m in re.finditer(r'([^{}]*)\{([^{}]*)\}', css):
        out.append(css[i:m.start()])
        sel, body = m.group(1), m.group(2)
        out.append(sel + '{' + (body if KEEP_SEL.search(sel) else shift_text(body)) + '}')
        i = m.end()
    out.append(css[i:])
    return ''.join(out)


def shift_js(src):
    lines = src.split('\n'); out = []; in_css = False; in_tpl = False
    for ln in lines:
        if in_tpl:
            out.append(shift_css(ln)); in_tpl = '`' not in ln; continue
        if re.search(r'\.textContent\s*\+?=\s*`', ln) and ln.count('`') == 1:
            out.append(ln); in_tpl = True; continue
        if re.search(r'\.textContent\s*\+?=', ln):
            out.append(shift_css(ln)); in_css = ln.rstrip().endswith('+'); continue
        if in_css:
            out.append(shift_css(ln)); in_css = ln.rstrip().endswith('+'); continue
        out.append(ln)
    return '\n'.join(out)


def shift_image(path):
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if im is None: return False
    has_a = im.ndim == 3 and im.shape[2] == 4
    bgr = im[..., :3] if im.ndim == 3 else cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
    hsv = cv2.cvtColor(bgr.astype(np.float32) / 255, cv2.COLOR_BGR2HSV)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    def bandv(a0, a1, b0, b1):
        return np.clip(np.minimum((h - a0) / (a1 - a0), (b1 - h) / (b1 - b0)), 0, 1)
    wb = bandv(185, 195, 250, 258) * (s >= 0.06)
    wg = bandv(22, 30, 58, 68) * (s >= 0.22) * (wb == 0)
    if wb.max() == 0 and wg.max() == 0: return False
    h2 = h + wb * (LAV - h) + wg * (LAV - h)
    s2 = s * (1 - 0.22 * wb) * (1 - 0.86 * wg)
    v2 = np.minimum(1, v * (1 + 0.12 * wb + 0.04 * wg) + 0.02 * wb)
    out = (cv2.cvtColor(np.dstack([h2 % 360, s2, v2]).astype(np.float32), cv2.COLOR_HSV2BGR) * 255 + 0.5).clip(0, 255).astype(np.uint8)
    if has_a: out = np.dstack([out, im[..., 3]])
    cv2.imwrite(path, out, [cv2.IMWRITE_WEBP_QUALITY, 92] if path.endswith('.webp') else [])
    return True


SKIP_IMG = re.compile(r'^(orb-|el-|rar-|bar-hp-(green|yellow|red)|ebar-(red|gold|dark|blue|purple|heart|red2)|bar-el-|tag-lim|gem-)')


def main():
    changed = []
    for p in sorted(glob.glob('dream-tea-party*.css')) + glob.glob('assets/*.svg') + glob.glob('img/ui/*.svg'):
        s = open(p, encoding='utf-8').read()
        t = shift_css(s) if p.endswith('.css') else shift_text(s)
        if t != s: open(p, 'w', encoding='utf-8').write(t); changed.append(p)
    for p in ['equipment-art.js', 'equipment-v2-ui.js', 'fight-stage-picker.js', 'monsters.js', 'elements.js', 'equipment-dungeon.js']:
        s = open(p, encoding='utf-8').read(); t = shift_js(s)
        if t != s: open(p, 'w', encoding='utf-8').write(t); changed.append(p)
    if '--text-only' in sys.argv: print(len(changed), 'files'); return
    imgs = []
    for d in ['assets/ui/btn', 'assets/ui/home', 'assets/ui/kit', 'assets/ui/nav', 'assets/ui/royal', 'assets/ui/moon', 'assets/ui/spec', 'img/ui']:
        imgs += [p for p in sorted(glob.glob(d + '/*.webp') + glob.glob(d + '/*.png')) if not SKIP_IMG.search(os.path.basename(p))]
    for p in imgs:
        if shift_image(p): changed.append(p)
    print(len(changed), 'files')


if __name__ == '__main__':
    main()
