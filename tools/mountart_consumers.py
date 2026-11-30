#!/usr/bin/env python3
"""tools/mountart_consumers.py - V1209_MOUNT_CARDS: every place the game turns a mount into a picture.
Lists (a) the six MOUNTS rows whose `portrait` is a shared AURA_MOUNT family plate, (b) every mountArt() call site,
(c) any code that builds a mount image path on its own (which would bypass the card). Exit 1 on (c)."""
import glob, io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'live', 'src')


def main():
    d = io.open(os.path.join(SRC, 'data.js'), encoding='utf-8', errors='replace').read().split('\n')
    print('--- MOUNTS rows whose portrait is a family plate ---')
    for n, l in enumerate(d, 1):
        if re.search(r"portrait:\s*'assets/gen/aura-mount-", l):
            i = n - 1
            while "id: '" not in d[i]:
                i -= 1
            print(f"  {d[i].strip()[:70]}  ->  {l.strip()}")
    print('--- mountArt() call sites ---')
    bypass = []
    for f in sorted(glob.glob(os.path.join(SRC, '*.js'))):
        base = os.path.basename(f)
        for n, l in enumerate(io.open(f, encoding='utf-8', errors='replace').read().split('\n'), 1):
            if 'mountArt(' in l and 'mountArt(m) {' not in l:
                print(f"  {base}:{n}: {l.strip()[:120]}")
            if base != 'data.js' and re.search(r"assets/mount-|aura-mount-|AURA_MOUNT\[", l) and 'mountArt(m) {' not in l:
                bypass.append(f"  {base}:{n}: {l.strip()[:120]}")
    print('--- code building a mount image path outside mountArt (bypasses the card) ---')
    print('\n'.join(bypass) if bypass else '  none')
    return 1 if [b for b in bypass if 'mountSubtypeOf' not in b and 'const aura' not in b] else 0


if __name__ == '__main__':
    sys.exit(main())
