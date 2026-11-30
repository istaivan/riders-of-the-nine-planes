// ============================================================================
// SIEGECRAFT - the attacker reads the fort before bringing the train. v12.08 (V1208_SIEGECRAFT)
//
// Douglas, 2026-11-13: "we need to update the attackers' STYLE of how they pick which siege engines and how many, to conform
// exactly to the compositing of multi-unit forts, and to the more VARIETY now of regular forts than there used to be"; "the
// style of how the assaults unfold has to be able to handle all that variety in fort".
//
// Before: game.js:13236 brought ram 1, ladders 1-2, a tower by rank, onagers by rank, a ballista at level 3 - the same train to
// a palisade, a star fort, a cliff-hold and a tulou; and siege.js unfolded every assault the same way (ram to the gate, towers
// and ladders to the open courses, onagers to the weakest course).
//
// Now: `trainFor(kind, foot, base, opts)` ADJUSTS the base train from the fort's own traits (additive: the old numbers are the
// floor it reasons from; a fort with no kind gets the old train exactly), and `styleFor(kind, foot)` names the DOCTRINE the
// assault follows - which siege.js reads (where it exists) for target choice and which the herald narrates. Composites (6c):
// `trainFor` takes `foot.elements` when a joined footprint carries them and sizes the train by the OUTERMOST element, then
// adds what the inner wards will need (the train that takes the land wall must also take the citadel).
//
// THE DOCTRINES (ours; the ideas are the siege commons):
//   escalade    low timber/earth, few towers: ladders in numbers, no engines, rush several faces at once
//   gatebreak   one gate, a plain ring or castrum: the ram at the gate under cover, ladders as the feint
//   breach      masonry with a weak course (segMul < 1.1), no flank fire: onagers in battery on one stretch, then the storm
//   towerstorm  high masonry with towers but no bastion fire: siege towers to the curtain between towers, ladders beside
//   bastion     flanked works (flank/star/polygonal): no towers (they are shot to pieces), onagers in numbers out of the
//               flanks' arcs, ballistae on the parapet, the breach where two bastions' fire does not cross
//   mine        unbreachable or very thick (segMul >= 1.4): no onagers (they do nothing), rams at the gate, ladders where
//               allowed; the herald says the engines will be long about it
//   concentric  a second line: the outer taken by its own doctrine, then the train is RE-SPENT on the inner (the onagers roll
//               forward: siege.js's staged pool already does the inner line; the train is sized for both)
//   water       a moat/water/tidal plan: no towers (they founder), the ram waits for the bridge/causeway, onagers from the
//               bank; ladders only where the ditch is dry
//   cliff       noLadders (cliff, spire, tower-house): gate or engines only; a ballista to clear the parapet
//   blockade    noRam AND noLadders AND unbreachable: nothing works; ballistae and onagers to clear the walls; starve it
//
// PURE. Reads the kind and the footprint, returns numbers and words. Nothing here touches the siege.
// ============================================================================

export const MARK = 'V1208_SIEGECRAFT';

export const DOCTRINES = {
  escalade: { name: 'escalade', says: 'Ladders, and many of them. The walls are low; several faces at once.', ladderMul: 2.0, tower: 0, onager: 0, ram: 1, ballista: 0, faces: 3 },
  gatebreak: { name: 'the gate', says: 'The ram to the gate under its roof; the ladders are the feint on the flanks.', ladderMul: 1.0, tower: 0, onager: 0, ram: 1, ballista: 0, faces: 2 },
  breach: { name: 'the breach', says: 'The engines in battery on one stretch until it comes down; then the storm goes in over the rubble.', ladderMul: 0.5, tower: 0, onager: 2, ram: 0, ballista: 0, faces: 1 },
  towerstorm: { name: 'the towers', says: 'Siege towers to the curtain between the towers, ladders beside them, the ram to the gate when the wall-walk is ours.', ladderMul: 1.0, tower: 2, onager: 1, ram: 1, ballista: 0, faces: 2 },
  bastion: { name: 'the bastion', says: 'No towers against this: the bastions would shoot them to splinters. Onagers in numbers where the flanks\' fire does not cross, ballistae to sweep the parapet, and the breach where it falls.', ladderMul: 0.5, tower: 0, onager: 3, ram: 0, ballista: 2, faces: 1 },
  mine: { name: 'the long siege', says: 'No stone will open these walls. The ram to the gate, ladders where they will stand, and patience.', ladderMul: 1.0, tower: 1, onager: 0, ram: 2, ballista: 1, faces: 2 },
  concentric: { name: 'line by line', says: 'Two lines: the outer by its own way, then the engines roll forward to the inner before the garrison can man it.', ladderMul: 1.5, tower: 1, onager: 2, ram: 1, ballista: 1, faces: 2 },
  water: { name: 'over the water', says: 'The moat forbids the towers and the ladders. The ram waits for the bridge; the onagers work from the bank.', ladderMul: 0.3, tower: 0, onager: 2, ram: 1, ballista: 1, faces: 1 },
  cliff: { name: 'the one way up', says: 'Nothing to lean a ladder on. The gate, or the engines, and a ballista to clear the heads from the parapet.', ladderMul: 0, tower: 0, onager: 2, ram: 1, ballista: 1, faces: 1 },
  blockade: { name: 'the blockade', says: 'No ram, no ladder, no breach. The engines clear the walls of men, and hunger does the rest.', ladderMul: 0, tower: 0, onager: 2, ram: 0, ballista: 2, faces: 1 },
};

/** A moat, water or tide round the fort: towers founder, whatever the doctrine. */
const wetFort = (K) => !!(K && (K.moat || K.tidal || K.floating || (K.detail && K.detail.water)));

/** Which doctrine fits this fort. `K` = fortcraft.siegeTraits(kind), `foot` = the siege's footprint (may be null). */
export function styleFor(K, foot) {
  if (!K) return null;
  const soft = K.stuff === 'timber' || K.stuff === 'earth' || K.stuff === 'thorn' || K.stuff === 'rope' || K.stuff === 'cloth';
  const thick = (K.segMul || 1) >= 1.4;
  const towers = (foot && foot.towers && foot.towers.length) || K.towers || 0;
  const wet = wetFort(K);
  if (K.noRam && K.noLadders && K.unbreachable) return DOCTRINES.blockade;
  if (K.noLadders) return DOCTRINES.cliff;
  // a second line outranks the moat: the water decides the engines (handled in trainFor), the staging is line by line
  if (K.concentric || (foot && foot.inner && foot.inner.length)) return DOCTRINES.concentric;
  if (wet) return DOCTRINES.water;
  if (K.flank || K.plan === 'star' || K.plan === 'polygonal') return DOCTRINES.bastion;
  if (K.unbreachable || thick) return DOCTRINES.mine;
  if (soft && towers <= 2) return DOCTRINES.escalade;
  if (towers >= 4 && !soft) return DOCTRINES.towerstorm;
  if ((K.segMul || 1) < 1.1 && !soft) return DOCTRINES.breach;
  return DOCTRINES.gatebreak;
}

/**
 * The train. `base` is the caller's old mix {ram, ladders, tower, onager, ballista} (what rank and level afford); the doctrine
 * reshapes it within the same budget-ish: never fewer total pieces than the base brought (the attacker is not poorer for
 * reading the fort), never a piece the fort makes useless. `opts.strength` 0..1 scales counts for the besieger's means.
 * `foot.elements` (a 6c composite) sizes by the outermost element and adds one onager per two inner wards.
 */
export function trainFor(K, foot, base, opts = {}) {
  const b = Object.assign({ ram: 1, ladders: 1, tower: 0, onager: 0, ballista: 0 }, base || {});
  const D = styleFor(K, foot);
  if (!D) return { engines: b, doctrine: null, says: null };
  const means = Math.max(0.5, Math.min(2, opts.strength == null ? 1 : 0.5 + opts.strength * 1.5));
  const baseTotal = b.ram + b.ladders + b.tower + b.onager + b.ballista;
  const out = {
    ram: K.noRam ? 0 : Math.max(D.ram ? Math.min(b.ram, 1) : 0, Math.round(D.ram * means)),
    ladders: K.noLadders ? 0 : Math.max(D.ladderMul ? Math.min(b.ladders, 1) : 0, Math.round(b.ladders * D.ladderMul * means), D === DOCTRINES.escalade ? 3 : 0),
    tower: (K.noLadders || D.tower === 0 || wetFort(K)) ? 0 : Math.max(b.tower, Math.round(D.tower * means)),
    onager: K.unbreachable && D !== DOCTRINES.blockade && D !== DOCTRINES.cliff ? 0 : Math.max(D.onager ? b.onager : 0, Math.round(D.onager * means)),
    ballista: Math.max(b.ballista, Math.round(D.ballista * means)),
  };
  // composites: the outermost element set the doctrine; the inner wards need engines of their own
  const inner = (foot && foot.elements && foot.elements.length) ? foot.elements.length - 1 : (foot && foot.inner ? foot.inner.length : 0);
  if (inner > 0) { out.onager += Math.ceil(inner / 2); out.ladders += Math.ceil(inner / 2); }
  // the attacker is never poorer for having read the fort: top up with what the doctrine favours
  let total = out.ram + out.ladders + out.tower + out.onager + out.ballista;
  while (total < baseTotal) {
    if (D.onager && !K.unbreachable) out.onager++; else if (D.ladderMul && !K.noLadders) out.ladders++; else out.ballista++;
    total++;
  }
  const kit = []; for (const [k, n] of Object.entries(out)) if (n) kit.push(`${n} ${k === 'ladders' ? 'ladder parties' : k + (n > 1 ? 's' : '')}`);
  const key = Object.keys(DOCTRINES).find((k) => DOCTRINES[k] === D);
  return { engines: out, doctrine: key, doctrineName: D.name, faces: D.faces, says: `${D.says} (${kit.join(', ')}.)` };
}

/** For the field's AI: the faces the storm goes in on, as x fractions across the front (-1..1), by doctrine. */
export function facesFor(doctrine, gateX, X) {
  const n = (DOCTRINES[doctrine] || DOCTRINES.gatebreak).faces;
  if (n <= 1) return [gateX / X];
  if (n === 2) return [-0.6, 0.6];
  return [-0.7, gateX / X, 0.7];
}

export function selfCheck() {
  const p = [];
  const K = (o) => Object.assign({ id: 't', name: 't', stuff: 'stone', plan: 'ring', enclosure: { closed: true }, detail: {} }, o);
  const base = { ram: 1, ladders: 2, tower: 1, onager: 1, ballista: 0 };
  const t = (k, foot, want) => { const r = trainFor(k, foot, base); if (r.doctrine !== want) p.push(`${JSON.stringify(k)} -> ${r.doctrine}, wanted ${want}`); return r; };
  const pal = t(K({ stuff: 'timber', plan: 'ring', towers: 0 }), null, 'escalade'); if (pal.engines.tower !== 0 || pal.engines.ladders < 3) p.push(`escalade brought towers or few ladders: ${JSON.stringify(pal.engines)}`);
  const star = t(K({ flank: true, plan: 'star' }), { towers: new Array(10), inner: [] }, 'bastion'); if (star.engines.tower !== 0 || star.engines.onager < 2) p.push(`bastion train ${JSON.stringify(star.engines)}`);
  const conc = t(K({ concentric: true }), { towers: new Array(12), inner: [{}] }, 'concentric'); if (conc.engines.onager < 2) p.push(`concentric onagers ${conc.engines.onager}`);
  const cliff = t(K({ noLadders: true }), null, 'cliff'); if (cliff.engines.ladders !== 0 || cliff.engines.tower !== 0) p.push(`cliff brought ladders ${JSON.stringify(cliff.engines)}`);
  const wet = t(K({ moat: true, plan: 'castrum' }), { towers: new Array(4), inner: [] }, 'water'); if (wet.engines.tower !== 0) p.push('towers over a moat');
  const blk = t(K({ noRam: true, noLadders: true, unbreachable: true }), null, 'blockade'); if (blk.engines.ram || blk.engines.ladders) p.push('blockade brought a ram or ladders');
  const th = t(K({ segMul: 1.5 }), { towers: new Array(2), inner: [] }, 'mine'); if (th.engines.onager !== 0 && th.engines.ram < 1) p.push('mine doctrine wrong train');
  const tw = t(K({ towers: 6 }), { towers: new Array(6), inner: [] }, 'towerstorm'); if (tw.engines.tower < 2) p.push(`towerstorm towers ${tw.engines.tower}`);
  t(K({ segMul: 1.0, towers: 2 }), { towers: new Array(2), inner: [] }, 'breach');
  t(K({ stuff: 'stone', towers: 0, segMul: 1.2 }), { towers: [], inner: [] }, 'gatebreak');
  // never poorer: every train has >= the base's pieces
  for (const r of [pal, star, conc, cliff, wet, blk, th, tw]) { const n = Object.values(r.engines).reduce((a, b) => a + b, 0); if (n < 5) p.push(`${r.doctrine} brought ${n} pieces < base 5`); }
  // composite: elements add engines
  const comp = trainFor(K({ towers: 4 }), { towers: new Array(4), inner: [], elements: [{}, {}, {}, {}, {}] }, base);
  const tw1 = trainFor(K({ towers: 4 }), { towers: new Array(4), inner: [] }, base);
  if (comp.engines.onager <= tw1.engines.onager) p.push('a 5-element composite did not bring more onagers than the single fort');
  if (!trainFor(null, null, base).engines || trainFor(null, null, base).engines.ladders !== 2) p.push('no kind must return the base train untouched');
  if (facesFor('escalade', 0, 24).length !== 3 || facesFor('breach', 4, 24).length !== 1) p.push('faces by doctrine wrong');
  return p;
}
export function selfCheckReport() { const p = selfCheck(); if (p.length) throw new Error('siegecraft: ' + p.join('; ')); return `siegecraft OK (${Object.keys(DOCTRINES).length} doctrines, the train reads the fort)`; }
