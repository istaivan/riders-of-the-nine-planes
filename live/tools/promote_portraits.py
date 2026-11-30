#!/usr/bin/env python3
"""Promote the 72 drawn busts from Ultima-blob to SNES-FF portrait bases.

Eighteen shoulders-up 16-bit faces (3 sets x 6) live as
`portrait-base-s{set}-f{face}.png`. Station 0 is the bare face. Stations
1-3 get a circlet / coronet / mantle drawn ON TOP, which is the same
middle-digit the game already reads. Missing bases are a hue-rotate of
the nearest sibling in the set — palette-swap, the era's own trick.

    python live/tools/promote_portraits.py
"""
from __future__ import annotations

import os
import sys

from PIL import Image, ImageDraw, ImageEnhance, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
GEN = os.path.normpath(os.path.join(HERE, '..', 'assets', 'gen'))

W, H = 240, 296
SETS, STATIONS, FACES = 3, 4, 6
GOLD = (232, 194, 104, 255)
PALE = (246, 226, 168, 255)
IRON = (122, 130, 142, 255)


def base_path(s, f):
    return os.path.join(GEN, f'portrait-base-s{s}-f{f}.png')


def hue_rotate(im, deg):
    """Rotate only the non-near-black pixels. Keeps the void behind them."""
    src = im.convert('RGBA')
    hsv = src.convert('RGB').convert('HSV')
    h, s, v = hsv.split()
    shift = int((deg % 360) * 255 / 360)
    h = h.point(lambda p: (p + shift) % 256)
    tinted = Image.merge('HSV', (h, s, v)).convert('RGBA')
    a = src.split()[-1]
    tinted.putalpha(a)
    return tinted


def ensure_bases():
    """Any missing face is a palette-swap of the nearest sibling that exists."""
    for s in range(SETS):
        have = [f for f in range(FACES) if os.path.isfile(base_path(s, f))]
        if not have:
            raise SystemExit(f'no SNES bases for set {s} in {GEN}')
        for f in range(FACES):
            dest = base_path(s, f)
            if os.path.isfile(dest):
                continue
            src_f = min(have, key=lambda x: abs(x - f))
            im = Image.open(base_path(s, src_f)).convert('RGBA')
            im = im.resize((W, H), Image.Resampling.LANCZOS)
            # Distinct but related: 40 degrees per face index step.
            im = hue_rotate(im, (f - src_f) * 40)
            im.save(dest)
            print('palette-swap', os.path.basename(dest), 'from', src_f)


def load_base(s, f):
    im = Image.open(base_path(s, f)).convert('RGBA')
    if im.size != (W, H):
        im = im.resize((W, H), Image.Resampling.LANCZOS)
    return im


def stamp_regalia(im, station):
    """Station is metal and mantle. The face is already the individual."""
    if station <= 0:
        return im
    d = ImageDraw.Draw(im)
    cx, top = W / 2, int(H * 0.10)
    head_w = 70
    if station == 1:
        d.rectangle([cx - head_w * 0.7, top + 18, cx + head_w * 0.7, top + 26], fill=GOLD)
        return im
    pts = 5 if station == 2 else 7
    rise = 16 if station == 2 else 26
    span = head_w * 1.6
    d.rectangle([cx - span / 2, top + 16, cx + span / 2, top + 26], fill=GOLD)
    for i in range(pts):
        x = cx - span / 2 + (span / (pts - 1)) * i
        d.polygon([(x - 6, top + 18), (x, top + 18 - rise), (x + 6, top + 18)], fill=GOLD)
        if station == 3:
            d.ellipse([x - 4, top - rise + 10, x + 4, top - rise + 20], fill=PALE)
    if station == 3:
        d.polygon([(18, H - 4), (48, int(H * 0.62)), (70, int(H * 0.66)), (28, H - 4)],
                  fill=GOLD)
        d.polygon([(W - 18, H - 4), (W - 48, int(H * 0.62)), (W - 70, int(H * 0.66)),
                   (W - 28, H - 4)], fill=GOLD)
        for i in range(7):
            x = cx - 54 + i * 16
            d.rectangle([x, int(H * 0.78), x + 10, int(H * 0.78) + 10], fill=GOLD)
    return im


def stamp_frame(im, station):
    edge = GOLD if station >= 2 else IRON
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], outline=edge, width=6)
    d.rectangle([8, 8, W - 9, H - 9], outline=(11, 11, 16, 220), width=2)
    return im


def write_panel(idx):
    s = idx // (STATIONS * FACES)
    station = (idx // FACES) % STATIONS
    face = idx % FACES
    im = load_base(s, face)
    stamp_regalia(im, station)
    stamp_frame(im, station)
    path = os.path.join(GEN, 'portrait-%02d.png' % idx)
    im.save(path, optimize=True)
    return path


def main():
    ensure_bases()
    n = 0
    for i in range(SETS * STATIONS * FACES):
        write_panel(i)
        n += 1
    print(f'wrote {n} SNES portrait panels into {GEN}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
