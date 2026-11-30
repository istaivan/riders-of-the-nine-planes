// ============================================================================
// VISAGE — who gets a PAINTED face, and who gets a DRAWN one. v5.41.
//
// ── THE PROBLEM ───────────────────────────────────────────────────────────
// The Great Game standings page lists up to nine rivals, each of them a
// house with a coat, a coronet, a power bar and a name a generator was proud
// of. Every one of them wore the same twenty-four-panel bust set, allotted by
// `(set === 'f' ? 8 : set === 'm' ? 0 : 16) + floor(rng() * 8)` — eight
// choices per set, drawn from a generator whose only axes were a random hue
// and a random head width. Two of nine rivals shared a face in most worlds,
// and NONE of the faces said anything. The magnate holding four planes and
// the baron holding one parcel were the same picture.
//
// ── THE RULE THIS FILE ENFORCES ───────────────────────────────────────────
// There are two registers, and they are not pretending to be each other.
//
//   PAINTED   a real asset, made by hand, scarce. Spent on the figure the
//             player deals with MOST, not on whoever sorts seventh.
//   DRAWN     a generated panel, honestly generated, and carrying real
//             information: station is in the regalia, the cloth and the
//             frame (see `_regalia` in gen_rider_art.py). v6.17 lifts the
//             face itself out of the Ultima-blob register into Super Nintendo
//             Final Fantasy menu-portrait complexity. The ellipse head is
//             kept as a generator fallback only.
//
// This is the same doctrine the mounts already use, and the same reason it
// was chosen there: the eight mounts without painted portraits were given
// ARMS rather than a sprite that fell short of the paintings. A generated
// thing that admits what it is beats a generated thing imitating a painting
// and losing. What is new here is the ALLOTMENT — with the mounts, which
// beast got a painting was fixed at authoring time; with rulers, who is worth
// the scarce painted face is not known until the world exists and the player
// has picked a side.
//
// ── AND THE HONEST NOTE ───────────────────────────────────────────────────
// The painted register currently holds ONE human face. That is not a design
// statement, it is an inventory, and `PAINTED` is a table precisely so that
// adding the next six is a data change. Until then the allotment matters
// more than it eventually will: one painting, spent well.
// ============================================================================

import { sexOf } from './gender.js';   // v11.02 -- one sex decides the plate

/** The generated panel lattice. Must match gen_rider_art.py exactly. */
export const SETS = 3;
export const STATIONS = 4;
export const FACES = 6;
export const PANELS = SETS * STATIONS * FACES;      // 72

/** What a station means, in words, for the tooltip and the self-check. */
export const STATION_NAMES = ['commons', 'gentle', 'noble', 'great'];

/**
 * THE PAINTED REGISTER.
 *
 * `set` is which of the generated sets this face reads as, so a painted
 * portrait and a drawn one can stand in the same column without one of them
 * looking like it wandered in from another game. `floor` is the lowest
 * station the face is allowed to represent — a painting of a plain retainer
 * must not be handed to an archon.
 */
export const PAINTED = [
  { id: 'companion', file: 'assets/portrait-companion.webp', set: 2, floor: 0,
    note: 'the first face the game ever painted; a retainer, so it may stand '
        + 'for anybody from a footman to a graf, and no higher.' },
];

/**
 * AURA TINCTURE BUSTS. v5.77.
 *
 * Nine lord/lady plates, keyed by the house's field ink — not by person.
 * Two houses of Or wear the same gold king; that is the point. A coat the
 * plates do not cover (sable) keeps the drawn panel. Additive: the 72
 * generated stations still exist and still answer when there is no ink.
 */
export const TINCTURE_FACE = {
  or:        'assets/gen/aura-noble-gold-king.png',
  erminois:  'assets/gen/aura-noble-gold-king.png',
  pean:      'assets/gen/aura-noble-gold-king.png',
  argent:    'assets/gen/aura-noble-frost-lord.png',
  ermine:    'assets/gen/aura-noble-parchment-elder.png',
  ermines:   'assets/gen/aura-noble-parchment-elder.png',
  gules:     'assets/gen/aura-noble-red-queen.png',
  sanguine:  'assets/gen/aura-noble-red-queen.png',
  azure:     'assets/gen/aura-noble-cyan-lady.png',
  vair:      'assets/gen/aura-noble-cyan-lady.png',
  countervair: 'assets/gen/aura-noble-cyan-lady.png',
  vairenpoint: 'assets/gen/aura-noble-cyan-lady.png',
  potent:    'assets/gen/aura-noble-cyan-lady.png',
  vert:      'assets/gen/aura-noble-verdant-lord.png',
  purpure:   'assets/gen/aura-noble-violet-lord.png',
  tenne:     'assets/gen/aura-noble-ember-lord.png',
  murrey:    'assets/gen/aura-noble-rose-lady.png',
};

/**
 * AURA SCHOOL BUSTS. v5.77. Same school, same face, always.
 *
 * Keyed by JOB so a promoted chirurgeon is still the chirurgeon. Jobs
 * without a plate (Retainer, Guard, Lancer) keep the standing panel —
 * promotion is still visible there. The trade emblem stays beside.
 */
export const JOB_FACE = {
  Healer: 'assets/gen/aura-retinue-chirurgeon.png',
  Physician: 'assets/gen/aura-retinue-chirurgeon.png',
  'White Mage': 'assets/gen/aura-retinue-chirurgeon.png',
  Smith: 'assets/gen/aura-retinue-farrier.png',
  'Master Smith': 'assets/gen/aura-retinue-farrier.png',
  Seeker: 'assets/gen/aura-retinue-lamplighter.png',
  'Master Seeker': 'assets/gen/aura-retinue-lamplighter.png',
  'Dawn-Warden': 'assets/gen/aura-retinue-lamplighter.png',
  Bulwark: 'assets/gen/aura-retinue-pikeman.png',
  'Great Bulwark': 'assets/gen/aura-retinue-pikeman.png',
  Officer: 'assets/gen/aura-retinue-herald.png',
  'High Officer': 'assets/gen/aura-retinue-herald.png',
  Magus: 'assets/gen/aura-retinue-hedgemage.png',
  Bureau: 'assets/gen/aura-retinue-clerk.png',
  'High Bureau': 'assets/gen/aura-retinue-clerk.png',
  Loremaster: 'assets/gen/aura-retinue-clerk.png',
  'High Chronicler': 'assets/gen/aura-retinue-clerk.png',
  'Deputy Registrar': 'assets/gen/aura-retinue-clerk.png',
  Scout: 'assets/gen/aura-retinue-scout.png',
  'Master Scout': 'assets/gen/aura-retinue-scout.png',
  Pathfinder: 'assets/gen/aura-retinue-scout.png',
  Beastward: 'assets/gen/aura-retinue-ostler.png',
  Beastlord: 'assets/gen/aura-retinue-ostler.png',
  // v6.42 — the party pane's missing plates. The schools the Aura stage did
  // not paint got the procedural lattice, which read as "the nice icons were
  // lost"; gen_rider_art.py paints these now, in the same painterly register,
  // and the job is read in the headgear the way the schools read it in the
  // cloth. A promoted retainer is still the retainer — promotion shows in the
  // standing, and the plate stays the man.
  Retainer: 'assets/gen/aura-retinue-retainer.png',
  'Veteran Retainer': 'assets/gen/aura-retinue-veteranretainer.png',
  Guard: 'assets/gen/aura-retinue-guard.png',
  Lancer: 'assets/gen/aura-retinue-lancer.png',
  Spear: 'assets/gen/aura-retinue-spear.png',
  Bill: 'assets/gen/aura-retinue-bill.png',
  Sling: 'assets/gen/aura-retinue-sling.png',
  Arbalest: 'assets/gen/aura-retinue-arbalest.png',
  Sap: 'assets/gen/aura-retinue-sap.png',
  Serjeant: 'assets/gen/aura-retinue-serjeant.png',
  Thief: 'assets/gen/aura-retinue-thief.png',
  Bard: 'assets/gen/aura-retinue-bard.png',
  Household: 'assets/gen/aura-retinue-household.png',
  // v6.43 — THE TIDES. The naval line, painted in the same register: oilskin
  // sou'westers, and the four read as water-folk at a glance.
  Oar: 'assets/gen/aura-retinue-oarsman.png',
  Bosun: 'assets/gen/aura-retinue-bosun.png',
  Nav: 'assets/gen/aura-retinue-navigator.png',
  Shipmaster: 'assets/gen/aura-retinue-shipmaster.png',
};

/**
 * v11.02 -- PLATE_SEX: who each plate shows, set by LOOKING at it.
 *
 * Looked at by Claude, 2026-10-17, from contact sheets of every person plate
 * (playbook: "A portrait must show the person it stands for"). The filename,
 * the prompt and the generator's intent are not evidence; this table is.
 *   'm' a man · 'f' a woman · 'n' neutral (the picture does not commit)
 *   'x' NOT A FACE: stacked rings over a chin block. Never handed out; the
 *       person's drawn panel answers instead. Repaint, look, then retag.
 * A plate missing from this table is untagged and is not handed out either.
 * The drawn lattice is tagged by set: 0 men, 1 women, 2 neutral (checked by
 * eye, all 72, the same day).
 */
export const PLATE_SEX = {
  'assets/gen/aura-noble-cyan-lady.png': 'f',
  'assets/gen/aura-noble-red-queen.png': 'f',
  'assets/gen/aura-noble-rose-lady.png': 'f',
  'assets/gen/aura-noble-ember-lord.png': 'm',
  'assets/gen/aura-noble-frost-lord.png': 'm',
  'assets/gen/aura-noble-gold-king.png': 'm',
  'assets/gen/aura-noble-parchment-elder.png': 'm',
  'assets/gen/aura-noble-verdant-lord.png': 'm',
  'assets/gen/aura-noble-violet-lord.png': 'm',
  'assets/gen/aura-retinue-chirurgeon.png': 'm',
  'assets/gen/aura-retinue-clerk.png': 'm',
  'assets/gen/aura-retinue-farrier.png': 'm',
  'assets/gen/aura-retinue-hedgemage.png': 'm',
  'assets/gen/aura-retinue-herald.png': 'm',
  'assets/gen/aura-retinue-lamplighter.png': 'm',
  'assets/gen/aura-retinue-ostler.png': 'm',
  'assets/gen/aura-retinue-pikeman.png': 'm',
  'assets/gen/aura-retinue-scout.png': 'm',
  'assets/gen/aura-retinue-arbalest.png': 'x',
  'assets/gen/aura-retinue-bard.png': 'x',
  'assets/gen/aura-retinue-bill.png': 'x',
  'assets/gen/aura-retinue-bosun.png': 'x',
  'assets/gen/aura-retinue-guard.png': 'x',
  'assets/gen/aura-retinue-household.png': 'x',
  'assets/gen/aura-retinue-lancer.png': 'x',
  'assets/gen/aura-retinue-navigator.png': 'x',
  'assets/gen/aura-retinue-oarsman.png': 'x',
  'assets/gen/aura-retinue-retainer.png': 'x',
  'assets/gen/aura-retinue-sap.png': 'x',
  'assets/gen/aura-retinue-serjeant.png': 'x',
  'assets/gen/aura-retinue-shipmaster.png': 'x',
  'assets/gen/aura-retinue-sling.png': 'x',
  'assets/gen/aura-retinue-spear.png': 'x',
  'assets/gen/aura-retinue-thief.png': 'x',
  'assets/gen/aura-retinue-veteranretainer.png': 'x',
  'assets/portrait-companion.webp': 'm',
  // v11.08 — the school plates, a woman and a man (live/tools/gen_job_plates.py),
  // looked at by Claude 2026-10-18: every -m a man, every -f a woman.
  'assets/gen/aura-retinue-retainer-m.png': 'm',
  'assets/gen/aura-retinue-veteranretainer-m.png': 'm',
  'assets/gen/aura-retinue-guard-m.png': 'm',
  'assets/gen/aura-retinue-lancer-m.png': 'm',
  'assets/gen/aura-retinue-spear-m.png': 'm',
  'assets/gen/aura-retinue-bill-m.png': 'm',
  'assets/gen/aura-retinue-sling-m.png': 'm',
  'assets/gen/aura-retinue-arbalest-m.png': 'm',
  'assets/gen/aura-retinue-sap-m.png': 'm',
  'assets/gen/aura-retinue-serjeant-m.png': 'm',
  'assets/gen/aura-retinue-thief-m.png': 'm',
  'assets/gen/aura-retinue-bard-m.png': 'm',
  'assets/gen/aura-retinue-household-m.png': 'm',
  'assets/gen/aura-retinue-oarsman-m.png': 'm',
  'assets/gen/aura-retinue-bosun-m.png': 'm',
  'assets/gen/aura-retinue-navigator-m.png': 'm',
  'assets/gen/aura-retinue-shipmaster-m.png': 'm',
  'assets/gen/aura-retinue-retainer-f.png': 'f',
  'assets/gen/aura-retinue-veteranretainer-f.png': 'f',
  'assets/gen/aura-retinue-guard-f.png': 'f',
  'assets/gen/aura-retinue-lancer-f.png': 'f',
  'assets/gen/aura-retinue-spear-f.png': 'f',
  'assets/gen/aura-retinue-bill-f.png': 'f',
  'assets/gen/aura-retinue-sling-f.png': 'f',
  'assets/gen/aura-retinue-arbalest-f.png': 'f',
  'assets/gen/aura-retinue-sap-f.png': 'f',
  'assets/gen/aura-retinue-serjeant-f.png': 'f',
  'assets/gen/aura-retinue-thief-f.png': 'f',
  'assets/gen/aura-retinue-bard-f.png': 'f',
  'assets/gen/aura-retinue-household-f.png': 'f',
  'assets/gen/aura-retinue-oarsman-f.png': 'f',
  'assets/gen/aura-retinue-bosun-f.png': 'f',
  'assets/gen/aura-retinue-navigator-f.png': 'f',
  'assets/gen/aura-retinue-shipmaster-f.png': 'f',
  'assets/gen/aura-retinue-chirurgeon-f.png': 'f',
  'assets/gen/aura-retinue-farrier-f.png': 'f',
  'assets/gen/aura-retinue-lamplighter-f.png': 'f',
  'assets/gen/aura-retinue-pikeman-f.png': 'f',
  'assets/gen/aura-retinue-herald-f.png': 'f',
  'assets/gen/aura-retinue-hedgemage-f.png': 'f',
  'assets/gen/aura-retinue-clerk-f.png': 'f',
  'assets/gen/aura-retinue-scout-f.png': 'f',
  'assets/gen/aura-retinue-ostler-f.png': 'f',
};

/**
 * v11.08 — a school's plate for each sex. `m` is the repainted man for the 17
 * schools whose old plate was not a face (null for the nine painted schools,
 * whose painted man stays); `f` is the school's woman, for all 26.
 */
const RING_SCHOOLS = new Set(['retainer', 'veteranretainer', 'guard', 'lancer', 'spear', 'bill', 'sling', 'arbalest', 'sap', 'serjeant', 'thief', 'bard', 'household', 'oarsman', 'bosun', 'navigator', 'shipmaster']);
export const JOB_FACE_SEXED = Object.fromEntries(Object.entries(JOB_FACE).map(([job, file]) => {
  const slug = (String(file).match(/aura-retinue-([a-z]+)\.png$/) || [])[1];
  if (!slug) return [job, null];
  return [job, {
    m: RING_SCHOOLS.has(slug) ? `assets/gen/aura-retinue-${slug}-m.png` : null,
    f: `assets/gen/aura-retinue-${slug}-f.png`,
  }];
}));

/**
 * May this plate stand for this person? A face that is not a face, or a
 * plate nobody has looked at, never. A neutral plate fits anybody. A person
 * whose sex is not known yet takes any real face (nothing it shows can be
 * the wrong sex for them); a known sex takes only its own or neutral.
 */
export function plateFits(file, who) {
  const tag = PLATE_SEX[file];
  if (!tag || tag === 'x') return false;
  if (tag === 'n') return true;
  const sex = sexOf(who);
  return !sex || sex === tag;
}

/** The highest weight on the peerage ladder — `archon`. Kept local on purpose. */
const TOP_WEIGHT = 19;

/**
 * WHICH OF THE FOUR STATIONS SOMEBODY IS.
 *
 * Takes a peer record (`{ weight }`, from `rankOfLord`) when there is one,
 * and falls back to holdings and power when there is not — a lord who has
 * fallen out of the peerage entirely still has a face, and it should be the
 * face of somebody who used to be somebody.
 */
export function stationOf(who, peer) {
  if (!who && !peer) return 0;
  const w = peer && typeof peer.weight === 'number' ? peer.weight : null;
  if (w != null) {
    if (w >= 15) return 3;
    if (w >= 8) return 2;
    if (w >= 2) return 1;
    return 0;
  }
  const holds = who ? (who.parcels | 0) + (who.planes | 0) * 4 : 0;
  const power = who ? (who.power | 0) : 0;
  if (holds >= 12 || power >= 220) return 3;
  if (holds >= 5 || power >= 120) return 2;
  if (holds >= 1 || power >= 40) return 1;
  return 0;
}

/** Which set (0 m, 1 f, 2 neutral office) a ruler reads as. */
export function setOf(ruler) {
  if (!ruler) return 2;
  // v11.02 -- a person settled by gender.js carries `sex`, not `set`
  if (ruler.sex === 'm') return 0;
  if (ruler.sex === 'f') return 1;
  if (ruler.set === 'm') return 0;
  if (ruler.set === 'f') return 1;
  return 2;
}

/** A stable 32-bit FNV-1a over a string. The individual, inside the band. */
export function fnv(str) {
  let h = 2166136261;
  const s = String(str == null ? '' : str);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}

/**
 * THE PANEL INDEX. set × station × face, in that order of significance.
 *
 * Station sits in the MIDDLE digit deliberately: a rival who takes four
 * planes between one look at the standings and the next moves to a different
 * panel — one wearing a taller coronet — without a line of UI being written
 * to announce it. The face digit is a hash of identity, so the same person
 * keeps the same face inside a station and two rivals of a station rarely
 * collide.
 */
export function panelIndex(who, peer) {
  const st = stationOf(who, peer);
  const set = setOf(who && who.ruler ? who.ruler : who);
  const key = (who && (who.id || who.name)) || '';
  const face = fnv(key) % FACES;
  return (set * STATIONS * FACES) + (st * FACES) + face;
}

/** The file for a generated panel. */
export function panelFile(i) {
  const n = ((i | 0) % PANELS + PANELS) % PANELS;
  return `assets/gen/portrait-${String(n).padStart(2, '0')}.png`;
}

/**
 * ALLOT THE PAINTED FACES.
 *
 * `ranked` is the standings order — most important first. A painted face goes
 * to the figure the player actually deals with, and `priority` lets a caller
 * push somebody up that list: your own liege, the house you are at war with,
 * the one you are trying to marry into. Everybody else is DRAWN, and there is
 * nothing second-class about that; the drawn panel says more about their
 * station than the painting does.
 *
 * Returns a Map of id -> painted record. Pure: no drawing, no globals.
 */
export function allotPainted(ranked, priority = []) {
  const out = new Map();
  if (!Array.isArray(ranked) || !PAINTED.length) return out;
  const order = [];
  const seen = new Set();
  for (const p of priority) {
    const k = p && (p.id || p.name);
    if (k && !seen.has(k)) { seen.add(k); order.push(p); }
  }
  for (const r of ranked) {
    const k = r && (r.id || r.name);
    if (k && !seen.has(k)) { seen.add(k); order.push(r); }
  }
  let next = 0;
  for (const who of order) {
    if (next >= PAINTED.length) break;
    const art = PAINTED[next];
    // A painting has a ceiling: it may not stand for somebody far above what
    // it depicts. Skip rather than lie, and the face falls to the next in
    // line who can honestly wear it.
    const st = stationOf(who, who && who.peer);
    if (st > art.floor + 2) continue;
    // v11.02 -- nor for somebody it does not show: the painting is a man
    if (!plateFits(art.file, who)) continue;
    out.set(who.id || who.name, art);
    next += 1;
  }
  return out;
}

/**
 * THE ANSWER, for one figure.
 *
 * `opts.painted` is the Map from `allotPainted` when the caller has one; a
 * caller that has not bothered gets a drawn panel, which is the correct
 * default and never a blank.
 */
/**
 * The field ink of a coat. Marshalling walks to the dexter / first
 * quarter. Stable id is the tincture, never the person.
 */
export function fieldInk(arms, depth = 0) {
  if (!arms || depth > 4) return null;
  if (arms.dexter) return fieldInk(arms.dexter, depth + 1);
  if (arms.quarters && arms.quarters[0]) return fieldInk(arms.quarters[0], depth + 1);
  const f = arms.field;
  return (f && f.id) || null;
}

/**
 * Aura bust for a house's field, or null (drawn panel answers).
 * v11.02 -- `who` is the person the bust would stand for: a lord of gules is
 * not the red queen, so a bust that does not show them answers null and
 * their own drawn panel (of their own sex) stands instead.
 */
export function tinctureFace(arms, who = null) {
  const ink = fieldInk(arms);
  const file = (ink && TINCTURE_FACE[ink]) || null;
  return file && plateFits(file, who) ? file : null;
}

/**
 * Aura bust for a companion's job, or null (standing panel answers).
 * v11.02 -- only a looked-at plate that shows this person: every painted
 * school plate is a man, and seventeen are not faces at all.
 */
export function schoolFace(who) {
  if (!who || who.shaped) return null;
  // v11.08 — the school's plate of this person's own sex, when one is painted
  const sex = sexOf(who);
  const sexed = JOB_FACE_SEXED[who.job];
  if (sex && sexed && sexed[sex] && plateFits(sexed[sex], who)) return sexed[sex];
  const file = JOB_FACE[who.job] || null;
  return file && plateFits(file, who) ? file : null;
}

export function visageFor(who, opts = {}) {
  const peer = opts.peer || (who && who.peer) || null;
  const key = (who && (who.id || who.name)) || '';
  const painted = opts.painted && opts.painted.get ? opts.painted.get(key) : null;
  const station = stationOf(who, peer);
  if (painted) {
    return {
      kind: 'painted', src: painted.file, index: -1, station,
      title: STATION_NAMES[station],
    };
  }
  const inkFile = tinctureFace(opts.arms || (who && who.arms), who && who.ruler ? who.ruler : who);
  if (inkFile) {
    return {
      kind: 'tincture', src: inkFile, index: -1, station,
      title: STATION_NAMES[station],
      ink: fieldInk(opts.arms || (who && who.arms)),
    };
  }
  const index = panelIndex(who, peer);
  return {
    kind: 'drawn', src: panelFile(index), index, station,
    title: STATION_NAMES[station],
  };
}

// ---------------------------------------------------------------------------
// TRADE ICONS. The other half of the same complaint: every pane that prints a
// JOB printed it as grey words. A retinue of eighteen was eighteen grey rows.
// ---------------------------------------------------------------------------

/** Every emblem the generator writes. Kept in step by `selfCheck`. */
export const TRADE_ICONS = [
  'retainer', 'veteranretainer', 'guard', 'bulwark', 'lancer', 'spear', 'bill',
  'sling', 'arbalest', 'sap', 'serjeant', 'officer', 'healer', 'whitemage',
  'magus', 'bard', 'bureau', 'loremaster', 'scout', 'seeker', 'thief', 'smith',
  'beastward', 'household',
];

const TRADE_SET = new Set(TRADE_ICONS);

/** A job name reduced to the slug the generator emitted. */
export function tradeSlug(job) {
  return String(job || '').toLowerCase().replace(/[^a-z]/g, '');
}

/**
 * The icon file for a job, or null.
 *
 * NULL RATHER THAN A DEFAULT, deliberately. A job with no emblem should show
 * as bare text — which looks like an omission, because it IS one — instead of
 * quietly wearing somebody else's badge. That is how `lookAround`'s
 * allow-list rotted for four versions: a wrong answer that looked like an
 * answer.
 */
export function tradeIcon(job) {
  const slug = tradeSlug(job);
  return TRADE_SET.has(slug) ? `assets/gen/trade-${slug}.png` : null;
}

/** One line for the tooltip: what the picture is claiming. */
export function visageLine(v) {
  if (!v) return '';
  if (v.kind === 'painted') return 'a painted likeness';
  if (v.kind === 'tincture') return 'the house in its own ink';
  if (v.kind === 'school') return 'the school, as it is known';
  return `drawn from life — the hand of a ${v.title} house`;
}

export function selfCheck() {
  const out = [];

  if (PANELS !== 72) out.push(`the lattice is ${PANELS} panels, the generator makes 72`);

  // Station must be MONOTONE in the peerage weight, or the coronet on the
  // panel and the coronet beside it disagree.
  let last = -1;
  for (let w = 0; w <= TOP_WEIGHT; w++) {
    const st = stationOf(null, { weight: w });
    if (st < last) out.push(`station falls from ${last} to ${st} at weight ${w}`);
    last = st;
  }
  if (stationOf(null, { weight: TOP_WEIGHT }) !== 3) {
    out.push('an archon is not drawn as one of the great');
  }
  if (stationOf(null, { weight: 0 }) !== 0) out.push('a baron is drawn above the commons');

  // Every index the game can produce must be a file the generator writes.
  const seen = new Set();
  for (let s = 0; s < SETS; s++) {
    for (let st = 0; st < STATIONS; st++) {
      for (let f = 0; f < FACES; f++) {
        const i = s * STATIONS * FACES + st * FACES + f;
        if (i < 0 || i >= PANELS) out.push(`index ${i} is off the sheet`);
        seen.add(panelFile(i));
      }
    }
  }
  if (seen.size !== PANELS) out.push(`${seen.size} distinct panel files for ${PANELS} slots`);

  // ASK THE FUNCTION, NOT THE TABLE. The bug this project keeps finding is a
  // switch that grew a case-less branch, so drive `visageFor` over made-up
  // people and check what comes back rather than reading PAINTED.
  const drawn = visageFor({ id: 'x1', name: 'x1', power: 10 });
  if (drawn.kind !== 'drawn') out.push('a nobody was handed a painted face');
  if (!/portrait-\d\d\.png$/.test(drawn.src)) out.push(`drawn src is ${drawn.src}`);

  // Tincture plates: Or is the gold king, sable has no plate, two Or
  // houses share a face (that is the point), a Healer is the chirurgeon.
  const orLord = visageFor({ id: 'house-or', name: 'Or' }, { arms: { field: { id: 'or' } } });
  if (orLord.kind !== 'tincture' || !/gold-king/.test(orLord.src)) {
    out.push(`Or did not wear the gold king (${orLord.kind} ${orLord.src})`);
  }
  const orLord2 = visageFor({ id: 'other-or', name: 'Also Or' }, { arms: { field: { id: 'or' } } });
  if (orLord.src !== orLord2.src) out.push('two Or houses did not share a face');
  const sable = visageFor({ id: 'house-sable', name: 'Sable' }, { arms: { field: { id: 'sable' } } });
  if (sable.kind !== 'drawn') out.push('sable was given a plate we do not have');
  if (schoolFace({ job: 'Healer' }) !== JOB_FACE.Healer) {
    out.push('a chirurgeon was not the chirurgeon');
  }
  // v11.02 -- the v6.42 checks here asserted that a Retainer, a Guard and a
  // Lancer WEAR their plates. Looked at, those plates are not faces (rings
  // over a chin block), so the rule they now hold is the opposite: a plate
  // tagged 'x' is never handed out, and the drawn panel answers.
  // v11.08 — and since the repaint, each of them wears the school's new man
  for (const job of ['Retainer', 'Guard', 'Lancer']) {
    const got = schoolFace({ job, sex: 'm' });
    if (got === JOB_FACE[job]) out.push(`a ${job} was handed a plate that is not a face`);
    else if (!got || PLATE_SEX[got] !== 'm') out.push(`a ${job} man has no plate of his own (${got})`);
  }
  // one sex decides: a woman is not the bearded chirurgeon, a lord of gules
  // is not the red queen, a lady of gules is
  const healerF = schoolFace({ job: 'Healer', sex: 'f' });
  if (healerF === JOB_FACE.Healer) out.push('a woman chirurgeon wore the bearded man');
  else if (!healerF || PLATE_SEX[healerF] !== 'f') out.push(`a woman chirurgeon has no plate of her own (${healerF})`);
  if (schoolFace({ job: 'Healer', sex: 'm' }) !== JOB_FACE.Healer) out.push('a man chirurgeon lost his plate');
  if (tinctureFace({ field: { id: 'gules' } }, { sex: 'm' })) out.push('a lord of gules wore the red queen');
  if (tinctureFace({ field: { id: 'gules' } }, { sex: 'f' }) !== TINCTURE_FACE.gules) out.push('a lady of gules lost the red queen');
  if (tinctureFace({ field: { id: 'or' } }, { ruler: { set: 'f' } })) out.push('a queen of Or wore the gold king');
  const lady = visageFor({ id: 'lady-gules', name: 'Gules', ruler: { set: 'f' } }, { arms: { field: { id: 'or' } } });
  if (lady.kind !== 'drawn' || setOf({ set: 'f' }) !== 1 || !(lady.index >= 24 && lady.index < 48)) {
    out.push(`a lady of Or did not fall back to a woman's drawn panel (${lady.kind} ${lady.src})`);
  }
  if (setOf({ sex: 'f' }) !== 1 || setOf({ sex: 'm' }) !== 0) out.push('a settled sex did not choose its drawn set');
  for (const file of [...Object.values(TINCTURE_FACE), ...Object.values(JOB_FACE), ...PAINTED.map((p) => p.file)]) {
    if (!PLATE_SEX[file]) out.push(`${file} is handed out and nobody has looked at it`);
  }
  if (schoolFace({ job: 'A Job With No Plate' })) {
    out.push('an unknown job was given somebody else\'s plate');
  }
  for (const [job, file] of Object.entries(JOB_FACE)) {
    if (!/assets\/gen\/aura-retinue-[a-z]+\.png$/.test(file)) {
      out.push(`the ${job} plate is not an aura-retinue file (${file})`);
    }
  }
  if (tinctureFace({ marshalling: 'impaled', dexter: { field: { id: 'vert' } } })
      !== TINCTURE_FACE.vert) {
    out.push('an impaled coat did not walk to dexter ink');
  }

  const ranked = [{ id: 'a', name: 'a', power: 30 }, { id: 'b', name: 'b', power: 20 }];
  const map = allotPainted(ranked);
  if (map.size !== Math.min(PAINTED.length, ranked.length)) {
    out.push(`allotted ${map.size} paintings from ${PAINTED.length}`);
  }
  const top = visageFor(ranked[0], { painted: map });
  if (top.kind !== 'painted') out.push('the scarce painting was not spent on the top of the list');
  const second = visageFor(ranked[1], { painted: map });
  if (second.kind === 'painted' && PAINTED.length < 2) {
    out.push('one painting was handed to two people');
  }

  // A painting must not be lent to somebody far above what it depicts.
  const archon = { id: 'z', name: 'z', planes: 9, power: 900, peer: { weight: 19 } };
  const hi = allotPainted([archon]);
  if (hi.size) out.push('a retainer portrait was hung on an archon');

  // Station must actually MOVE the panel — the whole point of the middle digit.
  const poor = panelIndex({ id: 'q', name: 'q' }, { weight: 0 });
  const rich = panelIndex({ id: 'q', name: 'q' }, { weight: 19 });
  if (poor === rich) out.push('rising through the peerage does not change the face');

  // Same person, same face; and the set is respected.
  if (panelIndex({ id: 'q', name: 'q' }, { weight: 0 }) !== poor) {
    out.push('the same person got two different faces');
  }
  const f0 = panelIndex({ id: 'q', name: 'q', ruler: { set: 'm' } }, { weight: 0 });
  const f1 = panelIndex({ id: 'q', name: 'q', ruler: { set: 'f' } }, { weight: 0 });
  if (f0 === f1) out.push('the m and f sets landed on the same panel');

  // Trade icons: no silent default, and the slug rule is the one the
  // generator used.
  if (tradeIcon('Veteran Retainer') !== 'assets/gen/trade-veteranretainer.png') {
    out.push('the two-word job slug does not match the emitted file');
  }
  if (tradeIcon('Ostler') !== null) out.push('an unknown job was given somebody else\'s badge');
  if (new Set(TRADE_ICONS).size !== TRADE_ICONS.length) out.push('a duplicate trade icon');

  return out;
}

export default { visageFor, allotPainted, tradeIcon, panelIndex, stationOf, selfCheck };
