#!/usr/bin/env python3
"""Valve-sized capsules + achievement icons. Title via PIL (exact letters)."""
from __future__ import annotations

import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "steam" / "assets"
ACH = ROOT / "steam" / "achievements"
SRC_DIR = ROOT / "steam" / "assets" / "source"
ICON_LIVE = ROOT / "live" / "assets" / "icon-512.png"
BACKDROP = ROOT / "live" / "assets" / "plane-backdrop.webp"
DESK_ICON = ROOT / "desktop" / "icon.png"

SESSION_IMAGES = Path(
    r"C:\Users\exede\.grok\sessions"
    r"\D%3A%5CDPS%20Phaser%20PRojects%5CRider%20Of%20The%20Nine%20Planes"
    r"\01a0abc7-28da-7090-8907-979dc8623527\images"
)

TITLE = "RIDERS OF THE NINE PLANES"
SUB = "ORIGINAL SOUNDTRACK"

SIZES = {
    "header_920x430": (920, 430),
    "small_462x174": (462, 174),
    "main_1232x706": (1232, 706),
    "vertical_748x896": (748, 896),
    "library_600x900": (600, 900),
    "library_header_920x430": (920, 430),
    "page_bg_1438x810": (1438, 810),
}

FONTS = [
    Path(r"C:\Windows\Fonts\impact.ttf"),
    Path(r"C:\Windows\Fonts\segoeuib.ttf"),
    Path(r"C:\Windows\Fonts\arialbd.ttf"),
]

MOTIF = {
    "charge": "2.jpg",
    "register": "6.jpg",
    "nine": "9.jpg",
    "stanchion": "7.jpg",
    "wall": "11.jpg",
    "lists": "10.jpg",
    "stair": "5.jpg",
    "crown": "8.jpg",
    "comet": "12.jpg",
    "company": "16.jpg",
    "warden": "15.jpg",
    "portal": "14.jpg",
    "coin": "13.jpg",
}


def font(size: int) -> ImageFont.ImageFont:
    for p in FONTS:
        if p.is_file():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


def cover(im: Image.Image, w: int, h: int) -> Image.Image:
    im = im.convert("RGB")
    scale = max(w / im.width, h / im.height)
    nw, nh = int(im.width * scale + 0.5), int(im.height * scale + 0.5)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    x = max(0, (nw - w) // 2)
    y = max(0, (nh - h) // 2)
    return im.crop((x, y, x + w, y + h))


def wordmark(draw: ImageDraw.ImageDraw, box, title=TITLE, fill="#e8c268"):
    x0, y0, x1, y1 = box
    max_w = x1 - x0
    size = max(16, int((y1 - y0) * 0.42))
    f = font(size)
    while size > 11:
        f = font(size)
        bb = draw.textbbox((0, 0), title, font=f)
        if bb[2] - bb[0] <= max_w * 0.94:
            break
        size -= 1
    bb = draw.textbbox((0, 0), title, font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    x = x0 + (max_w - tw) // 2
    y = y0 + ((y1 - y0) - th) // 2 - bb[1]
    draw.text((x + 2, y + 2), title, font=f, fill="#06080c")
    draw.text((x, y), title, font=f, fill=fill)


def pick_hero() -> Image.Image:
    for p in (SRC_DIR / "hero.jpg", SRC_DIR / "3.jpg"):
        if p.is_file():
            return Image.open(p)
    if (SESSION_IMAGES / "3.jpg").is_file():
        return Image.open(SESSION_IMAGES / "3.jpg")
    if BACKDROP.is_file():
        return Image.open(BACKDROP)
    raise SystemExit("no hero source")


def pick_vert() -> Image.Image:
    for p in (SRC_DIR / "vertical.jpg", SRC_DIR / "1.jpg"):
        if p.is_file():
            return Image.open(p)
    if (SESSION_IMAGES / "1.jpg").is_file():
        return Image.open(SESSION_IMAGES / "1.jpg")
    return pick_hero()


def pick_sleeve() -> Image.Image:
    for p in (SRC_DIR / "sleeve.jpg", SRC_DIR / "4.jpg"):
        if p.is_file():
            return Image.open(p)
    if (SESSION_IMAGES / "4.jpg").is_file():
        return Image.open(SESSION_IMAGES / "4.jpg")
    return pick_hero()


def stage_sources() -> None:
    SRC_DIR.mkdir(parents=True, exist_ok=True)
    if SESSION_IMAGES.is_dir():
        for n in range(1, 17):
            src = SESSION_IMAGES / f"{n}.jpg"
            if src.is_file():
                shutil.copy2(src, SRC_DIR / f"{n}.jpg")
        shutil.copy2(SESSION_IMAGES / "3.jpg", SRC_DIR / "hero.jpg")
        shutil.copy2(SESSION_IMAGES / "1.jpg", SRC_DIR / "vertical.jpg")
        shutil.copy2(SESSION_IMAGES / "4.jpg", SRC_DIR / "sleeve.jpg")
        shutil.copy2(SESSION_IMAGES / "2.jpg", SRC_DIR / "badge.jpg")


def capsules() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    hero = pick_hero()
    vert = pick_vert()
    for name, (w, h) in SIZES.items():
        src = vert if h > w else hero
        canvas = cover(src, w, h)
        if "page_bg" in name:
            canvas = canvas.filter(ImageFilter.GaussianBlur(8))
            canvas = Image.blend(canvas, Image.new("RGB", canvas.size, (7, 7, 12)), 0.45)
        else:
            d = ImageDraw.Draw(canvas)
            band = int(h * 0.26)
            y0 = h - band - int(h * 0.05)
            overlay = Image.new("RGB", canvas.size, (7, 7, 12))
            canvas = Image.blend(canvas, overlay, 0.12)
            d = ImageDraw.Draw(canvas)
            wordmark(d, (int(w * 0.04), y0, int(w * 0.96), y0 + band))
        canvas.save(OUT / f"{name}.jpg", quality=92, optimize=True)

    # Library hero: NO WORDS
    lh = cover(hero, 3840, 1240)
    lh.save(OUT / "library_hero_3840x1240.png")

    # Library logo: wordmark on transparency
    logo = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    d = ImageDraw.Draw(logo)
    wordmark(d, (40, 220, 1240, 500), fill="#e8c268")
    logo.save(OUT / "library_logo_1280x720.png")

    # Client icon 32
    if ICON_LIVE.is_file():
        ic = Image.open(ICON_LIVE).convert("RGBA").resize((32, 32), Image.Resampling.LANCZOS)
        ic.save(OUT / "client_icon_32.png")
        DESK_ICON.parent.mkdir(parents=True, exist_ok=True)
        Image.open(ICON_LIVE).convert("RGBA").save(DESK_ICON)

    # Soundtrack capsules (title + Original Soundtrack)
    sleeve = pick_sleeve()
    kit = ROOT / "steam" / "soundtrack" / "assets"
    kit.mkdir(parents=True, exist_ok=True)
    sq = cover(sleeve, 1400, 1400)
    sq.save(kit / "sleeve_art.jpg", quality=92)
    sq.save(kit / "album_cover.jpg", quality=92)
    for name, (w, h) in SIZES.items():
        if "page_bg" in name:
            continue
        canvas = cover(sleeve, w, h)
        d = ImageDraw.Draw(canvas)
        band = int(h * 0.34)
        y0 = h - band - int(h * 0.04)
        wordmark(d, (int(w * 0.04), y0, int(w * 0.96), y0 + int(band * 0.55)), TITLE)
        wordmark(d, (int(w * 0.04), y0 + int(band * 0.55), int(w * 0.96), y0 + band), SUB, fill="#d9c9a3")
        canvas.save(kit / f"{name}.jpg", quality=92)
    # soundtrack library logo
    slog = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    d = ImageDraw.Draw(slog)
    wordmark(d, (40, 180, 1240, 400), TITLE)
    wordmark(d, (40, 400, 1240, 560), SUB, fill="#d9c9a3")
    slog.save(kit / "library_logo_1280x720.png")


def achievements() -> None:
    ACH.mkdir(parents=True, exist_ok=True)
    text = (ROOT / "live" / "src" / "steamach.js").read_text(encoding="utf-8")
    rows = []
    for line in text.splitlines():
        if "id: '" not in line:
            continue
        ident = line.split("id: '")[1].split("'")[0]
        icon = "charge"
        if "icon: '" in line:
            icon = line.split("icon: '")[1].split("'")[0]
        rows.append((ident, icon))
    for ident, icon in rows:
        src_name = MOTIF.get(icon, "2.jpg")
        src = SRC_DIR / src_name
        if not src.is_file() and SESSION_IMAGES.is_dir():
            src = SESSION_IMAGES / src_name
        if not src.is_file():
            src = SRC_DIR / "2.jpg"
        im = Image.open(src).convert("RGB")
        im = ImageOps.fit(im, (256, 256), Image.Resampling.LANCZOS)
        # Steam bulk import attaches these suffixes. Plain .png and _gray.png do not.
        im.save(ACH / f"{ident}_ACHIEVED.png")
        gray = ImageOps.grayscale(im).convert("RGB")
        gray = Image.blend(gray, Image.new("RGB", gray.size, (20, 20, 24)), 0.25)
        gray.save(ACH / f"{ident}_UNACHIEVED.png")


def main() -> None:
    stage_sources()
    capsules()
    achievements()
    print("steam capsules + achievement icons written")


if __name__ == "__main__":
    main()
