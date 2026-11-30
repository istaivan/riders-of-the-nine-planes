#!/usr/bin/env python3
"""THE TILT'S VFX — two FlipBooks, minted new, one file each.

v7.98 (2026-09-19). A polyasset NEED, by the playbook's own test: the FULL
zip stands at 928 of 1,000 files, and the tilt wants an unhorsing burst and
a bounce spark. Six loose PNG frames would spend six of the seventy-two
files of headroom on two effects; the house FlipBook (`.fbk`, the v5.72
need-run format) carries each as ONE indexed file with a shared palette,
and the PNG twin is the first frame. Brand-new art, drawn here — nothing
traced, nothing reused (ROADMAP §THE LISTS: "brand new assets throughout").

  fx-lists-unhorse   8 frames, 96px: sand thrown up in a ring, a tumbling
                     rider glyph, dust settling
  fx-lists-bounce    6 frames, 64px: two shields' knock — a bright bar,
                     sparks flung sideways, gone

Writes the strips to _out/, encodes with polyasset (`encode --to fbk`),
copies the .fbk and the first-frame twin into live/assets/gen/, and
appends both twins to gen-art-manifest.js so getImg never 404s.
"""
from __future__ import annotations

import math
import random
import re
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "_out"
GEN = ROOT / "live" / "assets" / "gen"
POLYASSET = Path(r"D:\DPS Polyasset UE5 Tool\tools\polyasset.ps1")
MANIFEST = ROOT / "live" / "src" / "gen-art-manifest.js"
FONT = r"C:\Windows\Fonts\consolab.ttf"


def unhorse_frames(n=8, side=96):
    rng = random.Random(7)
    frames = []
    grains = [(rng.uniform(0, 2 * math.pi), rng.uniform(0.25, 1.0), rng.uniform(0.6, 1.0)) for _ in range(46)]
    for i in range(n):
        t = i / (n - 1)
        im = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        cx, cy = side / 2, side * 0.62
        # the sand ring: expands, thins, sinks
        r = 6 + t * 34
        for k in range(3):
            a = int(150 * (1 - t) * (1 - k * 0.3))
            d.ellipse((cx - r - k * 3, cy - r * 0.45 - k, cx + r + k * 3, cy + r * 0.45 + k), outline=(214, 190, 140, max(0, a)), width=2)
        # grains flung up and falling
        for ang, sp, sz in grains:
            gx = cx + math.cos(ang) * sp * (10 + t * 40)
            gy = cy - abs(math.sin(ang)) * sp * (28 * t - 26 * t * t) * 2.2 + (t * t) * 8
            a = int(220 * (1 - t) ** 0.7)
            d.rectangle((gx, gy, gx + 2 * sz, gy + 2 * sz), fill=(236, 214, 160, a))
        # the rider tumbling: a glyph that rotates and drops
        f = ImageFont.truetype(FONT, 30)
        g = Image.new("RGBA", (40, 40), (0, 0, 0, 0))
        ImageDraw.Draw(g).text((20, 20), "@", font=f, fill=(255, 224, 138, int(255 * (1 - t * 0.6))), anchor="mm")
        g = g.rotate(-t * 260, resample=Image.BICUBIC)
        ry = cy - 30 + (t * t) * 30 - math.sin(t * math.pi) * 22
        im.alpha_composite(g, (int(cx - 20 + t * 22), int(ry - 20)))
        # a dust bloom under everything, blurred
        bloom = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        ImageDraw.Draw(bloom).ellipse((cx - r * 0.9, cy - r * 0.35, cx + r * 0.9, cy + r * 0.35), fill=(200, 170, 120, int(90 * (1 - t))))
        bloom = bloom.filter(ImageFilter.GaussianBlur(4))
        out = Image.alpha_composite(bloom, im)
        frames.append(out)
    return frames


def bounce_frames(n=6, side=64):
    rng = random.Random(11)
    frames = []
    sparks = [(rng.choice([-1, 1]), rng.uniform(0.3, 1.0), rng.uniform(-0.5, 0.5)) for _ in range(22)]
    for i in range(n):
        t = i / (n - 1)
        im = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        cx, cy = side / 2, side / 2
        # the bright bar of the knock, vertical, fading fast
        h = 26 * (1 - t * 0.5)
        d.rectangle((cx - 2, cy - h / 2, cx + 2, cy + h / 2), fill=(255, 250, 220, int(255 * (1 - t) ** 1.5)))
        # sparks flung sideways, both ways
        for sgn, sp, dy in sparks:
            sx = cx + sgn * sp * t * 28
            sy = cy + dy * 14 * t + 6 * t * t
            a = int(240 * (1 - t))
            d.line((sx - sgn * 3, sy, sx, sy), fill=(255, 224, 138, a), width=2)
        # a soft flash on frame 0-1
        if i < 2:
            fl = Image.new("RGBA", (side, side), (0, 0, 0, 0))
            ImageDraw.Draw(fl).ellipse((cx - 18, cy - 18, cx + 18, cy + 18), fill=(255, 240, 200, 120 - i * 70))
            im = Image.alpha_composite(fl.filter(ImageFilter.GaussianBlur(6)), im)
        frames.append(im)
    return frames


def strip(frames):
    side = frames[0].width
    s = Image.new("RGBA", (side * len(frames), side), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        s.alpha_composite(f, (i * side, 0))
    return s


def encode(name, frames):
    OUT.mkdir(exist_ok=True)
    st = OUT / f"{name}-strip.png"
    strip(frames).save(st)
    fbk = OUT / f"{name}.fbk"
    r = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", str(POLYASSET), "encode", str(st), "--to", "fbk", "-o", str(fbk)],
                       capture_output=True, text=True)
    if not fbk.is_file():
        print(r.stdout[-400:], r.stderr[-400:])
        raise SystemExit(f"polyasset did not write {fbk}")
    GEN.mkdir(parents=True, exist_ok=True)
    shutil.copy(fbk, GEN / f"{name}.fbk")
    frames[0].save(GEN / f"{name}-0.png")
    print(f"  {name}: {len(frames)} frames → {fbk.stat().st_size} bytes .fbk + first-frame twin")
    return [f"assets/gen/{name}-0.png"]


def main():
    twins = []
    twins += encode("fx-lists-unhorse", unhorse_frames())
    twins += encode("fx-lists-bounce", bounce_frames())
    text = MANIFEST.read_text(encoding="utf-8")
    added = 0
    for t in twins:
        if f"'{t}'" not in text:
            text = re.sub(r"(\n\];)", f"\n  '{t}',\\1", text, count=1)
            added += 1
    MANIFEST.write_text(text, encoding="utf-8")
    print(f"  manifest: {added} twin(s) added")


if __name__ == "__main__":
    main()
