#!/usr/bin/env python3
"""Key a black-background VFX render into an alpha webp twin.

The polyasset image generations come back as JPGs on a pure black
background (the prompt asks for isolation on black). The game draws
burst sprites with drawContain -- no additive blend -- so a black
corner would paint a black square over the field. The fix is the
oldest trick in the compositing book: treat the render as if it were
lit additively, so

    alpha = max(r, g, b)
    rgb'  = rgb * 255 / alpha     (unpremultiply, so colour keeps its hue)

A black pixel goes fully transparent; a bright pixel keeps its colour.
One flag controls the whole conversion, so a re-run regenerates the
same twins. Pure standard library plus Pillow.

Usage: python tools/vfx_key_black.py
"""
import os
from PIL import Image

# Grok Build session images (the four shots from the 2026-08-27 sitting),
# keyed black and landed in live/assets under their wire names.
SESSION_IMAGES = os.path.expanduser(
    r"~\.grok\sessions\D%3A%5CDPS%20Phaser%20PRojects%5CRider%20Of%"
    r"20The%20Nine%20Planes\01a04664-b294-7782-839d-d23da45ddcb2\images"
)
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   "live", "assets")

# 1..4 in the session dir -> the names the game wires.
MAPPING = {
    "1.jpg": "vfx-sling-stone.webp",    # ochre-amber pebble shattering
    "2.jpg": "vfx-arbalest-bolt.webp",  # steel-gold quarrel flash
    "3.jpg": "vfx-hedge-spark.webp",    # violet/teal satchel cantrip
    "4.jpg": "vfx-mend-bloom.webp",     # green-gold chirurgeon mend
}


def key_black(src, dst):
    """Key black out, unpremultiply, then trim the noise floor.

    JPEG-on-black comes back with a speckle floor (a few counts of
    noise everywhere) that keys into a haze of near-invisible pixels
    and triples the webp size. The ALPHA_FLOOR/ALPHA_CEIL curve cuts
    that: below FLOOR is nothing, above CEIL is fully there, a straight
    ramp between. The house twins (vfx-cinder-burst &c) are quiet the
    same way, so the pass matches what is already in live/assets.
    """
    ALPHA_FLOOR = 26
    ALPHA_CEIL = 208
    im = Image.open(src).convert("RGB")
    px = im.load()
    out = Image.new("RGBA", im.size)
    op = out.load()
    w, h = im.size
    span = ALPHA_CEIL - ALPHA_FLOOR
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            a = max(r, g, b)
            if a <= ALPHA_FLOOR:
                op[x, y] = (0, 0, 0, 0)
                continue
            alpha = 255 if a >= ALPHA_CEIL else ((a - ALPHA_FLOOR) * 255) // span
            # Unpremultiply so a dim pixel keeps its hue, not its mud.
            op[x, y] = (min(255, r * 255 // a),
                        min(255, g * 255 // a),
                        min(255, b * 255 // a), alpha)
    out = out.resize((800, 800), Image.LANCZOS)
    out.save(dst, "WEBP", quality=85, method=6)
    return os.path.getsize(dst)


def main():
    made = []
    for src_name, dst_name in MAPPING.items():
        src = os.path.join(SESSION_IMAGES, src_name)
        dst = os.path.join(OUT, dst_name)
        if not os.path.exists(src):
            # The session dir may be gone on a later machine; keep the twin
            # if it already landed, otherwise say so plainly.
            if os.path.exists(dst):
                print(f"  ok  {dst_name} (already present, source gone)")
            else:
                print(f"MISS  {src} not found; {dst_name} NOT built")
            continue
        size = key_black(src, dst)
        made.append(dst_name)
        print(f"  ok  {dst_name} ({size} bytes)")
    print(f"{len(made)} twins written to {OUT}")


if __name__ == "__main__":
    main()
