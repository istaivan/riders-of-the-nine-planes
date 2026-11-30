// ============================================================================
// GENDER — v10.97: one fact decides a person's sex, and everything reads it.
//
// Douglas, 2026-10-17: "CAdota Ashnothsdaughter should be a female yet the
// hovertip says no men under HIM yet. lets fully get female ranks and such
// everywhere in the game consistently. like (Baroness instead of Baron) and
// (Marchess and Marquess and Marchioness a little variation) etc" — "can we
// make sure that female portraits go to female individuals in the game".
//
// Measured cause (before this module): a person's NAME and their FACE each
// rolled their own sex. `folkName` called the name forge with no sex, so the
// forge flipped its own coin for son-or-daughter; `faces.rollLook` read the
// roster blurb or flipped a different coin; and the hover text said "him"
// for everybody. Cadota got a daughter's name, an unrelated face, and "him".
//
// Now:
//   * `sexOf(who)` reads the one stored fact, `who.sex` ('m' | 'f'), and only
//     when that is absent falls back — in order — to the face already rolled,
//     a ruler's set, then what the NAME unambiguously says (a daughter is a
//     woman). It returns null when nothing knows; it never guesses.
//   * `settleSex(who, h)` decides it ONCE for a new person (or adopts what an
//     old save's name/face already said) and writes `who.sex`, so the name
//     forge, the face, the pronouns and the titles all read the same answer.
//   * `pron(who)` gives the pronoun set; `styled(m, f, who)` picks a title's
//     form; `marchVariant` gives the Marquess's lady her local style.
//
// The sex is binary here because the name forge, the faces and the title
// tables are: 'm' and 'f'. A ruler's 'n' set is an OFFICE, not a sex (the
// Registrar, the Elder): those take "they" until a person behind them is known.
// ============================================================================

import { DEUT_F, DEUT_M, DEUT_N } from './onomasty.js';

/** Endings that make a name a woman's or a man's, longest first, so "ine" is read before "e". */
const ENDINGS = (() => {
  const rows = [];
  for (const t of DEUT_F) rows.push({ end: t.toLowerCase(), sex: 'f' });
  for (const t of DEUT_M) rows.push({ end: t.toLowerCase(), sex: 'm' });
  for (const t of DEUT_N) rows.push({ end: t.toLowerCase(), sex: null });   // neutral themes decide nothing
  rows.sort((a, b) => b.end.length - a.end.length);
  return rows;
})();

/**
 * What a full name says about sex, or null when it does not say.
 * The byname is the strongest evidence (…sdaughter, verch … ; …son, Fitz…,
 * ap …); otherwise the given name's second theme from the name forge. A tie at
 * the longest ending (a theme that is both, or neutral) decides nothing.
 */
export function nameSex(fullName) {
  const s = String(fullName || '').trim();
  if (!s) return null;
  if (/sdaughter\b|\bverch\s/i.test(s)) return 'f';
  if (/\w+son\b|\bFitz[A-Z]|\bap\s[A-Z]/.test(s)) return 'm';
  const given = s.split(/[\s,]+/)[0].toLowerCase();
  let best = null;
  for (const row of ENDINGS) {
    if (given.length <= row.end.length || !given.endsWith(row.end)) continue;
    if (!best) { best = row; continue; }
    if (row.end.length < best.end.length) break;             // only ties at the longest length matter
    if (row.sex !== best.sex) return null;                    // the same ending says two things: undecided
  }
  return best ? best.sex : null;
}

/** The one fact, read: 'm', 'f', or null when nothing about this person knows. */
export function sexOf(who) {
  if (!who) return null;
  if (who.sex === 'm' || who.sex === 'f') return who.sex;
  if (who.look && (who.look.sex === 'm' || who.look.sex === 'f')) return who.look.sex;
  const ruler = who.ruler || (who.faction && who.faction.ruler);
  if (ruler && (ruler.set === 'm' || ruler.set === 'f')) return ruler.set;
  if (who.set === 'm' || who.set === 'f') return who.set;
  return nameSex(who.given || who.personal || null);
}

/**
 * Decide a person's sex once and store it on `who.sex`. Whatever the person
 * already says (an old save's face or name) is adopted; otherwise the hash
 * decides, an even split. Returns the sex.
 */
export function settleSex(who, h) {
  if (!who) return null;
  const known = sexOf(who);
  who.sex = known || ((((h | 0) >>> 3) & 1) ? 'f' : 'm');
  return who.sex;
}

/** The pronoun set for a person; "they" when nothing knows. */
export function pron(who) {
  const s = sexOf(who);
  if (s === 'f') return { he: 'she', him: 'her', his: 'her', hers: 'hers', himself: 'herself', He: 'She', His: 'Her', man: 'woman', men: 'women', son: 'daughter', sir: 'dame', Sir: 'Dame', lord: 'lady', Lord: 'Lady' };
  if (s === 'm') return { he: 'he', him: 'him', his: 'his', hers: 'his', himself: 'himself', He: 'He', His: 'His', man: 'man', men: 'men', son: 'son', sir: 'sir', Sir: 'Sir', lord: 'lord', Lord: 'Lord' };
  return { he: 'they', him: 'them', his: 'their', hers: 'theirs', himself: 'themself', He: 'They', His: 'Their', man: 'person', men: 'people', son: 'child', sir: 'sir', Sir: 'Sir', lord: 'lord', Lord: 'Lord' };
}

/**
 * v11.03 — the pronouns for a person a line names. A person whose sex nobody
 * has settled yet is settled HERE, by the same settleSex the name forge and
 * the face use (hashed on the person's id or name, so it is the same answer
 * whoever asks first). So a line never reads "they has", and never disagrees
 * with the face drawn later. A lord whose office is neutral (ruler.set 'n')
 * is not a person to settle: that house reads they.
 */
export function pronOf(who) {
  if (who && typeof who === 'object' && !sexOf(who) && !(who.ruler || (who.faction && who.faction.ruler))) {
    const key = String(who.id || who.name || who.given || '');
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
    settleSex(who, h);
  }
  return pron(who);
}

/** A title's form for this person: the woman's style when she is one, else the man's. */
export function styled(male, female, who) {
  return sexOf(who) === 'f' ? (female || male) : male;
}

/**
 * The Marquess's lady, with a little variation as Douglas asked
 * ("Marchess and Marquess and Marchioness a little variation"): the English
 * Marchioness most often, the French Marquise, the Italian Marchesa, and the
 * plain old Marchess — chosen by the house (stable, so a house keeps one).
 */
export const MARCH_LADY = ['Marchioness', 'Marchioness', 'Marquise', 'Marchesa', 'Marchess'];
export function marchVariant(key) {
  let h = 2166136261;
  const s = String(key || '');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return MARCH_LADY[h % MARCH_LADY.length];
}

/**
 * A feminine form for a man's style that a table did not pair: Baron →
 * Baroness, Count → Countess, Duke → Duchess, Lord → Lady, and so on. Words
 * the table does not know are returned as they are (an Archon is an Archon).
 */
const FEMININE = [
  [/\bMarquess\b|\bMarquis\b/g, null],   // handled by marchVariant
  [/\bEmperor\b/g, 'Empress'], [/\bKing\b/g, 'Queen'], [/\bPrince\b/g, 'Princess'],
  [/\bArchduke\b/g, 'Archduchess'], [/\bGrand Duke\b/g, 'Grand Duchess'], [/\bDuke\b/g, 'Duchess'],
  [/\bEarl\b/g, 'Countess'], [/\bCount\b/g, 'Countess'], [/\bViscount\b/g, 'Viscountess'],
  [/\bBaron\b/g, 'Baroness'], [/\bMargrave\b/g, 'Margravine'], [/\bLandgrave\b/g, 'Landgravine'],
  [/\bGraf\b/g, 'Gräfin'], [/\bLord\b/g, 'Lady'], [/\bSir\b/g, 'Dame'], [/\bSire\b/g, 'Dame'],
  [/\bMaster\b/g, 'Mistress'], [/\bGrandmaster\b/g, 'Grandmistress'], [/\bJarl\b/g, 'Jarlkona'],
  [/\bKhan\b/g, 'Khatun'], [/\bRaja\b/g, 'Rani'], [/\bMaharaja\b/g, 'Maharani'], [/\bEmir\b/g, 'Emira'],
  [/\bTsar\b/g, 'Tsaritsa'], [/\bKnyaz\b/g, 'Knyaginya'], [/\bBoyar\b/g, 'Boyarina'],
];
export function feminize(style, key) {
  let s = String(style || '');
  s = s.replace(/\bMarquess\b|\bMarquis\b/g, () => marchVariant(key));
  for (const [re, f] of FEMININE) if (f) s = s.replace(re, f);
  return s;
}

/** A style for this person: their table's woman's form if paired, else feminized, for a woman. */
export function styleFor(male, female, who, key) {
  if (sexOf(who) !== 'f') return male;
  if (female && female !== male) return female;
  return feminize(male, key);
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  if (nameSex('Cadota Ashnothsdaughter') !== 'f') problems.push('a daughter was not read as a woman');
  if (nameSex('Wat FitzHallam') !== 'm') problems.push('a FitzX was not read as a man');
  if (nameSex('Ivo Ashnothson') !== 'm') problems.push('a son was not read as a man');
  if (nameSex('Brannagh verch Doryn') !== 'f') problems.push('verch was not read as a woman');
  if (nameSex('') !== null) problems.push('an empty name was given a sex');
  const c = { given: 'Cadota Ashnothsdaughter' };
  if (settleSex(c, 0) !== 'f' || c.sex !== 'f') problems.push('settleSex did not adopt the name');
  if (pron(c).him !== 'her' || pron({ sex: 'm' }).his !== 'his' || pron({}).he !== 'they') problems.push('pronouns are wrong');
  if (styleFor('Baron of', 'Baroness of', { sex: 'f' }) !== 'Baroness of') problems.push('a baroness was styled baron');
  if (styleFor('Baron of', 'Baroness of', { sex: 'm' }) !== 'Baron of') problems.push('a baron was styled baroness');
  if (feminize('Duke') !== 'Duchess' || feminize('Lord of the March') !== 'Lady of the March') problems.push('feminize missed');
  if (!MARCH_LADY.includes(feminize('Marquess', 'House X'))) problems.push('the marquess had no lady');
  if (styleFor('Archon of', 'Archon of', { sex: 'f' }) !== 'Archon of') problems.push('an archon was changed');
  if (sexOf({ sex: 'f', look: { sex: 'm' } }) !== 'f') problems.push('the stored fact did not win');
  return problems;
}
