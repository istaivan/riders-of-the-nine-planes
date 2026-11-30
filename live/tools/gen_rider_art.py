#!/usr/bin/env python3
"""
gen_rider_art.py — procedural Pillow art for Rider of the Nine Planes (v0.75).

Lineage: the Pillow-raster pipeline proven on *Faithful or Fickle*
(`live/tools/gen_*.py`) — deterministic, seeded, re-runnable, byte-identical
output. Nothing here is downloaded; every pixel is computed.

WHAT IT MAKES  (all into live/assets/gen/, all lowercase, forward-slash paths)

  mount-<id>.png        8   heraldic creature cards for the mounts that have
                            no bespoke .webp portrait
  enemy-<id>.png       16   Ultima I–V register creature sprites, one per
                            enemy archetype
  tile-<plane>-<k>.png 36   9 planes x 4 terrain variants, CP437/Ultima flavour
  water-<plane>.png     9   animated-look liquid tiles (Ultima water register)
  prop-<name>.png      18   environmental props
  vfx-<name>.png       18   spell / impact / weather effect sprites
  item-<name>.png      16   relic + essence + pickup devices
                       ---
                       121 new raster assets

Design register (non-infringing homage, no assets or code taken from any of
these — only the *look* of an era):
  · Ultima I–V — chunky low-res tiles, hard black keylines, a tiny palette,
    front-facing symmetric creatures, dithered water, walled towns.
  · Code page 437 — the DOS glyph set that Dwarf Fortress made a house style;
    terrain here is built from CP437 shapes (░▒▓█ ─│┌┐└┘├┤┬┴┼ ♠♣ ≈ ~ ^ * etc).
  · Dwarf Fortress — biome colour logic, layered stone, savage vegetation.

USAGE
    python live/tools/gen_rider_art.py            # write everything
    python live/tools/gen_rider_art.py --check    # report only, write nothing
"""

import os
import sys
import math
import argparse
import colorsys
import zlib

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# --------------------------------------------------------------------------
# Paths. Forward slashes everywhere; itch.io serves from Linux and its file
# lookups are CASE-SENSITIVE, so every emitted name is lowercase ASCII.
# --------------------------------------------------------------------------
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'assets', 'gen'))

TILE = 64          # terrain tile edge, px
SPRITE = 96        # creature sprite edge, px
CARD_W, CARD_H = 192, 240   # mount card

# --------------------------------------------------------------------------
# Palette helpers. Ultima-era art lived on tiny palettes with hard keylines;
# we keep that discipline: quantise to a handful of steps per ramp.
# --------------------------------------------------------------------------
KEYLINE = (12, 10, 16, 255)

# --------------------------------------------------------------------------
# THE SEED. v5.41.
#
# This file's docstring has promised "deterministic, seeded, re-runnable,
# byte-identical output" since v0.75, and for every one of those versions it
# was FALSE. Eight generator families seeded numpy with
#
#     abs(hash((name, 'kind'))) % (2 ** 31)
#
# and CPython salts `hash()` of a str per process (PEP 456, on by default
# since 3.3). So `hash(('portrait', 3))` is a different number in every run:
# regenerating the art produced DIFFERENT PICTURES, and the only reason the
# shipped assets look stable is that nobody re-ran the generator and the
# packager copies files rather than making them.
#
# That is the same defect this project has now found ten times, in its purest
# form: a promise the source made and the artefact did not keep. It is worse
# here than usual because the whole argument for procedural art -- that you
# can throw the PNGs away and rebuild them -- is the promise that was broken.
#
# crc32 is not a good hash. It is a FIXED one, which is the only property that
# matters here, and it is in the standard library.
# --------------------------------------------------------------------------
def seed(*parts):
    """A stable 31-bit seed from any tuple of str/int. Never salted."""
    key = ''.join(str(p) for p in parts).encode('utf-8')
    return zlib.crc32(key) & 0x7fffffff



def hsv(h, s, v, a=255):
    r, g, b = colorsys.hsv_to_rgb(h % 1.0, max(0.0, min(1.0, s)), max(0.0, min(1.0, v)))
    return (int(r * 255), int(g * 255), int(b * 255), a)


def ramp(h, s, v, steps=4):
    """A small hard-stepped shading ramp, Ultima style."""
    return [hsv(h, s * (1.0 - 0.12 * i), v * (1.0 - 0.22 * i)) for i in range(steps)]


def new(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))


def save(img, name):
    os.makedirs(OUT, exist_ok=True)
    img.save(os.path.join(OUT, name), 'PNG', optimize=True)


def pixelate(img, factor):
    """Force a chunky, low-res look, then scale back up with NEAREST."""
    w, h = img.size
    small = img.resize((max(1, w // factor), max(1, h // factor)), Image.NEAREST)
    return small.resize((w, h), Image.NEAREST)


def keyline(img, thickness=1):
    """Hard black outline around the alpha silhouette — the Ultima signature."""
    a = img.split()[3]
    edge = a.filter(ImageFilter.MaxFilter(1 + 2 * thickness))
    outline = Image.new('RGBA', img.size, KEYLINE)
    outline.putalpha(Image.fromarray(
        np.clip(np.array(edge, dtype=np.int16) - np.array(a, dtype=np.int16), 0, 255).astype(np.uint8)))
    return Image.alpha_composite(outline, img)


# ==========================================================================
# 1. CP437 TERRAIN TILES — 9 planes x 4 variants.
#
# Each tile is a field colour, a dithered substrate, and a scatter of CP437
# shapes drawn as vector primitives (so no font dependency at build time).
# ==========================================================================

# (plane id, hue, sat, val, cp437 motif set)
PLANE_TERRAIN = [
    ('material', 0.32, 0.45, 0.34, ('grass', 'stone')),
    ('fire',     0.03, 0.72, 0.36, ('ash', 'magma')),
    ('frost',    0.55, 0.35, 0.52, ('snow', 'ice')),
    ('shadow',   0.74, 0.38, 0.24, ('void', 'obsidian')),
    ('verdant',  0.27, 0.58, 0.30, ('grass', 'bramble')),
    ('caverns',  0.08, 0.18, 0.18, ('stone', 'rubble')),
    ('bureau',   0.12, 0.48, 0.34, ('floorboard', 'brass')),
    ('nodes',    0.58, 0.48, 0.36, ('ice', 'crystal')),
    ('seal',     0.86, 0.42, 0.20, ('void', 'sigil')),
    # ---- v1.40: the Outer Eighteen's six families -----------------------
    ('gilded',   0.13, 0.55, 0.40, ('brass', 'floorboard')),
    ('salt',     0.50, 0.40, 0.34, ('snow', 'rubble')),
    ('cog',      0.09, 0.55, 0.34, ('brass', 'stone')),
    ('kiln',     0.95, 0.30, 0.26, ('ash', 'obsidian')),
    ('void',     0.63, 0.35, 0.22, ('void', 'crystal')),
    ('under',    0.90, 0.50, 0.18, ('sigil', 'obsidian')),
    # and three extra palettes of the home Nine, for variety within a family
    ('material2', 0.30, 0.35, 0.40, ('bramble', 'grass')),
    ('fire2',     0.06, 0.62, 0.42, ('magma', 'rubble')),
    ('frost2',    0.52, 0.28, 0.60, ('ice', 'snow')),
]

# Bayer 4x4 — the honest way to dither on a tiny palette.
BAYER4 = np.array([
    [0,  8,  2, 10],
    [12, 4, 14,  6],
    [3, 11,  1,  9],
    [15, 7, 13,  5],
], dtype=np.float64) / 16.0


def dither_field(w, h, c_lo, c_hi, rng, amount=0.5):
    """Bayer-dithered two-tone field — the CP437 ░▒▓ gradient, done in pixels."""
    tiles = (h // 4 + 1, w // 4 + 1)
    thresh = np.tile(BAYER4, tiles)[:h, :w]
    noise = rng.random((h, w)) * 0.35 + np.linspace(0, 1, h)[:, None] * 0.3
    mask = (noise > thresh * amount + (1 - amount) * 0.5)
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    arr[...] = np.array(c_lo, dtype=np.uint8)
    arr[mask] = np.array(c_hi, dtype=np.uint8)
    return Image.fromarray(arr, 'RGBA')


def cp437_motif(d, kind, x, y, s, cols, rng):
    """Draw one CP437-flavoured terrain mark at (x,y) with cell size s."""
    c0, c1, c2 = cols
    if kind == 'grass':
        # the CP437 quote/comma grass of every ASCII roguelike
        for _ in range(3):
            ox, oy = rng.integers(0, s), rng.integers(0, s)
            d.line([x + ox, y + oy + s * 0.35, x + ox + s * 0.12, y + oy], fill=c2, width=1)
    elif kind == 'stone':
        d.rectangle([x, y, x + s * 0.8, y + s * 0.6], fill=c1, outline=c0)
    elif kind == 'rubble':
        for _ in range(4):
            ox, oy = rng.integers(0, s), rng.integers(0, s)
            r = int(rng.integers(1, max(2, s // 5)))
            d.rectangle([x + ox, y + oy, x + ox + r, y + oy + r], fill=c1)
    elif kind == 'ash':
        for _ in range(5):
            ox, oy = rng.integers(0, s), rng.integers(0, s)
            d.point((x + ox, y + oy), fill=c2)
    elif kind == 'magma':
        # ≈ the CP437 approx-equals, as a crack of light
        d.line([x, y + s * 0.4, x + s, y + s * 0.3], fill=c2, width=2)
        d.line([x, y + s * 0.7, x + s, y + s * 0.6], fill=c2, width=1)
    elif kind == 'snow':
        for _ in range(4):
            ox, oy = rng.integers(0, s), rng.integers(0, s)
            d.point((x + ox, y + oy), fill=c2)
            d.point((x + ox + 1, y + oy), fill=c2)
    elif kind == 'ice':
        # ✷ / * star-fracture
        cx, cy = x + s / 2, y + s / 2
        for ang in range(0, 360, 60):
            d.line([cx, cy, cx + math.cos(math.radians(ang)) * s * 0.42,
                    cy + math.sin(math.radians(ang)) * s * 0.42], fill=c2, width=1)
    elif kind == 'void':
        d.ellipse([x + s * 0.3, y + s * 0.3, x + s * 0.6, y + s * 0.6], outline=c2)
    elif kind == 'obsidian':
        d.polygon([(x + s * 0.5, y), (x + s, y + s * 0.5), (x + s * 0.5, y + s), (x, y + s * 0.5)],
                  fill=c1, outline=c0)
    elif kind == 'bramble':
        px, py = x + rng.integers(0, s), y
        for _ in range(4):
            nx, ny = px + int(rng.integers(-3, 4)), py + s // 4
            d.line([px, py, nx, ny], fill=c2, width=1)
            px, py = nx, ny
    elif kind == 'floorboard':
        # ─│ box-drawing: the Bureau's parquet
        d.line([x, y + s * 0.5, x + s, y + s * 0.5], fill=c0, width=1)
        d.line([x + s * 0.5, y, x + s * 0.5, y + s], fill=c0, width=1)
    elif kind == 'brass':
        d.rectangle([x + 1, y + 1, x + s - 1, y + s - 1], outline=c2)
        d.point((x + s // 2, y + s // 2), fill=c2)
    elif kind == 'crystal':
        d.polygon([(x + s * 0.5, y + s * 0.1), (x + s * 0.8, y + s * 0.55),
                   (x + s * 0.5, y + s * 0.95), (x + s * 0.2, y + s * 0.55)],
                  fill=c1, outline=c2)
    elif kind == 'sigil':
        cx, cy = x + s / 2, y + s / 2
        d.arc([cx - s * 0.35, cy - s * 0.35, cx + s * 0.35, cy + s * 0.35], 0, 300, fill=c2, width=2)


def gen_terrain():
    n = 0
    for pid, h, s, v, motifs in PLANE_TERRAIN:
        for k in range(6):
            rng = np.random.default_rng(seed(pid, k, 'terrain'))
            r = ramp(h, s, v, 4)
            img = dither_field(TILE, TILE, r[3], r[2], rng, amount=0.55 + 0.1 * k)
            d = ImageDraw.Draw(img)
            motif = motifs[k % len(motifs)]
            cell = TILE // 4
            for gy in range(4):
                for gx in range(4):
                    if rng.random() < 0.72:
                        cp437_motif(d, motif, gx * cell, gy * cell, cell,
                                    (r[3], r[1], r[0]), rng)
            img = pixelate(img, 2)
            save(img, f'tile-{pid}-{k}.png')
            n += 1
    return n


# ==========================================================================
# 2. LIQUID TILES — Ultima's dithered water, one per plane.
# ==========================================================================

LIQUIDS = {
    # v1.40 — one per terrain palette, so every family has its own liquid.
    'gilded':   (0.12, 0.45, 0.42, 'ink'),
    'salt':     (0.52, 0.45, 0.44, 'brine'),
    'cog':      (0.08, 0.60, 0.40, 'coolant'),
    'kiln':     (0.96, 0.40, 0.34, 'slurry'),
    'void':     (0.64, 0.40, 0.30, 'nothing'),
    'under':    (0.90, 0.55, 0.28, 'chainwater'),
    'material2': (0.33, 0.40, 0.42, 'ford'),
    'fire2':     (0.04, 0.80, 0.50, 'magma'),
    'frost2':    (0.54, 0.35, 0.66, 'meltwater'),
    'material': (0.55, 0.55, 0.45, 'water'),
    'fire':     (0.02, 0.85, 0.55, 'magma'),
    'frost':    (0.53, 0.30, 0.70, 'meltwater'),
    'shadow':   (0.75, 0.45, 0.22, 'shadowpool'),
    'verdant':  (0.35, 0.50, 0.35, 'bog'),
    'caverns':  (0.50, 0.35, 0.28, 'deepwater'),
    'bureau':   (0.11, 0.35, 0.40, 'ink'),
    'nodes':    (0.58, 0.60, 0.55, 'aether'),
    'seal':     (0.88, 0.55, 0.30, 'unmaking'),
}


def gen_liquids():
    n = 0
    for pid, (h, s, v, name) in LIQUIDS.items():
        rng = np.random.default_rng(seed(pid, 'liquid'))
        r = ramp(h, s, v, 3)
        img = dither_field(TILE, TILE, r[2], r[1], rng, amount=0.75)
        d = ImageDraw.Draw(img)
        # ≈ and ~ waves, on two offset rows — pure Ultima
        for row in range(0, TILE, 10):
            off = (row // 10 % 2) * 6
            for cx in range(off, TILE, 16):
                d.arc([cx, row + 2, cx + 10, row + 8], 200, 340, fill=r[0], width=2)
        img = pixelate(img, 2)
        save(img, f'water-{pid}.png')
        n += 1
    return n


# ==========================================================================
# 3. CREATURE SPRITES — 16 enemies, Ultima I–V register.
#
# Every creature is a front-facing, roughly bilaterally symmetric silhouette
# built from a body plan, then hard-keylined and pixelated. Symmetry is what
# makes the era read correctly.
# ==========================================================================

# id, hue, sat, val, plan, horns/wings/legs flags
ENEMY_SPEC = [
    ('goblin',       0.28, 0.45, 0.55, 'biped',    dict(ears=True, weapon=True)),
    ('wolf',         0.09, 0.28, 0.55, 'quadruped', dict(tail=True)),
    ('brigand',      0.06, 0.45, 0.62, 'biped',    dict(cloak=True, weapon=True)),
    ('imp',          0.05, 0.80, 0.75, 'biped',    dict(horns=True, wings=True)),
    ('magmahound',   0.02, 0.85, 0.65, 'quadruped', dict(mane=True)),
    ('wraith',       0.75, 0.45, 0.60, 'amorphous', dict(hollow=True)),
    ('frostwolf',    0.55, 0.30, 0.85, 'quadruped', dict(tail=True, mane=True)),
    ('cinderling',   0.06, 0.85, 0.80, 'amorphous', dict(spark=True)),
    ('rimeshade',    0.55, 0.40, 0.80, 'amorphous', dict(hollow=True, spark=True)),
    ('gloamstalker', 0.72, 0.40, 0.45, 'biped',    dict(horns=True, cloak=True)),
    ('thornbeast',   0.25, 0.55, 0.50, 'quadruped', dict(horns=True, spikes=True)),
    ('stranglevine', 0.30, 0.45, 0.42, 'serpent',  dict(spikes=True)),
    ('deepcrawler',  0.10, 0.22, 0.42, 'arthropod', dict(legs=8)),
    ('clerkwraith',  0.13, 0.55, 0.62, 'biped',    dict(cloak=True, hollow=True)),
    ('nodewisp',     0.56, 0.60, 0.90, 'amorphous', dict(spark=True, hollow=True)),
    ('sealwarden',   0.90, 0.55, 0.55, 'biped',    dict(horns=True, wings=True, weapon=True)),
    # ---- v1.40: sixteen more ----
    ('tollman',      0.13, 0.50, 0.62, 'biped',     dict(cloak=True, weapon=True)),
    ('auditor',      0.12, 0.45, 0.58, 'biped',     dict(cloak=True, hollow=True)),
    ('gildhound',    0.14, 0.55, 0.60, 'quadruped', dict(tail=True, mane=True)),
    ('brineghast',   0.48, 0.45, 0.70, 'amorphous', dict(hollow=True, spark=True)),
    ('drownedcob',   0.52, 0.35, 0.55, 'quadruped', dict(mane=True, tail=True, hollow=True)),
    ('trenchmaw',    0.53, 0.55, 0.35, 'serpent',   dict(spikes=True, hollow=True)),
    ('cogwright',    0.09, 0.50, 0.58, 'biped',     dict(weapon=True, spikes=True)),
    ('pistonhound',  0.06, 0.60, 0.62, 'quadruped', dict(spikes=True, tail=True)),
    ('governorcog',  0.05, 0.65, 0.55, 'arthropod', dict(legs=6, spikes=True)),
    ('kilnwight',    0.95, 0.40, 0.52, 'biped',     dict(cloak=True, horns=True)),
    ('slagcrawler',  0.90, 0.30, 0.42, 'arthropod', dict(legs=8, spikes=True)),
    ('ashmourner',   0.93, 0.15, 0.62, 'amorphous', dict(hollow=True, cloak=True)),
    ('hushthing',    0.63, 0.35, 0.65, 'amorphous', dict(hollow=True)),
    ('chordling',    0.62, 0.45, 0.80, 'amorphous', dict(spark=True)),
    ('betweener',    0.64, 0.30, 0.50, 'biped',     dict(hollow=True, cloak=True)),
    ('chainwarden',  0.88, 0.50, 0.55, 'biped',     dict(horns=True, weapon=True, spikes=True)),
]


def draw_creature(d, plan, r, flags, w, h, rng):
    """Build a symmetric silhouette from a coarse body plan."""
    cx = w / 2
    base, mid, hi = r[2], r[1], r[0]

    if plan == 'biped':
        d.ellipse([cx - w * .22, h * .34, cx + w * .22, h * .74], fill=base)      # torso
        d.ellipse([cx - w * .15, h * .12, cx + w * .15, h * .40], fill=mid)       # head
        d.rectangle([cx - w * .30, h * .40, cx - w * .20, h * .66], fill=base)    # arms
        d.rectangle([cx + w * .20, h * .40, cx + w * .30, h * .66], fill=base)
        d.rectangle([cx - w * .17, h * .70, cx - w * .06, h * .92], fill=base)    # legs
        d.rectangle([cx + w * .06, h * .70, cx + w * .17, h * .92], fill=base)
    elif plan == 'quadruped':
        d.ellipse([cx - w * .34, h * .40, cx + w * .30, h * .70], fill=base)      # body
        d.ellipse([cx + w * .20, h * .28, cx + w * .46, h * .52], fill=mid)       # head
        for lx in (-.26, -.10, .06, .20):
            d.rectangle([cx + w * lx, h * .66, cx + w * (lx + .08), h * .90], fill=base)
        if flags.get('tail'):
            d.line([cx - w * .32, h * .48, cx - w * .48, h * .30], fill=base, width=max(2, w // 16))
        if flags.get('mane'):
            for a in range(-40, 60, 14):
                d.line([cx + w * .24, h * .34,
                        cx + w * .24 + math.cos(math.radians(a)) * w * .18,
                        h * .34 + math.sin(math.radians(a)) * h * .18], fill=hi, width=2)
    elif plan == 'serpent':
        py = h * .12
        px = cx
        pts = []
        for i in range(9):
            px = cx + math.sin(i * 0.9) * w * 0.26
            py = h * (.12 + i * .09)
            pts.append((px, py))
        for i, (px, py) in enumerate(pts):
            rr = w * (0.16 - i * 0.008)
            d.ellipse([px - rr, py - rr, px + rr, py + rr], fill=base if i % 2 else mid)
        d.ellipse([pts[0][0] - w * .14, pts[0][1] - h * .10,
                   pts[0][0] + w * .14, pts[0][1] + h * .10], fill=hi)
    elif plan == 'arthropod':
        d.ellipse([cx - w * .26, h * .34, cx + w * .26, h * .74], fill=base)
        d.ellipse([cx - w * .14, h * .18, cx + w * .14, h * .40], fill=mid)
        n = flags.get('legs', 6)
        for i in range(n // 2):
            t = h * (.40 + i * .10)
            d.line([cx - w * .22, t, cx - w * .46, t + h * .10], fill=base, width=max(2, w // 22))
            d.line([cx + w * .22, t, cx + w * .46, t + h * .10], fill=base, width=max(2, w // 22))
    else:  # amorphous
        for i in range(7):
            t = i / 6
            rr = w * (0.30 - 0.16 * t)
            yy = h * (0.24 + 0.52 * t)
            wob = math.sin(i * 1.7) * w * 0.06
            d.ellipse([cx - rr + wob, yy - rr * .8, cx + rr + wob, yy + rr * .8],
                      fill=base if i % 2 else mid)

    # ---- appendages shared across plans ----
    if flags.get('horns'):
        d.line([cx - w * .12, h * .16, cx - w * .24, h * .02], fill=hi, width=max(2, w // 20))
        d.line([cx + w * .12, h * .16, cx + w * .24, h * .02], fill=hi, width=max(2, w // 20))
    if flags.get('ears'):
        d.polygon([(cx - w * .15, h * .22), (cx - w * .34, h * .14), (cx - w * .15, h * .32)], fill=mid)
        d.polygon([(cx + w * .15, h * .22), (cx + w * .34, h * .14), (cx + w * .15, h * .32)], fill=mid)
    if flags.get('wings'):
        d.polygon([(cx - w * .20, h * .38), (cx - w * .48, h * .20),
                   (cx - w * .44, h * .56), (cx - w * .22, h * .56)], fill=mid)
        d.polygon([(cx + w * .20, h * .38), (cx + w * .48, h * .20),
                   (cx + w * .44, h * .56), (cx + w * .22, h * .56)], fill=mid)
    if flags.get('cloak'):
        d.polygon([(cx - w * .30, h * .34), (cx + w * .30, h * .34),
                   (cx + w * .38, h * .92), (cx - w * .38, h * .92)], fill=base)
    if flags.get('spikes'):
        for t in range(5):
            x = cx - w * .24 + t * w * .12
            d.polygon([(x, h * .40), (x + w * .05, h * .40), (x + w * .025, h * .24)], fill=hi)
    if flags.get('weapon'):
        d.line([cx + w * .30, h * .66, cx + w * .40, h * .16], fill=hi, width=max(2, w // 18))
        d.line([cx + w * .33, h * .28, cx + w * .47, h * .28], fill=hi, width=max(2, w // 26))
    if flags.get('hollow'):
        d.ellipse([cx - w * .09, h * .22, cx - w * .02, h * .30], fill=(255, 255, 255, 235))
        d.ellipse([cx + w * .02, h * .22, cx + w * .09, h * .30], fill=(255, 255, 255, 235))
    if flags.get('spark'):
        for _ in range(9):
            sx = cx + (rng.random() - .5) * w * .7
            sy = h * (.2 + rng.random() * .6)
            d.point((sx, sy), fill=(255, 255, 255, 240))


def _tenth_fold_specs():
    """The v6.40 TENTH-FOLD roster specs, derived by
    tools/emit_enemy_specs.mjs (name -> plan, colour -> h/s/v, tags -> flags)
    and read from the JSON it writes. Missing or unreadable file = no extras,
    fail-soft: the hand list above is still the whole plan."""
    p = os.path.normpath(os.path.join(HERE, 'enemy_specs.json'))
    if not os.path.isfile(p):
        return []
    try:
        import json
        with open(p, encoding='utf-8') as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return []


def gen_enemies():
    n = 0
    # The hand-tuned founding list first, then the tenth-fold wave.
    all_specs = list(ENEMY_SPEC) + [tuple(s) for s in _tenth_fold_specs()]
    for eid, h, s, v, plan, flags in all_specs:
        dest = os.path.join(OUT, f'enemy-{eid}.png')
        # v6.17 — SNES-register sprites are 192px. Never regress them to blobs.
        if os.path.isfile(dest):
            try:
                with Image.open(dest) as existing:
                    if min(existing.size) >= 160:
                        n += 1
                        continue
            except Exception:
                pass
        rng = np.random.default_rng(seed(eid, 'enemy'))
        img = new(SPRITE, SPRITE)
        d = ImageDraw.Draw(img)
        draw_creature(d, plan, ramp(h, s, v, 3), flags, SPRITE, SPRITE, rng)
        img = pixelate(img, 4)          # hard 24x24 logical resolution
        img = keyline(img, 1)
        save(img, f'enemy-{eid}.png')
        n += 1
    return n


# ==========================================================================
# 4. MOUNT CARDS — the 8 mounts without bespoke portraits.
#
# A card, not a bare sprite: an escutcheon-shaped field, the creature in the
# Ultima register, and a tincture border. Matches the heraldry module's look.
# ==========================================================================

MOUNT_SPEC = [
    ('stagbeetle', 0.28, 0.42, 0.46, 'arthropod', dict(horns=True, legs=6)),
    ('salamander', 0.05, 0.80, 0.65, 'serpent',   dict(spikes=True, spark=True)),
    ('naga',       0.47, 0.50, 0.60, 'serpent',   dict(hollow=True)),
    ('aurochs',    0.09, 0.35, 0.48, 'quadruped', dict(horns=True, tail=True)),
    ('roc',        0.60, 0.25, 0.82, 'biped',     dict(wings=True, ears=True)),
    ('colossus',   0.12, 0.55, 0.62, 'biped',     dict(weapon=True)),
    ('djinn',      0.08, 0.75, 0.80, 'amorphous', dict(spark=True, horns=True)),
    ('behemoth',   0.76, 0.45, 0.42, 'quadruped', dict(horns=True, spikes=True, mane=True)),
    # ---- v1.20: the Register's second half, 24 earned mounts --------------
    # Tier 5 - curiosities
    ('tuftbeak',      0.09, 0.40, 0.52, 'quadruped', dict(ears=True, mane=True, tail=True)),
    ('rustmuzzle',    0.07, 0.45, 0.48, 'quadruped', dict(ears=True, tail=True)),
    ('yondercat',     0.74, 0.42, 0.55, 'quadruped', dict(tail=True, spikes=True)),
    ('quivering',     0.27, 0.50, 0.50, 'amorphous', dict(hollow=True, spark=True)),
    ('delveshark',    0.10, 0.30, 0.45, 'serpent',   dict(spikes=True)),
    ('cockatricecob', 0.11, 0.55, 0.62, 'biped',     dict(ears=True, wings=True, spikes=True)),
    # Tier 6 - the Cavalier's own
    ('destrier',      0.12, 0.45, 0.72, 'quadruped', dict(mane=True, tail=True, spikes=True)),
    ('regnant',       0.04, 0.80, 0.70, 'quadruped', dict(mane=True, horns=True, spark=True)),
    ('sable',         0.60, 0.15, 0.80, 'biped',     dict(wings=True, weapon=True)),
    ('palfrey',       0.14, 0.12, 0.92, 'quadruped', dict(mane=True, tail=True)),
    ('tourney',       0.11, 0.48, 0.72, 'biped',     dict(wings=True, ears=True, weapon=True)),
    ('emeritus',      0.09, 0.22, 0.62, 'quadruped', dict(mane=True, tail=True)),
    # Tier 7 - merchant guild contraband
    ('caravan',       0.10, 0.32, 0.55, 'quadruped', dict(horns=True, tail=True, cloak=True)),
    ('tariff',        0.07, 0.70, 0.68, 'serpent',   dict(wings=True, spikes=True)),
    ('bondedroc',     0.62, 0.16, 0.88, 'biped',     dict(wings=True, ears=True)),
    ('consignment',   0.76, 0.45, 0.55, 'serpent',   dict(horns=True, spikes=True)),
    ('kelpie',        0.47, 0.52, 0.65, 'quadruped', dict(mane=True, tail=True, hollow=True)),
    ('marque',        0.06, 0.72, 0.66, 'quadruped', dict(wings=True, spikes=True, mane=True)),
    # Tier 8 - the sealed stable
    ('ninthrider',    0.88, 0.55, 0.60, 'quadruped', dict(mane=True, horns=True, cloak=True)),
    ('slade',         0.60, 0.08, 0.62, 'biped',     dict(weapon=True)),
    ('unmaking',      0.90, 0.62, 0.58, 'amorphous', dict(spark=True, hollow=True)),
    ('aurelsown',     0.13, 0.55, 0.95, 'quadruped', dict(mane=True, tail=True, spark=True)),
    ('veshsown',      0.58, 0.30, 0.92, 'quadruped', dict(mane=True, tail=True, wings=True)),
    ('firstridden',   0.85, 0.50, 0.48, 'arthropod', dict(horns=True, spikes=True, legs=8)),
    # ---- v1.40: the Outer Stables, the Nine's Own, and the Unridden ----
    ('gildedgrey', 0.13, 0.30, 0.85, 'quadruped', dict(mane=True,tail=True)),
    ('exchangebay', 0.09, 0.45, 0.62, 'quadruped', dict(mane=True,tail=True)),
    ('vaulthorse', 0.11, 0.35, 0.50, 'quadruped', dict(tail=True,cloak=True)),
    ('escrowdrake', 0.07, 0.65, 0.70, 'serpent', dict(wings=True,spikes=True)),
    ('auditsteed', 0.12, 0.40, 0.60, 'quadruped', dict(mane=True,hollow=True)),
    ('writwyrm', 0.13, 0.35, 0.80, 'serpent', dict(hollow=True)),
    ('shallowscob', 0.47, 0.45, 0.68, 'quadruped', dict(mane=True,tail=True)),
    ('drownedgrey', 0.52, 0.30, 0.55, 'quadruped', dict(mane=True,hollow=True)),
    ('trenchhorse', 0.53, 0.50, 0.38, 'quadruped', dict(tail=True,spikes=True)),
    ('saltkelpie', 0.48, 0.55, 0.70, 'quadruped', dict(mane=True,tail=True,hollow=True)),
    ('tidebull', 0.51, 0.35, 0.42, 'quadruped', dict(horns=True,tail=True)),
    ('brinenaga', 0.46, 0.50, 0.62, 'serpent', dict(hollow=True,spikes=True)),
    ('yardengine', 0.09, 0.50, 0.52, 'arthropod', dict(legs=6,spikes=True)),
    ('pistoncourser', 0.06, 0.60, 0.66, 'quadruped', dict(spikes=True,tail=True)),
    ('governorsteed', 0.05, 0.65, 0.58, 'quadruped', dict(horns=True,spikes=True,mane=True)),
    ('brassdray', 0.11, 0.40, 0.55, 'quadruped', dict(horns=True,tail=True,cloak=True)),
    ('clockdrake', 0.08, 0.60, 0.72, 'serpent', dict(wings=True,spark=True)),
    ('flywheelmare', 0.09, 0.50, 0.60, 'quadruped', dict(mane=True,spark=True)),
    ('ashmare', 0.94, 0.20, 0.62, 'quadruped', dict(mane=True,tail=True)),
    ('kilnhound', 0.96, 0.45, 0.60, 'quadruped', dict(tail=True,spark=True)),
    ('slagbeast', 0.90, 0.25, 0.40, 'quadruped', dict(horns=True,spikes=True)),
    ('firedwyrm', 0.95, 0.50, 0.66, 'serpent', dict(wings=True,spikes=True)),
    ('mournsteed', 0.93, 0.15, 0.58, 'quadruped', dict(cloak=True,mane=True)),
    ('clinkercolt', 0.92, 0.40, 0.50, 'quadruped', dict(spikes=True,tail=True)),
    ('hushmare', 0.63, 0.30, 0.68, 'quadruped', dict(mane=True,hollow=True)),
    ('chordhorse', 0.62, 0.40, 0.75, 'quadruped', dict(mane=True,spark=True)),
    ('betweenbeast', 0.64, 0.25, 0.52, 'amorphous', dict(hollow=True)),
    ('restsable', 0.66, 0.20, 0.40, 'amorphous', dict(hollow=True,cloak=True)),
    ('nullroc', 0.61, 0.20, 0.85, 'biped', dict(wings=True,ears=True)),
    ('chordling_m', 0.60, 0.45, 0.80, 'amorphous', dict(spark=True)),
    ('chainhorse', 0.88, 0.45, 0.55, 'quadruped', dict(tail=True,spikes=True)),
    ('nailmare', 0.90, 0.55, 0.60, 'quadruped', dict(horns=True,mane=True)),
    ('undermost_m', 0.87, 0.50, 0.42, 'quadruped', dict(horns=True,spikes=True,mane=True)),
    ('gallowsgrey', 0.89, 0.35, 0.50, 'quadruped', dict(mane=True,cloak=True)),
    ('lastlink', 0.88, 0.45, 0.48, 'arthropod', dict(legs=6,spikes=True)),
    ('firstsaddle', 0.13, 0.50, 0.82, 'biped', dict(weapon=True)),
    ('steppeking', 0.11, 0.30, 0.80, 'quadruped', dict(mane=True,tail=True)),
    ('ninefoldgrey', 0.14, 0.06, 0.95, 'quadruped', dict(mane=True,tail=True)),
    ('localpride', 0.28, 0.45, 0.65, 'quadruped', dict(mane=True,tail=True,horns=True)),
    ('homeward', 0.55, 0.30, 0.80, 'quadruped', dict(mane=True,tail=True)),
    ('ostlerspride', 0.12, 0.55, 0.75, 'biped', dict(wings=True,weapon=True)),
    ('ninthhorse', 0.88, 0.55, 0.70, 'quadruped', dict(mane=True,horns=True,spark=True)),
    ('unridden', 0.60, 0.05, 0.98, 'quadruped', dict(mane=True,tail=True,hollow=True)),
    ('firstmare', 0.12, 0.25, 0.88, 'quadruped', dict(mane=True,tail=True)),
    ('lastcavalier', 0.13, 0.50, 0.80, 'biped', dict(wings=True,weapon=True,ears=True)),
    ('thingbeneath', 0.86, 0.55, 0.40, 'arthropod', dict(legs=8,horns=True,spikes=True)),
    ('ninthstanchion', 0.88, 0.60, 0.62, 'biped', dict(weapon=True,spikes=True)),
    ('thelongway', 0.55, 0.25, 0.85, 'quadruped', dict(mane=True,tail=True,wings=True)),
]


def heraldic_field(rng, h, s, v, w, h_px):
    """A tinctured, patterned ground — so a generated card reads as *arms*,
    not as a sprite floating on a flat rectangle. Chequy / paly / rayonny,
    picked from the seed, in the mount's own hue."""
    dark = ramp(h, s * 0.55, v * 0.20, 3)
    lite = ramp(h, s * 0.42, v * 0.34, 3)
    img = Image.new('RGBA', (w, h_px), dark[2])
    d = ImageDraw.Draw(img)
    mode = int(rng.integers(0, 4))
    if mode == 0:                              # chequy
        cell = w // 6
        for r in range(h_px // cell + 1):
            for c in range(7):
                if (r + c) % 2:
                    d.rectangle([c * cell, r * cell, (c + 1) * cell, (r + 1) * cell], fill=lite[2])
    elif mode == 1:                            # paly
        cell = w // 8
        for c in range(0, 9, 2):
            d.rectangle([c * cell, 0, (c + 1) * cell, h_px], fill=lite[2])
    elif mode == 2:                            # rayonny — rays from the chief
        for a in range(0, 360, 18):
            x = w / 2 + math.cos(math.radians(a)) * w * 1.4
            y = h_px * 0.36 + math.sin(math.radians(a)) * w * 1.4
            d.polygon([(w / 2, h_px * 0.36), (x, y),
                       (x + math.cos(math.radians(a + 9)) * 40,
                        y + math.sin(math.radians(a + 9)) * 40)], fill=lite[2])
    else:                                      # barry-wavy
        for r in range(0, h_px, 22):
            d.chord([-20, r, w + 20, r + 22], 0, 180, fill=lite[2])
    return img


def shield_mask(w, h, inset=0):
    """A heater-shield alpha mask matching heraldry.js shieldPath()."""
    m = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(m)
    x0, y0 = inset, inset
    x1, y1 = w - inset, h - inset
    ww, hh = x1 - x0, y1 - y0
    # straight shoulders down to 52%, then a curve to a point in base
    pts = [(x0, y0), (x1, y0), (x1, y0 + hh * 0.52)]
    steps = 44
    for i in range(steps + 1):                       # dexter -> point (Bezier-ish)
        t = i / steps
        px = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * x1 + t ** 2 * (x0 + ww / 2)
        py = (1 - t) ** 2 * (y0 + hh * 0.52) + 2 * (1 - t) * t * (y0 + hh * 0.86) + t ** 2 * y1
        pts.append((px, py))
    for i in range(steps + 1):                       # point -> sinister
        t = i / steps
        px = (1 - t) ** 2 * (x0 + ww / 2) + 2 * (1 - t) * t * x0 + t ** 2 * x0
        py = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * (y0 + hh * 0.86) + t ** 2 * (y0 + hh * 0.52)
        pts.append((px, py))
    d.polygon(pts, fill=255)
    return m


def gen_mount_cards():
    """
    The eight mounts without painted portraits are given ARMS, not attempted
    paintings. That is the honest and the better-looking answer: heraldic
    beasts have always been flat, bold, high-contrast stylisations, so a
    stylised silhouette on a tinctured field reads as *deliberate design*
    rather than as a sprite that fell short of the painted portraits — and it
    ties the eight straight into the game's heraldry system.
    """
    n = 0
    for mid, h, s, v, plan, flags in MOUNT_SPEC:
        rng = np.random.default_rng(seed(mid, 'mount'))

        card = new(CARD_W, CARD_H)
        cd = ImageDraw.Draw(card)
        # dark ground behind the shield, so the card sits on the title screen
        cd.rectangle([0, 0, CARD_W, CARD_H], fill=(9, 8, 13, 255))

        SX, SY = 10, 12
        SW, SH = CARD_W - 20, CARD_H - 26

        # ---- 1. the field: a real tincture, patterned ----------------------
        field = heraldic_field(rng, h, s, v, SW, SH)

        # ---- 2. an ordinary across the field, for heraldic structure -------
        fd = ImageDraw.Draw(field)
        ord_col = hsv(h, max(0.0, s - 0.35), min(1.0, v + 0.42))
        which = int(rng.integers(0, 4))
        band = int(SW * 0.16)
        if which == 0:                                    # a fess
            fd.rectangle([0, SH // 2 - band // 2, SW, SH // 2 + band // 2], fill=ord_col)
        elif which == 1:                                  # a chevron
            fd.line([0, SH * 0.74, SW / 2, SH * 0.40], fill=ord_col, width=band)
            fd.line([SW / 2, SH * 0.40, SW, SH * 0.74], fill=ord_col, width=band)
        elif which == 2:                                  # a bend
            fd.line([0, 0, SW, SH], fill=ord_col, width=band)
        else:                                             # a chief
            fd.rectangle([0, 0, SW, int(SH * 0.26)], fill=ord_col)

        # ---- 3. the CHARGE: a flat, bold, high-contrast beast --------------
        # Drawn oversized then hard-thresholded to a pure silhouette — that
        # flatness is what makes a heraldic charge legible at 60px on a title
        # screen. It is placed at the FESS POINT and inset from the flanks so
        # the shield's curve never amputates it.
        CW, CH = int(SW * 0.72), int(SH * 0.62)
        beast = Image.new('RGBA', (CW * 3, CH * 3), (0, 0, 0, 0))
        bd = ImageDraw.Draw(beast)
        solid = (255, 255, 255, 255)
        draw_creature(bd, plan, [solid, solid, solid], flags, CW * 3, CH * 3, rng)
        beast = beast.resize((CW, CH), Image.LANCZOS)

        a = np.array(beast.split()[3])
        sil_small = Image.fromarray(((a > 96) * 255).astype(np.uint8), 'L')
        # thicken: a charge must have weight, not wire
        sil_small = sil_small.filter(ImageFilter.MaxFilter(3))

        sil = Image.new('L', (SW, SH), 0)
        sil.paste(sil_small, ((SW - CW) // 2, int(SH * 0.40) - CH // 2))

        # Tincture of the charge: measured against the field's own luminance so
        # it always contrasts. (The rule of tincture, enforced numerically.)
        fl = np.array(field.convert('L'), dtype=np.float64).mean()
        charge_col = (18, 16, 22, 255) if fl > 118 else hsv(h, max(0.0, s - 0.62), 0.99)
        charge = Image.new('RGBA', (SW, SH), charge_col)
        charge.putalpha(sil)
        # a hard keyline in the counter-tincture, offset — heraldic "shading"
        edge = sil.filter(ImageFilter.MaxFilter(5))
        outline = Image.new('RGBA', (SW, SH), (10, 9, 14, 255))
        outline.putalpha(Image.fromarray(
            np.clip(np.array(edge, dtype=np.int16) - np.array(sil, dtype=np.int16), 0, 255).astype(np.uint8)))
        field = Image.alpha_composite(field, outline)
        field = Image.alpha_composite(field, charge)

        # ---- 4. clip the whole thing to the escutcheon --------------------
        field.putalpha(shield_mask(SW, SH))
        card.paste(field, (SX, SY), field)

        # ---- 5. the shield's own double border, gold over black -----------
        edge_mask = shield_mask(SW, SH)
        ring = Image.fromarray(
            np.clip(np.array(edge_mask.filter(ImageFilter.MaxFilter(7)), dtype=np.int16)
                    - np.array(edge_mask, dtype=np.int16), 0, 255).astype(np.uint8), 'L')
        gold = Image.new('RGBA', (SW, SH), (232, 194, 104, 255))
        gold.putalpha(ring)
        card.paste(gold, (SX, SY), gold)

        save(card, f'mount-{mid}.png')
        n += 1
    return n


# ==========================================================================
# 5. PROPS, VFX, ITEMS.
# ==========================================================================

PROPS = [
    ('waystone',    0.10, 0.20, 0.50), ('cairn',       0.08, 0.15, 0.42),
    ('gibbet',      0.05, 0.25, 0.30), ('standing-stone', 0.62, 0.12, 0.44),
    ('watchfire',   0.06, 0.80, 0.70), ('bone-pile',   0.11, 0.12, 0.72),
    ('mushroom-ring', 0.85, 0.45, 0.55), ('ice-spire',  0.55, 0.35, 0.80),
    ('lava-vent',   0.02, 0.85, 0.62), ('filing-stack', 0.12, 0.40, 0.55),
    ('node-obelisk', 0.58, 0.55, 0.60), ('broken-lance', 0.07, 0.30, 0.52),
    ('feed-trough', 0.09, 0.28, 0.44), ('hitching-post', 0.08, 0.30, 0.46),
    ('seal-stanchion', 0.88, 0.50, 0.42), ('chain-anchor', 0.60, 0.10, 0.38),
    ('spore-bloom', 0.27, 0.60, 0.55), ('crawler-nest', 0.10, 0.25, 0.30),
    # ---- v1.40 ----
    ('toll-gate',    0.13, 0.50, 0.55), ('ledger-stack',  0.11, 0.40, 0.50),
    ('counting-desk',0.12, 0.35, 0.45), ('gilded-arch',   0.14, 0.55, 0.62),
    ('salt-pillar',  0.50, 0.20, 0.62), ('drowned-mast',  0.52, 0.35, 0.40),
    ('tide-marker',  0.48, 0.40, 0.50), ('coral-snag',    0.45, 0.50, 0.44),
    ('flywheel',     0.09, 0.55, 0.50), ('boiler',        0.05, 0.65, 0.48),
    ('pipe-stack',   0.08, 0.40, 0.42), ('governor-arm',  0.06, 0.60, 0.55),
    ('kiln-mouth',   0.96, 0.45, 0.40), ('slag-heap',     0.92, 0.20, 0.28),
    ('ash-cairn',    0.94, 0.15, 0.45), ('cooling-rack',  0.90, 0.30, 0.35),
    ('null-stone',   0.64, 0.30, 0.30), ('chain-anchor2', 0.88, 0.45, 0.35),
]

VFX = [
    ('charge-wake',   0.10, 0.55, 0.85), ('trample',      0.08, 0.40, 0.70),
    ('arcana-clash',  0.80, 0.60, 0.90), ('advantage-flash', 0.14, 0.70, 0.95),
    ('shatter',       0.55, 0.30, 0.90), ('portal-open',  0.75, 0.55, 0.80),
    ('essence-mote',  0.45, 0.60, 0.85), ('ward-bubble',  0.55, 0.45, 0.80),
    ('haste-streak',  0.15, 0.65, 0.90), ('empower-glow', 0.02, 0.70, 0.88),
    ('pyre',          0.04, 0.85, 0.85), ('freeze-crack', 0.54, 0.40, 0.92),
    ('bolt-arc',      0.52, 0.65, 0.95), ('unmaking-tear', 0.90, 0.60, 0.75),
    ('node-surge',    0.58, 0.60, 0.92), ('stamp-impact', 0.12, 0.55, 0.80),
    ('graze-spark2',  0.13, 0.70, 0.95), ('mastery-burst', 0.14, 0.60, 1.00),
    # ---- v1.40: the three new spells, the wardens, and the travel methods ----
    ('snare-wake',    0.27, 0.65, 0.75), ('snare-root',    0.30, 0.55, 0.60),
    ('cleave-left',   0.76, 0.60, 0.85), ('cleave-right',  0.76, 0.60, 0.85),
    ('sunder-core',   0.90, 0.70, 1.00), ('sunder-ring',   0.88, 0.60, 0.90),
    ('warden-brace',  0.60, 0.10, 0.55), ('warden-breach', 0.30, 0.65, 0.90),
    ('warden-wrath',  0.98, 0.70, 0.90), ('warden-fall',   0.85, 0.55, 0.80),
    ('moongate-open', 0.60, 0.55, 0.90), ('ley-tear',      0.90, 0.65, 0.85),
    ('stairs-glow',   0.55, 0.35, 0.80), ('toll-stamp',    0.13, 0.55, 0.85),
    ('brine-splash',  0.50, 0.50, 0.80), ('steam-vent',    0.07, 0.35, 0.90),
    ('kiln-flare',    0.95, 0.55, 0.85), ('hush-ripple',   0.63, 0.35, 0.75),
]

ITEMS = [
    ('essence',      0.45, 0.65, 0.85), ('heal-draught', 0.98, 0.55, 0.75),
    ('momentum-charm', 0.14, 0.70, 0.85), ('score-seal', 0.12, 0.55, 0.80),
    ('xp-rune',      0.72, 0.50, 0.80), ('ward-relic',  0.55, 0.40, 0.78),
    ('haste-relic',  0.16, 0.65, 0.85), ('empower-relic', 0.03, 0.70, 0.80),
    ('pyre-relic',   0.05, 0.85, 0.82), ('trailblazer',  0.10, 0.50, 0.75),
    ('frostplate',   0.55, 0.35, 0.82), ('warspur',      0.07, 0.55, 0.72),
    ('olive',        0.24, 0.50, 0.62), ('wingtip',      0.60, 0.20, 0.88),
    ('nightowl',     0.72, 0.35, 0.60), ('divining-rod', 0.10, 0.40, 0.70),
    # ---- v1.40 ----
    ('toll-chit',    0.13, 0.50, 0.80), ('bond-seal',    0.11, 0.45, 0.75),
    ('writ',         0.12, 0.30, 0.88), ('stamp-die',    0.10, 0.55, 0.70),
    ('brine-vial',   0.50, 0.55, 0.80), ('tide-charm',   0.47, 0.40, 0.75),
    ('cog-tooth',    0.08, 0.50, 0.72), ('governor-pin', 0.06, 0.60, 0.78),
    ('kiln-shard',   0.95, 0.50, 0.72), ('ash-phial',    0.92, 0.20, 0.68),
    ('null-token',   0.64, 0.30, 0.70), ('chord-fork',   0.60, 0.45, 0.85),
    ('chain-link',   0.88, 0.50, 0.70), ('nail-fragment',0.90, 0.60, 0.75),
    ('code-oath',    0.14, 0.60, 0.88), ('register-mark',0.12, 0.45, 0.90),
]


def gen_prop(name, h, s, v, size=80):
    rng = np.random.default_rng(seed(name, 'prop'))
    img = new(size, size)
    d = ImageDraw.Draw(img)
    r = ramp(h, s, v, 3)
    cx = size / 2
    # a plinth-and-mass silhouette, varied by a hash of the name
    k = seed(name) % 5
    if k == 0:
        d.polygon([(cx, size * .12), (cx + size * .26, size * .82),
                   (cx - size * .26, size * .82)], fill=r[1], outline=r[2])
    elif k == 1:
        d.rectangle([cx - size * .20, size * .22, cx + size * .20, size * .84], fill=r[1], outline=r[2])
        d.rectangle([cx - size * .30, size * .78, cx + size * .30, size * .90], fill=r[2])
    elif k == 2:
        for i in range(4):
            rr = size * (.26 - i * .05)
            yy = size * (.80 - i * .16)
            d.ellipse([cx - rr, yy - rr * .5, cx + rr, yy + rr * .5], fill=r[i % 3])
    elif k == 3:
        d.ellipse([cx - size * .28, size * .34, cx + size * .28, size * .88], fill=r[1], outline=r[2])
        d.line([cx, size * .34, cx, size * .08], fill=r[0], width=3)
    else:
        for i in range(5):
            a = i / 5 * math.tau
            d.polygon([(cx, size * .5),
                       (cx + math.cos(a) * size * .34, size * .5 + math.sin(a) * size * .34),
                       (cx + math.cos(a + .5) * size * .30, size * .5 + math.sin(a + .5) * size * .30)],
                      fill=r[i % 3])
    for _ in range(14):
        d.point((rng.integers(0, size), rng.integers(0, size)), fill=r[0])
    img = pixelate(img, 3)
    return keyline(img, 1)


def gen_vfx(name, h, s, v, size=96):
    rng = np.random.default_rng(seed(name, 'vfx'))
    img = new(size, size)
    d = ImageDraw.Draw(img)
    c = hsv(h, s, v)
    cx = cy = size / 2
    k = seed(name) % 4
    if k == 0:      # radial burst
        for i in range(26):
            a = rng.random() * math.tau
            l = size * (0.16 + rng.random() * 0.32)
            d.line([cx, cy, cx + math.cos(a) * l, cy + math.sin(a) * l],
                   fill=c[:3] + (int(90 + rng.random() * 140),), width=int(rng.integers(1, 4)))
    elif k == 1:    # concentric rings
        for i in range(5):
            rr = size * (0.08 + i * 0.085)
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr],
                      outline=c[:3] + (max(30, 200 - i * 38),), width=2)
    elif k == 2:    # forward wake (the charge)
        for i in range(12):
            t = i / 11
            d.arc([cx - size * .45 + t * size * .3, cy - size * (.4 - t * .22),
                   cx + size * .45 - t * size * .3, cy + size * (.4 - t * .22)],
                  200, 340, fill=c[:3] + (int(220 - t * 170),), width=3)
    else:           # jagged bolt
        px, py = cx, size * .06
        for _ in range(9):
            nx = px + (rng.random() - .5) * size * .34
            ny = py + size * .1
            d.line([px, py, nx, ny], fill=c[:3] + (230,), width=3)
            px, py = nx, ny
    img = img.filter(ImageFilter.GaussianBlur(0.6))
    return pixelate(img, 2)


def gen_item(name, h, s, v, size=48):
    rng = np.random.default_rng(seed(name, 'item'))
    img = new(size, size)
    d = ImageDraw.Draw(img)
    r = ramp(h, s, v, 3)
    cx = cy = size / 2
    k = seed(name) % 4
    if k == 0:
        d.polygon([(cx, size * .10), (cx + size * .26, cy), (cx, size * .90), (cx - size * .26, cy)],
                  fill=r[1], outline=r[0])
    elif k == 1:
        d.ellipse([cx - size * .28, cy - size * .28, cx + size * .28, cy + size * .28],
                  fill=r[1], outline=r[0])
        d.arc([cx - size * .16, cy - size * .16, cx + size * .16, cy + size * .16], 0, 260,
              fill=r[0], width=2)
    elif k == 2:
        d.rectangle([cx - size * .18, size * .16, cx + size * .18, size * .84], fill=r[1], outline=r[0])
        d.line([cx - size * .18, cy, cx + size * .18, cy], fill=r[0], width=2)
    else:
        for i in range(6):
            a = i / 6 * math.tau
            d.line([cx, cy, cx + math.cos(a) * size * .34, cy + math.sin(a) * size * .34],
                   fill=r[i % 3], width=3)
    for _ in range(5):
        d.point((rng.integers(0, size), rng.integers(0, size)), fill=r[0])
    img = pixelate(img, 2)
    return keyline(img, 1)


def gen_props_vfx_items():
    n = 0
    for name, h, s, v in PROPS:
        save(gen_prop(name, h, s, v), f'prop-{name}.png'); n += 1
    for name, h, s, v in VFX:
        save(gen_vfx(name, h, s, v), f'vfx-{name}.png'); n += 1
    for name, h, s, v in ITEMS:
        save(gen_item(name, h, s, v), f'item-{name}.png'); n += 1
    return n


# ==========================================================================
# 6. RULER PORTRAITS — the movers and shakers, as framed busts.
#
# 24 procedurally varied panels in three sets of eight (so the styles do not
# visually collide), each a shoulders-and-head bust in the Ultima register:
# hard keyline, tiny palette, an implied tabard, a hat or hood or coronet, and
# a ruled frame. The house tincture is applied OVER these at draw time, so
# twenty-four panels dress ninety-six possible houses without twins.
# ==========================================================================

PORTRAIT_W, PORTRAIT_H = 120, 148


PORTRAIT_SETS = 3          # 0 = m, 1 = f, 2 = neutral office
PORTRAIT_STATIONS = 4      # 0 commons, 1 gentle, 2 noble, 3 great
PORTRAIT_FACES = 6         # individuals within a station
PORTRAIT_PANELS = PORTRAIT_SETS * PORTRAIT_STATIONS * PORTRAIT_FACES   # 72


def _regalia(d, cx, top, head_w, head_h, station, cloth):
    """
    WHAT THE PICTURE TELLS YOU BEFORE YOU READ THE NAME. v5.41.

    The old panels varied by nothing that mattered: a random hue, a random
    head width, a coronet on a 30% coin flip. Twenty-four of them, and no two
    told you anything DIFFERENT -- which is why one bust could stand in for a
    hedge-serjeant and for the magnate holding four planes, and did.

    Station is drawn now. A reader who has seen three of these can tell a
    clerk from a peer across the standings page without reading a word of it,
    which is the whole job a portrait has on a table of nine rivals.
    """
    GOLD = (232, 194, 104, 255)
    PALE = (246, 226, 168, 255)
    if station == 0:
        return                                   # commons: bare-headed
    if station == 1:                             # gentle: a plain circlet
        d.rectangle([cx - head_w * 0.9, top + 2, cx + head_w * 0.9, top + 6], fill=GOLD)
        return
    # Noble and great both wear a coronet; the great wear a taller one, with
    # pearls, over a mantle and a collar of office.
    pts = 5 if station == 2 else 7
    rise = 9 if station == 2 else 15
    span = head_w * 1.9
    d.rectangle([cx - span / 2, top + 1, cx + span / 2, top + 6], fill=GOLD)
    for i in range(pts):
        x = cx - span / 2 + (span / (pts - 1)) * i
        d.polygon([(x - 4, top + 2), (x, top + 2 - rise), (x + 4, top + 2)], fill=GOLD)
        if station == 3:
            d.ellipse([x - 3, top - rise - 1, x + 3, top - rise + 5], fill=PALE)
    if station == 3:
        # A mantle over the shoulders, and a collar of linked plates.
        d.polygon([(cx - 56, PORTRAIT_H), (cx - 40, PORTRAIT_H * 0.62),
                   (cx - 30, PORTRAIT_H * 0.66), (cx - 44, PORTRAIT_H)], fill=cloth[2])
        d.polygon([(cx + 56, PORTRAIT_H), (cx + 40, PORTRAIT_H * 0.62),
                   (cx + 30, PORTRAIT_H * 0.66), (cx + 44, PORTRAIT_H)], fill=cloth[2])
        for i in range(7):
            x = cx - 27 + i * 9
            d.rectangle([x, PORTRAIT_H * 0.72, x + 6, PORTRAIT_H * 0.72 + 7], fill=GOLD)


def gen_portrait(idx):
    """
    One panel. `idx` decodes to (set, station, face) -- see PORTRAIT_PANELS.

    The set biases hair and headgear, the station draws the regalia, and the
    face is the individual. That ORDER matters: `visage.js` picks a panel by
    station first, so a rival who takes four planes between one look at the
    standings and the next is wearing a taller coronet when you come back,
    and nobody had to write a line of UI to say so.
    """
    setn = idx // (PORTRAIT_STATIONS * PORTRAIT_FACES)
    station = (idx // PORTRAIT_FACES) % PORTRAIT_STATIONS
    face = idx % PORTRAIT_FACES
    rng = np.random.default_rng(seed('portrait', setn, station, face))
    img = new(PORTRAIT_W, PORTRAIT_H)
    d = ImageDraw.Draw(img)

    hue = float(rng.random())
    skin = ramp(0.07 + rng.random() * 0.03, 0.28 + rng.random() * 0.22,
                0.42 + rng.random() * 0.45, 3)
    # Station reads in the CLOTH as well as the metal: a clerk is drab and a
    # magnate is saturated, because dye cost money and the era knew it.
    cloth = ramp(hue, 0.22 + station * 0.14 + rng.random() * 0.18,
                 0.24 + station * 0.09 + rng.random() * 0.22, 3)
    hair = ramp(rng.random(), 0.20 + rng.random() * 0.5, 0.16 + rng.random() * 0.6, 3)

    cx = PORTRAIT_W / 2
    # ---- shoulders / tabard ---------------------------------------------
    d.polygon([(cx - 46, PORTRAIT_H), (cx - 34, PORTRAIT_H * 0.66),
               (cx + 34, PORTRAIT_H * 0.66), (cx + 46, PORTRAIT_H)], fill=cloth[1])
    d.polygon([(cx - 12, PORTRAIT_H * 0.68), (cx, PORTRAIT_H * 0.80),
               (cx + 12, PORTRAIT_H * 0.68), (cx, PORTRAIT_H)], fill=cloth[0])

    # ---- neck + head ------------------------------------------------------
    d.rectangle([cx - 9, PORTRAIT_H * 0.56, cx + 9, PORTRAIT_H * 0.70], fill=skin[1])
    head_w = 25 + int(rng.integers(0, 6))
    head_h = 31 + int(rng.integers(0, 7))
    d.ellipse([cx - head_w, PORTRAIT_H * 0.24, cx + head_w, PORTRAIT_H * 0.24 + head_h * 2],
              fill=skin[0])

    # ---- features (a couple of pixels each; the era did not do more) ------
    eye_y = PORTRAIT_H * 0.24 + head_h * 0.85
    for ex in (-head_w * 0.42, head_w * 0.42):
        d.rectangle([cx + ex - 3, eye_y - 2, cx + ex + 3, eye_y + 2], fill=(20, 16, 22, 255))
    if face % 2 == 0:                                       # brows
        for ex in (-head_w * 0.42, head_w * 0.42):
            d.rectangle([cx + ex - 4, eye_y - 7, cx + ex + 4, eye_y - 5], fill=hair[2])
    d.rectangle([cx - 5, eye_y + head_h * 0.44, cx + 5, eye_y + head_h * 0.44 + 2],
                fill=skin[2])                               # mouth

    # ---- hair / headgear, biased by set ----------------------------------
    top = PORTRAIT_H * 0.24
    style = face % 3
    if setn == 0 and style < 2:                              # short, or a helm
        d.chord([cx - head_w - 2, top - 6, cx + head_w + 2, top + head_h * 1.5],
                180, 360, fill=hair[0])
        if face >= 3:                                        # beard
            d.chord([cx - head_w * 0.8, eye_y, cx + head_w * 0.8, eye_y + head_h * 1.1],
                    0, 180, fill=hair[1])
    elif setn == 1 and style < 3:                            # long, or a veil
        d.chord([cx - head_w - 3, top - 8, cx + head_w + 3, top + head_h * 1.6],
                180, 360, fill=hair[0])
        d.polygon([(cx - head_w - 3, top + head_h * 0.7), (cx - head_w - 9, PORTRAIT_H * 0.70),
                   (cx - head_w + 4, PORTRAIT_H * 0.70)], fill=hair[1])
        d.polygon([(cx + head_w + 3, top + head_h * 0.7), (cx + head_w + 9, PORTRAIT_H * 0.70),
                   (cx + head_w - 4, PORTRAIT_H * 0.70)], fill=hair[1])
    else:                                                    # an office: hat/hood
        d.polygon([(cx - head_w - 6, top + 10), (cx + head_w + 6, top + 10),
                   (cx + head_w - 2, top - 8), (cx - head_w + 2, top - 8)], fill=cloth[0])
        d.rectangle([cx - head_w - 8, top + 8, cx + head_w + 8, top + 14], fill=cloth[2])

    _regalia(d, cx, top, head_w, head_h, station, cloth)

    img = pixelate(img, 3)
    img = keyline(img, 1)

    # ---- the frame --------------------------------------------------------
    # Gold for a peer, iron for everybody else. The frame is the cheapest
    # channel on the panel and it was carrying nothing at all.
    edge = (232, 194, 104, 255) if station >= 2 else (122, 130, 142, 255)
    fr = new(PORTRAIT_W, PORTRAIT_H)
    fd = ImageDraw.Draw(fr)
    fd.rectangle([0, 0, PORTRAIT_W - 1, PORTRAIT_H - 1], outline=edge, width=3)
    fd.rectangle([4, 4, PORTRAIT_W - 5, PORTRAIT_H - 5], outline=(11, 11, 16, 220), width=1)
    return Image.alpha_composite(img, fr)


def gen_portraits():
    # v6.17 — SNES-register faces live as portrait-base-s{set}-f{face}.png.
    # If those bases exist, never regress to the ellipse-head generator.
    base0 = os.path.join(OUT, 'portrait-base-s0-f0.png')
    if os.path.isfile(base0):
        from promote_portraits import main as promote
        promote()
        return PORTRAIT_PANELS
    for i in range(PORTRAIT_PANELS):
        save(gen_portrait(i), 'portrait-%02d.png' % i)
    return PORTRAIT_PANELS


# ==========================================================================
# 6b. RETINUE BUSTS — the party pane's painterly plates. v6.42.
#
# The party pane used to draw every companion who had no school plate from
# the procedural SNES lattice (portrait-NN.png) — a footman, a guard, a
# lancer and Toby Esterhase wore four copies of the same line drawing, which
# is the "we lost the nice icons" complaint this closes. The Aura register
# (the painterly 256px busts, staged from the polyasset pipeline) already
# covered the schools that HAVE plates; this section paints the ones that
# did not, in the same register: smooth shading, a soft vignette, and the
# job read in the HEADGEAR the way the school busts read it in the cloth.
#
# Painted at 4x and downscaled so the shading is smooth (the painterly
# trick: the low-res look is a LACK of keyline and pixelate, not more of
# them).
# ==========================================================================

BUST_W, BUST_H = 256, 256
BUST_SCALE = 4

# (slug, headgear, hue, blurb) — slug is the visage.js tradeSlug of the job.
JOB_BUST_SPEC = [
    ('retainer',        'hood',    0.09, 'a footman, hood up against the wind'),
    ('veteranretainer', 'hood',    0.10, 'a footman who has been paid in scars'),
    ('guard',           'kettle',  0.58, 'a guard in a kettle helm'),
    ('lancer',          'sallet',  0.02, 'a lancer in a sallet'),
    ('spear',           'cap',     0.05, 'a spearman'),
    ('bill',            'hood',    0.06, 'a billman'),
    ('sling',           'cap',     0.12, 'a slinger'),
    ('arbalest',        'helm',    0.14, 'an arbalester in a full helm'),
    ('sap',             'mask',    0.08, 'a sapper with a mask of the works'),
    ('serjeant',        'plume',   0.03, 'a serjeant with a plume'),
    ('thief',           'mask',    0.79, 'a thief who shows you nothing'),
    ('bard',            'feather', 0.86, 'a bard with a feather'),
    ('household',       'cap',     0.15, 'a household man'),
    # v6.43 — THE TIDES. The naval line: oilskin sou'westers, sea-blue, the
    # whole four read as water-folk at a glance.
    ('oarsman',         'sou',     0.56, 'an oarsman in an oilskin cap'),
    ('bosun',           'sou',     0.54, 'a bosun, cap and a calling voice'),
    ('navigator',       'sou',     0.50, 'a navigator with the stars by heart'),
    ('shipmaster',      'sou',     0.48, 'a shipmaster in a gold-banded cap'),
]


def _soft_ellipse(d, box, fill, steps=10, spread=0.85):
    """Draw an ellipse as many thin concentric rings, so the edge feathers
    into the background instead of keylining — the painterly move."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    for i in range(steps):
        t = 1.0 - (i / max(1, steps - 1)) * spread
        inset = (1 - t) * 0.5
        cx0 = x0 + w * inset; cy0 = y0 + h * inset
        cx1 = x1 - w * inset; cy1 = y1 - h * inset
        a = int(255 * (t ** 2) / (steps * 2.2))
        d.ellipse([cx0, cy0, cx1, cy1], fill=fill[:3] + (a,))


def draw_job_bust(gear, hue):
    S = BUST_SCALE
    W, H = BUST_W * S, BUST_H * S
    img = new(W, H)
    d = ImageDraw.Draw(img)

    # ---- the vignette: a warm dark ground that falls away from the face ----
    bg = hsv(0.63, 0.25, 0.10)
    for r in range(H // 2, 0, -1):
        a = int(26 * (r / (H // 2)) ** 1.5)
        d.ellipse([W / 2 - r, H / 2 - r * 1.1, W / 2 + r, H / 2 + r * 1.1],
                  fill=(bg[0], bg[1], bg[2], a))

    skin = ramp(0.045 + (hue % 0.5) * 0.02, 0.42, 0.62, 5)
    cloth = ramp(hue, 0.34, 0.42, 5)
    hair = ramp(hue + 0.08, 0.5, 0.30, 4)
    metal = ramp(0.60, 0.12, 0.55, 4)

    cx = W / 2

    # ---- shoulders and tunic ----------------------------------------------
    _soft_ellipse(d, [cx - W * 0.34, H * 0.52, cx + W * 0.34, H * 1.06],
                  cloth[1], steps=24, spread=0.92)
    _soft_ellipse(d, [cx - W * 0.26, H * 0.60, cx + W * 0.26, H * 1.02],
                  cloth[2], steps=18, spread=0.90)
    # a collar, lit from above-left
    _soft_ellipse(d, [cx - W * 0.20, H * 0.54, cx + W * 0.20, H * 0.74],
                  cloth[0], steps=12, spread=0.86)

    # ---- neck -------------------------------------------------------------
    d.rectangle([cx - W * 0.065, H * 0.42, cx + W * 0.065, H * 0.62], fill=skin[2])
    _soft_ellipse(d, [cx - W * 0.09, H * 0.40, cx + W * 0.09, H * 0.66],
                  skin[1], steps=10, spread=0.80)

    # ---- head -------------------------------------------------------------
    hw, hh = W * 0.155, H * 0.19
    top = H * 0.16
    # the skull, shaded: light from the upper left
    _soft_ellipse(d, [cx - hw, top, cx + hw, top + hh * 2.1], skin[0], steps=22, spread=0.94)
    _soft_ellipse(d, [cx - hw * 0.9, top + hh * 0.5, cx + hw * 0.9, top + hh * 2.2],
                  skin[1], steps=14, spread=0.90)
    # jaw shadow
    _soft_ellipse(d, [cx - hw * 0.8, top + hh * 1.5, cx + hw * 0.8, top + hh * 2.3],
                  skin[3], steps=8, spread=0.82)
    # cheek light
    _soft_ellipse(d, [cx - hw * 0.72, top + hh * 0.95, cx - hw * 0.18, top + hh * 1.75],
                  skin[0], steps=6, spread=0.70)

    eye_y = top + hh * 1.28
    for ex in (-hw * 0.40, hw * 0.40):
        d.ellipse([cx + ex - W * 0.016, eye_y - H * 0.010, cx + ex + W * 0.016, eye_y + H * 0.012],
                  fill=(18, 14, 20, 255))
        d.ellipse([cx + ex - W * 0.006, eye_y - H * 0.008, cx + ex + W * 0.006, eye_y + H * 0.002],
                  fill=(210, 200, 190, 255))
    # brows
    for ex in (-hw * 0.40, hw * 0.40):
        d.line([cx + ex - W * 0.020, eye_y - H * 0.030, cx + ex + W * 0.020, eye_y - H * 0.026],
               fill=hair[1], width=int(H * 0.008))
    # nose and mouth, hinted not drawn
    d.ellipse([cx - W * 0.008, eye_y + H * 0.055, cx + W * 0.008, eye_y + H * 0.085],
              fill=skin[3])
    d.ellipse([cx - W * 0.030, eye_y + H * 0.085, cx + W * 0.030, eye_y + H * 0.115],
              fill=skin[3])

    # ---- hair, behind the gear --------------------------------------------
    _soft_ellipse(d, [cx - hw * 1.04, top - H * 0.02, cx + hw * 1.04, top + hh * 1.5],
                  hair[0], steps=16, spread=0.92)

    # ---- the headgear, which is the JOB -----------------------------------
    if gear in ('hood', 'feather'):
        # a soft hood that frames the face
        _soft_ellipse(d, [cx - hw * 1.12, top - H * 0.04, cx + hw * 1.12, top + hh * 2.2],
                      cloth[0], steps=20, spread=0.94)
        # the face shows through the hood's opening
        _soft_ellipse(d, [cx - hw * 0.82, top + hh * 0.15, cx + hw * 0.82, top + hh * 2.05],
                      skin[0], steps=16, spread=0.92)
        if gear == 'feather':
            d.polygon([(cx + hw * 0.55, top - H * 0.02), (cx + hw * 1.35, top - H * 0.13),
                       (cx + hw * 0.62, top + H * 0.10)], fill=hsv(0.02, 0.6, 0.85))
            d.polygon([(cx + hw * 0.55, top - H * 0.02), (cx + hw * 1.15, top - H * 0.10),
                       (cx + hw * 0.60, top + H * 0.06)], fill=hsv(0.02, 0.5, 0.60))
    elif gear == 'kettle':
        # the guard's kettle helm: a bowl and a brim all round
        _soft_ellipse(d, [cx - hw * 1.10, top - H * 0.05, cx + hw * 1.10, top + hh * 0.85],
                      metal[1], steps=18, spread=0.94)
        _soft_ellipse(d, [cx - hw * 1.24, top + hh * 0.55, cx + hw * 1.24, top + hh * 0.80],
                      metal[0], steps=10, spread=0.90)
        # a nasal
        d.rectangle([cx - W * 0.008, top + hh * 0.35, cx + W * 0.008, top + hh * 1.05],
                    fill=metal[2])
    elif gear == 'sallet':
        # the lancer's sallet: a swept bowl and a tail
        _soft_ellipse(d, [cx - hw * 1.08, top - H * 0.06, cx + hw * 1.08, top + hh * 1.0],
                      metal[0], steps=18, spread=0.94)
        _soft_ellipse(d, [cx - hw * 0.75, top + hh * 0.72, cx + hw * 0.75, top + hh * 1.05],
                      metal[1], steps=8, spread=0.85)
        # the face slot
        d.rectangle([cx - hw * 0.55, top + hh * 0.55, cx + hw * 0.55, top + hh * 1.30],
                    fill=(10, 10, 14, 255))
    elif gear == 'helm':
        # a full helm: metal all the way down, one eye-slit
        _soft_ellipse(d, [cx - hw * 1.08, top - H * 0.06, cx + hw * 1.08, top + hh * 2.2],
                      metal[1], steps=22, spread=0.95)
        d.rectangle([cx - W * 0.075, eye_y - H * 0.008, cx + W * 0.075, eye_y + H * 0.012],
                    fill=(8, 8, 12, 255))
    elif gear == 'cap':
        _soft_ellipse(d, [cx - hw * 1.06, top - H * 0.05, cx + hw * 1.06, top + hh * 0.55],
                      cloth[0], steps=14, spread=0.92)
        d.ellipse([cx - hw * 0.98, top + hh * 0.42, cx + hw * 0.98, top + hh * 0.62],
                  fill=cloth[2])
    elif gear == 'plume':
        # a serjeant: open helm and a plume, so he reads at a glance
        _soft_ellipse(d, [cx - hw * 1.06, top - H * 0.05, cx + hw * 1.06, top + hh * 0.8],
                      metal[0], steps=16, spread=0.93)
        d.polygon([(cx, top - H * 0.10), (cx + W * 0.045, top - H * 0.16),
                   (cx + W * 0.015, top - H * 0.22), (cx, top - H * 0.05)],
                  fill=hsv(0.0, 0.7, 0.85))
    elif gear == 'mask':
        # sapper or thief: a cloth band across the eyes, the rest unreadable
        d.rectangle([cx - hw * 0.95, eye_y - H * 0.030, cx + hw * 0.95, eye_y + H * 0.035],
                    fill=cloth[2])
        d.rectangle([cx - hw * 0.95, eye_y + H * 0.020, cx + hw * 0.95, eye_y + H * 0.050],
                    fill=cloth[0])
        # eyes just above the band
        for ex in (-hw * 0.40, hw * 0.40):
            d.ellipse([cx + ex - W * 0.012, eye_y - H * 0.022, cx + ex + W * 0.012, eye_y - H * 0.004],
                      fill=(14, 12, 16, 255))
    elif gear == 'sou':
        # a sou'wester: rounded oilskin cap, the brim swept long at the nape
        _soft_ellipse(d, [cx - hw * 1.12, top - H * 0.07, cx + hw * 1.12, top + hh * 0.75],
                      cloth[1], steps=16, spread=0.94)
        _soft_ellipse(d, [cx - hw * 0.95, top + hh * 0.52, cx + hw * 0.95, top + hh * 0.80],
                      cloth[0], steps=8, spread=0.88)
        # the brim: a low curve over the brow, deep at the nape
        d.arc([cx - hw * 1.20, top - H * 0.05, cx + hw * 1.20, top + hh * 1.05],
              start=200, end=340, fill=cloth[2], width=int(H * 0.012))
        # a band of the sea: a lighter stroke where the cap meets the brim
        d.line([cx - hw * 0.92, top + hh * 0.62, cx + hw * 0.92, top + hh * 0.62],
               fill=cloth[3], width=int(H * 0.006))

    img = img.resize((BUST_W, BUST_H), Image.Resampling.LANCZOS)
    return Image.alpha_composite(new(BUST_W, BUST_H), img).convert('RGB')


def gen_job_busts():
    n = 0
    for slug, gear, hue, blurb in JOB_BUST_SPEC:
        save(draw_job_bust(gear, hue), f'aura-retinue-{slug}.png')
        n += 1
    print('  retinue busts:')
    for slug, gear, hue, blurb in JOB_BUST_SPEC:
        print(f'    aura-retinue-{slug}.png  — {blurb}')
    return n


# ==========================================================================
# 6. TRADE ICONS - one emblem per profession. v5.41.
#
# The party pane, the muster roll, the retinue lines and the org chart all
# print a JOB, and every one of them printed it as bare text next to a
# portrait that (until this version) was the same bust for everybody. A
# retinue of eighteen was eighteen rows of grey words.
#
# An emblem is the cheapest thing that fixes that, and it is the right
# register for the game: this is a world that already communicates by
# heraldry, so a billman's bill on a shield-shaped ground is not a UI
# affordance bolted on, it is the same language the arms are drawn in.
#
# One icon per job in `BANDS`, plus the six hireable RECRUIT trades. Drawn as
# primitives, keylined, pixelated to the same chunk size as everything else,
# so they sit beside the portraits rather than on top of them.
# ==========================================================================

ICON = 40          # trade icon edge, px

# (job-slug, motif, hue) - the slug is lowercased job with spaces stripped,
# which is exactly what `tradeIcon()` in visage.js computes at runtime.
TRADE_SPEC = [
    ('retainer',        'chevron1', 0.09),
    ('veteranretainer', 'chevron2', 0.09),
    ('guard',           'shield',   0.58),
    ('bulwark',         'tower',    0.58),
    ('lancer',          'lance',    0.02),
    ('spear',           'spear',    0.05),
    ('bill',            'bill',     0.06),
    ('sling',           'sling',    0.12),
    ('arbalest',        'bow',      0.14),
    ('sap',             'pick',     0.08),
    ('serjeant',        'chevron3', 0.03),
    ('officer',         'baton',    0.03),
    ('healer',          'cup',      0.42),
    ('whitemage',       'cup',      0.50),
    ('magus',           'star',     0.74),
    ('bard',            'harp',     0.86),
    ('bureau',          'seal',     0.11),
    ('loremaster',      'book',     0.62),
    ('scout',           'eye',      0.30),
    ('seeker',          'compass',  0.33),
    ('thief',           'hook',     0.79),
    ('smith',           'hammer',   0.05),
    ('beastward',       'hoof',     0.24),
    ('household',       'key',      0.15),
]


def _icon_motif(d, motif, ink, dim):
    """The emblem itself, on a 40x40 field, centred on (20, 20)."""
    c = ICON / 2
    if motif.startswith('chevron'):
        n = int(motif[-1])
        for i in range(n):
            y = c - 8 + i * 8
            d.polygon([(c - 11, y + 7), (c, y - 2), (c + 11, y + 7),
                       (c, y + 2)], fill=ink)
        return
    if motif == 'shield':
        d.polygon([(c - 10, c - 12), (c + 10, c - 12), (c + 10, c + 2),
                   (c, c + 13), (c - 10, c + 2)], fill=ink)
        d.polygon([(c - 5, c - 8), (c + 5, c - 8), (c + 5, c), (c, c + 6),
                   (c - 5, c)], fill=dim)
        return
    if motif == 'tower':
        d.rectangle([c - 9, c - 4, c + 9, c + 13], fill=ink)
        for i in range(3):
            d.rectangle([c - 9 + i * 7, c - 12, c - 3 + i * 7, c - 4], fill=ink)
        d.rectangle([c - 3, c + 4, c + 3, c + 13], fill=dim)
        return
    if motif in ('spear', 'lance', 'bill', 'pick'):
        d.rectangle([c - 2, c - 6, c + 2, c + 14], fill=dim)     # haft
        if motif == 'spear':
            d.polygon([(c, c - 15), (c + 5, c - 4), (c - 5, c - 4)], fill=ink)
        elif motif == 'lance':
            d.polygon([(c, c - 16), (c + 6, c - 2), (c - 6, c - 2)], fill=ink)
            d.rectangle([c - 7, c - 2, c + 7, c + 2], fill=ink)  # vamplate
        elif motif == 'bill':
            d.polygon([(c, c - 15), (c + 3, c - 6), (c - 3, c - 6)], fill=ink)
            d.polygon([(c + 2, c - 12), (c + 11, c - 7), (c + 2, c - 4)], fill=ink)
        else:                                                     # pick
            d.polygon([(c - 13, c - 10), (c + 13, c - 10), (c, c - 3)], fill=ink)
        return
    if motif == 'sling':
        d.arc([c - 12, c - 12, c + 12, c + 8], 200, 340, fill=ink, width=3)
        d.ellipse([c - 4, c + 6, c + 4, c + 14], fill=ink)
        return
    if motif == 'bow':
        d.arc([c - 4, c - 14, c + 14, c + 14], 90, 270, fill=ink, width=3)
        d.line([c + 3, c - 13, c + 3, c + 13], fill=dim, width=2)
        d.line([c - 13, c, c + 6, c], fill=ink, width=3)
        return
    if motif == 'baton':
        d.rectangle([c - 2, c - 13, c + 2, c + 13], fill=ink)
        d.ellipse([c - 5, c - 15, c + 5, c - 6], fill=dim)
        d.ellipse([c - 5, c + 6, c + 5, c + 15], fill=dim)
        return
    if motif == 'cup':
        d.polygon([(c - 9, c - 10), (c + 9, c - 10), (c + 5, c + 3),
                   (c - 5, c + 3)], fill=ink)
        d.rectangle([c - 2, c + 3, c + 2, c + 10], fill=dim)
        d.rectangle([c - 8, c + 10, c + 8, c + 14], fill=ink)
        return
    if motif == 'star':
        import math as _m
        pts = []
        for i in range(12):
            r = 14 if i % 2 == 0 else 5
            a = -_m.pi / 2 + i * _m.pi / 6
            pts.append((c + r * _m.cos(a), c + r * _m.sin(a)))
        d.polygon(pts, fill=ink)
        return
    if motif == 'harp':
        d.arc([c - 12, c - 14, c + 8, c + 14], 270, 110, fill=ink, width=3)
        for i in range(4):
            x = c - 7 + i * 4
            d.line([x, c - 10 + i * 3, x, c + 12], fill=dim, width=1)
        return
    if motif == 'seal':
        d.ellipse([c - 12, c - 12, c + 12, c + 12], fill=ink)
        d.ellipse([c - 7, c - 7, c + 7, c + 7], fill=dim)
        d.rectangle([c - 2, c - 14, c + 2, c - 8], fill=dim)      # the ribbon
        return
    if motif == 'book':
        d.rectangle([c - 12, c - 10, c - 1, c + 11], fill=ink)
        d.rectangle([c + 1, c - 10, c + 12, c + 11], fill=ink)
        d.rectangle([c - 1, c - 11, c + 1, c + 12], fill=dim)
        return
    if motif == 'eye':
        d.polygon([(c - 14, c), (c, c - 9), (c + 14, c), (c, c + 9)], fill=ink)
        d.ellipse([c - 5, c - 5, c + 5, c + 5], fill=dim)
        return
    if motif == 'compass':
        d.ellipse([c - 13, c - 13, c + 13, c + 13], fill=dim)
        d.polygon([(c, c - 12), (c + 5, c), (c, c + 12), (c - 5, c)], fill=ink)
        return
    if motif == 'hook':
        d.rectangle([c - 2, c - 14, c + 2, c + 2], fill=dim)
        d.arc([c - 12, c - 4, c + 4, c + 14], 0, 200, fill=ink, width=4)
        return
    if motif == 'hammer':
        d.rectangle([c - 2, c - 4, c + 2, c + 14], fill=dim)
        d.rectangle([c - 12, c - 12, c + 12, c - 3], fill=ink)
        return
    if motif == 'hoof':
        d.arc([c - 12, c - 12, c + 12, c + 12], 160, 20, fill=ink, width=6)
        d.rectangle([c - 12, c + 4, c - 6, c + 12], fill=ink)
        d.rectangle([c + 6, c + 4, c + 12, c + 12], fill=ink)
        return
    if motif == 'key':
        d.ellipse([c - 12, c - 7, c - 2, c + 3], fill=ink)
        d.ellipse([c - 9, c - 4, c - 5, c], fill=(0, 0, 0, 0))
        d.rectangle([c - 4, c - 3, c + 13, c + 1], fill=ink)
        d.rectangle([c + 6, c + 1, c + 9, c + 7], fill=ink)
        d.rectangle([c + 11, c + 1, c + 13, c + 6], fill=ink)
        return
    d.ellipse([c - 9, c - 9, c + 9, c + 9], fill=ink)


def gen_trade_icon(slug, motif, hue):
    img = new(ICON, ICON)
    d = ImageDraw.Draw(img)
    rng = np.random.default_rng(seed('trade', slug))
    ink = hsv(hue, 0.42 + float(rng.random()) * 0.18, 0.86)
    dim = hsv(hue, 0.55, 0.52)
    _icon_motif(d, motif, ink, dim)
    img = pixelate(img, 2)
    return keyline(img, 1)


def gen_trade_icons():
    for slug, motif, hue in TRADE_SPEC:
        save(gen_trade_icon(slug, motif, hue), 'trade-%s.png' % slug)
    return len(TRADE_SPEC)


# ==========================================================================
# 7. WHAT IS OWED, AND WHAT FORTUNE DID. v5.44.
#
# Two families, and they are the same argument the trade icons made: the game
# now has a LEDGER and a table of reversals, and both of them were going to be
# rows of grey words in a pane.
#
# The obligation marks are drawn on a TALLY-STICK ground, which is not
# decoration -- a split hazel tally is exactly what a medieval debt physically
# WAS, and the notches on it are the sum. So the mark for a debt is a stick
# with notches, and the emblem on it says who is owed. That is the right idiom
# for a game that already communicates by heraldry: it is what the object
# looked like.
#
# The four reversal marks are the shapes fortune takes -- ruin, windfall,
# farce, and a wound to the name. Drawn as WHEEL positions, because the wheel
# of fortune is the period's own way of drawing exactly this, and the four
# quarters of it (regnabo, regno, regnavi, sum sine regno) are the four things
# that can happen to a house.
# ==========================================================================

OWED = 36          # obligation mark edge, px
FATE = 48          # reversal mark edge, px

# (slug, emblem, hue) - the slug is the obligation id in live/src/arrears.js
OWED_SPEC = [
    ('wages',       'spear',   0.05),
    ('purchase',    'anvil',   0.08),
    ('remount',     'hoof',    0.10),
    ('toll',        'gate',    0.12),
    ('ransom',      'knot',    0.98),
    ('tribute',     'chalice', 0.74),
    ('dowry',       'rings',   0.88),
    ('commission',  'seal',    0.14),
    ('sponsorship', 'crown',   0.13),
    ('mercenary',   'purse',   0.03),
]

# (slug, quarter, hue) - the wheel position, and what it means
FATE_SPEC = [
    ('ruin',     3, 0.99),   # sum sine regno - thrown off, at the bottom
    ('windfall', 1, 0.33),   # regno - up, and crowned
    ('farce',    0, 0.13),   # regnabo - climbing, and about to be surprised
    ('wound',    2, 0.76),   # regnavi - falling, and it is the name that goes
]


def _tally_ground(d, ink, dim, notches):
    """A split hazel stick with the sum notched into it. What a debt WAS."""
    w = OWED
    d.rounded_rectangle([3, w * 0.62, w - 4, w * 0.86], radius=3, fill=dim)
    # The split, which is the whole point: the creditor keeps one half and the
    # debtor the other, and the grain has to match to prove the sum.
    d.line([3, w * 0.74, w - 4, w * 0.74], fill=ink, width=1)
    for i in range(notches):
        x = 7 + i * 5
        if x > w - 8:
            break
        d.line([x, w * 0.63, x, w * 0.72], fill=ink, width=2)


def _owed_emblem(d, kind, ink, dim):
    c = OWED / 2
    top = OWED * 0.30
    if kind == 'spear':
        d.line([c, top - 9, c, top + 11], fill=dim, width=3)
        d.polygon([(c, top - 14), (c + 4, top - 6), (c - 4, top - 6)], fill=ink)
    elif kind == 'anvil':
        d.rectangle([c - 10, top - 4, c + 10, top + 2], fill=ink)
        d.polygon([(c - 12, top - 4), (c + 12, top - 4), (c + 7, top - 9),
                   (c - 7, top - 9)], fill=ink)
        d.rectangle([c - 4, top + 2, c + 4, top + 10], fill=dim)
    elif kind == 'hoof':
        d.arc([c - 11, top - 11, c + 11, top + 11], 160, 20, fill=ink, width=5)
        d.rectangle([c - 11, top + 3, c - 6, top + 11], fill=ink)
        d.rectangle([c + 6, top + 3, c + 11, top + 11], fill=ink)
    elif kind == 'gate':
        d.rectangle([c - 11, top - 8, c - 6, top + 11], fill=ink)
        d.rectangle([c + 6, top - 8, c + 11, top + 11], fill=ink)
        d.rectangle([c - 11, top - 12, c + 11, top - 8], fill=dim)
        for i in range(3):
            d.line([c - 5, top - 4 + i * 6, c + 5, top - 4 + i * 6], fill=dim, width=2)
    elif kind == 'knot':
        d.arc([c - 11, top - 11, c + 1, top + 1], 0, 360, fill=ink, width=3)
        d.arc([c - 1, top - 1, c + 11, top + 11], 0, 360, fill=ink, width=3)
    elif kind == 'chalice':
        d.polygon([(c - 9, top - 9), (c + 9, top - 9), (c + 5, top + 2),
                   (c - 5, top + 2)], fill=ink)
        d.rectangle([c - 2, top + 2, c + 2, top + 8], fill=dim)
        d.rectangle([c - 8, top + 8, c + 8, top + 11], fill=ink)
    elif kind == 'rings':
        d.arc([c - 12, top - 6, c - 1, top + 6], 0, 360, fill=ink, width=3)
        d.arc([c + 1, top - 6, c + 12, top + 6], 0, 360, fill=dim, width=3)
    elif kind == 'seal':
        d.ellipse([c - 10, top - 10, c + 10, top + 10], fill=ink)
        d.ellipse([c - 5, top - 5, c + 5, top + 5], fill=dim)
        d.rectangle([c - 2, top + 8, c + 2, top + 13], fill=dim)
    elif kind == 'crown':
        d.rectangle([c - 11, top + 4, c + 11, top + 9], fill=ink)
        for i in range(4):
            x = c - 11 + i * 7
            d.polygon([(x, top + 5), (x + 3, top - 7), (x + 7, top + 5)], fill=ink)
    elif kind == 'purse':
        d.ellipse([c - 10, top - 4, c + 10, top + 12], fill=ink)
        d.arc([c - 7, top - 11, c + 7, top + 3], 200, 340, fill=dim, width=3)
    else:
        d.ellipse([c - 8, top - 8, c + 8, top + 8], fill=ink)


def gen_owed_icon(slug, emblem, hue, notches):
    img = new(OWED, OWED)
    d = ImageDraw.Draw(img)
    rng = np.random.default_rng(seed('owed', slug))
    ink = hsv(hue, 0.45 + float(rng.random()) * 0.15, 0.85)
    dim = hsv(hue, 0.58, 0.48)
    _tally_ground(d, ink, dim, notches)
    _owed_emblem(d, emblem, ink, dim)
    img = pixelate(img, 2)
    return keyline(img, 1)


def gen_owed_icons():
    for i, (slug, emblem, hue) in enumerate(OWED_SPEC):
        # The notch count is the kind's PATIENCE, so the stick itself says how
        # long this creditor waits. Kept in step with live/src/arrears.js by
        # tools/interface_audit.mjs rather than by anybody remembering.
        notches = [4, 3, 3, 2, 4, 2, 4, 3, 4, 2][i]
        save(gen_owed_icon(slug, emblem, hue, notches), 'owed-%s.png' % slug)
    return len(OWED_SPEC)


def gen_fate_mark(slug, quarter, hue):
    """The wheel of fortune, and which quarter of it you are on."""
    img = new(FATE, FATE)
    d = ImageDraw.Draw(img)
    c = FATE / 2
    rim = hsv(hue, 0.42, 0.82)
    spoke = hsv(hue, 0.55, 0.50)
    d.ellipse([4, 4, FATE - 5, FATE - 5], outline=rim, width=3)
    for i in range(8):
        a = i * math.pi / 4
        d.line([c, c, c + math.cos(a) * (c - 7), c + math.sin(a) * (c - 7)],
               fill=spoke, width=1)
    d.ellipse([c - 4, c - 4, c + 4, c + 4], fill=rim)
    # The figure, at its quarter. Up is regno, down is sum sine regno.
    ang = {0: math.pi, 1: -math.pi / 2, 2: 0, 3: math.pi / 2}[quarter]
    fx = c + math.cos(ang) * (c - 9)
    fy = c + math.sin(ang) * (c - 9)
    d.ellipse([fx - 5, fy - 5, fx + 5, fy + 5], fill=rim)
    if quarter == 1:                       # crowned, at the top
        d.polygon([(fx - 5, fy - 5), (fx, fy - 12), (fx + 5, fy - 5)],
                  fill=(246, 226, 168, 255))
    if quarter == 3:                       # under it
        d.line([fx - 7, fy + 6, fx + 7, fy + 6], fill=spoke, width=2)
    img = pixelate(img, 2)
    return keyline(img, 1)


def gen_fate_marks():
    for slug, quarter, hue in FATE_SPEC:
        save(gen_fate_mark(slug, quarter, hue), 'fate-%s.png' % slug)
    return len(FATE_SPEC)


# ==========================================================================
# MANIFEST — the game reads this so nothing generated is ever orphaned.
# ==========================================================================

def write_manifest():
    # v4.20 — THE MANIFEST SAID "nothing generated is ever orphaned" AND ONLY
    # LISTED .png.
    #
    # `asset_methods.py` has written SVG signs since v3.62 and `gen_cycling.py`
    # now writes cycling ILBMs, and neither appeared here — so the one file
    # whose whole job is to be the authority on what exists was wrong about a
    # third of it. Same disease as the polyitch graft gap found the same day:
    # a thing that silently covers less than it claims.
    EXTS = ('.png', '.svg', '.iff')
    names = sorted(f for f in os.listdir(OUT) if f.endswith(EXTS))
    lines = [
        '// AUTO-GENERATED by live/tools/gen_rider_art.py — do not hand-edit.',
        '// Every entry is a real file under live/assets/gen/ (lowercase, forward slash).',
        '// v4.20: .svg and .iff are listed too. They always existed; this file',
        '// only ever admitted to the .png, which made it wrong rather than terse.',
        'export const GEN_ART = [',
    ]
    lines += [f"  'assets/gen/{n}'," for n in names]
    lines += ['];', '', f'export const GEN_ART_COUNT = {len(names)};', '']
    path = os.path.normpath(os.path.join(HERE, '..', 'src', 'gen-art-manifest.js'))
    with open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))
    return len(names), path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='report the plan, write nothing')
    args = ap.parse_args()

    plan = {
        'terrain tiles': len(PLANE_TERRAIN) * 6,
        'liquid tiles': len(LIQUIDS),
        'enemy sprites': len(ENEMY_SPEC) + len(_tenth_fold_specs()),
        'mount cards': len(MOUNT_SPEC),
        'props': len(PROPS),
        'vfx': len(VFX),
        'items': len(ITEMS),
        'ruler portraits': PORTRAIT_PANELS,
        'trade icons': len(TRADE_SPEC),
        'obligation marks': len(OWED_SPEC),
        'reversal marks': len(FATE_SPEC),
    }
    total = sum(plan.values())
    for k, v in plan.items():
        print(f'  {v:4d}  {k}')
    print(f'  ----  {total} total')
    if args.check:
        return 0

    os.makedirs(OUT, exist_ok=True)
    made = 0
    made += gen_terrain();        print(f'  terrain  ok ({made})')
    made += gen_liquids();        print(f'  liquids  ok ({made})')
    made += gen_enemies();        print(f'  enemies  ok ({made})')
    made += gen_mount_cards();    print(f'  mounts   ok ({made})')
    made += gen_props_vfx_items();print(f'  props/vfx/items ok ({made})')
    made += gen_portraits();      print(f'  portraits ok ({made})')
    made += gen_job_busts();      print(f'  retinue busts ok ({made})')
    made += gen_trade_icons();    print(f'  trade icons ok ({made})')
    made += gen_owed_icons();     print(f'  obligation marks ok ({made})')
    made += gen_fate_marks();     print(f'  reversal marks ok ({made})')

    count, path = write_manifest()
    print(f'\nwrote {made} PNGs -> {OUT}')
    print(f'manifest: {count} entries -> {path}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
