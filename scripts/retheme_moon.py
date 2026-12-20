#!/usr/bin/env python3
"""方案 B 月光星海: move the UI from royal purple to night-sky blue.

Every purple hue (about 238°–318°) is pulled toward star-sea blue (222°) with a little more saturation; gold, white,
pink tags, greens and reds are left alone. Applied to
  * colour literals in the stylesheets, the SVG frames and the CSS strings the scripts inject;
  * the UI pictures (frames, nav icons, header banner, home buttons, kit pieces).
Rules whose selector names UR keep their purple, so UR stays apart from R; puzzle orbs keep their colours.
`--text-only` redoes the colour literals without touching the pictures again. Character, monster and gear art are not touched.
Running it twice does nothing more: shifted colours are no longer purple."""
import colorsys, glob, os, re, sys
import numpy as np
import cv2

TARGET = 222.0


def weight(h):
    if 250 <= h <= 300: return 1.0
    if 238 <= h < 250: return (h - 238) / 12
    if 300 < h <= 318: return (318 - h) / 18
    return 0.0


def shift_rgb(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    w = weight(h * 360)
    if w == 0 or s < 0.04: return r, g, b
    h2 = (h * 360 + w * (TARGET - h * 360)) / 360
    s2 = min(1.0, s * (1 + 0.3 * w))
    r2, g2, b2 = colorsys.hsv_to_rgb(h2, s2, v)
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


UR_SEL = re.compile(r'(\bUR\b|rUR|r-UR|\.ur\b|rar-ur|\.r-ur|data-r="UR"|\.orb\.o\d|\.lgo\b)')   # UR rarity + puzzle orbs keep their colours


def shift_css(css):
    """Rule-aware: a declaration block whose selector mentions UR is kept as is."""
    out, i = [], 0
    for m in re.finditer(r'([^{}]*)\{([^{}]*)\}', css):
        out.append(css[i:m.start()])
        sel, body = m.group(1), m.group(2)
        out.append(sel + '{' + (body if UR_SEL.search(sel) else shift_text(body)) + '}')
        i = m.end()
    out.append(css[i:])
    return ''.join(out)


def shift_js(src):
    """Only the CSS strings handed to <style> elements: lines of a textContent assignment and its '+' continuations,
    or the body of a textContent template literal."""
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
    hsv = cv2.cvtColor(bgr.astype(np.float32) / 255, cv2.COLOR_BGR2HSV)  # H 0..360
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    w = np.clip(np.where(h < 250, (h - 238) / 12, np.where(h > 300, (318 - h) / 18, 1.0)), 0, 1)
    w[s < 0.04] = 0
    if w.max() == 0: return False
    hsv[..., 0] = h + w * (TARGET - h)
    hsv[..., 1] = np.minimum(1, s * (1 + 0.3 * w))
    out = (cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR) * 255 + 0.5).clip(0, 255).astype(np.uint8)
    if has_a: out = np.dstack([out, im[..., 3]])
    params = [cv2.IMWRITE_WEBP_QUALITY, 92] if path.endswith('.webp') else []
    cv2.imwrite(path, out, params)
    return True


def main():
    changed = []
    for p in sorted(glob.glob('dream-tea-party*.css')) + glob.glob('assets/*.svg') + glob.glob('img/ui/*.svg'):
        s = open(p, encoding='utf-8').read()
        t = shift_css(s) if p.endswith('.css') else shift_text(s)
        if t != s: open(p, 'w', encoding='utf-8').write(t); changed.append(p)
    for p in ['equipment-art.js', 'equipment-v2-ui.js', 'fight-stage-picker.js', 'monsters.js']:
        s = open(p, encoding='utf-8').read(); t = shift_js(s)
        if t != s: open(p, 'w', encoding='utf-8').write(t); changed.append(p)
    if '--text-only' in sys.argv: print(len(changed), 'files'); return
    imgs = []
    for d in ['assets/ui/btn', 'assets/ui/home', 'assets/ui/kit', 'assets/ui/nav', 'assets/ui/royal', 'img/ui']:
        imgs += [p for p in sorted(glob.glob(d + '/*.webp') + glob.glob(d + '/*.png'))
                 if not re.search(r'(rar-ur|gem-purple|el-dark)', os.path.basename(p))]
    for p in imgs:
        if shift_image(p): changed.append(p)
    print(len(changed), 'files'); print('\n'.join(changed))


if __name__ == '__main__':
    main()
