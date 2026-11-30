#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""QOI — the Quite OK Image format, written from the spec.

v4.95. The first genuinely new IMAGE FORMAT this project has added since the
ILBM decoder at v3.66, and it is here for a reason the vault made measurable.

── WHY QOI, AND WHY NOW ─────────────────────────────────────────────────────
`pack_gen_vault.py` reported, honestly and repeatedly, that its lossless PNG
re-encode was NOT LANDING: `no smaller x227, not identical — kept original
x167`. Pillow's RGBA→P conversion could not prove pixel-equality on two thirds
of the tree, so those files kept their original bytes and the byte win was
zero. The container's saving is file COUNT, not size, and the playbook says so.

QOI attacks the half PNG is bad at here. It is a 2021 format whose entire
specification fits on one page:

    QOI_OP_INDEX  a colour seen before, at a hash position   (1 byte)
    QOI_OP_DIFF   within ±2 of the previous pixel            (1 byte)
    QOI_OP_LUMA   within a wider band, luma-relative         (2 bytes)
    QOI_OP_RUN    the same pixel, 1..62 times                (1 byte)
    QOI_OP_RGB / QOI_OP_RGBA  a literal                      (4 / 5 bytes)

That is the whole format. No entropy coder, no filters, no deflate — which is
precisely why it suits this tree: **generated flat-colour art is nearly all
runs and repeats**, exactly the two things QOI encodes in one byte, and PNG
spends a Huffman table getting to.

── AND THE HONEST PART ──────────────────────────────────────────────────────
QOI does NOT beat PNG in general and this file does not claim it does. It wins
on synthetic, few-colour, long-run images and loses on photographs. So the
packer MEASURES, per file, and keeps whichever is smaller — the same rule the
vault already applies to its PNG pass, for the same reason.

Every encode here is verified by DECODING IT BACK and comparing every pixel
before it is allowed to replace anything.

    python live/tools/qoi.py --self-test
"""
import struct
import sys

QOI_OP_INDEX = 0x00
QOI_OP_DIFF = 0x40
QOI_OP_LUMA = 0x80
QOI_OP_RUN = 0xC0
QOI_OP_RGB = 0xFE
QOI_OP_RGBA = 0xFF

QOI_MAGIC = b'qoif'
QOI_PADDING = b'\x00' * 7 + b'\x01'


def _hash(r, g, b, a):
    """The spec's index hash. Not a good hash — a SPECIFIED one, and every
    implementation must agree on it or the streams do not interoperate."""
    return (r * 3 + g * 5 + b * 7 + a * 11) % 64


def encode(pixels, width, height, channels=4):
    """
    `pixels` is a flat bytes-like of RGBA (or RGB) rows, top-left first.

    Returns the QOI byte stream. Pure; no I/O.
    """
    if channels not in (3, 4):
        raise ValueError('channels must be 3 or 4')
    if len(pixels) != width * height * channels:
        raise ValueError('pixel buffer is %d bytes, wanted %d'
                         % (len(pixels), width * height * channels))

    out = bytearray()
    out += QOI_MAGIC
    out += struct.pack('>II', width, height)
    out.append(channels)
    out.append(0)                     # colourspace: 0 = sRGB with linear alpha

    index = [(0, 0, 0, 0)] * 64
    pr, pg, pb, pa = 0, 0, 0, 255
    run = 0
    n = width * height

    for i in range(n):
        o = i * channels
        r = pixels[o]
        g = pixels[o + 1]
        b = pixels[o + 2]
        a = pixels[o + 3] if channels == 4 else 255

        if (r, g, b, a) == (pr, pg, pb, pa):
            run += 1
            # 62, not 63: 0xFE and 0xFF are taken by RGB and RGBA, so the run
            # tag cannot use its top two values. Getting this wrong produces a
            # stream that decodes correctly for small images and corrupts on
            # large ones, which is the worst kind of bug to ship.
            if run == 62 or i == n - 1:
                out.append(QOI_OP_RUN | (run - 1))
                run = 0
        else:
            if run > 0:
                out.append(QOI_OP_RUN | (run - 1))
                run = 0

            h = _hash(r, g, b, a)
            if index[h] == (r, g, b, a):
                out.append(QOI_OP_INDEX | h)
            else:
                index[h] = (r, g, b, a)
                if a == pa:
                    vr = r - pr
                    vg = g - pg
                    vb = b - pb
                    # Signed, wrapped into -128..127 the way the spec means.
                    vr = ((vr + 128) % 256) - 128
                    vg = ((vg + 128) % 256) - 128
                    vb = ((vb + 128) % 256) - 128
                    vg_r = vr - vg
                    vg_b = vb - vg
                    if -2 <= vr <= 1 and -2 <= vg <= 1 and -2 <= vb <= 1:
                        out.append(QOI_OP_DIFF | ((vr + 2) << 4)
                                   | ((vg + 2) << 2) | (vb + 2))
                    elif -32 <= vg <= 31 and -8 <= vg_r <= 7 and -8 <= vg_b <= 7:
                        out.append(QOI_OP_LUMA | (vg + 32))
                        out.append(((vg_r + 8) << 4) | (vg_b + 8))
                    else:
                        out.append(QOI_OP_RGB)
                        out += bytes((r, g, b))
                else:
                    out.append(QOI_OP_RGBA)
                    out += bytes((r, g, b, a))

        pr, pg, pb, pa = r, g, b, a

    out += QOI_PADDING
    return bytes(out)


def decode(data):
    """Returns (pixels, width, height, channels). The twin of `encode`, and the
    reason any encode may be trusted: nothing is accepted until it round-trips."""
    if len(data) < 22 or data[:4] != QOI_MAGIC:
        raise ValueError('not a QOI stream')
    width, height = struct.unpack('>II', data[4:12])
    channels = data[12]
    n = width * height
    out = bytearray(n * channels)

    index = [(0, 0, 0, 0)] * 64
    r, g, b, a = 0, 0, 0, 255
    p = 14
    i = 0
    run = 0

    while i < n:
        if run > 0:
            run -= 1
        else:
            if p >= len(data):
                raise ValueError('stream ended early')
            op = data[p]
            p += 1
            if op == QOI_OP_RGB:
                r, g, b = data[p], data[p + 1], data[p + 2]
                p += 3
            elif op == QOI_OP_RGBA:
                r, g, b, a = data[p], data[p + 1], data[p + 2], data[p + 3]
                p += 4
            elif (op & 0xC0) == QOI_OP_INDEX:
                r, g, b, a = index[op & 0x3F]
            elif (op & 0xC0) == QOI_OP_DIFF:
                r = (r + ((op >> 4) & 3) - 2) & 255
                g = (g + ((op >> 2) & 3) - 2) & 255
                b = (b + (op & 3) - 2) & 255
            elif (op & 0xC0) == QOI_OP_LUMA:
                b2 = data[p]
                p += 1
                vg = (op & 0x3F) - 32
                r = (r + vg - 8 + ((b2 >> 4) & 15)) & 255
                g = (g + vg) & 255
                b = (b + vg - 8 + (b2 & 15)) & 255
            elif (op & 0xC0) == QOI_OP_RUN:
                run = op & 0x3F
            index[_hash(r, g, b, a)] = (r, g, b, a)

        o = i * channels
        out[o] = r
        out[o + 1] = g
        out[o + 2] = b
        if channels == 4:
            out[o + 3] = a
        i += 1

    return bytes(out), width, height, channels


def encode_verified(pixels, width, height, channels=4):
    """
    Encode, then DECODE IT BACK and compare every byte.

    Returns (bytes, 'ok') or (None, why). Nothing in this project replaces a
    file on the strength of an encoder nobody checked — the vault's PNG pass
    keeps the original on any mismatch and so does this.
    """
    try:
        enc = encode(pixels, width, height, channels)
    except Exception as exc:                            # noqa: BLE001
        return None, 'encode failed: %s' % exc
    try:
        back, w, h, ch = decode(enc)
    except Exception as exc:                            # noqa: BLE001
        return None, 'would not decode: %s' % exc
    if (w, h, ch) != (width, height, channels):
        return None, 'round-trip changed the shape'
    if back != bytes(pixels):
        return None, 'round-trip changed the pixels'
    return enc, 'ok'


# ---------------------------------------------------------------------------
# SELF-TEST — the format, from the spec, against itself
# ---------------------------------------------------------------------------

def self_test():
    import random
    problems = []

    def check(name, pixels, w, h, ch=4):
        enc, why = encode_verified(pixels, w, h, ch)
        if not enc:
            problems.append('%s: %s' % (name, why))
            return None
        return enc

    # A FLAT FIELD is the run coder's best case, and the shape most of this
    # project's generated art actually is.
    flat = bytes([40, 60, 90, 255]) * (64 * 64)
    enc = check('flat 64x64', flat, 64, 64)
    if enc:
        raw = len(flat)
        print('  flat 64x64        %6d -> %5d bytes  (%.1f%% of raw)'
              % (raw, len(enc), 100.0 * len(enc) / raw))
        if len(enc) > raw // 100:
            problems.append('a flat field did not compress to almost nothing')

    # A GRADIENT exercises DIFF and LUMA rather than RUN.
    grad = bytearray()
    for y in range(64):
        for x in range(64):
            grad += bytes((x * 4 % 256, y * 4 % 256, (x + y) * 2 % 256, 255))
    enc = check('gradient', bytes(grad), 64, 64)
    if enc:
        print('  gradient 64x64    %6d -> %5d bytes  (%.1f%% of raw)'
              % (len(grad), len(enc), 100.0 * len(enc) / len(grad)))

    # NOISE is the worst case and must still round-trip. A format that only
    # survives its own best case is a format nobody should point at a tree.
    rng = random.Random(4995)
    noise = bytes(rng.randrange(256) for _ in range(32 * 32 * 4))
    enc = check('noise', noise, 32, 32)
    if enc:
        print('  noise 32x32       %6d -> %5d bytes  (%.1f%% of raw)'
              % (len(noise), len(enc), 100.0 * len(enc) / len(noise)))

    # ALPHA must survive, because half this tree's art is transparent.
    alpha = bytearray()
    for i in range(48 * 48):
        alpha += bytes((200, 40, 40, i % 256))
    check('alpha ramp', bytes(alpha), 48, 48)

    # THE RUN BOUNDARY. 62 is the largest run, not 63, because 0xFE and 0xFF
    # are RGB and RGBA. An off-by-one here decodes fine on small images.
    for n in (61, 62, 63, 124, 125):
        px = bytes([1, 2, 3, 255]) * n
        check('run of %d' % n, px, n, 1)

    # THREE-CHANNEL streams.
    rgb = bytes([9, 9, 9]) * (16 * 16)
    check('rgb 16x16', rgb, 16, 16, 3)

    # AND A CORRUPT STREAM IS REFUSED RATHER THAN GUESSED AT.
    try:
        decode(b'nope')
        problems.append('a four-byte stream decoded as an image')
    except ValueError:
        pass
    try:
        decode(QOI_MAGIC + struct.pack('>II', 8, 8) + b'\x04\x00')
        problems.append('a truncated stream decoded without complaint')
    except ValueError:
        pass

    return problems


def main():
    print('QOI — written from the spec, checked against itself')
    print('')
    problems = self_test()
    print('')
    if problems:
        for p in problems:
            print('  FAIL  %s' % p)
        print('%d problem(s)' % len(problems))
        return 1
    print('qoi: every stream round-trips to the exact pixels it was given.')
    return 0


if __name__ == '__main__':
    if '--self-test' in sys.argv or len(sys.argv) == 1:
        raise SystemExit(main())
