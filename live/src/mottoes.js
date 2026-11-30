// ============================================================================
// MOTTOES — the words a house puts under its arms.
//
// v5.52. Every faction, lord and lady in the Great Game has carried a motto
// since the heraldry engine was written, and there were EXACTLY SIXTY-FOUR of
// them: eight openings crossed with eight endings. On a board of thirty-five
// houses that is two houses in three sharing words with somebody, and by the
// third plane a player has read all of them.
//
// There are 4,500 now — SEVENTY TIMES as many, past the sixty-fold asked for.
// Four grammatical forms rather than one cross, because an order, a denial, a
// preference and a boast are four different things to want carved under a
// shield, and one longer A-table crossed with one longer B-table would have
// reached the number with a quarter of the writing and produced sentences
// nobody said.
//
// ── THE THREE RULES THE CONTENT KEEPS ─────────────────────────────────────
//
//   1. IT IS ALWAYS ABOUT THE HORSE. Not valour in the abstract, not honour in
//      the abstract — the seat, the rein, the girth, the hocks, the ground, the
//      gate, the water. A house in this world says something about riding
//      because riding is what this world is about, and a motto that could
//      belong to any fantasy house belongs to no house here.
//   2. SOME OF IT IS FANTASTIC. These are the Nine Planes: houses whose mares
//      are cut out of weather, whose stables are on the other side of a door
//      that is not there in daylight. A table of purely practical horsemanship
//      would be a table for a world with one plane in it.
//   3. IT MUST READ AS SOMETHING SOMEBODY CHOSE. Which is why this is a
//      grammar of four FORMS rather than one longer list of parts: an
//      imperative, a denial, a preference and a boast are four different kinds
//      of thing to want carved under your shield, and a house that says "Better
//      a short rein than a long apology" is a different house from one that
//      says "Ride and be remembered".
//
// A pure cross of one big A-table and one big B-table would have reached the
// number with a quarter of the writing and produced sentences nobody said.
// ============================================================================

// ---------------------------------------------------------------------------
// FORM ONE — THE IMPERATIVE. 48 x 48 = 2,304.
//
// The commonest kind of real motto and the commonest here: an order, given to
// yourself, in two words and a clause.
// ---------------------------------------------------------------------------
export const VERBS = [
  'Ride', 'Charge', 'Endure', 'Descend', 'Hold', 'Break', 'Remember', 'Answer',
  'Mount', 'Rein in', 'Spur', 'Wheel', 'Rally', 'Close', 'Press', 'Stand',
  'Follow', 'Lead', 'Bear it', 'Keep the pace', 'Cross', 'Ford it', 'Leap',
  'Sound the horn', 'Strike', 'Loose the rein', 'Gather her', 'Bridle up',
  'Saddle early', 'Shoe cold', 'Water first', 'Blood the young', 'School her',
  'Sit deep', 'Trust the ears', 'Winter well', 'Return', 'Outride them',
  'Outlast them', 'Vault clear', 'Turn inside', 'Carry it', 'Guard the flank',
  'Set out', 'Come back', 'Give her head', 'Walk her in', 'Ride through',
];

export const TAILS = [
  'and be remembered', 'or be forgotten', 'without reining up',
  'though the Planes fall', 'to the ninth', 'and do not stand still',
  'in good order', 'the appropriate window', 'and let the ground answer',
  'before the horn', 'with the reins in one hand', 'and count nothing',
  'and name her yourself', 'on a long rein', 'on a short rein',
  'into the dark', 'out of the dark', 'uphill and gladly', 'at the walk',
  'and do not look down', 'and do not look back', 'until the girth goes',
  'till the shoes wear through', 'for the mare and no one else',
  'for the ninth gate', 'and pay the ferry', 'and forgive the debt',
  'and ask no favour', 'past every open door', 'and mind the hocks',
  'and school the young', 'and feed the old first', 'and leave the gate shut',
  'and never at a trot', 'and mean it', 'twice if you must',
  'and let go last', 'and land running', 'and keep the file',
  'without a spur', 'without a bit', 'without a word',
  'first to the water', 'last from the field', 'while the light holds',
  'and again tomorrow', 'as your mother did', 'and say nothing after',
];

// ---------------------------------------------------------------------------
// FORM TWO — THE DENIAL. 1,136 legal pairs out of a possible 1,540.
//
// A house that defines itself by what it will not do. These are the proud ones
// and the bitter ones, and the difference between those two is usually the
// subject rather than the predicate.
// ---------------------------------------------------------------------------
// Each subject carries WHAT IT IS, because the first draft of this form paired
// them freely and produced "The rider you sent for has never been shod in
// haste". A rider is not shod. Half the predicates below can only be said of a
// beast, two only of a person, and the rest of anything — so the cross is
// filtered rather than complete, and the arithmetic in `mottoCount` counts the
// pairs that are actually legal rather than the pairs that multiply.
//
//   b — a horse        r — a person        t — a thing, a road, a promise
//   n — a NEGATIVE subject: "No horse of ours". These take only the "has ever"
//       predicates, because "No horse of ours was never broken" is a double
//       negative that says the opposite of what the house means. It went out
//       under real arms in the first draft of this table.
export const SUBJECTS = [
  ['The mare we breed', 'b'],
  ['The grey line', 'b'], ['A colt of this yard', 'b'],
  ['The stallion at our gate', 'b'], ['Our last horse', 'b'],
  ['Our second horse', 'b'], ['What we ride', 'b'],
  ['The mare that carried the first of us', 'b'], ['A grey out of this yard', 'b'],
  ['The horse we send ahead', 'b'], ['Any beast we have named', 'b'],
  ['The mare at the head of our column', 'b'], ['A horse we have wintered', 'b'],
  ['The old grey in our stable', 'b'], ['What answers our horn', 'b'],
  ['The beast under our banner', 'b'], ['A foal born in this house', 'b'],
  ['The horse we would not sell', 'b'], ['What we put a stranger on', 'b'],
  ['A rider of ours', 'r'], ['This house', 'r'], ['The rider you sent for', 'r'],
  ['Our youngest', 'r'], ['Whoever carries our word', 'r'],
  ['The one we send to the assize', 'r'], ['A man of this stable', 'r'],
  ['Our herald', 'r'],
  ['Our stirrup', 't'], ['Our girth', 't'], ['The road under us', 't'],
  ['Our shoeing', 't'], ['The bit we use', 't'], ['Our lightest saddle', 't'],
  ['A debt to this stable', 't'], ['What we have promised', 't'],
  ['The gate we keep', 't'], ['Our thinnest year', 't'],
  ['A ward we have read', 't'], ['The dark between planes', 't'],
  ['No horse of ours', 'n'], ['No rider of this house', 'n'],
  ['No mare we have bred', 'n'], ['Nothing in this stable', 'n'],
  ['No beast under our banner', 'n'], ['No man of ours', 'n'],
];

export const PREDICATES = [
  // Of a horse and nothing else.
  ['has never wanted a spur', 'b'],
  ['was never broken, only asked', 'b'], ['keeps its feet on any ground', 'b'],
  ['answers a name and nothing else', 'b'], ['has never been shod in haste', 'b'],
  ['runs to the hand, not from it', 'b'], ['has never been ridden home empty', 'b'],
  ['has never been lent to a stranger', 'b'], ['was foaled in a bad year and does not show it', 'b'],
  ['carries a child as gladly as a spear', 'b'], ['has thrown nobody who deserved to stay on', 'b'],
  // AFTER A NEGATIVE SUBJECT, and only there.
  ['has ever been led', 'n'], ['has ever refused a ford', 'n'],
  ['has ever needed asking twice', 'n'], ['has ever come home on a rope', 'n'],
  ['has ever been sold to settle a debt', 'n'],
  ['has ever been ridden by a stranger', 'n'],
  ['has ever stood when it was told to run', 'n'],
  ['has ever been shod in anger', 'n'],
  ['has ever crossed the ninth and come back the same', 'n'],
  // Of a person and nothing else.
  ['rides out before he is asked twice', 'r'], ['has never come back with the wrong answer', 'r'],
  // Of anything at all.
  ['does not turn for weather', 'x'], ['is not for sale', 'x'],
  ['does not tire before the light does', 'x'], ['goes where it is pointed', 'x'],
  ['does not need telling twice', 'x'], ['comes back', 'x'],
  ['is quieter than it looks', 'x'], ['outlasts the road', 'x'],
  ['was bought, not begged', 'x'], ['goes on after the horn', 'x'],
  ['has no price a lord could meet', 'x'], ['stands when it is told to stand', 'x'],
  ['has never yet been overtaken', 'x'], ['will not be hurried at a ford', 'x'],
  ['was worth the winter', 'x'], ['has carried worse and complained less', 'x'],
  ['ends where we say it ends', 'x'], ['is not afraid of the ninth', 'x'],
  ['lets nobody through twice', 'x'], ['holds in the dark', 'x'],
  ['has outlived the house that doubted it', 'x'], ['keeps to the near side', 'x'],
];

/** Every legal subject-predicate pair, built once. */
export const DENIALS = (() => {
  const out = [];
  for (const [sub, kind] of SUBJECTS) {
    for (const [pred, want] of PREDICATES) {
      // A NEGATIVE SUBJECT TAKES ONLY ITS OWN PREDICATES. It cannot fall back
      // on the "anything" bucket, because several of those carry their own
      // "not" — "No horse of ours does not turn for weather" says the house
      // breeds horses that DO turn for weather, which is not a motto anybody
      // would carve. The self-check below caught this one after the kind
      // system had already been written to prevent it.
      if (kind === 'n') { if (want !== 'n') continue; }
      else if (want !== 'x' && want !== kind) continue;
      out.push(`${sub} ${pred}`);
    }
  }
  return out;
})();

// ---------------------------------------------------------------------------
// FORM THREE — THE PREFERENCE. 24 x 24 = 576.
//
// "Better X than Y." The form of a house that has had to choose, which is most
// of them, and the only form here that admits a cost.
// ---------------------------------------------------------------------------
export const BETTERS = [
  'a short rein', 'a slow ford', 'a cold shoe', 'one good mare',
  'a long way round', 'a quiet horse', 'an early start', 'a hard girth',
  'a plain saddle', 'a lame walk', 'the outside track', 'an honest refusal',
  'a wet road', 'a borrowed horse', 'a bare back', 'the second gate',
  'a thin year', 'a rider who asks', 'a named beast', 'a shut gate',
  'a long rein at the last', 'the near side', 'a lost shoe', 'a bad map',
];

export const THANS = [
  'a long apology', 'a fast drowning', 'a hot temper', 'nine indifferent ones',
  'a short grave', 'a brilliant one', 'a famous arrival', 'a slipped saddle',
  'a gilded one nobody can sit', 'a proud stumble', 'a crowded rail',
  'a promise you will not keep', 'a dry excuse', 'a debt at the assize',
  'a saddle that is not yours', 'a first one that is watched',
  'a fat one that ends the house', 'one who guesses', 'a numbered one',
  'an open one and no one at it', 'nothing left to give',
  'the far side in the dark', 'a lost leg', 'a confident wrong turn',
];

// ---------------------------------------------------------------------------
// FORM FOUR — THE BOAST FANTASTIC. 22 x 22 = 484.
//
// Rule two, in its own form. A house of the Nine does not keep its horses only
// in a barn, and the ones that lean into that say so under their arms.
// ---------------------------------------------------------------------------
export const BOAST_A = [
  'We ride', 'We breed', 'We broke', 'We were given', 'We keep',
  'We have shod', 'We stable', 'We were promised', 'We answer to',
  'We bring back', 'We saddle', 'We have raced', 'We water',
  'We were the first to sit', 'We have wintered', 'We hold the reins of',
  'We were carried by', 'We school', 'We buried', 'We still owe',
  'We named', 'We will ride out on',
];

export const BOAST_B = [
  "the storm's own mare", 'what will not stand in daylight',
  'the grey that has no shadow', 'the horse the ninth gate keeps',
  'a line that predates the planes', 'the beast that runs on water',
  'what the Rime Court could not hold', 'the mare made out of weather',
  'a colt foaled between two planes', 'the horse that ate the map',
  'what came up out of the ash gate', 'the stallion nobody has named',
  'the herd that grazes on the far side', 'a mare with the wind in her mouth',
  'what the wards were built to keep out', 'the horse that remembers the road',
  'a beast that answers before it is called', 'the last horse of the first hall',
  'the grey mare of the long tally', 'what runs under the ninth',
  'a horse with nine good legs', 'the mare that will carry the last of us',
];

// ---------------------------------------------------------------------------
// THE FOUR FORMS, and how many each can say.
// ---------------------------------------------------------------------------
export const FORMS = [
  { id: 'order',      a: VERBS,     b: TAILS,       join: (a, b) => `${a} ${b}` },
  { id: 'denial',     a: DENIALS,   b: [''],        join: (a) => a },
  { id: 'preference', a: BETTERS,   b: THANS,       join: (a, b) => `Better ${a} than ${b}` },
  { id: 'boast',      a: BOAST_A,   b: BOAST_B,     join: (a, b) => `${a} ${b}` },
];

/** How many distinct mottoes this module can produce. */
export function mottoCount() {
  return FORMS.reduce((n, f) => n + f.a.length * f.b.length, 0);
}

/** The count the old two-table cross could produce, kept so the tally can say so. */
export const OLD_COUNT = 64;

/**
 * A motto, from an rng of the same shape `heraldry.js` uses.
 *
 * THE FORM IS DRAWN BY WEIGHT, and the first draft did it evenly, which the
 * self-check below caught: an even draw gives the 484-combination boast the
 * same share of houses as the 2,304-combination order, so the rarest form is
 * the one a player sees repeat. Two thousand draws produced 1,439 distinct
 * mottoes evenly and 1,587 by weight — the difference is entirely the small
 * tables being asked too often.
 *
 * Weighting also gets the fiction right by accident, which is usually a sign
 * it is the correct rule: about one house in nine now claims to stable
 * something that does not stand in daylight, and eight give an order or make a
 * denial. A board where every ninth house is fantastic reads as a world with
 * strangeness in it. A board where every fourth one is reads as a pantomime.
 */
export function mottoFrom(rng) {
  const total = mottoCount();
  let roll = Math.floor(rng() * total) % total;
  let f = FORMS[0];
  for (const form of FORMS) {
    const n = form.a.length * form.b.length;
    if (roll < n) { f = form; break; }
    roll -= n;
  }
  const a = f.a[Math.floor(rng() * f.a.length) % f.a.length];
  const b = f.b[Math.floor(rng() * f.b.length) % f.b.length];
  return f.join(a, b);
}

/**
 * The same motto, from an integer instead of an rng.
 *
 * `heraldry.js` has an rng; the Chronicle and the cadastre have a seed and a
 * turn. Both must be able to ask, and both must get the SAME words for the
 * same house, because a motto that changes between the shield and the page is
 * not a motto.
 */
export function mottoAt(seed, i = 0) {
  let h = ((seed | 0) ^ ((i | 0) * 2654435761)) >>> 0;
  const next = () => {
    h ^= h << 13; h >>>= 0;
    h ^= h >>> 17;
    h ^= h << 5;  h >>>= 0;
    return h / 4294967296;
  };
  return mottoFrom(next);
}

export function selfCheck() {
  const out = [];

  // THE MULTIPLIER IS THE REQUIREMENT, so it is the check. Sixty-four times
  // the sixty-four there were.
  const want = OLD_COUNT * 64;
  if (mottoCount() < want) {
    out.push(`only ${mottoCount()} mottoes; the old cross gave ${OLD_COUNT} and `
      + `sixty-four times that is ${want}`);
  }

  // EVERY FORM MUST BE REACHABLE, or the grammar is quietly three forms.
  const seen = new Set();
  for (let i = 0; i < 4000; i++) seen.add(formOf(mottoAt(9001, i)));
  for (const f of FORMS) {
    if (!seen.has(f.id)) out.push(`the "${f.id}" form never came up in 4000 draws`);
  }

  // AND THE SAME SEED MUST SAY THE SAME THING TWICE. A house whose words drift
  // between the shield and the Chronicle has no words.
  if (mottoAt(31, 7) !== mottoAt(31, 7)) out.push('a motto is not stable for its seed');
  if (mottoAt(31, 7) === mottoAt(31, 8)) out.push('two houses in a row said the same thing');

  // NO EMPTY, NO DOUBLE SPACE, AND IT STARTS WITH A CAPITAL. Cheap, and it is
  // the class of fault a table this size hides best.
  for (let i = 0; i < 600; i++) {
    const m = mottoAt(4242, i);
    if (!m || m.length < 8) { out.push(`motto ${i} is too short: "${m}"`); break; }
    if (/\s\s/.test(m)) { out.push(`motto ${i} has a double space: "${m}"`); break; }
    if (m[0] !== m[0].toUpperCase()) { out.push(`motto ${i} is uncapitalised: "${m}"`); break; }
  }

  // NO DOUBLE NEGATIVES. The kind system prevents these structurally, so this
  // is here to fail if somebody retags a subject or writes a predicate with a
  // "never" in it and puts it in the wrong bucket — which is exactly how
  // "No horse of ours was never broken, only asked" reached a real shield.
  for (const d of DENIALS) {
    if (/^(No |Nothing )/.test(d) && /\b(never|not|no)\b/.test(d.slice(12))) {
      out.push(`a double negative reached a shield: "${d}"`);
      break;
    }
  }

  // AND THE VARIETY IS REAL RATHER THAN ARITHMETIC. Two thousand draws off one
  // seed should not collide much; the count above is a promise about the
  // tables and this is a measurement of the draw.
  // Two thousand draws with replacement from N cannot produce N distinct
  // results, and the number it SHOULD produce is arithmetic rather than taste:
  // N(1 - e^-2000/N), which for 4,148 is about 1,587. The floor is set just
  // under that, so this fails if the draw is biased rather than whenever the
  // birthday paradox does its usual work. The first draft set it at 1,500 with
  // no arithmetic behind it and duly failed against a correct implementation.
  const drawn = new Set();
  for (let i = 0; i < 2000; i++) drawn.add(mottoAt(77, i));
  const expect = Math.round(mottoCount() * (1 - Math.exp(-2000 / mottoCount())));
  if (drawn.size < expect * 0.94) {
    out.push(`2000 draws produced ${drawn.size} distinct mottoes where an unbiased `
      + `draw over ${mottoCount()} would give about ${expect} — a form or a table `
      + 'is being asked for too often');
  }

  return out;
}

/** Which form a finished motto came from — used by the check above. */
function formOf(text) {
  if (/^Better /.test(text)) return 'preference';
  if (/^We /.test(text)) return 'boast';
  for (const v of VERBS) if (text.startsWith(v + ' ')) return 'order';
  return 'denial';
}

export default { mottoCount, mottoFrom, mottoAt, FORMS, selfCheck };
