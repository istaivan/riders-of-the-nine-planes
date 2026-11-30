// ============================================================================
// UNIT TYPES — one army-size scheme for the whole game. v11.06.
//
// Douglas, 2026-10-17 (docs/ARMY_SIZE_SCHEME.md): "armies WILL eventually be
// big when you get close to emperor like 10's of thousands" — "just like total
// war our men per unit varies by whether theyre archers and stuff" —
// "everything where an army-size is a needed concept in the whole game". And
// 2026-10-18, to the scheme's three open numbers: "yes" — the proposal as
// written: a house is 900 × √power men, the unit table below, and a nest is
// 8 men per point of its strength.
//
// THE DEFECT THIS FIXES, measured in the scheme (§1): the same house was
// strength × 1,000 men on the host screen and strength × 120 on the field,
// so "how many men" had no answer. Here a house has ONE headcount, read by
// every screen:
//
//   menOfHouse(power, scale) = round(900 × √power × scale)
//
// √ because power compounds over a long game (a median house 26 → 5,627 by
// turn 400) while an army does not: 900 × √ puts the strongest house at turn 0
// near 5,800 men (huge to a cavalier, and avoidable) and the strongest at turn
// 400 near 81,000 (an emperor's tens of thousands). `scale` is the house's
// supply × morale (sinews.wingScale): a starving house fields fewer men.
//
// WHAT THIS PHASE DOES NOT CHANGE: who wins. The board's wars and the field's
// decision still read each wing's STRENGTH, exactly as before; a wing's men
// are its share of the house's headcount by that same strength. So every
// harness that holds the Great Game's balance holds it by construction. The
// scheme's later phases (your own side at its real headcount, the road clash
// on a ratio, relief and friends, notice and the Falkirk) build on this one
// currency; each is its own version.
// ============================================================================

import { FAR_TROOPS, FAR_LEVY } from './farther.js'; // V1181_FARTHER

/** The curve's one dial (Douglas: yes to 900). */
export const HOUSE_K = 900;
/** Men per point of a nest's strength (Douglas: yes to 8). */
export const NEST_MEN_PER_POINT = 8;

/**
 * The unit table (scheme §2B, as proposed and accepted). `size` is a full
 * unit; `worth` is one man's weight in a fight, relative to a spearman.
 * `wings` names the battle.js WING kinds that read as this type.
 */
export const TYPES = [
  { id: 'levy',     name: 'levy',              size: 120, worth: 0.5, wings: ['levy'] },
  { id: 'foot',     name: 'foot',              size: 100, worth: 1.0, wings: ['foot'] },
  { id: 'heavy',    name: 'billmen',           size: 80,  worth: 1.4, wings: ['heavy'] },
  { id: 'archers',  name: 'archers',           size: 60,  worth: 0.8, wings: ['skirmish'] },
  { id: 'crossbow', name: 'crossbows',         size: 60,  worth: 0.9, wings: ['crossbow'] },
  { id: 'lighthorse', name: 'light horse',     size: 40,  worth: 2.5, wings: ['horse'] },
  { id: 'knights',  name: 'knights',           size: 24,  worth: 5.0, wings: ['retinue'] },
  { id: 'engines',  name: 'engines and crew',  size: 36,  worth: 1.5, wings: ['siege'] },
  { id: 'naphtha',  name: 'naphtha throwers',  size: 24,  worth: 1.2, wings: ['naphtha'] },
  { id: 'flyers',   name: 'flyers',            size: 12,  worth: 6.0, wings: ['flyers'] },
  { id: 'magi',     name: 'battle magi',       size: 8,   worth: 8.0, wings: ['magi'] },
  { id: 'marines',  name: 'oarsmen and marines', size: 100, worth: 1.0, wings: ['galleys'] },
  ...FAR_TROOPS, // V1181_FARTHER
];
export const TYPE_BY_ID = Object.fromEntries(TYPES.map((t) => [t.id, t]));
export const TYPE_BY_WING = {};
for (const t of TYPES) for (const w of t.wings) TYPE_BY_WING[w] = t;

/** A house's whole headcount: 900 × √power, at its supply × morale. */
export function menOfHouse(power, scale = 1) {
  const p = Math.max(1, Number(power) || 1);
  const s = Math.max(0.05, Number(scale) || 1);
  return Math.max(1, Math.round(HOUSE_K * Math.sqrt(p) * s));
}

/** A nest's warband: its men a point (8 unless the nest's own dice say otherwise) times its strength. */
export function menOfNest(strength, perPoint = NEST_MEN_PER_POINT) {
  return Math.max(1, Math.round(Math.max(0, Number(strength) || 0) * Math.max(1, Number(perPoint) || NEST_MEN_PER_POINT)));
}

/**
 * V1173_NEST_DICE — a nest's men a point, by Douglas's dice (2026-10-22): 1d3 between 5, 8 and 15; and 1 nest in 50,
 * "super unlucky", 40 + 3d8. `h` is a 32-bit hash of the nest (game.nestMenPer), so a nest keeps its dice for good.
 */
export const NEST_TIERS = [5, 8, 15];
export const NEST_RARE = 50;
export function nestMenPerPoint(h) {
  const x = (Number(h) >>> 0);
  if (x % NEST_RARE === 0) {
    const d = (k) => 1 + ((x >>> (6 + 3 * k)) % 8);
    return 40 + d(0) + d(1) + d(2);
  }
  return NEST_TIERS[(x >>> 7) % 3];
}

/** The type a wing reads as, from its WING kind name; foot when unknown. */
export function typeOfWing(wingName) {
  return TYPE_BY_WING[String(wingName || '').toLowerCase()] || TYPE_BY_ID.foot;
}

/**
 * Give each of a house's wings its men: the house's headcount shared by the
 * wings' strength. Wings that already carry men (the player's company, which
 * counts real people) keep them and are left out of the share. Mutates and
 * returns `wings`. The strength is untouched: it still decides the fight.
 */
export function stampMen(wings, totalMen) {
  const share = (wings || []).filter((w) => w && !(w.men > 0));
  const sum = share.reduce((n, w) => n + Math.max(1, w.strength | 0), 0);
  if (!sum) return wings;
  let left = Math.max(share.length, totalMen | 0);
  share.forEach((w, i) => {
    const n = i === share.length - 1 ? left : Math.max(1, Math.round((totalMen | 0) * Math.max(1, w.strength | 0) / sum));
    w.men = Math.max(1, Math.min(n, left - (share.length - 1 - i)));
    left -= w.men;
  });
  return wings;
}

/** Cut a wing's men into units of its type's full size: [{ type, men }]. */
export function unitsOf(men, typeId) {
  const t = TYPE_BY_ID[typeId] || TYPE_BY_ID.foot;
  const out = [];
  let left = Math.max(0, men | 0);
  while (left > 0) {
    const n = Math.min(t.size, left);
    out.push({ type: t.id, men: n });
    left -= n;
  }
  return out;
}

/** One man's weight times the men: what a body of this type is worth. */
export function worthOf(men, typeId) {
  const t = TYPE_BY_ID[typeId] || TYPE_BY_ID.foot;
  return Math.round(Math.max(0, men | 0) * t.worth * 10) / 10;
}

/**
 * What one mark stands for, from the headcount on the field (scheme §2E):
 * a man up to about 40, a file of a unit up to about 2,000, a host block up
 * to about 20,000, and beyond that a house.
 */
export function markScale(men) {
  const n = Math.max(0, men | 0);
  if (n <= 40) return { scale: 'man', each: 1 };
  if (n <= 2000) return { scale: 'company', each: 120 };
  if (n <= 20000) return { scale: 'host', each: 1000 };
  return { scale: 'war', each: Math.ceil(n / 12) };
}

/** A headcount in words, rounded the way a herald rounds. */
/** The field's "2.2k" and the ribbon's levy chip. One rounding. */
export function menK(n) {
  const m = Math.max(0, n | 0);
  if (m < 1000) return String(m);
  return (Math.round(m / 100) / 10) + 'k';
}

/**
 * How many of the countryside turn out, as a scale on the levy men a siege
 * already stamped (the share of menOfHouse). Same table for both sides.
 * Open country high, a pass or a marsh low. Unknown ground stays 1.
 */
export const LEVY_GROUND = {
  plains: 1.12, road: 1.08, saltflat: 1.05, terraces: 1.10,
  scrub: 0.92, forest: 0.88, ridge: 0.90, riverbend: 0.85, shoreline: 0.82,
  crater: 0.72, hills: 0.70, mesa: 0.62,
  swamp: 0.55, causeway: 0.50, sinkhole: 0.48, sand: 0.58,
  mountain: 0.42, pass: 0.40, defile: 0.38, scree: 0.36,
  water: 0.45, ford: 0.60, unmade: 0.30,
  plane: 0.48,
};

Object.assign(LEVY_GROUND, FAR_LEVY); // V1181_FARTHER
/** The house-on-house fight that leaves the host picture. Both sides call hard. */
export const PIVOTAL_MEN = 20000;
/** A great day, on top of the ground. The stamped levy, not a second formula. */
export const LEVY_PIVOTAL = 2.75;
const LEVY_KIND = 4;

/** V1179_COMMAND_CAP — a commander's full company is that troop's size,
 *  times rank, supply x morale, and (for a levy) the ground. One cap. */
export function commandCap(typeId, mods = {}) {
  const t = TYPE_BY_ID[typeId] || TYPE_BY_ID.knights;
  const rankMul = Math.max(1, Number(mods.rankMul) || 1);
  const wing = Math.max(0.45, Math.min(1.6, mods.wingScale == null ? 1 : Number(mods.wingScale) || 1));
  const ground = t.id === 'levy' ? levyScale(mods.groundId) : 1;
  return Math.max(1, Math.round(t.size * rankMul * wing * ground));
}

/** The old 6-and-12 brackets, scaled so any company fills at the same pace. */
export function accrualBands(cap) {
  const q = Math.max(1, (cap | 0) || 24) / 24;
  const low = Math.max(2, Math.round(6 * q));
  const mid = Math.max(low + 1, Math.round(12 * q));
  return { low, mid };
}

export function levyScale(groundId) {
  if (groundId == null || groundId === '') return 1;
  const n = LEVY_GROUND[groundId];
  return typeof n === 'number' ? n : 1;
}

export function levyGroundId(ground) {
  const f = ground && ground.locale && ground.locale.formation;
  if (f && f.id) return f.id;
  if (ground && ground.source === 'plane') return 'plane';
  if (ground && ground.source === 'noise') return 'plains';
  return null;
}

/** The stamped siege levy, scaled by this ground. Pivotal lifts both sides. */
export function levyTurnedOut(stamped, groundId, pivotal) {
  const base = Math.max(0, stamped | 0);
  if (!base) return 0;
  const lift = pivotal ? LEVY_PIVOTAL : 1;
  return Math.max(1, Math.round(base * levyScale(groundId) * lift));
}

/**
 * Hastily cobbled gear, from faction power only. Not written on the house.
 * Street clothes and a pitchfork, up to leather and a bill: the bottom of a
 * retainer's kit, never the pack. `bling` is one brass nail, not a harness.
 */
/**
 * V1167_LEVY_TIERS — the steps of the cobbled gear, on the board's own power scale. 11.65 stepped at sqrt(power)
 * 8 and 22, i.e. power 64 and 484. Measured (_out/claude-v1167/probe_levy_shields_v1167.mjs, 4 seeds x 0/90/300
 * board ticks, 323 houses): powers run 8-36 at the start and reach about 100 after ten seasons; 282 levies were
 * pitchforks, 41 had the nail, and none ever reached leather. The steps now sit inside that range, so a middling
 * house shows the nail and a great one the leather, as asked.
 */
export const LEVY_HEM = 30;
export const LEVY_LEATHER = 60;
export function levyGear(power) {   // V1165_LEVY_BLING
  const p = Math.max(0, Number(power) || 0);
  if (p < LEVY_HEM) return { tier: 0, weapon: 'pitchfork', cloth: 'street', bling: 0, line: 'street clothes, a pitchfork' };
  if (p < LEVY_LEATHER) return { tier: 1, weapon: 'spear', cloth: 'hem', bling: 1, line: 'a hem of cloth, a short spear' };
  return { tier: 2, weapon: 'bill', cloth: 'leather', bling: 1, line: 'leather, a bill, one buckle' };
}

function levySum(arr) {
  return (arr || []).reduce((n, u) => n + ((u && u.men) | 0), 0);
}

function scaleLevyFig(fig, groundId, pivotal) {
  if (!fig || fig.company || fig._levyDressed) return false;
  if ((fig.kind | 0) !== LEVY_KIND || !((fig.men | 0) > 0)) return false;
  fig.men = levyTurnedOut(fig.men, groundId, pivotal);
  fig._levyDressed = true;
  return true;
}

/**
 * Open fields only. A fort keeps the levy armyOf already stamped.
 * A war picture peels that levy out beside the banner so the thousands read
 * as the countryside. A host picture already has the levy as its own company.
 */
export function dressOpenLevies(scene, ground) {
  if (!scene || scene.fortified) return scene;
  const groundId = levyGroundId(ground);
  const pivotal = scene.kind === 'war' || (((scene.menA | 0) + (scene.menB | 0)) >= PIVOTAL_MEN);
  let touched = false;
  const dressSide = (list) => {
    if (!Array.isArray(list)) return;
    const extra = [];
    for (const fig of list) {
      if (!fig) continue;
      if (Array.isArray(fig.army)) {
        for (const w of fig.army) {
          if (!w || w.company || w._levyDressed || (w.kind | 0) !== LEVY_KIND || !((w.men | 0) > 0)) continue;
          const was = w.men | 0;
          const next = levyTurnedOut(was, groundId, pivotal);
          w.men = next;
          w._levyDressed = true;
          fig.men = Math.max(1, (fig.men | 0) - was);
          extra.push({
            glyph: 'i', color: fig.color, name: 'the peasant levy', job: 'the peasant levy',
            kind: LEVY_KIND, form: 0, men: next, _levyDressed: true,
            levyGear: w.levyGear || null, livery: fig.livery || null, arms: fig.arms || null,
            act: { kind: 'waver', glyph: '?', color: '#c9a86a', verb: 'wavers', name: 'the peasant levy' },
          });
          touched = true;
        }
      } else if (scaleLevyFig(fig, groundId, pivotal)) touched = true;
    }
    if (extra.length) list.push.apply(list, extra);
  };
  dressSide(scene.left);
  dressSide(scene.right);
  if (!touched) return scene;
  scene.menA = levySum(scene.left);
  scene.menB = levySum(scene.right);
  if (typeof scene.scaleLine === 'string' && scene.scaleLine.indexOf(' against ') >= 0) {
    const head = scene.scaleLine.split('. ')[0];
    scene.scaleLine = head + '. ' + scene.menA.toLocaleString('en-US') + ' against ' + scene.menB.toLocaleString('en-US') + '.';
  }
  return scene;
}

export function menWord(n) {
  const m = Math.max(0, n | 0);
  if (m < 1000) return `${m} men`;
  if (m < 10000) return `${(Math.round(m / 100) * 100).toLocaleString('en-US')} men`;
  return `${(Math.round(m / 1000) * 1000).toLocaleString('en-US')} men`;
}

export function selfCheck() {
  const problems = [];
  // the scheme's own table (§2C)
  const want = [[8, 2546], [26, 4589], [41, 5763], [517, 20464], [2000, 40249], [8042, 80710]];
  for (const [p, m] of want) {
    const got = menOfHouse(p);
    if (Math.abs(got - m) > 2) problems.push(`power ${p} fields ${got} men, the scheme says ~${m}`);
  }
  if (menOfHouse(100, 0.5) !== Math.round(menOfHouse(100) / 2)) problems.push('supply × morale does not thin the house');
  if (menOfNest(5) !== 40 || menOfNest(25) !== 200) problems.push('a nest is not 8 men a point');
  {   // V1173_NEST_DICE — a third each of 5, 8, 15; about 1 in 50 at 43 to 64
    const seen = { 5: 0, 8: 0, 15: 0, rare: 0 };
    let lo = 99, hi = 0;
    for (let i = 0; i < 5000; i++) {
      const h = Math.imul(i + 1, 2654435761) >>> 0;
      const p = nestMenPerPoint(h);
      if (p >= 43) { seen.rare++; lo = Math.min(lo, p); hi = Math.max(hi, p); } else seen[p]++;
    }
    if (!(seen.rare > 50 && seen.rare < 160) || lo < 43 || hi > 64) problems.push(`the rare nest tier is not 1 in 50 at 43-64 (${seen.rare}, ${lo}-${hi})`);
    if ([5, 8, 15].some((k) => !(seen[k] > 1400 && seen[k] < 1900))) problems.push('the three nest tiers are not a third each');
  }
  // the share keeps the total, keeps each wing's order, and leaves counted men alone
  const wings = [{ strength: 10 }, { strength: 30 }, { strength: 2, men: 6 }];
  stampMen(wings, 4000);
  if (wings[0].men + wings[1].men !== 4000) problems.push(`the share lost men: ${wings[0].men} + ${wings[1].men}`);
  if (!(wings[1].men > wings[0].men)) problems.push('a stronger wing got fewer men');
  if (wings[2].men !== 6) problems.push('a counted company was re-counted');
  if (wings[0].strength !== 10) problems.push('the share touched strength');
  // units fill to their type's size
  const u = unitsOf(250, 'foot');
  if (u.length !== 3 || u[0].men !== 100 || u[2].men !== 50) problems.push('foot did not cut into units of 100');
  if (unitsOf(30, 'knights').length !== 2) problems.push('knights did not cut into units of 24');
  if (worthOf(24, 'knights') !== worthOf(120, 'foot')) problems.push('a knight is not worth five spearmen');
  if (typeOfWing('horse').id !== 'lighthorse' || typeOfWing('nonsense').id !== 'foot') problems.push('wings read as the wrong type');
  if (markScale(9).scale !== 'man' || markScale(4600).scale !== 'host' || markScale(80000).scale !== 'war') problems.push('marks do not follow the headcount');
  if (menWord(4589) !== '4,600 men' || menWord(80710) !== '81,000 men') problems.push(`menWord: ${menWord(4589)} / ${menWord(80710)}`);
  if (menK(800) !== '800' || menK(2200) !== '2.2k') problems.push('menK: ' + menK(800) + ' / ' + menK(2200));
  if (!(levyScale('plains') > levyScale('pass')) || !(levyScale('plains') > levyScale('swamp'))) problems.push('open country did not out-call a pass');
  const ordinary = levyTurnedOut(2000, 'plains', false);
  const barren = levyTurnedOut(2000, 'pass', false);
  const great = levyTurnedOut(2000, 'plains', true);
  if (!(ordinary > barren) || !(great > ordinary)) problems.push('the levy did not scale by ground and by the great day: ' + barren + ' / ' + ordinary + ' / ' + great);
  if (levyTurnedOut(2000, 'plains', false) !== levyTurnedOut(2000, 'plains', false)) problems.push('the two sides did not read one levy');
  const low = levyGear(8), mid = levyGear(40), high = levyGear(90);   // V1167_LEVY_TIERS — the board's own scale
  if (low.bling || low.weapon !== 'pitchfork' || low.cloth !== 'street') problems.push('a weak house was not in street clothes');
  if (!mid.bling || mid.weapon !== 'spear') problems.push('a middling house levy has no nail');
  if (high.cloth !== 'leather' || high.weapon !== 'bill' || !high.bling) problems.push('a great house levy did not stop at leather');
  const fort = { fortified: true, kind: 'host', menA: 4000, menB: 4000, left: [{ kind: 4, men: 2000 }], right: [{ kind: 4, men: 2000 }] };
  dressOpenLevies(fort, { locale: { formation: { id: 'plains' } } });
  if (fort.left.length !== 1 || fort.left[0].men !== 2000 || fort.right[0].men !== 2000) problems.push('a fortified field dressed a second levy');
  const open = {
    kind: 'host', menA: 4000, menB: 4000, scaleLine: 'each mark is a host. 4,000 against 4,000.',
    left: [{ kind: 4, men: 2000 }, { kind: 0, men: 2000, company: false }, { kind: 4, men: 40, company: true }],
    right: [{ kind: 4, men: 2000 }, { kind: 0, men: 2000 }],
  };
  dressOpenLevies(open, { locale: { formation: { id: 'pass' } } });
  if (open.left.length !== 3 || open.left[0].men !== barren || open.left[2].men !== 40) problems.push('an open field did not scale only the countryside levy');
  if (open.right[0].men !== open.left[0].men) problems.push('the two sides took different levies off the same ground');
  const war = {
    kind: 'war', menA: 30000, menB: 30000, scaleLine: 'each mark is a house in the field. 30,000 against 30,000.',
    left: [{ men: 30000, color: '#fff', army: [{ kind: 4, men: 2000, levyGear: mid }, { kind: 0, men: 28000 }] }],
    right: [{ men: 30000, color: '#aaa', army: [{ kind: 4, men: 2000, levyGear: mid }, { kind: 0, men: 28000 }] }],
  };
  dressOpenLevies(war, { locale: { formation: { id: 'plains' } } });
  if (war.left.length !== 2 || war.right.length !== 2) problems.push('a great day did not stand the levy beside the banner');
  if (war.left[1].men !== great || war.right[1].men !== great || war.left[1].levyGear !== mid) problems.push('the great day did not call the same high levy on both sides');
  if (war.left[0].men !== 28000) problems.push('the banner still counted the peasants twice');
  if (commandCap('knights') !== 24) problems.push('a knight company is not 24');
  if (commandCap('knights', { rankMul: 1 + 16 / 24 }) !== 40) problems.push('rank did not raise the company the way it used to');
  if (commandCap('foot') !== 100 || commandCap('flyers') !== 12 || commandCap('levy') !== 120) problems.push('the company cap is not the troop type');
  if (!(commandCap('levy', { groundId: 'plains' }) > commandCap('levy', { groundId: 'pass' }))) problems.push('levy ground did not change the company');
  const bands = accrualBands(24);
  if (bands.low !== 6 || bands.mid !== 12) problems.push('the old accrual pace moved');
  if (!(accrualBands(commandCap('foot')).low > bands.low)) problems.push('a larger company did not keep the same pace');
  return problems;
}
