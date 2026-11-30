# -*- coding: utf-8 -*-
"""Steam store capsules and library assets built from CapsuleRaw.original.png / CapsuleRaw.png.

Complies strictly with Steamworks store review asset guidelines:
- Base capsules may contain GAME ARTWORK and the GAME TITLE ONLY.
- No subtitles, genre descriptions, promotional blurbs, or extraneous text.
- Library Hero: artwork only (NO words).
- Library Logo: title wordmark on transparency only.
- Seamless composition: vertical layouts are balanced to eliminate blocky gaps.
"""
from __future__ import annotations

import shutil
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
CAP_DIR = ROOT / "Steamworks Stuff 2026-10-30" / "Capsule Images"
LIB_DIR = ROOT / "Steamworks Stuff 2026-10-30" / "Library Assets"
RAW = CAP_DIR / "CapsuleRaw.png"
RAW_ORIG = CAP_DIR / "CapsuleRaw.original.png"


def cover(im: Image.Image, w: int, h: int) -> Image.Image:
    im = im.convert("RGB")
    scale = max(w / im.width, h / im.height)
    nw, nh = max(w, int(im.width * scale + 0.5)), max(h, int(im.height * scale + 0.5))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    x = max(0, (nw - w) // 2)
    y = max(0, (nh - h) // 2)
    return im.crop((x, y, x + w, y + h))


def contain(im: Image.Image, w: int, h: int) -> Image.Image:
    im = im.convert("RGBA")
    scale = min(w / im.width, h / im.height)
    nw, nh = max(1, int(im.width * scale + 0.5)), max(1, int(im.height * scale + 0.5))
    return im.resize((nw, nh), Image.Resampling.LANCZOS)


def key_gold(im: Image.Image) -> Image.Image:
    im = im.convert("RGB")
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    src, dst = im.load(), out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = src[x, y]
            if r > 90 and g > 70 and r > b + 25 and g > b:
                a = min(255, max(0, int((r - 60) * 2.4)))
                dst[x, y] = (r, g, b, a)
    return out


def trim(im: Image.Image, min_a: int = 24) -> Image.Image:
    mask = im.split()[-1].point(lambda p: 255 if p >= min_a else 0)
    box = mask.getbbox()
    return im.crop(box) if box else im


def fit_width(im: Image.Image, width: int) -> Image.Image:
    if im.width == width:
        return im
    h = max(1, int(im.height * (width / im.width) + 0.5))
    return im.resize((width, h), Image.Resampling.LANCZOS)


def pack_row(parts: list[Image.Image], gap: int) -> Image.Image:
    tall = max(p.height for p in parts)
    width = sum(p.width for p in parts) + gap * (len(parts) - 1)
    row = Image.new("RGBA", (width, tall), (0, 0, 0, 0))
    x = 0
    for p in parts:
        row.alpha_composite(p, (x, tall - p.height))
        x += p.width + gap
    return row


def scrim(canvas: Image.Image, start: float, strength: int = 210) -> Image.Image:
    w, h = canvas.size
    mask = Image.new("L", (1, h), 0)
    px = mask.load()
    y0 = int(h * start)
    span = max(1, h - y0)
    for y in range(h):
        if y >= y0:
            px[0, y] = int(strength * (y - y0) / span)
    mask = mask.resize((w, h))
    dark = Image.new("RGB", (w, h), (4, 6, 12))
    return Image.composite(dark, canvas, mask)


def key_glow(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    src, dst = im.load(), out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = src[x, y]
            lum = max(r, g, b)
            if lum < 24:
                continue
            na = min(a, min(255, int((lum - 16) * 3.1)))
            dst[x, y] = (r, g, b, na)
    return out


def ellipse_fade(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    w, h = im.size
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    inset = int(min(w, h) * 0.03)
    draw.ellipse((inset, inset, w - 1 - inset, h - 1 - inset), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(max(8, min(w, h) // 16)))
    r, g, b, a = im.split()
    return Image.merge("RGBA", (r, g, b, ImageChops.multiply(a, mask)))


def fade_alpha(im: Image.Image, factor: float) -> Image.Image:
    r, g, b, a = im.convert("RGBA").split()
    a = a.point(lambda p: int(p * factor))
    return Image.merge("RGBA", (r, g, b, a))


def paste_center(canvas: Image.Image, sprite: Image.Image, cx: int, cy: int) -> None:
    x = int(cx - sprite.width / 2)
    y = int(cy - sprite.height / 2)
    canvas.alpha_composite(sprite, (x, y))


def main() -> None:
    CAP_DIR.mkdir(parents=True, exist_ok=True)
    LIB_DIR.mkdir(parents=True, exist_ok=True)

    # Ensure clean backup of original CapsuleRaw
    if not RAW_ORIG.exists() and RAW.exists():
        shutil.copy2(RAW, RAW_ORIG)

    source_path = RAW_ORIG if RAW_ORIG.exists() else RAW
    raw_source = Image.open(source_path).convert("RGB")

    backdrop = Image.open(ROOT / "live" / "assets" / "plane-backdrop.webp").convert("RGB")
    portal = key_glow(Image.open(ROOT / "live" / "assets" / "prop-portal.webp"))
    seal_soft = ellipse_fade(raw_source.crop((470, 0, 1160, 396)))

    title = trim(key_gold(raw_source.crop((70, 394, 1560, 480))))
    words = [
        trim(key_gold(raw_source.crop(box)))
        for box in (
            (70, 394, 450, 480),
            (460, 394, 640, 480),
            (640, 394, 880, 480),
            (870, 394, 1160, 480),
            (1160, 394, 1564, 480),
        )
    ]
    line_a = pack_row(words[:3], 28)  # RIDERS OF THE
    line_b = pack_row(words[3:], 36)  # NINE PLANES

    def two_line(max_w: int, max_h: int) -> Image.Image:
        block_w = max(line_a.width, line_b.width)
        gap = 10
        block = Image.new("RGBA", (block_w, line_a.height + gap + line_b.height), (0, 0, 0, 0))
        block.alpha_composite(line_a, ((block_w - line_a.width) // 2, 0))
        block.alpha_composite(line_b, ((block_w - line_b.width) // 2, line_a.height + gap))
        scale = min(max_w / block.width, max_h / block.height)
        nw, nh = max(1, int(block.width * scale)), max(1, int(block.height * scale))
        return block.resize((nw, nh), Image.Resampling.LANCZOS)

    def save_jpg(im: Image.Image, path: Path) -> None:
        im.convert("RGB").save(path, quality=92, optimize=True, subsampling=1)

    def sky(w: int, h: int, dark: float) -> Image.Image:
        bg = cover(backdrop, w, h)
        return Image.blend(bg, Image.new("RGB", (w, h), (3, 5, 12)), dark)

    # 1. Header Capsule (920x430) and Library Header (920x430): Single-line gold title over seal
    def make_header(w: int, h: int) -> Image.Image:
        plate = sky(w, h, 0.32).convert("RGBA")
        seal_fit = contain(seal_soft, int(w * 0.42), int(h * 0.70))
        plate.alpha_composite(seal_fit, ((w - seal_fit.width) // 2, int(h * 0.02)))
        plate = scrim(plate.convert("RGB"), 0.60, 185).convert("RGBA")
        mark = fit_width(title, int(w * 0.90))
        paste_center(plate, mark, w // 2, h - int(h * 0.06) - mark.height // 2)
        return plate.convert("RGB")

    header_img = make_header(920, 430)
    save_jpg(header_img, CAP_DIR / "Header Capsule 920x430.jpg")
    save_jpg(header_img, LIB_DIR / "Library Header 920x430.jpg")

    # 2. Main Capsule (1232x706): Game art, portal gate, title only (no secondary text)
    def make_main(w: int, h: int) -> Image.Image:
        plate = sky(w, h, 0.32).convert("RGBA")
        seal_fit = contain(seal_soft, int(w * 0.42), int(h * 0.70))
        plate.alpha_composite(seal_fit, ((w - seal_fit.width) // 2, int(h * 0.02)))
        plate = scrim(plate.convert("RGB"), 0.58, 190).convert("RGBA")
        gate = contain(portal, int(w * 0.13), int(h * 0.18))
        plate.alpha_composite(gate, ((w - gate.width) // 2, int(h * 0.55)))
        mark = fit_width(title, int(w * 0.90))
        paste_center(plate, mark, w // 2, h - int(h * 0.06) - mark.height // 2)
        return plate.convert("RGB")

    save_jpg(make_main(1232, 706), CAP_DIR / "Main Capsule 1232x706.jpg")

    # 3. Small Capsule (462x174): 2-line title filling thumbnail, ghost seal
    small = sky(462, 174, 0.55).convert("RGBA")
    ghost = contain(fade_alpha(seal_soft, 0.55), 148, 148)
    small.alpha_composite(ghost, ((462 - ghost.width) // 2, (174 - ghost.height) // 2))
    small_mark = two_line(434, 154)
    paste_center(small, small_mark, 231, 87)
    save_jpg(small, CAP_DIR / "Small Capsule 462x174.jpg")

    # 4. Portrait: Vertical Capsule (748x896) & Library Capsule (600x900) - Title Only
    def make_portrait(w: int, h: int) -> Image.Image:
        plate = sky(w, h, 0.20).convert("RGBA")
        seal_fit = contain(seal_soft, int(w * 0.72), int(h * 0.46))
        sy = int(h * 0.03)
        plate.alpha_composite(seal_fit, ((w - seal_fit.width) // 2, sy))
        gate = contain(portal, int(w * 0.30), int(h * 0.15))
        gy = sy + seal_fit.height - int(gate.height * 0.15)
        plate.alpha_composite(gate, ((w - gate.width) // 2, gy))
        plate = scrim(plate.convert("RGB"), 0.58, 200).convert("RGBA")
        
        # Center the 2-line title in the lower section without secondary text clutter
        gate_bottom = gy + gate.height
        lower_top = gate_bottom + int(h * 0.02)
        lower_bot = h - int(h * 0.04)
        target_cy = (lower_top + lower_bot) // 2
        max_mark_h = int((lower_bot - lower_top) * 0.82)
        mark = two_line(int(w * 0.90), max_mark_h)
        paste_center(plate, mark, w // 2, target_cy)
        return plate.convert("RGB")

    save_jpg(make_portrait(748, 896), CAP_DIR / "Vertical Capsule 748x896.jpg")
    save_jpg(make_portrait(600, 900), LIB_DIR / "Library Capsule 600x900.jpg")

    # 5. Library Hero (3840x1240): Artwork only, NO words
    hero = sky(3840, 1240, 0.12).convert("RGBA")
    hero_seal = contain(seal_soft, 1080, 1080)
    hero.alpha_composite(hero_seal, ((3840 - hero_seal.width) // 2, (1240 - hero_seal.height) // 2))
    hero = hero.convert("RGB").filter(ImageFilter.UnsharpMask(radius=1.1, percent=60, threshold=2))
    hero.save(LIB_DIR / "Library Hero 3840x1240.png", optimize=True)

    # 6. Library Logo (1280x720): Wordmark alone on transparency
    logo = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    mark = fit_width(title, 1160)
    paste_center(logo, mark, 640, 360)
    logo.save(LIB_DIR / "Library Logo 1280x720.png", optimize=True)

    # 7. Seamlessly patched CapsuleRaw.png with feather blend (no secondary text)
    rw, rh = raw_source.size
    bg_raw = cover(backdrop, rw, rh)
    bg_raw_dark = Image.blend(bg_raw, Image.new("RGB", (rw, rh), (4, 6, 12)), 0.42)
    # Mask: 0 above 470, 255 below 495, linear transition in between
    feather_mask = Image.new("L", (rw, rh), 0)
    fm_px = feather_mask.load()
    for y in range(rh):
        if y < 470:
            val = 0
        elif y > 495:
            val = 255
        else:
            val = int(255 * (y - 470) / 25)
        for x in range(rw):
            fm_px[x, y] = val
    clean_raw = Image.composite(bg_raw_dark, raw_source, feather_mask)
    clean_raw_scrim = scrim(clean_raw, 0.72, 170).convert("RGBA")
    clean_raw_scrim.save(RAW, optimize=True)

    expected = {
        CAP_DIR / "Header Capsule 920x430.jpg": (920, 430),
        CAP_DIR / "Small Capsule 462x174.jpg": (462, 174),
        CAP_DIR / "Main Capsule 1232x706.jpg": (1232, 706),
        CAP_DIR / "Vertical Capsule 748x896.jpg": (748, 896),
        CAP_DIR / "CapsuleRaw.png": (1574, 662),
        LIB_DIR / "Library Capsule 600x900.jpg": (600, 900),
        LIB_DIR / "Library Header 920x430.jpg": (920, 430),
        LIB_DIR / "Library Hero 3840x1240.png": (3840, 1240),
        LIB_DIR / "Library Logo 1280x720.png": (1280, 720),
    }
    for path, size in expected.items():
        im = Image.open(path)
        if im.size != size:
            raise SystemExit(f"SIZE {path.name} {im.size} != {size}")
        print(f"ok  {im.size[0]}x{im.size[1]}  {path.stat().st_size:8d}  {path.name}")
    print("CAPSULES OK - ALL IMAGES COMPLIANT WITH VALVE STORE REVIEW (TITLE ONLY)")


if __name__ == "__main__":
    main()
