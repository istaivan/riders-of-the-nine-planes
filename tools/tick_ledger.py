# -*- coding: utf-8 -*-
"""tick_ledger.py - tick items in docs/AURA_1210_LEDGER.md (and the midpoint) by a unique prefix. Usage: python tick_ledger.py "6b-1" "6b-2" ...
Run from the game root. A tick is `- [ ] <prefix>` -> `- [x] <prefix>`; prints what changed. Mirrors the ledger to _out/v1210 and the UE grafts dir."""
import io, os, re, shutil, sys

GAME = os.getcwd()
LED = os.path.join(GAME, "docs", "AURA_1210_LEDGER.md")
UE = r"D:\DPS Unreal Engine Projects\Riders Of The Nine Planes\RidersOfThe9Planes\Saved\.Aura\grafts\v1210"


def tick(path, prefixes):
    s = io.open(path, encoding="utf-8", newline="").read()
    hit = []
    for p in prefixes:
        pat = re.compile(r"^(- \[) (\] " + re.escape(p) + r"\b)", flags=re.M)
        s, n = pat.subn(r"\1x\2", s)
        if n:
            hit.append(p)
    io.open(path, "w", encoding="utf-8", newline="").write(s)
    total = len(re.findall(r"^- \[x\]", s, flags=re.M)); left = len(re.findall(r"^- \[ \]", s, flags=re.M))
    return hit, total, left


if __name__ == "__main__":
    pre = sys.argv[1:]
    hit, total, left = tick(LED, pre)
    for d in (os.path.join(GAME, "_out", "v1210"), UE):
        try:
            os.makedirs(d, exist_ok=True); shutil.copyfile(LED, os.path.join(d, "AURA_1210_LEDGER.md"))
        except OSError:
            pass
    print(f"ledger: ticked {hit} -> {total} done / {left} open ({100 * total // max(1, total + left)}%)")
    miss = [p for p in pre if p not in hit]
    if miss:
        print("NOT FOUND (already ticked or no such prefix):", miss)
