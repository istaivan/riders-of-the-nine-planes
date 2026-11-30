#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""ART FOR THE DOMINION AND THE SUCCESSION — v4.70.

Two systems arrived with no visuals: the Civ-style administration bar
(`dominion.js`, v4.70) and the four roads to the Imperial Seat
(`interregnum.js`, v4.60). Both are pages a player will stare at for minutes at
a time while making the slowest decisions in the game, which is the
POLYASSET_PLAYBOOK's second-strongest load-bearing position — and one of them,
the store marks, sits in the STRONGEST: a number the player acts on.

WHAT THIS PRODUCES:

  store-<id>.svg    THE FIVE STORES. Grain, iron, salt, remounts, parchment,
                    drawn as objects rather than as letters. They appear in the
                    top bar at 11px and on the page at 13px and are read
                    hundreds of times a run, so they are VECTOR — a raster mark
                    at that size goes to mush under the mouse-wheel zoom the
                    game has had since v3.58.

  road-<id>.svg     THE FOUR ROADS. A crown of electors, a fist of ground, a
                    crowd, and a seal on a document. The whole design of the
                    succession is that the roads are DIFFERENT KINDS OF CLAIM,
                    and four bars with four words on them do not say that; four
                    pictures do it instantly.

  throne-<n>.png    THE THRONE ROOM, in five states, from a beaten floor to the
                    Imperial Seat. Civ 1's room, furnished by what you have done
                    rather than bought with score.

  works-<id>.svg    The five public works (granary, forge, stud, scriptorium,
                    saltern) plus the wall, so the CTP-style build pool reads
                    as a row of things rather than a list of nouns.

METHODS (see POLYASSET_PLAYBOOK, "Other ways to make a picture"): svgwrite for
everything read at multiple sizes, Pillow for the throne room, which is a
picture rather than an icon and wants pixels and a keyline.

    python live/tools/gen_dominion_art.py
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'assets', 'gen'))


def ensure():
    if not os.path.isdir(OUT):
        os.makedirs(OUT)


# ===========================================================================
# THE FIVE STORES — vector, because they are read at two sizes constantly
# ===========================================================================

STORE_INK = {
    'grain': '#d8c88a',
    'iron': '#9fb0c0',
    'salt': '#e6eef4',
    'remounts': '#c9a86a',
    'parchment': '#cfc6a8',
}


def store_svgs():
    import svgwrite
    ensure()
    made = []
    for sid, ink in sorted(STORE_INK.items()):
        path = os.path.join(OUT, 'store-%s.svg' % sid)
        d = svgwrite.Drawing(path, size=('24px', '24px'), viewBox='0 0 24 24')
        g = d.g(fill='none', stroke=ink, stroke_width=1.8,
                stroke_linecap='round', stroke_linejoin='round')

        if sid == 'grain':
            # A sheaf: stalks tied at the waist.
            for k in (-4, -2, 0, 2, 4):
                g.add(d.path(d='M%d,20 C%d,14 %d,9 %d,4' % (12 + k, 12 + k, 12 + k // 2, 12 + k // 3)))
            g.add(d.line((7, 14), (17, 14)))
        elif sid == 'iron':
            # An ingot, seen at an angle.
            g.add(d.path(d='M4,15 L8,10 H19 L15,15 Z', fill=ink, fill_opacity=0.22))
            g.add(d.path(d='M4,15 V18 L15,18 V15'))
        elif sid == 'salt':
            # A crystal: a rhomb with its cleavage lines.
            g.add(d.path(d='M12,3 L20,12 L12,21 L4,12 Z', fill=ink, fill_opacity=0.16))
            g.add(d.line((4, 12), (20, 12)))
            g.add(d.line((12, 3), (12, 21)))
        elif sid == 'remounts':
            # A horseshoe — the game's own subject, and unmistakable at 11px.
            g.add(d.path(d='M7,20 V13 a5,6 0 0 1 10,0 V20'))
            g.add(d.circle((7.5, 20), 1.1, fill=ink, stroke='none'))
            g.add(d.circle((16.5, 20), 1.1, fill=ink, stroke='none'))
        else:  # parchment
            # A rolled sheet with a seal hanging off it.
            g.add(d.path(d='M6,5 h12 v11 a3,3 0 0 1 -3,3 H6 a3,3 0 0 0 3,-3 Z',
                         fill=ink, fill_opacity=0.14))
            g.add(d.line((9, 9), (15, 9)))
            g.add(d.line((9, 12), (14, 12)))
            g.add(d.circle((17, 20), 2.4, fill=ink, fill_opacity=0.5))
        d.add(g)
        d.save()
        made.append(os.path.basename(path))
    return made


# ===========================================================================
# THE FOUR ROADS — four kinds of claim, told as four pictures
# ===========================================================================

ROAD_INK = {
    'election': '#8fd6c8',
    'conquest': '#ff8a8a',
    'acclamation': '#e8c268',
    'precedent': '#cfc6a8',
}


def road_svgs():
    import svgwrite
    ensure()
    made = []
    for rid, ink in sorted(ROAD_INK.items()):
        path = os.path.join(OUT, 'road-%s.svg' % rid)
        d = svgwrite.Drawing(path, size=('32px', '24px'), viewBox='0 0 32 24')
        d.add(d.rect((0, 0), (32, 24), fill='#0b0e14', fill_opacity=0.65, rx=3))
        g = d.g(fill='none', stroke=ink, stroke_width=1.7,
                stroke_linecap='round', stroke_linejoin='round')

        if rid == 'election':
            # Hands raised around a small crown: it is given, not taken.
            g.add(d.path(d='M11,9 l2,-4 l3,4 l3,-4 l2,4 z', fill=ink, fill_opacity=0.25))
            for x in (7, 12, 20, 25):
                g.add(d.path(d='M%d,20 V14' % x))
        elif rid == 'conquest':
            # A fist closed on a piece of ground.
            g.add(d.rect((5, 15), (22, 5), rx=1, fill=ink, fill_opacity=0.18))
            g.add(d.path(d='M11,15 V9 a2,2 0 0 1 4,0 V15'))
            g.add(d.path(d='M15,15 V7 a2,2 0 0 1 4,0 V15'))
            g.add(d.path(d='M19,15 V9 a2,2 0 0 1 3,0 V15'))
        elif rid == 'acclamation':
            # A crowd: heads, and nobody in charge of them.
            for (cx, cy) in ((7, 15), (12, 13), (17, 14), (22, 12), (26, 15)):
                g.add(d.circle((cx, cy), 2.1))
                g.add(d.path(d='M%d,20 a3,3 0 0 1 6,0' % (cx - 3)))
        else:  # precedent
            # A document with a seal, and the seal is the whole argument.
            g.add(d.path(d='M8,4 h13 v13 h-13 z', fill=ink, fill_opacity=0.12))
            for y in (8, 11, 14):
                g.add(d.line((11, y), (18, y)))
            g.add(d.circle((23, 19), 3.2, fill=ink, fill_opacity=0.45))
            g.add(d.line((23, 17), (23, 21)))
        d.add(g)
        d.save()
        made.append(os.path.basename(path))
    return made


# ===========================================================================
# THE PUBLIC WORKS — Call to Power's pool, as a row of things
# ===========================================================================

WORKS_INK = {
    'granary': '#d8c88a', 'forge': '#bc6048', 'stud': '#c9a86a',
    'scriptorium': '#cfc6a8', 'saltern': '#e6eef4', 'wall': '#9fb0c0',
}


def works_svgs():
    import svgwrite
    ensure()
    made = []
    for wid, ink in sorted(WORKS_INK.items()):
        path = os.path.join(OUT, 'works-%s.svg' % wid)
        d = svgwrite.Drawing(path, size=('20px', '20px'), viewBox='0 0 20 20')
        g = d.g(fill='none', stroke=ink, stroke_width=1.6,
                stroke_linecap='round', stroke_linejoin='round')
        if wid == 'granary':
            g.add(d.path(d='M4,17 V9 l6,-5 l6,5 v8 z', fill=ink, fill_opacity=0.16))
            g.add(d.rect((8, 12), (4, 5)))
        elif wid == 'forge':
            g.add(d.path(d='M3,15 h14 l-3,-4 h-8 z', fill=ink, fill_opacity=0.2))
            g.add(d.path(d='M10,11 V6'))
            g.add(d.path(d='M8,6 q2,-4 4,0'))
        elif wid == 'stud':
            g.add(d.path(d='M5,17 V11 a5,5 0 0 1 10,0 V17'))
            g.add(d.line((3, 17), (17, 17)))
        elif wid == 'scriptorium':
            g.add(d.path(d='M5,4 h10 v12 h-10 z', fill=ink, fill_opacity=0.14))
            g.add(d.line((7, 8), (13, 8)))
            g.add(d.line((7, 11), (12, 11)))
        elif wid == 'saltern':
            g.add(d.path(d='M3,13 q4,-3 7,0 t7,0'))
            g.add(d.path(d='M3,16 q4,-3 7,0 t7,0'))
            g.add(d.path(d='M10,3 l3,5 h-6 z', fill=ink, fill_opacity=0.3))
        else:  # wall
            for y in (8, 12, 16):
                g.add(d.line((3, y), (17, y)))
            for x in (7, 13):
                g.add(d.line((x, 8), (x, 16)))
            for i in range(3, 18, 4):
                g.add(d.line((i, 5), (i, 8)))
        d.add(g)
        d.save()
        made.append(os.path.basename(path))
    return made


# ===========================================================================
# THE THRONE ROOM — Civ 1's, furnished by deeds rather than bought with score
# ===========================================================================

def throne_rooms():
    from PIL import Image, ImageDraw
    ensure()
    made = []
    W, H = 240, 140
    for rung in range(6):
        img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        # The room grows warmer and better lit as it is furnished.
        wall = (26 + rung * 5, 24 + rung * 4, 30 + rung * 5, 255)
        d.rectangle([0, 0, W, H], fill=wall)
        d.rectangle([0, H - 34, W, H], fill=(52 + rung * 5, 44 + rung * 4, 36, 255))

        if rung >= 1:                                   # a stool
            d.rectangle([40, H - 52, 58, H - 46], fill=(120, 96, 64, 255))
            d.line([44, H - 46, 44, H - 34], fill=(96, 76, 52, 255), width=2)
            d.line([54, H - 46, 54, H - 34], fill=(96, 76, 52, 255), width=2)
        if rung >= 2:                                   # a table, and arms
            d.rectangle([86, H - 60, 168, H - 54], fill=(134, 106, 70, 255))
            d.line([92, H - 54, 92, H - 34], fill=(104, 82, 56, 255), width=3)
            d.line([162, H - 54, 162, H - 34], fill=(104, 82, 56, 255), width=3)
            d.polygon([(112, 18), (142, 18), (142, 40), (127, 52), (112, 40)],
                      fill=(90, 70, 46, 255), outline=(190, 158, 96, 255))
        if rung >= 3:                                   # a hearth, and a bench
            d.rectangle([186, H - 78, 224, H - 34], fill=(38, 30, 26, 255))
            d.polygon([(196, H - 40), (205, H - 62), (214, H - 40)],
                      fill=(226, 116, 34, 255))
            d.rectangle([16, H - 44, 76, H - 38], fill=(112, 90, 60, 255))
        if rung >= 4:                                   # the roll, and a canopy
            d.rectangle([28, H - 74, 36, H - 46], fill=(198, 190, 166, 255))
            d.polygon([(96, 8), (160, 8), (150, 26), (106, 26)],
                      fill=(120, 40, 46, 255), outline=(200, 168, 96, 255))
        # The chair: a bare one from rung 2, the Seat itself at 5.
        if rung >= 2:
            seat = (170, 140, 88, 255) if rung < 5 else (238, 206, 122, 255)
            d.rectangle([116, H - 66, 140, H - 34], fill=seat)
            d.rectangle([116, H - 92, 140, H - 66], fill=seat)
            if rung >= 5:
                d.polygon([(112, H - 100), (128, H - 112), (144, H - 100)],
                          fill=(250, 226, 150, 255))
        path = os.path.join(OUT, 'throne-%d.png' % rung)
        img.save(path, 'PNG', optimize=True)
        made.append(os.path.basename(path))
    return made


def main():
    made = []
    made += store_svgs()
    made += road_svgs()
    made += works_svgs()
    made += throne_rooms()
    print('%d assets for the dominion and the succession -> %s' % (len(made), OUT))
    for m in made:
        print('  ' + m)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
