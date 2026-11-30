// ============================================================================
// CASUALTIES — who falls and who is hurt when the company fights. v11.08.
//
// Douglas, 2026-10-18: "when clearing a central town of a barbarian (red)
// region: you correctly lose hitpoints if you don't immediately win, but it
// wrongly never lets any retainers die and always the same retainer is 'badly
// hurt' instead of truly having random casualty results as if it was a total
// war battle" — "look for where we are failing to have a possibility of
// random small casualties including rarely retainers when fighting small red
// armies on the overland map too, those would have consequences just lesser
// unless the free roaming red army is BIG which SOMETIMES will happen" —
// "that includes the missions to the section-symbol … where the errand is to
// FIGHT something" — "in the edge-cases you can be super badly unlucky and
// lose several retainers or a total party kill but if youre more powerful
// than the bandits this is astronomically rare. … scale that to size
// realistically and sensibly please, but put it in".
//
// MEASURED (game.js before v11.08): the nest storm and the reprisal column hurt
// `party.find(p => p.alive && p.id !== 'footman')` — the FIRST such follower,
// always the same one — and floored them at 1 HP, so nobody could die. A
// war-band falling on you and a town errand's fight hurt the rider alone, and
// winning cost nobody anything. The Total-War aftermath floored every
// follower at 1 HP and spliced the FIRST n men off the muster.
//
// THE RULE: everything scales with the force ratio f = theirs / yours, the
// same strengths the road's clash compared.
//
//   Each person (retainer or soldier; the rider is the caller's HP) is STRUCK
//   with a chance:  won  0.12 × f²   (f ¼ ≈ 0.75%, even 12%, cap 35%)
//                   lost 0.20 × f    (floor 8%, cap 60%)
//   A struck person FALLS with a chance, else is hurt (¼ to ¾ of their hit
//   points, never below one):
//                   soldier  won 25%, lost 40%;  retainer won 5%, lost 15%;
//                   both × (1 + ½ × (f − 1)) when outnumbered.
//   A ROUT is the edge case, on a loss only: 0.002 × f³ (f ½ ≈ 0.03%, even
//   0.2%, two to one 1.6%, five to one 25%). Then nine in ten are struck,
//   most of them fall, and the rider falls with them one time in two: a
//   total party kill is possible, and only plausible far outnumbered.
//
// Rolls are per person, so who is struck is never the same one by rule, and
// a wipe when you were the stronger side is astronomically rare (six
// retainers lost in a won fight at f ¼ is about (0.0075 × 0.05)^6 ≈ 3e-21).
// Pure: a seeded rng in, who fell and who was hurt out, the people marked.
// ============================================================================

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** How hard a fight bites, from the two road strengths and the outcome. */
export function biteOf(mine, theirs, won) {
  const m = Math.max(1, Number(mine) || 1), t = Math.max(1, Number(theirs) || 1);
  const f = t / m;
  const strike = won ? clamp(0.12 * f * f, 0.0005, 0.35) : clamp(0.20 * f, 0.08, 0.6);
  const out = 1 + 0.5 * Math.max(0, f - 1);
  const fall = {
    muster: clamp((won ? 0.25 : 0.40) * out, 0, 0.85),
    party: clamp((won ? 0.05 : 0.15) * out, 0, 0.6),
  };
  const rout = won ? 0 : clamp(0.002 * f * f * f, 0, 0.25);
  return { f, strike, fall, rout, big: t >= 2 * m && t >= 12 };
}

/**
 * Roll the casualties. `party` are the retainers (alive, hp, hpMax, name),
 * `muster` the soldiers. Marks the struck: the fallen get alive=false and hp
 * 0, the hurt lose hit points. Returns { dead, hurt, routed, riderFalls }:
 * dead/hurt are lists of { who, where: 'party'|'muster', bad }.
 */
export function rollCasualties({ party, muster, bite, rng }) {
  const r = typeof rng === 'function' ? rng : Math.random;
  const routed = bite.rout > 0 && r() < bite.rout;
  const strike = routed ? 0.9 : bite.strike;
  const fall = routed ? { party: 0.6, muster: 0.8 } : bite.fall;
  const dead = [], hurt = [];
  // a field battle strikes its soldiers at its own measured loss share and
  // its retainers at another (bite.strikeBy); the road strikes all alike
  const strikeOf = (where) => (routed ? strike : (bite.strikeBy && bite.strikeBy[where] != null ? bite.strikeBy[where] : strike));
  const strikeOne = (who, where) => {
    if (!who || who.alive === false) return;
    if (r() >= strikeOf(where)) return;
    if (r() < fall[where]) {
      who.alive = false;
      who.hp = 0;
      dead.push({ who, where });
      return;
    }
    const cap = Math.max(1, (who.hpMax | 0) || (who.hp | 0) || 10);
    const share = 0.25 + r() * 0.5;
    const lost = Math.max(1, Math.round(cap * share));
    who.hp = Math.max(1, ((who.hp | 0) || cap) - lost);
    hurt.push({ who, where, bad: share >= 0.5 });
  };
  for (const c of party || []) strikeOne(c, 'party');
  for (const s of muster || []) strikeOne(s, 'muster');
  const riderFalls = routed && r() < 0.5;
  return { dead, hurt, routed, riderFalls };
}

/**
 * A Total-War field's bite, from the share of the side's men it lost
 * (`lossFrac`, the battle's own count). Soldiers of the muster are struck at
 * that share and a struck soldier falls, so the expected dead is the same
 * count the field reported, but WHO falls is rolled. Retainers are struck
 * more lightly and fall rarely, more often as the loss grows.
 */
export function fieldBite(lossFrac) {
  const L = clamp(Number(lossFrac) || 0, 0, 0.95);
  return {
    strike: L,
    strikeBy: { muster: L, party: clamp(L * 1.2, 0, 0.9) },
    fall: { muster: 1, party: clamp(0.08 + L * 0.5, 0, 0.5) },
    rout: 0,
  };
}

/** The casualties in one sentence, or '' when nobody was touched. */
export function casualtyLine(res) {
  if (!res) return '';
  const name = (x) => (x.who && (x.who.name || x.who.role)) || 'a man';
  const parts = [];
  if (res.routed) parts.push('the company breaks and is cut down as it runs');
  const deadParty = res.dead.filter((d) => d.where === 'party');
  const deadMuster = res.dead.filter((d) => d.where === 'muster').length;
  if (deadParty.length) parts.push(`${deadParty.map(name).join(', ')} ${deadParty.length === 1 ? 'falls' : 'fall'}`);
  if (deadMuster) parts.push(`${deadMuster} of the muster ${deadMuster === 1 ? 'falls' : 'fall'}`);
  const hurtParty = res.hurt.filter((h) => h.where === 'party');
  const hurtMuster = res.hurt.filter((h) => h.where === 'muster').length;
  if (hurtParty.length) parts.push(hurtParty.map((h) => `${name(h)} ${h.bad ? 'badly hurt' : 'hurt'}`).join(', '));
  if (hurtMuster) parts.push(`${hurtMuster} of the muster hurt`);
  return parts.length ? `Casualties: ${parts.join('; ')}.` : '';
}

export function selfCheck() {
  const problems = [];
  let s = 12345;
  const rng = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216; };
  const company = () => ({
    party: Array.from({ length: 6 }, (_, i) => ({ name: `R${i}`, alive: true, hp: 30, hpMax: 30 })),
    muster: Array.from({ length: 20 }, (_, i) => ({ name: `M${i}`, alive: true, hp: 10, hpMax: 10 })),
  });
  const tally = (mine, theirs, won, n) => {
    const t = { partyDead: 0, musterDead: 0, touched: new Set(), quiet: 0, wipes: 0, routs: 0, riders: 0 };
    for (let i = 0; i < n; i++) {
      const c = company();
      const res = rollCasualties({ ...c, bite: biteOf(mine, theirs, won), rng });
      const pd = res.dead.filter((d) => d.where === 'party').length;
      t.partyDead += pd;
      t.musterDead += res.dead.filter((d) => d.where === 'muster').length;
      for (const x of res.dead.concat(res.hurt)) if (x.where === 'party') t.touched.add(x.who.name);
      if (!res.dead.length && !res.hurt.length) t.quiet++;
      if (pd === 6) t.wipes++;
      if (res.routed) t.routs++;
      if (res.riderFalls) t.riders++;
      for (const p of c.party) if (p.alive && p.hp < 1) problems.push('a living retainer was left below one');
    }
    return t;
  };
  const strongWin = tally(32, 8, true, 2000);    // f ¼, you are four times their strength
  const evenLoss = tally(12, 12, false, 2000);
  const bigLoss = tally(10, 50, false, 2000);    // f 5: a big roaming red army
  if (!(strongWin.partyDead > 0)) problems.push('a won fight never cost a retainer, not even rarely');
  if (strongWin.partyDead > 20) problems.push(`a strong win cost ${strongWin.partyDead} retainers in 2,000 fights`);
  if (strongWin.wipes || strongWin.routs || strongWin.riders) problems.push('a strong win wiped the company');
  if (!(strongWin.partyDead < evenLoss.partyDead && evenLoss.partyDead < bigLoss.partyDead)) problems.push(`retainer deaths do not grow with the fight: ${strongWin.partyDead} / ${evenLoss.partyDead} / ${bigLoss.partyDead}`);
  if (!(strongWin.musterDead < evenLoss.musterDead && evenLoss.musterDead < bigLoss.musterDead)) problems.push('muster deaths do not grow with the fight');
  if (evenLoss.touched.size < 6) problems.push('the same retainer is struck every time');
  if (!(strongWin.quiet > 1500)) problems.push(`a strong win is not usually clean (${strongWin.quiet} of 2,000)`);   // 26 people at ~0.75% each: about 82% clean
  if (!(bigLoss.routs > 200 && bigLoss.wipes > 0 && bigLoss.riders > 0)) problems.push(`five to one never ends in a rout and a wipe (${bigLoss.routs} routs, ${bigLoss.wipes} wipes)`);
  if (!(evenLoss.routs < 20)) problems.push(`an even loss routs too often (${evenLoss.routs} in 2,000)`);
  if (biteOf(10, 50, false).big !== true || biteOf(10, 14, false).big !== false) problems.push('a big foe is not read as big');
  const line = casualtyLine({ dead: [{ who: { name: 'Brannoc' }, where: 'party' }, { who: {}, where: 'muster' }], hurt: [{ who: { name: 'Ysolde' }, where: 'party', bad: true }] });
  if (line !== 'Casualties: Brannoc falls; 1 of the muster falls; Ysolde badly hurt.') problems.push(`the line reads "${line}"`);
  if (casualtyLine({ dead: [], hurt: [] }) !== '') problems.push('a clean fight reported casualties');
  return problems;
}
