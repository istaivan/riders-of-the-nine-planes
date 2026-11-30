"""tools/forts_ingest.py - V1208_FORT_MODELS. Copy the Fable fort-kit GLBs from Aura's download folder into live/polyasset/forts/ and
write forts.json: { mark, parts: { "<material>-<part>": { file, bytes, tall } } }. `tall` is the part's height in FORTRESS WALLS (the
doctrine's unit), read from live/src/scaledoctrine.js bands: course 1.0 (a course IS the wall), tower 1.35 (paintCircuits' tower), gate 1.3,
keep 1.8 (inside keep 1.4-1.9). Additive: an existing forts.json row is kept unless the GLB changed size.
    python tools/forts_ingest.py            # from <UE>/Saved/AuraModelGen_Downloads/SM_Fort_<Material>_<Part>/*.glb
"""
import json, os, re, shutil, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r'D:\DPS Unreal Engine Projects\Riders Of The Nine Planes\RidersOfThe9Planes\Saved\AuraModelGen_Downloads'
DST = os.path.join(ROOT, 'live', 'polyasset', 'forts')
MANIFEST = os.path.join(DST, 'forts.json')
MARK = 'V1208_FORT_MODELS'
# heights in fortress walls (scaledoctrine bands: curtain .5-1.0, tower 1.0-1.6, gate 1.0-1.5, keep 1.4-1.9)
TALL = {'course': 1.0, 'tower': 1.35, 'gate': 1.3, 'keep': 1.8, 'bank': 0.6}
# how wide a course sprite may be relative to its height (a course is long)
WIDTH_CAP = {'course': 6.0, 'gate': 2.4, 'tower': 1.4, 'keep': 2.2, 'bank': 6.0}

def main():
    os.makedirs(DST, exist_ok=True)
    man = {'mark': MARK, 'unit': 'fortress walls (scaledoctrine FORTRESS_WALL)', 'parts': {}}
    if os.path.exists(MANIFEST):
        try: man = json.load(open(MANIFEST, encoding='utf-8')); man.setdefault('parts', {}); man['mark'] = MARK
        except Exception: pass
    n = 0
    for d in sorted(os.listdir(SRC)) if os.path.isdir(SRC) else []:
        m = re.match(r'^SM_Fort_([A-Za-z]+)_([A-Za-z]+)$', d)
        if not m: continue
        mat, part = m.group(1).lower(), m.group(2).lower()
        if part not in TALL: print('WARN unknown part', d); continue
        glbs = [f for f in os.listdir(os.path.join(SRC, d)) if f.lower().endswith('.glb')]
        if not glbs: print('WARN no glb in', d); continue
        src = os.path.join(SRC, d, glbs[0])
        key = f'{mat}-{part}'
        fn = f'{key}.glb'
        dst = os.path.join(DST, fn)
        size = os.path.getsize(src)
        row = man['parts'].get(key)
        if not row or row.get('bytes') != size or not os.path.exists(dst):
            shutil.copy2(src, dst); n += 1
        man['parts'][key] = {'file': fn, 'bytes': size, 'material': mat, 'part': part, 'tall': TALL[part], 'widthCap': WIDTH_CAP[part], 'due': 'Aura AI Fable 5.1'}
    man['count'] = len(man['parts'])
    json.dump(man, open(MANIFEST, 'w', encoding='utf-8'), indent=1)
    mats = sorted({r['material'] for r in man['parts'].values()})
    print(f'forts.json: {len(man["parts"])} parts, {n} copied; materials: {", ".join(mats)}')
    for mat in mats:
        have = sorted(r['part'] for r in man['parts'].values() if r['material'] == mat)
        print(f'  {mat:<8} {" ".join(have)}')

if __name__ == '__main__':
    main()
