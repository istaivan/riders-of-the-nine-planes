#!/usr/bin/env python3
"""Fill leftover Ultima-blob enemies from their SNES family template.

A hue-rotate of a 16-bit sibling is the era's own trick (palette swap).
Never overwrites a sprite that is already SNES-sized (>=160px).
"""
from __future__ import annotations

import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
GEN = os.path.normpath(os.path.join(HERE, '..', 'assets', 'gen'))
SIZE = 192

# leftover blob -> (snes sibling, hue degrees)
FAMILY = {
    'ashmourner':   ('wraith', 40),
    'auditor':      ('clerkwraith', -15),
    'betweener':    ('clerkwraith', 80),
    'brineghast':   ('rimeshade', 30),
    'chainwarden':  ('sealwarden', -20),
    'chordling':    ('cinderling', 140),
    'cogwright':    ('brigand', -25),
    'drownedcob':   ('frostwolf', 40),
    'gildhound':    ('magmahound', 25),
    'governorcog':  ('deepcrawler', -40),
    'hushthing':    ('wraith', 160),
    'kilnwight':    ('gloamstalker', -50),
    'nodewisp':     ('cinderling', 160),
    'slagcrawler':  ('deepcrawler', 80),
}


def hue_rotate(im, deg):
    src = im.convert('RGBA')
    hsv = src.convert('RGB').convert('HSV')
    h, s, v = hsv.split()
    shift = int((deg % 360) * 255 / 360)
    h = h.point(lambda p: (p + shift) % 256)
    tinted = Image.merge('HSV', (h, s, v)).convert('RGBA')
    tinted.putalpha(src.split()[-1])
    return tinted


def is_snes(path):
    try:
        with Image.open(path) as im:
            return min(im.size) >= 160
    except Exception:
        return False


def main():
    n = 0
    for eid, (src_id, deg) in FAMILY.items():
        dest = os.path.join(GEN, f'enemy-{eid}.png')
        if is_snes(dest):
            continue
        src = os.path.join(GEN, f'enemy-{src_id}.png')
        if not is_snes(src):
            print('skip', eid, '- no SNES sibling', src_id)
            continue
        im = Image.open(src).convert('RGBA')
        if im.size != (SIZE, SIZE):
            im = im.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
        im = hue_rotate(im, deg)
        im.save(dest, optimize=True)
        print('palette-swap', eid, 'from', src_id)
        n += 1
    print(f'promoted {n} leftover blobs')
    return 0


if __name__ == '__main__':
    sys.exit(main())
