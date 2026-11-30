#!/usr/bin/env python3
"""tools/mountcards_audit.py - V1209_MOUNT_CARDS audit: what picture does each of the 96 mounts actually show?

For every MOUNTS row (live/src/data.js) resolve the art the way game.mountArt() does on the desktop build:
  steam-extra/manifest.json mounts[id]  ->  row.portrait  ->  (12.09) the painted card:mount:<id>  ->  AURA_MOUNT family plate
and classify the file it lands on:
  beast  - a drawn creature (many colours, low flat share)
  shield - a heraldic plate: one or two flat fields, a glyph (flat share >= FLAT); UNIQUE per mount but shows no beast, which is
           what Douglas saw: "redundant images that don't relate to their text description"
  card   - the 12.09 runtime-painted class-silhouette card (no file; the game paints it)
  plate  - a shared AURA_MOUNT family plate (pre-12.09 only; the card now sits in front of it)
Writes _out/MOUNTCARDS_AUDIT.md and prints the tallies. --json prints the rows. Exit 1 when any mount would still show a shared plate.
"""
import io, json, os, re, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = os.path.join(ROOT, 'live')
FLAT = 0.55          # share of pixels within the two dominant colour bins -> a heraldic plate, not a creature
BINS = 24            # colour quantisation per channel


def mounts():
    src = io.open(os.path.join(LIVE, 'src', 'data.js'), encoding='utf-8', errors='replace').read()
    m = re.search(r'export const MOUNTS = \[(.*?)\n\];', src, flags=re.S)
    rows = []
    # a row is `{ id: '...', name: '...', ... blurb: '...' },` - split on the id markers, not on braces
    starts = [x.start() for x in re.finditer(r"\{\s*id:\s*'[a-z0-9_-]+',", m.group(1))]
    body = m.group(1)
    for i, s in enumerate(starts):
        chunk = body[s:starts[i + 1] if i + 1 < len(starts) else len(body)]
        mid = re.search(r"id:\s*'([a-z0-9_-]+)'", chunk).group(1)
        nm = re.search(r"name:\s*'([^']*)'", chunk)
        p = re.search(r"portrait:\s*'([^']*)'", chunk)
        bl = re.search(r"blurb:\s*'((?:[^'\\]|\\.)*)'", chunk)
        rows.append({'id': mid, 'name': nm.group(1) if nm else mid, 'portrait': p.group(1) if p else None,
                     'blurb': bl.group(1) if bl else ''})
    return rows


def flat_share(path):
    try:
        from PIL import Image
    except ImportError:
        return None
    try:
        im = Image.open(path).convert('RGBA').resize((64, 64))
    except Exception:
        return None
    c = Counter()
    n = 0
    for r, g, b, a in im.getdata():
        if a < 32:
            continue
        c[(r * BINS // 256, g * BINS // 256, b * BINS // 256)] += 1
        n += 1
    if not n:
        return 1.0
    top = sum(v for _, v in c.most_common(2))
    return top / n


def main():
    extra = {}
    mj = os.path.join(LIVE, 'steam-extra', 'manifest.json')
    if os.path.isfile(mj):
        extra = json.load(io.open(mj, encoding='utf-8')).get('mounts', {})
    rows = mounts()
    out = []
    for r in rows:
        path, source = None, None
        if r['id'] in extra:
            path, source = extra[r['id']], 'steam-extra'
        elif r['portrait'] and 'assets/gen/aura-mount-' in r['portrait']:
            path, source = None, None   # V1209: a family plate named as a portrait is not bespoke - the card draws it
        elif r['portrait']:
            path, source = r['portrait'], 'portrait'
        if path:
            fp = os.path.join(LIVE, path.replace('/', os.sep))
            if not os.path.isfile(fp):
                kind, flat = 'missing', None
            else:
                flat = flat_share(fp)
                kind = 'unknown' if flat is None else ('shield' if flat >= FLAT else 'beast')
        else:
            kind, flat, source, path = 'card', None, 'mountcards', 'card:mount:' + r['id']
        out.append({**r, 'source': source, 'path': path, 'kind': kind, 'flat': None if flat is None else round(flat, 2)})
    # DUPLICATES: two mounts landing on byte-identical files (the 'same image as another pane' Douglas saw)
    import hashlib
    by_hash = {}
    for x in out:
        if x['path'] and not x['path'].startswith('card:'):
            fp = os.path.join(LIVE, x['path'].replace('/', os.sep))
            if os.path.isfile(fp):
                by_hash.setdefault(hashlib.md5(open(fp, 'rb').read()).hexdigest(), []).append(x['id'])
    dups = {k: v for k, v in by_hash.items() if len(v) > 1}
    for x in out:
        x['dup'] = next((v for v in dups.values() if x['id'] in v), None)
        if x['dup']:
            x['kind'] = 'DUP-' + x['kind']
    # WRONG CREATURE: a non-horse class whose file is a horse portrait (the horse webps are the 16 bespoke ones whose row is horse-class)
    cls_rules = class_rules()
    for x in out:
        x['cls'] = class_of(x, cls_rules)
    horse_files = {x['path'] for x in out if x['cls'] == 'horse' and x['source'] in ('portrait', 'steam-extra')}
    for x in out:
        x['wrong'] = bool(x['cls'] != 'horse' and x['path'] in horse_files)
        if x['wrong']:
            x['kind'] = 'WRONG-' + x['kind']
    tally = Counter(x['kind'] for x in out)
    lines = ['# MOUNTCARDS_AUDIT - what each of the 96 mounts shows (tools/mountcards_audit.py, V1209_MOUNT_CARDS)', '',
             f"{len(out)} mounts: " + ', '.join(f'{k} {v}' for k, v in sorted(tally.items())) + '.',
             f"A 'shield' is a unique heraldic plate (flat share >= {FLAT}) that depicts no creature - the pictures Douglas flagged.",
             "A 'card' is painted at runtime by live/src/mountcards.js from the mount's silhouette class, colour, glyph and name.", '',
             '| id | name | class | source | kind | flat | file |', '|---|---|---|---|---|---|---|']
    for x in out:
        lines.append(f"| {x['id']} | {x['name']} | {x['cls']} | {x['source']} | {x['kind']} | {'' if x['flat'] is None else x['flat']} | {x['path']}{(' (shared with ' + ' '.join(i for i in x['dup'] if i != x['id']) + ')') if x['dup'] else ''} |")
    os.makedirs(os.path.join(ROOT, '_out'), exist_ok=True)
    io.open(os.path.join(ROOT, '_out', 'MOUNTCARDS_AUDIT.md'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    if '--json' in sys.argv:
        print(json.dumps(out, indent=1))
    print('mountcards audit: ' + ', '.join(f'{k} {v}' for k, v in sorted(tally.items())) + f" -> _out/MOUNTCARDS_AUDIT.md")
    shields = [x['id'] for x in out if 'shield' in x['kind']]
    print(f"  shields ({len(shields)}): {' '.join(shields)}")
    print(f"  duplicate files: {len(dups)} groups -> " + ('; '.join(' '.join(v) for v in dups.values()) or 'none'))
    wrong = [f"{x['id']}({x['cls']})" for x in out if x['wrong']]
    print(f"  wrong creature (non-horse class on a horse file): {len(wrong)} -> {' '.join(wrong) or 'none'}")
    return 1 if tally.get('plate') or tally.get('missing') or dups or wrong else 0


def class_rules():
    """The game's own arcscenes.js CLASS_RULES (first match wins, horse the floor) - never a drifting mirror."""
    aj = os.path.join(LIVE, 'src', 'arcscenes.js')
    src = io.open(aj, encoding='utf-8', errors='replace').read()
    m = re.search(r'const CLASS_RULES = \[(.*?)\n\];', src, flags=re.S)
    rules = []
    for cls, body, flags in re.findall(r"\['([a-z]+)',\s*/((?:[^/\\]|\\.)*)/([a-z]*)\]", m.group(1) if m else ''):
        if body != '.*':
            rules.append((cls, re.compile(body, re.I if 'i' in flags else 0)))
    return rules


def class_of(row, rules):
    text = row['id'] + ' ' + row['name']
    for cls, rx in rules:
        if rx.search(text):
            return cls
    return 'horse'


if __name__ == '__main__':
    sys.exit(main())
