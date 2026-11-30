// ============================================================================
// THE CHRONICLE — the overarching macro plot.
//
// Until v0.75 a run was nine disconnected fights. This module gives the descent
// a SPINE and a MEMORY:
//
//   THE SPINE (fixed, so every run is about something):
//     The Nine Planes are not places. They are the nine STANCHIONS of a Seal,
//     driven through the multiverse to hold something at the bottom of it. Each
//     plane you clear loosens one stanchion. The Ostlers' Guild breeds mounts
//     because only a rider at full career can break a ward — that is what the
//     whole momentum system has always secretly been for. At the Ninth Plane
//     the last stanchion is yours to strike, or to leave standing.
//
//   THE FLESH (procedural, so no two runs read alike):
//     A Dwarf-Fortress-legends-style generator weaves a history over that
//     spine: which house set the Seal, who broke faith, which rider came before
//     you and how far they got, what each plane cost. Entries are stamped as
//     you actually play, so the Chronicle is a record of YOUR run, in the voice
//     of a chronicler who has read too many of them.
//
// Every new asset the game gained in v0.75 is hooked to this: the 24 mounts get
// stable-lines, the 9 planes get stanchion-lore, the factions (heraldry.js) get
// motives, and the enemies get an ecology.
// ============================================================================

import { PLANES, MOUNT_BY_ID, ARCANA } from './data.js';
import { generateFactions, describeLineage, reasonForArms } from './heraldry.js';

// ---------------------------------------------------------------------------
// THE SPINE — nine stanchions, one per plane, in descent order.
// ---------------------------------------------------------------------------
export const STANCHIONS = [
  { plane: 'material', name: 'The Turf Stanchion',
    set: 'driven through open grass, where anyone could see it and no one did',
    loosens: 'The grass lies flat for a league. Something enormous has shifted.' },
  { plane: 'fire', name: 'The Cinder Stanchion',
    set: 'sunk in a magma sea, on the theory that nothing would go looking',
    loosens: 'The Wastes draw breath. Ash begins to fall the wrong way.' },
  { plane: 'frost', name: 'The Rime Stanchion',
    set: 'frozen into a glacier that was supposed to last forever',
    loosens: 'A crack runs the length of the Expanse, and does not stop.' },
  { plane: 'shadow', name: 'The Umbral Stanchion',
    set: 'hidden inside a shadow, which is exactly as clever as it sounds',
    loosens: 'Every shadow in the Reach turns to face the same direction.' },
  { plane: 'verdant', name: 'The Green Stanchion',
    set: 'grown over on purpose, so that the wood itself would guard it',
    loosens: 'The Snarl unknots. Old paths reappear that nobody wants.' },
  { plane: 'caverns', name: 'The Deep Stanchion',
    set: 'placed below the last cavern, past where anyone digs',
    loosens: 'Something very large stops digging, and starts listening.' },
  { plane: 'bureau', name: 'The Filed Stanchion',
    set: 'entered into the register, and thereby considered handled',
    loosens: 'A clerk stamps a form. The form was the stanchion.' },
  { plane: 'nodes', name: 'The Node Stanchion',
    set: 'wedged into raw arcana, where the power would keep it fed',
    loosens: 'The Nodes discharge all at once. The sky is briefly a diagram.' },
  { plane: 'seal', name: 'The Ninth',
    set: 'struck last, by a rider whose name was taken out of the record',
    loosens: 'This one you strike yourself. There is no ninth chronicler.' },
];

// ---------------------------------------------------------------------------
// PROCEDURAL FLESH — the vocabulary the chronicler draws on.
// ---------------------------------------------------------------------------
const PRIOR_RIDER_FATE = [
  'reached {plane} and was never accounted for',
  'reached {plane}, turned, and rode back up — the only one who ever has',
  'reached {plane} and is still there, by some accounts, still at the gallop',
  'was refused a mount at {plane} on a technicality and died of it',
  'broke {n} stanchions and stopped, which the Guild calls prudence',
  'made it to {plane} on a Steppe Courser, which nobody has managed since',
  'reached {plane} and drank a phial the Surveyor will not name',
  'turned aside at {plane} for a stair that is not on the map',
  'reached {plane} and is said to still be sitting, filing for company',
];

const PRIOR_RIDER_NAME = [
  'Vessa of the Long Rein', 'Korrin Ninefold', 'the Rider Bramwell',
  'Ashet the Unhorsed', 'Dunmar Coldspur', 'the Cavalier Ilse',
  'Roskan Two-Saddles', 'the Rider Without A Chapter', 'Peryn the Second-Fastest',
  'Old Garrow', 'the Rider Whose Name Was Struck', 'Sabra of the Broken Lance',
];

const BETRAYAL = [
  '{a} set the Seal and {b} was made to hold the hammer, and has resented it since',
  '{a} argued the Seal should never have been set; {b} had them removed from the record',
  '{a} and {b} both claim to have struck the first stanchion, and both may be lying',
  '{a} sold the Seal\'s location to {b}, who filed it and forgot it',
  '{a} bred the mount that broke the first ward; {b} took the credit and the stable',
];

const STABLE_LINE = [
  'bred at {plane} for nine generations, and shortening still',
  'the last of its line; the stable burned and the record with it',
  'not bred at all — caught, and never quite convinced',
  'bred to break wards, and for nothing else',
  'a Bureau requisition that was never collected',
  'a gift, which in the Guild means a debt',
];

const OMEN = [
  'You feel this plane has been ridden recently, and badly.',
  'You feel there is something here that does not want to be arrived at.',
  'You feel the stanchion nearby. It hums when you move fast.',
  'You feel watched by something that is counting your speed.',
  'You feel nothing at all, which is worse.',
  'You feel a lance was broken here, and not long ago.',
  'A sitting thing has filed for company.',
  'You feel the late stamp. Something is already arriving.',
  'The slate has a second drawer on this landing.',
  'You feel a stair that is not a plane.',
];

// ---------------------------------------------------------------------------
export class Chronicle {
  /**
   * @param {() => number} rng  seeded uniform source (pass ROT.RNG.getUniform)
   */
  constructor(rng, opts = {}) {
    this.rng = rng;
    this.era = opts.era | 0;
    this.entries = [];          // stamped as the run happens
    this.factions = generateFactions(rng, PLANES, { era: this.era });
    this.prologue = this._buildPrologue();
    this.stanchionsBroken = 0;
    this.planeOmens = {};
  }

  _pick(arr) { return arr[Math.floor(this.rng() * arr.length) % arr.length]; }

  _buildPrologue() {
    const setter = this._pick(this.factions);
    const other = this._pick(this.factions.filter((f) => f !== setter)) || setter;
    const rider = this._pick(PRIOR_RIDER_NAME);
    const reachedIdx = 2 + Math.floor(this.rng() * 6);
    const fate = this._pick(PRIOR_RIDER_FATE)
      .replace('{plane}', PLANES[reachedIdx].name)
      .replace('{n}', String(reachedIdx));
    const betrayal = this._pick(BETRAYAL)
      .replace('{a}', setter.name)
      .replace('{b}', other.name);

    this.setter = setter;
    this.rival = other;
    this.priorRider = { name: rider, fate, reached: reachedIdx + 1 };

    return {
      setter, rival: other, rider, betrayal, fate,
      lines: [
        'THE NINE PLANES are nine small planes, and yours.',
        'Nobody past them has heard of them. Everybody past them is about to.',
        '',
        'All nine of the Seal\u2019s stanchions were driven at home \u2014 which the',
        'metropolitan chapters have spent nine centuries finding unremarkable.',
        'The Nine were the head of the nail. The Outer Eighteen are its length.',
        '',
        `The Seal was set by ${setter.name}, whose arms are:`,
        `    ${setter.arms.blazon}`,
        '',
        reasonForArms(setter),
        'The houses do not quarter for love of the painter. The Stair takes sons.',
        'The Bureau will not file a name with no body under it. So they take in a',
        'rider, or a cadet, or a third house, and the heater has to hold the proof.',
        '',
        `${betrayal}.`,
        '',
        `Before you, ${rider} ${fate}.`,
        '',
        'Nine stanchions hold it. A ward breaks only for a rider at full career.',
        'That is why the Guild breeds mounts. That is why you were given one.',
        '',
        'The First Rider fastened the Eighteen Points of the Kit before the',
        'Ninth was struck: lamp, rings, gorget, coat, helm, the lot — and',
        'nine more on the horse, half as many: five plates of barding, the',
        'cloth, how they are shod, the stirrups, and the seat. One ordinance',
        'per stanchion for the mount. The Guild still issues the lamp, the',
        'reins, a chapter saddle, and chapter irons. The farrier shoes to the',
        'plane. The rest you take off the road.',
        '',
        'The First Rider also walked a stair that is not a plane. The',
        'Surveyor still keeps that dive in a second drawer of the slate:',
        'phials that unmake, writs that call the hall, sitting things that',
        'will not walk. The jokes on the road are filings from it. The',
        'Seal was set with a crack on purpose. The door is open a crack.',
        '',
        'Ride out past the Nine and you will be patronised by better-funded',
        'people on better horses. Ride far enough and you will find every chain',
        'in the multiverse running back up toward a nine-plane backwater',
        'that nobody could name.',
      ],
    };
  }

  /**
   * Learn which wardens this run drew, and fold them into the prologue.
   *
   * The spine already explains WHY wardens exist; naming the ones actually
   * waiting for you is free foreshadowing, and it makes the prologue different
   * every run without the generator having to work any harder.
   */
  noteWardens(wardens, planes) {
    this.wardens = wardens || {};
    const named = Object.entries(this.wardens)
      .map(([k, w]) => ({ depth: Number(k) + 1, plane: planes[Number(k)], def: w }))
      .sort((a, b) => a.depth - b.depth);
    if (!named.length) return;

    this.wardenRoll = named;
    const deepest = named[named.length - 1];
    const first = named[0];

    const lines = [
      '',
      'They did not leave the stanchions unattended.',
      `On ${first.plane.name}, ${first.def.name}. ` +
        (named.length > 2 ? `On ${named[1].plane.name}, ${named[1].def.name}. ` : ''),
      `And at the bottom, on ${deepest.plane.name}: ${deepest.def.name}.`,
      '',
      `${deepest.def.lore}`,
      '',
      'Each is BRACED. Nothing you can do standing still will matter to one.',
      'A ward opens to a charge; so does a warden.',
    ];
    this.prologue.lines = this.prologue.lines.concat(lines);
    this.stamp('prologue', `${named.length} wardens stand on the stanchions this journey.`);
  }

  /** The roll of wardens, for the codex page. */
  wardenPage() {
    if (!this.wardenRoll || !this.wardenRoll.length) {
      return ['No wardens are known to you yet. Begin a journey.'];
    }
    const felled = new Set(this.entries.filter((e) => e.kind === 'warden')
      .map((e) => e.text.split(' fell on ')[0]));
    const out = [];
    for (const w of this.wardenRoll) {
      const dead = felled.has(w.def.name);
      out.push(`${dead ? '\u2620' : '\u2020'} ${w.depth}. ${w.def.name}  \u2014 ${w.plane.name}`);
      out.push(`     ${dead ? w.def.lore : '(still standing)'}`);
    }
    return out;
  }

  /** The faction whose writ runs on a given plane. */
  factionFor(planeId) {
    return this.factions.find((f) => f.plane === planeId) || this.factions[0];
  }

  /** Angband-style level feeling, rolled once per plane and remembered. */
  omenFor(planeId) {
    if (!this.planeOmens[planeId]) {
      const plane = PLANES.find((p) => p.id === planeId);
      this.planeOmens[planeId] = this.rng() < 0.5 && plane
        ? plane.feeling
        : this._pick(OMEN);
    }
    return this.planeOmens[planeId];
  }

  /** The long stair is on this landing. One line. The Surveyor does not look up. */
  stairOmen() {
    return this._pick([
      'A sitting thing has filed for company.',
      'You feel the late stamp. Something is already arriving.',
      'The slate has a second drawer on this landing.',
      'You feel a stair that is not a plane.',
      'A joke of the dive is on the road. The Surveyor will not look up.',
    ]);
  }

  noteStair(kind, name) {
    this.stair = this.stair || { kinds: [], names: [] };
    if (kind && this.stair.kinds.indexOf(kind) < 0) this.stair.kinds.push(kind);
    if (name) this.stair.names.push(name);
    const who = name || 'the long stair';
    return this.stamp('stair',
      kind === 'beast' ? `${who} is on the landing. A filing from the dive.`
        : kind === 'kit' ? `${who} comes off the slate's second drawer.`
          : `The long stair is in this ride. ${who}.`);
  }

  /** A stable-line for a mount, so a purchase has a small story attached. */
  stableLineFor(mountId) {
    const m = MOUNT_BY_ID[mountId];
    if (!m) return '';
    const home = PLANES.find((p) => p.id === m.home);
    return this._pick(STABLE_LINE).replace('{plane}', home ? home.name : 'the Steppe');
  }

  // -------------------------------------------------------------------------
  // Stamping — called by game.js as the run actually unfolds.
  // -------------------------------------------------------------------------
  stamp(kind, text, meta = null) {
    this.entries.push({ kind, text, meta, at: this.entries.length });
    if (this.entries.length > 120) this.entries.shift();
    return text;
  }

  arrive(plane, depth) {
    const f = this.factionFor(plane.id);
    const st = STANCHIONS[Math.min(depth - 1, STANCHIONS.length - 1)];
    this.stamp('arrive',
      `${romanize(depth)}. ${plane.name} — ${st.name}, ${st.set}.`,
      { plane: plane.id, faction: f.id });
    return [
      `${st.name}`,
      st.set.charAt(0).toUpperCase() + st.set.slice(1) + '.',
      '',
      `Under the writ of ${f.name}, which ${f.stance}.`,
      `“${f.motto}”`,
      '',
      this.omenFor(plane.id),
    ];
  }

  breakStanchion(plane, depth) {
    this.stanchionsBroken++;
    const st = STANCHIONS[Math.min(depth - 1, STANCHIONS.length - 1)];
    this.stamp('stanchion', `${st.name} loosened. ${st.loosens}`, { plane: plane.id });
    return st.loosens;
  }

  acquire(mountId) {
    const m = MOUNT_BY_ID[mountId];
    if (!m) return '';
    const line = this.stableLineFor(mountId);
    const arc = ARCANA[m.arcana];
    const txt = `Took up the ${m.name} — ${arc ? arc.name : ''} — ${line}.`;
    this.stamp('mount', txt, { mount: mountId });
    return txt;
  }

  fell(name, planeId) {
    this.stamp('kill', `Felled a ${name} in ${planeName(planeId)}.`, { planeId });
  }

  /** The closing lines, written at death or at the Seal. */
  epilogue(outcome, ctx = {}) {
    const lines = [];
    const n = this.stanchionsBroken;
    if (outcome === 'seal') {
      lines.push('THE NINTH STANCHION IS STRUCK.');
      lines.push('');
      lines.push('Whatever the Seal held, it is no longer held. The chroniclers');
      lines.push('will argue for a century about whether that was the right call.');
      lines.push(`They will spell your name ${ctx.initials || 'AAA'}, and get it wrong.`);
      if (ctx.stair) {
        lines.push('');
        lines.push('The Surveyor filed the long stair against your name, and did not look up.');
      }
    } else if (n === 0) {
      lines.push('You did not loosen a single stanchion.');
      lines.push(`${this.setter.name} will not even be told.`);
      if (ctx.stair) {
        lines.push('The Surveyor filed the long stair anyway.');
      }
    } else {
      lines.push(`${n} of nine stanchions loosened.`);
      lines.push('');
      lines.push(`${this.priorRider.name} managed ${this.priorRider.reached}.`);
      lines.push(n > this.priorRider.reached
        ? 'You did better. The record will say otherwise.'
        : n === this.priorRider.reached
          ? 'Exactly as far. The chroniclers love a tie; nobody else does.'
          : 'Not as far. There is no shame in it, and no song either.');
      if (ctx.stair) {
        lines.push('');
        lines.push('The Surveyor filed the long stair against your name, and did not look up.');
      }
    }
    return lines;
  }

  /** The Chronicle as a readable page — the attract-mode splash reads this. */
  page(maxLines = 14) {
    const out = [];
    for (const e of this.entries.slice(-maxLines)) out.push(e.text);
    return out.length ? out : ['The Chronicle is empty. Ride, and it will fill.'];
  }

  /** The politics page: who bears what, and who is kin to whom. */
  politicsPage() {
    const out = [];
    for (const f of this.factions) {
      out.push(`${f.name} — ${f.kindLabel}`);
      out.push(`   ${f.arms.blazon}`);
      const lin = describeLineage(f);
      if (lin.length) out.push(`   ${lin.join(' ')}`);
      out.push(`   ${reasonForArms(f)}`);
      out.push('');
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
function planeName(id) {
  const p = PLANES.find((x) => x.id === id);
  return p ? p.name : 'somewhere';
}

export function romanize(n) {
  const L = { X: 10, IX: 9, V: 5, IV: 4, I: 1 };
  let r = '', v = n;
  for (const k in L) { while (v >= L[k]) { r += k; v -= L[k]; } }
  return r || 'I';
}
