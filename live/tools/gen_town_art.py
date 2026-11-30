#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""GENERATE THE TOWN'S ART — roofs, signs, ground and banners.

v3.62. `town.js` (v3.54) made a town a level you ride into, and it was drawn
in flat coloured rectangles: a roof was a tinted box with a glyph on it. That
was the right first pass and it is not a town.

WHAT THIS PRODUCES, and why each piece earns its place:

  roof-<service>.png   One per service, so a building is legible from the far
                       side of the street WITHOUT reading anything. This is the
                       cartridge rule the design borrowed and then did not
                       honour: you should know which building is the inn before
                       you walk in.
  sign-<service>.png   The hanging sign, drawn side-on, because a door with a
                       sign over it reads as a door and a door without one
                       reads as a gap in a wall.
  town-<kind>.png      The ground: cobble, flag, plaza, garden and thatch, so
                       a street is a surface rather than a fill colour.
  banner-<size>.png    Flown over a seat or a capital. The town's STATION,
                       visible from the gate.

EVERY PATH IS `assets/gen/`, which is the prefix `Game.getImg` routes through
the polyasset Sprite Ledger before it touches a loose PNG — so this art ships
inside `sprites.sld` and the town's whole appearance is a polyasset decode.
That is the difference the playbook note was written about, applied to the
newest thing in the game.

    python live/tools/gen_town_art.py
"""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'assets', 'gen'))
TILE = 64

KEYLINE = (10, 8, 14, 235)


def new(w=TILE, h=TILE):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))


def save(img, name):
    if not os.path.isdir(OUT):
        os.makedirs(OUT)
    path = os.path.join(OUT, name + '.png')
    img.save(path, 'PNG', optimize=True)
    return path


def keyline(img, thickness=1):
    """A dark edge, so a roof reads against a dark street."""
    a = img.split()[3]
    edge = a.filter(ImageFilter.MaxFilter(1 + 2 * thickness))
    outline = Image.new('RGBA', img.size, KEYLINE)
    outline.putalpha(edge)
    return Image.alpha_composite(outline, img)


def shade(c, f):
    return (max(0, min(255, int(c[0] * f))),
            max(0, min(255, int(c[1] * f))),
            max(0, min(255, int(c[2] * f))), c[3] if len(c) > 3 else 255)


# ---------------------------------------------------------------------------
# THE SERVICES, and how each one is meant to READ at a glance
# ---------------------------------------------------------------------------
SERVICES = {
    # id            roof colour        motif
    'market':    ((214, 176, 96),  'awning'),
    'tavern':    ((196, 132, 92),  'barrel'),
    'forge':     ((188, 96, 72),   'chimney'),
    'provender': ((132, 176, 116), 'sack'),
    'herald':    ((150, 190, 220), 'shield'),
    'inn':       ((140, 176, 210), 'gable'),
    'hall':      ((226, 190, 110), 'crenel'),
}


def roof(colour, motif, seed):
    """A roof seen from above: ridge, slope, and one thing that names it."""
    rng = random.Random(seed)
    img = new()
    d = ImageDraw.Draw(img)
    # Two slopes meeting at a ridge. The shading is what makes it read as a
    # roof rather than a rectangle.
    d.polygon([(0, 0), (TILE, 0), (TILE, TILE // 2), (0, TILE // 2)],
              fill=shade(colour, 0.78))
    d.polygon([(0, TILE // 2), (TILE, TILE // 2), (TILE, TILE), (0, TILE)],
              fill=shade(colour, 0.58))
    # Tiles, ruled along the slope.
    for y in range(4, TILE, 6):
        f = 0.9 if y < TILE // 2 else 0.72
        d.line([(0, y), (TILE, y)], fill=shade(colour, f), width=1)
    for x in range(0, TILE, 8):
        j = rng.randint(-1, 1)
        d.line([(x + j, 0), (x + j, TILE)], fill=shade(colour, 0.5), width=1)
    # The ridge.
    d.line([(0, TILE // 2), (TILE, TILE // 2)], fill=shade(colour, 1.25), width=2)

    if motif == 'chimney':
        d.rectangle([TILE - 22, 6, TILE - 8, 26], fill=(60, 52, 48, 255))
        d.rectangle([TILE - 24, 2, TILE - 6, 8], fill=(78, 68, 62, 255))
    elif motif == 'awning':
        for i in range(0, TILE, 10):
            d.rectangle([i, TILE - 14, i + 5, TILE - 2], fill=(226, 208, 170, 255))
    elif motif == 'barrel':
        d.ellipse([TILE // 2 - 12, TILE - 26, TILE // 2 + 12, TILE - 2],
                  fill=(120, 84, 56, 255), outline=(70, 50, 34, 255))
        d.line([(TILE // 2 - 12, TILE - 14), (TILE // 2 + 12, TILE - 14)],
               fill=(180, 150, 110, 255), width=2)
    elif motif == 'sack':
        d.ellipse([TILE // 2 - 11, TILE - 24, TILE // 2 + 11, TILE - 4],
                  fill=(196, 186, 150, 255), outline=(120, 112, 84, 255))
    elif motif == 'shield':
        d.polygon([(TILE // 2 - 10, 18), (TILE // 2 + 10, 18),
                   (TILE // 2 + 8, 34), (TILE // 2, 42), (TILE // 2 - 8, 34)],
                  fill=(226, 214, 190, 255), outline=(60, 60, 70, 255))
    elif motif == 'gable':
        d.polygon([(TILE // 2 - 14, TILE - 4), (TILE // 2, TILE - 24),
                   (TILE // 2 + 14, TILE - 4)], fill=shade(colour, 1.1))
    elif motif == 'crenel':
        for i in range(2, TILE - 8, 12):
            d.rectangle([i, 2, i + 7, 12], fill=shade(colour, 1.15))
    return keyline(img)


def sign(colour, motif, seed):
    """A hanging sign, side-on. A door with one reads as a door."""
    img = new(TILE, TILE // 2)
    d = ImageDraw.Draw(img)
    d.line([(TILE // 2, 0), (TILE // 2, 6)], fill=(70, 62, 56, 255), width=2)
    d.rectangle([10, 6, TILE - 10, TILE // 2 - 6],
                fill=shade(colour, 0.8), outline=(40, 34, 30, 255))
    cx, cy = TILE // 2, (TILE // 2 + 2) // 2 + 6
    if motif in ('awning', 'sack'):
        d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=shade(colour, 1.3))
    elif motif in ('barrel', 'gable'):
        d.rectangle([cx - 6, cy - 6, cx + 6, cy + 6], fill=shade(colour, 1.3))
    elif motif == 'chimney':
        d.polygon([(cx, cy - 7), (cx + 7, cy + 6), (cx - 7, cy + 6)],
                  fill=shade(colour, 1.35))
    else:
        d.polygon([(cx - 6, cy - 6), (cx + 6, cy - 6), (cx, cy + 7)],
                  fill=shade(colour, 1.35))
    return keyline(img)


GROUNDS = {
    'cobble': ((72, 70, 76), 'stones'),
    'flag':   ((88, 84, 80), 'slabs'),
    'plaza':  ((104, 98, 88), 'slabs'),
    'garden': ((66, 96, 62), 'growth'),
    'thatch': ((122, 104, 66), 'growth'),
}


def ground(colour, kind, seed):
    """A surface, not a fill colour."""
    rng = random.Random(seed)
    img = new()
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, TILE, TILE], fill=colour + (255,))
    if kind == 'stones':
        for _ in range(46):
            x, y = rng.randrange(TILE), rng.randrange(TILE)
            r = rng.randint(2, 5)
            d.ellipse([x, y, x + r, y + r], fill=shade(colour, rng.uniform(0.8, 1.25)))
    elif kind == 'slabs':
        for y in range(0, TILE, 16):
            off = 8 if (y // 16) % 2 else 0
            for x in range(-8, TILE, 16):
                d.rectangle([x + off + 1, y + 1, x + off + 14, y + 14],
                            fill=shade(colour, rng.uniform(0.9, 1.12)))
    else:
        for _ in range(70):
            x, y = rng.randrange(TILE), rng.randrange(TILE)
            d.line([(x, y), (x + rng.randint(-2, 2), y - rng.randint(2, 5))],
                   fill=shade(colour, rng.uniform(0.75, 1.3)), width=1)
    return img


def banner(size, seed):
    """Flown over a seat or a capital: the town's STATION, seen from the gate."""
    rng = random.Random(seed)
    img = new(TILE // 2, TILE)
    d = ImageDraw.Draw(img)
    base = {'seat': (200, 168, 96), 'capital': (226, 190, 110)}.get(size, (150, 150, 160))
    d.line([(4, 0), (4, TILE)], fill=(64, 58, 52, 255), width=3)
    pts = [(6, 6), (TILE // 2 - 2, 10), (TILE // 2 - 2, TILE - 16), (6, TILE - 10)]
    d.polygon(pts, fill=base + (255,))
    for i in range(3):
        y = 16 + i * 12
        d.line([(8, y), (TILE // 2 - 4, y + 2)],
               fill=shade(base, rng.uniform(0.7, 1.2)), width=2)
    if size == 'capital':
        d.polygon([(10, 14), (TILE // 2 - 6, 16), (TILE // 2 - 8, 26), (12, 24)],
                  fill=(250, 226, 150, 255))
    return keyline(img)


def main():
    made = []
    for i, (sid, (colour, motif)) in enumerate(sorted(SERVICES.items())):
        made.append(save(roof(colour, motif, 1000 + i), 'roof-' + sid))
        made.append(save(sign(colour, motif, 2000 + i), 'sign-' + sid))
    for i, (gid, (colour, kind)) in enumerate(sorted(GROUNDS.items())):
        made.append(save(ground(colour, kind, 3000 + i), 'town-' + gid))
    for i, size in enumerate(['seat', 'capital']):
        made.append(save(banner(size, 4000 + i), 'banner-' + size))
    print('%d town assets written to %s' % (len(made), OUT))
    for p in made:
        print('  ' + os.path.basename(p))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
