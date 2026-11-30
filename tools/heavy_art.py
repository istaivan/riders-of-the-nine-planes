#!/usr/bin/env python3
"""HEAVY-TIER ART — the Steam-only picture pass. v7.80 (2026-09-19).

itch's file tally and size ceilings kept three picture sets out of the game
for five major versions (v7.00 deferred "monster plates + adjunct vault
pack"; v7.60 deferred "register-mount portraits; per-plane high-res
backdrops"). The Windows wrap and ARCHIVE_FULL have no such ceiling, and the
loader (src/steamextra.js) already treats a missing manifest as a normal
answer, so everything here is ADDITIVE: the lean itch zip draws exactly what
it drew before.

Three sets, all procedural (Pillow only, deterministic per id), written to
live/steam-extra and recorded in manifest.json:

  planes/<id>.webp   1920x1080 backdrop per plane, all 27 (9 home + 18 vault
                     planes): the plane's own tint/floor/wall/accent, a
                     nebula wash, a horizon, the plane's floor and wall glyphs
                     scattered as a field, its weather glyph streaked across.
                     drawBackdrop() prefers this over assets/plane-backdrop.
  mounts/<id>.webp   1024x1024 register plate for every mount that has
                     neither a painted portrait nor a Grok painting (66):
                     arcana tinctures, the mount's glyph on a shield, tier
                     pips, name band. mountArt() already reads the manifest.
  beasts/<id>.webp   1024x1024 plate for the six outsiders and six adjuncts:
                     glyph in a glow, arcana rings, name and rank.
                     enemyArt() reads the manifest first for these.

Run:  python -X utf8 tools/heavy_art.py            (writes everything)
      python -X utf8 tools/heavy_art.py --only planes|mounts|beasts
      python -X utf8 tools/heavy_art.py --check     (just report counts)

Data comes from _out/heavy_art_data.json, dumped from live/src/data.js by
the one-liner recorded in ROADMAP (node --input-type=module ...). Regenerate
that dump when PLANES/MOUNTS/ENEMIES change; this script does not parse JS.
"""
from __future__ import annotations

import argparse
import colorsys
import json
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parents[1]
TIER = ROOT / "live" / "steam-extra"
DATA = ROOT / "_out" / "heavy_art_data.json"
MANIFEST = TIER / "manifest.json"

FONT_DIR = Path(r"C:\Windows\Fonts")
FONT_MONO = FONT_DIR / "consola.ttf"
FONT_MONO_B = FONT_DIR / "consolab.ttf"
FONT_SYM = FONT_DIR / "seguisym.ttf"
FONT_SERIF = FONT_DIR / "cambria.ttc"
FONT_SERIF_B = FONT_DIR / "cambriab.ttf"

# Grok paintings already on the shelf — never overwritten.
PAINTED = {"salamander", "roc", "naga", "djinn", "behemoth", "aurochs", "stagbeetle", "colossus"}

# Tinctures per arcana: (field, metal, shadow)
ARCANA = {
    "verdure": ("#1e4d2b", "#a8e05f", "#0b1f10"),
    "ember":   ("#6b1f0f", "#ffb347", "#240804"),
    "rime":    ("#1e3f5c", "#bfe9ff", "#08141f"),
    "umbra":   ("#2a1f44", "#c39bff", "#0a0714"),
    "aether":  ("#3a3221", "#e8c268", "#12100a"),
}


# ----------------------------------------------------------------------------
# colour and font helpers
# ----------------------------------------------------------------------------
def hex_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def mix(a, b, t: float):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def lighten(c, t: float):
    return mix(c, (255, 255, 255), t)


def darken(c, t: float):
    return mix(c, (0, 0, 0), t)


def hue_shift(c, dh: float, ds: float = 0.0, dv: float = 0.0):
    h, s, v = colorsys.rgb_to_hsv(*[x / 255 for x in c])
    h = (h + dh) % 1.0
    s = max(0.0, min(1.0, s + ds))
    v = max(0.0, min(1.0, v + dv))
    return tuple(int(round(x * 255)) for x in colorsys.hsv_to_rgb(h, s, v))


_FONT_CACHE: dict[tuple[str, int], ImageFont.FreeTypeFont] = {}


def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    key = (str(path), size)
    f = _FONT_CACHE.get(key)
    if f is None:
        f = ImageFont.truetype(str(path), size)
        _FONT_CACHE[key] = f
    return f


def has_glyph(f: ImageFont.FreeTypeFont, ch: str) -> bool:
    try:
        m = f.getmask(ch)
    except Exception:
        return False
    if m.size[0] == 0 or m.size[1] == 0:
        return False
    # tofu boxes render as a hollow rectangle: cheap heuristic is to compare
    # against the .notdef mask of an unassigned code point
    try:
        nd = f.getmask("\uE9F3")
        if nd.size == m.size and bytes(nd) == bytes(m):
            return False
    except Exception:
        pass
    return True


def glyph_font(ch: str, size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    """Consolas first (the game's register), Segoe UI Symbol for the exotic."""
    for p in ((FONT_MONO_B if bold else FONT_MONO), FONT_SYM, FONT_SERIF):
        f = font(p, size)
        if has_glyph(f, ch):
            return f
    return font(FONT_MONO, size)


def text_size(draw: ImageDraw.ImageDraw, s: str, f) -> tuple[int, int]:
    l, t, r, b = draw.textbbox((0, 0), s, font=f)
    return r - l, b - t


def centered(draw, xy, s, f, fill):
    l, t, r, b = draw.textbbox((0, 0), s, font=f)
    draw.text((xy[0] - (r - l) / 2 - l, xy[1] - (b - t) / 2 - t), s, font=f, fill=fill)


# ----------------------------------------------------------------------------
# shared layers
# ----------------------------------------------------------------------------
def gradient(w: int, h: int, top, bottom, mid=None) -> Image.Image:
    im = Image.new("RGB", (1, h))
    px = im.load()
    for y in range(h):
        t = y / max(1, h - 1)
        if mid is not None:
            c = mix(top, mid, t * 2) if t < 0.5 else mix(mid, bottom, (t - 0.5) * 2)
        else:
            c = mix(top, bottom, t)
        px[0, y] = c
    return im.resize((w, h), Image.BILINEAR)


def nebula(w: int, h: int, colours, rng: random.Random, blobs: int = 18, scale: int = 4) -> Image.Image:
    """Soft washes drawn small and blurred, upscaled. RGBA."""
    sw, sh = w // scale, h // scale
    layer = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(blobs):
        c = rng.choice(colours)
        rx = rng.randint(sw // 8, sw // 2)
        ry = rng.randint(sh // 10, sh // 2)
        x = rng.randint(-rx // 2, sw + rx // 2)
        y = rng.randint(-ry // 2, sh + ry // 2)
        a = rng.randint(28, 90)
        d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=c + (a,))
    layer = layer.filter(ImageFilter.GaussianBlur(radius=max(6, sw // 24)))
    return layer.resize((w, h), Image.BILINEAR)


def vignette(w: int, h: int, strength: float = 0.75) -> Image.Image:
    sw, sh = w // 8, h // 8
    m = Image.new("L", (sw, sh), 0)
    d = ImageDraw.Draw(m)
    d.ellipse((-sw * 0.15, -sh * 0.25, sw * 1.15, sh * 1.25), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(radius=sw // 5)).resize((w, h), Image.BILINEAR)
    # invert to an alpha for a black overlay
    inv = m.point(lambda v: int((255 - v) * strength))
    return inv


def glyph_field(w: int, h: int, glyphs, colour, rng: random.Random, count: int,
                size_range=(14, 40), alpha_range=(28, 110), y_from: float = 0.0) -> Image.Image:
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(count):
        g = rng.choice(glyphs)
        s = rng.randint(*size_range)
        f = glyph_font(g, s)
        x = rng.randint(0, w)
        y = rng.randint(int(h * y_from), h)
        a = rng.randint(*alpha_range)
        d.text((x, y), g, font=f, fill=colour + (a,))
    return layer


def streaks(w: int, h: int, glyph: str, colour, rng: random.Random, count: int, angle_deg: float) -> Image.Image:
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    ang = math.radians(angle_deg)
    dx, dy = math.cos(ang), math.sin(ang)
    for _ in range(count):
        x = rng.randint(-w // 4, w)
        y = rng.randint(-h // 4, h)
        n = rng.randint(3, 9)
        s = rng.randint(12, 26)
        f = glyph_font(glyph, s)
        step = s * 1.4
        for i in range(n):
            a = int(120 * (1 - i / n)) + 20
            d.text((x + dx * step * i, y + dy * step * i), glyph, font=f, fill=colour + (a,))
    return layer


def save_webp(im: Image.Image, dest: Path, quality: int = 86) -> int:
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.convert("RGB").save(dest, "WEBP", quality=quality, method=6)
    return dest.stat().st_size


# ----------------------------------------------------------------------------
# 1. PLANE BACKDROPS
# ----------------------------------------------------------------------------
def plane_backdrop(p: dict) -> Image.Image:
    W, H = 1920, 1080
    rng = random.Random(f"plane:{p['id']}")
    tint = hex_rgb(p["tint"])
    floor = hex_rgb(p["floor"])
    wall = hex_rgb(p["wall"])
    accent = hex_rgb(p["accent"])
    sky_top = darken(hue_shift(tint, -0.03), 0.2)
    sky_mid = mix(tint, wall, 0.35)
    ground = mix(tint, floor, 0.55)
    base = gradient(W, H, sky_top, ground, mid=sky_mid).convert("RGBA")

    # washes: wall and accent hues, plus a complementary cold/warm counter-wash
    washes = [mix(wall, tint, 0.3), mix(accent, tint, 0.55), hue_shift(mix(wall, tint, 0.4), 0.45),
              lighten(tint, 0.12)]
    base.alpha_composite(nebula(W, H, washes, rng, blobs=22))

    # horizon band: a bright seam where the sky meets the plane's floor
    hz = int(H * rng.uniform(0.56, 0.66))
    seam = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(seam)
    for i in range(48):
        a = int(70 * (1 - i / 48) ** 2)
        sd.line((0, hz - i, W, hz - i), fill=accent + (a,))
        sd.line((0, hz + i // 2, W, hz + i // 2), fill=mix(accent, floor, 0.5) + (a // 2,))
    base.alpha_composite(seam)

    # the ground: floor glyphs thick near the bottom, thinning to the horizon
    base.alpha_composite(glyph_field(W, H, p["floorGlyphs"], mix(floor, accent, 0.35), rng, 1400,
                                     size_range=(12, 30), alpha_range=(30, 120), y_from=hz / H))
    base.alpha_composite(glyph_field(W, H, p["floorGlyphs"], lighten(floor, 0.4), rng, 500,
                                     size_range=(22, 54), alpha_range=(18, 70), y_from=(hz + 80) / H))
    # walls: a silhouette range along the horizon, wall glyphs in it
    wallsil = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wallsil)
    x = -40
    while x < W + 40:
        pw = rng.randint(60, 220)
        ph = rng.randint(30, 200)
        col = mix(darken(wall, 0.45), tint, 0.4)
        wd.polygon([(x, hz + 6), (x + pw * 0.5, hz + 6 - ph), (x + pw, hz + 6)], fill=col + (200,))
        x += pw * rng.uniform(0.45, 0.8)
    wallsil = wallsil.filter(ImageFilter.GaussianBlur(radius=2))
    base.alpha_composite(wallsil)
    wh = hz + 10
    base.alpha_composite(glyph_field(W, wh, p["wallGlyphs"], mix(wall, accent, 0.4), rng, 260,
                                     size_range=(16, 46), alpha_range=(40, 140), y_from=max(0.0, (hz - 130) / wh)))
    # sky: sparse wall glyphs drift as constellations
    base.alpha_composite(glyph_field(W, int(hz * 0.9), p["wallGlyphs"], lighten(accent, 0.3), rng, 90,
                                     size_range=(10, 22), alpha_range=(20, 80)))
    # weather streaks
    wx = p.get("weather") or {}
    if wx.get("glyph"):
        base.alpha_composite(streaks(W, H, wx["glyph"], hex_rgb(wx.get("color", p["accent"])), rng,
                                     count=int(60 + 400 * float(wx.get("rate", 0.1))), angle_deg=rng.choice([70, 80, 100, 110])))
    # the plane's stanchion glyph, faint and vast, low in the sky
    big = p["wallGlyphs"][0]
    f = glyph_font(big, 620)
    ghost = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    centered(ImageDraw.Draw(ghost), (W * rng.uniform(0.3, 0.7), hz - 260), big, f, accent + (26,))
    ghost = ghost.filter(ImageFilter.GaussianBlur(radius=6))
    base.alpha_composite(ghost)

    # vignette and a very fine grain
    shade = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    shade.putalpha(vignette(W, H, 0.8))
    base.alpha_composite(shade)
    grain = Image.effect_noise((W, H), 18).convert("L")
    base = Image.blend(base.convert("RGB"), Image.merge("RGB", (grain, grain, grain)), 0.035).convert("RGBA")

    # a hairline caption, bottom-right: name and feeling, in the register font
    d = ImageDraw.Draw(base)
    f1 = font(FONT_SERIF, 30)
    f2 = font(FONT_MONO, 18)
    name = p["name"]
    tw, th = text_size(d, name, f1)
    d.text((W - tw - 44, H - 92), name, font=f1, fill=lighten(accent, 0.2) + (170,))
    feel = p.get("feeling") or ""
    if feel:
        tw2, _ = text_size(d, feel, f2)
        d.text((W - tw2 - 44, H - 52), feel, font=f2, fill=lighten(accent, 0.1) + (110,))
    return base


# ----------------------------------------------------------------------------
# 2. MOUNT REGISTER PLATES
# ----------------------------------------------------------------------------
def shield_path(cx: float, cy: float, w: float, h: float):
    """Heater shield outline as a polygon."""
    pts = []
    top = cy - h / 2
    left = cx - w / 2
    right = cx + w / 2
    pts += [(left, top), (right, top)]
    # right side straight then curve to the point
    pts.append((right, top + h * 0.42))
    n = 28
    for i in range(1, n + 1):
        t = i / n
        ang = -math.pi / 2 + (math.pi / 2) * t  # from right going down to point
        x = cx + (w / 2) * math.cos(ang) * (1 - t * 0.0)
        y = top + h * 0.42 + (h * 0.58) * math.sin(ang + math.pi / 2)
        pts.append((cx + (right - cx) * math.cos(math.pi / 2 * t), top + h * 0.42 + (h * 0.58) * math.sin(math.pi / 2 * t)))
    for i in range(n, -1, -1):
        t = i / n
        pts.append((cx - (cx - left) * math.cos(math.pi / 2 * t), top + h * 0.42 + (h * 0.58) * math.sin(math.pi / 2 * t)))
    pts.append((left, top + h * 0.42))
    return pts


def mount_plate(m: dict) -> Image.Image:
    S = 1024
    rng = random.Random(f"mount:{m['id']}")
    field, metal, shadow = (hex_rgb(c) for c in ARCANA.get(m["arcana"], ARCANA["aether"]))
    col = hex_rgb(m["color"])
    base = gradient(S, S, darken(field, 0.55), shadow).convert("RGBA")
    base.alpha_composite(nebula(S, S, [mix(field, col, 0.4), mix(metal, shadow, 0.6), hue_shift(field, 0.5)], rng, blobs=10))
    d = ImageDraw.Draw(base)

    # frame: double rule with corner quatrefoils
    for k, a in ((26, 150), (34, 70)):
        d.rectangle((k, k, S - k, S - k), outline=metal + (a,), width=2)
    for cx, cy in ((44, 44), (S - 44, 44), (44, S - 44), (S - 44, S - 44)):
        d.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), outline=metal + (170,), width=2)

    # shield, with the tier stripes across the chief
    cx, cy = S / 2, S * 0.47
    pts = shield_path(cx, cy, 560, 620)
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.polygon([(x + 14, y + 18) for x, y in pts], fill=(0, 0, 0, 120))
    sh = sh.filter(ImageFilter.GaussianBlur(radius=10))
    base.alpha_composite(sh)
    d.polygon(pts, fill=field + (235,), outline=metal + (255,))
    inner = [(cx + (x - cx) * 0.94, cy + (y - cy) * 0.94) for x, y in pts]
    d.polygon(inner, outline=metal + (110,))
    # ordinaries by gait: even = fess, burst = bend, other = pale
    gait = m.get("gait") or "even"
    ord_col = mix(col, metal, 0.35) + (150,)
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).polygon(inner, fill=255)
    ordi = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    od = ImageDraw.Draw(ordi)
    if gait == "even":
        od.rectangle((0, cy - 60, S, cy + 60), fill=ord_col)
    elif gait == "burst":
        od.polygon([(cx - 400, cy - 460), (cx - 300, cy - 460), (cx + 400, cy + 380), (cx + 300, cy + 380)], fill=ord_col)
    else:
        od.rectangle((cx - 60, 0, cx + 60, S), fill=ord_col)
    ordi.putalpha(Image.composite(ordi.getchannel("A"), Image.new("L", (S, S), 0), mask))
    base.alpha_composite(ordi)

    # the mount's glyph, in its own colour, with a soft glow
    g = m["glyph"]
    gf = glyph_font(g, 400, bold=True)
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    centered(ImageDraw.Draw(glow), (cx, cy - 10), g, gf, col + (160,))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=22))
    base.alpha_composite(glow)
    d = ImageDraw.Draw(base)
    centered(d, (cx + 4, cy - 6), g, gf, shadow + (200,))
    centered(d, (cx, cy - 10), g, gf, lighten(col, 0.08) + (255,))

    # tier pips along the chief
    tier = int(m.get("tier") or 0)
    pips = min(16, tier)
    if pips:
        px0 = cx - (pips - 1) * 17
        for i in range(pips):
            d.ellipse((px0 + i * 34 - 7, cy - 285 - 7, px0 + i * 34 + 7, cy - 285 + 7), fill=metal + (230,))

    # name band
    band_y = S * 0.83
    d.rectangle((90, band_y - 46, S - 90, band_y + 46), fill=shadow + (215,), outline=metal + (200,), width=2)
    nf = font(FONT_SERIF_B, 54)
    name = m["name"]
    tw, _ = text_size(d, name, nf)
    while tw > S - 240 and nf.size > 30:
        nf = font(FONT_SERIF_B, nf.size - 4)
        tw, _ = text_size(d, name, nf)
    centered(d, (S / 2, band_y - 2), name, nf, lighten(metal, 0.15))
    sub = f"{m['arcana']} · tier {tier} · {gait} gait"
    centered(d, (S / 2, band_y + 74), sub, font(FONT_MONO, 26), metal + (170,))
    return base


# ----------------------------------------------------------------------------
# 3. BEAST PLATES (outsiders + adjuncts)
# ----------------------------------------------------------------------------
def beast_plate(b: dict, adj_of: dict | None = None) -> Image.Image:
    S = 1024
    rng = random.Random(f"beast:{b['id']}")
    field, metal, shadow = (hex_rgb(c) for c in ARCANA.get(b["arcana"], ARCANA["umbra"]))
    col = hex_rgb(b["color"])
    base = gradient(S, S, shadow, darken(field, 0.7)).convert("RGBA")
    base.alpha_composite(nebula(S, S, [mix(col, shadow, 0.55), mix(field, col, 0.3), hue_shift(col, 0.5, -0.2)], rng, blobs=12))
    d = ImageDraw.Draw(base)
    cx, cy = S / 2, S * 0.46
    outside = bool(b.get("outside"))

    # arcana rings: outsiders get concentric broken rings (they are NOT of
    # the nine planes), adjuncts one thin unbroken ring
    rings = 5 if outside else 1
    for i in range(rings):
        r = 250 + i * 48
        a = int(150 * (1 - i / (rings + 1)))
        if outside:
            gaps = rng.randint(3, 7)
            for k in range(gaps):
                s0 = (360 / gaps) * k + rng.uniform(0, 20)
                d.arc((cx - r, cy - r, cx + r, cy + r), s0, s0 + 360 / gaps - rng.uniform(10, 35), fill=col + (a,), width=3)
        else:
            d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=col + (a,), width=2)

    # glyph with a hard glow, larger for outsiders
    g = b["glyph"]
    size = 520 if outside else 380
    gf = glyph_font(g, size, bold=True)
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    centered(ImageDraw.Draw(glow), (cx, cy), g, gf, col + (190,))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=34 if outside else 20))
    base.alpha_composite(glow)
    d = ImageDraw.Draw(base)
    centered(d, (cx + 6, cy + 8), g, gf, (0, 0, 0, 220))
    centered(d, (cx, cy), g, gf, lighten(col, 0.1) + (255,))
    # scatter the same glyph small around it for the adjunct swarm feel
    if not outside:
        for _ in range(24):
            ang = rng.uniform(0, 2 * math.pi)
            rr = rng.uniform(300, 430)
            sf = glyph_font(g, rng.randint(24, 60))
            centered(d, (cx + math.cos(ang) * rr, cy + math.sin(ang) * rr), g, sf, col + (rng.randint(50, 140),))

    # frame
    d.rectangle((28, 28, S - 28, S - 28), outline=col + (120,), width=2)
    # name band + rank + kin
    band_y = S * 0.84
    d.rectangle((80, band_y - 48, S - 80, band_y + 48), fill=(0, 0, 0, 200), outline=col + (200,), width=2)
    nf = font(FONT_SERIF_B, 56)
    name = b["name"]
    tw, _ = text_size(d, name, nf)
    while tw > S - 220 and nf.size > 30:
        nf = font(FONT_SERIF_B, nf.size - 4)
        tw, _ = text_size(d, name, nf)
    centered(d, (S / 2, band_y - 2), name, nf, lighten(col, 0.25))
    if outside:
        sub = f"OUTSIDER · rank {b.get('rank', '?')} · {b['arcana']}" + (f" · adjunct: {b['adjunct']}" if b.get("adjunct") else "")
    else:
        master = (adj_of or {}).get(b["id"])
        sub = f"adjunct of {master} · {b['arcana']}" if master else f"adjunct · {b['arcana']}"
    centered(d, (S / 2, band_y + 76), sub, font(FONT_MONO, 26), col + (180,))
    return base


# ----------------------------------------------------------------------------
# main
# ----------------------------------------------------------------------------
def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", choices=["planes", "mounts", "beasts"])
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--force", action="store_true", help="regenerate even if the file exists")
    args = ap.parse_args()

    data = json.loads(DATA.read_text(encoding="utf-8"))
    man = json.loads(MANIFEST.read_text(encoding="utf-8"))
    man.setdefault("mounts", {})
    man.setdefault("planes", {})
    man.setdefault("beasts", {})

    todo_planes = data["planes"]
    todo_mounts = [m for m in data["mounts"] if not m.get("portrait") and m["id"] not in PAINTED]
    todo_beasts = data["beasts"]
    adj_of = {b["adjunct"]: b["name"] for b in todo_beasts if b.get("adjunct")}
    print(f"planes {len(todo_planes)}  mounts {len(todo_mounts)} (of {len(data['mounts'])}; "
          f"{sum(1 for m in data['mounts'] if m.get('portrait'))} painted portraits, {len(PAINTED)} paintings)  beasts {len(todo_beasts)}")
    if args.check:
        return 0

    total = 0
    if args.only in (None, "planes"):
        for p in todo_planes:
            dest = TIER / "planes" / f"{p['id']}.webp"
            if dest.exists() and not args.force:
                n = dest.stat().st_size
            else:
                n = save_webp(plane_backdrop(p), dest, quality=84)
            man["planes"][p["id"]] = f"steam-extra/planes/{p['id']}.webp"
            total += n
            print(f"  plane  {p['id']:18s} {n:>8,d}")
    if args.only in (None, "mounts"):
        for m in todo_mounts:
            dest = TIER / "mounts" / f"{m['id']}.webp"
            if m["id"] in PAINTED:
                continue
            if dest.exists() and not args.force:
                n = dest.stat().st_size
            else:
                n = save_webp(mount_plate(m), dest, quality=86)
            man["mounts"][m["id"]] = f"steam-extra/mounts/{m['id']}.webp"
            total += n
            print(f"  mount  {m['id']:18s} {n:>8,d}")
    if args.only in (None, "beasts"):
        for b in todo_beasts:
            dest = TIER / "beasts" / f"{b['id']}.webp"
            if dest.exists() and not args.force:
                n = dest.stat().st_size
            else:
                n = save_webp(beast_plate(b, adj_of), dest, quality=86)
            man["beasts"][b["id"]] = f"steam-extra/beasts/{b['id']}.webp"
            total += n
            print(f"  beast  {b['id']:18s} {n:>8,d}")

    man["version"] = max(2, int(man.get("version", 1)))
    man["art_note"] = ("planes/mounts/beasts are procedural register plates from tools/heavy_art.py "
                       "(v7.80). The eight Grok paintings in mounts/ are kept as-is; mounts with a painted "
                       "assets/mount-*.webp portrait are NOT overridden here.")
    MANIFEST.write_text(json.dumps(man, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {total:,d} bytes of plates; manifest planes={len(man['planes'])} mounts={len(man['mounts'])} beasts={len(man['beasts'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
