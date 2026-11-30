// ============================================================================
// THE LIBRARY — a side stub off the splash deck.
//
// Concepts, monster recall, and the current slate of houses. Data already
// exists elsewhere; this is a reader. Local offline Python (V1251_LOCAL_PYTHON_RUNTIME)
// supplies glosses from bundled main.py; otherwise the tables below answer.
// ============================================================================

import { ENEMIES, ARCANA, SPELLS } from './data.js';
import { lore } from './polyglot.js';
import { persistGet, persistSet, persistRemove } from './persist.js';
import '../polyasset/fbk.js';

export const CONCEPTS = [ // V1181_FARTHER_SAY
  { id: 'momentum', name: 'Momentum',
    body: 'Speed is the only coin that buys a charge. Keep a heading to build it. Cast and you spend it all. Standing still doubles what you take.' },
  { id: 'arcana', name: 'The Arcana Triangle',
    body: 'Ember beats Verdure beats Rime beats Ember. Umbra and Aether stand outside that ring, in mutual opposition. A farther ring keeps its own fights: Brine beats Silt beats Gale beats Brine, and Marrow and Gilt oppose. The two rings do not cross. A charge reads the match.' },
  { id: 'gaits', name: 'Gaits',
    body: 'Even, burst, surge, grind. Two mounts with the same ceiling ride differently because they approach it differently.' },
  { id: 'wards', name: 'Wards & Stanchions',
    body: 'A stanchion yields only to a rider at or above the plane\'s ward threshold. That number is the Seal, stated as a speed.' },
  { id: 'code', name: 'The Cavalier\'s Code',
    body: 'Six strictures, sworn at a Guild Seat, paid per plane if kept. The rigidity is the joke, and the joke pays.' },
  { id: 'seal', name: 'The Ninth Seal',
    body: 'Nine stanchions brace the head of the nail: the Nine, then the Outer Eighteen. Beyond the point, twenty-seven farther planes. Fifty-four in all.' },
  { id: 'march', name: 'The Interplanar March',
    body: 'Between planes, a country you must cross. Travel is an allowance. The Unmaking eats the west. Do not stand still there either.' },
  { id: 'register', name: 'The Ostlers\' Register',
    body: 'The second stables are not for sale. They are entered against your name once you have done the thing required.' },
  { id: 'mastery', name: 'Mount Mastery',
    body: 'Each saddle hides one feat. You earn it while riding that mount. It keeps between journeys. The roll of honor names the saddles you know and fogs the rest. Masteries open what the Guild will draw for you.' },
  { id: 'greatgame', name: 'The Great Game',
    body: 'The lords and ladies run a campaign across all fifty-four planes. You do not play it. Your influence is the only currency that crosses.' },
  { id: 'vaults', name: 'The Outer Works',
    body: 'Greater rooms stamped into a plane. A unique thing waiting in one of them. When it falls, a named fastening of the Kit hits the floor — one of the slate, and only once.' },
  { id: 'artifacts', name: 'Named Fastenings',
    body: 'The First Rider left a slate. Every ordinance of the Kit has a name that belongs to a plane, a house, a moon, or the Seal. A warden, a unique, a guardian, a hollow wall — the ground chooses. Once taken, that name will not appear again this journey.' },
  { id: 'wardens', name: 'Wardens',
    body: 'Bound to a stanchion. Braced, they shrug off a standing rider. A charge at speed opens them. Wrath follows.' },
  { id: 'atlas', name: 'The Atlas',
    body: 'TAB. This plane large, and the descent beside it. The Nine, then the Outer Eighteen, then the farther ring.' },
  { id: 'lattice', name: 'The Lattice',
    body: 'The Reach is fifty-four regions and every plane six, all joined. A moongate, a ley rift, and a descent are the same jump: you know you are going through, not where. The Atlas is the map of that weave.' },
  { id: 'party', name: 'The Company',
    body: 'Up to three ride with you. Recruited in tap-rooms. Posted back to the chapter at a Seat, they live. Bonds grow.' },
  { id: 'traits', name: 'Planar Law',
    body: 'Gravity, time, magic, morphic. A plane is not a backdrop. It is a different set of laws, and they change the ride.' },
  { id: 'travel', name: 'Ways Down',
    body: 'Stairs. Moongates on a two-moon clock. Ley-rifts the Guild does not sanction. The portal Ω is only the honest one.' },
  { id: 'plates', name: 'In-Saddle Commands',
    body: '? during a journey. Six plates: the Ride, the Cast, the March, the Seat, the Kit, the Glass.' },
  { id: 'kit', name: 'The Eighteen Points',
    body: 'The First Rider fastened eighteen ordinances before the Ninth was struck, and nine on the horse — half as many. Five plates of barding, then the cloth, how they are shod, the stirrups, and the seat. I opens both. The farrier at a Seat shoes to the plane. Tack stays with the mount. Named fastenings are the slate.' },
  { id: 'look', name: 'The Gaze',
    body: 'l then a heading. L looks around. Far tiles are fog until Keen, Seeking, or Farsight. The Hawkeye Martingale names what it sees.' },
  { id: 'fodder', name: 'The Saddlebag',
    body: 'Food is for the mount, and the saddle decides how hard. Quality feed makes them look bigger and the charge mean it. Career mash tops them off — the cast comes out richer. They do not starve.' },
  { id: 'larder', name: 'The Larder',
    body: 'Hay and biscuits are easy. Career-feed is per saddle. F at a Seat: dress what this mount\'s home plane yields, add what it actually favours, file a mild kiln writ. The mash is named for this mount. Another saddle\'s Career is only a writ. They do not starve if you never go.' },
  { id: 'saddle', name: 'The Nine Points',
    body: 'Nine ordinances on the horse. Five plates of barding, then the cloth, how they are shod, the stirrups, and the seat. The farrier at a Seat shoes to the plane.' },
  { id: 'pomp', name: 'Quality Feed',
    body: 'The favourite shows. The saddle looks bigger. Career mash tops it off — the charge reads CAREER, the cast comes out richer.' },
  { id: 'farrier', name: 'The Farrier',
    body: 'At a Seat the farrier stocks shoes and irons. The nails follow the plane you just left. Not a coat. The mount\'s own ordinance.' },
  { id: 'jests', name: 'The Second Drawer',
    body: 'The slate has a kitchen ordinance. The roads keep a second bestiary: walking tithes, hall fools, polite umbrellas, wandering tables. They are rare. The names are this road\'s.' },
  { id: 'delve', name: 'The Long Stair',
    body: 'The First Rider walked a stair that is not a plane. The Surveyor keeps that dive in a second drawer: phials that unmake, writs that call the hall, sitting things that will not walk. The jokes on the road are filings from it. The Seal was set with a crack on purpose. Halls may ask you to file the joke. The Surveyor will not look up.' },
  // v7.80 — the four systems written for the Steam sitting.
  { id: 'coronation', name: 'The Coronation, and the Reign',
    body: 'Win the Assize and you are crowned in front of everybody: the houses for you, the houses against, the four roads weighed once more. Then reign, or ride to the Hall. A reign is kept, not won: every season scores, and every season the heaviest house left may press against the Seat with the same arithmetic you pressed with. Lose the hearing and you are unseated.' },
  { id: 'vices', name: 'Vices and Virtues',
    body: 'A retainer is identified — a glutton, a drunkard, a gossip, a coward — and you keep him or send him back down the road. A kept sinner spends your rations, your coin or your standing every season, until the flasks find him: poison, or a mutation that cures him or leaves him gobbling and useful. Halls carry a virtue and a vice in the clerk’s Latin, and the flag has a tooth in every contract.' },
  { id: 'setup', name: 'The Set-Up',
    body: 'Retainers with reason may talk you up on purpose, so that a champion four rungs over you arrives to test the rank the halls have heard of. Word of deeds you did not do is the tell. A sentient mount says so first, and when it comes she can gallop or fold the ground to where the loyal are gathered — a rump-state, and the run goes on.' },
  { id: 'streets', name: 'The Posted Law',
    body: 'Every walled place posts what it forbids and names the price of its gate in standing. Beyond the last door the wards begin, and a warden turns out a rider whose standing does not reach. The watch remembers: it cools a step at a time and says when it stands down.' },
  { id: 'arms', name: 'The Heater',
    body: 'A coat is a filing. The Stair takes sons, so halls take in a rider or a cadet and the shield has to hold the proof: a quarter, an inescutcheon of adoption, the old halving, a label while the father sits, a canton when they took the land and not the name. Read the charge. A horse is the lists. A seal is the job. A stamp is the Bureau. Wear the wrong colours and the hall will say so.' },
  // v11.24 — Ancient Planar Inscriptions, FBK & Polyglot Foundations
  { id: 'fbk', name: 'Planar Inscription FlipBooks',
    body: 'Ancient megaliths and stele carry living runic matrices encoded in binary FlipBooks (.fbk). Multi-frame looping illuminations pulse in the arcana of the plane.' },
  { id: 'ilbm', name: 'IFF-ILBM Chromatic Cycles',
    body: 'The canon score and visual illuminations cycle through interleaved Amiga bitmap registers (.ilbm), cycling palettes at hardware cadence without allocating new textures.' },
  { id: 'polyasset', name: 'Polyasset Architecture',
    body: 'A single unified asset pipeline spanning binary FlipBooks (.fbk), AutoCAD vectors (.dxf), Amiga raster palettes (.ilbm), and ZX Spectrum screens (.scr).' },
  { id: 'polyitch', name: 'Polyitch Polyglot Foreign Interface',
    body: 'Thirteen compiled guest languages (Rust, Zig, C99, D, Odin, Grain, Go, WAT) running in WebAssembly beside the JavaScript authority with zero drift.' },
];

export const BOND_NAMES = ['acquaintance', 'proven', 'sworn', 'inseparable'];

export function conceptGloss(id) {
  const py = (typeof window !== 'undefined' && window.polyitch && window.polyitch.modules
    && window.polyitch.modules.python);
  if (py && typeof py.globals !== 'undefined') {
    try {
      const fn = py.globals.get('concept_gloss');
      if (fn) {
        const got = fn(id);
        if (got && String(got) !== 'The Library has no entry under that heading yet.') return String(got);
      }
    } catch (_) { /* fall through */ }
  }
  const row = CONCEPTS.find((c) => c.id === id);
  return row ? row.body : 'The Library has no entry under that heading yet.';
}

export function recallLine(kills) {
  const k = kills | 0;
  if (k <= 0) return 'Unseen. The page is blank.';
  if (k === 1) return 'Met, and found wanting.';
  if (k < 4) return 'You have seen this one die.';
  if (k < 10) return 'Its habits are known. It still bites.';
  return 'Catalogued. The Almanac would like a word.';
}

export function enemyList() {
  return Object.entries(ENEMIES).map(([id, e]) => ({ id, ...e }));
}

export function loadRecall() {
  try {
    const raw = persistGet('ridernineplanes:recall');
    return raw ? JSON.parse(raw) : {};
  } catch (_) { return {}; }
}

/** Blank the bestiary counts. Twin of the ]]S then TALLY sequence. */
export function resetRecall() {
  try { persistRemove('ridernineplanes:recall'); } catch (_) { /* storage unavailable */ }
  return {};
}

export function noteRecall(type) {
  if (!type) return;
  const rec = loadRecall();
  rec[type] = (rec[type] || 0) + 1;
  try { persistSet('ridernineplanes:recall', JSON.stringify(rec)); }
  catch (_) { /* ignore */ }
  return rec[type];
}

export function libraryMotto(seed) {
  return lore(seed >>> 0, 0);
}

// ============================================================================
// v11.24 — ANCIENT PLANAR INSCRIPTIONS & FLIPBOOK CODEX (FBK)
//
// Inscriptions etched on planar megaliths, obelisks and steles, decoded from
// binary FlipBook matrices (.fbk). Pulsing multi-frame rune illuminations
// resonance-tuned to each plane's arcana.
// ============================================================================

export function generatePlanarInscriptionFBK(runeText = 'Ω', arcana = 'terrene', w = 16, h = 16, nFrames = 4) {
  const arcanaColors = {
    pyro: [255, 120, 20],
    cryo: [80, 210, 255],
    electro: [210, 90, 255],
    void: [170, 70, 200],
    terrene: [220, 180, 70],
  };
  const base = arcanaColors[arcana] || arcanaColors.terrene;
  const nColors = 4;
  const pal = [
    [0, 0, 0, 0],
    [Math.round(base[0] * 0.35), Math.round(base[1] * 0.35), Math.round(base[2] * 0.35), 255],
    [Math.round(base[0] * 0.70), Math.round(base[1] * 0.70), Math.round(base[2] * 0.70), 255],
    [base[0], base[1], base[2], 255],
  ];

  const payloadLen = nFrames * w * h;
  const totalLen = 14 + nColors * 4 + 4 + payloadLen;
  const buf = new Uint8Array(totalLen);
  const dv = new DataView(buf.buffer);

  // Magic FBK1
  buf[0] = 0x46; buf[1] = 0x42; buf[2] = 0x4b; buf[3] = 0x31;
  buf[4] = 1; // version 1
  buf[5] = 2; // flags: loop (bit 1)
  buf[6] = 6; // fps
  buf[7] = nFrames;
  dv.setUint16(8, w, false);
  dv.setUint16(10, h, false);
  dv.setUint16(12, nColors, false);

  let p = 14;
  for (let c = 0; c < nColors; c++) {
    buf[p++] = pal[c][0];
    buf[p++] = pal[c][1];
    buf[p++] = pal[c][2];
    buf[p++] = pal[c][3];
  }
  dv.setUint32(p, payloadLen, false);
  p += 4;

  const cx = w / 2, cy = h / 2;
  for (let f = 0; f < nFrames; f++) {
    const pulse = Math.sin((f / nFrames) * Math.PI * 2) * 0.5 + 0.5;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - cx, dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        let colorIdx = 0;
        if (dist <= 4.0) {
          colorIdx = pulse > 0.5 ? 3 : 2;
        } else if (dist <= 6.0) {
          colorIdx = pulse > 0.3 ? 2 : 1;
        } else if (dist <= 7.0 && pulse > 0.6) {
          colorIdx = 1;
        }
        buf[p++] = colorIdx;
      }
    }
  }

  return buf;
}

export function decodePlanarInscriptionFBK(buf) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (b[0] !== 0x46 || b[1] !== 0x42 || b[2] !== 0x4b || b[3] !== 0x31) {
    throw new Error('not FBK1 format');
  }
  const ver = b[4];
  const flags = b[5];
  const fps = b[6];
  const nFrames = b[7];
  const w = (b[8] << 8) | b[9];
  const h = (b[10] << 8) | b[11];
  const nColors = (b[12] << 8) | b[13];
  if (ver !== 1) throw new Error(`unsupported FBK version ${ver}`);

  let p = 14;
  const pal = [];
  for (let c = 0; c < nColors; c++, p += 4) {
    pal.push([b[p], b[p + 1], b[p + 2], b[p + 3]]);
  }
  const payloadLen = ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
  p += 4;
  const payload = b.subarray(p, p + payloadLen);

  const want = w * h;
  const frames = [];
  for (let f = 0; f < nFrames; f++) {
    const rgba = new Uint8ClampedArray(want * 4);
    const slice = payload.subarray(f * want, (f + 1) * want);
    for (let i = 0; i < want; i++) {
      const col = pal[slice[i]] || [0, 0, 0, 255];
      const o = i * 4;
      rgba[o] = col[0]; rgba[o + 1] = col[1]; rgba[o + 2] = col[2]; rgba[o + 3] = col[3];
    }
    frames.push({ width: w, height: h, rgba });
  }
  return {
    width: w,
    height: h,
    fps,
    loop: !!(flags & 2),
    nFrames,
    frames,
    rgba: frames[0] ? frames[0].rgba : new Uint8ClampedArray(0),
  };
}

export const INSCRIPTION_CHAMBERS = {
  aleph: { planeId: 'aleph', title: 'The Stele of the First Rider', rune: 'Ω', arcana: 'terrene', inscription: 'Before the nine gates divided the sky, the ground was whole.' },
  pyro: { planeId: 'pyro', title: 'The Cinder Monolith', rune: '☼', arcana: 'pyro', inscription: 'Through iron and magma, momentum outruns the burning veil.' },
  cryo: { planeId: 'cryo', title: 'The Obelisk of the Deep Permafrost', rune: '❄', arcana: 'cryo', inscription: 'In the stillness of the glacier, the crystal path waits for the iron shoe.' },
  electro: { planeId: 'electro', title: 'The Spire of Fulgurite', rune: '⚡', arcana: 'electro', inscription: 'Thunder marks the frontier; lightning strikes the crest of the armiger.' },
  void: { planeId: 'void', title: 'The Aether Pillar', rune: '§', arcana: 'void', inscription: 'Beyond the seventh rim, names unbind and the chronicler writes in silence.' },
};

export function readPlanarInscription(planeId) {
  const norm = (planeId || 'aleph').toLowerCase();
  const chamber = INSCRIPTION_CHAMBERS[norm] || INSCRIPTION_CHAMBERS.aleph;
  const fbkBuffer = generatePlanarInscriptionFBK(chamber.rune, chamber.arcana, 16, 16, 4);
  const decoded = decodePlanarInscriptionFBK(fbkBuffer);
  return { chamber, fbkBuffer, decoded };
}

export function selfCheck() {
  const problems = [];
  if (!INSCRIPTION_CHAMBERS.aleph || !INSCRIPTION_CHAMBERS.pyro || !INSCRIPTION_CHAMBERS.cryo) {
    problems.push('INSCRIPTION_CHAMBERS missing standard planar chambers');
  }
  const fbk = generatePlanarInscriptionFBK('Ω', 'terrene', 16, 16, 4);
  if (!fbk || fbk.length < 32 || fbk[0] !== 0x46 || fbk[1] !== 0x42 || fbk[2] !== 0x4b || fbk[3] !== 0x31) {
    problems.push('generatePlanarInscriptionFBK failed to produce FBK1 magic header');
  }
  const dec = decodePlanarInscriptionFBK(fbk);
  if (!dec || dec.width !== 16 || dec.height !== 16 || dec.nFrames !== 4) {
    problems.push('decodePlanarInscriptionFBK header mismatch');
  }
  if (!dec.frames || dec.frames.length !== 4 || dec.frames[0].rgba.length !== 16 * 16 * 4) {
    problems.push('decodePlanarInscriptionFBK frame buffer mismatch');
  }
  const read = readPlanarInscription('pyro');
  if (!read || !read.chamber || read.chamber.arcana !== 'pyro') {
    problems.push('readPlanarInscription failed to resolve pyro chamber');
  }
  return problems;
}

export { ARCANA, SPELLS };
