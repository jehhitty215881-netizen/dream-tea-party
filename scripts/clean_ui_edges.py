#!/usr/bin/env python3
"""2026-12-22: clean the cut-out edges of the pill buttons and the bottom-nav pictures.
* drop stray slivers of neighbouring pieces (keep the biggest blob);
* pill buttons: one end of btn / btn-down still had corners of the next piece, so that end is mirrored from the clean end;
* dark jagged rim outside the silver frame is peeled off (a few px, stops at the bright frame);
* glowing versions get a soft fade instead of a jagged glow edge."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd


def load(p): return np.asarray(Image.open(p).convert('RGBA')).astype(np.float32).copy()
def lum(a): return a[..., :3] @ np.array([.299, .587, .114], np.float32)


def biggest(a):
    lab, n = nd.label(a[..., 3] > 12)
    if n > 1:
        big = 1 + int(np.argmax(nd.sum(a[..., 3] > 12, lab, range(1, n + 1))))
        a[..., 3] *= nd.binary_dilation(lab == big, iterations=1)
    return a


def peel(a, steps, thr=105):
    solid = np.pad(a[..., 3] > 30, 1); dark = np.pad(lum(a) < thr, 1)
    out = ~solid
    out = nd.binary_dilation(out, iterations=steps, mask=out | (solid & dark))[1:-1, 1:-1]
    al = np.where(out, 0, a[..., 3])
    a[..., 3] = np.minimum(al, nd.gaussian_filter(al, .7) * 1.25)
    return a


def feather(a, px, thr=190):
    d = nd.distance_transform_edt(np.pad(a[..., 3] > 30, 1))[1:-1, 1:-1]
    f = np.clip(d / px, 0, 1) ** 1.3
    a[..., 3] *= np.where(lum(a) > thr, np.maximum(f, .85 * (d > 2)), f)
    return a


def save(a, p): Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=95)


S, M = 'assets/ui/spec/', 'assets/ui/moon/'
a = load(S + 'btn.webp'); w = a.shape[1]; a[:, w - w // 2:] = a[:, :w // 2][:, ::-1]; save(peel(biggest(a), 7), S + 'btn.webp')
a = load(S + 'btn-down.webp'); w = a.shape[1]; a[:, :w // 2] = a[:, w - w // 2:][:, ::-1]; save(peel(biggest(a), 7), S + 'btn-down.webp')
save(feather(biggest(load(S + 'btn-on.webp')), 9), S + 'btn-on.webp')
for k in ['battle', 'team', 'summon', 'dex', 'quest']:
    save(peel(biggest(load(f'{M}nav-{k}.webp')), 9), f'{M}nav-{k}.webp')
    save(feather(biggest(load(f'{M}nav-{k}-on.webp')), 12), f'{M}nav-{k}-on.webp')
a = load(M + 'nav-summon-on.webp'); a[:, :29, 3] = 0; save(a, M + 'nav-summon-on.webp')   # sliver of the next piece
