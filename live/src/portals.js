/**
 * V1163_PORTAL — a town's low ring, and the dark at a siege.
 *
 * Most towns can receive you (HAVE). A nest-town is too new for a short
 * while, and a broken ring cannot. The rest of the misses are one fizzle
 * in six spoken causes, not six gates stacked.
 *
 * The Unmaking pulls the rider off only when that town really stands on
 * the dark's lip. Walking there, and seeing it, is a lock, after a while.
 * A beam from another plane tells you nothing: the same lip, and a rare seed.
 * Leaving autoresolves the siege from the field as it stands.
 */
export const HAVE = 0.85;
export const YOUNG_DAYS = 3;
export const GRACE = 48;
export const BEAM_DARK = 16;
export const FIZZLE = [
  { id: 'key', line: 'The ring is up, and it will not take you. The key is not turned.' },
  { id: 'yard', line: 'The gate-yard is torn up. Nothing can come through it.' },
  { id: 'stones', line: 'The wrights have the stones down, and not yet set.' },
  { id: 'band', line: 'A band is still in the streets. The ring stays shut.' },
  { id: 'hands', line: 'The house changed hands today. The way is shut.' },
  { id: 'morning', line: 'The work was begun this morning. It is not open.' },
];

export function young(site, day) {
  if (!site || site.portalFrom !== 'nest') return false;
  return ((day | 0) - (site.foundedDay | 0)) < YOUNG_DAYS;
}

export function hurt(site) {
  return !!(site && (site.portalBroke || site.portalHurt));
}

/** roll is 0..1. Under HAVE the ring receives you. */
export function hasPortal(site, day, roll) {
  if (!site) return { up: false, why: { id: 'none', line: 'There is no town to receive you.' } };
  if (young(site, day)) return { up: false, why: { id: 'young', line: 'The town is barely begun. It has no ring yet.' } };
  if (hurt(site)) return { up: false, why: { id: 'hurt', line: 'The ring was broken with the walls. It cannot receive you.' } };
  const u = Number(roll);
  const r = Number.isFinite(u) ? u : 0;
  if (r >= HAVE) {
    const i = Math.abs(Math.floor(r * 1000)) % FIZZLE.length;
    return { up: false, why: FIZZLE[i] };
  }
  return { up: true, why: null };
}

/**
 * leagues: town file minus columns already eaten. 0 or 1 is the lip.
 * lip: the dark has moved at least a league (a fresh map is not the storm).
 * walked: you came overland and could see the line.
 */
export function farPleaChance(rung) {
  return Math.min(0.22, 0.08 + 0.03 * Math.max(0, rung | 0));
}

export function darkPress(opts) {
  const o = opts || {};
  const leagues = o.leagues | 0;
  if (!o.lip || leagues > 1) return { exit: false, grace: 0, why: 'far' };
  if (o.walked) return { exit: true, grace: GRACE, why: 'seen' };
  if (((o.roll | 0) >>> 0) % BEAM_DARK === 0) return { exit: true, grace: GRACE, why: 'blind' };
  return { exit: false, grace: 0, why: 'spared' };
}

function menUp(arr) {
  return (arr || []).reduce((n, u) => n + (u && u.men > 0 && !u.broken ? u.men : 0), 0);
}

/**
 * The siege, as it stands, when the rider is taken off it.
 * Walls, gate, breaches and the plaza are nine tenths of the verdict.
 * The men still in hand are the rest. 'taken' or 'held', for the
 * aftermath the field already has. No second prize table.
 */
export function leaveResolve(bf) {
  const siege = bf && bf.siege;
  if (!siege) return 'held';
  const atk = siege.attacker === 'left' ? bf.left : bf.right;
  const def = siege.defender === 'left' ? bf.left : bf.right;
  const living = (u) => !!(u && u.men > 0 && !u.broken);
  if (!(def || []).some(living)) return 'taken';
  if (!(atk || []).some(living)) return 'held';
  const a = menUp(atk);
  const d = menUp(def);
  const menShare = (a + d) > 0 ? a / (a + d) : 0.5;
  const segs = siege.segs || [];
  const wall = segs.length
    ? segs.reduce((n, g) => n + (g && g.hp0 > 0 ? g.hp / g.hp0 : 1), 0) / segs.length
    : 1;
  const gate = siege.gate && siege.gate.hp0 > 0 ? 1 - siege.gate.hp / siege.gate.hp0 : 0;
  const breaches = segs.length ? segs.filter((g) => g && g.breached).length / segs.length : 0;
  const need = siege.plaza && siege.plaza.need > 0 ? siege.plaza.need : 12;
  const plaza = siege.plaza ? Math.min(1, (siege.plaza.hold || 0) / need) : 0;
  const press = 0.34 * (1 - wall) + 0.22 * gate + 0.18 * breaches + 0.16 * plaza + 0.10 * menShare;
  return press >= 0.42 ? 'taken' : 'held';
}

export function selfCheck() {
  const problems = [];
  const plain = { name: 'Ash' };
  if (!hasPortal(plain, 10, 0).up) problems.push('a settled town refused a clear ring');
  if (hasPortal(plain, 10, 0.85).up) problems.push('the fizzle did not miss');
  const miss = hasPortal(plain, 10, 0.85);
  if (!miss.why || !FIZZLE.some((f) => f.id === miss.why.id)) problems.push('a miss names no cause');
  const nest = { portalFrom: 'nest', foundedDay: 4 };
  if (hasPortal(nest, 5, 0).up) problems.push('a new nest-town already had a ring');
  if (!hasPortal(nest, 7, 0).up) problems.push('a nest-town kept its ring shut past the short while');
  if (hasPortal({ portalBroke: true }, 9, 0).up) problems.push('a broken ring still received');
  if (FIZZLE.length !== 6) problems.push('the fizzle does not have six causes');
  if (HAVE !== 0.85) problems.push('the ring is not up for most towns');
  if (farPleaChance(0) !== 0.08 || !(farPleaChance(5) > farPleaChance(0))) problems.push('a far plea does not stay rare');
  if (!darkPress({ walked: true, lip: true, leagues: 1 }).exit) problems.push('walking onto the dark line was not a lock');
  if (darkPress({ walked: true, lip: true, leagues: 1 }).grace !== GRACE) problems.push('the fight did not last a while');
  if (darkPress({ walked: true, lip: true, leagues: 4 }).exit) problems.push('a far dark pulled a rider who could see it');
  if (darkPress({ walked: true, lip: false, leagues: 0 }).exit) problems.push('a fresh map was treated as the storm');
  if (darkPress({ walked: false, lip: true, leagues: 1, roll: 1 }).exit) problems.push('a beam onto the dark was not rare');
  if (!darkPress({ walked: false, lip: true, leagues: 1, roll: 0 }).exit) problems.push('a blind beam never met the dark');
  if (darkPress({ walked: false, lip: true, leagues: 6, roll: 0 }).exit) problems.push('a beam invented a dark that was not there');
  const fresh = {
    left: [{ men: 200, broken: false }], right: [{ men: 200, broken: false }],
    siege: {
      attacker: 'left', defender: 'right',
      segs: [{ hp: 100, hp0: 100, breached: false }],
      gate: { hp: 100, hp0: 100 }, plaza: { hold: 0, need: 12 },
    },
  };
  if (leaveResolve(fresh) !== 'held') problems.push('a fresh assault was counted as taken');
  const winning = {
    left: [{ men: 180, broken: false }], right: [{ men: 80, broken: false }],
    siege: {
      attacker: 'left', defender: 'right',
      segs: [{ hp: 20, hp0: 100, breached: true }, { hp: 30, hp0: 100, breached: false }],
      gate: { hp: 0, hp0: 100 }, plaza: { hold: 8, need: 12 },
    },
  };
  if (leaveResolve(winning) !== 'taken') problems.push('a broken gate and a failing wall were not taken');
  const deadDef = {
    left: [{ men: 40, broken: false }], right: [{ men: 0, broken: false }],
    siege: { attacker: 'left', defender: 'right', segs: [{ hp: 100, hp0: 100 }], gate: { hp: 100, hp0: 100 }, plaza: { hold: 0, need: 12 } },
  };
  if (leaveResolve(deadDef) !== 'taken') problems.push('a side with nobody left was not taken');
  const deadAtk = {
    left: [{ men: 0, broken: true }], right: [{ men: 40, broken: false }],
    siege: { attacker: 'left', defender: 'right', segs: [{ hp: 10, hp0: 100, breached: true }], gate: { hp: 0, hp0: 100 }, plaza: { hold: 12, need: 12 } },
  };
  if (leaveResolve(deadAtk) !== 'held') problems.push('an assault with nobody left was counted as taken');
  return problems;
}
