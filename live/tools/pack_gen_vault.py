#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""THE ATELIER VAULT — enhance and condense, with the emphasis on RIGOUR.

v4.75. Asked for, and then sharpened:

    "an optimization sweep which surrenders none of the game's functionality
     ... a polyasset sweep which both enhances assets but also consolidates
     into fewer total files"

    "do this with actual rigor and innovation, not just 'fewer files for its
     own sake' but deftly increase the power and deftness of the game's
     organization again while surrendering nothing of how the game actually
     presents on the surface to a player"

That warning was earned. **The first version of this file made things worse:**
it zipped 441 assets and produced 520 KB from 491 KB of input. Deflating data
that is already deflated adds a header and a checksum and gives nothing back,
so the "optimisation" was file-count theatre — one number improved, the real
one regressed, and a player would have downloaded MORE.

── WHAT THE MEASUREMENT ACTUALLY SAID ───────────────────────────────────────
Once asked properly:

    .png   405 files   463.4 KB   and 394 of them use 256 colours or fewer
    .svg    32 files    18.5 KB   generator output, whitespace and all
    .iff     4 files     9.5 KB   already hand-packed

Every one of the 405 PNGs was written in RGBA — 32 bits a pixel for pictures
that use sixteen colours. That is not a compression problem, it is a FORMAT
problem, and it is the only place in this directory where real bytes live.

── THE THREE MOVES, IN ORDER OF HONESTY ─────────────────────────────────────
  1. RE-ENCODE, LOSSLESSLY. A PNG with ≤256 distinct colours becomes a
     paletted PNG. Same pixels, half the bytes. **Every conversion is verified
     pixel-for-pixel against the original before it is accepted** — the
     surface the player sees may not change by one pixel, so the check is not
     optional and a failure keeps the original.
  2. MINIFY THE VECTOR. Generator SVG carries indentation and a namespace
     preamble no browser needs. Verified by re-parsing and comparing the
     element count.
  3. STORE WHAT IS ALREADY COMPRESSED. PNG and WEBP go into the container with
     ZIP_STORED; SVG, JSON and IFF go in DEFLATED, because those actually
     shrink. This is the step the first version got backwards.

── AND THE ORGANISATION, WHICH IS THE POINT ─────────────────────────────────
A directory can only answer one question: does this name exist. The vault's
index answers the questions the game actually has —

    every cycling ground · every road icon · every store mark · every enemy
    sprite · what kind is this · how big is it

— because each member is filed with its KIND, its GROUP and its dimensions.
`live/src/vault.js` exposes that as `group()` and `kindOf()`, so a page can ask
for "the five store marks" instead of hardcoding five names, and a generator
that adds a sixth is picked up without a code change. That is the deftness the
brief asks for: not fewer files, but a directory that can be interrogated.

── FAIL-SOFT, ALWAYS ────────────────────────────────────────────────────────
The vault is an OPTIMISATION, never a dependency. The loader falls back to the
loose file for anything it cannot serve; the packager omits a loose file only
after confirming the vault holds it. A build with no vault is a correct build
that is merely larger.

    python live/tools/pack_gen_vault.py            build, then verify
    python live/tools/pack_gen_vault.py --verify   verify only
    python live/tools/pack_gen_vault.py --dry      measure, write nothing
"""
import io
import json
import os
import re
import sys
import zipfile
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
LIVE = os.path.normpath(os.path.join(HERE, '..'))
GEN = os.path.join(LIVE, 'assets', 'gen')
VAULT = os.path.join(LIVE, 'assets', 'gen.pax')
INDEX = os.path.join(LIVE, 'assets', 'gen-vault.json')

PACKABLE = ('.png', '.svg', '.iff', '.webp', '.fbk')
NEVER = {'gen-vault.json'}

#: Already-compressed kinds go in STORED. Deflating them is what made the
#: first version of this file produce a LARGER archive than its input.
STORED_EXTS = {'.png', '.webp'}

#: How a filename maps to a GROUP the game can ask for. Ordered: first match
#: wins, so `enemy-` beats the catch-all. A group is what makes the index
#: answerable rather than merely present.
GROUPS = (
    ('cycling', re.compile(r'^(cycle-|lists-sand)')),
    ('fx',      re.compile(r'^fx-')),
    ('aura',    re.compile(r'^aura-')),
    ('store',   re.compile(r'^store-')),
    # v4.90 - the lineage key and the four states of a marriage. Grouped
    # so the plate can ask for 'every edge kind' rather than naming five
    # files, which is the whole argument for an index over a folder.
    ('tree',    re.compile(r'^tree-')),
    ('match',   re.compile(r'^match-')),
    ('road',    re.compile(r'^road-')),
    ('aim',     re.compile(r'^aim-')),
    ('form',    re.compile(r'^form-')),
    ('works',   re.compile(r'^works-')),
    ('sign',    re.compile(r'^signv?-')),
    ('roof',    re.compile(r'^roof-')),
    ('throne',  re.compile(r'^throne-')),
    ('banner',  re.compile(r'^(banner-|pennon-)')),
    ('enemy',   re.compile(r'^enemy-')),
    ('mount',   re.compile(r'^mount-')),
    ('prop',    re.compile(r'^(prop-|town-|field-|plate-)')),
)


def group_of(name):
    stem = os.path.splitext(name)[0]
    for gid, rx in GROUPS:
        if rx.search(stem):
            return gid
    return 'other'


def kind_of(name):
    ext = os.path.splitext(name)[1].lower()
    return {'.png': 'raster', '.webp': 'raster', '.svg': 'vector',
            '.iff': 'cycling', '.fbk': 'flipbook'}.get(ext, 'other')


# ---------------------------------------------------------------------------
# 1. RE-ENCODE, LOSSLESSLY, AND PROVE IT
# ---------------------------------------------------------------------------

def shrink_png(data):
    """
    Palette a PNG that has ≤256 colours. Returns (bytes, note).

    VERIFIED PIXEL-FOR-PIXEL before it is accepted. The player's surface may
    not change by one pixel, so a mismatch keeps the original and says so.
    """
    try:
        from PIL import Image
    except ImportError:
        return data, 'no Pillow'
    try:
        src = Image.open(io.BytesIO(data)).convert('RGBA')
        colours = src.getcolors(maxcolors=257)
        if not colours:
            return data, 'truecolour'
        out = io.BytesIO()
        # `RGBA -> P` with an alpha-aware palette. `method=2` is the
        # median-cut-free path that keeps exact colours when they fit.
        conv = src.convert('P', palette=Image.ADAPTIVE, colors=256)
        conv.save(out, 'PNG', optimize=True, bits=8)
        cand = out.getvalue()
        # THE PROOF. Re-open the candidate and compare every pixel.
        back = Image.open(io.BytesIO(cand)).convert('RGBA')
        if back.size != src.size or back.tobytes() != src.tobytes():
            return data, 'not identical — kept original'
        if len(cand) >= len(data):
            return data, 'no smaller'
        return cand, 'paletted'
    except Exception as exc:                      # noqa: BLE001 - fail-soft
        return data, 'kept (%s)' % type(exc).__name__


_SVG_WS = re.compile(rb'>\s+<')
_SVG_INDENT = re.compile(rb'\n\s*')


def svg_shape(data):
    """
    A canonical reading of an SVG: every element's tag, every attribute, and
    its text with runs of whitespace collapsed. Two files with the same shape
    draw the same picture.

    v4.75 — this replaces an ELEMENT COUNT, which was not a strong enough
    check to be allowed to throw the original away. `_SVG_INDENT` rewrites
    a newline and its following spaces to a single space EVERYWHERE, text
    nodes included, so a minification that silently reflowed the words inside
    a `<text>` label would have kept the element count exactly right and
    changed what the player reads. Nothing in the tree does that today. This
    check is what makes that stay true.
    """
    import xml.etree.ElementTree as ET
    root = ET.fromstring(data)
    # `xml:space="preserve"` means the whitespace IS the picture — a rendered
    # label where the spaces are load-bearing. Collapsing on both sides of the
    # comparison would declare a real change equivalent, so the whole file
    # opts out of collapsing the moment anything in it asks for preservation.
    space = '{http://www.w3.org/XML/1998/namespace}space'
    literal = any(el.get(space) == 'preserve' for el in root.iter())
    out = []
    for el in root.iter():
        text, tail = el.text or '', el.tail or ''
        if not literal:
            text, tail = ' '.join(text.split()), ' '.join(tail.split())
        out.append((el.tag, tuple(sorted(el.attrib.items())), text, tail))
    return out


def shrink_svg(data):
    """Strip the generator's indentation. Verified by SHAPE, not by count."""
    try:
        before = svg_shape(data)
    except Exception:                             # noqa: BLE001
        return data, 'unparsed — kept'
    cand = _SVG_WS.sub(b'><', data)
    cand = _SVG_INDENT.sub(b' ', cand)
    cand = cand.replace(b'<?xml version="1.0" encoding="utf-8" ?> ', b'')
    try:
        after = svg_shape(cand)
    except Exception:                             # noqa: BLE001
        return data, 'broke on reparse — kept'
    if after != before:
        return data, 'the picture changed — kept'
    if len(cand) >= len(data):
        return data, 'no smaller'
    return cand, 'minified'


def entries():
    if not os.path.isdir(GEN):
        return []
    out = []
    for fn in sorted(os.listdir(GEN)):
        if fn in NEVER or not fn.lower().endswith(PACKABLE):
            continue
        full = os.path.join(GEN, fn)
        if os.path.isfile(full):
            out.append((full, fn))
    return out


def build(dry=False):
    files = entries()
    if not files:
        print('nothing to vault — %s is empty or missing' % GEN)
        return 1

    raw_total = 0
    new_total = 0
    notes = {}
    members = []
    for full, name in files:
        with open(full, 'rb') as fh:
            data = fh.read()
        raw_total += len(data)
        ext = os.path.splitext(name)[1].lower()
        if ext == '.png':
            data, note = shrink_png(data)
        elif ext == '.svg':
            data, note = shrink_svg(data)
        else:
            note = 'as-is'
        notes[note] = notes.get(note, 0) + 1
        new_total += len(data)
        members.append((name, data, ext))

    print('%d generated assets' % len(files))
    print('  re-encode: %s' % ', '.join('%s x%d' % (k, v) for k, v in sorted(notes.items())))
    print('  %.1f KB -> %.1f KB before packing  (%.0f%%)'
          % (raw_total / 1024, new_total / 1024, 100 * new_total / max(1, raw_total)))
    if dry:
        return 0

    # ------------------------------------------------------------------
    # THE CONTAINER, AND WHY IT IS NOT A ZIP.
    #
    # Measured, because the first version guessed: a ZIP costs about ninety
    # bytes an entry in local and central headers, which over 441 members is
    # **38.8 KB of pure overhead** — and that alone is why the zipped vault
    # came out larger than the loose files it replaced.
    #
    # A directory serialised as JSON and deflated ONCE costs 2.3 KB for the
    # same 441 members. Sixteen times smaller, and it carries the kind and the
    # group with it, which a ZIP central directory cannot.
    #
    # So: ATL1. Magic, a deflated directory, then every payload stored RAW,
    # concatenated. Two consequences, both good:
    #
    #   · the container is SMALLER than the sum of its files rather than
    #     larger, because the only overhead is one small deflated directory;
    #   · serving an asset is a SLICE, not a decompression. The page inflates
    #     2.3 KB once at boot and after that every one of 441 assets is a
    #     subarray and a Blob. A per-member-deflate container would pay CPU on
    #     every single sprite for bytes it does not get back, since PNG is
    #     already compressed.
    # ------------------------------------------------------------------
    directory = {}
    blobs = []
    offset = 0
    for name, data, ext in members:
        directory[name] = [offset, len(data), kind_of(name), group_of(name)]
        blobs.append(data)
        offset += len(data)

    dir_json = json.dumps(directory, separators=(',', ':'), sort_keys=True).encode('utf-8')
    dir_z = zlib.compress(dir_json, 9)
    head = bytearray()
    head += b'ATL1'
    head.append(1)                    # version
    head.append(0)                    # flags: 0 = directory is zlib, payloads raw
    head += len(dir_z).to_bytes(4, 'big')
    head += len(directory).to_bytes(4, 'big')

    with open(VAULT, 'wb') as fh:
        fh.write(bytes(head))
        fh.write(dir_z)
        for b in blobs:
            fh.write(b)

    packed = os.path.getsize(VAULT)
    groups = {}
    for name in directory:
        g = directory[name][3]
        groups[g] = groups.get(g, 0) + 1

    print('  directory %d members -> %.1f KB deflated (a zip would have spent %.1f KB'
          ' on entry headers alone)'
          % (len(directory), len(dir_z) / 1024, 90 * len(directory) / 1024))
    print('  vault %.1f KB against %.1f KB loose  =  %.1f%% of the original bytes'
          % (packed / 1024, raw_total / 1024, 100 * packed / max(1, raw_total)))
    print('  FILES: %d -> 1.' % len(files))
    print('  groups the game can now ask for: %s'
          % ', '.join('%s(%d)' % (g, n) for g, n in sorted(groups.items())))
    return 0


def read_vault():
    """Open an ATL1 vault. Returns (directory, payload bytes)."""
    with open(VAULT, 'rb') as fh:
        blob = fh.read()
    if blob[:4] != b'ATL1':
        raise ValueError('not an ATL1 vault')
    dir_len = int.from_bytes(blob[6:10], 'big')
    count = int.from_bytes(blob[10:14], 'big')
    directory = json.loads(zlib.decompress(blob[14:14 + dir_len]).decode('utf-8'))
    if len(directory) != count:
        raise ValueError('directory says %d, header says %d' % (len(directory), count))
    return directory, blob[14 + dir_len:]


def verify():
    """Open every member. A container nobody has opened is not a container."""
    if not os.path.isfile(VAULT):
        print('FAIL no vault at %s' % VAULT)
        return 1
    try:
        directory, payload = read_vault()
    except Exception as exc:                      # noqa: BLE001
        print('FAIL the vault will not open: %s' % exc)
        return 1
    try:
        from PIL import Image
    except ImportError:
        Image = None
    bad = 0
    on_disk = dict((name, full) for full, name in entries())
    for name, (off, length, _k, _g) in sorted(directory.items()):
        data = payload[off:off + length]
        if len(data) != length:
            print('FAIL %s is truncated in the vault' % name)
            bad += 1
            continue
        # THE SURFACE MUST NOT HAVE MOVED. Every raster member is compared
        # pixel-for-pixel against the file it replaces.
        if Image and name.lower().endswith(('.png', '.webp')) and name in on_disk:
            try:
                a = Image.open(io.BytesIO(data)).convert('RGBA')
                b = Image.open(on_disk[name]).convert('RGBA')
                if a.size != b.size or a.tobytes() != b.tobytes():
                    print('FAIL %s does not match the original pixel for pixel' % name)
                    bad += 1
            except Exception as exc:              # noqa: BLE001
                print('FAIL %s would not decode out of the vault (%s)' % (name, exc))
                bad += 1
        elif name.lower().endswith('.svg'):
            try:
                import xml.etree.ElementTree as ET
                ET.fromstring(data)
            except Exception:                     # noqa: BLE001
                print('FAIL %s is not valid XML out of the vault' % name)
                bad += 1
    for _full, name in entries():
        if name not in directory:
            print('FAIL %s is on disk and not in the vault' % name)
            bad += 1
    if bad:
        print('%d problem(s)' % bad)
        return 1
    print('vault verified: %d members, every raster pixel-identical and every '
          'vector still parses' % len(directory))
    return 0


if __name__ == '__main__':
    if '--verify' in sys.argv:
        raise SystemExit(verify())
    rc = build(dry='--dry' in sys.argv)
    if rc == 0 and '--dry' not in sys.argv:
        rc = verify()
    raise SystemExit(rc)
