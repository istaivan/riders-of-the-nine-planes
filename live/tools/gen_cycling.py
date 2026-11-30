#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""WRITE REAL IFF ILBM FILES, WITH COLOUR-CYCLING RANGES.

v4.20. `live/polyasset/ilbm.js` has had a working CRNG decoder since v3.66 —
colour cycling, the capability the playbook calls the one thing nothing since
Deluxe Paint does, because everything since assumed truecolour and threw the
palette away. It decoded nothing, because **there were no ILBM files to decode
and the glue never even loaded it.**

This writes the files. Not demos — the two surfaces a player stares at longest
in the newest content:

  lists-sand.iff    THE GROUND OF THE LISTS. Trodden sand with dust drifting
                    across it. The drift is EIGHT PALETTE INDICES ROTATING,
                    not eight frames: one 96x64 image, a CRNG range, and a
                    rate. That is the whole trick and it is why a 1985 machine
                    could afford moving water.

  reach-<biome>.iff THE MARCH'S GROUND for the three biomes whose whole
                    character is that they MOVE: the Standing Mire (water
                    creeping), the Ash Flats (embers guttering) and the Rime
                    Wold (frost crawling). Riding across a still swamp and
                    riding across one where the water is visibly moving are
                    different experiences and cost one palette range.

── WHY THE FILE IS WRITTEN BY HAND ─────────────────────────────────────────
Pillow cannot write ILBM, and no maintained Python library writes CRNG. So the
chunks are assembled here byte by byte — FORM/ILBM, BMHD, CMAP, CRNG, CAMG,
BODY — which is also the point: the format is documented in the code that
produces it, and `ilbm.js` decodes exactly this.

BODY is written **uncompressed** (BMHD compression = 0). ByteRun1 is
implemented in the decoder and could be used; at these sizes it saves a few
hundred bytes and costs the ability to read the file in a hex editor while
debugging, which is the wrong trade for an asset nobody has decoded yet.

    python live/tools/gen_cycling.py
"""
import math
import os
import struct

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'assets', 'gen'))


# ---------------------------------------------------------------------------
# THE FORMAT, written by hand
# ---------------------------------------------------------------------------

def chunk(tag, payload):
    """One IFF chunk: tag, big-endian length, payload, word-aligned."""
    out = tag.encode('ascii') + struct.pack('>I', len(payload)) + payload
    if len(payload) & 1:
        out += b'\x00'
    return out


def planar(indices, w, h, planes):
    """
    Indices -> BITPLANES, which is the piece of archaeology that makes ILBM
    ILBM. Plane 0 holds bit 0 of every pixel, plane 1 holds bit 1, and a
    pixel's palette index is assembled by reading one bit from each. That is
    not a quirk: it is how the hardware scanned out, and it is why a 32-colour
    image cost 5/8 of a byte per pixel in 1985.
    """
    row_bytes = ((w + 15) // 16) * 2
    out = bytearray()
    for y in range(h):
        for p in range(planes):
            row = bytearray(row_bytes)
            for x in range(w):
                if (indices[y * w + x] >> p) & 1:
                    row[x >> 3] |= 0x80 >> (x & 7)
            out += row
    return bytes(out)


def write_ilbm(path, w, h, palette, indices, ranges, camg=0):
    """
    palette : list of (r, g, b)
    indices : flat list of palette indices, w*h long
    ranges  : list of (low, high, rate, reverse) — THE POINT OF THE FILE
    """
    planes = max(1, math.ceil(math.log2(max(2, len(palette)))))

    bmhd = struct.pack(
        '>HHhhBBBBHBBhh',
        w, h, 0, 0,        # width, height, x, y
        planes, 0, 0, 0,   # planes, masking, compression=0, pad
        0,                 # transparent colour
        1, 1,              # aspect x, y
        w, h,              # page width, height
    )

    cmap = bytearray()
    for (r, g, b) in palette:
        cmap += bytes((r & 255, g & 255, b & 255))

    body = planar(indices, w, h, planes)

    parts = chunk('BMHD', bmhd) + chunk('CMAP', bytes(cmap))
    parts += chunk('CAMG', struct.pack('>I', camg))
    for (low, high, rate, reverse) in ranges:
        # pad(2) rate(2) flags(2) low(1) high(1). Flag bit 0 = active,
        # bit 1 = cycle the other way.
        flags = 1 | (2 if reverse else 0)
        parts += chunk('CRNG', struct.pack('>HHHBB', 0, rate, flags, low, high))
    parts += chunk('BODY', body)

    form = b'ILBM' + parts
    data = b'FORM' + struct.pack('>I', len(form)) + form

    if not os.path.isdir(OUT):
        os.makedirs(OUT)
    with open(path, 'wb') as fh:
        fh.write(data)
    return len(data)


# ---------------------------------------------------------------------------
# A LITTLE VALUE NOISE, so a ground is a field rather than a pattern
# ---------------------------------------------------------------------------

def noise(w, h, freq, seed):
    import random
    rng = random.Random(seed)
    g = [[rng.random() for _ in range(freq + 1)] for _ in range(freq + 1)]
    for i in range(freq + 1):          # wrap, so the tile tiles
        g[i][freq] = g[i][0]
        g[freq][i] = g[0][i]
    out = []
    for y in range(h):
        fy = (y / h) * freq
        y0 = int(fy)
        ty = fy - y0
        ty = ty * ty * (3 - 2 * ty)
        for x in range(w):
            fx = (x / w) * freq
            x0 = int(fx)
            tx = fx - x0
            tx = tx * tx * (3 - 2 * tx)
            a = g[y0][x0] * (1 - tx) + g[y0][x0 + 1] * tx
            b = g[y0 + 1][x0] * (1 - tx) + g[y0 + 1][x0 + 1] * tx
            out.append(a * (1 - ty) + b * ty)
    return out


def ramp(a, b, n):
    """n colours from a to b, inclusive."""
    return [
        tuple(int(a[i] + (b[i] - a[i]) * (k / max(1, n - 1))) for i in range(3))
        for k in range(n)
    ]


# ---------------------------------------------------------------------------
# THE GROUNDS
# ---------------------------------------------------------------------------

def lists_sand(w=96, h=64):
    """
    THE GROUND OF THE LISTS.

    Sixteen colours: eight of trodden sand (static) and EIGHT OF DRIFTING DUST
    (indices 8..15, cycling). The dust indices are sprinkled along the lines a
    horse would have churned, so what moves is exactly what a horse threw up.
    """
    base = ramp((188, 164, 118), (126, 104, 70), 8)
    dust = ramp((214, 198, 158), (158, 140, 104), 8)
    pal = base + dust

    n = noise(w, h, 6, 4200)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            # The tilt is ridden along its length, so the churn runs in bands.
            band = 0.5 + 0.5 * math.sin(y * 0.42 + math.sin(x * 0.07) * 1.4)
            k = int(max(0.0, min(0.999, v * 0.55 + band * 0.45)) * 8)
            if band > 0.72 and v > 0.42:
                idx.append(8 + (k % 8))        # dust: the cycling half
            else:
                idx.append(k)                  # sand: still
    # rate 16384 == once per frame at 60Hz. A quarter of that is a drift you
    # notice without it becoming a barber's pole.
    return pal, idx, [(8, 15, 3800, False)]


def mire(w=64, h=64):
    """THE STANDING MIRE — water creeping through reed and peat."""
    peat = ramp((44, 58, 44), (74, 92, 66), 8)
    water = ramp((60, 104, 96), (118, 176, 158), 8)
    pal = peat + water
    n = noise(w, h, 5, 77)
    n2 = noise(w, h, 9, 501)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x] * 0.7 + n2[y * w + x] * 0.3
            if v < 0.44:
                idx.append(8 + int((v / 0.44) * 7.99))
            else:
                idx.append(int(((v - 0.44) / 0.56) * 7.99))
    return pal, idx, [(8, 15, 2400, False)]


def ashflat(w=64, h=64):
    """THE ASH FLATS — embers guttering under a grey crust."""
    ash = ramp((58, 52, 50), (128, 116, 104), 8)
    ember = [(90, 30, 16), (140, 48, 18), (188, 74, 22), (226, 116, 34),
             (250, 168, 62), (226, 116, 34), (188, 74, 22), (140, 48, 18)]
    pal = ash + ember
    n = noise(w, h, 7, 913)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            if v > 0.70:
                idx.append(8 + int(((v - 0.70) / 0.30) * 7.99))
            else:
                idx.append(int((v / 0.70) * 7.99))
    # Faster: an ember flickers, it does not drift.
    return pal, idx, [(8, 15, 6200, False)]


def rimewold(w=64, h=64):
    """THE RIME WOLD — frost crawling over blue stone. Cycles BACKWARD."""
    stone = ramp((92, 108, 126), (150, 170, 190), 8)
    frost = ramp((198, 226, 244), (240, 250, 255), 4) + ramp((240, 250, 255), (198, 226, 244), 4)
    pal = stone + frost
    n = noise(w, h, 6, 3311)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            edge = abs(v - 0.5)
            if edge < 0.09:
                idx.append(8 + int((edge / 0.09) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # Reverse, so the frost crawls INWARD. The flag exists; use it.
    return pal, idx, [(8, 15, 1700, True)]


# ---------------------------------------------------------------------------
# v4.75 - THE OTHER FIVE BIOMES.
#
# The Reach has eight biomes and three of them moved. The other five were
# still ground under a flat tint, which is the difference between riding
# through a place and riding across a swatch.
#
# The vault made this cheap: 441 loose files became one container at 101.1% of
# the bytes, so the file-count ceiling that used to argue against new art no
# longer does. THAT is what "enhance and condense" is supposed to mean - the
# condensing buys the enhancing, and the player only ever sees the second half.
#
# `saltmarch` also carries TWO CRNG ranges. `ilbm.js` has looped over
# `img.ranges` since v3.66 and no file has ever had more than one, so the
# multi-range path in the decoder has never once run. It runs now.
# ---------------------------------------------------------------------------

def downs(w=64, h=64):
    """
    THE OPEN DOWNS - wind combing the grass.

    The cheapest ride in the Reach and, until now, the dullest to look at. What
    cycles is a SHEEN: eight greens from shadowed blade to sunlit, laid along
    the comb of the wind, so the light travels across the field and the grass
    itself never moves. Deluxe Paint's oldest trick and still the best one.
    """
    turf = ramp((72, 108, 68), (124, 160, 108), 8)
    sheen = ramp((132, 186, 122), (196, 226, 158), 5) + ramp((196, 226, 158), (132, 186, 122), 3)
    pal = turf + sheen
    n = noise(w, h, 5, 8801)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            # The comb runs on a diagonal, so the sheen crosses the tile.
            comb = 0.5 + 0.5 * math.sin((x * 0.30 + y * 0.16) + v * 2.1)
            if comb > 0.66:
                idx.append(8 + int(((comb - 0.66) / 0.34) * 7.99))
            else:
                idx.append(int(min(0.999, v * 0.6 + comb * 0.4) * 7.99))
    # Slow. Wind over open ground is a long swell, not a flicker.
    return pal, idx, [(8, 15, 1500, False)]


def gloam(w=64, h=64):
    """
    THE GLOAMING - dusk, and something out on it carrying a light.

    Sparse on purpose: the cycling indices are a small minority of pixels, so
    what the eye catches is a handful of lamps guttering across a still violet
    country rather than the whole ground breathing. A cycling range does not
    have to cover the field to sell the field.
    """
    dusk = ramp((38, 32, 52), (104, 92, 136), 8)
    lamp = [(96, 82, 130), (140, 118, 170), (186, 160, 208), (222, 200, 236),
            (240, 226, 250), (208, 182, 226), (162, 138, 190), (122, 102, 154)]
    pal = dusk + lamp
    n = noise(w, h, 8, 4477)
    n2 = noise(w, h, 14, 991)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            spark = n2[y * w + x]
            if spark > 0.86 and v > 0.38:
                idx.append(8 + int(((spark - 0.86) / 0.14) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    return pal, idx, [(8, 15, 2900, False)]


def saltmarch(w=64, h=64):
    """
    THE SALT MARCH - a tide sliding over salt crust.

    THIRTY-TWO COLOURS AND TWO RANGES, which is the first time either has been
    asked of the writer or the decoder. Five planes, not four; two CRNG chunks,
    not one. The tide (16..23) is slow and reversed, running back up the flat;
    the crust glitter (24..31) is fast and forward, because salt in sun does
    not swell, it winks.
    """
    mud = ramp((92, 88, 74), (140, 134, 116), 8)
    crust = ramp((186, 190, 186), (232, 238, 240), 8)
    tide = ramp((78, 132, 158), (150, 206, 226), 5) + ramp((150, 206, 226), (78, 132, 158), 3)
    glitter = ramp((226, 232, 236), (255, 255, 255), 3) + ramp((255, 255, 255), (200, 212, 220), 5)
    pal = mud + crust + tide + glitter          # 32 -> five bitplanes

    n = noise(w, h, 5, 6161)
    n2 = noise(w, h, 11, 313)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            g = n2[y * w + x]
            if v < 0.40:                                   # under water
                idx.append(16 + int((v / 0.40) * 7.99))
            elif g > 0.88:                                 # a fleck of salt
                idx.append(24 + int(((g - 0.88) / 0.12) * 7.99))
            elif v > 0.68:                                 # dried crust
                idx.append(8 + int(((v - 0.68) / 0.32) * 7.99))
            else:                                          # wet mud
                idx.append(int(((v - 0.40) / 0.28) * 7.99))
    return pal, idx, [(16, 23, 1400, True), (24, 31, 7400, False)]


def cogwaste(w=64, h=64):
    """
    THE COG WASTE - dead machinery that has not stopped.

    The one ground where cycling does something no amount of frames would do
    cheaply: a stepped ramp on a ring of teeth reads as ROTATION. Nothing in
    the image moves and the gears turn. Fast, because a gear that drifts looks
    broken and this waste is many things but it is not idle.
    """
    rust = ramp((84, 58, 38), (150, 112, 68), 8)
    # Hard steps rather than a smooth ramp - a gradient slides, teeth TURN.
    #
    # And EIGHT DISTINCT COLOURS, which the first cut of this did not have: it
    # alternated two, and a range of two colours repeated four times is
    # IDENTICAL TO ITSELF under every even rotation. The asset audit caught it
    # ("the palette does not visibly move") on a ground whose entire premise is
    # movement. Alternating bright and dark is the LOOK; the eight values still
    # have to differ, or half the clock is a still picture.
    LIT = (46, 62, 198, 226, 54, 78, 184, 212)
    tooth = [(v + 30, v + 14, 60 + v // 4) for v in LIT]
    pal = rust + tooth
    n = noise(w, h, 6, 2727)
    idx = []
    cx, cy = w / 2.0, h / 2.0
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            dx, dy = x - cx, y - cy
            r = math.sqrt(dx * dx + dy * dy)
            ang = math.atan2(dy, dx)
            # Two rings of teeth, and the rest is rust and swarf.
            ring = None
            if 11.0 < r < 17.0:
                ring = 9
            elif 23.0 < r < 28.5:
                ring = 15
            if ring is not None and (int((ang + math.pi) / (2 * math.pi) * ring) % 2) == 0:
                idx.append(8 + (int((ang + math.pi) / (2 * math.pi) * ring * 4) % 8))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    return pal, idx, [(8, 15, 5100, False)]


def thinland(w=64, h=64):
    """
    THE THIN COUNTRY - the most expensive ground to cross, and it should look
    like it is deciding whether to hold.

    An iridescent band cycling BACKWARD very slowly along the seams of the
    noise, so the wrongness crawls the opposite way to everything else in the
    Reach. The player will not be able to say why the Thin Country feels worse
    than the Rime Wold. The answer is that its palette runs the other way.
    """
    ground = ramp((58, 44, 78), (116, 96, 148), 8)
    thin = [(146, 118, 196), (176, 140, 226), (206, 168, 248), (226, 206, 255),
            (208, 232, 255), (176, 216, 250), (150, 176, 232), (140, 138, 214)]
    pal = ground + thin
    n = noise(w, h, 7, 5959)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            seam = abs(v - 0.5)
            if seam < 0.075:
                idx.append(8 + int((seam / 0.075) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    return pal, idx, [(8, 15, 1100, True)]


# ---------------------------------------------------------------------------
# v5.61 - D4, THE BONE KILNS: the first PLANE grounds that move.
#
# The outer eighteen planes mostly sat still, and the kiln family is where
# riders actually die. Palettes are the planes' own inks from data.js
# (floor / wall / accent), quantized from Aura-generated PBR reference
# stills. The CRNG rate is NOT invented here: it is the plane's weather
# rate already in data.js, in Deluxe Paint units -
# rate = PLANES[].weather.rate x 16384 - so bone-ash (0.26) drifts faster
# than clinker-fall (0.18), exactly as the weather already says.
# ---------------------------------------------------------------------------

def kilnash(w=64, h=64):
    """THE ASHING YARD - bone-ash drifting over a charcoal-plum crust."""
    crust = ramp((42, 36, 38), (78, 68, 72), 8)
    ash = ramp((150, 134, 140), (203, 182, 188), 4) + ramp((203, 182, 188), (150, 134, 140), 4)
    pal = crust + ash
    n = noise(w, h, 6, 1919)
    n2 = noise(w, h, 11, 2626)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x] * 0.72 + n2[y * w + x] * 0.28
            if v > 0.62:
                idx.append(8 + int(((v - 0.62) / 0.38) * 7.99))
            else:
                idx.append(int((v / 0.62) * 7.99))
    # weather 'boneash' rate 0.26 x 16384 = 4260
    return pal, idx, [(8, 15, 4260, False)]


def kilnheat(w=64, h=64):
    """THE LONG KILNS - ember heat pulsing through kiln-brick seams."""
    brick = ramp((40, 28, 34), (92, 62, 72), 8)
    ember = [(120, 50, 64), (160, 70, 84), (200, 96, 110), (224, 138, 156),
             (240, 170, 186), (224, 138, 156), (200, 96, 110), (160, 70, 84)]
    pal = brick + ember
    n = noise(w, h, 6, 2020)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            edge = abs(v - 0.5)
            if edge < 0.08:
                idx.append(8 + int((edge / 0.08) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'kilnheat' rate 0.24 x 16384 = 3932
    return pal, idx, [(8, 15, 3932, False)]


def clinker(w=64, h=64):
    """THE SLAG FIELDS - lilac clinker glints going out as they settle.
    Reversed, like the Rime Wold: clinker FALLS."""
    slag = ramp((30, 24, 30), (74, 58, 74), 8)
    glint = ramp((110, 84, 120), (185, 143, 196), 4) + ramp((185, 143, 196), (110, 84, 120), 4)
    pal = slag + glint
    n = noise(w, h, 8, 4141)
    n2 = noise(w, h, 13, 5151)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x] * 0.6 + n2[y * w + x] * 0.4
            if v > 0.74:
                idx.append(8 + int(((v - 0.74) / 0.26) * 7.99))
            else:
                idx.append(int((v / 0.74) * 7.99))
    # weather 'clinker' rate 0.18 x 16384 = 2949; reversed - it falls
    return pal, idx, [(8, 15, 2949, True)]


# ---------------------------------------------------------------------------
# v5.72 - D4, THE SINGING VOID: the between. Palettes from data.js
# (floor / wall / accent). The Hush barely moves; the Standing Chord
# holds one bright band; The Between crawls backward because there is
# no floor, only the agreement that there is.
# ---------------------------------------------------------------------------

def voidhush(w=64, h=64):
    """THE HUSH - faint aether motes drifting late, after the hoofbeat."""
    crust = ramp((14, 20, 36), (48, 58, 88), 8)
    mote = ramp((88, 104, 168), (168, 184, 255), 4) + ramp((168, 184, 255), (88, 104, 168), 4)
    pal = crust + mote
    n = noise(w, h, 5, 2222)
    n2 = noise(w, h, 13, 3333)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x] * 0.82 + n2[y * w + x] * 0.18
            if v > 0.78:
                idx.append(8 + int(((v - 0.78) / 0.22) * 7.99))
            else:
                idx.append(int((v / 0.78) * 7.99))
    # weather 'hush' rate 0.08 x 16384 = 1310
    return pal, idx, [(8, 15, 1310, False)]


def voidchord(w=64, h=64):
    """THE STANDING CHORD - one note, held, a bright seam cycling in place."""
    deep = ramp((16, 28, 48), (58, 82, 128), 8)
    note = [(120, 150, 210), (160, 188, 235), (201, 216, 255), (232, 238, 255),
            (201, 216, 255), (160, 188, 235), (120, 150, 210), (95, 127, 192)]
    pal = deep + note
    n = noise(w, h, 6, 2323)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            seam = abs(v - 0.5)
            if seam < 0.07:
                idx.append(8 + int((seam / 0.07) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'chord' rate 0.22 x 16384 = 3604
    return pal, idx, [(8, 15, 3604, False)]


def voidbetween(w=64, h=64):
    """THE BETWEEN - almost nothing. Reversed, like clinker: it recedes."""
    void = ramp((10, 16, 32), (40, 52, 80), 8)
    glint = ramp((80, 96, 160), (143, 168, 255), 4) + ramp((143, 168, 255), (80, 96, 160), 4)
    pal = void + glint
    n = noise(w, h, 4, 2424)
    n2 = noise(w, h, 17, 2525)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x] * 0.7 + n2[y * w + x] * 0.3
            if v > 0.86:
                idx.append(8 + int(((v - 0.86) / 0.14) * 7.99))
            else:
                idx.append(int((v / 0.86) * 7.99))
    # weather 'nothing' rate 0.04 x 16384 = 655; reversed - it recedes
    return pal, idx, [(8, 15, 655, True)]


# ---------------------------------------------------------------------------
# v6.31 - D4, THE SALT REACHES AND THE COG WASTES: two more outer families
# move. Same law as the kilns and the void: palette from data.js
# (floor / wall / accent), CRNG rate = PLANES[].weather.rate x 16384, so
# cold rain (0.30) runs faster than pressure (0.12) exactly as the weather
# already says, and the reversed flags say which way the motion runs.
# ---------------------------------------------------------------------------

def saltspray(w=64, h=64):
    """THE SALT SHALLOWS - brine crust, and a salt-spray drifting over it.
    The tide went out a long age ago and has not been seen since; what is
    left still moves anyway."""
    brine = ramp((28, 58, 68), (84, 134, 146), 8)
    spray = ramp((127, 208, 196), (198, 240, 230), 4) + ramp((198, 240, 230), (127, 208, 196), 4)
    pal = brine + spray
    n = noise(w, h, 6, 6161)
    n2 = noise(w, h, 12, 1616)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x] * 0.72 + n2[y * w + x] * 0.28
            if v > 0.62:
                idx.append(8 + int(((v - 0.62) / 0.38) * 7.99))
            else:
                idx.append(int((v / 0.62) * 7.99))
    # weather 'saltspray' rate 0.24 x 16384 = 3932
    return pal, idx, [(8, 15, 3932, False)]


def coldrain(w=64, h=64):
    """THE DROWNED MARCHES - cold rain raking the water's face.
    Reversed, like clinker: the streaks FALL."""
    deep = ramp((22, 48, 60), (66, 112, 128), 8)
    streak = ramp((143, 216, 230), (210, 244, 250), 4) + ramp((210, 244, 250), (143, 216, 230), 4)
    pal = deep + streak
    n = noise(w, h, 6, 2828)
    n2 = noise(w, h, 15, 4848)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x] * 0.55 + n2[y * w + x] * 0.45
            if v > 0.68:
                idx.append(8 + int(((v - 0.68) / 0.32) * 7.99))
            else:
                idx.append(int((v / 0.68) * 7.99))
    # weather 'coldrain' rate 0.30 x 16384 = 4915; reversed - it falls
    return pal, idx, [(8, 15, 4915, True)]


def pressure(w=64, h=64):
    """THE UNLIT TRENCH - almost nothing, glimmering very far down.
    The weight of it. Sparse on purpose: a handful of cold lights
    breathing at the bottom of the dark, so slow the eye has to wait."""
    dark = ramp((15, 32, 41), (46, 77, 92), 8)
    glimmer = [(95, 184, 204), (120, 208, 226), (150, 226, 240), (176, 240, 250),
               (150, 226, 240), (120, 208, 226), (95, 184, 204), (70, 150, 170)]
    pal = dark + glimmer
    n = noise(w, h, 7, 3131)
    n2 = noise(w, h, 19, 1919)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            spark = n2[y * w + x]
            if spark > 0.90 and v > 0.30:
                idx.append(8 + int(((spark - 0.90) / 0.10) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'pressure' rate 0.12 x 16384 = 1966 - the slowest of the family
    return pal, idx, [(8, 15, 1966, False)]


def sparkfall(w=64, h=64):
    """THE COG YARDS - sparks falling off something turning under the floor.
    Reversed, like cold rain and clinker: they FALL."""
    iron = ramp((51, 48, 31), (120, 112, 74), 8)
    spark = [(217, 164, 65), (240, 190, 90), (250, 214, 128), (255, 236, 170),
             (250, 214, 128), (240, 190, 90), (217, 164, 65), (180, 132, 52)]
    pal = iron + spark
    n = noise(w, h, 6, 6262)
    n2 = noise(w, h, 17, 3636)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            fleck = n2[y * w + x]
            if fleck > 0.86 and v > 0.34:
                idx.append(8 + int(((fleck - 0.86) / 0.14) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'sparkfall' rate 0.22 x 16384 = 3604; reversed - sparks fall
    return pal, idx, [(8, 15, 3604, True)]


def steam(w=64, h=64):
    """THE ENGINE FLOOR - steam rising off the deck plates.
    Reversed, because it RISES."""
    plate = ramp((58, 42, 24), (130, 92, 50), 8)
    steam = ramp((214, 178, 138), (250, 232, 210), 4) + ramp((250, 232, 210), (214, 178, 138), 4)
    pal = plate + steam
    n = noise(w, h, 6, 7272)
    n2 = noise(w, h, 11, 2727)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x] * 0.62 + n2[y * w + x] * 0.38
            if v > 0.66:
                idx.append(8 + int(((v - 0.66) / 0.34) * 7.99))
            else:
                idx.append(int((v / 0.66) * 7.99))
    # weather 'steam' rate 0.28 x 16384 = 4587; reversed - it rises
    return pal, idx, [(8, 15, 4587, True)]


def overrun(w=64, h=64):
    """THE GOVERNOR - a gear ring turning hot, and running away.
    The cogwaste recipe: a stepped ramp on a ring of teeth reads as
    ROTATION, no frames needed. Fast, because a gear that drifts looks
    broken, and the Governor is anything but idle."""
    case = ramp((43, 31, 18), (110, 82, 48), 8)
    LIT = (52, 190, 76, 222, 62, 200, 88, 210)
    tooth = [(v + 20, v + 8, 40 + v // 5) for v in LIT]
    pal = case + tooth
    n = noise(w, h, 6, 8383)
    idx = []
    cx, cy = w / 2.0, h / 2.0
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            dx, dy = x - cx, y - cy
            r = math.sqrt(dx * dx + dy * dy)
            ang = math.atan2(dy, dx)
            ring = None
            if 12.0 < r < 18.0:
                ring = 9
            elif 24.0 < r < 29.5:
                ring = 15
            if ring is not None and (int((ang + math.pi) / (2 * math.pi) * ring) % 2) == 0:
                idx.append(8 + (int((ang + math.pi) / (2 * math.pi) * ring * 4) % 8))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'overrun' rate 0.20 x 16384 = 3277 - hot and turning
    return pal, idx, [(8, 15, 3277, False)]


# --------------------------------------------------------------------------
# v6.47 - D4, THE LAST TWO FAMILIES STILL. The gilded and the under were the
# only outer grounds left standing still, and they are the two with the most
# to say: gold-leaf drifting over brass, a ticker that never stops, ledger-
# dust in the dark, and then the chains, the dusk and the quench of the
# planes nobody comes back from. Rates are the planes' own weather x 16384
# (see tools/gen_cycling.py for the arithmetic); reversed says which way it
# runs - the leaf falls, the dusk falls, the quench smothers.
# --------------------------------------------------------------------------
def gildedleaf(w=64, h=64):
    """THE GILDED APPROACH - gold-leaf drift sifting down over brass-gilt
    floor. Reversed, like clinker: the leaf FALLS."""
    brass = ramp((58, 48, 26), (138, 116, 70), 8)
    leaf = [(168, 132, 58), (200, 162, 82), (232, 196, 116), (252, 226, 150),
            (232, 196, 116), (200, 162, 82), (168, 132, 58), (128, 98, 44)]
    pal = brass + leaf
    n = noise(w, h, 6, 4242)
    n2 = noise(w, h, 15, 3131)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            fleck = n2[y * w + x]
            if fleck > 0.80 and v > 0.30:
                idx.append(8 + int(((fleck - 0.80) / 0.20) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'goldleaf' rate 0.18 x 16384 = 2949; reversed - the leaf falls
    return pal, idx, [(8, 15, 2949, True)]


def gildedticker(w=64, h=64):
    """THE GRAND EXCHANGE - the ticker-tide: gilt bands sweeping sideways
    over the dealing floor, forever. A diagonal ribbon whose index rotates
    reads as a tide rolling, no frames needed."""
    floor = ramp((52, 44, 30), (126, 108, 74), 8)
    tick = [(196, 158, 74), (220, 186, 104), (244, 214, 138), (255, 236, 172),
            (244, 214, 138), (220, 186, 104), (196, 158, 74), (160, 124, 60)]
    pal = floor + tick
    n = noise(w, h, 6, 5050)
    idx = []
    period = 20
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            band = (x + y) % period
            if band < 8:
                idx.append(8 + band)
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'tickertide' rate 0.26 x 16384 = 4259 - the tide never stills
    return pal, idx, [(8, 15, 4259, False)]


def gildedvault(w=64, h=64):
    """THE UNDER-VAULTS - ledger-dust. The deeper ledger rooms where the
    air has not moved in an age and the gilt still catches the motes.
    Sparse and slow, like the Trench's pressure below."""
    vault = ramp((44, 40, 30), (96, 84, 60), 8)
    mote = [(150, 128, 74), (180, 158, 96), (210, 190, 126), (234, 214, 150),
            (210, 190, 126), (180, 158, 96), (150, 128, 74), (116, 98, 56)]
    pal = vault + mote
    n = noise(w, h, 7, 5959)
    n2 = noise(w, h, 19, 3232)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            spark = n2[y * w + x]
            if spark > 0.90 and v > 0.30:
                idx.append(8 + int(((spark - 0.90) / 0.10) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'ledger-dust' rate 0.14 x 16384 = 2293 - motes, not storms
    return pal, idx, [(8, 15, 2293, False)]


def underchain(w=64, h=64):
    """THE CHAINWORKS - chains as thick as roads, and the glint running
    down their links as the vast things shift far above. Vertical links
    whose lit face rotates reads as hauling, slow and unstoppable."""
    dark = ramp((26, 16, 32), (74, 52, 88), 8)
    glint = [(148, 108, 168), (182, 142, 200), (216, 178, 232), (244, 210, 252),
             (216, 178, 232), (182, 142, 200), (148, 108, 168), (96, 66, 120)]
    pal = dark + glint
    n = noise(w, h, 6, 6060)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            link = (x * 3 + y) % 16
            if link < 8 and v > 0.28:
                idx.append(8 + link)
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'chain-brass' rate 0.16 x 16384 = 2621 - the hauling never stops
    return pal, idx, [(8, 15, 2621, False)]


def underdusk(w=64, h=64):
    """THE HEAD OF THE NAIL - duskfall: the failing light sifting down on
    the one plane that stands above all the rest of the dark. Reversed,
    like cold rain and clinker: it FALLS."""
    murk = ramp((22, 12, 28), (66, 44, 78), 8)
    dusk = [(120, 84, 140), (150, 112, 168), (184, 148, 200), (214, 178, 228),
            (184, 148, 200), (150, 112, 168), (120, 84, 140), (82, 54, 100)]
    pal = murk + dusk
    n = noise(w, h, 6, 6868)
    n2 = noise(w, h, 15, 3434)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            fleck = n2[y * w + x]
            if fleck > 0.80 and v > 0.30:
                idx.append(8 + int(((fleck - 0.80) / 0.20) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'duskfall' rate 0.13 x 16384 = 2129; reversed - it falls
    return pal, idx, [(8, 15, 2129, True)]


def underquench(w=64, h=64):
    """THE UNDERMOST - the quench: a few last embers going out in the dark
    nobody has come back to write. The sparsest ground in the game, and
    reversed, because even what little is left is still dying."""
    void = ramp((16, 9, 22), (48, 32, 58), 8)
    ember = [(140, 60, 110), (176, 84, 134), (210, 112, 160), (240, 140, 186),
             (210, 112, 160), (176, 84, 134), (140, 60, 110), (96, 40, 78)]
    pal = void + ember
    n = noise(w, h, 7, 7777)
    n2 = noise(w, h, 19, 4343)
    idx = []
    for y in range(h):
        for x in range(w):
            v = n[y * w + x]
            spark = n2[y * w + x]
            if spark > 0.93 and v > 0.30:
                idx.append(8 + int(((spark - 0.93) / 0.07) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    # weather 'quench' rate 0.11 x 16384 = 1802 - the slowest in the game
    return pal, idx, [(8, 15, 1802, True)]


def portal(w=64, h=64):
    """LATTICE GATE — cyan ripple cycling on a rectangular seam.
    Aura's four frames told us which indices to rotate: the pale cyan
    band. Rate sits with aether weather (node-storm 0.26 x 16384)."""
    void = ramp((4, 8, 20), (18, 36, 64), 8)
    ripple = [(36, 88, 140), (66, 140, 196), (102, 192, 230), (160, 228, 255),
              (200, 244, 255), (160, 228, 255), (102, 192, 230), (66, 140, 196)]
    pal = void + ripple
    n = noise(w, h, 5, 909)
    idx = []
    cx, cy = (w - 1) / 2.0, (h - 1) / 2.0
    for y in range(h):
        for x in range(w):
            dx = abs(x - cx) / cx
            dy = abs(y - cy) / cy
            ring = max(dx, dy)
            v = n[y * w + x]
            if 0.42 < ring < 0.88:
                idx.append(8 + int(min(0.999, v) * 7.99))
            else:
                idx.append(int(min(0.999, v) * 7.99))
    return pal, idx, [(8, 15, 4259, False)]


GROUNDS = {
    'lists-sand': (lists_sand, 96, 64),
    'cycle-mire': (mire, 64, 64),
    'cycle-ashflat': (ashflat, 64, 64),
    'cycle-rimewold': (rimewold, 64, 64),
    # v4.75 - the five biomes that were still ground.
    'cycle-downs': (downs, 64, 64),
    'cycle-gloam': (gloam, 64, 64),
    'cycle-saltmarch': (saltmarch, 64, 64),
    'cycle-cogwaste': (cogwaste, 64, 64),
    'cycle-thinland': (thinland, 64, 64),
    'cycle-kilnash': (kilnash, 64, 64),
    'cycle-kilnheat': (kilnheat, 64, 64),
    'cycle-clinker': (clinker, 64, 64),
    # v5.72 - D4, THE SINGING VOID. Trunk ids: void_hush / void_chord /
    # void_between. Rates = weather.rate x 16384.
    'cycle-voidhush': (voidhush, 64, 64),
    'cycle-voidchord': (voidchord, 64, 64),
    'cycle-voidbetween': (voidbetween, 64, 64),
    # v5.87 — Aura lattice strip quantized: cyan ripple CRNG. The portal
    # on the plane is this file; the flipbook is the crossing VFX.
    'cycle-portal': (portal, 64, 64),
    # v6.31 - D4, THE SALT REACHES and THE COG WASTES. Rates are the
    # planes' own weather x 16384; reversed flags say which way it runs.
    'cycle-saltspray': (saltspray, 64, 64),
    'cycle-coldrain': (coldrain, 64, 64),
    'cycle-pressure': (pressure, 64, 64),
    'cycle-sparkfall': (sparkfall, 64, 64),
    'cycle-steam': (steam, 64, 64),
    'cycle-overrun': (overrun, 64, 64),
    # v6.47 - D4, THE LAST TWO FAMILIES STILL. The gilded (gold-leaf drift /
    # ticker-tide / ledger-dust) and the under (chain glint / duskfall /
    # quench). Rates are the planes' own weather x 16384 (see the recipes).
    'cycle-gildedleaf': (gildedleaf, 64, 64),
    'cycle-gildedticker': (gildedticker, 64, 64),
    'cycle-gildedvault': (gildedvault, 64, 64),
    'cycle-underchain': (underchain, 64, 64),
    'cycle-underdusk': (underdusk, 64, 64),
    'cycle-underquench': (underquench, 64, 64),
}


def main():
    made = []
    for name, (fn, w, h) in sorted(GROUNDS.items()):
        pal, idx, ranges = fn(w, h)
        path = os.path.join(OUT, name + '.iff')
        n = write_ilbm(path, w, h, pal, idx, ranges)
        made.append((name, n, len(pal), ranges))

    print('%d cycling ILBMs written to %s' % (len(made), OUT))
    for name, n, ncol, ranges in made:
        lo, hi, rate, rev = ranges[0]
        print('  %-16s %6d bytes  %2d colours  cycling %d..%d at %d%s'
              % (name + '.iff', n, ncol, lo, hi, rate, ' (reversed)' if rev else ''))

    # A file nobody has decoded is a file that does not work. Read every one
    # back with the same logic ilbm.js uses before claiming success.
    print('')
    print('reading them back:')
    ok = True
    for name, _n, _c, _r in made:
        got = verify(os.path.join(OUT, name + '.iff'))
        print('  %-16s %s' % (name + '.iff', got))
        if 'FAIL' in got:
            ok = False
    return 0 if ok else 1


def verify(path):
    """A minimal ILBM reader — the twin of the twin, to prove the writer."""
    with open(path, 'rb') as fh:
        b = fh.read()
    if b[0:4] != b'FORM' or b[8:12] != b'ILBM':
        return 'FAIL not a FORM ILBM'
    p = 12
    hdr = None
    ranges = []
    body = None
    while p + 8 <= len(b):
        tag = b[p:p + 4].decode('ascii', 'replace')
        ln = struct.unpack('>I', b[p + 4:p + 8])[0]
        data = b[p + 8:p + 8 + ln]
        if tag == 'BMHD':
            w, h = struct.unpack('>HH', data[0:4])
            planes = data[8]
            comp = data[10]
            hdr = (w, h, planes, comp)
        elif tag == 'CRNG':
            rate, flags = struct.unpack('>HH', data[2:6])
            if flags & 1:
                ranges.append((data[6], data[7], rate))
        elif tag == 'BODY':
            body = data
        p += 8 + ln + (ln & 1)
    if not hdr:
        return 'FAIL no BMHD'
    w, h, planes, comp = hdr
    if body is None:
        return 'FAIL no BODY'
    want = ((w + 15) // 16) * 2 * planes * h
    if len(body) != want:
        return 'FAIL BODY is %d bytes, wanted %d' % (len(body), want)
    if not ranges:
        return 'FAIL no active CRNG — the whole point of the file'
    return 'ok  %dx%d %d planes, %d cycling range(s)' % (w, h, planes, len(ranges))


if __name__ == '__main__':
    raise SystemExit(main())
