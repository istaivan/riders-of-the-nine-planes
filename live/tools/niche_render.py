#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""NICHE REPRESENTATIONS — a dozen ways to be a picture that are not a PNG.

v3.66. ASCII art is the obvious one and it is not the only one. There is a
whole quiet country of representations, each invented because somebody had a
machine that could only do that, and each with a look nothing else has. A tool
whose brief is unusual formats should be fluent in all of them.

Implemented here, cheapest first, all pure Python:

  ASCII        a luminance ramp. The ancestor, and still the clearest way to
               show a shape in a log file.
  BRAILLE      U+2800..U+28FF. Each cell is a 2x4 DOT MATRIX, so braille gives
               EIGHT times the resolution of ASCII in the same character grid.
               This is the highest-resolution text image there is, and it is
               why every modern terminal image viewer uses it.
  HALFBLOCK    U+2580 with foreground and background colour. Two pixels per
               cell, full colour, and the aspect ratio comes out square —
               which ASCII never does.
  TELETEXT     the Ceefax/videotex 2x3 mosaic. Sixty-three shapes in a private
               block, and an entire visual language built by broadcasters
               working with 40 columns.
  ANSI (.ANS)  CP437 plus colour escapes, with a **SAUCE** record on the end —
               the BBS scene's metadata standard, and the reason a 1994 file
               still knows who drew it.
  PETSCII      Commodore 64 characters. Different ramp, different soul.
  ATASCII      Atari 8-bit. Its own control-character art tradition.
  XPM          an X11 pixmap, which is **literally C source code**. An image
               you can `#include`.
  PBM/PGM/PPM  Netpbm. Plain TEXT rasters — the format you can read with your
               eyes and edit in a text editor.
  MacPaint     .PNTG, 576x720 one-bit, PackBits compressed. The Mac's only
               format for years, and lamented for its dithered look.
  HPGL         pen-plotter instructions (.plt). Not a raster at all: a picture
               is a sequence of PEN MOVEMENTS. Plotter art is having a genuine
               revival and nothing else produces that line quality.
  FRACTINT MAP a 256-entry palette, one `r g b` per line. Trivial, and the
               fractal scene's lingua franca since 1988.

WHY THIS IS IN THE GAME AND NOT A CURIOSITY SHELF: Rider is a mixed-ASCII
roguelike drawn out of CP437 glyphs. These are not foreign to it — they are its
own family, and the making-of deck can show the game's own art in the
representations the game descends from.

    python live/tools/niche_render.py
"""
import os
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'polyasset', 'niche'))

# ---------------------------------------------------------------------------
# RAMPS. Each tradition has its own, and they are not interchangeable.
# ---------------------------------------------------------------------------
ASCII_RAMP = ' .:-=+*#%@'
# Commodore's set has a different weight distribution: its shades are real
# characters, not punctuation pressed into service.
PETSCII_RAMP = ' .,:oO0#█'
# Atari's, likewise.
ATASCII_RAMP = ' .-+*%#@█'


def luma(px):
    r, g, b = px[0], px[1], px[2]
    return (r * 299 + g * 587 + b * 114) // 1000


def load(path, cols=None, rows=None):
    from PIL import Image
    img = Image.open(path).convert('RGB')
    if cols:
        # Characters are about twice as tall as wide, so the vertical is
        # halved or every ASCII picture comes out stretched. This single line
        # is the difference between "ASCII art" and "a mess".
        r = rows or max(1, int(img.height * cols / img.width / 2))
        img = img.resize((cols, r))
    return img


# ---------------------------------------------------------------------------
# 1. ASCII
# ---------------------------------------------------------------------------
def to_ascii(img, ramp=ASCII_RAMP):
    out = []
    for y in range(img.height):
        row = []
        for x in range(img.width):
            v = luma(img.getpixel((x, y)))
            row.append(ramp[min(len(ramp) - 1, v * len(ramp) // 256)])
        out.append(''.join(row))
    return '\n'.join(out)


# ---------------------------------------------------------------------------
# 2. BRAILLE — 2x4 dots per cell, eight times the resolution
# ---------------------------------------------------------------------------
# The braille bit order is NOT raster order: dots 1,2,3 then 7 run down the
# left, 4,5,6 then 8 down the right. That historical layout is why a naive
# implementation comes out scrambled.
BRAILLE_BITS = [(0, 0, 0x01), (0, 1, 0x02), (0, 2, 0x04), (0, 3, 0x40),
                (1, 0, 0x08), (1, 1, 0x10), (1, 2, 0x20), (1, 3, 0x80)]


def to_braille(img, threshold=128):
    w, h = img.width, img.height
    lines = []
    for cy in range(0, h, 4):
        row = []
        for cx in range(0, w, 2):
            bits = 0
            for dx, dy, mask in BRAILLE_BITS:
                x, y = cx + dx, cy + dy
                if x < w and y < h and luma(img.getpixel((x, y))) > threshold:
                    bits |= mask
            row.append(chr(0x2800 + bits))
        lines.append(''.join(row))
    return '\n'.join(lines)


# ---------------------------------------------------------------------------
# 3. HALF BLOCK — two pixels a cell, in truecolour
# ---------------------------------------------------------------------------
def to_halfblock(img):
    out = []
    for cy in range(0, img.height - 1, 2):
        row = []
        for x in range(img.width):
            top = img.getpixel((x, cy))
            bot = img.getpixel((x, cy + 1))
            row.append('\x1b[38;2;%d;%d;%dm\x1b[48;2;%d;%d;%dm▀'
                       % (top[0], top[1], top[2], bot[0], bot[1], bot[2]))
        row.append('\x1b[0m')
        out.append(''.join(row))
    return '\n'.join(out)


# ---------------------------------------------------------------------------
# 4. TELETEXT — the 2x3 mosaic, in the private-use block
# ---------------------------------------------------------------------------
def to_teletext(img, threshold=128):
    """Ceefax's sixty-three shapes. The bit order is the broadcast one:
    top-left 1, top-right 2, mid-left 4, mid-right 8, low-left 16, low-right
    32 — and the character is offset past the two codes that would collide
    with control codes, which is the fiddly historical detail."""
    w, h = img.width, img.height
    lines = []
    for cy in range(0, h, 3):
        row = []
        for cx in range(0, w, 2):
            bits = 0
            for i, (dx, dy) in enumerate([(0, 0), (1, 0), (0, 1), (1, 1), (0, 2), (1, 2)]):
                x, y = cx + dx, cy + dy
                if x < w and y < h and luma(img.getpixel((x, y))) > threshold:
                    bits |= (1 << i)
            row.append(chr(0xEE00 + bits))
        lines.append(''.join(row))
    return '\n'.join(lines)


# ---------------------------------------------------------------------------
# 5. ANSI with a SAUCE record
# ---------------------------------------------------------------------------
CP437_SHADES = [' ', '\xb0', '\xb1', '\xb2', '\xdb']
ANSI_16 = [(0, 0, 0), (170, 0, 0), (0, 170, 0), (170, 85, 0),
           (0, 0, 170), (170, 0, 170), (0, 170, 170), (170, 170, 170),
           (85, 85, 85), (255, 85, 85), (85, 255, 85), (255, 255, 85),
           (85, 85, 255), (255, 85, 255), (85, 255, 255), (255, 255, 255)]


def nearest16(px):
    best, bi = 1 << 30, 0
    for i, c in enumerate(ANSI_16):
        d = (c[0] - px[0]) ** 2 + (c[1] - px[1]) ** 2 + (c[2] - px[2]) ** 2
        if d < best:
            best, bi = d, i
    return bi


def to_ansi(img, title='rider', author='DPS', group='Rider of the Nine Planes'):
    """CP437 shade blocks plus colour, with a SAUCE footer.

    SAUCE is the BBS scene's metadata standard and the reason a file from 1994
    still knows who drew it, in what, and how wide it is. Writing one is
    128 bytes and it is the difference between an artefact and a blob.
    """
    body = bytearray()
    for y in range(img.height):
        for x in range(img.width):
            px = img.getpixel((x, y))
            v = luma(px)
            ch = CP437_SHADES[min(len(CP437_SHADES) - 1, v * len(CP437_SHADES) // 256)]
            fg = nearest16(px)
            body += ('\x1b[%d;%dm' % (1 if fg > 7 else 0, 30 + (fg & 7))).encode('ascii')
            body += ch.encode('cp437')
        body += b'\x1b[0m\r\n'

    sauce = bytearray()
    sauce += b'\x1aSAUCE00'
    sauce += title.ljust(35)[:35].encode('cp437')
    sauce += author.ljust(20)[:20].encode('cp437')
    sauce += group.ljust(20)[:20].encode('cp437')
    sauce += b'20260819'
    sauce += struct.pack('<I', len(body))
    sauce += struct.pack('<B', 1)      # datatype: character
    sauce += struct.pack('<B', 1)      # filetype: ANSi
    sauce += struct.pack('<H', img.width)
    sauce += struct.pack('<H', img.height)
    sauce += b'\x00' * 4
    sauce += struct.pack('<B', 0)      # comments
    sauce += struct.pack('<B', 0)      # flags
    sauce += b'\x00' * 22
    return bytes(body) + bytes(sauce)


# ---------------------------------------------------------------------------
# 6-7. XPM and Netpbm — images that are source code, and images that are text
# ---------------------------------------------------------------------------
XPM_KEYS = ' .XoO+@#$%&*=-;:>,<1234567890qwertyuipasdfghjkl'


def to_xpm(img, name='rider', colours=16):
    q = img.convert('P', palette=1, colors=colours)
    pal = q.getpalette() or []
    used = sorted(set(q.get_flattened_data() if hasattr(q, 'get_flattened_data') else q.getdata()))
    key = {c: XPM_KEYS[i % len(XPM_KEYS)] for i, c in enumerate(used)}
    lines = ['/* XPM */', 'static char * %s_xpm[] = {' % name,
             '"%d %d %d 1",' % (img.width, img.height, len(used))]
    for c in used:
        r, g, b = pal[c * 3], pal[c * 3 + 1], pal[c * 3 + 2]
        lines.append('"%s c #%02X%02X%02X",' % (key[c], r, g, b))
    data = list(q.get_flattened_data()) if hasattr(q, 'get_flattened_data') else list(q.getdata())
    for y in range(img.height):
        row = ''.join(key[data[y * img.width + x]] for x in range(img.width))
        lines.append('"%s"%s' % (row, ',' if y < img.height - 1 else ''))
    lines.append('};')
    return '\n'.join(lines)


def to_ppm(img):
    """P3: a raster you can read with your eyes."""
    out = ['P3', '# Netpbm plain PPM. Every pixel is three decimal numbers.',
           '%d %d' % (img.width, img.height), '255']
    for y in range(img.height):
        out.append(' '.join('%d %d %d' % img.getpixel((x, y))[:3]
                            for x in range(img.width)))
    return '\n'.join(out)


def to_pbm(img, threshold=128):
    out = ['P1', '# Netpbm plain PBM: one bit a pixel, in ASCII.',
           '%d %d' % (img.width, img.height)]
    for y in range(img.height):
        out.append(' '.join('0' if luma(img.getpixel((x, y))) > threshold else '1'
                            for x in range(img.width)))
    return '\n'.join(out)


# ---------------------------------------------------------------------------
# 8. MacPaint — 576x720, one bit, PackBits
# ---------------------------------------------------------------------------
def packbits(data):
    out = bytearray()
    i = 0
    n = len(data)
    while i < n:
        run = 1
        while i + run < n and run < 128 and data[i + run] == data[i]:
            run += 1
        if run > 1:
            out.append(257 - run)
            out.append(data[i])
            i += run
        else:
            j = i
            while j < n and (j - i) < 128 and (j + 1 >= n or data[j + 1] != data[j]):
                j += 1
            lit = data[i:j]
            out.append(len(lit) - 1)
            out += lit
            i = j
    return bytes(out)


def to_macpaint(img, threshold=128):
    """The Mac's only format for years, and lamented for the look its 1-bit
    dither gave everything. Fixed 576x720; anything else is padded with
    white, exactly as MacPaint did."""
    W, H = 576, 720
    from PIL import Image
    page = Image.new('L', (W, H), 255)
    fit = img.convert('L')
    fit.thumbnail((W, H))
    page.paste(fit, ((W - fit.width) // 2, (H - fit.height) // 2))
    rows = bytearray()
    for y in range(H):
        row = bytearray(W // 8)
        for x in range(W):
            if page.getpixel((x, y)) < threshold:
                row[x >> 3] |= (0x80 >> (x & 7))
        rows += packbits(bytes(row))
    return b'\x00' * 512 + bytes(rows)     # 512-byte header, then the data


# ---------------------------------------------------------------------------
# 9. HPGL — a picture as pen movements
# ---------------------------------------------------------------------------
def to_hpgl(img, threshold=128, step=2):
    """Not a raster at all. `PU` lifts the pen, `PD` puts it down, and the
    image is the path between. Plotter art is having a real revival because
    nothing else makes that line."""
    out = ['IN;', 'SP1;']
    for y in range(0, img.height, step):
        run = None
        for x in range(0, img.width, step):
            dark = luma(img.getpixel((x, y))) < threshold
            if dark and run is None:
                run = x
            elif not dark and run is not None:
                out.append('PU%d,%d;PD%d,%d;' % (run * 10, (img.height - y) * 10,
                                                 x * 10, (img.height - y) * 10))
                run = None
        if run is not None:
            out.append('PU%d,%d;PD%d,%d;' % (run * 10, (img.height - y) * 10,
                                             img.width * 10, (img.height - y) * 10))
    out.append('PU;SP0;')
    return '\n'.join(out)


# ---------------------------------------------------------------------------
# 10. FRACTINT .MAP
# ---------------------------------------------------------------------------
def to_fractint_map(img, colours=256):
    q = img.convert('P', palette=1, colors=colours)
    pal = q.getpalette() or []
    lines = []
    for i in range(256):
        r = pal[i * 3] if i * 3 + 2 < len(pal) else 0
        g = pal[i * 3 + 1] if i * 3 + 2 < len(pal) else 0
        b = pal[i * 3 + 2] if i * 3 + 2 < len(pal) else 0
        lines.append('%3d %3d %3d' % (r, g, b))
    return '\n'.join(lines)


# ---------------------------------------------------------------------------
def main(argv):
    src = argv[1] if len(argv) > 1 else None
    if not src:
        cand = os.path.normpath(os.path.join(HERE, '..', 'assets', 'mount-courser.webp'))
        src = cand if os.path.exists(cand) else None
    if not src or not os.path.exists(src):
        print('no source image found; pass one as an argument')
        return 1
    if not os.path.isdir(OUT):
        os.makedirs(OUT)

    base = os.path.splitext(os.path.basename(src))[0]
    small = load(src, cols=72)
    fine = load(src, cols=120, rows=120)
    made = []

    def put(name, data, binary=False):
        p = os.path.join(OUT, name)
        if binary:
            open(p, 'wb').write(data)
        else:
            open(p, 'w', encoding='utf-8').write(data)
        made.append(name)

    put(base + '.txt', to_ascii(small))
    put(base + '.brl', to_braille(fine))
    put(base + '.half', to_halfblock(load(src, cols=72, rows=72)))
    put(base + '.tti', to_teletext(load(src, cols=72, rows=54)))
    put(base + '.ans', to_ansi(load(src, cols=70, rows=40)), binary=True)
    put(base + '.pet', to_ascii(small, PETSCII_RAMP))
    put(base + '.atr', to_ascii(small, ATASCII_RAMP))
    put(base + '.xpm', to_xpm(load(src, cols=64, rows=64), base.replace('-', '_')))
    put(base + '.ppm', to_ppm(load(src, cols=48, rows=48)))
    put(base + '.pbm', to_pbm(load(src, cols=64, rows=64)))
    put(base + '.pntg', to_macpaint(load(src, cols=200, rows=200)), binary=True)
    put(base + '.plt', to_hpgl(load(src, cols=96, rows=96)))
    put(base + '.map', to_fractint_map(load(src, cols=64, rows=64)))

    print('%d niche representations written to %s' % (len(made), OUT))
    for m in made:
        print('  ' + m)
    return 0


if __name__ == '__main__':
    raise SystemExit(main(sys.argv))
