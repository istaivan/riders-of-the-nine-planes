#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/models_plan.py - V1207_MODELS. THE HOBBLE LIST: what still has no body, and
exactly how any model - with or without Aura's Fable credits - finishes it.

    python tools/models_plan.py              # write _out/MODELS_TODO.md and print the summary
    python tools/models_plan.py --forts      # also list every fortification plan whose footprint is open

It reads monsterstage.js for the ids the stage casts (EDGE_IDS, NEST_IDS, the
KIND_ATTACK keys), reads live/polyasset/models/models.json for the bodies that
exist, and writes one card per missing id: the prompt (already in the game's
own words), the scale in metres, the exact calls for THREE routes:

  ROUTE A - Aura with Fable (any Aura session, high quality):
      generate_model_from_text(model_name='SM_<Id>', description=<prompt>, estimated_scale=<m>,
                               face_limit=<n>, pivot_position='Bottom', negative_prompt=<neg>)
      then in the UE editor's Python: tools/ue_export_glb.py (below) -> live/polyasset/models/<id>.glb
  ROUTE B - Aura with a lesser model / no generation credits:
      the same two calls; generation quality is the tool's, not the model's. If the
      generator is refused, fall to C.
  ROUTE C - no Aura at all (Grok, Claude Code, Codex, a human):
      make or source a .glb (Blender export; any CC0/own GLB; UE5 "Export > glTF" of an
      existing static mesh), name it <id>.glb, drop it in _out/models_inbox/, run
      python tools/models_ingest.py --inbox. The stage reads the manifest; nothing in
      live/src changes. Until then the id keeps 12.06's lit volume (never a blank).

Every card is independent. Do one, ingest, ship. The list shrinks; the game never waits.
"""
import os, sys, re, json, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'live', 'src')
MANIFEST = os.path.join(ROOT, 'live', 'polyasset', 'models', 'models.json')
OUT = os.path.join(ROOT, '_out', 'MODELS_TODO.md')

# Prompts in the game's register. scale = longest dimension, metres. faces = Tripo face limit.
PROMPTS = {
    'kobolds':    ('A small scaly kobold warrior, reptilian snout, rust-red hide, scrap-leather armour and a crude spear, crouched and wary. Dark fantasy, single creature, no base plate.', 1.1, 8000),
    'goblins':    ('A wiry goblin skirmisher, long ears and nose, mottled green skin, ragged hood, a sling and a sack of stones at the hip. Dark fantasy, single creature, no base plate.', 1.2, 8000),
    'boggarts':   ('A hunched boggart hexer, mud-brown wrinkled skin, oversized head, a necklace of teeth, one hand raised in a curse. Dark fantasy, single creature, no base plate.', 1.1, 8000),
    'gloamkin':   ('A gloamkin: a slender shadow-fey of dusk-grey skin, overlong limbs, a mantle of moth-wing tatters, eyes like two dim lamps. Dark fantasy, single creature, no base plate.', 1.6, 8000),
    'gnolls':     ('A gnoll raider: hyena-headed humanoid, spotted coarse fur, a toothed grin, hide armour and a notched axe, loping forward. Dark fantasy, single creature, no base plate.', 1.8, 10000),
    'bugbears':   ('A bugbear: a huge shaggy goblinoid with a bear-like muzzle and small eyes, matted brown fur, a spiked morningstar. Dark fantasy, single creature, no base plate.', 2.1, 10000),
    'beastmen':   ('A beastman of the wild: goat-horned, cloven-hoofed, matted fur and a man\'s torso, war-paint and a crude cleaver. Dark fantasy, single creature, no base plate.', 1.9, 10000),
    'hobgoblins': ('A hobgoblin legionary: tall disciplined goblinoid, orange-red skin, lamellar armour, a long spear and round shield. Dark fantasy, single creature, no base plate.', 1.8, 10000),
    'ogres':      ('A brutish ogre, three men tall, hunched with a massive belly, warty grey-green hide, small tusks, hide loincloth, a knotted tree-trunk club. Dark fantasy, single creature, no base plate.', 3.2, 14000),
    'lizardfolk': ('A lizardfolk hunter: upright crocodilian humanoid, mottled green-brown scales, a long tail, bone jewellery, a barbed javelin. Dark fantasy, single creature, no base plate.', 1.8, 10000),
    'troglodytes':('A troglodyte: a squat cave-lizard humanoid, pallid wet skin, a frilled crest, long claws, hunched low. Dark fantasy, single creature, no base plate.', 1.5, 8000),
    'skyreavers': ('A skyreaver: a lean winged raider with leathery bat-like wings folded, hooked talons, a wind-torn cloak, a curved blade. Dark fantasy, single creature, no base plate.', 2.0, 12000),
    'wolf':       ('A large dire wolf, lean and ragged, shaggy grey-black fur, scarred muzzle, bared fangs, hackles raised, low stalking stance. Realistic animal, single creature, no base plate.', 1.6, 12000),
    'ogre':       ('A brutish ogre, three men tall, hunched with a massive belly, warty grey-green hide, small tusks, hide loincloth, a knotted tree-trunk club. Dark fantasy, single creature, no base plate.', 3.2, 14000),
    'construct':  ('A hulking stone-and-iron construct golem, fitted masonry blocks with riveted iron bands, glowing rune-slots, oversized fists, a slit of blue light for a face. Dark fantasy, single creature, no base plate.', 3.5, 12000),
    'jelly':      ('A translucent gelatinous ooze, a quivering amber-green dome with half-dissolved bones and a rusted helmet inside, dripping pseudopods. Dark fantasy, single creature, no base plate.', 1.8, 8000),
    'vine':       ('A carnivorous vine horror: a knot of thorned creepers and bulbous seed-pods on a root mass, lashing tendrils raised, a central toothed pod, dark green with violet veins. Dark fantasy, single creature, no base plate.', 3.0, 12000),
    'wraith':     ('A spectral wraith: a tall hooded shroud of tattered grave-cloth floating with no legs, skeletal hands, a hollow hood with two cold-blue points of light, trailing frost-mist. Dark fantasy, single creature, no base plate.', 2.4, 8000),
    'wisp':       ('A will-o-wisp: a small floating orb of pale blue-green flame with a faint skull-like core and trailing motes of light. Dark fantasy, single creature, no base plate.', 0.6, 4000),
    'beast':      ('A wild boar-sized beast of the planes: heavy shoulders, bristled hide, tusks, four thick legs, head down to rush. Dark fantasy animal, single creature, no base plate.', 1.8, 10000),
    'gnoll':      ('A gnoll raider: hyena-headed humanoid, spotted coarse fur, hide armour and a notched axe, loping forward. Dark fantasy, single creature, no base plate.', 1.8, 10000),
    'bugbear':    ('A bugbear: a huge shaggy goblinoid with a bear-like muzzle, matted brown fur, a spiked morningstar. Dark fantasy, single creature, no base plate.', 2.1, 10000),
    'troglodyte': ('A troglodyte: a squat cave-lizard humanoid, pallid wet skin, a frilled crest, long claws. Dark fantasy, single creature, no base plate.', 1.5, 8000),
    'beastman':   ('A beastman: goat-horned, cloven-hoofed, matted fur and a man\'s torso, war-paint and a crude cleaver. Dark fantasy, single creature, no base plate.', 1.9, 10000),
    'lizard':     ('A lizardfolk hunter: upright crocodilian humanoid, mottled scales, a long tail, a barbed javelin. Dark fantasy, single creature, no base plate.', 1.8, 10000),
    'hobgoblin':  ('A hobgoblin legionary: tall disciplined goblinoid, orange-red skin, lamellar armour, a long spear. Dark fantasy, single creature, no base plate.', 1.8, 10000),
    'boggart':    ('A hunched boggart hexer, mud-brown wrinkled skin, oversized head, a necklace of teeth, one hand raised in a curse. Dark fantasy, single creature, no base plate.', 1.1, 8000),
    'goblin':     ('A wiry goblin skirmisher, mottled green skin, ragged hood, a sling. Dark fantasy, single creature, no base plate.', 1.2, 8000),
    'cinder':     ('A cinderling: a small elemental of black charcoal plates with embers burning in every crack, a hunched hot shape with glowing eyes. Dark fantasy, single creature, no base plate.', 1.4, 6000),
    'rime':       ('A rimeling: a small elemental of blue-white ice shards and frost, jagged and crystalline, cold mist at its feet. Dark fantasy, single creature, no base plate.', 1.4, 6000),
    'gloam':      ('A gloamkin: a slender shadow-fey of dusk-grey skin, overlong limbs, a mantle of moth-wing tatters, lamp-like eyes. Dark fantasy, single creature, no base plate.', 1.6, 8000),
    'sky':        ('A skyreaver: a lean winged raider with leathery wings folded, hooked talons, a wind-torn cloak. Dark fantasy, single creature, no base plate.', 2.0, 12000),
    'clerk':      ('A clerk of the Bureau: a gaunt grey-robed functionary with an iron ledger, ink-stained fingers, a brass seal on a chain, expressionless. Dark fantasy, single creature, no base plate.', 1.8, 8000),
}
NEG = 'text, base plate, pedestal, cartoon, cute, multiple creatures, low detail'

def stage_ids():
    s = open(os.path.join(SRC, 'monsterstage.js'), encoding='utf-8').read()
    def arr(name):
        m = re.search(name + r"\s*=\s*\[(.*?)\];", s, re.S); return re.findall(r"'([a-z]+)'", m.group(1)) if m else []
    edge, nest = arr('EDGE_IDS'), arr('NEST_IDS')
    m = re.search(r"const KIND_ATTACK = \{(.*?)\n\};", s, re.S)
    kinds = re.findall(r"^\s*([a-z]+):\s*\{", m.group(1), re.M) if m else []
    return [('edge', i) for i in edge] + [('nest', i) for i in nest] + [('creature', i) for i in kinds]

def main():
    have = {}
    if os.path.isfile(MANIFEST):
        try: have = json.load(open(MANIFEST, encoding='utf-8')).get('models', {})
        except Exception: pass
    ids = stage_ids()
    singular = {'kobolds': 'kobold', 'goblins': 'goblin', 'boggarts': 'boggart', 'gloamkin': 'gloam', 'gnolls': 'gnoll', 'bugbears': 'bugbear', 'beastmen': 'beastman',
                'hobgoblins': 'hobgoblin', 'ogres': 'ogre', 'lizardfolk': 'lizard', 'troglodytes': 'troglodyte', 'skyreavers': 'sky'}
    done, todo = [], []
    for kind, i in ids:
        if i in have or singular.get(i) in have: done.append(i)
        else: todo.append((kind, i))
    L = [f'# MODELS TODO - the hobble list ({time.strftime("%Y-%m-%d %H:%M")})', '',
         f'Bodies on the field: **{len(done)}** of {len(ids)} stage ids. Missing: **{len(todo)}**.', '',
         'Have: ' + ', '.join(sorted(done)), '',
         'Each card below is independent. Finish one, run `python tools/models_ingest.py --inbox`, ship. A nest people (plural id) may reuse its singular creature kind: `ogres` is served by `ogre.glb`.', '',
         '## UE5 export (Route A/B, after generate_model_from_text imported SM_<Id>)', '```python',
         'import unreal, os', "opts = unreal.GLTFExportOptions(); opts.set_editor_property('export_uniform_scale', 0.01); opts.set_editor_property('texture_image_format', unreal.GLTFTextureImageFormat.PNG)",
         "mesh = unreal.load_asset('/Game/AuraModelGen/SM_<Id>/SM_<Id>')",
         r"unreal.GLTFExporter.export_to_gltf(mesh, r'D:\DPS Phaser Projects\Rider Of The Nine Planes\live\polyasset\models\<id>.glb', opts, set())",
         '```', 'then `python tools/models_ingest.py`.', '']
    for kind, i in todo:
        p, m, faces = PROMPTS.get(i, (f'A {i} of the Nine Planes, dark fantasy battlefield creature, single creature, no base plate.', 1.6, 8000))
        L += [f'## `{i}` ({kind}) - no body yet', '',
              f'- **Route A/B (Aura):** `generate_model_from_text(model_name=\"SM_{i.capitalize()}\", description={json.dumps(p)}, estimated_scale={m}, face_limit={faces}, pivot_position=\"Bottom\", negative_prompt=\"{NEG}\")` then the UE5 export above as `{i}.glb`.',
              f'- **Route C (no Aura):** any GLB of this creature, longest side ~{m} m, feet at the origin, named `{i}.glb` -> `_out/models_inbox/` -> `python tools/models_ingest.py --inbox`.',
              f'- Until then the field draws 12.06\'s lit volume for `{i}`.', '']
    if '--forts' in sys.argv:
        L += ['## Fortification plans with an OPEN footprint (fortfoot falls back to the box)', '',
              'Run `node --import ./tools/register_hooks.mjs tools/v1207_harness.mjs` and read the census line; an open plan needs a closed CURTAIN (or BANK/KEEP) outline in fortcraft.js PARTS, or its DXF block.', '']
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
    print(f'bodies {len(done)}/{len(ids)}; missing {len(todo)}: {", ".join(i for _, i in todo)}')
    print(f'-> {os.path.relpath(OUT, ROOT)}')
    return 0

if __name__ == '__main__':
    sys.exit(main())
