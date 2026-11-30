#!/usr/bin/env python3
"""Fill live/steam-extra/beds from a sibling curated set. Copy, never transcode.

Disjointness is SHA-256 against live/assets/music. Absence of the folder is
a normal answer on the lean itch zip.
"""
from __future__ import annotations

import hashlib
import json
import shutil
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parents[1]
TIER = ROOT / "live" / "steam-extra"
BEDS = TIER / "beds"
IN_GAME = ROOT / "live" / "assets" / "music"
CURATED = Path(r"D:\DPS Phaser PRojects\Faithful Or Fickle June 2026\live\assets\music")

# Catalogue serials resolved on a prior sitting (Hidden Warmth heavy_tier /
# MUSIC_CONVERSION_PLAYBOOK). A pick with serial 0 shows no numeral.
SERIAL = {
    "Rumbling Cave": 946,
    "Liquid Metallic Hydrogen": 795,
    "Gloomtide Abyssal": 983,
    "A Shiny Non-Euclidean Sarabande": 1009,
    "Quagmire's Gnomic Rivulet": 987,
    "Halcyon Serenity": 961,
    "Radiant Reverie": 821,
    "Eternal Canticle Of The Guardians": 1053,
    "Xuberance 5": 800,
    "Sylvan Beard-Wisp Serenade": 979,
    "Venetian Blind Blues": 1007,
    "Walk Away As Fast As One": 608,
}

# Do not invent serials. These titles ship with serial 0 (HUD shows no numeral).
KNOWN_ZERO_OK = {
    "The Turn Of The Screw",
    "Encomium Uxoribus - The Quotidian Reality Of Love",
    "Readmittance To Polite Society (Alpha Remaster)",
    "Fat Bard Contortions (Alpha Remaster)",
    "Axis Of Prestige",
    "Platypus (Alpha Remaster)",
    "Given The Stigma Of Sociopathy",
    "How To Stop The Bedrotting",
    "Angst Nearing The Ides",
    "Spiritual Candy Bar",
    "I Believe You Promised Me Unpleasantness (Alpha Remaster)",
    "Just Your Little Hypnagogia (Alpha Remaster)",
    "Oh That's Really Not Good",
    "Biáng",
    "Whimsy Number 7 (Bartókian Whimsy)",
    "Akrasia's A Bummer And Then",
    "Aššur-Nāṣir-Apli, Cruelest Of The Cruel",
    "Stratospheric Starkness",
    "Wandering The Aubergine Threads Of Madness",
}

# FoF file -> title, album (from that game's MusicManager).
FOF = [
    ("bgm01.mp3", "Fortunato's Hope", "Milostivъ / Milostivŭ"),
    ("bgm02.mp3", "Rumbling Cave", "ŠeššEšrā"),
    ("bgm04.mp3", "Readmittance To Polite Society (Alpha Remaster)", "ŠeššEšrā"),
    ("bgm05.mp3", "Fat Bard Contortions (Alpha Remaster)", "Ḫamišešrā"),
    ("bgm06.mp3", "Axis Of Prestige", "ŠinEšrā"),
    ("bgm07.mp3", "Platypus (Alpha Remaster)", "Strastьnъ / Strastĭnŭ"),
    ("bgm08.mp3", "Given The Stigma Of Sociopathy", "SexDeka"),
    ("bgm09.mp3", "How To Stop The Bedrotting", "SepteDeka"),
    ("bgm10.mp3", "Angst Nearing The Ides", "SexDeka"),
    ("bgm11.mp3", "Spiritual Candy Bar", "QuattuorDeka"),
    ("bgm12.mp3", "Liquid Metallic Hydrogen", "QuattuorDeka"),
    ("bgm13.mp3", "Xuberance 5", "QuattuorDeka"),
    ("bgm14.mp3", "I Believe You Promised Me Unpleasantness (Alpha Remaster)", "Věrьnъ / Vernu"),
    ("bgm15.mp3", "Just Your Little Hypnagogia (Alpha Remaster)", "Tišēešrā"),
    ("bgm16.mp3", "Oh That's Really Not Good", "Strastьnъ / Strastĭnŭ"),
    ("bgm17.mp3", "Biáng", "ŠinEšrā"),
    ("bgm19.mp3", "A Shiny Non-Euclidean Sarabande", "Blagъ / Blagu"),
    ("bgm20.mp3", "Quagmire's Gnomic Rivulet", "Тврьдо / Tvrido"),
    ("bgm21.mp3", "Whimsy Number 7 (Bartókian Whimsy)", "Mъdrъ / Mudru"),
    ("bgm22.mp3", "Venetian Blind Blues", "Blagъ / Blagu"),
    ("bgm23.mp3", "Sylvan Beard-Wisp Serenade", "Tišēešrā"),
    ("bgm24.mp3", "Walk Away As Fast As One", "Rhombus"),
    ("bgm25.mp3", "Akrasia's A Bummer And Then", "Тврьдо / Tvrido"),
    ("bgm26.mp3", "Aššur-Nāṣir-Apli, Cruelest Of The Cruel", "Tišēešrā"),
    ("bgm27.mp3", "Eternal Canticle Of The Guardians", "Smells Like Terran Spirit V"),
    ("bgm28.mp3", "Halcyon Serenity", "Palimpsest of Fallen Hegemony"),
    ("bgm29.mp3", "Radiant Reverie", "QuinDeka"),
]


def sha(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    if not CURATED.is_dir():
        print(f"REFUSE: curated source missing — {CURATED}")
        return 1
    shipped = {sha(p) for p in sorted(IN_GAME.glob("*.mp3"))}
    print(f"in-game beds: {len(shipped)} distinct hashes")
    BEDS.mkdir(parents=True, exist_ok=True)
    entries, total, n = [], 0, 0
    for src_name, title, album in FOF:
        src = CURATED / src_name
        if not src.is_file():
            print(f"  MISS {src_name}")
            continue
        digest = sha(src)
        if digest in shipped:
            print(f"  SKIP {title} — already in live/assets/music")
            continue
        n += 1
        bed_id = f"extra{n:02d}"
        dest = BEDS / f"{bed_id}.mp3"
        if not dest.exists() or dest.stat().st_size != src.stat().st_size:
            shutil.copy2(src, dest)
        size = dest.stat().st_size
        total += size
        serial = SERIAL.get(title, 0)
        entries.append({
            "id": bed_id,
            "title": title,
            "serial": serial,
            "album": album,
            "file": f"beds/{bed_id}.mp3",
            "bytes": size,
            "sha256": sha(dest),
        })
        print(f"  ADD {bed_id}  {title}  {size/1048576:.1f} MB  serial={serial or '—'}")
        shipped.add(digest)

    man_path = TIER / "manifest.json"
    man = {}
    if man_path.is_file():
        man = json.loads(man_path.read_text(encoding="utf-8"))
    man.update({
        "name": "Riders of the Nine Planes heavy tier",
        "version": 1,
        "note": "Windows wrap and ARCHIVE_FULL. Dropped from Kind=HTML itch/FULL. Absence is a normal answer.",
        "beds": entries,
    })
    man_path.write_text(json.dumps(man, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {len(entries)} extra beds, {total/1048576:.1f} MB → {man_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
