// ============================================================================
// THE OTHER MAGICS — what everyone who is not a cavalier does instead.
//
// v4.30. Three reports, and they turn out to be one feature:
//
//   *"make sure the followers actually attack and or use their full range of
//    abilities and make sure they -have- all their logical abilities for who
//    they are if they're not wired up yet, wire them now"*
//
//   *"they might have different flavors of internal magic spell systems if
//    theyre not a cavalier by trade"*
//
//   *"ordinarily this is sacrilegious but they would have spells for sure,
//    just not as nice as the cavaliers or of a vEry DIFFERENT mould"*
//
// ── WHAT WAS ACTUALLY THERE ───────────────────────────────────────────────
// Sixteen companions, SEVEN behaviours, and `skirmish` — the default — did
// nothing at all except for one hard-coded clause about the Under-Clerk. So
// half the roster walked beside the horse and hit things, while their own
// blurbs promised otherwise:
//
//   the FARRIER      "Keeps the MOUNT sound rather than the rider."   never did
//   the HOUND-MASTER "The dogs are implied and lethal."               no dogs
//   the HERALD       "Wardens respond to being announced at."         never announced
//   the QUARTERMASTER"Finds essence in places essence has no business" never found any
//   the LAMPLIGHTER  "Senses hidden walls at twice the distance"      sensed nothing
//   the PIKEMAN      "Sets a pike. Things that charge meet the pike"  set nothing
//   the CHRONICLER   "Things that are written down score more"        wrote nothing
//   the OUTRIDER     "Comes back with the shape of the plane"         came back with nothing
//
// Eight written promises, none kept. A blurb is a specification the player has
// already read; shipping one unimplemented is worse than shipping no blurb.
//
// ── THE SACRILEGE, AND WHY IT IS RIGHT ────────────────────────────────────
// The cavalier's magic is the Guild's: six spells, charged by MOMENTUM, spent
// from ESSENCE, aimed down a lane. It is the only magic this game has ever
// had, and it is a very particular thing — it requires a horse, a road, and a
// licence.
//
// Nobody else has any of those. So nobody else casts like that, and giving a
// Hedge-Wizard a smaller version of the cavalier's spellbook would be the
// worst possible answer: it makes the follower a diminished player instead of
// a different person. Each calling gets its own TRADITION, with:
//
//   A DIFFERENT FUEL.  The cavalier burns speed and essence. A chirurgeon
//                      burns HER OWN BLOOD. A skald burns BREATH and needs
//                      unbroken time. A clerk burns STANDING. A lamplighter
//                      burns OIL and it runs out.
//   A DIFFERENT SHAPE. None of them is a lane. Chirurgy is a touch, plainsong
//                      is a field that builds, precedent is a declaration that
//                      simply becomes true, ironwork touches TACK and not
//                      flesh — the only magic in the game that does.
//   A LOWER CEILING.   Every one of them is narrower than the cavalier's six.
//                      That is the deference the report asks for, and it is
//                      earned rather than asserted: they are weaker because
//                      their fuel is scarcer, not because a number says so.
//
// ── LEADER-AGNOSTIC ───────────────────────────────────────────────────────
// `intentFor` takes a FOLLOWER and a SCENE. Nothing in it knows whose retinue
// it is looking at, so a rival cavalier's household uses the same traditions —
// which is the same rule `mending.js` follows and for the same reason: a rule
// that only applies to the player makes rivals quietly worse over a long run.
// ============================================================================

/**
 * THE TRADITIONS. Each is a school with its own fuel, and the fuel is the
 * design — change it and you have a different kind of person.
 */
import { pronOf } from './gender.js';   // v11.03 — pronOf: the one sex fact speaks
export const TRADITIONS = {
  chirurgy: {
    name: 'Chirurgy',
    fuel: 'blood',
    note: 'Mends by taking the hurt into herself. Costs the caster, never the world.',
  },
  hedgecraft: {
    name: 'Hedgecraft',
    fuel: 'prepared',
    note: 'A satchel of cantrips prepared before the ride. Spent, and gone until a Seat.',
  },
  plainsong: {
    name: 'Plainsong',
    fuel: 'breath',
    note: 'Builds while nothing interrupts him. A long note broken is a long note wasted.',
  },
  ironwork: {
    name: 'Ironwork',
    fuel: 'stock',
    note: 'Touches TACK, not flesh. The only magic in this game that mends a horse.',
  },
  beastspeech: {
    name: 'Beast-speech',
    fuel: 'kennel',
    note: 'Calls what is already out there. The dogs were always implied; now they arrive.',
  },
  precedent: {
    name: 'Precedent',
    fuel: 'standing',
    note: 'Cites a rule until it becomes true. Costs the citer, in the way citing always does.',
  },
  lamplight: {
    name: 'Lamplight',
    fuel: 'oil',
    note: 'Shows what is there. Never harms anything, and runs out.',
  },
  drill: {
    name: 'Drill',
    fuel: 'discipline',
    note: 'No fuel and no magic. Long cooldowns and a formation that holds.',
  },
  larceny: {
    name: 'Larceny',
    fuel: 'opportunity',
    note: 'Only works on somebody who is busy with you.',
  },
  vault: {
    name: 'The Vault',
    fuel: 'borrowed momentum',
    note: 'Spends the RIDER’s speed, not his own. The one tradition that taxes you.',
  },
};

/**
 * WHICH TRADITION A JOB BELONGS TO, and what its working is called.
 *
 * By JOB rather than by id, so a companion added tomorrow inherits a tradition
 * from what it DOES — the same rule `powers.js` follows for slots and for the
 * same reason: a table keyed by instance rots the moment content is added.
 */
export const JOB_TRADITION = {
  Healer:             { school: 'chirurgy',   working: 'the Laying On' },
  Physician:          { school: 'chirurgy',   working: 'the Guild Suture' },
  'White Mage':       { school: 'chirurgy',   working: 'the Greater Suture' },
  Magus:              { school: 'hedgecraft', working: 'a prepared cantrip' },
  Bard:               { school: 'plainsong',  working: 'a marching air' },
  Loremaster:         { school: 'precedent',  working: 'an entry in the account' },
  Smith:              { school: 'ironwork',   working: 'a cold shoeing' },
  Beastward:          { school: 'beastspeech', working: 'the whistle' },
  Officer:            { school: 'precedent',  working: 'the forms of words' },
  Bureau:             { school: 'precedent',  working: 'a requisition' },
  Seeker:             { school: 'lamplight',  working: 'the long lamp' },
  Scout:              { school: 'lamplight',  working: 'the ride ahead' },
  Thief:              { school: 'larceny',    working: 'a light hand' },
  Lancer:             { school: 'vault',      working: 'the vault' },
  Dragoon:            { school: 'vault',      working: 'the high vault' },
  Bulwark:            { school: 'drill',      working: 'setting the pike' },
  Guard:              { school: 'drill',      working: 'locking the shield' },
  Retainer:           { school: 'drill',      working: 'closing up' },
  'Veteran Retainer': { school: 'drill',      working: 'holding the line' },
  Veteran:            { school: 'drill',      working: 'holding the line' },
  Spear:              { school: 'drill',      working: 'the spear-wall' },
  Sling:              { school: 'drill',      working: 'the sling' },
  Bill:               { school: 'drill',      working: 'the bill' },
  Arbalest:           { school: 'drill',      working: 'the arbalest' },
  Sap:                { school: 'drill',      working: 'the sap' },
  Serjeant:           { school: 'drill',      working: 'the file' },
  Household:          { school: 'drill',      working: 'the household' },
  drover:             { school: 'drill',      working: 'the droving' },
  runner:             { school: 'drill',      working: 'the run' },
  spearman:           { school: 'drill',      working: 'the spear-wall' },
  serjeant:           { school: 'drill',      working: 'the file' },
  armiger:            { school: 'drill',      working: 'the arms' },
  household:          { school: 'drill',      working: 'the household' },
  knight:             { school: 'drill',      working: 'the charge' },
  baron:              { school: 'drill',      working: 'holding the hall' },
  Rogue:              { school: 'larceny',    working: 'a light hand' },
  'Master Bard':      { school: 'plainsong',  working: 'a court air' },
  'Master Scout':     { school: 'lamplight',  working: 'the ride ahead' },
  Pathfinder:         { school: 'lamplight',  working: 'the ride ahead' },
  'Master Smith':     { school: 'ironwork',   working: 'a cold shoeing' },
  Beastlord:          { school: 'beastspeech', working: 'the whistle' },
  'High Officer':     { school: 'precedent',  working: 'the forms of words' },
  'High Bureau':      { school: 'precedent',  working: 'a requisition' },
  'Master Seeker':    { school: 'lamplight',  working: 'the long lamp' },
  'Great Bulwark':    { school: 'drill',      working: 'setting the pike' },
  'High Chronicler':  { school: 'precedent',  working: 'an entry in the account' },
};

export function traditionOf(f) {
  const t = JOB_TRADITION[f && f.job];
  if (!t) return null;
  return Object.assign({}, TRADITIONS[t.school], {
    school: t.school, working: t.working,
  });
}

/**
 * HOW MANY TIMES A FOLLOWER CAN WORK, per plane, by fuel.
 *
 * The scarcity IS the deference. A cavalier casts as often as they can build
 * speed and pay essence, which on a long plane is a great many times. A
 * chirurgeon can bleed herself four times before it stops being sensible.
 */
export function chargesOf(f) {
  const t = traditionOf(f);
  if (!t) return 0;
  const rung = Math.max(0, Math.min(7, f.rung | 0));
  const base = {
    chirurgy: 4, hedgecraft: 3, plainsong: 5, ironwork: 3, beastspeech: 3,
    precedent: 3, lamplight: 4, drill: 99, larceny: 99, vault: 99,
  }[t.school];
  if (base >= 99) return 99;              // no reservoir; a cooldown is the limit
  // v4.35b - MASTERY. A named practitioner of a school is not "a slightly
  // better one": the whole point of meeting somebody who is genuinely good at
  // this is that the difference is obvious in the first ten minutes. Three
  // more workings per grade, on top of everything rank already gives.
  return base + (f.promoted ? 2 : 0) + Math.floor(rung / 3) + (f.mastery | 0) * 3;
}

export function chargesLeft(f) {
  const cap = chargesOf(f);
  if (cap >= 99) return 99;
  return Math.max(0, cap - (f.workedThisPlane | 0));
}

/**
 * WHAT THIS FOLLOWER WOULD DO RIGHT NOW.
 *
 * PURE. Returns an INTENT — `{ act, ... }` — and never touches the world;
 * `game.js` carries it out. Same split as `parley.js` and `audience.js`: the
 * rules are testable in a harness and the consequences are not.
 *
 * `scene` = {
 *   target, adj, distToTarget, leaderHp, leaderHpMax, leaderMomentum,
 *   mountHp, mountHpMax, tackWorn, foesNear, hiddenNear, unexploredNear,
 *   wardenNear, kills, depth, turn, standing
 * }
 */
export function intentFor(f, scene = {}) {
  const t = traditionOf(f);
  if (!t) return null;
  if ((f.cd | 0) > 0) return null;
  if (chargesLeft(f) <= 0 && chargesOf(f) < 99) {
    return { act: 'spent', school: t.school, working: t.working,
             say: `${f.name} has nothing left prepared.` };
  }

  switch (t.school) {
    // ---------------------------------------------------------------------
    // CHIRURGY — she takes the hurt into herself. The opposite of the
    // cavalier's magic in the only way that matters: it costs the CASTER.
    // ---------------------------------------------------------------------
    case 'chirurgy': {
      const missing = (scene.leaderHpMax | 0) - (scene.leaderHp | 0);
      const mine = f.hp | 0;
      // She will not bleed herself below a third. A chirurgeon who kills
      // herself mending you is a chirurgeon you have for one plane.
      const floor = Math.ceil((f.hpMax | 0) / 3);
      const canGive = Math.max(0, mine - floor);
      if (missing < 3 || canGive < 2) return null;
      const heal = Math.min(f.heal || 7, missing, canGive * 2);
      return {
        act: 'chirurgy', school: t.school, working: t.working,
        heal, cost: Math.ceil(heal / 2), target: 'leader',
        say: `${f.name} works ${t.working}. It costs her, and she does not mention it.`,
      };
    }

    // ---------------------------------------------------------------------
    // HEDGECRAFT — prepared before the ride, spent, and gone until a Seat.
    // Vancian, deliberately: it is the oldest "not the hero's magic" there is,
    // and the unreliability is the character.
    // ---------------------------------------------------------------------
    case 'hedgecraft': {
      if (!scene.target) return null;
      if ((scene.distToTarget | 0) > (f.range || 6)) return null;
      // Which cantrip came out of the satchel is not up to him.
      const roll = ((f.workedThisPlane | 0) + (scene.turn | 0)) % 3;
      const kinds = ['bolt', 'snare', 'guttering'];
      return {
        act: 'hedgecraft', school: t.school, working: t.working,
        kind: kinds[roll],
        power: (f.bolt || 5) + (f.promoted ? 3 : 0),
        say: roll === 0 ? `${f.name} lets a bolt go.`
           : roll === 1 ? `${f.name} snares it with something out of the satchel.`
           : `${f.name}'s cantrip guts and gutters. It still did something.`,
      };
    }

    // ---------------------------------------------------------------------
    // PLAINSONG — breath and TIME. It builds while nothing interrupts him,
    // and a long note broken is a long note wasted. Nothing else in this game
    // asks a follower to be left alone.
    // ---------------------------------------------------------------------
    case 'plainsong': {
      const held = f.songHeld | 0;
      if ((scene.foesNear | 0) > 0 && held > 0) {
        return { act: 'song-broken', school: t.school, working: t.working,
                 say: `${f.name}'s air breaks off. ${pronOf(f).He} will have to start again.` };   // v11.03 — the tune that breaks off
      }
      if (held < 3) {
        return { act: 'song-hold', school: t.school, working: t.working,
                 say: held === 0 ? `${f.name} strikes up an air.` : '' };
      }
      return {
        act: 'plainsong', school: t.school, working: t.working,
        haste: 10 + held * 2, ward: f.promoted ? 4 : 0,
        say: `${f.name} brings the air round to its end. Everyone rides better for it.`,
      };
    }

    // ---------------------------------------------------------------------
    // IRONWORK — TACK, not flesh. The only magic in this game that mends a
    // horse, which is exactly what the Farrier's blurb has always claimed and
    // never once done.
    // ---------------------------------------------------------------------
    case 'ironwork': {
      const hurt = (scene.mountHpMax | 0) - (scene.mountHp | 0);
      const loose = (scene.tackLoose | 0);
      if (hurt < 4 && loose <= 0) return null;
      // v4.50 - THE RETROACTIVE HALF, which is the whole reason this school
      // rides on the FLASHBACK axis (Blades in the Dark, 2015) and which v4.30
      // deferred with the note that it is "the single most alien mechanic in
      // the survey". He did not mend the horse just now. **He shod her before
      // you left**, and the wound the plane inflicted an hour ago simply did
      // not happen to a horse shod like that. It costs coin because the
      // requisition really was filed and really was paid for.
      //
      // Only for damage already taken, and only once the reservoir has been
      // opened - a flashback that fires on the first turn of a plane is just a
      // heal wearing a story.
      const retro = hurt >= 8 && (f.workedThisPlane | 0) >= 1;
      return {
        act: 'ironwork', school: t.school, working: t.working,
        retro,
        mend: retro
          ? Math.min((f.heal || 5) * 2 + 4, hurt)
          : Math.min(f.heal || 5, Math.max(0, hurt)),
        tighten: loose > 0 ? 1 : 0,
        say: retro
          ? `${f.name} looks at the leg and says ${pronOf(f).he} shod her for this before you `
            + `left. You do not remember ${pronOf(f).him} doing it. The leg is sound.`
          : loose > 0
            ? `${f.name} works round the horse and takes up what had gone slack.`
            : `${f.name} sees to the horse. The horse first. Always the horse.`,
      };
    }

    // ---------------------------------------------------------------------
    // BEAST-SPEECH — the dogs were "implied and lethal" for fourteen versions.
    // They arrive now. Called from what is already out there, so it costs the
    // kennel rather than the caster.
    // ---------------------------------------------------------------------
    case 'beastspeech': {
      if (!scene.target || (scene.distToTarget | 0) > 7) return null;
      const pack = 2 + (f.promoted ? 2 : 0) + Math.floor((f.rung | 0) / 3);
      return {
        act: 'beastspeech', school: t.school, working: t.working,
        pack, bite: Math.max(2, Math.round((f.atk | 0) * 0.6)),
        say: `${f.name} whistles once. The dogs were never far away.`,
      };
    }

    // ---------------------------------------------------------------------
    // PRECEDENT — the bureaucratic magic this game has been joking about for
    // forty versions, taken seriously at last. You cite a rule until it is
    // true. It works, and it costs you in the way citing a rule always does.
    // ---------------------------------------------------------------------
    case 'precedent': {
      if (scene.wardenNear) {
        return {
          act: 'precedent-announce', school: t.school, working: t.working,
          // THE ONLY PRECEDENT WORKING THAT CITES SOMETHING FOREIGN, and
          // therefore the only one the Nobilis domain gate applies to. Filing
          // your kills and writing up the account both cite YOUR OWN record,
          // which is on a roll by definition - you hold a licence. Found by
          // the harness the hour the gate was wired: the Quartermaster and the
          // Chronicler both went mute against a nameless goblin, which is the
          // gate being right about the wrong subject.
          citesForeign: true,
          say: `${f.name} announces you, at length and with the correct forms. `
             + 'The warden, unexpectedly, listens.',
        };
      }
      if ((scene.kills | 0) > 0) {
        const stipend = 1 + Math.floor((scene.depth | 0) / 2) + (f.promoted ? 2 : 0);
        return {
          act: 'precedent-stipend', school: t.school, working: t.working,
          essence: stipend, standing: -1,
          say: `${f.name} files the morning's work. A stipend of ${stipend} clears.`,
        };
      }
      if (f.job === 'Loremaster') {
        return {
          act: 'precedent-record', school: t.school, working: t.working,
          score: 20 + (scene.depth | 0) * 4,
          say: `${f.name} writes it down. Things that are written down count for more.`,
        };
      }
      return null;
    }

    // ---------------------------------------------------------------------
    // LAMPLIGHT — shows what is there, harms nothing, and runs out. The only
    // school whose whole purpose is information.
    // ---------------------------------------------------------------------
    case 'lamplight': {
      if (!(scene.hiddenNear | 0) && !(scene.unexploredNear | 0)) return null;
      return {
        act: 'lamplight', school: t.school, working: t.working,
        // A master sees a very long way. Four tiles a grade, which on a plane
        // is the difference between finding a thing and finding everything.
        radius: (f.job === 'Scout' ? 9 : 6) + (f.promoted ? 3 : 0) + (f.mastery | 0) * 4,
        reveals: (scene.hiddenNear | 0) > 0 ? 'secret' : 'ground',
        say: (scene.hiddenNear | 0) > 0
          ? `${f.name} holds the lamp up. There is more here than there appears to be.`
          : `${f.name} rides ahead and comes back with the shape of it.`,
      };
    }

    // ---------------------------------------------------------------------
    // DRILL — no fuel and no magic. Long cooldowns, and a line that holds.
    // A pikeman SETS A PIKE, which he has claimed to do since v1.x.
    // ---------------------------------------------------------------------
    case 'drill': {
      if (f.job === 'Bulwark') {
        if (!(scene.foesNear | 0)) return null;
        return {
          act: 'set-pike', school: t.school, working: t.working,
          thorns: 4 + (f.promoted ? 4 : 0), duration: 6,
          say: `${f.name} sets the pike. Whatever charges the rider meets it first.`,
        };
      }
      if ((scene.foesNear | 0) >= 2) {
        return {
          act: 'close-up', school: t.school, working: t.working,
          ward: 2 + (f.promoted ? 2 : 0), duration: 5,
          say: `${f.name} closes up on the stirrup. The riding tightens.`,
        };
      }
      return null;
    }

    // ---------------------------------------------------------------------
    // LARCENY and THE VAULT — the two that already existed, formalised into
    // the same shape so nothing is a special case any more.
    // ---------------------------------------------------------------------
    case 'larceny': {
      if (!scene.adj || !scene.target) return null;
      return { act: 'larceny', school: t.school, working: t.working,
               take: 1 + (f.promoted ? 2 : 0),
               say: `${f.name} lifts something off it while it is busy with you.` };
    }

    case 'vault': {
      if (!scene.target || (scene.distToTarget | 0) < 2) return null;
      return { act: 'vault', school: t.school, working: t.working,
               power: (f.atk | 0) * 2 + (f.promoted ? 4 : 0),
               say: `${f.name} leaps and comes down lance-first.` };
    }

    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// WHOSE HOUSEHOLD IS IT — v4.35b
//
// v4.30 made every follower a caster and left the rivals mute. `mendRivals`
// looked for `lord.retinue || lord.household` and **neither has ever
// existed**, so the whole thing was a no-op wearing the shape of a fix — the
// exact failure this codebase keeps finding in new clothes.
//
// A house does not need a modelled person per servant to have a character. It
// needs to be KNOWN FOR something, and that is a fact about the house rather
// than a list: the Pale Bit keeps chirurgeons and everybody knows it, the Iron
// Fetlock keeps clerks, and you plan differently against each.
//
// Derived from the house's own id, so it is stable across a run, survives a
// save without being saved, and costs nothing.
// ---------------------------------------------------------------------------

/** The schools a house is known for. Two, or three for a great one. */
export function householdSchools(id, power) {
  const schools = Object.keys(TRADITIONS).filter((s) => s !== 'vault' && s !== 'larceny');
  let h = 2166136261 >>> 0;
  const key = String(id || '');
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const want = (power | 0) >= 30 ? 3 : 2;
  const out = [];
  for (let i = 0; out.length < want && i < 24; i++) {
    const s = schools[(h >>> (i % 5)) % schools.length];
    if (out.indexOf(s) < 0) out.push(s);
    h = Math.imul(h ^ (i + 1), 2246822519) >>> 0;
  }
  return out;
}

/**
 * WHAT A SCHOOL IS WORTH TO A HOUSE, per season.
 *
 * The same traditions, read at the strategic scale instead of the tactical
 * one. A chirurgeon keeps a household ALIVE, which on the board is strength
 * recovered; a clerk keeps it in FAVOUR; a lamplighter keeps it INFORMED,
 * which is the frontier it can see; a farrier keeps it MOVING.
 *
 * These are deliberately small. A house with three schools should be a house
 * you notice over a campaign, not one you cannot fight.
 */
export const STRATEGIC = {
  chirurgy:    { field: 'power',   amount: 2, line: 'their chirurgeons keep the household on its feet' },
  precedent:   { field: 'favour',  amount: 1, line: 'their clerks keep the house in the right' },
  lamplight:   { field: 'sight',   amount: 1, line: 'their lamplighters see further than the border' },
  ironwork:    { field: 'reach',   amount: 1, line: 'their farriers keep the riding shod and moving' },
  beastspeech: { field: 'power',   amount: 1, line: 'their kennels are famous and not for show' },
  plainsong:   { field: 'favour',  amount: 1, line: 'their skalds are heard in halls they have never entered' },
  hedgecraft:  { field: 'power',   amount: 1, line: 'they keep a hedge-wizard, which nobody admits to' },
  drill:       { field: 'power',   amount: 2, line: 'their household drills, which tells in the third hour' },
};

/** One sentence naming what a house is known for. For the audience pane. */
export function householdLine(id, power) {
  const schools = householdSchools(id, power);
  const said = schools.map((s) => (STRATEGIC[s] || {}).line).filter(Boolean);
  if (!said.length) return '';
  return said.length > 1
    ? `${said.slice(0, -1).join('; ')}; and ${said[said.length - 1]}.`
    : `${said[0]}.`;
}

/** One line for the Company page: what this person's magic even IS. */
export function traditionLine(f) {
  const t = traditionOf(f);
  if (!t) return '';
  const left = chargesLeft(f);
  const cap = chargesOf(f);
  const tail = cap >= 99 ? 'no reservoir — a cooldown is the limit' : `${left}/${cap} left this plane`;
  return `${t.name} · ${t.working} · fuel: ${t.fuel} · ${tail}`;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // EVERY JOB IN THE ROSTER HAS A TRADITION. A follower with none is mute,
  // which is the defect this file exists for.
  const JOBS = ['Retainer', 'Guard', 'Healer', 'Lancer', 'Thief', 'Magus', 'Bard',
                'Bureau', 'Scout', 'Smith', 'Beastward', 'Officer', 'Seeker',
                'Bulwark', 'Loremaster', 'Veteran Retainer', 'White Mage',
                'Physician', 'Dragoon', 'Veteran'];
  for (const job of JOBS) {
    if (!JOB_TRADITION[job]) { problems.push(`the ${job} has no tradition — mute`); continue; }
    const t = traditionOf({ job });
    if (!t) problems.push(`the ${job}'s tradition does not resolve`);
    else {
      if (!t.fuel) problems.push(`${t.name} burns nothing`);
      if (!t.working) problems.push(`the ${job} has no name for what they do`);
      if (!t.note) problems.push(`${t.name} explains nothing about itself`);
    }
  }

  // NO TWO SCHOOLS BURN THE SAME FUEL. The fuel IS the design; two schools
  // sharing one are one school with two names.
  const fuels = Object.values(TRADITIONS).map((t) => t.fuel);
  if (new Set(fuels).size !== fuels.length) {
    problems.push('two traditions burn the same fuel');
  }

  // AND NONE OF THEM BURNS WHAT THE CAVALIER BURNS. That is the whole
  // sacrilege clause: a follower casting off momentum and essence would be a
  // diminished player rather than a different person.
  for (const t of Object.values(TRADITIONS)) {
    if (/^(essence|momentum)$/.test(t.fuel)) {
      problems.push(`${t.name} burns the cavalier's own fuel`);
    }
  }

  // THE SCARCE SCHOOLS RUN OUT, and the disciplined ones do not.
  const her = { job: 'Healer', hp: 18, hpMax: 18, heal: 7 };
  if (chargesOf(her) >= 99) problems.push('chirurgy has an unlimited reservoir');
  if (chargesOf({ job: 'Guard' }) < 99) problems.push('drill was given a reservoir it does not need');
  her.workedThisPlane = 99;
  const spent = intentFor(her, { leaderHp: 1, leaderHpMax: 40 });
  if (!spent || spent.act !== 'spent') problems.push('an exhausted chirurgeon still worked');

  // CHIRURGY COSTS THE CASTER, AND SHE WILL NOT KILL HERSELF DOING IT.
  {
    const c = { job: 'Healer', hp: 18, hpMax: 18, heal: 7, name: 'she' };
    const out = intentFor(c, { leaderHp: 5, leaderHpMax: 40 });
    if (!out || out.act !== 'chirurgy') problems.push('a chirurgeon would not mend a hurt rider');
    else if (!(out.cost > 0)) problems.push('chirurgy was free');
    const dying = { job: 'Healer', hp: 5, hpMax: 18, heal: 7, name: 'she' };
    if (intentFor(dying, { leaderHp: 5, leaderHpMax: 40 })) {
      problems.push('a chirurgeon bled herself below the floor');
    }
  }

  // THE EIGHT BROKEN PROMISES ARE KEPT. Each of these blurbs shipped years
  // before its behaviour did; the assertion names the blurb.
  const kept = [
    ['Smith', { mountHp: 10, mountHpMax: 40 }, 'ironwork', 'keeps the MOUNT sound'],
    ['Beastward', { target: {}, distToTarget: 3 }, 'beastspeech', 'the dogs are implied and lethal'],
    ['Officer', { wardenNear: 1 }, 'precedent-announce', 'wardens respond to being announced at'],
    ['Bureau', { kills: 3, depth: 4 }, 'precedent-stipend', 'finds essence where essence has no business'],
    ['Seeker', { hiddenNear: 1 }, 'lamplight', 'senses hidden walls at twice the distance'],
    ['Bulwark', { foesNear: 2 }, 'set-pike', 'sets a pike'],
    ['Loremaster', { depth: 3 }, 'precedent-record', 'things written down score more'],
    ['Scout', { unexploredNear: 1 }, 'lamplight', 'comes back with the shape of the plane'],
  ];
  for (const [job, scene, want, promise] of kept) {
    const out = intentFor({ job, name: 'they', hp: 20, hpMax: 20, atk: 4 }, scene);
    if (!out) problems.push(`the ${job} still does nothing — blurb promises "${promise}"`);
    else if (out.act !== want) {
      problems.push(`the ${job} did "${out.act}" rather than ${want} ("${promise}")`);
    } else if (!out.say) problems.push(`the ${job} worked in silence`);
  }

  // PLAINSONG NEEDS TIME, AND BREAKS. Nothing else in the game asks a
  // follower to be left alone, and that is the point of the school.
  {
    const him = { job: 'Bard', name: 'he', songHeld: 0 };
    const a = intentFor(him, { foesNear: 0 });
    if (!a || a.act !== 'song-hold') problems.push('a skald would not begin an air');
    him.songHeld = 3;
    const b = intentFor(him, { foesNear: 0 });
    if (!b || b.act !== 'plainsong') problems.push('a held air never finished');
    else if (!(b.haste > 0)) problems.push('a finished air did nothing');
    him.songHeld = 2;
    const c = intentFor(him, { foesNear: 1 });
    if (!c || c.act !== 'song-broken') problems.push('an air was not broken by a fight');
  }

  // A COOLDOWN STOPS EVERYBODY, whatever their school.
  for (const job of ['Healer', 'Magus', 'Bulwark', 'Thief']) {
    if (intentFor({ job, cd: 3, hp: 20, hpMax: 20 }, { foesNear: 3, adj: true, target: {} })) {
      problems.push(`a ${job} on cooldown worked anyway`);
    }
  }

  // AND THE COMPANY PAGE CAN SAY WHAT SOMEBODY'S MAGIC IS.
  if (!/Chirurgy/.test(traditionLine({ job: 'Healer' }))) {
    problems.push('the Company page cannot name a chirurgeon’s school');
  }
  if (traditionLine({ job: 'Nothing At All' }) !== '') {
    problems.push('a job with no tradition claimed one');
  }
  return problems;
}
