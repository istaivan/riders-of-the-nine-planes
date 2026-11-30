// ============================================================================
// The Ostler's Guild — a multi-stage bureaucratic nightmare (sometimes).
//
// Prized mounts are held by master trainers, and the best of them answer not to
// the rider but to THE GUILD. Whether you get your steed quickly or are ground
// beneath a millstone of paperwork is decided per-trainer, per-plane.
//
// Flavor is stitched from real historical guild grievances:
//  - 12th-c. European guild statutes obsessed with "the mystery" (craft secrets),
//    entry fees, "the freedom of the guild," and years of proving-work.
//  - 1500s-1600s livery-company ordinances: sworn oaths, "searchers" who
//    inspected work, "quarterage" dues, apprenticeship indentures, "presentment."
//  - ...channeled through the eternal spirit of Dilbert: the pointy-haired
//    guildmaster, the mission statement, the "circling back," the reorg.
// ============================================================================

import { appetiteOf } from './fodder.js';
import * as BURN from './burning.js';   // V1171_BURNING_SCRIPT — the Bureau keeps the Guild's tariff in the Seal's script

// Each stage is one hoop. `test(ctx)` decides if the rider clears it now.
// ctx = { essence, kills, grazes, depth, level, momentum, waited, mount }
// If `test` passes, the stage is stamped APPROVED. Otherwise the rider gets a
// (usually infuriating) reason and must satisfy it, then press T again.

export const GUILD_STAGES = {
  // --- FEES & DUES (the timeless guild money-grab) ---
  quarterage: {
    id: 'quarterage', label: 'Settle Quarterage Dues',
    // Historic "quarterage": recurring guild dues. Here, a surcharge on the mount.
    surcharge: (m) => BURN.surcharge('quarterage', m.cost, () => Math.ceil(m.cost * 0.35) + 2),   // V1171_BURNING_SCRIPT — the Bureau's tariff, off the machine
    test: (ctx, st) => ctx.essence >= (ctx.stageCost || 0),
    blurb: (m, st) =>
      `Per Ordinance the Forty-Ninth, no beast leaves the yard until QUARTERAGE ` +
      `of ${st.stageCost} essence is rendered unto the Guild coffers. ` +
      `("It's not a fee, it's an *engagement contribution*.")`,
    fail: 'The Bursar taps the ledger. "Dues first. Then we can *align*."',
    pass: 'Quarterage stamped. The Bursar re-caps her quill with visible reluctance.',
  },
  entryfine: {
    id: 'entryfine', label: 'Pay the Entry Fine',
    surcharge: (m) => BURN.surcharge('entryfine', m.cost, () => Math.ceil(m.cost * 0.25) + 1),   // V1171_BURNING_SCRIPT
    test: (ctx, st) => ctx.essence >= (ctx.stageCost || 0),
    blurb: (m, st) =>
      `To "purchase the freedom of the Guild" — a phrase unchanged since 1180 — ` +
      `an ENTRY FINE of ${st.stageCost} essence applies to non-members, ` +
      `casual riders, and, quote, "walk-ins."`,
    fail: 'A clerk slides a fresh form across the plank. "This is fine. Everything is fine."',
    pass: 'Entry fine received. You are now, provisionally, a Person Of Standing.',
  },

  // --- PROVING WORK (the "masterpiece" / proof-of-craft) ---
  proofwork: {
    id: 'proofwork', label: 'Submit a Proof of Craft',
    // Medieval "masterpiece": a proving work before mastery. Here: go get kills.
    need: (ctx) => 3 + Math.floor(ctx.depth * 0.5),
    test: (ctx, st) => ctx.kills >= (st.baseKills + st.need),
    blurb: (m, st) =>
      `The Wardens require a PROOF OF CRAFT ere they entrust a ${m.name}: ` +
      `fell ${st.need} more foes to demonstrate you are "a good culture fit for the saddle."`,
    fail: 'A Warden peers over half-moon spectacles. "We were hoping for someone more... proven."',
    pass: 'Your proof-work is entered into the Great Roll. Slow nods all round.',
  },
  grazeaudit: {
    id: 'grazeaudit', label: 'Pass the Searchers\' Audit',
    // "Searchers" inspected craftwork for quality. Here: demonstrate grazes.
    need: (ctx) => 1 + Math.floor(ctx.depth * 0.3),
    test: (ctx, st) => ctx.grazes >= (st.baseGrazes + st.need),
    blurb: (m, st) =>
      `The SEARCHERS (our quality-assurance office) must observe ${st.need} more ` +
      `clean graze(s) before certifying your technique as "on-brand." ` +
      `They will be watching. They are always watching.`,
    fail: 'A Searcher makes a small tick in a small box. "Inconclusive. Circle back."',
    pass: 'The Searchers initial the margin. One whispers, "Synergy."',
  },

  // --- PROCESS THEATRE (pure Dilbert) ---
  attestation: {
    id: 'attestation', label: 'Swear the Attestation',
    // A sworn oath — universal in livery companies. Trivial to clear (just wait).
    test: (ctx, st) => ctx.waited >= 1,
    blurb: () =>
      `Before descent you must SWEAR THE ATTESTATION (press Space to wait one ` +
      `round in solemn oath). It affirms you have read the 400-page Rider's ` +
      `Handbook, which does not exist, and will "leverage best practices."`,
    fail: 'The Notary clears his throat. "We just need you to formally *pause* and swear."',
    pass: 'Oath sworn. A gong sounds somewhere. Nobody knows why.',
  },
  reorg: {
    id: 'reorg', label: 'Await the Reorganisation',
    // The department was restructured. Come back after riding a bit (build momentum).
    test: (ctx, st) => ctx.momentum >= Math.min(3, ctx.momMaxAtStart || 3),
    blurb: (m, st) =>
      `The Mounts & Provisioning department is MID-REORGANISATION. Please ride ` +
      `off and build momentum (reach SPEED ${Math.min(3, st.momNeed)}), then return ` +
      `once we have "stood up a new pod." Your patience is a KPI.`,
    fail: 'A placard reads: "Pardon our dust. We are becoming more agile." No one is present.',
    pass: 'The reorg concludes. The org chart is identical but the fonts are bolder.',
  },
  escalation: {
    id: 'escalation', label: 'Escalate to the Guildmaster',
    // The pointy-haired boss. Requires proving you're leveled enough ("seniority").
    need: (ctx) => ctx.depth + 1,
    test: (ctx, st) => ctx.level >= (st.needLevel),
    blurb: (m, st) =>
      `This requisition exceeds your authority. It must be ESCALATED to the ` +
      `Guildmaster, who only meets riders of Level ${st.needLevel}+ ("we like to ` +
      `see a bit more seniority in the seat"). His door bears a motivational tapestry.`,
    fail: 'The Guildmaster is "in a syncing." A tapestry reads: GALLOP TOWARD EXCELLENCE.',
    pass: 'The Guildmaster signs with a flourish, having added nothing of substance.',
  },
};

// The complete "approachable" path — a single friendly stage, cleared instantly.
const APPROACHABLE = [
  {
    id: 'handshake', label: 'A Handshake',
    test: () => true,
    blurb: (m) =>
      `The trainer grins. "No Guild nonsense at MY yard. You want the ${m.name}? ` +
      `She's yours if you can cover her keep. Ride well, cavalier."`,
    fail: '',
    pass: 'A firm handshake. Refreshingly, that is the entire process.',
  },
];

// ============================================================================
// HIGH-TIER ENDORSEMENT QUESTS — bespoke, named, multi-step gauntlets that the
// Guild demands before it will endorse one of its truly prized war-mounts.
// Unlike the random-hoop ordeals, these are hand-authored per mount: each has a
// title, a distinct ordered sequence of custom stages, and flavor that only
// makes sense for THAT steed. Getting a Dread Hippogriff should feel like a
// different saga than earning an Ember Nightmare.
//
// Each custom stage supplies its own {id,label,test,blurb,fail,pass}; numeric
// requirements are frozen at offer-time via optional need()/surcharge() the same
// way the generic GUILD_STAGES are, so the requisition card shows concrete goals.
// ============================================================================
export const ENDORSEMENTS = {
  // --- Ember Nightmare: the Combustion & Liability quest ---
  nightmare: {
    title: 'Endorsement of Living Flame',
    intro: 'Steed of open fire. The Guild\u2019s Health, Safety & Immolation office is involved.',
    stages: [
      {
        id: 'nm-permit', label: 'File Form CF-6 (Controlled Fire)',
        surcharge: (m) => Math.ceil(m.cost * 0.3) + 2,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `The Ember Nightmare is, per the schedule, "a self-igniting asset." ` +
          `File FORM CF-6 with a ${st.stageCost}-essence bond against "spontaneous ` +
          `pasture combustion." The clerk is wearing three layers of asbestos.`,
        fail: 'A soot-stained clerk waves you back. "No CF-6, no filly. Fire code, friend."',
        pass: 'CF-6 filed in triplicate, two copies already smouldering.',
      },
      {
        id: 'nm-trial', label: 'Complete the Trial by Ember',
        need: (ctx) => 4 + Math.floor(ctx.depth * 0.6),
        test: (ctx, st) => ctx.kills >= (st.baseKills + st.need),
        blurb: (m, st) =>
          `The Trial by Ember (an actual medieval ordeal, now an OKR): fell ` +
          `${st.need} more foes to prove you "won\u2019t drop the asset\u2019s ` +
          `flame retention below target." Metrics-driven valor.`,
        fail: 'The Warden of Cinders shakes his head. "Your burndown chart is... concerning."',
        pass: 'Trial passed. Someone updates a dashboard nobody will ever read.',
      },
      {
        id: 'nm-insure', label: 'Countersign the Immolation Waiver',
        test: (ctx) => ctx.waited >= 1,
        blurb: () =>
          `SWEAR & COUNTERSIGN the Immolation Waiver (press Space to wait one round). ` +
          `It holds the Guild harmless should the mount "reduce the claimant to ash, ` +
          `embers, or a strongly-worded memo." Standard boilerplate, they assure you.`,
        fail: 'The Actuary taps a wax seal. "We just need your solemn, notarized pause."',
        pass: 'Waiver countersigned. The Actuary exhales, briefly relieved, then re-worried.',
      },
    ],
  },

  // --- Rime Elk: the Cold-Storage & Provenance quest ---
  elk: {
    title: 'Writ of Frost-Provenance',
    intro: 'An armored antlered relic. Records & Provenance insists on a paper trail.',
    stages: [
      {
        id: 'elk-dues', label: 'Thaw the Frozen Quarterage',
        surcharge: (m) => Math.ceil(m.cost * 0.3) + 1,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `The Rime Elk\u2019s dues have been LITERALLY FROZEN in the treasury vault ` +
          `since the last age. Render ${st.stageCost} essence to "thaw the ledger ` +
          `line-item." The Bursar apologises for the "cold-start problem."`,
        fail: 'The Bursar chips at an icy ledger. "Give it a moment to... defrost."',
        pass: 'Quarterage thawed. It drips onto the deed, smudging the important part.',
      },
      {
        id: 'elk-audit', label: 'Satisfy the Searchers\u2019 Cold Audit',
        need: (ctx) => 1 + Math.floor(ctx.depth * 0.4),
        test: (ctx, st) => ctx.grazes >= (st.baseGrazes + st.need),
        blurb: (m, st) =>
          `The Searchers demand ${st.need} more clean graze(s) to certify you can ` +
          `"handle a load-bearing asset with the requisite finesse." They measure ` +
          `everything twice and record it somewhere you\u2019ll never find.`,
        fail: 'A Searcher squints. "Provenance unclear. Please re-graze, for the record."',
        pass: 'Cold audit passed. Your technique is entered into the Permafrost Roll.',
      },
      {
        id: 'elk-reorg', label: 'Outlast the Glacial Reorg',
        test: (ctx, st) => ctx.momentum >= Math.min(3, ctx.momMaxAtStart || 3),
        blurb: (m, st) =>
          `Records & Provenance is undergoing its GLACIAL REORG (est. completion: ` +
          `never). Ride off, build to SPEED ${Math.min(3, st.momNeed)}, and return once ` +
          `they\u2019ve "re-platformed the deed onto a colder, slower ledger."`,
        fail: 'A frost-rimed placard: "We are becoming more agile. Eventually. Glacially."',
        pass: 'The reorg calves like an iceberg. The deed emerges, unchanged but colder.',
      },
    ],
  },

  // --- Umbral Peryton: the Shadow-Clearance quest ---
  peryton: {
    title: 'Umbral Security Clearance',
    intro: 'A shadow-beast of restricted provenance. Clearance is need-to-know.',
    stages: [
      {
        id: 'per-fee', label: 'Redact the Entry Fine',
        surcharge: (m) => Math.ceil(m.cost * 0.28) + 2,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `The Peryton\u2019s file is ██████ CLASSIFIED ██████. Pay the ` +
          `${st.stageCost}-essence "clearance processing fine." The rest of this ` +
          `sentence has been redacted for ████ reasons.`,
        fail: 'A shadowed clerk slides back a fully-blacked-out form. "You didn\u2019t see this."',
        pass: 'Fine cleared. Your name is added to a list you\u2019re not cleared to view.',
      },
      {
        id: 'per-vet', label: 'Pass the Vetting-by-Deed',
        need: (ctx) => 3 + Math.floor(ctx.depth * 0.5),
        test: (ctx, st) => ctx.kills >= (st.baseKills + st.need),
        blurb: (m, st) =>
          `Umbral Vetting requires a demonstrated track record: fell ${st.need} more ` +
          `foes so the shadow-beast can "confirm you\u2019re not a liability vector." ` +
          `Your references have been contacted. They do not remember you.`,
        fail: 'The Vetting Officer stares from beneath a hood. "Something doesn\u2019t reconcile."',
        pass: 'Vetting complete. A stamp descends silently, leaving no visible mark.',
      },
      {
        id: 'per-escalate', label: 'Escalate to the Shadow Board',
        need: (ctx) => ctx.depth + 1,
        test: (ctx, st) => ctx.level >= (st.needLevel),
        blurb: (m, st) =>
          `This clearance exceeds all present authority and must go to the SHADOW ` +
          `BOARD, which convenes for riders of Level ${st.needLevel}+ only. Its members ` +
          `are anonymous, its minutes are blank, its verdicts are "pending indefinitely."`,
        fail: 'The Shadow Board is "in an offsite." The offsite is also classified.',
        pass: 'The Board rules in your favor, or perhaps did not meet at all. Approved regardless.',
      },
      {
        id: 'per-oath', label: 'Sign the Non-Disclosure Attestation',
        test: (ctx) => ctx.waited >= 1,
        blurb: () =>
          `SWEAR THE NDA (press Space to wait). You vow never to disclose the Peryton\u2019s ` +
          `feeding schedule, true name, or the location of the parking situation, which ` +
          `is "an ongoing matter of grave institutional sensitivity."`,
        fail: 'A featureless notary gestures. "The oath. In silence, please. Total silence."',
        pass: 'NDA sworn. You have already forgotten what you swore to. Good.',
      },
    ],
  },

  // --- Dread Hippogriff: the full four-stage prize gauntlet ---
  dread: {
    title: 'Master-Cavalier Endorsement',
    intro: 'The Guild\u2019s crown asset. Every department wants a signature. Every one.',
    stages: [
      {
        id: 'dr-fees', label: 'Settle the Consolidated Levy',
        surcharge: (m) => Math.ceil(m.cost * 0.4) + 3,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `The Dread Hippogriff carries a CONSOLIDATED LEVY of ${st.stageCost} essence — ` +
          `dues, fines, "facilities," and a "Q3 talon-maintenance recharge." It has been ` +
          `helpfully bundled so you cannot dispute any single line.`,
        fail: 'The Bursar smiles without warmth. "It\u2019s all one number now. Cleaner that way."',
        pass: 'Levy settled. A small brass bell rings. A larger invoice is already drafting.',
      },
      {
        id: 'dr-master', label: 'Present the Master-Work',
        need: (ctx) => 5 + Math.floor(ctx.depth * 0.7),
        test: (ctx, st) => ctx.kills >= (st.baseKills + st.need),
        blurb: (m, st) =>
          `Present your MASTER-WORK — the true medieval masterpiece for admission to ` +
          `mastery: fell ${st.need} more foes before the assembled Wardens, who will ` +
          `"take it under advisement" and "socialise it with stakeholders."`,
        fail: 'The Warden-Prime steeples his fingers. "Impressive. But is it... scalable?"',
        pass: 'Master-work accepted. The Wardens applaud slowly, having felt nothing.',
      },
      {
        id: 'dr-search', label: 'Pass the Grand Searchers\u2019 Audit',
        need: (ctx) => 2 + Math.floor(ctx.depth * 0.4),
        test: (ctx, st) => ctx.grazes >= (st.baseGrazes + st.need),
        blurb: (m, st) =>
          `The GRAND SEARCHERS convene: land ${st.need} more clean graze(s) to prove ` +
          `"world-class near-miss excellence, best-in-class." They grade on a curve. ` +
          `The curve is a closely-guarded trade secret ("the mystery").`,
        fail: 'A Grand Searcher purses her lips. "We were hoping to be delighted. We are not, yet."',
        pass: 'The Grand Searchers sign as one. A choir hits a single, uncertain note.',
      },
      {
        id: 'dr-guildmaster', label: 'Obtain the Guildmaster\u2019s Sign-Off',
        need: (ctx) => ctx.depth + 2,
        test: (ctx, st) => ctx.level >= (st.needLevel),
        blurb: (m, st) =>
          `FINAL SIGN-OFF rests with the Guildmaster, who receives only Level ${st.needLevel}+ ` +
          `cavaliers ("we like seniority in the saddle"). His door reads GALLOP TOWARD ` +
          `EXCELLENCE. Inside, a second door reads GALLOP TOWARD EXCELLENCE II.`,
        fail: 'The Guildmaster is "circling back after he syncs with the offsite pre-read."',
        pass: 'He signs with a flourish that takes four seconds and means nothing. It is done.',
      },
    ],
  },
};

// Weighted pools of stages by "bureaucracy temperament."
const FEE_STAGES = ['quarterage', 'entryfine'];
const WORK_STAGES = ['proofwork', 'grazeaudit'];
const THEATRE_STAGES = ['attestation', 'reorg', 'escalation'];

// Build the ordeal for one trainer. `rng` is ROT.RNG (already seeded per plane).
// Returns { approachable, stages:[{...stageState}], surcharge } fully realized
// against the CURRENT context so numbers are concrete on the card.
export function buildOrdeal(rng, mount, ctx) {
  // LIGHT TOUCH: the corporatism is a garnish, not the meal. The overwhelming
  // majority of trainers are approachable — a plain handshake — so red tape is
  // an occasional wink rather than a constant obstacle. (All the bureaucracy
  // content still exists below; we simply surface it rarely. Do not delete it.)
  const roll = rng.getUniform();
  if (roll < 0.78) {
    const s = APPROACHABLE[0];
    return {
      approachable: true, endorsement: false, title: null,
      surcharge: 0,
      stages: [instantiate(s, mount, ctx, {})],
    };
  }

  // HIGH-TIER ENDORSEMENT QUEST: a rare treat. When a prized mount DOES route
  // into red tape, it usually gets its bespoke named saga (so the flavor lands
  // when it appears), but the whole branch is uncommon by design.
  const quest = ENDORSEMENTS[mount.id];
  if (quest && rng.getUniform() < 0.6) {
    let surcharge = 0;
    const stages = quest.stages.map((def) => {
      const st = instantiate(def, mount, ctx, {});
      surcharge += st.stageCost || 0;
      return st;
    });
    return {
      approachable: false, endorsement: true,
      title: quest.title, intro: quest.intro,
      surcharge, stages,
    };
  }

  // Generic gauntlet: kept short (a hoop or two) so even the rare non-endorsement
  // ordeal stays a light hint of bureaucracy rather than a slog.
  const prized = mount.cost >= 14 ? 1 : 0;
  let count = 1 + Math.floor(rng.getUniform() * 1.6) + prized;
  count = Math.max(1, Math.min(3, count));

  // Always include at least one fee, then mix in work/theatre for variety.
  const chosen = [];
  const pushOne = (pool) => {
    const pick = pool[Math.floor(rng.getUniform() * pool.length)];
    if (!chosen.includes(pick)) chosen.push(pick);
  };
  pushOne(FEE_STAGES);
  const mixers = rng.getUniform() < 0.5
    ? [...WORK_STAGES, ...THEATRE_STAGES]
    : [...THEATRE_STAGES, ...WORK_STAGES];
  let guard = 0;
  while (chosen.length < count && guard++ < 20) {
    pushOne(mixers);
  }

  let surcharge = 0;
  const stages = chosen.map((id) => {
    const def = GUILD_STAGES[id];
    const st = instantiate(def, mount, ctx, {});
    surcharge += st.stageCost || 0;
    return st;
  });

  return { approachable: false, surcharge, stages };
}

// Freeze the concrete numbers a stage needs, given the context AT OFFER TIME so
// "3 more kills" means 3 beyond your current tally, etc.
function instantiate(def, mount, ctx, extra) {
  const st = {
    id: def.id, label: def.label, def, done: false,
    baseKills: ctx.kills, baseGrazes: ctx.grazes,
    momNeed: Math.min(3, (ctx.momMaxAtStart || 3)),
    ...extra,
  };
  if (def.surcharge) st.stageCost = def.surcharge(mount);
  if (def.need) st.need = def.need(ctx);
  // Level-escalation stages (generic + bespoke) turn their need() into an
  // absolute target level relative to the rider's current level.
  const LEVEL_GATED = new Set([
    'escalation', 'per-escalate', 'dr-guildmaster',
    'provender', 'va-board', 'fm-sign',
  ]);
  if (LEVEL_GATED.has(def.id)) st.needLevel = def.need(ctx) + ctx.level - 1;
  return st;
}

// Evaluate whether a specific stage passes right now.
export function stagePasses(stage, ctx) {
  const c = { ...ctx, stageCost: stage.stageCost };
  return stage.def.test(c, stage);
}

// The human-readable requirement line for the current (first unmet) stage.
export function stageBlurb(stage, mount) {
  return stage.def.blurb(mount, stage);
}

// ============================================================================
// THE LARDER — requisitioning the RIGHT sack.
//
// Generic fodder is easy: ostlers slide hay and biscuits. The favourite —
// nectar, live cinders, surplus forms, void-ash — lives behind the Provender.
// Same millstone as a mount writ, aimed at a sack. The mount does not starve
// if you never file. It just does not lean into the gallop.
// ============================================================================

export const LARDER_STAGES = {
  larderfine: {
    id: 'larderfine', label: 'Pay the Specialty Provender Surcharge',
    surcharge: (m) => 2 + Math.ceil((m.cost || 4) * 0.4),
    test: (ctx, st) => ctx.essence >= (ctx.stageCost || 0),
    blurb: (m, st) =>
      `Specialty feed is not on the open board. A PROVENDER SURCHARGE of ` +
      `${st.stageCost} essence applies to "${m.name}" as an off-schedule SKU. ` +
      `The clerk has already written "rider whim" in the margin.`,
    fail: 'The Bursar taps the larder tariff. "Off-schedule. Surcharge first."',
    pass: 'Surcharge stamped. Someone moves a sack from the locked cupboard to the almost-locked cupboard.',
  },
  dietform: {
    id: 'dietform', label: 'Swear the Approved-Diet Attestation',
    test: (ctx) => ctx.waited >= 1,
    blurb: (m) =>
      `Swear (press Space) that ${m.mountName || 'your mount'} is on the Approved ` +
      `Diet Schedule for ${m.name}, that you have read annex C, and that you will ` +
      `not " improvise a menu." Annex C is not available at this window.`,
    fail: 'The Notary of Sacks clears his throat. "A formal pause. Then we can discuss the cupboard."',
    pass: 'Diet attested. The Notary initials a form that smells faintly of oats.',
  },
  larderproof: {
    id: 'larderproof', label: 'Justify the Performance Allocation',
    need: (ctx) => 2 + Math.floor(ctx.depth * 0.4),
    test: (ctx, st) => ctx.kills >= (st.baseKills + st.need),
    blurb: (m, st) =>
      `Combat-feed is a PERFORMANCE ALLOCATION. Fell ${st.need} more foes so the ` +
      `Provender can "tie ${m.name} to outcomes." They have a dashboard. It is empty.`,
    fail: 'A Warden of Stores squints. "We cannot release a specialty sack on vibes."',
    pass: 'Outcomes, as they call them, are entered. The sack is theoretically justified.',
  },
  larderaudit: {
    id: 'larderaudit', label: 'Pass the Commissary Searchers',
    need: (ctx) => 1 + Math.floor(ctx.depth * 0.25),
    test: (ctx, st) => ctx.grazes >= (st.baseGrazes + st.need),
    blurb: (m, st) =>
      `The Searchers of the Commissary must observe ${st.need} more clean graze(s) ` +
      `before certifying you "feed to technique, not to sentiment." They will weigh the sack twice.`,
    fail: 'A Searcher makes a tick. "Inconclusive. The sack remains theoretical."',
    pass: 'The Searchers initial the twine. One whispers, "Best-in-class near-miss nutrition."',
  },
  commissary: {
    id: 'commissary', label: 'Await the Commissary Reorganisation',
    test: (ctx, st) => (ctx.momentum >= Math.min(3, ctx.momMaxAtStart || 3))
      || ((ctx.travelSpent || 0) >= 2),
    blurb: (m, st) =>
      `The Commissary is MID-REORG. The ${m.name} has been "re-platformed onto a ` +
      `new shelf." Ride two leagues on the March (or reach SPEED ${Math.min(3, st.momNeed)}) ` +
      `and return once they have stood up a Feed Pod.`,
    fail: 'A placard: "Pardon our dust. The oats are becoming more agile."',
    pass: 'The reorg concludes. The shelf is identical. The label font is braver.',
  },
  provender: {
    id: 'provender', label: 'Escalate to the Provender-General',
    need: (ctx) => ctx.depth + 1,
    test: (ctx, st) => ctx.level >= (st.needLevel),
    blurb: (m, st) =>
      `This SKU exceeds counter authority. It must go to the PROVENDER-GENERAL, ` +
      `who receives riders of Level ${st.needLevel}+. The door reads FEED TOWARD EXCELLENCE.`,
    fail: 'The Provender-General is "in a sync about oats." The tapestry is of a biscuit.',
    pass: 'The Provender-General signs, having added a hyphen to the sack\'s official name.',
  },
};

const LARDER_HANDSHAKE = {
  id: 'larder-handshake', label: 'A Quiet Sack',
  test: () => true,
  blurb: (m) =>
    `The ostler glances at ${m.mountName || 'the mount'}. "I keep a bit of ` +
    `${m.name} under the counter. Don't tell the Bursar."`,
  fail: '',
  pass: 'A sack changes hands. No form. Refreshingly illegal in three ordinances.',
};

export const LARDER_WRITS = {
  nectar: {
    title: 'Writ of Horn-Nectar',
    intro: 'Horn-nectar is a controlled sweetness. The Apiary desk is involved.',
    stages: [
      {
        id: 'nc-bond', label: 'Post the Sweetness Bond',
        surcharge: () => 3,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `Horn-nectar is "a self-spoiling luxury asset." Post a ${st.stageCost}-essence ` +
          `bond against "unauthorised delight." The clerk is wearing gloves for the sugar.`,
        fail: 'The Apiary clerk shakes her head. "No bond, no nectar. It ferments in committee."',
        pass: 'Bond posted. Two copies are already sticky.',
      },
      {
        id: 'nc-oath', label: 'Swear You Will Not Dilute',
        test: (ctx) => ctx.waited >= 1,
        blurb: () =>
          `Swear (Space) that you will not cut the nectar with rainwater, optimism, ` +
          `or "a similar product." The Guild has opinions about similar products.`,
        fail: 'The Notary of Hives waits. "The pause. Then the cupboard."',
        pass: 'Sworn. A bee, who is not on staff, approves.',
      },
    ],
  },
  cinders: {
    title: 'Requisition of Live Cinders',
    intro: 'The Health, Safety & Immolation office shares a wall with the larder.',
    stages: [
      {
        id: 'ci-permit', label: 'File Form CF-7 (Edible Fire)',
        surcharge: () => 3,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `Live cinders are feed AND a fire. File CF-7 with a ${st.stageCost}-essence ` +
          `ember-bond. The clerk is wearing four layers of asbestos this time.`,
        fail: 'A soot-stained clerk: "CF-7. Then we discuss whether it is lunch."',
        pass: 'CF-7 filed. One copy is already a cinder. That is considered a good sign.',
      },
      {
        id: 'ci-proof', label: 'Demonstrate You Will Not Drop Them',
        need: (ctx) => 3 + Math.floor(ctx.depth * 0.4),
        test: (ctx, st) => ctx.kills >= (st.baseKills + st.need),
        blurb: (m, st) =>
          `Fell ${st.need} more foes so Immolation can "close the drop-risk ticket" ` +
          `on feeding ${m.mountName || 'the mount'} live fire.`,
        fail: 'The Warden of Cinders: "Your burndown chart does not support a hot lunch."',
        pass: 'Drop-risk closed. The sack ticks. That is normal. They assure you.',
      },
    ],
  },
  forms: {
    title: 'Surplus Forms, In Triplicate',
    intro: 'The Bureau eats paper. So do some of the mounts. This is awkward for Procurement.',
    stages: [
      {
        id: 'fm-req', label: 'Request the Surplus-Forms Surplus',
        surcharge: () => 2,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `Surplus forms are technically waste AND inventory. Pay ${st.stageCost} essence ` +
          `to reclassify a stack as "feed, pending." The clerk files the fee as a form.`,
        fail: 'A clerk slides you a form to request the form that requests the forms.',
        pass: 'Reclassified. The stack is now lunch. Do not tell Records.',
      },
      {
        id: 'fm-sign', label: 'Obtain the Paper-Provender Sign-Off',
        need: (ctx) => ctx.depth + 1,
        test: (ctx, st) => ctx.level >= (st.needLevel),
        blurb: (m, st) =>
          `Only Level ${st.needLevel}+ may sign a form out of being a form. ` +
          `The Paper-Provender is "in a meeting about meetings."`,
        fail: 'The door reads FILE TOWARD EXCELLENCE. Inside, another door.',
        pass: 'Signed. One form is eaten during the signing. This is entered as a success.',
      },
    ],
  },
  void_ash: {
    title: 'Ash of the Between (Restricted)',
    intro: 'Void-ash is not supposed to be a food. The file is mostly black.',
    stages: [
      {
        id: 'va-fine', label: 'Pay the Un-Food Processing Fine',
        surcharge: () => 4,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `Void-ash is ██████. Pay ${st.stageCost} essence to process an ` +
          `"un-food exception" for ${m.mountName || 'the mount'}. The rest is redacted.`,
        fail: 'A shadowed clerk slides back a blacked-out sack-shaped form.',
        pass: 'Fine cleared. Your name is on a list of people who feed the Between.',
      },
      {
        id: 'va-board', label: 'Escalate to the Shadow Larder',
        need: (ctx) => ctx.depth + 1,
        test: (ctx, st) => ctx.level >= (st.needLevel),
        blurb: (m, st) =>
          `The SHADOW LARDER convenes for Level ${st.needLevel}+. Its minutes are blank. ` +
          `Its sacks are also blank, which is the point.`,
        fail: 'The Shadow Larder is "in an offsite." The offsite is also ash.',
        pass: 'Approved, or the Board did not meet. A cold sack is in your hand either way.',
      },
    ],
  },
  brass: {
    title: 'Filings of the Yard',
    intro: 'The machine-stables keep a locked tin. The tinsmith wants a word.',
    stages: [
      {
        id: 'br-fee', label: 'Settle the Filings Levy',
        surcharge: () => 3,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `Brass filings are a by-product AND a menu. A ${st.stageCost}-essence levy ` +
          `"covers wear on the grater." There is a grater. It has a union.`,
        fail: 'The tinsmith folds his arms. "Levy. Then filings. That is the sequence."',
        pass: 'Levy settled. A small brass bell rings. You are given the bell\'s filings.',
      },
      {
        id: 'br-attest', label: 'Attest They Are Not Coin',
        test: (ctx) => ctx.waited >= 1,
        blurb: () =>
          `Swear (Space) that you will not spend the filings, mint them, or call them ` +
          `"essentially money." The Guild is sensitive about this.`,
        fail: 'The Notary of Metals waits. "We just need you to formally not be a counterfeiter."',
        pass: 'Attested. The filings are, officially, lunch.',
      },
    ],
  },
  moths: {
    title: 'Night-Catch of Shadow-Moths',
    intro: 'The moths are a catch, a pest, and a menu. Three desks. One jar.',
    stages: [
      {
        id: 'mo-permit', label: 'File the Night-Catch Permit',
        surcharge: () => 2,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `Shadow-moths may be caught only under permit (${st.stageCost} essence). ` +
          `The Pest desk and the Larder desk share a jar and a grievance.`,
        fail: 'Pest says they are vermin. Larder says they are lunch. Neither will move first.',
        pass: 'Permit stamped by both desks, each convinced they won.',
      },
      {
        id: 'mo-audit', label: 'Show the Searchers a Clean Pass',
        need: (ctx) => 1 + Math.floor(ctx.depth * 0.3),
        test: (ctx, st) => ctx.grazes >= (st.baseGrazes + st.need),
        blurb: (m, st) =>
          `Land ${st.need} more clean graze(s). The Searchers wish to see you can ` +
          `"pass a wing without eating the evidence."`,
        fail: 'A Searcher: "We were hoping for more... aerial discretion."',
        pass: 'The jar is yours. Something inside disagrees, quietly.',
      },
    ],
  },
  kelp: {
    title: 'Salt-Kelp Indenture',
    intro: 'The tide-larder only opens when someone has filed the tide.',
    stages: [
      {
        id: 'kp-dues', label: 'Pay the Tide-Larder Dues',
        surcharge: () => 3,
        test: (ctx, st) => ctx.essence >= (st.stageCost || 0),
        blurb: (m, st) =>
          `Salt-kelp is "seasonal," which here means ${st.stageCost} essence and a ` +
          `clerk who has never seen the sea.`,
        fail: 'The clerk consults a tide table from last year. "Come back at a better tide."',
        pass: 'Dues taken. The kelp is declared in season, retroactively.',
      },
      {
        id: 'kp-wait', label: 'Wait Out the Tide Meeting',
        test: (ctx) => ctx.waited >= 1,
        blurb: () =>
          `The Tide Committee is in session (press Space). They are deciding whether ` +
          `kelp is a plant, a fish, or a process. This will not finish. Swear anyway.`,
        fail: 'A damp placard: "The Committee is becoming more agile. Eventually. Tidally."',
        pass: 'The meeting adjourns, having named the kelp three things. You may take it.',
      },
    ],
  },
};

const LARDER_FEE = ['larderfine'];
const LARDER_WORK = ['larderproof', 'larderaudit'];
const LARDER_THEATRE = ['dietform', 'commissary', 'provender'];

const EXOTIC_FOOD = new Set([
  'nectar', 'cinders', 'brimstone', 'forms', 'void_ash', 'brass', 'moths',
  'kelp', 'nails', 'coal', 'brimstone',
]);

export function buildLarderOrdeal(rng, food, mount, ctx) {
  const app = appetiteOf(mount);
  const subject = {
    id: food.id,
    name: food.name,
    cost: app.grade === 'sworn' ? 7 : (EXOTIC_FOOD.has(food.id) ? 6 : 4),
    mountName: mount && mount.name,
  };
  const handshakeChance = app.omnivore ? 1
    : app.grade === 'sworn' ? 0
    : app.grade === 'particular' ? 0.12
    : app.hearty ? 0.88
    : (EXOTIC_FOOD.has(food.id) ? 0.28 : 0.55);
  if (rng.getUniform() < handshakeChance) {
    return {
      approachable: true, writ: false, title: null,
      foodId: food.id, surcharge: 0,
      stages: [instantiate(LARDER_HANDSHAKE, subject, ctx, {})],
    };
  }
  const quest = LARDER_WRITS[food.id];
  if (quest && app.grade !== 'sworn' && rng.getUniform() < 0.7) {
    let surcharge = 0;
    const stages = quest.stages.map((def) => {
      const st = instantiate(def, subject, ctx, {});
      surcharge += st.stageCost || 0;
      return st;
    });
    return {
      approachable: false, writ: true,
      title: quest.title, intro: quest.intro,
      foodId: food.id, surcharge, stages,
    };
  }
  if (quest && app.grade === 'sworn') {
    let surcharge = 0;
    const stages = quest.stages.map((def) => {
      const st = instantiate(def, subject, ctx, {});
      surcharge += st.stageCost || 0;
      return st;
    });
    const extra = ['larderproof', 'commissary', 'provender'];
    for (const id of extra) {
      if (stages.length >= 4) break;
      if (stages.some((s) => s.id === id)) continue;
      const st = instantiate(LARDER_STAGES[id], subject, ctx, {});
      surcharge += st.stageCost || 0;
      stages.push(st);
    }
    return {
      approachable: false, writ: true,
      title: quest.title + ' (sworn favourite)',
      intro: (quest.intro || '') + ' This saddle is on the sworn list. Extra stamps apply.',
      foodId: food.id, surcharge, stages,
    };
  }
  let count = app.burden || (1 + Math.floor(rng.getUniform() * 1.8));
  if (app.grade === 'sworn') count = 4;
  else if (app.grade === 'particular') count = Math.max(3, count);
  else if (EXOTIC_FOOD.has(food.id)) count = Math.min(3, count + 1);
  count = Math.max(1, Math.min(4, count));
  const chosen = [];
  const pushOne = (pool) => {
    const pick = pool[Math.floor(rng.getUniform() * pool.length)];
    if (!chosen.includes(pick)) chosen.push(pick);
  };
  pushOne(LARDER_FEE);
  const mixers = rng.getUniform() < 0.5
    ? [...LARDER_WORK, ...LARDER_THEATRE]
    : [...LARDER_THEATRE, ...LARDER_WORK];
  let guard = 0;
  while (chosen.length < count && guard++ < 20) pushOne(mixers);
  let surcharge = 0;
  const stages = chosen.map((id) => {
    const def = LARDER_STAGES[id];
    const st = instantiate(def, subject, ctx, {});
    surcharge += st.stageCost || 0;
    return st;
  });
  return {
    approachable: false, writ: false, title: null,
    foodId: food.id, surcharge, stages,
  };
}

// ============================================================================
// THE FORGE — mild bureaucratic nightmares for career-feed.
//
// The harvest is the errand. The Seat only wants a hoop or two before the
// farrier will light the kiln. Once the kiln is licensed at this chapter,
// further batches are just the ingredients.
// ============================================================================

const FORGE_HANDSHAKE = {
  id: 'forge-handshake', label: 'A Quiet Kiln',
  test: () => true,
  blurb: (m) =>
    `The farrier glances at the sack. "I can reduce ${m.name || 'that'} under the counter. Don't tell the Provender-General."`,
  fail: '',
  pass: 'The kiln lights. No form. The mash will remember this.',
};

const FORGE_STAGES = {
  forgefee: {
    id: 'forgefee', label: 'Pay the Kiln Surcharge',
    surcharge: (m) => (m && m.cost) || 3,
    test: (ctx, st) => ctx.essence >= (ctx.stageCost || 0),
    blurb: (m, st) =>
      `Career-feed is a CONTROLLED REDUCTION. A KILN SURCHARGE of ${st.stageCost} essence ` +
      `applies before the farrier will admit the fire exists. "${m.name}" is off-schedule.`,
    fail: 'The farrier taps the tariff. "The kiln is a facility. Facilities have fees."',
    pass: 'Surcharge stamped. Someone fetches a pot that was never inventoried.',
  },
  forgeattest: {
    id: 'forgeattest', label: 'Swear the Reduction Attestation',
    test: (ctx) => ctx.waited >= 1,
    blurb: () =>
      `Swear (camp in the chapter yard, or pause on a plane) that the harvest was ` +
      `"obtained in a manner consistent with annex F." Annex F is the kiln itself.`,
    fail: 'The Notary of Pots waits. "A formal pause. Then we discuss fire."',
    pass: 'Attested. The kiln is, provisionally, a kitchen.',
  },
};

export function buildForgeOrdeal(rng, recipe, ctx) {
  const subject = {
    name: recipe && recipe.out ? recipe.out : 'career-feed',
    cost: recipe && recipe.deep ? 5 : 3,
  };
  if (rng.getUniform() < (recipe && recipe.deep ? 0.22 : 0.48)) {
    return {
      approachable: true,
      stages: [instantiate(FORGE_HANDSHAKE, subject, ctx, {})],
      surcharge: 0,
    };
  }
  const stages = [instantiate(FORGE_STAGES.forgefee, subject, ctx, {})];
  if (recipe && recipe.deep) {
    stages.push(instantiate(FORGE_STAGES.forgeattest, subject, ctx, {}));
  }
  return {
    approachable: false,
    stages,
    surcharge: stages.reduce((n, s) => n + (s.stageCost || 0), 0),
  };
}
