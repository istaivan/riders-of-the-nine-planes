#!/usr/bin/env python3
"""Convert Steam-extra portraits and lists plate to webp. Update manifest."""
from __future__ import annotations

import json
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
TIER = ROOT / "live" / "steam-extra"
MOUNTS = TIER / "mounts"
LISTS = TIER / "lists"
SESSION = Path(
    r"C:\Users\exede\.grok\sessions"
    r"\D%3A%5CDPS%20Phaser%20PRojects%5CRider%20Of%20The%20Nine%20Planes"
    r"\01a0abc7-28da-7090-8907-979dc8623527\images"
)

# session image -> mount id
PORTRAITS = {
    "17.jpg": "salamander",
    "18.jpg": "roc",
    "19.jpg": "naga",
    "20.jpg": "djinn",
    "21.jpg": "behemoth",
    "22.jpg": "aurochs",
    "23.jpg": "stagbeetle",
    "24.jpg": "colossus",
}


def to_webp(src: Path, dest: Path) -> None:
    im = Image.open(src).convert("RGBA")
    # flatten near-black JPEG background to true black for the key
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if r < 18 and g < 18 and b < 18:
                px[x, y] = (0, 0, 0, 255)
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.convert("RGB").save(dest, "WEBP", quality=90, method=6)


def main() -> None:
    mounts = {}
    for fname, mid in PORTRAITS.items():
        src = SESSION / fname
        if not src.is_file():
            print("MISS", fname)
            continue
        dest = MOUNTS / f"{mid}.webp"
        to_webp(src, dest)
        mounts[mid] = f"steam-extra/mounts/{mid}.webp"
        print("portrait", mid, dest.stat().st_size)
    lists = {}
    src = SESSION / "25.jpg"
    if src.is_file():
        dest = LISTS / "charge.webp"
        to_webp(src, dest)
        lists["charge"] = "steam-extra/lists/charge.webp"
        print("lists", dest.stat().st_size)
    man_path = TIER / "manifest.json"
    man = json.loads(man_path.read_text(encoding="utf-8")) if man_path.is_file() else {}
    man["mounts"] = mounts
    man["lists"] = lists
    man_path.write_text(json.dumps(man, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("manifest updated")


if __name__ == "__main__":
    main()
