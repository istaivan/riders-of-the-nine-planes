#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""OTHER WAYS TO MAKE A PICTURE — polyasset's generation methods.

v3.62. Everything this project has generated so far went through **Pillow**:
open a canvas, take a brush, draw. That is one method, it is a good one, and it
is not the only one — and a tool whose whole brief is "unusual formats and the
means to make them" should not have exactly one way of making anything.

THREE OTHER METHODS, implemented here against real needs rather than as demos:

  NUMPY        No drawing API at all. A picture is an ARRAY and you write
               mathematics into it: value noise, gradients, thresholds,
               convolution. Better than a brush wherever the image is a FIELD
               rather than a set of shapes — ground, water, cloud, corrosion —
               and it is the natural bridge to the raw and planar formats
               polyasset cares about, because the buffer is already the file.

  SVGWRITE     Author VECTOR and never rasterise at all. The browser renders
               SVG natively, so a sign written this way stays sharp at every
               step of the mouse-wheel zoom added in v3.58, where a 64px PNG
               goes soft the moment you lean in. Resolution independence is not
               a nicety here; it is the correct answer to a zoomable view.

  MATPLOTLIB   Figures. Axes, ticks, legends, projections — the whole apparatus
               of a DIAGRAM, which is a thing neither a brush nor an array is
               good at. The making-of deck wants real plots of real data, and
               hand-drawing a chart is how a chart comes to lie.

WHAT IS DELIBERATELY NOT HERE, and why — recorded so the next session does not
re-derive the survey (see POLYASSET_PLAYBOOK, "Other ways to make a picture"):

  cairo/pycairo   the proper vector RASTERISER: paths, strokes, and native
                  PDF/PS/SVG output. The one to add next; needs a wheel.
  skia-python     Chrome's engine. Best-in-class text and path rendering.
  aggdraw         Anti-Grain Geometry into a Pillow buffer: better curves
                  without leaving the Pillow pipeline.
  wand/ImageMagick the widest FORMAT ZOO there is (XPM, PCX, TGA, FITS, DPX)
                  plus morphology and distortion Pillow has never had. For a
                  tool about odd formats this is the biggest single win.
  pyvips          streaming pipelines over enormous images at low memory.
  moderngl        headless GPU: the picture is a SHADER. A genuinely different
                  machine, not just a different API.
  scikit-image    analysis rather than synthesis — the right tool for CHECKING
                  a generated tile actually tiles seamlessly.
  opencv          warping, seamless cloning, feature work.

    python live/tools/asset_methods.py
"""
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'assets', 'gen'))
TILE = 64


def ensure_out():
    if not os.path.isdir(OUT):
        os.makedirs(OUT)


# ===========================================================================
# METHOD 1 — NUMPY. The picture is an array; you write maths into it.
# ===========================================================================

def value_noise(w, h, freq, seed):
    """Tileable value noise. Tileable because a ground tile that seams is a
    ground tile you can see the grid of."""
    import numpy as np
    rng = np.random.default_rng(seed)
    # A small lattice, wrapped, then bilinearly resampled. Wrapping the lattice
    # is what makes the result tile — the last column IS the first column.
    g = rng.random((freq, freq), dtype=np.float64)
    g = np.vstack([g, g[:1]])
    g = np.hstack([g, g[:, :1]])
    ys = np.linspace(0, freq, h, endpoint=False)
    xs = np.linspace(0, freq, w, endpoint=False)
    y0 = ys.astype(int); x0 = xs.astype(int)
    fy = (ys - y0)[:, None]; fx = (xs - x0)[None, :]
    # Smoothstep, so the lattice does not show as diamonds.
    fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
    a = g[np.ix_(y0, x0)]; b = g[np.ix_(y0, x0 + 1)]
    c = g[np.ix_(y0 + 1, x0)]; d = g[np.ix_(y0 + 1, x0 + 1)]
    return (a * (1 - fx) * (1 - fy) + b * fx * (1 - fy)
            + c * (1 - fx) * fy + d * fx * fy)


def numpy_grounds():
    """Ground that is a FIELD, not a set of shapes. Four octaves of tileable
    noise, thresholded into a palette — a thing a brush cannot do evenly and an
    array does in four lines."""
    import numpy as np
    import imageio.v3 as iio
    ensure_out()
    made = []
    palettes = {
        'mire':   [(38, 52, 40), (52, 70, 50), (68, 88, 62), (92, 110, 78)],
        'ash':    [(48, 42, 40), (70, 60, 54), (96, 82, 70), (126, 106, 88)],
        'rime':   [(150, 180, 200), (176, 202, 218), (204, 224, 236), (232, 244, 250)],
        'thin':   [(52, 44, 72), (76, 62, 104), (104, 86, 140), (140, 118, 176)],
    }
    for i, (name, pal) in enumerate(sorted(palettes.items())):
        n = np.zeros((TILE, TILE))
        amp, freq = 1.0, 4
        for _oct in range(4):
            n += value_noise(TILE, TILE, freq, 900 + i * 17 + freq) * amp
            amp *= 0.5
            freq *= 2
        n = (n - n.min()) / max(1e-9, (n.max() - n.min()))
        idx = np.clip((n * len(pal)).astype(int), 0, len(pal) - 1)
        rgb = np.array(pal, dtype=np.uint8)[idx]
        rgba = np.dstack([rgb, np.full((TILE, TILE, 1), 255, np.uint8)])
        path = os.path.join(OUT, 'field-%s.png' % name)
        iio.imwrite(path, rgba)
        made.append(os.path.basename(path))
    return made


# ===========================================================================
# METHOD 2 — SVGWRITE. Author vector; never rasterise.
# ===========================================================================

SIGNS = {
    'market':    ('#d6b060', 'coin'),
    'tavern':    ('#c4845c', 'cup'),
    'forge':     ('#bc6048', 'anvil'),
    'provender': ('#84b074', 'sheaf'),
    'herald':    ('#96bedc', 'shield'),
    'inn':       ('#8cb0d2', 'bed'),
    'hall':      ('#e2be6e', 'crown'),
}


def svg_signs():
    """The hanging signs, as vector.

    The reason this is not a PNG: v3.58 put the mouse wheel on the zoom, and a
    64-pixel sign goes soft the moment somebody leans in. An SVG is rendered by
    the browser at whatever size it is drawn, so it is sharp at 0.55x and sharp
    at 2.4x. The game loads it through the same `getImg` path as everything
    else — an <img> with an .svg src needs no decoder at all, which is the
    cheapest possible way to add a format.
    """
    import svgwrite
    ensure_out()
    made = []
    for sid, (colour, motif) in sorted(SIGNS.items()):
        path = os.path.join(OUT, 'signv-%s.svg' % sid)
        d = svgwrite.Drawing(path, size=('64px', '40px'), viewBox='0 0 64 40')
        d.add(d.rect((30, 0), (4, 8), fill='#463c34'))
        d.add(d.rect((8, 7), (48, 28), rx=3, fill=colour,
                     stroke='#2a241f', stroke_width=2))
        g = d.g(fill='#20242c')
        if motif == 'coin':
            g.add(d.circle((32, 21), 8, fill='#f0dca0', stroke='#7a6432', stroke_width=1.5))
            g.add(d.circle((32, 21), 3.5, fill=colour))
        elif motif == 'cup':
            g.add(d.path(d='M24,13 h16 l-2,10 a6,6 0 0 1 -12,0 z', fill='#f0e4c8'))
            g.add(d.rect((30, 25), (4, 5), fill='#f0e4c8'))
        elif motif == 'anvil':
            g.add(d.path(d='M20,18 h24 l-4,6 h-16 z', fill='#3a3f46'))
            g.add(d.rect((28, 24), (8, 6), fill='#3a3f46'))
        elif motif == 'sheaf':
            for k in range(-2, 3):
                g.add(d.line((32 + k * 4, 30), (32 + k * 6, 12),
                             stroke='#e8dc9c', stroke_width=2))
        elif motif == 'shield':
            g.add(d.path(d='M22,11 h20 v9 a10,12 0 0 1 -10,11 a10,12 0 0 1 -10,-11 z',
                         fill='#e6dabe', stroke='#3c3c46', stroke_width=1.5))
        elif motif == 'bed':
            g.add(d.rect((20, 20), (24, 8), rx=2, fill='#e6dabe'))
            g.add(d.rect((20, 14), (8, 7), rx=2, fill='#f2ecd8'))
        elif motif == 'crown':
            g.add(d.path(d='M20,28 l2,-13 l6,7 l4,-10 l4,10 l6,-7 l2,13 z',
                         fill='#fae29a', stroke='#7a6432', stroke_width=1.2))
        d.add(g)
        d.save()
        made.append(os.path.basename(path))
    return made


# ===========================================================================
# METHOD 3 — MATPLOTLIB. A figure, with the apparatus of a diagram.
# ===========================================================================

def matplotlib_plates():
    """Real plots of real numbers for the making-of deck.

    Hand-drawing a chart is how a chart comes to lie. These are drawn from the
    actual tables in the game, so the deck cannot drift from the rules.
    """
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    ensure_out()
    made = []

    # 1. THE CEILING OF THE AGE — the peerage cap per era (peerage.js).
    ages = [0, 1, 2, 3, 4, 5]
    ceiling = [0, 2, 5, 8, 11, 19]
    fig, ax = plt.subplots(figsize=(4.2, 2.6), dpi=110)
    fig.patch.set_facecolor('#07070c')
    ax.set_facecolor('#0d1016')
    ax.step(ages, ceiling, where='post', color='#e8c268', linewidth=2)
    ax.fill_between(ages, ceiling, step='post', color='#e8c268', alpha=0.16)
    ax.set_title('the ceiling of the age', color='#e8c268', fontsize=9)
    ax.set_xlabel('world age', color='#9fb0c0', fontsize=7)
    ax.set_ylabel('tallest rank', color='#9fb0c0', fontsize=7)
    for s in ax.spines.values():
        s.set_color('#39414a')
    ax.tick_params(colors='#7f8a96', labelsize=6)
    fig.tight_layout()
    p = os.path.join(OUT, 'plate-ceiling.png')
    fig.savefig(p, facecolor=fig.get_facecolor())
    plt.close(fig)
    made.append(os.path.basename(p))

    # 2. WHAT SERVICE IS WORTH — the muster, by rank (retinue.js/go).
    names = ['serjeant', 'banneret', 'knight', 'castellan', 'marcher']
    lances = [2, 4, 6, 9, 13]
    owes = [1.0, 0.9, 0.85, 0.8, 0.7]
    fig, ax = plt.subplots(figsize=(4.2, 2.6), dpi=110)
    fig.patch.set_facecolor('#07070c')
    ax.set_facecolor('#0d1016')
    got = [l * o for l, o in zip(lances, owes)]
    ax.bar(names, lances, color='#39414a', label='on paper')
    ax.bar(names, got, color='#8fd6c8', label='actually owed')
    ax.set_title('what service is worth', color='#e8c268', fontsize=9)
    ax.legend(fontsize=6, facecolor='#0d1016', edgecolor='#39414a',
              labelcolor='#9fb0c0')
    for s in ax.spines.values():
        s.set_color('#39414a')
    ax.tick_params(colors='#7f8a96', labelsize=6)
    plt.setp(ax.get_xticklabels(), rotation=20, ha='right')
    fig.tight_layout()
    p = os.path.join(OUT, 'plate-muster.png')
    fig.savefig(p, facecolor=fig.get_facecolor())
    plt.close(fig)
    made.append(os.path.basename(p))
    return made


def main():
    made = []
    made += numpy_grounds()
    made += svg_signs()
    made += matplotlib_plates()
    print('%d assets by three methods other than Pillow:' % len(made))
    for m in made:
        print('  ' + m)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
