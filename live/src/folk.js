// ============================================================================
// FOLK — the people who are also out here.
//
// v2.21. A defect report, and a fair one: the first few planes had nobody on
// them but foes. No rivals riding about, no ordinary people walking, nothing
// to meet that was not trying to kill you. A world whose only inhabitants are
// hostile is not a world, it is a shooting gallery.
//
// The design for this already existed and was TESTED — `go/world.go` carries
// five kinds of wanderer, their dispositions, their movement and their
// reactions, with a table-driven spec in `go/world_test.go`. What it did not
// have was a caller. This is the caller.
//
// The Go module stays the reference implementation and the arithmetic here is
// deliberately identical to it: the same mixer, the same disposition
// thresholds, the same reaction table. If the two ever disagree, the Go tests
// are right and this is the bug.
//
// WHY IT MATTERS BEYOND THE REPORT: every later system needs people to exist
// first. You cannot recruit a down-on-his-luck cavalier, be shaken down by a
// covetous lord, or build a Clientela on a plane where nobody lives. This is
// the floor the whole ascent arc stands on.
// ============================================================================

// The mixer every graft in this project shares. Same constants, so a folk
// roster generated here and one generated in Go land on the same people.
const MASK = 0xFFFFFFFF;

export function mix(seed, a, b) {
  let x = (seed ^ ((a * 374761393) & MASK) ^ ((b * 668265263) & MASK)) >>> 0;
  x = (Math.imul(x, 2246822519) & MASK) >>> 0;
  x ^= x >>> 15;
  x = (Math.imul(x, 3266489917) & MASK) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

// ---------------------------------------------------------------------------
// FOLK AND CALLING — the demi-human gamut, from the common stock only.
// ---------------------------------------------------------------------------

export const FOLK = [
  { id: 'plainsborn',  name: 'plainsborn',  vigour: 0,  ride: 0,  courtesy: 0 },
  { id: 'cairnwright', name: 'cairnwright', vigour: 3,  ride: -2, courtesy: -1 },
  { id: 'rushkin',     name: 'rushkin',     vigour: -2, ride: 1,  courtesy: 1 },
  { id: 'ashgrown',    name: 'ashgrown',    vigour: 1,  ride: 0,  courtesy: -1 },
  { id: 'tallowfolk',  name: 'tallowfolk',  vigour: -1, ride: 0,  courtesy: 3 },
  { id: 'beastkith',   name: 'beastkith',   vigour: 2,  ride: 3,  courtesy: -3 },
  { id: 'glassborn',   name: 'glassborn',   vigour: -1, ride: 1,  courtesy: 2 },
];

export const CALLINGS = [
  'lancer', 'hedgewitch', 'relicwright', 'drover',
  'herald', 'outrider', 'quencher',
];

// The foot ladder, matching C's muster.c and Rust's retinue.rs rung for rung.
import { PEERS, dignityFor as landedDignity } from './peerage.js';
import { addressLord } from './address.js';
import { isMountSlotType } from './kit.js';
import { personName as forgePerson } from './onomasty.js';   // v10.86 — the name forge

export const RUNGS = ['drover', 'runner', 'spearman', 'serjeant', 'armiger', 'household', 'knight', 'baron'];

export const HOUSE_WORDS = [
  'Ninth Gate', 'Ember Chair', 'Green Assize', 'Rime Court',
  'Umbral Bench', 'Aether Hall', 'Iron Warrant', 'Long Tally',
];

const FIRSTS = ['Aldis', 'Bree', 'Corran', 'Delve', 'Esker', 'Fallow',
  'Garrow', 'Hulme', 'Ivrey', 'Jarrow', 'Keld', 'Lune',
  'Merrow', 'Noy', 'Orrin', 'Pell', 'Quillon', 'Rade', 'Sarn', 'Thurl',
  'Ulmet', 'Vance', 'Wend', 'Yarrow',
  'Bram', 'Corbin', 'Drum', 'Eadric', 'Fintan', 'Galt', 'Hedric', 'Ingmar',
  'Jost', 'Keir', 'Lyle', 'Mab', 'Nessa', 'Owen', 'Petra', 'Quill',
  'Rook', 'Sable', 'Tamsin', 'Una', 'Vex', 'Willa', 'Xan', 'Yseult',
  'Zeb', 'Ansel', 'Blythe', 'Cael', 'Dagny', 'Ermengarde', 'Ferdia', 'Grim',
  'Hild', 'Ivar', 'Jutte', 'Kendra', 'Lark', 'Mireille', 'Niall', 'Oda',
  'Percival', 'Quorra', 'Reinhard', 'Sigrid', 'Tolliver', 'Ursa', 'Vale',
  'Whit', 'Xenia', 'Yngve', 'Zola', 'Arden', 'Basil', 'Cressida', 'Dorian',
  'Elva', 'Fenris', 'Gavril', 'Hallow', 'Idony', 'Jasper', 'Kestrel', 'Lyra',
  'Morwen', 'Nestor', 'Oisin', 'Pandora', 'Quade', 'Rowena', 'Sterling',
  'Tristan', 'Uilleag', 'Vesper', 'Wynne', 'Xavier', 'Yvette', 'Zane',
  'Aislinn', 'Bramwell', 'Carys', 'Donal', 'Elowen', 'Finnian', 'Gwendra',
  'Hollin', 'Iagan', 'Jubal', 'Keegan', 'Lir', 'Mara', 'Niamh', 'Oran',
  'Pryce', 'Quillan', 'Roisin', 'Siora', 'Teagan', 'Ula', 'Vernon', 'Wren',
  'Xaver', 'Ysolt', 'Zebedee', 'Amaris', 'Bevin', 'Cillian', 'Dwyn', 'Eilidh',
  'Fionn', 'Gormlaith', 'Hew', 'Ione', 'Jago', 'Kian', 'Lioslaith', 'Mael',
  'Naoise', 'Odhran', 'Peig', 'Rian', 'Sibeal', 'Tadhg', 'Uaine', 'Vinnie',
  'Wylie', 'Xiomara', 'Yann', 'Zinnia'];
const SECONDS = ['of the Low Ford', 'Marchwarden', 'of Nine Wells', 'the Younger',
  'of the Ash Gate', 'Longtally', 'of Rime Hollow', 'the Quiet',
  'of the Cinder Road', 'Ninefold', 'of the Salt Stair', 'the Unbudging',
  'of the Kiln', 'Coldharbour', 'of the Thin Places', 'the Patient',
  'of the Green Assize', 'the Farrier', 'of the Ember Chair', 'the Short',
  'of the Umbral Bench', 'Tallowfoot', 'of the Aether Hall', 'the Lamplighter',
  'of the Iron Warrant', 'the Clerk', 'of the Long Tally', 'the Unread',
  'of the Grey Market', 'the Fence', 'of the Rime Court', 'the Cold',
  'of the Outer Stables', 'the Ostler', 'of the Deep Stair', 'the Diver',
  'of the Bell Yard', 'the Sexton', 'of the Wide Water', 'the Ferryman',
  'of the Crooked Lane', 'the Tinker', 'of the High Gate', 'the Watch',
  'of the Stone Bridge', 'the Mason', 'of the Willow Bank', 'the Thatcher',
  'of the Salt Pan', 'the Briner', 'of the Ash Grove', 'the Cooper',
  'of the Hollow Hill', 'the Digger', 'of the Cold Yard', 'the Gravedigger',
  'of the Market Cross', 'the Crier', 'of the Old Road', 'the Carter',
  'of the Mill Race', 'the Miller', 'of the Wool Fair', 'the Shearer',
  'of the Brewhouse', 'the Brewer', 'of the Tan Yard', 'the Tanner',
  'of the Chalk Pit', 'the Lime-burner', 'of the Tile Roof', 'the Tiler',
  'of the Rope Walk', 'the Roper', 'of the Glasshouse', 'the Glazier',
  'of the Smithy', 'the Smith', 'of the Wheelwright\'s Lane', 'the Wheeler',
  'of the Chandler\'s Row', 'the Chandler', 'of the Tallow House', 'the Soap-boiler',
  'of the Dyers\' Vat', 'the Dyer', 'of the Fuller\'s Meadow', 'the Fuller',
  'of the Saddlers\' Court', 'the Saddler', 'of the Spurriers\' Gate', 'the Spurrier',
  'of the Lorimers\' Walk', 'the Lorimer', 'of the Cutlers\' Close', 'the Cutler',
  'of the Armourers\' Hall', 'the Armourer', 'of the Bowyers\' Rents', 'the Bowyer',
  'of the Fletchers\' Yard', 'the Fletcher', 'of the Stringers\' Alley', 'the Stringer',
  'of the Coopers\' Wharf', 'the Hooper', 'of the Turners\' End', 'the Turner',
  'of the Joiners\' Green', 'the Joiner', 'of the Sawyers\' Gate', 'the Sawyer',
  'of the Weavers\' Close', 'the Weaver', 'of the Tuckers\' Fold', 'the Tucker',
  'of the Fullers\' Walk', 'the Walkerman', 'of the Mercers\' Row', 'the Mercer',
  'of the Haberdashers\' Entry', 'the Haberdasher', 'of the Ironmongers\' Lane', 'the Ironmonger',
  'of the Pewterers\' Yard', 'the Pewterer', 'of the Founders\' Close', 'the Founder',
  'of the Bakers\' Gate', 'the Baker', 'of the Brewers\' Close', 'the Brewster',
  'of the Butchers\' Row', 'the Butcher', 'of the Poulterers\' Green', 'the Poulterer',
  'of the Fishmongers\' Wharf', 'the Fishmonger', 'of the Cheesemongers\' Lane', 'the Cheesemonger',
  'of the Vintners\' Court', 'the Vintner', 'of the Taverners\' Walk', 'the Taverner'];

export function folkName(seed, i, sex) {
  // v10.86 — the name forge: two themes fused and six forms of byname; the
  // two lists above are still drawn one time in four each.
  // v10.97 — a known sex goes into the forge. Callers that do not know one
  // still let the forge flip its own coin, as they always have.
  const set = sex === 'm' || sex === 'f' ? sex : undefined;
  // v10.97 — a known sex does not draw the mixed list. Those firsts and
  // seconds are men and women together, so one draw in four was handing a
  // woman a man's name. Callers that do not pass a sex still draw them.
  const given = set ? undefined : FIRSTS;
  const by = set ? undefined : SECONDS;
  return forgePerson(mix(seed, i, 0x86), set, given, by);
}

export const ERRANDS = [
  { what: 'a charm was left at a well two planes back', close: 'charm' },
  { what: 'a brother went to the lists and did not come home', close: 'lists' },
  { what: 'a debt is owed and the debtor has gone travelling', close: 'debt' },
  { what: 'a barding was sold that should not have been', close: 'barding' },
  { what: 'a herald must be found before the assize sits', close: 'herald' },
  { what: 'a name is wanted for a mount that has none', close: 'name' },
];

/** True if this accepted errand is finished by the event that just happened. */
export function errandClosesOn(errand, ev) {
  if (!errand || errand.state === 'kept' || errand.state === 'broken' || !ev) return false;
  const close = errand.close;
  const it = ev.item;
  if (ev.type === 'pickup' && it) {
    const n = String(it.name || '');
    if (close === 'charm' && (it.use || it.slotType === 'hold'
        || /charm|trinket|token|seal|well/i.test(n))) return true;
    if (close === 'barding' && it.slotType && isMountSlotType(it.slotType)) return true;
    if (close === 'debt' && it.house) return true;
  }
  if (ev.type === 'kill' && (close === 'lists' || close === 'debt')
      && (ev.unique || ev.warden || ev.rival)) return true;
  if (ev.type === 'challenge' && ev.won && close === 'lists') return true;
  if (ev.type === 'meet' && ev.kind === 'lord' && close === 'herald') return true;
  if (ev.type === 'sit' && close === 'herald') return true;
  if ((ev.type === 'feed' || ev.type === 'feat') && close === 'name') return true;
  // v6.65 — "RIDE ONCE FOR THEM" CLOSES. The service deal's errand had
  // `close: 'clear'` and nothing ever closed on a clear but a charm errand,
  // so "one ride, owed" was a promise that could never be kept — and the
  // whole service route to a lord's word was a dead end wearing the shape of
  // a choice. A clear closes a clear.
  if (ev.type === 'clear' && close === 'clear') return true;
  if (ev.type === 'clear' && close === 'charm' && ((ev.planesOn | 0) >= 2)) return true;
  return false;
}

// ---------------------------------------------------------------------------
// DISPOSITION — identical thresholds to go/world.go.
// ---------------------------------------------------------------------------

export const HOSTILE = -2, WARY = -1, NEUTRAL = 0, WARM = 1, DEVOTED = 2;

export function dispositionName(d) {
  if (d <= HOSTILE) return 'hostile';
  if (d === WARY) return 'wary';
  if (d === NEUTRAL) return 'neutral';
  if (d === WARM) return 'warm';
  return 'devoted';
}

export function disposedTo(f, renown) {
  switch (f.kind) {
    case 'rival':
      if (f.grudge >= 3) return HOSTILE;
      if (renown > f.renown + 20) return WARY;
      if (renown < f.renown - 20) return HOSTILE;
      return NEUTRAL;
    case 'lesser':
      if (f.retained) return DEVOTED;
      return renown > 30 ? WARM : NEUTRAL;
    case 'traveller':
      if (renown > 60) return WARM;
      if (renown < -20) return WARY;
      return NEUTRAL;
    case 'lord':
      return (f.covetous || renown > 70) ? WARY : NEUTRAL;
    default:
      return NEUTRAL;
  }
}

// ---------------------------------------------------------------------------
// SPAWNING
// ---------------------------------------------------------------------------

/**
 * Populate a plane with people.
 *
 * THE PROPORTIONS ARE THE DESIGN, and they are the ones go/world_test.go
 * asserts: mostly lesser folk and travellers, a handful of rivals, a lord only
 * sometimes. A plane of nothing but lords is not a plane.
 *
 * Deliberately weighted toward the EARLY planes having more ordinary people —
 * the defect report was about the first few planes feeling empty, and a rider
 * at plane 1 should be meeting drovers and hedgewitches, not warlords.
 */
/**
 * THE RUINED HOUSE, STANDING ON THE ROAD.
 *
 * v3.34, and it is the payoff the whole peerage ceiling was built to reach.
 *
 * The Great Game already ruins houses: a lord driven off the last parcel is
 * absorbed, goes onto `greatGame.fallen`, and — if they do not blame you for
 * it — is marked as somebody who would take wages. Until now that list was
 * only ever a number in a harness. Nobody was ever MET.
 *
 * This makes the meeting. A fallen lord is placed on a plane as an ordinary
 * `lesser` — the same shape the hire path already understands, so `y` works on
 * them exactly as it works on a hedge-serjeant — but they carry their former
 * dignity in their name and their wage is what a broken great house asks,
 * which is to say almost nothing and slightly too much pride.
 *
 * The joke, and it is the good kind, is that this is the player's own opening
 * position: a rider with a horse, a grievance, and nothing to file. You can
 * hire the man who used to outrank you, and one day somebody may hire you.
 */
export function fallenAsFolk(fallen, seed, depth, spot) {
  if (!fallen || !spot) return null;
  const was = fallen.wasRankId || 'baron';
  return {
    id: `fallen_${fallen.id}`,
    x: spot[0], y: spot[1],
    folk: 'road',
    // Named for what they WERE. The Surveyor files people under their last
    // good title for exactly as long as it is polite to.
    name: `${fallen.name}, lately ${was}`,
    kind: 'lesser',
    // v3.38 - THEY READ AS WHAT THEY WERE, IN THE WRONG COLOUR.
    //
    // A ruined lord was drawn as an ordinary `p` in ordinary grey, so the one
    // encounter the whole peerage ceiling exists to produce looked exactly
    // like a hedge-serjeant. They keep the LORD's glyph - anybody who has met
    // a lord knows `&` on sight - in tarnished gold rather than the bright
    // metal. The shape says what they were; the colour says what happened.
    glyph: '&', color: '#8a7a5a',
    rung: 3,
    // A ruined house asks a great deal less than it is worth and a little
    // more than it should. Both halves of that are the character.
    wage: 2,
    renown: 40,
    grudge: 0,
    retained: false,
    met: false, spoken: 0,
    hp: 14 + depth,
    fallen: true,
    wasRankId: was,
    takenBy: fallen.takenBy || null,
    house: (seed >>> 3) % 8,
  };
}

/**
 * A GREAT GAME LORD, OUT ON THE ROAD.
 *
 * v3.70. Until now a lord of the Great Game was a name on a board and a coat
 * on a shield: you could read about them, be influenced by them, and never
 * once meet them. The only lords a rider ever saw were the small landed folk
 * `spawnFolk` invents.
 *
 * A ROAMING house is the exception, and the whole point of the disposition:
 * its head is out with their best captains, inspecting what they hold, and can
 * be ridden into like anybody else. They keep their real name, their real
 * arms, their real power and their real favour toward you — so the audience
 * that opens is an audience with the actual house, and what is said there
 * moves the actual board.
 *
 * They are placed in their OWN territory. A lord on walkabout is looking at
 * their own ground, not wandering at random, and finding one is therefore a
 * thing a player can plan rather than wait for.
 */
export function lordAsFolk(lord, seed, depth, spot) {
  if (!lord || !spot) return null;
  return {
    id: `roaming_${lord.id}`,
    x: spot[0], y: spot[1],
    folk: 'road',
    name: lord.name,
    kind: 'lord',
    glyph: '&', color: '#ffd76a',
    rung: 6,
    // The escort is real: these are the captains who are with them rather
    // than at their posts, which is exactly why the house musters less.
    escort: 2 + Math.min(6, (lord.vassals || []).length),
    power: lord.power | 0,
    renown: 60 + Math.min(40, (lord.holdings ? lord.holdings.size : 0) * 6),
    arms: lord.arms || null,
    house: (seed >>> 4) % 8,
    // What they already think of you, carried across from the board so the
    // audience is not meeting a stranger.
    impressed: Math.max(0, lord.favour | 0),
    grudge: Math.max(0, -(lord.favour | 0)),
    met: false, spoken: 0, retained: false,
    hp: 30 + depth * 3,
    roaming: true,
    lordId: lord.id,
  };
}

/**
 * HOW WELL-DISPOSED SOMEBODY IS BEFORE YOU HAVE DONE ANYTHING.
 *
 * A long-tailed roll rather than a flat one. Two in three are indifferent, a
 * quarter are mildly warm, and about one in twenty-five has decided they like
 * the look of you for reasons that are entirely their own. That last band is
 * the point: it is what lets a peer occasionally ride out with a nobody
 * without the ladder having to bend, and it is why the ladder can be steep.
 *
 * Deterministic from the seed, so the same journey meets the same people in
 * the same mood twice.
 */
export function startingRegard(seed, i, depth) {
  let h = 2166136261 ^ ((seed | 0) >>> 0);
  h = Math.imul(h ^ ((i | 0) + 1), 16777619) >>> 0;
  h = Math.imul(h ^ ((depth | 0) + 7), 16777619) >>> 0;
  const roll = h % 100;
  if (roll < 62) return (h >>> 8) % 9 - 4;        // indifferent: -4..4
  if (roll < 88) return 8 + ((h >>> 8) % 14);     // warm: 8..21
  if (roll < 96) return 24 + ((h >>> 8) % 20);    // taken with you: 24..43
  return 46 + ((h >>> 8) % 30);                   // and now and then, devoted
}

export function spawnFolk(seed, depth, floors, avoid, count) {
  const out = [];
  if (!floors || !floors.length) return out;
  const n = count == null ? (4 + Math.floor(mix(seed, depth, 11) % 4)) : count;

  for (let i = 0; i < n; i++) {
    const m = mix(seed, i, depth * 17 + 3);
    const spot = floors[m % floors.length];
    if (!spot) continue;
    // Keep them off the player's doorstep so the plane does not open with a
    // conversation.
    if (avoid && Math.abs(spot[0] - avoid[0]) + Math.abs(spot[1] - avoid[1]) < 8) continue;

    const folk = FOLK[(m >>> 16) % FOLK.length];
    const roll = (m >>> 24) % 100;
    // Lords are rare early and become likelier as you descend — you are moving
    // into country where the Great Game is actually played.
    const lordChance = 3 + Math.min(9, depth);

    const base = {
      id: `f${depth}_${i}`,
      x: spot[0], y: spot[1],
      folk: folk.id,
      name: folkName(seed, i + depth * 31),
      renown: 0, grudge: 0, retained: false,
      met: false, spoken: 0,
      hp: 8 + folk.vigour + depth,
      // v5.46 - AND SOME PEOPLE JUST LIKE YOU, from the first moment.
      //
      // `stoopChance` makes a grand person unlikely to ride for a nobody, and
      // favour is the half of that a player can work on. This is the OTHER
      // half, and it matters as much: a world where every good disposition has
      // to be earned is a world with no luck in it, and the one baron who
      // falls in with a nobody because he took a liking to them on sight is a
      // better story than any amount of courting.
      //
      // Mostly nothing. Occasionally a great deal — the tail is what makes it
      // worth having, and it is deliberately long enough that a rider will see
      // one every few journeys and not every plane.
      regard: startingRegard(seed, i, depth),
    };

    let f;
    if (roll < lordChance) {
      f = Object.assign(base, {
        kind: 'lord',
        glyph: '&', color: '#ffd76a',
        house: m % 8,
        power: 20 + (m % 40),
        rung: 6,
        covetous: m % 3 === 0,
        escort: 2 + (m % 6),
        renown: 60 + (m % 40),
      });
      // v2.22 — a lord is somebody. Name, holding, dignity, and a grievance.
      ennoble(f, seed, i);
    } else if (roll < lordChance + 18) {
      f = Object.assign(base, {
        kind: 'rival',
        glyph: 'r', color: '#ff9a6a',
        house: m % 8,
        renown: 10 + (m % 70),
        calling: CALLINGS[m % CALLINGS.length],
        // A rival is mounted. This is the whole point of a rival: they are
        // doing exactly what you are doing.
        mount: true,
      });
    } else if (roll < lordChance + 52) {
      f = Object.assign(base, {
        kind: 'lesser',
        glyph: 'p', color: '#9fb0c0',
        rung: m % RUNGS.length,
        wage: 1 + (m % RUNGS.length),
        // v6.73 — FAITHLESS FOLLOWERS. Some people join easily because they
        // have an ulterior reason: they are plants from a rival house, or they
        // are running from something worse than you. They join at a discount
        // (regard is boosted) but may betray at a key moment.
        faithless: m % 17 === 0,
      });
    } else {
      f = Object.assign(base, {
        kind: 'traveller',
        glyph: 't', color: '#8fd6c8',
        calling: CALLINGS[m % CALLINGS.length],
        errand: ERRANDS[m % ERRANDS.length].what,
        errandClose: ERRANDS[m % ERRANDS.length].close,
      });
    }
    out.push(f);
  }
  return out;
}

// ---------------------------------------------------------------------------
// MOVEMENT — they go about their business.
// ---------------------------------------------------------------------------

/**
 * One tick of folk movement.
 *
 * Each kind moves differently, and the differences are readable from across
 * the map, which is the point of giving them different glyphs:
 *   lords     travel in straight lines; they are going somewhere
 *   rivals    drift toward whatever is worth a look
 *   lesser    wander, unless retained, in which case they follow you
 *   travellers wander
 */
/**
 * CAN SOMEBODY STAND THERE?
 *
 * v3.90, and finding this was the whole of the "lords do not move" report.
 *
 * `stepFolk` asked `g.world.walkable(x, y)` and bailed out when it was
 * missing — and **it was always missing**. `this.world` is the object
 * `generatePlane` returns: `tiles`, `rooms`, `stairs`. It has never had a
 * `walkable` method in any version of this game. So the guard
 *
 *     if (!g.world || !g.world.walkable) return;
 *
 * fired on the FIRST TICK OF EVERY PLANE EVER GENERATED, and not one person
 * has ever taken a single step. Lords looked worst because they are the ones
 * you notice standing still, but the drovers and travellers were frozen too.
 *
 * The lesson filed with it: a guard that silently returns is indistinguishable
 * from a system that has nothing to do. This one asks the game the question
 * the game can actually answer, and falls back rather than going quiet.
 */
function canStand(g, x, y) {
  if (!g) return false;
  if (typeof g.isFloor === 'function') return g.isFloor(x, y);
  if (g.world && typeof g.world.walkable === 'function') return g.world.walkable(x, y);
  const t = g.world && g.world.tiles;
  if (t && t[y]) return t[y][x] === 0;
  return false;
}

export function stepFolk(g, f, tick) {
  if (f.retained) return;   // they are following you; the party system has them
  const seed = mix(g.runSeed >>> 0, tick, f.x * 31 + f.y);
  let dx = 0, dy = 0;

  if (f.kind === 'lord') {
    // v3.90 - LORDS DID NOT MOVE, and this was why.
    //
    // The old rule was `if (seed % 2 === 0) dx = 1; else dy = 1;` — RIGHT or
    // DOWN, and never anything else. A lord therefore walked into the first
    // wall to its south-east and stayed there for the rest of the plane,
    // because the only two steps it could ever propose were the two that were
    // now blocked. Reported as "the lords do exist on the planes but they
    // don't move", and that is exactly what it looked like from outside.
    //
    // A lord travels in a STRAIGHT LINE — that part of the design was right
    // and is what distinguishes them from a wandering drover — so they now
    // keep a heading and hold it, turning only when the way is barred. Going
    // somewhere is different from drifting, and it should still read that way
    // from across the map.
    if (!f.heading) {
      const h = seed % 4;
      f.heading = [[1, 0], [-1, 0], [0, 1], [0, -1]][h];
    }
    dx = f.heading[0]; dy = f.heading[1];
    const ahead = canStand(g, f.x + dx, f.y + dy);
    if (!ahead) {
      // Barred. Take the next heading in the ring and try that one this tick;
      // over four ticks a cornered lord will have tried every way out.
      const ring = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      const at = ring.findIndex((r) => r[0] === dx && r[1] === dy);
      f.heading = ring[(at + 1 + (seed % 2) * 2) % 4];
      dx = f.heading[0]; dy = f.heading[1];
    }
  } else if (f.kind === 'rival') {
    // Toward the player, but lazily — a rival is curious, not hunting.
    if (seed % 3 === 0) {
      dx = Math.sign(g.player.x - f.x);
      dy = Math.sign(g.player.y - f.y);
      if (dx && dy) { if (seed % 2) dy = 0; else dx = 0; }
    } else {
      const r = seed % 4;
      dx = r === 0 ? 1 : r === 1 ? -1 : 0;
      dy = r === 2 ? 1 : r === 3 ? -1 : 0;
    }
  } else {
    const r = seed % 5;
    if (r === 0) dx = 1; else if (r === 1) dx = -1;
    else if (r === 2) dy = 1; else if (r === 3) dy = -1;
  }
  if (!dx && !dy) return;

  const nx = f.x + dx, ny = f.y + dy;
  if (!canStand(g, nx, ny)) return;
  // Never step onto the player, another folk, or a foe. Folk are scenery you
  // can talk to, not a second combat system.
  if (nx === g.player.x && ny === g.player.y) return;
  if ((g.folk || []).some((o) => o !== f && o.x === nx && o.y === ny)) return;
  if ((g.enemies || []).some((e) => e.x === nx && e.y === ny)) return;
  f.x = nx; f.y = ny;
}

// ---------------------------------------------------------------------------
// MEETING THEM
// ---------------------------------------------------------------------------

export const REACTIONS = ['pass', 'greet', 'trade', 'challenge', 'demand', 'attack', 'offer'];

/**
 * What happens when the player walks into somebody.
 *
 * This is the JS twin of `World.Meet` in go/world.go, and the reaction table
 * is the same one `TestEncounterReactions` pins down there.
 */
export function meet(g, f, renown, conspicuity) {
  const seen = (f.impressed | 0) * 10 - (f.grudge | 0) * 12;
  const d = disposedTo(f, (renown | 0) + seen);
  f.met = true;
  f.spoken = (f.spoken | 0) + 1;
  const saw = f.sawDeed === 'slay'
    ? ' They saw you drop the thing that was eating the road.'
    : f.sawDeed === 'warden'
      ? ' They watched the warden come apart, and they will tell it.'
      : f.sawDeed === 'feat'
        ? ' They have been telling the saddle-story.'
        : f.sawDeed === 'errand-kept'
          ? ' They know you finished what you said you would.'
          : f.sawDeed === 'quest-kept'
            ? ' They heard a house got what it was owed.'
            : f.sawDeed === 'quest-broke' || f.sawDeed === 'errand-broke'
              ? ' They heard you let a date pass.'
              : (f.impressed | 0) > 0 ? ' They have been talking about you.' : '';
  const sour = (f.grudge | 0) >= 2 ? ' They have not forgotten the last time.' : '';

  switch (f.kind) {
    case 'lord': {
      if (f.covetous && conspicuity >= 30) {
        return {
          reaction: 'demand', who: f, standing: 20 + Math.floor(f.power / 3),
          text: `${peerStyle(f)} reins in, looks you over, `
              + 'and admires something of yours a little too long.',
          coveted: true,
        };
      }
      return {
        reaction: 'greet', who: f, standing: 20 + Math.floor(f.power / 3),
        text: `${peerStyle(f)} passes with an escort of ${f.escort}. `
            + `They want ${peerWants(f)}.`
            + (d === WARY ? ' They do not slow down.' : '')
            + saw + sour,
      };
    }
    case 'rival': {
      if (f.grudge >= 3) {
        return {
          reaction: 'challenge', who: f, standing: 6 + Math.floor(f.renown / 4) + f.grudge,
          text: 'A rider you have crossed before wheels to face you. There is no greeting.',
        };
      }
      if (d === HOSTILE) {
        return {
          reaction: 'challenge', who: f, standing: 6 + Math.floor(f.renown / 4),
          text: `A ${f.calling} of the ${HOUSE_WORDS[f.house]} decides you are worth the trouble.`,
        };
      }
      return {
        reaction: 'greet', who: f, standing: 6 + Math.floor(f.renown / 4),
        text: `A rider of the ${HOUSE_WORDS[f.house]} salutes, one professional to another.` + saw + sour,
      };
    }
    case 'lesser': {
      if (f.retained) {
        return { reaction: 'greet', who: f, standing: 1 + f.rung,
                 text: `Your ${RUNGS[f.rung]} falls in beside you.` };
      }
      // v6.73 — FAITHLESS HINT. A faithless follower joins easily and
      // appears warmer than they are, but the perceptive player catches
      // a tell: their eyes are on your kit, not on the horizon.
      const faithHint = f.faithless
        ? ' Their eyes keep drifting to your saddlebags.'
        : '';
      const offerText = f.faithless
        ? `A ${RUNGS[f.rung]} offers their services almost too eagerly.`
        : `A ${RUNGS[f.rung]} without a lord asks whether you are hiring.`;
      return {
        reaction: 'offer', who: f, standing: 1 + f.rung,
        text: offerText + saw + sour + faithHint,
        hire: true,
      };
    }
    case 'traveller': {
      if (d === WARM) {
        return {
          reaction: 'offer', who: f, standing: 1,
          text: `A ${f.calling} recognises you, and has a favour to ask: ${f.errand}`,
          errand: true,
        };
      }
      return { reaction: 'trade', who: f, standing: 1,
               text: `A ${f.calling} is willing to deal.` + saw + sour };
    }
    default:
      return { reaction: 'pass', who: f, standing: 0, text: 'Someone passes.' };
  }
}

/** A rival who has been crossed remembers. This is how a feud starts. */
export function aggrieve(f) {
  // v2.26b — ANYONE CAN HOLD A GRUDGE. This was gated to rivals, so refusing a
  // LORD called it and nothing happened at all: the demand was refusable for
  // free, and the escort was a number that never came to anything.
  if (f) f.grudge = (f.grudge | 0) + 1;
  return f;
}

/** Describe somebody for the look system and the log. */
// V1204_MAP_WORD — a missing name is not the word the canvas prints.
function spokenFolk(s, fallback) {
  if (s == null || s === '' || /^undefined$/i.test(String(s)) || /^null$/i.test(String(s))) return fallback;
  return s;
}
export function describeFolk(f) {
  switch (f.kind) {
    case 'lord':
      return `${peerStyle(f)}${f.covetous ? ', with an eye for other people’s things' : ''}.`;
    case 'rival':
      return `${spokenFolk(f.name, 'somebody')}, a ${spokenFolk(f.calling, 'rider')} of the ${spokenFolk(HOUSE_WORDS[f.house], 'unhoused')}`
           + `${f.grudge >= 3 ? ' who has not forgotten you' : ''}.`;
    case 'lesser':
      return `${spokenFolk(f.name, 'somebody')}, a ${spokenFolk(RUNGS[f.rung], 'follower')}${f.retained ? ' in your service' : ' looking for a lord'}`
           + `${(f.impressed | 0) > 0 ? ' — they saw you work' : ''}`
           + `${f.faithless ? ' — something in their manner is too polished' : ''}.`;
    case 'traveller':
      return `${spokenFolk(f.name, 'somebody')}, a ${spokenFolk(f.calling, 'traveller')} about their own business`
           + `${(f.impressed | 0) > 0 ? ', and they have been talking about you' : ''}.`;
    default:
      return `${spokenFolk(f.name, 'somebody')}.`;
  }
}

export function folkAt(g, x, y) {
  return (g.folk || []).find((f) => f.x === x && f.y === y) || null;
}

// ---------------------------------------------------------------------------
// THE PEERAGE — v2.22. Lords stop being anonymous.
//
// v2.21 gave the planes people, but a lord was `A lord of the Ninth Gate` and
// nothing else. A covetous demand from a stranger is an inconvenience; the
// same demand from Lady Corran Marchwarden, who holds two parcels on this
// plane and is one of the few eligible for a vacant throne, is politics.
//
// This mirrors `go/peerage.go` — same names, same dignity ladder, same
// Minor/Major boundary at the plane. The Go module is the reference and is
// tested; if the two disagree, Go is right.
// ---------------------------------------------------------------------------

const PEER_FIRSTS = ['Aldis','Bree','Corran','Delve','Esker','Fallow','Garrow','Hulme',
  'Ivrey','Jarrow','Keld','Lune','Merrow','Noy','Orrin','Pell',
  'Quillon','Rade','Sarn','Thurl','Ulmet','Vance','Wend','Yarrow'];
const PEER_SECONDS = ['of the Low Ford','Marchwarden','of Nine Wells','the Younger',
  'of the Ash Gate','Longtally','of Rime Hollow','the Quiet',
  'of the Cinder Road','Ninefold','of the Salt Stair','the Unbudging',
  'of the Kiln','Coldharbour','of the Thin Places','the Patient'];
const PEER_STYLES = ['Lord','Lady','Lord','Lady','the Warden','the Elder'];

/** The dignity ladder, matching go/peerage.go's table rung for rung. */
export const DIGNITIES = PEERS;

/** THE PLANE IS THE BOUNDARY. Below a whole plane you are a House Minor. */
export function dignityFor(parcels, planes) {
  return landedDignity(parcels, planes);
}

export function peerName(seed, i) {
  const st = PEER_STYLES[mix(seed, i, 7) % PEER_STYLES.length];
  const a = PEER_FIRSTS[mix(seed, i, 3) % PEER_FIRSTS.length];
  const b = PEER_SECONDS[mix(seed, i, 5) % PEER_SECONDS.length];
  return `${st} ${a} ${b}`;
}

/** The full style of address, as go/peerage.go assembles it. */
export function peerStyle(f) {
  const fem = !!(f.set === 'f' || (f.name && /^Lady\b/.test(f.name)));
  return addressLord({
    name: f.name,
    id: f.id || f.name,
    parcels: f.parcels | 0,
    planes: f.planes | 0,
    power: (f.parcels | 0) * 8 + (f.planes | 0) * 12,
    faction: { plane: null },
    covetous: !!f.covetous,
    lastAct: f.grievance || '',
  }, fem).full;
}

/** What this lord is after — one line, and it should read as a motive. */
export function peerWants(f) {
  const d = dignityFor(f.parcels | 0, f.planes | 0);
  if (d.minor) {
    return f.grievance ? `redress: ${f.grievance}` : 'another parcel, and to be taken seriously';
  }
  if (d.id === 'emperor') return 'nothing, publicly. That is what makes them dangerous';
  const planes = d.planes | 0;
  if (planes <= 1 && d.weight < 8) {
    return `to keep stanchion ${(f.plane | 0) + 1}, and to be owed by the neighbours`;
  }
  if (planes <= 1) return 'the next plane, and a bench when the Assize sits';
  if (planes <= 2) return 'a third plane, and a bench when the Assize next sits';
  if (planes <= 3) return 'the Assize itself, named, not yet the throne';
  return 'a name the Assize has not yet written down';
}

const GRIEVANCES = [
  'a ford taken and never returned',
  'a bench denied at the last assize',
  'a marriage promised and quietly forgotten',
  'a toll levied on a road they built',
  'an heir fostered and not sent home',
  'arms borne that were not theirs to bear',
];

/** Give a spawned lord their patent: name, holding, dignity, grievance. */
export function ennoble(f, seed, i) {
  const m = mix(seed, i, 4099);
  f.name = peerName(seed, i);
  // Most lords are House Minor. A plane is a lot to hold.
  const roll = (m >>> 24) % 100;
  if (roll < 62)      { f.parcels = 1 + (m % 5);        f.planes = 0; }
  else if (roll < 90) { f.parcels = 6 + (m % 8);        f.planes = 1; }
  else                { f.parcels = 14 + (m % 12);      f.planes = 2 + (m % 2); }
  if (m % 3 === 0) f.grievance = GRIEVANCES[(m >>> 5) % GRIEVANCES.length];
  f.dignity = dignityFor(f.parcels, f.planes).id;
  return f;
}
