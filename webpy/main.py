# Library glosses and monster-recall lines.
# V1251_LOCAL_PYTHON_RUNTIME — Loaded locally offline by pkg-python/pyodide_loader.js (zero network).
# JS twin: live/src/library.js.

CONCEPTS = {
    "momentum": "Speed is the only coin that buys a charge. Standing still doubles what you take.",
    "arcana": "Ember beats Verdure beats Rime beats Ember. Umbra and Aether oppose.",
    "gaits": "Even, burst, surge, grind: two mounts with the same ceiling ride differently.",
    "wards": "A stanchion yields only to a rider at or above the plane's ward threshold.",
    "code": "Six strictures. Sworn at a Guild Seat. Paid per plane, if kept.",
    "seal": "Nine stanchions through twenty-seven planes. The Nine hold the head of the nail.",
    "march": "Between planes, a country you must cross. The Unmaking eats it from the west.",
    "register": "The second stables are not for sale. They are entered against your name.",
    "mastery": "One feat per saddle. Earned on the ride. Keeps. Unknown saddles stay fogged.",
    "greatgame": "The lords and ladies run a campaign across all twenty-seven planes. You do not play it.",
    "vaults": "Greater rooms. A unique waiting in one. When it falls, a named fastening of the Kit.",
    "artifacts": "The First Rider left a slate. Every ordinance has a name. Once taken, not again this journey.",
    "wardens": "Bound to a stanchion. Braced until a charge at speed opens them. Wrath follows.",
    "atlas": "TAB. This plane large, and the descent beside it.",
    "party": "Up to three ride with you. Posted back at a Seat, they live. Bonds grow.",
    "traits": "Gravity, time, magic, morphic. A plane is a different set of laws.",
    "travel": "Stairs. Moongates. Ley-rifts. The portal is only the honest way down.",
    "plates": "? during a journey. Six plates: Ride, Cast, March, Seat, Kit, Glass.",
    "kit": "Eighteen above. Nine on the horse: plates, cloth, shoes, irons, seat. Farrier shoes to the plane.",
    "look": "l then a heading. L looks around. Fog hides far tiles until Keen, Seeking, or Farsight.",
    "fodder": "Appetite is per saddle. Some favourites take a Guild chain. One in 96 eats everything and stacks.",
    "larder": "Career-feed is per saddle. Harvest on its home plane, add its favourite, file at a Seat (F).",
    "saddle": "Nine Points on the horse. Five plates, cloth, shoeing, stirrups, seat. The farrier shoes to the plane.",
    "pomp": "Quality feed shows. Favourite fattens the glyph. Career mash tops it off — the cast comes out richer.",
    "farrier": "At a Seat the farrier stocks shoes and irons. The nails follow the plane you just left.",
    # v7.80 — the four systems of the Steam sitting. JS twin carries the long form.
    "coronation": "Crowned in front of everybody, then reign or ride to the Hall. A reign is kept: every season scores, and the heaviest house left may press against the Seat.",
    "vices": "A retainer is identified; keep him or send him back. A kept sinner spends your rations, coin or standing until the flasks find him. Halls carry a virtue and a vice with a tooth in every contract.",
    "setup": "Retainers with reason talk you up so a champion four rungs over you arrives. A sentient mount says so first, and carries you to the loyal: a rump-state.",
    "streets": "The gate posts its law and its price in standing. Wards beyond the last door turn you out. The watch remembers, and cools a step at a time.",
    # v12.51 — complete parity with live/src/library.js CONCEPTS (all 37 entries).
    "lattice": "The Reach is fifty-four regions and every plane six, all joined. A moongate, a ley rift, and a descent are the same jump: you know you are going through, not where. The Atlas is the map of that weave.",
    "jests": "The slate has a kitchen ordinance. The roads keep a second bestiary: walking tithes, hall fools, polite umbrellas, wandering tables. They are rare. The names are this road's.",
    "delve": "The First Rider walked a stair that is not a plane. The Surveyor keeps that dive in a second drawer: phials that unmake, writs that call the hall, sitting things that will not walk.",
    "arms": "A coat is a filing. The Stair takes sons, so halls take in a rider or a cadet and the shield has to hold the proof: a quarter, an inescutcheon of adoption, the old halving, a label, or a canton.",
    "fbk": "Ancient megaliths and stele carry living runic matrices encoded in binary FlipBooks (.fbk). Multi-frame looping illuminations pulse in the arcana of the plane.",
    "ilbm": "The canon score and visual illuminations cycle through interleaved Amiga bitmap registers (.ilbm), cycling palettes at hardware cadence without allocating new textures.",
    "polyasset": "A single unified asset pipeline spanning binary FlipBooks (.fbk), AutoCAD vectors (.dxf), Amiga raster palettes (.ilbm), and ZX Spectrum screens (.scr).",
    "polyitch": "Thirteen compiled guest languages (Rust, Zig, C99, D, Odin, Grain, Go, WAT) running in WebAssembly beside the JavaScript authority with zero drift.",
}

RECALL = {
    0: "Met, and found wanting.",
    1: "You have seen this one die.",
    2: "Its habits are known. It still bites.",
    3: "Catalogued. The Almanac would like a word.",
}


def concept_gloss(key):
    return CONCEPTS.get(str(key), "The Library has no entry under that heading yet.")


def recall_line(kills):
    k = int(kills or 0)
    if k <= 0:
        return "Unseen. The page is blank."
    if k == 1:
        return RECALL[0]
    if k < 4:
        return RECALL[1]
    if k < 10:
        return RECALL[2]
    return RECALL[3]


def shelf_count():
    return 3
