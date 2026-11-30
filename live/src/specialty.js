// ============================================================================
// THE ARTIFICERS — a town or a parcel that is very good at ONE narrow thing.
// v8.30.
//
// Douglas, 2026-09-19: *"maybe a town or parcel would be super good at some
// very specific armor or weapon or other type of gear that is highly good but
// a narrow slice for each town … big variation in the chance … if they were
// master artificers of that, they would be free or dirt cheap to issue to the
// player's forces … even the basic lowest followers would have very-shortly if
// not right away medium examples of the gear they're good at … the followers
// would instant-equip it unless they had better; if they have better they
// instant sell it for gold."*
//
// ── THE SLICE ─────────────────────────────────────────────────────────────
// A specialty is ONE base item from kit.js's pools (one kind of helm, one
// kind of spear, one kind of chanfron — not "armour"), at a GRADE, tied to
// the ground: bedrock and ash make smiths, turf makes saddlers, water makes
// cloak-weavers, glass and brass make ring-wrights. Rolled once per place
// from its census and kept.
//
// ── THE VARIANCE ──────────────────────────────────────────────────────────
// Most places have no artificer at all. Grades and their odds:
//   none 52% · a workshop 24% (medium pieces, half price) · journeymen 14%
//   (good pieces, a quarter price) · MASTERS 8% (fine pieces, free to the
//   holder's forces) · a LEGEND 2% (the best pieces, free, with an ego).
// The terrain tilts WHICH slice, never whether. A parcel you hold issues to
// your followers; a town's artificer issues at the hall for its price.
//
// ── THE ISSUE ─────────────────────────────────────────────────────────────
// Every follower without that slot filled, or wearing something worse, is
// handed the piece and wears it on the spot; a follower already better
// shod sells it at once for the factor's coin. Mounted followers take mount
// pieces onto the horse. Pure; game.js pays and logs.
// ============================================================================

import { basePool, stampBase, wear, kitBonuses, emptyKit, emptyBarding } from './kit.js';

/** The slices, with the ground that breeds them. */
export const SLICES = [
  { id: 'helms',     slotType: 'head',    mount: false, of: ['stone', 'scree', 'ash'],         craft: 'helm-smiths' },
  { id: 'mail',      slotType: 'body',    mount: false, of: ['stone', 'ash', 'crag'],          craft: 'mail-wrights' },
  { id: 'greaves',   slotType: 'legs',    mount: false, of: ['stone', 'scree'],                craft: 'greave-smiths' },
  { id: 'boots',     slotType: 'feet',    mount: false, of: ['sward', 'soil', 'marsh'],        craft: 'cordwainers' },
  { id: 'gauntlets', slotType: 'hands',   mount: false, of: ['stone', 'glass'],                craft: 'gauntlet-makers' },
  { id: 'vambraces', slotType: 'arms',    mount: false, of: ['ash', 'scree'],                  craft: 'armourers' },
  { id: 'shields',   slotType: 'shield',  mount: false, of: ['sward', 'soil', 'stone'],        craft: 'shield-wrights' },
  { id: 'cloaks',    slotType: 'cloak',   mount: false, of: ['water', 'marsh', 'ice', 'salt'], craft: 'cloak-weavers' },
  { id: 'arms',      slotType: 'wield',   mount: false, of: ['stone', 'ash', 'glass', 'road'], craft: 'blade-smiths' },
  { id: 'rings',     slotType: 'finger',  mount: false, of: ['glass', 'salt'],                 craft: 'ring-wrights' },
  { id: 'chanfrons', slotType: 'chanfron', mount: true, of: ['stone', 'ash'],                  craft: 'horse-armourers' },
  { id: 'saddles',   slotType: 'saddle',  mount: true,  of: ['sward', 'soil'],                 craft: 'saddlers' },
  { id: 'shoes',     slotType: 'shoes',   mount: true,  of: ['road', 'bridge', 'stone', 'ice'], craft: 'farriers' },
  { id: 'peytrals',  slotType: 'peytral', mount: true,  of: ['stone', 'crag'],                 craft: 'peytral-smiths' },
];

export const GRADES = [
  { id: 'none',       odds: 52, tier: 0, price: 1.0,  name: 'no artificer' },
  { id: 'workshop',   odds: 24, tier: 1, price: 0.5,  name: 'a workshop' },
  { id: 'journeymen', odds: 14, tier: 2, price: 0.25, name: 'journeymen' },
  { id: 'masters',    odds: 8,  tier: 3, price: 0,    name: 'master artificers' },
  { id: 'legend',     odds: 2,  tier: 4, price: 0,    name: 'a legend of the craft' },
];

function mix(seed, a, b) {
  let x = (seed >>> 0) ^ Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 3266489917) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * Roll a place's specialty from its census. `seed` is the place's identity.
 * Returns null (no artificer) or
 * { grade, tier, price, slice, slotType, mount, base (the ONE item), craft, line }.
 */
export function rollSpecialty(seed, census) {
  const r = mix(seed, 1, 1) % 100;
  let acc = 0, grade = GRADES[0];
  for (const g of GRADES) { acc += g.odds; if (r < acc) { grade = g; break; } }
  if (!grade.tier) return null;
  // which slice: weight by the ground's shares
  const liths = (census && census.liths) || {};
  const open = Math.max(1, (census && census.open) || 1);
  const weights = SLICES.map((s) => 1 + s.of.reduce((a, id) => a + ((liths[id] | 0) / open) * 8, 0));
  const total = weights.reduce((a, b) => a + b, 0);
  let at = ((mix(seed, 2, 3) % 10000) / 10000) * total;
  let slice = SLICES[0];
  for (let i = 0; i < SLICES.length; i++) { at -= weights[i]; if (at <= 0) { slice = SLICES[i]; break; } }
  const pool = basePool(slice.slotType) || [];
  if (!pool.length) return null;
  const base = pool[mix(seed, 5, 7) % pool.length];
  return {
    grade: grade.id, tier: grade.tier, price: grade.price, slice: slice.id, slotType: slice.slotType,
    mount: !!slice.mount, base, craft: slice.craft,
    line: `${grade.name} — ${slice.craft}, known for ${base.name}`,
  };
}

/** The worth of a piece, for the factor. */
export function worthOf(item) {
  if (!item) return 0;
  const b = item.bonuses || {};
  const sum = (b.hp | 0) / 2 + (b.ac | 0) * 3 + (b.dmg | 0) * 3 + (b.mom | 0) * 2 + (b.pow | 0) * 3 + (b.graze | 0) * 2 + (b.light | 0) + (b.look | 0) + (b.essence | 0) * 2;
  return Math.max(1, Math.round(sum + (item.tier | 0) * 4));
}

/** Make one piece of the specialty at its grade. */
export function forge(spec, uidSalt) {
  if (!spec || !spec.base) return null;
  const it = stampBase(spec.base, spec.slotType, { note: `${spec.craft}' work` });
  if (!it) return null;
  const t = spec.tier | 0;
  const b = it.bonuses;
  // medium at tier 1, good at 2, fine at 3, the best at 4
  if (b.ac) b.ac += t; else if (/^(body|head|legs|feet|hands|arms|shield|cloak|chanfron|peytral|crinet|crupper|flanchards|caparison)$/.test(spec.slotType)) b.ac = (b.ac | 0) + Math.ceil(t / 2);
  if (b.dmg) b.dmg += t;
  if (b.hp) b.hp += t * 2; else b.hp = (b.hp | 0) + t;
  if (spec.slotType === 'saddle' || spec.slotType === 'shoes' || spec.slotType === 'stirrups') b.mom = (b.mom | 0) + Math.ceil(t / 2);
  it.tier = t;
  if (t >= 4) { it.name = `${it.name} of the legend`; it.note = 'the best piece of its kind anybody here has seen'; }
  else if (t === 3) it.name = `a master's ${it.name.replace(/^(a|an|the)\s+/, '')}`;
  else if (t === 2) it.name = `a good ${it.name.replace(/^(a|an|the)\s+/, '')}`;
  it.uid = `${it.uid}-${uidSalt | 0}`;
  return it;
}

/** Score what a follower already wears in the slice's slot. */
function wornScore(kit, slotType) {
  if (!kit || !kit.worn) return -1;
  let best = -1;
  for (const [id, it] of Object.entries(kit.worn)) {
    if (!it || it.slotType !== slotType) continue;
    best = Math.max(best, worthOf(it));
  }
  return best;
}

/**
 * ISSUE to a company. Returns { equipped: [{who, item}], sold: [{who, item, coin}], cost, coinBack }.
 * `payer` = { coin } is charged spec.price × worth per piece taken; a follower
 * who has better sells the piece at once (no charge, coin back).
 */
export function issue(spec, followers, payer, salt) {
  const out = { equipped: [], sold: [], cost: 0, coinBack: 0 };
  if (!spec) return out;
  let n = 0;
  for (const c of followers || []) {
    if (!c || c.alive === false) continue;
    if (spec.mount && !c.mount) continue;
    const it = forge(spec, (salt | 0) + n);
    n += 1;
    if (!it) continue;
    const price = Math.round(worthOf(it) * spec.price);
    let kit;
    if (spec.mount) { c.mount.barding = c.mount.barding || emptyBarding(); kit = c.mount.barding; }
    else { c.kit = c.kit || emptyKit(); kit = c.kit; }
    const have = wornScore(kit, spec.slotType);
    if (have >= worthOf(it)) {
      // better shod already: sold at once
      const coin = Math.max(1, Math.round(worthOf(it) * 0.6));
      out.sold.push({ who: c, item: it, coin });
      out.coinBack += coin;
      continue;
    }
    if (price > 0 && payer && (payer.coin | 0) < out.cost + price) continue;   // cannot afford this one
    const w = wear(kit, it);
    if (!w || !w.ok) continue;
    out.cost += price;
    out.equipped.push({ who: c, item: it, price, displaced: w.displaced || null });
    if (w.displaced) {
      const coin = Math.max(1, Math.round(worthOf(w.displaced) * 0.5));
      out.sold.push({ who: c, item: w.displaced, coin });
      out.coinBack += coin;
    }
  }
  return out;
}

export function issueLine(spec, res, where) {
  if (!spec) return '';
  const bits = [];
  if (res.equipped.length) bits.push(`${res.equipped.length} take ${res.equipped[0].item.name}${res.equipped.length > 1 ? ' and its like' : ''}${res.cost ? ` for ${res.cost} coin` : ' free of charge'}`);
  if (res.sold.length) bits.push(`${res.sold.length} sell theirs on for ${res.coinBack}`);
  if (!bits.length) return `${where}'s ${spec.craft} have nothing your people would take.`;
  return `${where}'s ${spec.craft} (${GRADES.find((g) => g.id === spec.grade).name}): ${bits.join('; ')}.`;
}

// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const stony = { liths: { stone: 80, sward: 20 }, open: 100, total: 100 };
  const grades = {};
  let smiths = 0, n = 0;
  for (let s = 0; s < 400; s++) {
    const sp = rollSpecialty(s * 7919 + 3, stony);
    grades[sp ? sp.grade : 'none'] = (grades[sp ? sp.grade : 'none'] | 0) + 1;
    if (sp) { n++; if (['helms', 'mail', 'greaves', 'arms', 'gauntlets', 'shields', 'chanfrons', 'peytrals', 'vambraces', 'shoes'].includes(sp.slice)) smiths++; }
  }
  if (!(grades.none > 150 && grades.none < 260)) problems.push(`the none odds drift (${grades.none}/400)`);
  if (!grades.masters || !grades.legend) problems.push('masters and legends must be reachable');
  if (!(smiths / Math.max(1, n) > 0.6)) problems.push('stony ground should breed smiths');
  const spec = { grade: 'masters', tier: 3, price: 0, slice: 'helms', slotType: 'head', mount: false, base: basePool('head')[0], craft: 'helm-smiths' };
  const a = { id: 'a', name: 'A', alive: true }, b = { id: 'b', name: 'B', alive: true, kit: emptyKit() };
  // b already wears something far better
  const better = forge({ grade: 'legend', tier: 4, price: 0, slice: 'helms', slotType: 'head', mount: false, base: basePool('head')[0], craft: 'x' }, 1);
  better.bonuses.ac += 10; wear(b.kit, better);
  const res = issue(spec, [a, b], { coin: 0 }, 1);
  if (res.equipped.length !== 1 || res.equipped[0].who !== a) problems.push('the bare follower must take the piece');
  if (res.sold.length !== 1 || res.sold[0].who !== b || !(res.coinBack > 0)) problems.push('the better-shod follower must sell it');
  if (res.cost !== 0) problems.push('masters issue free');
  const shop = { grade: 'workshop', tier: 1, price: 0.5, slice: 'boots', slotType: 'feet', mount: false, base: basePool('feet')[0], craft: 'cordwainers' };
  const poor = issue(shop, [{ id: 'c', alive: true }], { coin: 0 }, 2);
  if (poor.equipped.length) problems.push('a workshop is not free');
  const paid = issue(shop, [{ id: 'c', alive: true }], { coin: 100 }, 2);
  if (paid.equipped.length !== 1 || !(paid.cost > 0)) problems.push('a workshop sells at half');
  const horse = { grade: 'masters', tier: 3, price: 0, slice: 'chanfrons', slotType: 'chanfron', mount: true, base: basePool('chanfron')[0], craft: 'horse-armourers' };
  const rider = { id: 'r', alive: true, mount: { id: 'cob', hp: 20 } };
  const hr = issue(horse, [rider, { id: 'f', alive: true }], { coin: 0 }, 3);
  if (hr.equipped.length !== 1 || !rider.mount.barding || kitBonuses(null, rider.mount.barding).ac < 1) problems.push('mount pieces go on the horse');
  if (!issueLine(spec, res, 'the town')) problems.push('issue line');
  if (worthOf(forge(spec, 9)) <= worthOf(forge({ ...spec, tier: 1 }, 9))) problems.push('a higher grade is worth more');
  return problems;
}
