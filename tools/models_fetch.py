#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/models_fetch.py - V1207_MODELS. THE HOBBLE, FROM THIS FOLDER.

The game lives here, in D:\\DPS Phaser Projects\\Rider Of The Nine Planes. Its monster
bodies are plain .glb files in live/polyasset/models/. This tool gets a body into the
game WITHOUT the Unreal editor, from whatever a session has on hand:

    python tools/models_fetch.py --from-aura           # take every GLB Aura's generator left in the UE project's
                                                       #   Saved/AuraModelGen_Downloads/SM_<Name>/ (any *.glb there), named by ID_MAP
    python tools/models_fetch.py --glb <path> <id>      # take one GLB from anywhere (Blender export, a CC0 file, a download)
    python tools/models_fetch.py --list                 # what the stage wants, what it has (same as tools/models_plan.py)

Then: python tools/models_ingest.py   (writes the manifest; the field reads it)

WHY THIS EXISTS. Aura's generate_model_from_text() imports into the UE project and
leaves the downloaded file in <UE project>/Saved/AuraModelGen_Downloads/SM_<Name>/.
Ask for it with convert_to_fbx=False and that file is a .glb - exactly what the web
game reads. So the route for ANY model, with or without UE Python, is:
    generate (convert_to_fbx=False)  ->  this tool copies the .glb here  ->  ingest.
If a session only has an .fbx, the UE route (Content/Python/riders_export_glb.py in the
UE project) or any FBX->GLB converter turns it into a .glb for --glb.

The UE project is at UE_PROJECT below. It is a sibling on D:, not part of this game.
"""
import os, sys, glob, shutil, json, struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.path.join(ROOT, 'live', 'polyasset', 'models')
UE_PROJECT = r'D:\DPS Unreal Engine Projects\Riders Of The Nine Planes\RidersOfThe9Planes'
DOWNLOADS = os.path.join(UE_PROJECT, 'Saved', 'AuraModelGen_Downloads')

# generator asset name -> stage id. Add a row when you generate a new body.
ID_MAP = {
    'SM_Oculant_Tyrant': 'oculant', 'SM_Maulwyrm': 'maulwyrm', 'SM_Hoar_Leviathan': 'hoarlevian',
    'SM_Pyrelisk': 'pyrelisk', 'SM_Grave_Regal': 'graveregal', 'SM_Un_Colossus': 'uncolossus',
    'SM_Dire_Wolf': 'wolf', 'SM_Ogre': 'ogre', 'SM_Construct': 'construct', 'SM_Jelly': 'jelly',
    'SM_Vine_Horror': 'vine', 'SM_Wraith': 'wraith',
    'SM_Kobold': 'kobolds', 'SM_Goblin': 'goblin', 'SM_Boggart': 'boggart', 'SM_Gloamkin': 'gloam', 'SM_Gnoll': 'gnoll',
    'SM_Bugbear': 'bugbear', 'SM_Beastman': 'beastman', 'SM_Hobgoblin': 'hobgoblin', 'SM_Lizardfolk': 'lizard',
    'SM_Troglodyte': 'troglodyte', 'SM_Skyreaver': 'sky', 'SM_Wisp': 'wisp', 'SM_Beast': 'beast', 'SM_Cinderling': 'cinder',
    'SM_Rimeling': 'rime', 'SM_Clerk': 'clerk',
    # V1209_MOUNT_BODY - the mount kit, one body per silhouette class (arcscenes.CLASSES); per-mount bodies are SM_Mount_<Id>
    'SM_Mount_Horse': 'mount-horse', 'SM_Mount_Winged': 'mount-winged', 'SM_Mount_Drake': 'mount-drake',
    'SM_Mount_Beast': 'mount-beast', 'SM_Mount_Construct': 'mount-construct', 'SM_Mount_Eldritch': 'mount-eldritch',
    # V1208 - the short kind names Aura used in 12.08 (both spellings stay; the TODO cards use the long ones)
    'SM_Gloam': 'gloam', 'SM_Lizard': 'lizard', 'SM_Sky': 'sky', 'SM_Cinder': 'cinder', 'SM_Rime': 'rime', 'SM_Kobolds': 'kobolds',
    # V1210_CIVIL - the civil buildings (noncombatant scenery for the total-war field; see docs/AURA_CIVIL_BUILDINGS.md)
    'SM_Civil_EssenceWindmill': 'civil-windmill', 'SM_Civil_ReachFarmhouse': 'civil-farmhouse', 'SM_Civil_LeatWatermill': 'civil-watermill',
    'SM_Civil_WritShrine': 'civil-shrine', 'SM_Civil_StiltGranary': 'civil-granary', 'SM_Civil_TownRing': 'civil-townring',
    # V1210_CORES - the troop kit and the gesture cores (docs/AURA_GESTURE_CORES.md)
    'SM_Troop_Footman': 'troop-foot',
    'SM_Troop_Archer': 'troop-bow',
    'SM_Troop_Knight': 'troop-horse',
    'SM_Core_Human_Walk': 'core-human-walk',
    'SM_Core_Human_Charge': 'core-human-charge',
    'SM_Core_Human_SwordSwing': 'core-human-sword',
    'SM_Core_Human_PoleaxeSwing': 'core-human-poleaxe',
    'SM_Core_Human_SpearThrow': 'core-human-throw',
    'SM_Core_Human_BowDraw': 'core-human-bow',
    'SM_Core_Human_ShieldBrace': 'core-human-brace',
    'SM_Core_Human_Fall': 'core-human-fall',
    'SM_Core_Brute_Stomp': 'core-brute-stomp',
    'SM_Core_Brute_ClubSlam': 'core-brute-slam',
    'SM_Core_Slight_DartThrow': 'core-slight-throw',
    'SM_Core_Slight_Scurry': 'core-slight-scurry',
    'SM_Core_Bestial_Lunge': 'core-bestial-lunge',
    'SM_Core_Quad_Crouch': 'core-quad-crouch',
    'SM_Core_Quad_Pounce': 'core-quad-pounce',
    'SM_Core_Serpent_Coil': 'core-serpent-coil',
    'SM_Core_Serpent_Strike': 'core-serpent-strike',
    'SM_Core_Winged_Dive': 'core-winged-dive',
    'SM_Core_Blob_Surge': 'core-blob-surge',
    'SM_Core_Colossus_Lean': 'core-colossus-lean',
}

def is_glb(p):
    try:
        with open(p, 'rb') as f: return f.read(4) == b'glTF'
    except Exception: return False

def take(src, mid):
    if not is_glb(src): print(f'  ! {src}: not a GLB (glTF-Binary). An .fbx needs the UE exporter or a converter first.'); return False
    os.makedirs(MODELS, exist_ok=True)
    dst = os.path.join(MODELS, f'{mid}.glb')
    shutil.copyfile(src, dst)
    print(f'  + {mid}.glb  <- {src}  ({os.path.getsize(dst):,} bytes)')
    return True

def main():
    a = sys.argv[1:]
    if not a or '--list' in a:
        os.system(f'"{sys.executable}" "{os.path.join(ROOT, "tools", "models_plan.py")}"'); return 0
    n = 0
    if '--from-aura' in a:
        if not os.path.isdir(DOWNLOADS): print(f'no downloads folder at {DOWNLOADS}'); return 1
        for d in sorted(glob.glob(os.path.join(DOWNLOADS, 'SM_*'))):
            name = os.path.basename(d); mid = ID_MAP.get(name)
            if not mid and name.startswith('SM_Mount_'): mid = 'mount-' + name[len('SM_Mount_'):].lower().replace('_', '')   # V1209_MOUNT_FALLBACK - any SM_Mount_<Id> lands as 'mount-<id>'
            if not mid: print(f'  ? {name}: not in ID_MAP (add a row)'); continue
            glbs = glob.glob(os.path.join(d, '*.glb'))
            if not glbs:
                have = [os.path.basename(x) for x in glob.glob(os.path.join(d, '*'))]
                print(f'  - {name} -> {mid}: no .glb in the download ({", ".join(have)}); generate with convert_to_fbx=False, or export from UE'); continue
            if take(glbs[0], mid): n += 1
    if '--glb' in a:
        i = a.index('--glb')
        if i + 2 >= len(a) + 0 and len(a) < i + 3: print('--glb <path> <id>'); return 2
        if take(a[i + 1], a[i + 2]): n += 1
    print(f'{n} body(ies) taken. Now: python tools/models_ingest.py')
    return 0

if __name__ == '__main__':
    sys.exit(main())
