// ============================================================================
// WARDENS — the minibosses and bosses of the Nine Planes.
//
// ── WHY THEY EXIST (the plot earns them) ───────────────────────────────────
// The Seal was driven into the multiverse with nine stanchions, and a stanchion
// that anyone can walk up to is not a stanchion. So the setters left WARDENS on
// them: things bound to a stanchion, awake only as long as it is. That is why
// they cannot simply be killed on the approach, and why killing one *loosens
// the plane* — the Chronicle records a warden's fall as a stanchion event.
//
// Minor wardens (STANCHION-WARDS) hold the shallow planes. Greater wardens
// (SEAL-WARDENS) hold the deep ones. Both were made by the same hands, which is
// why they share a rhythm.
//
// ── THE FIGHT (the design brief, made mechanical) ──────────────────────────
// A warden is BRACED by default and takes almost nothing. The only thing that
// breaks a brace is a charge arriving at real speed — the same verb the wards
// answer to. A successful charge STAGGERS it, opening a BREACH window of a few
// turns in which it is soft. When the breach closes it goes to WRATH: a few
// turns of very high damage in a radius, during which standing anywhere near it
// is fatal. So the loop is:
//
//        build speed  →  CHARGE  →  hit it in the breach  →  RUN
//        →  build speed again  →  charge again  →  …
//
// which is exactly the game's core loop, with the volume turned up. A warden
// takes several cycles. You cannot brute-force one; you cannot stand and trade.
//
// ── REPLAYABILITY ──────────────────────────────────────────────────────────
// There are far more wardens than a run has planes, and each run DRAWS a
// different set from the pool, seeded off the run seed (`rollWardens`). Two
// sessions on the same planes meet different wardens with different tricks.
// ============================================================================

// `braceCycles`  how many charge→breach→wrath cycles it takes at par
// `breach`       turns the soft window stays open after a stagger
// `wrath`        turns of danger that follow the breach closing
// `wrathRadius`  how far its wrath reaches
// `quirk`        the one thing this warden does that no other does
export const WARDENS = [
  // ---- STANCHION-WARDS (minibosses, shallow planes) ---------------------
  {
    id: 'ward_hollowlance', tier: 'minor', name: 'The Hollow Lance',
    glyph: 'Ϯ', color: '#cfd6de', arcana: 'aether',
    hpMult: 5.0, atkMult: 1.6, braceCycles: 3, breach: 3, wrath: 4, wrathRadius: 2,
    quirk: 'reflect',
    lore: 'A lance with no rider, standing point-down in the stanchion. It has been on guard so long it has forgotten it was ever held.',
    onBreach: 'The lance rings and tips. Now.',
    onWrath: 'It rights itself and begins to turn. Get out.',
  },
  {
    id: 'ward_ashenmare', tier: 'minor', name: 'The Ashen Mare',
    glyph: 'Ϟ', color: '#ff9d5c', arcana: 'ember',
    hpMult: 4.6, atkMult: 1.7, braceCycles: 3, breach: 3, wrath: 3, wrathRadius: 3,
    quirk: 'burn',
    lore: 'Somebody’s mount, left tethered to the stanchion when its rider went down. It has been burning ever since and has not once lain down.',
    onBreach: 'Its flank opens. Strike.',
    onWrath: 'It throws its head back and the ground takes fire.',
  },
  {
    id: 'ward_tallyman', tier: 'minor', name: 'The Tallyman',
    glyph: 'ⱪ', color: '#e8c268', arcana: 'aether',
    hpMult: 5.4, atkMult: 1.3, braceCycles: 4, breach: 4, wrath: 3, wrathRadius: 2,
    quirk: 'toll',
    lore: 'A Bureau warden. It does not attack so much as ASSESS, and the assessment is deducted. It has never once been audited.',
    onBreach: 'It loses its place in the ledger. Strike now.',
    onWrath: 'It finds its place. Interest is applied.',
  },
  {
    id: 'ward_rimewidow', tier: 'minor', name: 'The Rime Widow',
    glyph: 'ϰ', color: '#bfe9ff', arcana: 'rime',
    hpMult: 4.8, atkMult: 1.5, braceCycles: 3, breach: 3, wrath: 4, wrathRadius: 3,
    quirk: 'freeze',
    lore: 'It spun something across the stanchion a long age ago, and has been keeping the web cold ever since.',
    onBreach: 'The web parts. Ride in.',
    onWrath: 'The cold comes down like a lid.',
  },
  {
    id: 'ward_greenhusk', tier: 'minor', name: 'The Green Husk',
    glyph: 'Ϫ', color: '#a8e05f', arcana: 'verdure',
    hpMult: 5.6, atkMult: 1.4, braceCycles: 3, breach: 4, wrath: 3, wrathRadius: 2,
    quirk: 'regrow',
    lore: 'The wood grew over the stanchion, then grew a warden to keep the wood. It regrows what you take unless you take it fast.',
    onBreach: 'The bark splits. Now, before it knits.',
    onWrath: 'It closes over, and thorns come with it.',
  },
  {
    id: 'ward_gloamhound', tier: 'minor', name: 'The Gloam Hound',
    glyph: 'ϩ', color: '#a98fc7', arcana: 'umbra',
    hpMult: 4.4, atkMult: 1.8, braceCycles: 3, breach: 2, wrath: 3, wrathRadius: 2,
    quirk: 'blink',
    lore: 'It runs the stanchion’s perimeter and has never been seen to arrive anywhere. It is simply where it now is.',
    onBreach: 'It mis-steps. That is the whole opening.',
    onWrath: 'It is behind you. It was always going to be.',
  },

  // ---- SEAL-WARDENS (full bosses, deep planes) --------------------------
  {
    id: 'seal_brassmagistrate', tier: 'greater', name: 'The Brass Magistrate',
    glyph: 'Ω', color: '#ffd76a', arcana: 'aether',
    hpMult: 9.0, atkMult: 2.0, braceCycles: 5, breach: 3, wrath: 5, wrathRadius: 4,
    quirk: 'toll',
    lore: 'It signed the order that set the Seal, and it has been standing on the paperwork ever since. It will hear your appeal. It will deny it.',
    onBreach: 'The seal on its chest cracks. STRIKE.',
    onWrath: 'JUDGEMENT IS ENTERED. Clear the court.',
  },
  {
    id: 'seal_firstrider', tier: 'greater', name: 'The First Rider',
    glyph: 'Ѭ', color: '#ff7ad9', arcana: 'umbra',
    hpMult: 8.4, atkMult: 2.2, braceCycles: 5, breach: 3, wrath: 4, wrathRadius: 4,
    quirk: 'mirror',
    lore: 'The rider whose name was taken out of the record. They struck the ninth stanchion and were bound to it for the service. They know exactly what you are doing, because they did it.',
    onBreach: 'They rein up. They never rein up.',
    onWrath: 'They come at you at full career. Do not be there.',
  },
  {
    id: 'seal_nodetyrant', tier: 'greater', name: 'The Node Tyrant',
    glyph: '✷', color: '#9fd8ff', arcana: 'aether',
    hpMult: 8.8, atkMult: 1.9, braceCycles: 5, breach: 4, wrath: 4, wrathRadius: 5,
    quirk: 'chain',
    lore: 'Raw arcana that pooled around a stanchion until it began keeping opinions. It is not alive. It is not not alive.',
    onBreach: 'The field collapses inward. Now.',
    onWrath: 'It discharges. The whole plane is briefly a circuit.',
  },
  {
    id: 'seal_thingheld', tier: 'greater', name: 'The Thing The Seal Holds',
    glyph: '⛧', color: '#ff5566', arcana: 'umbra',
    hpMult: 11.0, atkMult: 2.4, braceCycles: 6, breach: 3, wrath: 5, wrathRadius: 5,
    quirk: 'dread',
    lore: 'Not a warden. The reason for the wardens. It is only up here at all because you have been loosening things.',
    onBreach: 'Something in it gives. You will not get many of these.',
    onWrath: 'It notices you properly for the first time.',
  },
  {
    id: 'seal_barrowmarshal', tier: 'greater', name: 'The Barrow Marshal',
    glyph: 'Ѧ', color: '#c9b79a', arcana: 'verdure',
    hpMult: 9.4, atkMult: 1.8, braceCycles: 5, breach: 4, wrath: 4, wrathRadius: 4,
    quirk: 'summon',
    lore: 'It commanded the cavalry that set the stanchions, and it kept the cavalry. All of them. They are still under the field.',
    onBreach: 'The Marshal’s guard falters. Through it.',
    onWrath: 'It calls the muster. The ground answers.',
  },
  {
    id: 'seal_lastostler', tier: 'greater', name: 'The Last Ostler',
    glyph: 'Ψ', color: '#8fd694', arcana: 'verdure',
    hpMult: 8.6, atkMult: 2.0, braceCycles: 5, breach: 3, wrath: 4, wrathRadius: 4,
    quirk: 'unhorse',
    lore: 'The Guild kept one stablemaster back to make sure no rider ever reached the ninth. He has been very good at his job and hates every hour of it.',
    onBreach: 'He steps wrong on the bridle. Take it.',
    onWrath: 'He goes for your girth strap. Ride, do not stand.',
  },

  // ---- v1.40: twelve more, for the Outer Eighteen -----------------------
  // The Nine's wardens were set by people who expected local riders. These
  // were set by people with budgets.
  {
    id: 'ward_receipt', tier: 'minor', name: 'The Receipt',
    glyph: '\u0166', color: '#ffd76a', arcana: 'aether',
    hpMult: 5.2, atkMult: 1.5, braceCycles: 3, breach: 3, wrath: 4, wrathRadius: 3,
    quirk: 'toll',
    lore: 'A warden made entirely of the documentation for a warden. It is complete, correct, and countersigned.',
    onBreach: 'A clause lapses. Now.', onWrath: 'It issues a demand, and the demand has weight.',
  },
  {
    id: 'ward_tidewrack', tier: 'minor', name: 'The Tidewrack',
    glyph: '\u0296', color: '#7fd0c4', arcana: 'rime',
    hpMult: 5.6, atkMult: 1.6, braceCycles: 3, breach: 3, wrath: 4, wrathRadius: 4,
    quirk: 'freeze',
    lore: 'Everything the sea took, in one shape, still going out.',
    onBreach: 'The wrack parts. Ride through it.', onWrath: 'The tide comes back in, all at once.',
  },
  {
    id: 'ward_flywheel', tier: 'minor', name: 'The Flywheel',
    glyph: '\u0398', color: '#ff9a3c', arcana: 'ember',
    hpMult: 5.8, atkMult: 1.7, braceCycles: 4, breach: 2, wrath: 3, wrathRadius: 3,
    quirk: 'reflect',
    lore: 'It stores what you give it. It has been storing for a very long time.',
    onBreach: 'It slips a tooth. Two turns, no more.', onWrath: 'It gives it all back.',
  },
  {
    id: 'ward_clinker', tier: 'minor', name: 'The Clinker King',
    glyph: '\u04ab', color: '#b98fc4', arcana: 'umbra',
    hpMult: 6.0, atkMult: 1.6, braceCycles: 3, breach: 4, wrath: 3, wrathRadius: 3,
    quirk: 'regrow',
    lore: 'Assembled from the cooled slag of a dozen finished worlds, and adding.',
    onBreach: 'A seam opens along its flank.', onWrath: 'It scrapes itself back together, hot.',
  },
  {
    id: 'ward_rest', tier: 'minor', name: 'The Rest',
    glyph: '\u2205', color: '#a8b8ff', arcana: 'aether',
    hpMult: 5.0, atkMult: 1.9, braceCycles: 3, breach: 2, wrath: 4, wrathRadius: 4,
    quirk: 'blink',
    lore: 'In music, the silence is written down too. This is that, given a warden\u2019s duties.',
    onBreach: 'A note. Take it.', onWrath: 'Silence, and the silence is doing something.',
  },
  {
    id: 'ward_lastlink', tier: 'minor', name: 'The Last Link',
    glyph: '\u26d3', color: '#ff8fe0', arcana: 'umbra',
    hpMult: 6.2, atkMult: 1.8, braceCycles: 4, breach: 3, wrath: 4, wrathRadius: 3,
    quirk: 'unhorse',
    lore: 'One link of the chain, standing up. There are a great many links.',
    onBreach: 'The link opens. That is all you get.', onWrath: 'It closes, around whatever is nearest.',
  },

  // ---- greater wardens of the Outer --------------------------------------
  {
    id: 'seal_registrar', tier: 'greater', name: 'The Registrar',
    glyph: '\u01a7', color: '#ffe08a', arcana: 'aether',
    hpMult: 9.6, atkMult: 2.1, braceCycles: 5, breach: 3, wrath: 5, wrathRadius: 5,
    quirk: 'toll',
    lore: 'It keeps the Register. Your entry is in there. So is everyone\u2019s. It has read them all.',
    onBreach: 'It loses its place. STRIKE.', onWrath: 'It finds your entry, and begins to amend it.',
  },
  {
    id: 'seal_drownedadmiral', tier: 'greater', name: 'The Drowned Admiral',
    glyph: '\u0271', color: '#5fb8cc', arcana: 'rime',
    hpMult: 9.2, atkMult: 2.2, braceCycles: 5, breach: 3, wrath: 4, wrathRadius: 5,
    quirk: 'summon',
    lore: 'Went down with a fleet, and kept the fleet. It is still, technically, in command.',
    onBreach: 'The line breaks. Through it.', onWrath: 'It signals the fleet. The fleet answers.',
  },
  {
    id: 'seal_governor', tier: 'greater', name: 'The Governor',
    glyph: '\u0472', color: '#ff7a2c', arcana: 'ember',
    hpMult: 10.0, atkMult: 2.3, braceCycles: 6, breach: 3, wrath: 4, wrathRadius: 5,
    quirk: 'mirror',
    lore: 'The part of the Cog Wastes that decides how fast everything else may go. It has opinions about you.',
    onBreach: 'It over-runs. Now, while it is fast.', onWrath: 'It matches your speed exactly, and exceeds it.',
  },
  {
    id: 'seal_firstfired', tier: 'greater', name: 'The First-Fired',
    glyph: '\u0466', color: '#e08a9c', arcana: 'umbra',
    hpMult: 10.4, atkMult: 2.2, braceCycles: 6, breach: 3, wrath: 5, wrathRadius: 5,
    quirk: 'dread',
    lore: 'The first plane they ever put in a kiln. It remembers being somewhere.',
    onBreach: 'The glaze cracks.', onWrath: 'It is fired again, and this time it is ready.',
  },
  {
    id: 'seal_longnote', tier: 'greater', name: 'The Long Note',
    glyph: '\u2016', color: '#c9d8ff', arcana: 'aether',
    hpMult: 9.8, atkMult: 2.0, braceCycles: 5, breach: 4, wrath: 5, wrathRadius: 6,
    quirk: 'chain',
    lore: 'Held since before there were planes to hold it in. It has not needed to breathe.',
    onBreach: 'The note wavers. That has never happened.', onWrath: 'It resolves, and resolution is very loud.',
  },
  {
    id: 'seal_nailhead', tier: 'greater', name: 'The Nail-Head',
    glyph: '\u26e7', color: '#ff5fb0', arcana: 'umbra',
    hpMult: 12.0, atkMult: 2.5, braceCycles: 7, breach: 3, wrath: 5, wrathRadius: 6,
    quirk: 'dread',
    lore: 'Every chain in the multiverse runs up to nine little planes. This sits on the other end of all of them.',
    onBreach: 'Something gives, a long way up. You feel it at home.',
    onWrath: 'It sets itself. Nine centuries of driving, in one stroke.',
  },
];

export const WARDEN_BY_ID = Object.fromEntries(WARDENS.map((w) => [w.id, w]));

/** What a warden's quirk does, in one line, for the codex and the banner. */
export const QUIRKS = {
  reflect:  'Braced, it returns part of what you spend on it.',
  burn:     'Its wrath leaves the ground burning behind it.',
  toll:     'Its wrath takes essence as well as blood.',
  freeze:   'Its wrath freezes you where you stand — and stationary is death.',
  regrow:   'It heals between breaches. Do not be slow.',
  blink:    'It relocates when breached, so the second charge is never the same.',
  mirror:   'It charges you back, at your own speed.',
  chain:    'Its wrath arcs to your companion as well.',
  summon:   'Its wrath calls up the muster.',
  unhorse:  'Its wrath can knock your momentum to nothing outright.',
  dread:    'Everything it does, it does more of.',
};

/**
 * Draw this run's wardens. STRONG REPLAYABILITY: the pool is much larger than
 * the nine slots, so two runs meet different wardens even on the same planes.
 *
 * Shallow planes (2-5) may get a minor warden; deep planes (6-9) get a greater
 * one. Plane 1 never does — you are still learning what a stride is worth.
 *
 * @param {() => number} rng seeded uniform source (the run seed)
 * @returns {object} { [planeIndex]: wardenDef }
 */
export function rollWardens(rng) {
  const minor = WARDENS.filter((w) => w.tier === 'minor');
  const greater = WARDENS.filter((w) => w.tier === 'greater');
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const mPool = shuffle(minor), gPool = shuffle(greater);
  const out = {};

  // ---- the home NINE (indices 0-8) --------------------------------------
  // 3 or 4 minor wardens through planes 2-6, and ALWAYS a greater one on the
  // Ninth, because the Ninth is the one everybody has heard of.
  const minorSlots = shuffle([1, 2, 3, 4, 5]).slice(0, 3 + (rng() < 0.5 ? 1 : 0));
  let mi = 0;
  minorSlots.forEach((slot) => { if (mPool[mi]) out[slot] = mPool[mi++]; });

  const greatSlots = shuffle([6, 7]).slice(0, 1 + (rng() < 0.6 ? 1 : 0));
  let gi = 0;
  greatSlots.forEach((slot) => { if (gPool[gi]) out[slot] = gPool[gi++]; });
  out[8] = gPool[gi++] || gPool[0];

  // ---- the OUTER EIGHTEEN (indices 9-26) --------------------------------
  // Denser out here: roughly every other plane, and the last three always.
  const outerMinor = shuffle([9, 10, 11, 12, 13, 14, 15, 16, 17])
    .slice(0, 4 + Math.floor(rng() * 3));
  outerMinor.forEach((slot) => { if (mPool[mi]) out[slot] = mPool[mi++]; });

  const outerGreat = shuffle([18, 19, 20, 21, 22, 23])
    .slice(0, 3 + Math.floor(rng() * 2));
  outerGreat.forEach((slot) => { if (gPool[gi]) out[slot] = gPool[gi++]; });

  for (const slot of [24, 25, 26]) {
    if (gPool[gi]) out[slot] = gPool[gi++];
    else if (mPool[mi]) out[slot] = mPool[mi++];
  }

  return out;
}

/** Build the live warden entity for a plane. */
export function makeWarden(def, depth, x, y) {
  const scale = 1 + depth * 0.18;
  const hp = Math.round(14 * def.hpMult * scale);
  return {
    warden: true, def, id: def.id,
    type: def.id, name: def.name,
    glyph: def.glyph, color: def.color, arcana: def.arcana,
    x, y,
    hp, hpMax: hp,
    atk: Math.round(5 * def.atkMult * scale),
    xp: 40 + depth * 14, essence: 10 + depth * 3,
    // fight state
    phase: 'braced',        // braced | breach | wrath
    phaseTtl: 0,
    cycles: 0,
    frozen: 0, conductive: false,
    charged: 0, chargeDmg: 0, chargeFromGraze: false,
  };
}
