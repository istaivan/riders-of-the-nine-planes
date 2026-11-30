# -*- coding: utf-8 -*-
"""tools/masscard.py - V1223_MASS (Riders 12.23, Claude Opus 5.5). THE MASS's slicer, in DPS Cortex's shape (composite -> detect regions ->
verify overlay -> manifest -> sprites): it cuts PHOTOREAL TORSOS and their LEG SKINS out of a CC0 crowd photograph so a levy can be drawn
as a mass of marching men at a fraction of the cost of men.

Douglas, 2026-11-13/14: levies notional, photoreal "but not 1:1 cpu-heavy"; "a vaguely medieval mass of people for PD photo not 20th
century"; "re-enactors"; "a custom slicer so that the peasants look like they're uniformly marching in ranks ... reminiscent of how dps
cortex helped"; "you still need to somewhat keep the old low-tech animations for troops on the peasant mass but implicitly in a hybrid
with the photorealism"; "half-raster the bottom with cues from the top half like a skin that goes over their procedural locomotion so
they appear to be wearing reasonably rasterized medieval leggings/pants/trousers/boots" - "so players don't go 'hey the bottom of the
peasants looks like something from an Atari 800'".

THE SOURCE (CC0, worldwide - checked on Commons, 2026-11-14; quoted in live/src/massdata.js beside every use):
  "Crowds at 2025 Turku medieval market.jpg" and "Turku medieval market 2022 4.jpg", by Ypsilon from Finland, own work, Creative Commons
  Zero (Public Domain Dedication) - the Turku Medieval Market on the Old Great Square, re-enactors and visitors.
THE PIPELINE (Cortex: never a guessed crop box):
  1 DETECT  the FAR rows only (small, unidentifiable figures; no legible logos): skin-tone blobs (YCbCr) -> faces -> a head-and-torso box
            each; the near rows are never sliced.
  2 VERIFY  reject a box that is canopy (white or red cloth), bare paving (no variance), or overlaps a kept one; write a debug overlay
            (_out/v1223/mass_debug.png) to LOOK at.
  3 MANIFEST every kept box with its source - and the ranks: RANKS x FILES slots, a FIXED removal order (the same mark always loses the
            same men first: the battleship's holes), written as live/src/massdata.js.
  4 SPRITES the atlas live/assets/mass/mass-atlas.png: per figure a TORSO (the head-and-torso cut to one silhouette, lifted to RELIEF -
            luminance to height to normals, lit by the field's sun - and desaturated so the house livery tints it) and below it a LEG SKIN
            cued from the same figure's own lower cloth (hose stretched down the leg with fold shading; boots from its own shadows).
The runtime (live/src/mass.js) draws each figure as the unit's OLD sprite cell (its walk, fight and fall: the low-tech locomotion), the
leg skin clipped to that cell's legs, and the photo torso above. Run from the game root:
  python tools/masscard.py [--check | --force]      (--check: rebuild and compare with the files on disk; exit 1 on a difference)"""
import io, os, sys, json, hashlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = os.getcwd()
SRC_DIR = os.path.join(ROOT, '_out', 'v1223', 'mass_src')
ATLAS = os.path.join(ROOT, 'live', 'assets', 'mass', 'mass-atlas.png')
DATA = os.path.join(ROOT, 'live', 'src', 'massdata.js')
DEBUG = os.path.join(ROOT, '_out', 'v1223', 'mass_debug.png')
CHECK, FORCE = '--check' in sys.argv, '--force' in sys.argv

SOURCES = [
    {'file': 'Crowds_at_2025_Turku_medieval_market.jpg', 'band': (1100, 1880, 4032, 2130),
     'title': 'Crowds at 2025 Turku medieval market', 'url': 'https://commons.wikimedia.org/wiki/File:Crowds_at_2025_Turku_medieval_market.jpg',
     'author': 'Ypsilon from Finland', 'licence': 'CC0 1.0 (Creative Commons Zero, Public Domain Dedication)', 'date': '2025-06-28'},
    {'file': 'Turku_medieval_market_2022_4.jpg', 'band': (1100, 2240, 4032, 2560),
     'title': 'Turku medieval market 2022 4', 'url': 'https://commons.wikimedia.org/wiki/File:Turku_medieval_market_2022_4.jpg',
     'author': 'Ypsilon from Finland', 'licence': 'CC0 1.0 (Creative Commons Zero, Public Domain Dedication)', 'date': '2022-07-02'},
]
TW, TT, TL = 32, 44, 40          # a figure's tile: width, torso height (head to waist), leg-skin height
RANKS, FILES = 4, 10             # the mass's ranks and files on one card
COUNT = RANKS * FILES
SUN = np.array([-0.45, -0.55, 0.70]); SUN = SUN / np.linalg.norm(SUN)
SEED = 1223

def detect(src):
    im = Image.open(os.path.join(SRC_DIR, src['file'])).convert('RGB')
    x0, y0, x1, y1 = src['band']
    band = np.asarray(im.crop((x0, y0, x1, y1))).astype(np.float32)
    R, G, B = band[..., 0], band[..., 1], band[..., 2]
    Y = 0.299 * R + 0.587 * G + 0.114 * B
    Cb = 128 - 0.168736 * R - 0.331264 * G + 0.5 * B
    Cr = 128 + 0.5 * R - 0.418688 * G - 0.081312 * B
    skin = (Cr > 138) & (Cr < 172) & (Cb > 82) & (Cb < 128) & (Y > 70) & (Y < 235)
    skin = ndimage.binary_opening(skin, structure=np.ones((3, 3)))
    lab, n = ndimage.label(skin)
    boxes = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        area = int((lab[sl] == i).sum())
        if area < 40 or area > 450 or not (0.8 <= h / max(1, w) <= 2.0) or w < 7: continue
        if sl[0].start > 0.5 * band.shape[0]: continue   # a face in the band's upper half only: the FAR rows (lower down a skin blob is an arm or a hand)
        fw, fh = max(w, 9), max(h, 11)
        cx = (sl[1].start + sl[1].stop) / 2; top = sl[0].start
        bx0, bx1 = int(cx - 1.45 * fw), int(cx + 1.45 * fw)
        by0, by1 = int(top - 0.45 * fh), int(top + 3.6 * fh)
        if bx0 < 0 or by0 < 0 or bx1 > band.shape[1] or by1 > band.shape[0]: continue
        boxes.append({'x0': bx0, 'y0': by0, 'x1': bx1, 'y1': by1, 'face': [int(sl[1].start), int(sl[0].start), w, h], 'area': area})
    return im, band, boxes

def verify(band, boxes):
    kept = []
    for b in sorted(boxes, key=lambda q: -q['area']):
        t = band[b['y0']:b['y1'], b['x0']:b['x1']]
        L = 0.299 * t[..., 0] + 0.587 * t[..., 1] + 0.114 * t[..., 2]
        mx, mn = t.max(axis=2), t.min(axis=2)
        sat = (mx - mn) / np.maximum(mx, 1)
        white = ((L > 210) & (sat < 0.15)).mean()
        red = ((t[..., 0] > 150) & (t[..., 1] < 90) & (t[..., 2] < 90)).mean()
        if white > 0.30 or red > 0.25 or L.std() < 18: b['why'] = 'canopy/paving'; continue
        ok = True
        for k in kept:
            ix = max(0, min(b['x1'], k['x1']) - max(b['x0'], k['x0'])); iy = max(0, min(b['y1'], k['y1']) - max(b['y0'], k['y0']))
            inter = ix * iy; uni = (b['x1'] - b['x0']) * (b['y1'] - b['y0']) + (k['x1'] - k['x0']) * (k['y1'] - k['y0']) - inter
            if uni > 0 and inter / uni > 0.25: ok = False; break
        if ok: kept.append(b)
    return kept

def silhouette():
    """One figure's head-and-torso alpha: a head, a neck, shoulders falling to a waist (soft edge)."""
    m = Image.new('L', (TW * 4, TT * 4), 0); d = ImageDraw.Draw(m)
    S = 4
    d.ellipse([TW * S / 2 - 7.5 * S, 1 * S, TW * S / 2 + 7.5 * S, 19 * S], fill=255)                   # the head
    d.rectangle([TW * S / 2 - 3.5 * S, 15 * S, TW * S / 2 + 3.5 * S, 21 * S], fill=255)                # the neck
    d.polygon([(2 * S, 25 * S), (TW * S / 2 - 6 * S, 19 * S), (TW * S / 2 + 6 * S, 19 * S), ((TW - 2) * S, 25 * S),
               ((TW - 5) * S, TT * S), (5 * S, TT * S)], fill=255)                                     # shoulders to the waist
    d.ellipse([1 * S, 19 * S, 9 * S, 31 * S], fill=255); d.ellipse([(TW - 9) * S, 19 * S, (TW - 1) * S, 31 * S], fill=255)   # round shoulders
    return np.asarray(m.resize((TW, TT), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255

def relief(rgb):
    """Lift a tile to relief: luminance -> height -> normals -> lit by the field's sun; then desaturate so the livery's tint carries."""
    a = rgb.astype(np.float32)
    L = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    h = ndimage.gaussian_filter(L / 255.0, 1.0) * 2.2
    gy, gx = np.gradient(h)
    n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    shade = np.clip(0.62 + 0.55 * (n @ SUN), 0.45, 1.3)
    grey = L[..., None]
    a = grey + (a - grey) * 0.4                               # 40 % of the colour kept
    return np.clip(a * shade[..., None], 0, 255)

def leg_skin(torso_rgb, alpha):
    """Hose, trousers and boots CUED FROM THIS FIGURE: its lower cloth stretched down the leg with fold shading; boots from its shadows."""
    t = torso_rgb.astype(np.float32)
    rows = t[int(TT * 0.68):TT - 2]                          # the waist and skirts of the real person
    wa = alpha[int(TT * 0.68):TT - 2] > 0.5
    cloth = rows[wa].mean(axis=0) if wa.any() else np.array([90.0, 80.0, 70.0])
    patch = Image.fromarray(np.clip(rows, 0, 255).astype(np.uint8)).resize((TW, TL), Image.BICUBIC)
    p = np.asarray(patch).astype(np.float32)
    p = p * 0.55 + cloth * 0.45                               # the person's own cloth, its texture kept
    yy = np.linspace(0, 1, TL)[:, None]
    xx = np.linspace(-1, 1, TW)[None, :]
    folds = 0.86 + 0.14 * np.cos(xx * 9.0 + yy * 2.5) ** 2   # hose folds down the leg
    p = p * folds[..., None] * (0.92 - 0.12 * yy)[..., None]
    shadow = np.percentile(t.reshape(-1, 3), 12, axis=0)     # boots from the figure's own darks, toward leather
    boot = shadow * 0.55 + np.array([62.0, 44.0, 30.0]) * 0.45
    bmask = (yy > 0.78).astype(np.float32)[..., None]              # the boots: the bottom fifth of the leg
    boots = boot * (0.85 + 0.15 * np.cos(xx * 3.0))[..., None]      # leather, lit a little across the shin
    p = p * (1 - bmask) + boots * bmask
    p[int(TL * 0.78)] = p[int(TL * 0.78)] * 0.7                # the boot top's edge
    return np.clip(p, 0, 255)

def build():
    tiles, debug_bands, used = [], [], []
    for si, src in enumerate(SOURCES):
        p = os.path.join(SRC_DIR, src['file'])
        if not os.path.isfile(p): sys.exit('missing source photo: %s (download it from %s)' % (src['file'], src['url']))
        im, band, boxes = detect(src)
        kept = verify(band, boxes)
        dbg = Image.fromarray(band.astype(np.uint8)); d = ImageDraw.Draw(dbg)
        for b in boxes: d.rectangle([b['x0'], b['y0'], b['x1'], b['y1']], outline=(255, 140, 0) if 'why' in b else (60, 60, 60))
        for b in kept: d.rectangle([b['x0'], b['y0'], b['x1'], b['y1']], outline=(0, 255, 0), width=2)
        debug_bands.append(dbg)
        for b in kept:
            tiles.append((si, b, band[b['y0']:b['y1'], b['x0']:b['x1']]))
    if len(tiles) < 12: sys.exit('only %d figures detected - too few for a mass' % len(tiles))
    rng = random.Random(SEED)
    rng.shuffle(tiles)
    alpha = silhouette()
    atlas = np.zeros((TT + TL, TW * COUNT, 4), dtype=np.float32)
    figs = []
    for i in range(COUNT):
        si, b, crop = tiles[i % len(tiles)]
        img = Image.fromarray(crop.astype(np.uint8)).resize((TW, TT), Image.LANCZOS)
        if i >= len(tiles): img = img.transpose(Image.FLIP_LEFT_RIGHT)   # a second use of a figure is mirrored
        rgb = relief(np.asarray(img))
        legs = leg_skin(rgb, alpha)
        atlas[:TT, i * TW:(i + 1) * TW, :3] = rgb
        atlas[:TT, i * TW:(i + 1) * TW, 3] = alpha * 255
        atlas[TT:, i * TW:(i + 1) * TW, :3] = legs
        atlas[TT:, i * TW:(i + 1) * TW, 3] = 255
        used.append((si, b))
    order = list(range(COUNT)); rng.shuffle(order)
    for i in range(COUNT):
        figs.append({'tile': i, 'rank': i // FILES, 'file': i % FILES, 'order': order.index(i), 'src': used[i][0], 'box': [used[i][1]['x0'], used[i][1]['y0'], used[i][1]['x1'], used[i][1]['y1']]})
    png = io.BytesIO(); Image.fromarray(atlas.astype(np.uint8), 'RGBA').save(png, 'PNG', optimize=True)
    lines = ['// GENERATED by tools/masscard.py (V1223_MASS) from CC0 photographs - do not edit by hand; re-run the tool.',
             '// THE SOURCES (Creative Commons Zero, Public Domain Dedication - checked on Wikimedia Commons, 2026-11-14):']
    for s in SOURCES: lines.append('//   "%s" by %s, %s, %s - %s' % (s['title'], s['author'], s['date'], s['licence'], s['url']))
    lines += ['export const MASS_SOURCES = Object.freeze(%s);' % json.dumps([{k: s[k] for k in ('title', 'author', 'date', 'licence', 'url')} for s in SOURCES]),
              "export const ATLAS = 'assets/mass/mass-atlas.png';",
              'export const TILE = Object.freeze({ w: %d, torso: %d, legs: %d });' % (TW, TT, TL),
              'export const RANKS = %d, FILES = %d, COUNT = %d;' % (RANKS, FILES, COUNT),
              '/** Each figure: its atlas tile, its rank (0 = the back) and file, and its place in the FIXED removal order (0 falls first). */',
              'export const FIGURES = Object.freeze(%s);' % json.dumps([{k: f[k] for k in ('tile', 'rank', 'file', 'order')} for f in figs]),
              'export const ATLAS_SHA256 = %s;' % json.dumps(hashlib.sha256(png.getvalue()).hexdigest()), '']
    dbg = Image.new('RGB', (max(b.size[0] for b in debug_bands), sum(b.size[1] for b in debug_bands)))
    y = 0
    for b in debug_bands: dbg.paste(b, (0, y)); y += b.size[1]
    return png.getvalue(), '\n'.join(lines), dbg, len(tiles), figs

png, js, dbg, nt, figs = build()
if CHECK:
    same = os.path.isfile(ATLAS) and open(ATLAS, 'rb').read() == png and os.path.isfile(DATA) and io.open(DATA, encoding='utf-8', newline='').read() == js
    print('masscard: %d figures detected; the atlas and data %s' % (nt, 'match' if same else 'DIFFER'))
    sys.exit(0 if same else 1)
for p in (ATLAS, DATA):
    if os.path.isfile(p) and not FORCE: sys.exit('%s exists - --check to compare, --force to rebuild' % p)
os.makedirs(os.path.dirname(ATLAS), exist_ok=True)
open(ATLAS, 'wb' if FORCE else 'xb').write(png)
io.open(DATA, 'w' if FORCE else 'x', encoding='utf-8', newline='').write(js)
dbg.save(DEBUG)
print('masscard: %d figures detected, %d placed in %d ranks of %d; atlas %d bytes; debug overlay %s' % (nt, len(figs), RANKS, FILES, len(png), DEBUG))
