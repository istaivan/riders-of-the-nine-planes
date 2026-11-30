#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/models_ingest.py - V1207_MODELS. The manifest the monster stage reads.

    python tools/models_ingest.py            # scan, validate, write live/polyasset/models/models.json
    python tools/models_ingest.py --inbox    # also take _out/models_inbox/<id>.glb into live/polyasset/models/

A model is a .glb (glTF-Binary) named <stage id>.glb in live/polyasset/models/.
The stage id is the id monsterstage.plan() lists (oculant, maulwyrm, ogre, wolf,
goblins, ...). This script checks the GLB header, counts its triangles and its
embedded textures, looks the id up in SPECS for its height in men, and writes
the manifest. An id with a row in the manifest has a body on the field; an id
without one keeps 12.06's lit volume and is listed by tools/models_plan.py.

HOBBLE RULE (any model, no Fable credits): drop a conforming <id>.glb in
_out/models_inbox/ and run this with --inbox. Nothing else is needed; the
stage picks it up at the next field. See tools/models_plan.py for how to get a
.glb without Aura's generator (UE5 glTF export, Blender, any GLB source).
"""
import os, sys, json, struct, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.path.join(ROOT, 'live', 'polyasset', 'models')
INBOX = os.path.join(ROOT, '_out', 'models_inbox')
MANIFEST = os.path.join(MODELS, 'models.json')

# height in MEN (the field's manH), who made it, and the UE5 asset it came from.
# V1208_SCALE - heights are live/src/scaledoctrine.js (EDGE_TALL / KIND_TALL); Edge Beasts mediated to 2-4.5 fortress walls
SPECS = {
    'oculant':    {'height': 6.0, 'name': 'the Oculant Tyrant'},
    'maulwyrm':   {'height': 7.0, 'name': 'the Maulwyrm'},
    'hoarlevian': {'height': 7.5, 'name': 'the Hoar-Leviathan'},
    'pyrelisk':   {'height': 5.5, 'name': 'the Pyrelisk'},
    'graveregal': {'height': 6.0, 'name': 'the Grave-Regal'},
    'uncolossus': {'height': 8.4, 'name': 'the Un-Colossus'},
    'wolf':       {'height': 1.15, 'name': 'a dire wolf'},
    # V1209_MOUNT_BODY - the mount kit; height = the back a rider sits on, in men (the scene's h is the shoulder)
    'mount-horse':     {'height': 1.6, 'name': 'a courser (mount kit: horse)'},
    'mount-winged':    {'height': 1.7, 'name': 'a winged mount (mount kit: winged)'},
    'mount-drake':     {'height': 1.5, 'name': 'a saddled drake (mount kit: drake)'},
    'mount-beast':     {'height': 1.8, 'name': 'a great beast (mount kit: beast)'},
    'mount-construct': {'height': 1.9, 'name': 'a clockwork dray (mount kit: construct)'},
    'mount-eldritch':  {'height': 1.7, 'name': 'an eldritch steed (mount kit: eldritch)'},
    'ogre':       {'height': 2.8, 'name': 'an ogre'},
    'construct':  {'height': 2.6, 'name': 'a construct'},
    'jelly':      {'height': 1.3, 'name': 'a jelly'},
    'vine':       {'height': 2.2, 'name': 'a vine horror'},
    'wraith':     {'height': 1.9, 'name': 'a wraith'},
    'wisp':       {'height': 0.9, 'name': 'a wisp'},
    'beast':      {'height': 1.6, 'name': 'a beast'},
    'gnoll':      {'height': 1.6, 'name': 'a gnoll'},
    'bugbear':    {'height': 1.8, 'name': 'a bugbear'},
    'troglodyte': {'height': 1.5, 'name': 'a troglodyte'},
    'beastman':   {'height': 1.7, 'name': 'a beastman'},
    'lizard':     {'height': 1.5, 'name': 'a lizardfolk'},
    'hobgoblin':  {'height': 1.6, 'name': 'a hobgoblin'},
    'boggart':    {'height': 1.1, 'name': 'a boggart'},
    'goblin':     {'height': 1.05, 'name': 'a goblin'},
    'cinder':     {'height': 1.4, 'name': 'a cinderling'},
    'rime':       {'height': 1.4, 'name': 'a rimeling'},
    'gloam':      {'height': 1.5, 'name': 'a gloamkin'},
    'sky':        {'height': 1.6, 'name': 'a skyreaver'},
    'clerk':      {'height': 1.6, 'name': 'a clerk of the Bureau'},
    # V1210_CIVIL - civil buildings, heights in men (a fortress wall is ~2-4.5; a windmill may top a curtain, a shrine post is two men)
    'civil-windmill':  {'height': 7.0, 'name': 'an essence windmill'},
    'civil-farmhouse': {'height': 4.5, 'name': 'a Reach farmhouse'},
    'civil-watermill': {'height': 5.0, 'name': 'a leat watermill'},
    'civil-shrine':    {'height': 2.0, 'name': 'a wayside writ-shrine'},
    'civil-granary':   {'height': 4.0, 'name': 'a stilt granary'},
    'civil-townring':  {'height': 4.0, 'name': 'a town ring of nine stones'},
    # V1210_CORES - troop kit + gesture cores, heights in men (a core is a pose of a body PLAN, not a creature)
    'troop-foot': {'height': 1.8, 'name': 'a footman (troop kit, tintable)'},
    'troop-bow': {'height': 1.8, 'name': 'an archer (troop kit, tintable)'},
    'troop-horse': {'height': 1.6, 'name': 'a seated rider (troop kit; sits any mount-kit back)'},
    'core-human-walk': {'height': 1.8, 'name': 'gesture core: human walk'},
    'core-human-charge': {'height': 1.8, 'name': 'gesture core: human charge'},
    'core-human-sword': {'height': 1.8, 'name': 'gesture core: human sword swing'},
    'core-human-poleaxe': {'height': 2.2, 'name': 'gesture core: human poleaxe swing'},
    'core-human-throw': {'height': 1.9, 'name': 'gesture core: human spear throw'},
    'core-human-bow': {'height': 1.8, 'name': 'gesture core: human bow draw'},
    'core-human-brace': {'height': 1.6, 'name': 'gesture core: human shield brace'},
    'core-human-fall': {'height': 1.8, 'name': 'gesture core: human fall'},
    'core-brute-stomp': {'height': 2.6, 'name': 'gesture core: brute stomp'},
    'core-brute-slam': {'height': 3.0, 'name': 'gesture core: brute club slam'},
    'core-slight-throw': {'height': 1.1, 'name': 'gesture core: slight dart throw'},
    'core-slight-scurry': {'height': 1.2, 'name': 'gesture core: slight scurry'},
    'core-bestial-lunge': {'height': 2.0, 'name': 'gesture core: bestial lunge'},
    'core-quad-crouch': {'height': 1.6, 'name': 'gesture core: quadruped crouch'},
    'core-quad-pounce': {'height': 2.2, 'name': 'gesture core: quadruped pounce'},
    'core-serpent-coil': {'height': 2.4, 'name': 'gesture core: serpent coil'},
    'core-serpent-strike': {'height': 4.0, 'name': 'gesture core: serpent strike'},
    'core-winged-dive': {'height': 2.4, 'name': 'gesture core: winged dive'},
    'core-blob-surge': {'height': 2.0, 'name': 'gesture core: amorphous surge'},
    'core-colossus-lean': {'height': 4.5, 'name': 'gesture core: colossal biped lean'},
}

def glb_info(path):
    with open(path, 'rb') as f: data = f.read()
    if len(data) < 20 or data[:4] != b'glTF': return None
    ver, length = struct.unpack_from('<II', data, 4)
    off, js, bin_len = 12, None, 0
    while off + 8 <= min(length, len(data)):
        cl, ct = struct.unpack_from('<II', data, off)
        body = data[off + 8: off + 8 + cl]
        if ct == 0x4E4F534A: js = json.loads(body.decode('utf-8', 'replace'))
        elif ct == 0x004E4942: bin_len = cl
        off += 8 + cl
    if not js: return None
    tris = 0
    for m in js.get('meshes', []):
        for p in m.get('primitives', []):
            if 'indices' in p: tris += js['accessors'][p['indices']]['count'] // 3
            elif 'POSITION' in p.get('attributes', {}): tris += js['accessors'][p['attributes']['POSITION']]['count'] // 3
    return {'version': ver, 'bytes': len(data), 'bin': bin_len, 'triangles': tris, 'images': len(js.get('images', [])),
            'meshes': len(js.get('meshes', [])), 'textured': any('baseColorTexture' in (m.get('pbrMetallicRoughness') or {}) for m in js.get('materials', []))}

def main():
    os.makedirs(MODELS, exist_ok=True)
    taken = []
    if '--inbox' in sys.argv and os.path.isdir(INBOX):
        for fn in sorted(os.listdir(INBOX)):
            if not fn.lower().endswith('.glb'): continue
            src = os.path.join(INBOX, fn)
            if glb_info(src) is None: print(f'  ! {fn}: not a GLB, left in the inbox'); continue
            dst = os.path.join(MODELS, fn.lower())
            with open(src, 'rb') as a, open(dst, 'wb') as b: b.write(a.read())
            taken.append(fn.lower()); print(f'  + {fn} -> live/polyasset/models/')
    old = {}
    if os.path.isfile(MANIFEST):
        try: old = json.load(open(MANIFEST, encoding='utf-8')).get('models', {})
        except Exception: old = {}
    models = {}
    for fn in sorted(os.listdir(MODELS)):
        if not fn.lower().endswith('.glb'): continue
        mid = os.path.splitext(fn)[0].lower()
        info = glb_info(os.path.join(MODELS, fn))
        if not info: print(f'  ! {fn}: bad GLB, skipped'); continue
        spec = SPECS.get(mid, {})
        prev = old.get(mid, {})
        models[mid] = {'file': fn, 'height': spec.get('height', 1.6), 'name': spec.get('name', mid), 'bytes': info['bytes'],
                       'triangles': info['triangles'], 'textured': info['textured'],
                       'by': prev.get('by') or ('Aura (Fable 5.1), Tripo -> UE5 -> glTF' if mid in ('oculant','maulwyrm','hoarlevian','pyrelisk','graveregal','uncolossus') else 'ingest'),
                       'when': prev.get('when') or time.strftime('%Y-%m-%d')}
        if fn.lower() in taken: models[mid]['by'] = 'hobble inbox'; models[mid]['when'] = time.strftime('%Y-%m-%d')
    out = {'mark': 'V1207_MODELS', 'written': time.strftime('%Y-%m-%d %H:%M'), 'dir': './polyasset/models/', 'models': models}
    open(MANIFEST, 'w', encoding='utf-8', newline='\n').write(json.dumps(out, indent=1) + '\n')
    print(f'models.json: {len(models)} bodies -> {", ".join(sorted(models)) or "(none)"}')
    return 0

if __name__ == '__main__':
    sys.exit(main())
