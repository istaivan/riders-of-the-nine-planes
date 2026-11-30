#!/usr/bin/env python3
"""
gen_job_plates.py — v11.08: the school plates, repainted, a woman and a man.

Douglas, 2026-10-18 ("should the 17 ring portraits be repainted?" — "yes").

WHY. v11.02 looked at every person plate and found 17 of the 26 school plates
were not faces: gen_rider_art.draw_job_bust builds every feature from stacks
of faint concentric `_soft_ellipse` rings, and at plate size the rings show
as rings. The other 9 are painted men, so a woman in any school had no plate.

WHAT THIS DOES. Each plate is composed from the game's own SNES-register base
faces (`portrait-base-s{set}-f{face}.png`, the faces the 72 drawn panels are
promoted from, which read as people): the base of the right sex (set 0 men,
set 1 women), the face chosen per job by a stable hash so two schools rarely
share one, the job's trade emblem (`trade-<slug>.png`, the icon the party
pane already shows) as a badge, and a frame in the job's own hue. No base is
altered; every output is a new file:

    aura-retinue-<slug>-m.png   for the 17 schools whose plate is not a face
    aura-retinue-<slug>-f.png   for all 26 schools

KEEP-FOREVER: an output that already exists is not overwritten.
A plate is not handed out until somebody has LOOKED at it and tagged it in
visage.js PLATE_SEX (the playbook rule; a filename is not a sex).

    python tools/gen_job_plates.py
"""
import os, sys, hashlib
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
GEN = os.path.join(HERE, '..', 'assets', 'gen')

# (school slug as in the plate's file name, trade emblem slug, frame hue as RGB)
RING = [
    ('retainer', 'retainer', (150, 120, 80)), ('veteranretainer', 'veteranretainer', (160, 110, 70)),
    ('guard', 'guard', (90, 120, 160)), ('lancer', 'lancer', (170, 70, 60)),
    ('spear', 'spear', (150, 100, 60)), ('bill', 'bill', (130, 110, 70)),
    ('sling', 'sling', (140, 130, 80)), ('arbalest', 'arbalest', (120, 120, 100)),
    ('sap', 'sap', (120, 100, 80)), ('serjeant', 'serjeant', (180, 80, 60)),
    ('thief', 'thief', (110, 80, 140)), ('bard', 'bard', (170, 90, 160)),
    ('household', 'household', (150, 130, 90)),
    ('oarsman', None, (70, 120, 160)), ('bosun', None, (60, 110, 150)),
    ('navigator', None, (60, 100, 150)), ('shipmaster', None, (190, 160, 80)),
]
PAINTED_MEN = [
    ('chirurgeon', 'healer', (170, 150, 110)), ('farrier', 'smith', (140, 110, 90)),
    ('lamplighter', 'seeker', (200, 160, 80)), ('pikeman', 'bulwark', (110, 110, 120)),
    ('herald', 'officer', (180, 160, 90)), ('hedgemage', 'magus', (150, 100, 190)),
    ('clerk', 'bureau', (130, 120, 100)), ('scout', 'scout', (90, 130, 80)),
    ('ostler', 'beastward', (140, 110, 70)),
]


def face_for(slug, sex):
    """A stable base face per school and sex: set 0 men, set 1 women, faces 0..5."""
    h = int(hashlib.sha1(f'{slug}:{sex}'.encode()).hexdigest(), 16)
    return os.path.join(GEN, f"portrait-base-s{0 if sex == 'm' else 1}-f{h % 6}.png")


def anchor_badge(size, ink):
    """The naval schools have no trade emblem: an anchor, drawn plainly."""
    b = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(b)
    c = size // 2
    w = max(2, size // 10)
    d.line([(c, size * 0.18), (c, size * 0.82)], fill=ink, width=w)
    d.line([(c - size * 0.22, size * 0.32), (c + size * 0.22, size * 0.32)], fill=ink, width=w)
    d.arc([size * 0.2, size * 0.45, size * 0.8, size * 0.88], 0, 180, fill=ink, width=w)
    d.ellipse([c - w * 1.6, size * 0.08, c + w * 1.6, size * 0.08 + w * 3.2], outline=ink, width=w)
    return b


def plate(slug, trade, hue, sex):
    base = Image.open(face_for(slug, sex)).convert('RGBA')
    W, H = base.size
    out = base.copy()
    d = ImageDraw.Draw(out)
    # the school's frame over the base's iron one
    d.rectangle([0, 0, W - 1, H - 1], outline=hue + (255,), width=5)
    d.rectangle([6, 6, W - 7, H - 7], outline=(12, 12, 16, 230), width=1)
    # the badge: a dark roundel in the lower right with the school's emblem
    bs = 64
    bx, by = W - bs - 10, H - bs - 10
    d.ellipse([bx - 4, by - 4, bx + bs + 4, by + bs + 4], fill=(14, 14, 20, 235), outline=hue + (255,), width=3)
    if trade and os.path.isfile(os.path.join(GEN, f'trade-{trade}.png')):
        em = Image.open(os.path.join(GEN, f'trade-{trade}.png')).convert('RGBA').resize((bs - 8, bs - 8), Image.NEAREST)
    else:
        em = anchor_badge(bs - 8, (225, 235, 245, 255))
    out.alpha_composite(em, (bx + 4, by + 4))
    return out


def main():
    made, kept = 0, 0
    jobs = [(s, t, h, 'm') for s, t, h in RING] + [(s, t, h, 'f') for s, t, h in RING + PAINTED_MEN]
    for slug, trade, hue, sex in jobs:
        name = f'aura-retinue-{slug}-{sex}.png'
        dst = os.path.join(GEN, name)
        if os.path.exists(dst):
            kept += 1
            continue
        plate(slug, trade, hue, sex).save(dst)
        made += 1
        print('  ' + name)
    print(f'job plates: {made} painted, {kept} already there (kept)')


if __name__ == '__main__':
    sys.exit(main())
