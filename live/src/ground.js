// ============================================================================
// THE GROUND UNDER THE PLATES — v11.96 (V1196_THE_GROUND).
//
// v11.90 (inplay.js) kept fifty of the sixty-six "IN PLAY" plates and left a
// handful open because the ground they stand on did not exist: a plate cannot
// negate a storm in a world with no weather. Douglas, 2026-11-11, asked which
// way those should go: "Build the missing ground". This module is that ground:
//
//   The Weather Book     the March has a sky: fair, rain, storm, a day at a time
//   The Water Table      a ford runs high under that sky
//   The Terrain Ledger   tack wears on the road, and galls
//   The Goetica          a plane's foes have a heart, and it can break
//   A Node Shrine        essence has a full measure to be restored to
//   The Gate Network     a moongate you have used lands you true
//   The Twenty-Seven     ground in two plane families weighs at the Assize
//   The First Survey     the ground of a house's first survey is paper
//
// Rules of the house, kept here as in inplay.js:
//   - polybrag.js is the authority for every plate number. Nothing is restated.
//   - No ROT.RNG. The sky is a hash of the journey's seed, the country and the
//     day, so no other system's rolls move and a harness can name the weather.
//   - A hazard never kills. The ford bites; a foe finishes.
//   - One function and one scale for both sides: councilGround() weighs the
//     rider's claim and every rival's, and a rival on the road loses the same
//     day to the same storm (he steps when the rider steps).
//   - A sheet is FILED by a deed, as the five lithology sheets are. Until it is
//     filed the ground bites; after, the plate's promise holds.
//
// Not built here, on purpose: the Parcel Card. A detached garrison does not
// decay in this game (squads.garrisonHold), and inventing a decay for both
// sides so that a card can forgive it is a board change of its own.
//
// V1200_ONE_SUM — Douglas chose that board change. A rival house keeps a file
// of four on each parcel (the town watch's file, one scale). The same decay,
// one man a season, thins a detached garrison on both sides. A season's wages
// met, with a file still standing, punches the Parcel Card, and the plate
// keeps those men. garrisonHold still does not thin a parcel's yield.
// ============================================================================

import * as PB from './polybrag.js';
import { note, count } from './inplay.js';

export const MARK = 'V1196_THE_GROUND';

// ---------------------------------------------------------------------------
// Where the ground's own state lives: on the ascent, so it rides in the save.
// ---------------------------------------------------------------------------

/** books/tables: country -> 1. wear: mount id -> tenths. gates: region -> region. */
export function emptyGround() {
  return { books: {}, tables: {}, ledger: 0, wear: {}, gates: {}, measure: 0, first: null };
}

export function ground(g) {
  const host = (g && g.ascent) || g || {};
  if (!host.ground || typeof host.ground !== 'object') host.ground = emptyGround();
  const gr = host.ground;
  for (const k of ['books', 'tables', 'wear', 'gates']) if (!gr[k] || typeof gr[k] !== 'object') gr[k] = {};
  return gr;
}


/** FNV-1a over a string: the sky's only source of chance. */
export function hash(text) {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** The country a sheet is filed for: the lattice region under the rider. */
export function countryOf(g) {
  if (g && g.regionId) return String(g.regionId);
  return `march:${(g && g.march && g.march.depth) | 0}`;
}

function say(g, text, color) { if (g && typeof g.pushLog === 'function') g.pushLog(text, color); }

// ---------------------------------------------------------------------------
// THE SKY (Cadastre, The Weather Book)
// ---------------------------------------------------------------------------

export const STORM_IN_100 = 12;   // days in a hundred that storm
export const RAIN_IN_100 = 22;    // and that merely rain

/** The sky over one country on one day of one journey. Pure. */
export function skyFor(seed, country, day) {
  const roll = hash(`${seed}|${country}|${day | 0}`) % 100;
  if (roll < STORM_IN_100) return 'storm';
  if (roll < STORM_IN_100 + RAIN_IN_100) return 'rain';
  return 'fair';
}

/** What a day's ride comes to under a sky. A storm takes a third; rain takes a step. */
export function allowance(moveMax, sky, bookFiled) {
  const full = Math.max(1, moveMax | 0);
  if (bookFiled && PB.calcWeatherMovePenaltyNegated()) return full;
  if (sky === 'storm') return Math.max(1, full - Math.ceil(full / 3));
  if (sky === 'rain') return Math.max(1, full - 1);
  return full;
}

/** Today's sky over the rider. Never stored: it is a pure reading, so a reload cannot change the weather. */
export function skyToday(g) {
  const m = g && g.march;
  return m ? skyFor(g.runSeed | 0, countryOf(g), m.day | 0) : 'fair';
}

export function bookFiled(g, country) { return !!ground(g).books[country || countryOf(g)]; }

/** File the Weather Book for the country under the rider. True the first time. */
export function fileBook(g, why) {
  const gr = ground(g), c = countryOf(g);
  if (gr.books[c]) return false;
  gr.books[c] = 1;
  say(g, `The Weather Book takes this country's sky${why ? ` (${why})` : ''}. A storm here will not cost you the day again.`, '#8fd694');
  return true;
}

/**
 * DAWN ON THE MARCH. Called once a new day has been given its full allowance.
 * Reads the sky, files the Book for a storm ridden out yesterday, cuts the
 * day by the sky and by galled tack, mends the tack a night's worth, and
 * returns the sentence the day's banner adds.
 */
export function dawn(g) {
  const m = g && g.march;
  if (!m) return '';
  const gr = ground(g);
  const country = countryOf(g);
  // yesterday's sky over the country the rider wakes in: a storm ridden out is a sky learned
  if ((m.day | 0) > 0 && skyFor(g.runSeed | 0, country, (m.day | 0) - 1) === 'storm') fileBook(g, 'you rode a storm out under it');
  campTack(g);
  sample(g);
  const sky = skyToday(g);
  const full = Math.max(1, m.moveMax | 0);
  const filed = !!gr.books[country];
  let allow = allowance(full, sky, filed);
  const bits = [];
  if (sky !== 'fair') {
    if (allow === full) { note(g, 'weather'); bits.push(`${sky === 'storm' ? 'A storm' : 'Rain'} over the country; the Weather Book has this sky and the day keeps its measure.`); }
    else bits.push(`${sky === 'storm' ? 'A storm' : 'Rain'} over the country: the day gives ${allow} of ${full}.`);
  }
  if (galled(g)) {
    allow = Math.max(1, allow - 1);
    bits.push('The tack galls her: a step less today. An inn’s ostler will see to it.');
  }
  m.move = allow;
  return bits.length ? '  ' + bits.join('  ') : '';
}

// ---------------------------------------------------------------------------
// THE FORD (Cadastre, The Water Table)
// ---------------------------------------------------------------------------

export const FORD_WADE = 3;   // overworld.moveCostRidden: a land mount wading a ford
export const FORD_BITE = 2;   // what a ford in spate takes from rider and mount

function isFord(m, x, y) { return !!(m && m.tiles && m.tiles[y] && m.tiles[y][x] === 'ford'); }

export function tableFiled(g, country) { return !!ground(g).tables[country || countryOf(g)]; }

/** What a waded ford costs under today's sky. Pure (spawn probes ask too). */
export function fordCost(g, x, y, base) {
  const m = g && g.march;
  if (base !== FORD_WADE || !isFord(m, x, y)) return base;   // bridged, flown or swum: not a wade
  const sky = skyToday(g);
  if (sky === 'fair') return base;
  if (tableFiled(g) && PB.calcSafeRiverFording()) return base;
  return base + (sky === 'storm' ? 2 : 1);
}

/** The rider has just waded a ford. Fair water is sounded; foul water bites. */
export function forded(g, x, y, paid) {
  const m = g && g.march;
  if (!m || !isFord(m, x, y) || !(paid >= FORD_WADE)) return;
  const gr = ground(g), c = countryOf(g), sky = skyToday(g);
  if (sky === 'fair') {
    if (!gr.tables[c]) {
      gr.tables[c] = 1;
      say(g, 'You sound the ford in fair water: the Water Table has this country’s rivers now. They will not rise against you here.', '#8fd694');
    }
    return;
  }
  if (gr.tables[c]) { note(g, 'watertable'); return; }
  if (sky === 'storm' && g.player && g.player.hp > 1) {
    const took = Math.min(FORD_BITE, g.player.hp - 1);   // a hazard never kills
    g.player.hp -= took;
    say(g, `The ford is in spate and takes ${took} from you both. Sound it in fair water and the Water Table will keep it.`, '#7fb4d8');
  }
}

// ---------------------------------------------------------------------------
// THE TACK (Cadastre, The Terrain Ledger)
// ---------------------------------------------------------------------------

export const WEAR_PLAIN = 10;   // tenths of wear for a step on easy ground
export const WEAR_ROUGH = 30;   // and on ground that costs two or more
export const WEAR_GALL = 400;   // past this the girth galls and the day is a step short
// What a night's camp mends. Tuned on the harness's own number: a March day is 17 steps, so a
// plain day wears 170 and nets +60 (galled in about a week without an inn); a rough day of
// eight steps nets +130 (three days). With the Ledger entered, plain riding never galls.
export const WEAR_CAMP = 110;

function mountKey(g) { return (g && g.mount && g.mount.id) || 'mount'; }

export function tackWear(g) { return ground(g).wear[mountKey(g)] | 0; }
export function galled(g) { return tackWear(g) >= WEAR_GALL; }

/** A step spent on the March wears the tack; the Ledger, once filed, halves it. */
export function wearTack(g, cost) {
  if (!g || cost == null) return 0;
  const gr = ground(g), k = mountKey(g);
  const raw = cost >= 2 ? WEAR_ROUGH : WEAR_PLAIN;
  const add = gr.ledger ? PB.calcTackWear(raw) : raw;
  const before = gr.wear[k] | 0;
  gr.wear[k] = before + add;
  if (gr.ledger && g.march && g._grLedgerDay !== (g.march.day | 0)) { g._grLedgerDay = g.march.day | 0; note(g, 'terrain-ledger'); }
  if (before < WEAR_GALL && gr.wear[k] >= WEAR_GALL) {
    say(g, 'The girth has begun to gall her. Until an ostler sees to the tack, each day on the March is a step short.', '#c98f6a');
  }
  return add;
}

/** A night's camp: the rider sees to the leather. */
export function campTack(g) {
  const gr = ground(g), k = mountKey(g);
  if ((gr.wear[k] | 0) > 0) gr.wear[k] = Math.max(0, (gr.wear[k] | 0) - WEAR_CAMP);
}

/** An inn's ostler makes the tack whole, and enters it in the Ledger the first time. */
export function innTack(g) {
  const gr = ground(g), k = mountKey(g);
  const had = gr.wear[k] | 0;
  gr.wear[k] = 0;
  if (had > 0 && !gr.ledger) {
    gr.ledger = 1;
    say(g, 'The ostler makes the tack whole and enters it in the Terrain Ledger: from here the road wears it half as fast.', '#8fd694');
  } else if (had >= WEAR_GALL) {
    say(g, 'The ostler makes the tack whole. She goes easy under it again.', '#8fd694');
  }
  return had;
}

// ---------------------------------------------------------------------------
// THE FULL MEASURE (Cadastre, A Node Shrine)
// ---------------------------------------------------------------------------

/** The most essence carried at once on this journey: what "100%" is. */
export function sample(g) {
  if (!g) return 0;
  const gr = ground(g);
  if ((g.essence | 0) > gr.measure) gr.measure = g.essence | 0;
  return gr.measure;
}

/** The shrine restores essence to the full measure. Returns what it gave. */
export function shrineFill(g) {
  if (!g || !PB.calcNodeShrineCommunion().fullEssence) return 0;
  const full = sample(g);
  const add = full - (g.essence | 0);
  if (!(add > 0)) return 0;
  g.essence = full;
  return add;
}

// ---------------------------------------------------------------------------
// THE HEART OF A PLANE (Cartulary, Ars Goetica)
//
// Every hostile on a plane has a heart of four. A comrade killed within six
// tiles shakes it by one; the warden's fall shakes every heart on the plane by
// three. A foe whose shaking reaches its heart BREAKS: it runs from the rider
// for six turns, then steadies, and does not break twice. The warden's own
// household (within seven tiles of it when the plane is mustered) stands at
// the Goetica's figure, two lower. Wardens, outsiders, rooted things and the
// harmless do not break.
// ---------------------------------------------------------------------------

export const HEART = 4;
export const SHAKE_REACH = 6;
export const HOUSEHOLD_REACH = 7;
export const WARDEN_SHAKE = 3;
export const ROUT_TURNS = 6;

function apart(a, b) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); }

export function steadfast(e) { return !e || !!(e.warden || e.benign || e.outside || e.rooted || e.rallied); }

/** A foe's heart, stamped the first time it is asked for. */
export function heartOf(g, e) {
  if (e.heart == null) {
    const w = g && g.warden;
    e.household = !!(w && w !== e && w.hp > 0 && apart(e, w) <= HOUSEHOLD_REACH);
    e.heart = e.household ? PB.calcGoeticaBossMinionMorale(HEART) : HEART;
  }
  return e.heart;
}

/** A plane has just been built: every foe on it is given its heart. */
export function muster(g) {
  for (const e of (g && g.enemies) || []) if (e && !steadfast(e)) heartOf(g, e);
}

/** Something has been killed. Those who saw it are shaken; some break. Returns how many broke. */
export function comradeFell(g, dead) {
  if (!g || !dead || dead.benign) return 0;
  let broke = 0, house = 0;
  for (const e of g.enemies || []) {
    if (!e || e === dead || !(e.hp > 0) || e._slain || steadfast(e) || (e.routed | 0) > 0) continue;
    const heart = heartOf(g, e);
    const shake = dead.warden ? WARDEN_SHAKE : (apart(e, dead) <= SHAKE_REACH ? 1 : 0);
    if (!shake) continue;
    e.shaken = (e.shaken | 0) + shake;
    if (e.shaken < heart) continue;
    e.routed = ROUT_TURNS; e.rallied = 1;
    broke += 1;
    if (e.household) house += 1;
    if (typeof g.spawnFloat === 'function') g.spawnFloat(e.x, e.y, 'breaks', '#bfe9ff');
  }
  if (house) note(g, 'goetica', house);
  if (broke) {
    say(g, dead.warden
      ? `The warden is down, and ${broke === 1 ? 'one of its people breaks and runs' : `${broke} of its people break and run`}.`
      : `${broke === 1 ? 'One of them breaks' : `${broke} of them break`} and run${broke === 1 ? 's' : ''} at the sight of it.`, '#bfe9ff');
  }
  return broke;
}

/** Is this foe running this turn? Counts the rout down; at nought it steadies. */
export function routs(g, e) {
  if (!e || !((e.routed | 0) > 0)) return false;
  e.routed -= 1;
  if (e.routed === 0) e.shaken = 0;
  return true;
}

// ---------------------------------------------------------------------------
// THE GATE NETWORK (Cadastre)
//
// The Fold's rule stands: a crossing is a blind jump. What the Network adds is
// memory. The first time a moongate throws the rider from one country to
// another, that road is entered; the same gate lands true from then on, and
// the country it landed in remembers the way back.
// ---------------------------------------------------------------------------

export function gateRoute(g, from) {
  if (!from || !PB.calcMoongateScatterEliminated()) return null;
  return ground(g).gates[String(from)] || null;
}

/** Enter a crossing. `known` is true when the Network chose the landing. */
export function learnGate(g, from, to, known) {
  if (!from || !to) return;
  const gates = ground(g).gates;
  if (!gates[String(from)]) gates[String(from)] = String(to);
  if (!gates[String(to)]) gates[String(to)] = String(from);
  if (known) { note(g, 'gate-network'); say(g, 'The Gate Network holds this gate: it lands you true, where it landed you before.', '#bfe9ff'); }
  else say(g, 'A blind jump, entered on the Gate Network. This gate will land you here again.', '#9fb0c0');
}

// ---------------------------------------------------------------------------
// THE COUNCIL'S GROUND (Cadastre, The Twenty-Seven and The First Survey)
// ---------------------------------------------------------------------------

/** How many plane families a list of plane or realm ids spans. */
export function familiesOf(ids, familyKey) {
  const seen = new Set();
  for (const id of ids || []) if (id != null) seen.add(typeof familyKey === 'function' ? familyKey(id) : String(id));
  return seen.size;
}

/**
 * What a house's ground adds at the Assize, for the rider and for every rival:
 * `prestige` multiplies the renown the acclamation road is read from, and
 * `precedent` is added to the paper road.
 */
export function councilGround(families, firstSurveyHeld) {
  return {
    prestige: PB.calcMultiFamilyPrestigeMultiplier(families | 0),
    precedent: firstSurveyHeld ? PB.calcFirstSurveyLegalPrecedent() : 0,
  };
}

/** Add the First Survey's paper to a claim's road scores (after the kernel has scored them). */
export function paper(scores, council) {
  if (scores && council) scores.precedent = Math.min(100, (scores.precedent | 0) + (council.precedent | 0));
  return scores;
}

// ---------------------------------------------------------------------------
// What each plate adds under its promise.
// ---------------------------------------------------------------------------

/** V1197_SKY_HUD — the DAY card's lines: what today's sky costs, and whether this country's Book has it. */
export function skyLines(g) {
  const m = g && g.march;
  if (!m) return [];
  const sky = skyToday(g), filed = bookFiled(g), full = Math.max(1, m.moveMax | 0);
  const lost = full - allowance(full, sky, false);
  const first = sky === 'fair' ? '\u00b7 the sky today: fair.'
    : `\u00b7 the sky today: ${sky}, ${lost} of ${full} steps${filed ? ' it would cost, kept whole by the Weather Book' : ' lost'}; a waded ford costs ${tableFiled(g) ? FORD_WADE : FORD_WADE + (sky === 'storm' ? 2 : 1)}.`;
  return [first, filed ? '\u00b7 the Weather Book has this country\u2019s sky.'
    : '\u00b7 ride a storm out here, or read this country\u2019s obelisk, and the Weather Book keeps the day whole.'];
}

/** V1197_SKY_HUD — the TRAVEL card's line: how the tack stands. */
export function tackLine(g) {
  const state = galled(g) ? ': galled, a step short each day until an ostler sees to it' : '';
  return `\u00b7 tack ${tackWear(g)} of ${WEAR_GALL}${state}; ${ground(g).ledger ? 'entered in the Terrain Ledger (half wear)' : 'an inn\u2019s ostler mends it and enters the Ledger'}.`;
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// ---- the Parcel Card -------------------------------------------------------
// One decay. polybrag.js is the authority for the immunity. The file of four
// is the town watch's file. One man a season is the step, an implementation
// ceiling the way the watch's kit cap is: small enough to see, not a dial.

export const GARRISON_FILE = 4;
export const GARRISON_DECAY = 1;

export function decayMen(men, detached, filed) {
  const n = Math.max(0, men | 0);
  if (!detached || (filed && PB.calcGarrisonDecayImmune())) return n;
  return Math.max(0, n - GARRISON_DECAY);
}

export function parcelCardFiled(host) {
  if (!host) return false;
  if (host.parcelCard) return true;
  const gr = (host.ascent && host.ascent.ground) || host.ground;
  return !!(gr && gr.parcelCard);
}

/** The card is punched on the ascent's ground, or on a rival house itself. */
export function fileParcelCard(host) {
  if (!host || parcelCardFiled(host)) return false;
  if (Array.isArray(host.holdings) || host.ascent) { ground(host).parcelCard = 1; return true; }
  host.parcelCard = 1;
  return true;
}

/** A file of four on every parcel a rival holds, and none on ground it has lost. */
export function ensureRivalGarrisons(lord) {
  if (!lord || lord.isPlayer || !lord.holdings || typeof lord.holdings.has !== 'function') return;
  if (!lord.parcelGarrison || typeof lord.parcelGarrison !== 'object' || Array.isArray(lord.parcelGarrison)) lord.parcelGarrison = {};
  for (const id of lord.holdings) if (lord.parcelGarrison[id] == null) lord.parcelGarrison[id] = GARRISON_FILE;
  for (const id of Object.keys(lord.parcelGarrison)) if (!lord.holdings.has(id)) delete lord.parcelGarrison[id];
}

export function rivalMenAt(lord, id) {
  if (!lord || id == null || !lord.holdings || typeof lord.holdings.has !== 'function' || !lord.holdings.has(id)) return 0;
  if (!lord.parcelGarrison || lord.parcelGarrison[id] == null) return GARRISON_FILE;
  return lord.parcelGarrison[id] | 0;
}

/** One season, one side. `filed` keeps the men. `paid` with a file still standing punches the card next. */
export function applyParcelSeason(side) {
  const s = side || {};
  const det = s.detached || [];
  let lost = 0, stood = false;
  const men = (s.men || []).map((m, i) => {
    const before = m | 0;
    const detached = !!det[i];
    if (detached && before > 0) stood = true;
    const after = decayMen(before, detached, !!s.filed);
    lost += before - after;
    return after;
  });
  return { men, lost, fileNow: !s.filed && stood && !!s.paid };
}

/** The plate's own line, or '' to leave it to inplay.plateLine. */
export function plateLine(g, id) {
  if (!g) return '';
  const gr = ground(g);
  const called = count(g, id);
  const spared = called ? `; it has kept you ${plural(called, 'time', 'times')} this journey` : '';
  switch (id) {
    case 'weather': {
      const n = Object.keys(gr.books).length;
      return n ? `kept for ${plural(n, 'country', 'countries')}${spared}`
        : 'not yet kept: ride a storm out on the March, or read a country’s obelisk, and its sky is yours';
    }
    case 'watertable': {
      const n = Object.keys(gr.tables).length;
      return n ? `sounded in ${plural(n, 'country', 'countries')}${spared}`
        : 'not yet sounded: wade a ford in fair water and that country’s rivers are yours';
    }
    case 'terrain-ledger':
      return gr.ledger ? `entered by an ostler; the tack stands at ${tackWear(g)} of ${WEAR_GALL}`
        : `not yet entered: rest at an inn with worn tack (it stands at ${tackWear(g)} of ${WEAR_GALL})`;
    case 'node-shrine':
      return gr.measure ? `your full measure stands at ${gr.measure} essence` : '';
    case 'gate-network': {
      const n = Object.keys(gr.gates).length;
      return n ? `${plural(n, 'gate', 'gates')} entered${called ? `; landed true ${plural(called, 'time', 'times')}` : ''}` : 'no gate entered yet: the first crossing is still a blind jump';
    }
    case 'parcel-card':
      return parcelCardFiled(g) ? `punched${spared}: a detached garrison keeps its men`
        : 'not yet punched: leave a file on a parcel and meet the wages of a season, and the card keeps them';
    default: return '';
  }
}

// ---------------------------------------------------------------------------
// Self-check: the arithmetic, on a stub rider. No game, no canvas, no RNG.
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  const mk = () => ({ runSeed: 9001, regionId: 'reach:2,3', essence: 40, ascent: {}, mount: { id: 'courser' }, enemies: [],
    player: { hp: 20, hpMax: 30 }, march: { day: 1, moveMax: 9, move: 9, tiles: [['plains', 'ford']] }, log: [], pushLog(t) { this.log.push(t); } });

  // the sky: pure, and all three kinds of day turn up in a year
  const year = {};
  for (let d = 0; d < 365; d++) { const s = skyFor(9001, 'reach:2,3', d); year[s] = (year[s] | 0) + 1; }
  if (!(year.fair > year.rain && year.rain > year.storm && year.storm > 0)) problems.push(`a year's sky is not mostly fair, then rain, then storm: ${JSON.stringify(year)}`);
  if (skyFor(9001, 'reach:2,3', 17) !== skyFor(9001, 'reach:2,3', 17)) problems.push('the same day has two skies');
  if (allowance(9, 'storm', false) !== 6 || allowance(9, 'rain', false) !== 8 || allowance(9, 'fair', false) !== 9) problems.push('a storm does not take a third, or rain a step');
  if (allowance(9, 'storm', true) !== 9) problems.push('the Weather Book does not negate the storm');
  if (allowance(1, 'storm', false) !== 1) problems.push('a storm took the last step of a day');

  // dawn: a storm cuts the day, files nothing; the next dawn in the same country files the Book
  let g = mk();
  const skyOn = (d) => skyFor(g.runSeed, countryOf(g), d);
  let stormDay = 1; while (skyOn(stormDay) !== 'storm' || skyOn(stormDay - 1) === 'storm') stormDay++;   // a storm after a day that was not one
  let fairDay = 1; while (skyOn(fairDay) !== 'fair') fairDay++;
  g.march.day = stormDay; dawn(g);
  if (g.march.move !== 6 || bookFiled(g)) problems.push('a storm dawn did not cut an unbooked day to 6 of 9');
  g.march.day = stormDay + 1; g.march.move = 9; dawn(g);
  if (!bookFiled(g)) problems.push('riding a storm out did not file the Weather Book');
  const keptBefore = count(g, 'weather');   // the day after the storm may itself have been foul, and kept
  g.march.day = stormDay; g.march.move = 9; dawn(g);
  if (g.march.move !== 9 || count(g, 'weather') !== keptBefore + 1) problems.push('a booked storm still cut the day, or the plate was not tallied');

  // the ford: fair water sounds it; foul water costs more and a storm bites, never to death
  g = mk(); g.march.day = stormDay;
  if (fordCost(g, 1, 0, FORD_WADE) !== 5 || fordCost(g, 0, 0, FORD_WADE) !== 3 || fordCost(g, 1, 0, 1) !== 1) problems.push('a ford in spate is not 5 to wade, or a bridge was charged');
  g.player.hp = 2; forded(g, 1, 0, 5);
  if (g.player.hp !== 1) problems.push('the ford killed, or did not bite');
  g.march.day = fairDay; forded(g, 1, 0, 3);
  if (!tableFiled(g)) problems.push('fair water did not sound the ford');
  g.march.day = stormDay;
  if (fordCost(g, 1, 0, FORD_WADE) !== 3) problems.push('a sounded ford still rose');
  g.player.hp = 9; forded(g, 1, 0, 3);
  if (g.player.hp !== 9 || count(g, 'watertable') !== 1) problems.push('a sounded ford still bit, or the plate was not tallied');

  // the tack: forty plain steps gall it; the ostler mends it and enters the Ledger; then it wears by the plate
  g = mk();
  for (let i = 0; i < 39; i++) wearTack(g, 1);
  if (galled(g)) problems.push('tack galled a step early');
  wearTack(g, 1);
  if (!galled(g)) problems.push('forty plain steps did not gall the tack');
  campTack(g);
  if (tackWear(g) !== WEAR_GALL - WEAR_CAMP) problems.push('a night’s camp did not mend its measure');
  innTack(g);
  if (tackWear(g) !== 0 || !ground(g).ledger) problems.push('the ostler did not mend the tack and enter the Ledger');
  if (wearTack(g, 3) !== PB.calcTackWear(WEAR_ROUGH) || !(PB.calcTackWear(WEAR_ROUGH) < WEAR_ROUGH)) problems.push('the Ledger does not wear the tack by the plate');

  // the measure: the shrine restores to the most ever carried, and never takes
  g = mk(); sample(g); g.essence = 7;
  if (shrineFill(g) !== 33 || g.essence !== 40) problems.push('the shrine did not restore the full measure');
  g.essence = 90;
  if (shrineFill(g) !== 0 || g.essence !== 90 || ground(g).measure !== 90) problems.push('the shrine took essence, or the measure did not rise');

  // the heart: three comrades break a household man; four break a free one; nobody breaks twice
  g = mk();
  const warden = { warden: true, x: 10, y: 10, hp: 50 };
  const house = { x: 12, y: 10, hp: 5 }, free = { x: 30, y: 10, hp: 5 }, far = { x: 60, y: 40, hp: 5 };
  g.warden = warden; g.enemies = [warden, house, free, far];
  muster(g);
  if (house.heart !== PB.calcGoeticaBossMinionMorale(HEART) || free.heart !== HEART) problems.push('the household does not stand at the Goetica’s figure');
  comradeFell(g, { x: 12, y: 11 }); comradeFell(g, { x: 12, y: 11 });
  if (!(house.routed > 0) || free.routed) problems.push('two deaths beside him did not break a household man');
  if (count(g, 'goetica') !== 1) problems.push('the Goetica was not tallied for a household rout');
  let turns = 0; while (routs(g, house)) turns++;
  if (turns !== ROUT_TURNS || house.shaken !== 0) problems.push('a rout did not last its six turns and steady');
  comradeFell(g, { x: 12, y: 11 }); comradeFell(g, { x: 12, y: 11 }); comradeFell(g, { x: 12, y: 11 });
  if (house.routed) problems.push('a man broke twice');
  comradeFell(g, warden);
  if (free.shaken !== WARDEN_SHAKE || far.shaken !== WARDEN_SHAKE || warden.routed) problems.push('the warden’s fall did not shake the whole plane');

  // the gates: a road entered lands true, and the far end knows the way back
  g = mk();
  if (gateRoute(g, 'a:0,0') !== null) problems.push('an unused gate had a road');
  learnGate(g, 'a:0,0', 'b:1,1', false);
  if (gateRoute(g, 'a:0,0') !== 'b:1,1' || gateRoute(g, 'b:1,1') !== 'a:0,0') problems.push('a crossing was not entered both ways');
  learnGate(g, 'a:0,0', 'c:2,2', true);
  if (gateRoute(g, 'a:0,0') !== 'b:1,1' || count(g, 'gate-network') !== 1) problems.push('an entered road was overwritten, or a true landing was not tallied');

  // the council: one scale; two families weigh, one does not; the first survey is two on paper
  const fam = (id) => String(id).split('-')[0];
  if (familiesOf(['salt-1', 'salt-2'], fam) !== 1 || familiesOf(['salt-1', 'kiln-2', null], fam) !== 2) problems.push('families are miscounted');
  const one = councilGround(1, false), two = councilGround(2, true);
  if (one.prestige !== 1 || one.precedent !== 0) problems.push('a house in one family, off its first ground, was given something');
  if (two.prestige !== PB.calcMultiFamilyPrestigeMultiplier(2) || two.precedent !== PB.calcFirstSurveyLegalPrecedent()) problems.push('the council does not read the plates');

  const scored = paper({ precedent: 99 }, two);
  if (scored.precedent !== 100) problems.push('the paper road ran past a hundred');

  // the save: the ground is plain data, so what is filed survives JSON; a half-written one is made whole
  g = mk(); fileBook(g); ground(g).wear.courser = 120; ground(g).ledger = 1;
  const reloaded = { ascent: { ground: JSON.parse(JSON.stringify(ground(g))) } };
  if (!ground(reloaded).books['reach:2,3'] || tackWear(Object.assign(reloaded, { mount: { id: 'courser' } })) !== 120 || ground(reloaded).ledger !== 1) problems.push('the ground did not survive the save');
  const old = { ascent: { ground: { ledger: 1 } } };
  if (Object.keys(ground(old).books).length !== 0 || !ground(old).gates) problems.push('a half-written ground was not made whole');

  // the Parcel Card: one decay, both sides; a punched card keeps the men
  if (decayMen(4, false, false) !== 4 || decayMen(4, true, true) !== 4 || decayMen(4, true, false) !== 3 || decayMen(0, true, false) !== 0) problems.push('the garrison decay is not one man, or it thinned a file that stands with its lord or its card');
  const rival = { holdings: new Set(['a', 'b']), isPlayer: false };
  ensureRivalGarrisons(rival);
  if (rival.parcelGarrison.a !== GARRISON_FILE || rivalMenAt(rival, 'a') !== 4) problems.push('a rival parcel did not stand a file of four');
  rival.holdings.delete('b'); ensureRivalGarrisons(rival);
  if (rival.parcelGarrison.b != null) problems.push('a lost parcel kept its file');
  const open = applyParcelSeason({ men: [4], detached: [true], filed: false, paid: true });
  if (open.men[0] !== 3 || open.lost !== 1 || !open.fileNow) problems.push('an unpaid-for season did not thin the file and offer the card');
  const kept = applyParcelSeason({ men: [3], detached: [true], filed: true, paid: true });
  if (kept.men[0] !== 3 || kept.lost !== 0 || kept.fileNow) problems.push('a punched card still thinned the file');
  const cardHouse = { holdings: [] };
  if (!fileParcelCard(cardHouse) || !parcelCardFiled(cardHouse) || fileParcelCard(cardHouse)) problems.push('the card did not punch, or punched twice');
  const lord = { parcelCard: 0 };
  if (!fileParcelCard(lord) || !lord.parcelCard) problems.push('a rival house could not punch the same card');
  return problems;
}
