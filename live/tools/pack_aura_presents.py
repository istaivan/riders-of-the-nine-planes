#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Stage Aura's v5.62 micro-pack into live/assets/gen so the vault can
hold it. Slice the unleash strip into four frames, encode the FlipBook,
copy the other stills as aura-* so they SHIP rather than sit in
ImportStaging. Wiring is a separate seat — this file is LOOK."""
import os
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIVE = HERE.parent
GEN = LIVE / 'assets' / 'gen'
TOOL = Path(r'D:\DPS Polyasset UE5 Tool')
STAGE = LIVE.parent / 'ue5' / 'Content' / 'RiderNinePlanes' / 'ImportStaging' / 'Aura'

sys.path.insert(0, str(TOOL))
from PIL import Image
from polyasset.formats import fbk
from polyasset.formats.pixels import Image as PImage


def slice_strip(src: Path, stem: str, dest: Path):
    img = Image.open(src).convert('RGBA')
    w, h = img.size
    if w % 4 != 0:
        raise SystemExit(f'{src.name}: width {w} is not 4 frames')
    side = w // 4
    if h != side:
        # tolerate a non-square frame height; still slice by quarters
        side_w, side_h = w // 4, h
    else:
        side_w = side_h = side
    frames = []
    for i in range(4):
        cell = img.crop((i * side_w, 0, (i + 1) * side_w, side_h))
        path = dest / f'{stem}-{i}.png'
        cell.save(path, optimize=True)
        frames.append(cell)
        print(f'  {path.name}  {path.stat().st_size} bytes')
    strip_dest = dest / f'{stem}-strip.png'
    shutil.copy2(src, strip_dest)
    return frames, side_w, side_h


def encode_burst(frames, w, h, dest: Path):
    rgba = bytearray()
    # encode() wants a horizontal strip Image
    strip = Image.new('RGBA', (w * len(frames), h))
    for i, fr in enumerate(frames):
        if fr.size != (w, h):
            fr = fr.resize((w, h), Image.LANCZOS)
        strip.paste(fr, (i * w, 0))
    buf = strip.tobytes()
    blob = fbk.encode(PImage(w * len(frames), h, buf), fps=8, loop=False)
    out = dest / 'fx-arcana-burst.fbk'
    out.write_bytes(blob)
    info = fbk.info(blob)
    print(f'  {out.name}  {out.stat().st_size} bytes  {info}')
    # first-frame twin already written as fx-arcana-burst-0.png
    twin = dest / 'fx-arcana-burst-0.png'
    if not twin.exists():
        frames[0].save(twin, optimize=True)


def copy_family(src_dir: Path, prefix: str, dest: Path):
    n = 0
    if not src_dir.is_dir():
        print(f'  skip {src_dir} (missing)')
        return 0
    for p in sorted(src_dir.glob('*.png')):
        # keep Aura's stable id, just drop the directory
        out = dest / p.name.replace('aura_', 'aura-').replace('_', '-')
        if p.name.startswith('aura_'):
            out = dest / (p.name.replace('aura_', 'aura-').replace('_', '-'))
        shutil.copy2(p, out)
        n += 1
        print(f'  {out.name}  {out.stat().st_size} bytes')
    return n


def main():
    GEN.mkdir(parents=True, exist_ok=True)
    anim = STAGE / 'Anim'
    burst = anim / 'aura_anim_arcana_burst_strip.png'
    if not burst.is_file():
        raise SystemExit(f'missing {burst}')
    print('unleash strip -> frames + .fbk')
    frames, w, h = slice_strip(burst, 'fx-arcana-burst', GEN)
    encode_burst(frames, w, h, GEN)

    for src_name, stem, fps, loop in (
        ('aura_anim_lattice_crossing_strip.png', 'fx-lattice-crossing', 7, True),
        ('aura_anim_unmaking_edge_strip.png', 'fx-unmaking-edge', 5, True),
    ):
        src = anim / src_name
        if not src.is_file():
            print(f'  skip {src_name}')
            continue
        print(src_name + ' -> frames + .fbk')
        fr, ww, hh = slice_strip(src, stem, GEN)
        rgba_strip = Image.new('RGBA', (ww * len(fr), hh))
        for i, cell in enumerate(fr):
            if cell.size != (ww, hh):
                cell = cell.resize((ww, hh), Image.LANCZOS)
            rgba_strip.paste(cell, (i * ww, 0))
        blob = fbk.encode(PImage(ww * len(fr), hh, rgba_strip.tobytes()), fps=fps, loop=loop)
        out = GEN / (stem + '.fbk')
        out.write_bytes(blob)
        print(f'  {out.name}  {out.stat().st_size} bytes  {fbk.info(blob)}')

    print('nobles / retinue / mounts -> aura-* stills')
    n = 0
    n += copy_family(STAGE / 'Nobles', 'aura-noble', GEN)
    n += copy_family(STAGE / 'Retinue', 'aura-retinue', GEN)
    n += copy_family(STAGE / 'Mounts', 'aura-mount', GEN)
    print(f'{n} stills copied')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
