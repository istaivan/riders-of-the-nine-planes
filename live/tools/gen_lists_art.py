#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""ART FOR THE LISTS AND FOR THE ROADS — v4.20.

Two things arrived in v3.90 and v4.00 with no visuals at all:

  THE LISTS   a whole playable mode, drawn as a text pane. The roadmap is
              explicit that this mode gets BRAND NEW ASSETS THROUGHOUT — "take
              the VERB, never the NOUN" — nothing traced, nothing reused, not
              from the arcade original and not from elsewhere in Rider.
  THE ROADS   v4.10 gave every border a name and a FORM (pass, ford, causeway,
              stair, gap, drift). The form decides the verb, the day-cost and
              the route a player picks, and it was a word in a log line.

WHAT THIS PRODUCES, and the load-bearing case for each:

  aim-<id>.svg      THE FOUR AIMS, as vector. A shield, a body, a helm and a
                    HORSE. This is the strongest position in the playbook —
                    a decision the player makes — and it is the one place in
                    this game where a picture is genuinely better than a word:
                    "the horse" reads as a target until you SEE that the icon
                    is an animal, and then it reads as what it is.
                    Vector because the duel pane scales with the window and a
                    64px raster goes soft at exactly the moment you are
                    staring at it.

  form-<id>.svg     THE SIX CROSSING FORMS. Drawn side-on as a tiny elevation:
                    a col between two peaks, water with a line of stepping
                    stones, a raised causeway on piles, cut steps, a notch, a
                    dune. A player choosing a route reads these on the March
                    faster than they read six similar words.

  lists-rail.png    The rail of the tilt, tiled along the pane's foot, so the
                    sand has something to be behind.

  lance-<n>.png     Four lance pennons in the arcana tinctures, for the pass
                    ribbon.

METHODS, deliberately more than one (see POLYASSET_PLAYBOOK, "Other ways to
make a picture"): the icons are SVGWRITE because they must stay sharp under
the mouse-wheel zoom; the rail and pennons are PILLOW because they are pixel
work with a keyline; and `gen_cycling.py` writes the ILBM ground by hand,
because nothing in Python writes CRNG.

    python live/tools/gen_lists_art.py
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'assets', 'gen'))


def ensure():
    if not os.path.isdir(OUT):
        os.makedirs(OUT)


# ===========================================================================
# THE AIMS — vector, because they are read at every size the pane can be
# ===========================================================================

AIM_INK = {
    'shield': ('#8fd6c8', 'safe'),
    'body': ('#d7dee6', 'workmanlike'),
    'helm': ('#e8c268', 'the one they came to see'),
    'horse': ('#ff8a8a', 'a foul'),
}


def aim_svgs():
    import svgwrite
    ensure()
    made = []
    for aim, (ink, _why) in sorted(AIM_INK.items()):
        path = os.path.join(OUT, 'aim-%s.svg' % aim)
        d = svgwrite.Drawing(path, size=('48px', '48px'), viewBox='0 0 48 48')
        # A dark disc behind everything, so the icon reads on the sand.
        d.add(d.circle((24, 24), 21, fill='#0d1016', fill_opacity=0.85,
                       stroke=ink, stroke_width=1.6))
        g = d.g(fill='none', stroke=ink, stroke_width=2.4,
                stroke_linecap='round', stroke_linejoin='round')

        if aim == 'shield':
            g.add(d.path(d='M24,11 L35,15 V25 C35,32 30,36 24,38 '
                           'C18,36 13,32 13,25 V15 Z', fill=ink, fill_opacity=0.18))
            g.add(d.line((24, 11), (24, 38)))
        elif aim == 'body':
            # A torso seen front-on, with the strike line across the ribs.
            g.add(d.path(d='M24,12 a4,4 0 1 1 0.1,0'))
            g.add(d.path(d='M17,20 h14 l-2,13 h-10 z', fill=ink, fill_opacity=0.16))
            g.add(d.line((15, 25), (33, 25)))
        elif aim == 'helm':
            g.add(d.path(d='M15,22 a9,10 0 0 1 18,0 V33 a9,6 0 0 1 -18,0 Z',
                         fill=ink, fill_opacity=0.16))
            g.add(d.line((15, 27), (33, 27)))     # the visor slit
            # The plume, which is what a rider actually aims at.
            g.add(d.path(d='M24,12 C27,8 31,8 33,10'))
        else:
            # THE HORSE. Drawn as an animal, unmistakably, because the whole
            # moral content of this option is that you can see what it is.
            g.add(d.path(d='M14,34 C14,26 18,22 24,21 L27,15 L31,17 L30,22 '
                           'C34,24 35,28 35,34'))
            g.add(d.line((19, 34), (19, 28)))
            g.add(d.line((30, 34), (30, 28)))
            # And the marshal's bar across it: not a target, a foul.
            g.add(d.line((12, 12), (36, 36)))
        d.add(g)
        d.save()
        made.append(os.path.basename(path))
    return made


# ===========================================================================
# THE CROSSING FORMS — a tiny elevation each, read at a glance on the March
# ===========================================================================

FORM_INK = {
    'pass': '#c9a86a',
    'ford': '#9fd8ff',
    'causeway': '#c9d4de',
    'stair': '#e8c268',
    'gap': '#8fd694',
    'drift': '#c39bff',
}


def form_svgs():
    import svgwrite
    ensure()
    made = []
    for form, ink in sorted(FORM_INK.items()):
        path = os.path.join(OUT, 'form-%s.svg' % form)
        d = svgwrite.Drawing(path, size=('40px', '28px'), viewBox='0 0 40 28')
        d.add(d.rect((0, 0), (40, 28), fill='#0b0e14', fill_opacity=0.7, rx=3))
        g = d.g(fill='none', stroke=ink, stroke_width=2,
                stroke_linecap='round', stroke_linejoin='round')

        if form == 'pass':
            # Two peaks and the col between them: the shape of a pass.
            g.add(d.path(d='M2,24 L11,8 L18,18 L24,10 L34,24'))
            g.add(d.path(d='M14,20 L20,20', stroke_dasharray='2,2'))
        elif form == 'ford':
            g.add(d.path(d='M2,18 q6,-4 12,0 t12,0 t12,0'))
            g.add(d.path(d='M2,23 q6,-4 12,0 t12,0 t12,0'))
            for cx in (10, 20, 30):          # the stepping stones
                g.add(d.circle((cx, 20), 2, fill=ink, stroke='none'))
        elif form == 'causeway':
            g.add(d.line((2, 14), (38, 14)))
            for px in (8, 16, 24, 32):       # the piles it stands on
                g.add(d.line((px, 14), (px, 24)))
            g.add(d.path(d='M2,24 q8,3 18,0 t18,0', stroke_dasharray='3,2'))
        elif form == 'stair':
            g.add(d.path(d='M4,24 H12 V19 H20 V14 H28 V9 H36'))
        elif form == 'gap':
            g.add(d.path(d='M2,22 L10,8 L14,22'))
            g.add(d.path(d='M26,22 L30,8 L38,22'))
            g.add(d.line((14, 22), (26, 22)))
        else:  # drift
            g.add(d.path(d='M2,22 q7,-9 14,-3 t10,-5 t12,2'))
            g.add(d.path(d='M6,26 q8,-5 16,-1 t14,-2', stroke_opacity=0.55))
        d.add(g)
        d.save()
        made.append(os.path.basename(path))
    return made


# ===========================================================================
# THE RAIL AND THE PENNONS — pixel work, with a keyline
# ===========================================================================

def raster():
    from PIL import Image, ImageDraw, ImageFilter
    ensure()
    made = []

    def keyline(img, t=1):
        a = img.split()[3]
        edge = a.filter(ImageFilter.MaxFilter(1 + 2 * t))
        outline = Image.new('RGBA', img.size, (10, 8, 14, 235))
        outline.putalpha(edge)
        return Image.alpha_composite(outline, img)

    # The rail of the tilt: the barrier riders pass either side of. Tiles.
    rail = Image.new('RGBA', (64, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(rail)
    d.rectangle([0, 6, 64, 15], fill=(126, 100, 66, 255))
    d.rectangle([0, 6, 64, 8], fill=(168, 138, 92, 255))
    for x in range(2, 64, 16):
        d.rectangle([x, 3, x + 5, 21], fill=(92, 72, 48, 255))
        d.rectangle([x + 1, 3, x + 2, 21], fill=(120, 96, 64, 255))
    rail = keyline(rail)
    rail.save(os.path.join(OUT, 'lists-rail.png'), 'PNG', optimize=True)
    made.append('lists-rail.png')

    # Pennons in the five arcana tinctures — the pass ribbon's colours.
    ARC = {
        'ember': (226, 116, 34), 'verdure': (110, 168, 84), 'rime': (150, 200, 232),
        'umbra': (140, 118, 178), 'aether': (200, 176, 110),
    }
    for name, col in sorted(ARC.items()):
        p = Image.new('RGBA', (28, 16), (0, 0, 0, 0))
        dd = ImageDraw.Draw(p)
        dd.polygon([(0, 2), (26, 2), (20, 8), (26, 14), (0, 14)], fill=col + (255,))
        dd.line([(0, 2), (0, 14)], fill=(60, 50, 40, 255), width=2)
        p = keyline(p)
        p.save(os.path.join(OUT, 'pennon-%s.png' % name), 'PNG', optimize=True)
        made.append('pennon-%s.png' % name)
    return made


def main():
    made = []
    made += aim_svgs()
    made += form_svgs()
    made += raster()
    print('%d assets for the Lists and the roads, written to %s' % (len(made), OUT))
    for m in made:
        print('  ' + m)
    print('')
    print('methods: svgwrite (icons, sharp under the zoom), Pillow (pixel work),')
    print('         and gen_cycling.py writes the ILBM ground by hand.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
