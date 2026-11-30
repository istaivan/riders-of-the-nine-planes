#!/usr/bin/env node
// ============================================================================
// gen_jest_extra.mjs — the TENTH-FOLD of the SECOND BESTIARY (v6.40)
//
// Emits live/src/jest_extra.js: JEST_BEASTS_EXTRA, a ~10x expansion of the
// four hand-authored veins (assay / march / folio / zine) in the same
// surreal bureaucratic voice ("the Tithe That Walks"), merged into
// JEST_BEASTS at beasts.js load. DELVE stays where it is.
//
// The rules that keep it safe:
//
//   1. STATS ARE CLONED, NOT INVENTED — each new beast copies its
//      hp/atk/xp/essence from an existing beast of the SAME vein.
//   2. GLYPHS ARE UNIQUE across every roster (founding, tenth-fold, jest).
//   3. glyphOnly: true on every entry — the second bestiary's own
//      self-check demands it, and it means no art is ever requested.
//   4. Quirks come from the vein's existing vocabulary (drain, pull,
//      explode, hostile, stealcoin, stealfood, healhit, eatwall).
//
// Run:  node tools/gen_jest_extra.mjs
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const OUT = path.join(ROOT, 'live', 'src', 'jest_extra.js');
const { JEST_BEASTS, BEAST_VEINS } = await import(
  pathToFileURL(path.join(ROOT, 'live', 'src', 'beasts.js')).href
);

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

// ---------------------------------------------------------------------------
// Voice banks per vein. Three patterns, the house's own:
//   A  "the Subject That Verbs"      (the Tithe That Walks)
//   B  "the Adjective Noun"          (the Helpful Filing)
//   C  "the Compound"                (the Sack-Thief)
// ---------------------------------------------------------------------------
const VEINS = {
  assay: {
    arcana: ['aether', 'aether', 'umbra', 'verdure'],
    subjects: ['the Filing', 'the Stamp', 'the Receipt', 'the Margin', 'the Index', 'the Register', 'the Claim', 'the Ticket', 'the Roster', 'the Warrant', 'the Invoice', 'the Ledger', 'the Form', 'the Docket', 'the Errand', 'the Brief', 'the Seal', 'the Counter', 'the Tally', 'the Codicil', 'the Endorsement', 'the Petition', 'the Exemption', 'the Notation', 'the Amendment', 'the Affidavit', 'the Requisition', 'the Remittance', 'the Subpoena', 'the Retention'],
    verbs: ['Walks', 'Screams', 'Bites', 'Files', 'Collects', 'Waits', 'Remembers', 'Unwrites', 'Drinks', 'Hunts', 'Taxes', 'Appends', 'Audits', 'Returns', 'Overstamps', 'Deducts', 'Reviews', 'Submits', 'Demurs', 'Arrives', 'Itemises', 'Cross-references', 'Charges', 'Refunds', 'Endorses', 'Protests', 'Lapses', 'Vouches', 'Stamps Twice', 'Awaits Signature'],
    adjectives: ['Helpful', 'Overdue', 'Unfiled', 'Mislaid', 'Erased', 'Sealed', 'Duplicated', 'Rejected', 'Pending', 'Notarised', 'Annexed', 'Codicilled', 'Underwritten', 'Expired', 'Reissued', 'Amended'],
    nouns: ['Filing', 'Receipt', 'Margin', 'Claim', 'Ticket', 'Ledger', 'Form', 'Docket', 'Brief', 'Tally', 'Codicil', 'Endorsement', 'Petition', 'Notation', 'Amendment', 'Affidavit'],
    compounds: ['Stamp-Thief', 'Seal-Smuggler', 'Margin-Moth', 'Ticket-Eater', 'Form-Devourer', 'Docket-Grub', "Clerk's-Bane", 'Index-Worm', 'Register-Leech', 'Counter-Feeder', 'Tally-Urchin', 'Ledger-Hound'],
  },
  march: {
    arcana: ['verdure', 'verdure', 'aether', 'umbra'],
    subjects: ['the March', 'the Road', 'the Bridge', 'the Gate', 'the Wall', 'the Ditch', 'the Ford', 'the Hill', 'the Crossroads', 'the Milestone', 'the Toll', 'the Wagon', 'the Banner', 'the Horn', 'the Watch', 'the Camp', 'the Column', 'the Forage', 'the Rear', 'the Picket', 'the Breastwork', 'the Corvée', 'the Mustering', 'the Billet', 'the Parade', 'the Saddle', 'the Bridle', 'the Spur', 'the Stirrup', 'the Harness'],
    verbs: ['Marches', 'Waits', 'Collects', 'Hunts', 'Eats', 'Remembers', 'Bars', 'Crosses', 'Follows', 'Halts', 'Rallies', 'Flees', 'Forages', 'Guards', 'Sings', 'Folds', 'Unfolds', 'Borrows', 'Assembles', 'Disbands', 'Drills', 'Stands Watch', 'Relays', 'Returns', 'Overruns', 'Digs In', 'Retreats', 'Advances', 'Bivouacs', 'Misses the Muster'],
    adjectives: ['Deserted', 'Bivouacked', 'Mustered', 'Overrun', 'Billeted', 'Relayed', 'Foraging', 'Entrenched', 'Standing', 'Retreating', 'Paraded', 'Disbanded', 'Picketed', 'Reinforced', 'Detached', 'Marooned'],
    nouns: ['March', 'Road', 'Bridge', 'Gate', 'Wall', 'Ditch', 'Ford', 'Watch', 'Camp', 'Column', 'Picket', 'Corvée', 'Muster', 'Billet', 'Parade', 'Saddle'],
    compounds: ['Sack-Thief', 'Horse-Thief', 'Bridge-Toll', 'Gate-Crow', 'Ford-Biter', 'Milestone-Moth', 'Banner-Mite', 'Horn-Worm', 'Camp-Follower', 'Column-Grub', 'Bridle-Snake', 'Spur-Rat'],
  },
  folio: {
    arcana: ['aether', 'aether', 'verdure', 'umbra'],
    subjects: ['the Page', 'the Chapter', 'the Footnote', 'the Margin', 'the Preface', 'the Index', 'the Parcel', 'the Volume', 'the Copy', 'the Proof', 'the Blot', 'the Ink', 'the Leaf', 'the Cover', 'the Spine', 'the Edition', 'the Plate', 'the Appendix', 'the Colophon', 'the Flyleaf', 'the Running Head', 'the Catchword', 'the Folio', 'the Quarto', 'the Codex', 'the Scroll', 'the Sheet', 'the Leaf', 'the Half-Title', 'the Erratum'],
    verbs: ['Reads', 'Writes', 'Unwrites', 'Returns', 'Blots', 'Copies', 'Binds', 'Unbinds', 'Paginates', 'Skips', 'Cites', 'Misplaces', 'Recalls', 'Amends', 'Repaginates', 'Footnotes', 'Marks', 'Dog-Ears', 'Tabs', 'Indexes', 'Collates', 'Interleaves', 'Quotes', 'Paraphrases', 'Cross-References', 'Reprints', 'Bowdlerises', 'Expurgates', 'Marginalia', 'Falls Open'],
    adjectives: ['Unbound', 'Unpaginated', 'Marginal', 'Misquoted', 'Interleaved', 'Bowdlerised', 'Catchworded', 'Uncut', 'Annotated', 'Interpolated', 'Cancelled', 'Grangerised', 'Deckle-Edged', 'Unread', 'Tattered', 'Signed'],
    nouns: ['Page', 'Chapter', 'Footnote', 'Margin', 'Preface', 'Index', 'Parcel', 'Volume', 'Copy', 'Proof', 'Blot', 'Leaf', 'Cover', 'Spine', 'Edition', 'Plate'],
    compounds: ['Page-Moth', 'Ink-Leech', 'Blot-Worm', 'Leaf-Grub', 'Spine-Eater', 'Margin-Crow', 'Index-Beetle', 'Colophon-Spider', 'Flyleaf-Mite', 'Catchword-Rat', 'Folio-Urchin', 'Codex-Hound'],
  },
  zine: {
    arcana: ['aether', 'ember', 'aether', 'umbra'],
    subjects: ['the Typo', 'the Errata', 'the Deadline', 'the Lettercol', 'the Mailing', 'the Print', 'the Fold', 'the Staple', 'the Column', 'the Header', 'the Footer', 'the Panel', 'the Bubble', 'the Font', 'the Kerning', 'the Layout', 'the Overlay', 'the Register', 'the Press', 'the Run', 'the Plate', 'the Cut', 'the Bleed', 'the Trim', 'the Masthead', 'the Byline', 'the Pull Quote', 'the Sidebar', 'the Insert', 'the Subscription'],
    verbs: ['Screams', 'Types', 'Prints', 'Folds', 'Staples', 'Runs', 'Bleeds', 'Trims', 'Offsets', 'Duplicates', 'Misprints', 'Returns', 'Cuts', 'Pastes', 'Distributes', 'Subscribes', 'Expires', 'Renews', 'Advertises', 'Classifieds', 'Solicits', 'Rejects', 'Accepts', 'Rushes', 'Collates', 'Stacks', 'Folds Twice', 'Binds', 'Overprints', 'Waits for Copy'],
    adjectives: ['Uncut', 'Overrun', 'Misprinted', 'Solicited', 'Unsolicited', 'Expired', 'Classified', 'Bleeding', 'Cropped', 'Rushed', 'Off-Register', 'Mimeographed', 'Stapled', 'Dog-Eared', 'Runaway', 'Kerned Wrong'],
    nouns: ['Typo', 'Erratum', 'Deadline', 'Lettercol', 'Mailing', 'Print', 'Fold', 'Staple', 'Column', 'Header', 'Footer', 'Panel', 'Bubble', 'Layout', 'Overlay', 'Insert'],
    compounds: ['Typo-Grub', 'Staple-Worm', 'Bleed-Moth', 'Fold-Rat', 'Margin-Beetle', 'Masthead-Crow', 'Byline-Mite', 'Press-Leech', 'Run-Hound', 'Plate-Urchin', 'Insert-Slug', 'Column-Feeder'],
  },
};

const QUIRK_POOL = ['drain', 'pull', 'explode', 'hostile', 'stealcoin', 'stealfood', 'healhit', 'eatwall'];

// ---------------------------------------------------------------------------
// Stat ladders per vein — cloned from the vein's own beasts.
// ---------------------------------------------------------------------------
function ladderFor(vein) {
  const tuples = Object.values(JEST_BEASTS)
    .filter((e) => e.vein === vein)
    .map((e) => [e.hp | 0, e.atk | 0, e.xp | 0, e.essence | 0])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const seen = new Set();
  const uniq = [];
  for (const t of tuples) {
    const k = t.join(',');
    if (!seen.has(k)) { seen.add(k); uniq.push(t); }
  }
  return uniq.length ? uniq : [[12, 5, 8, 3]];
}

// ---------------------------------------------------------------------------
// Glyph bank — every glyph no roster uses, from registers the house already
// leans on. Deduped against the whole bestiary at emit time.
// ---------------------------------------------------------------------------
function glyphBank() {
  const used = new Set(Object.values(JEST_BEASTS).map((e) => e.glyph));
  const ranges = [
    [0x0100, 0x024F], [0x0250, 0x02AF], [0x02B0, 0x02FF], [0x0370, 0x03FF],
    [0x1F00, 0x1FFF], [0x0400, 0x04FF], [0x0500, 0x052F], [0x2C80, 0x2CFF],
    [0x0590, 0x05FF], [0x2190, 0x21FF], [0x2200, 0x22FF], [0x2300, 0x23FF],
    [0x2400, 0x243F], [0x2500, 0x257F], [0x2580, 0x259F], [0x25A0, 0x25FF],
    [0x2600, 0x26FF], [0x2700, 0x27BF], [0x2900, 0x297F], [0x2B00, 0x2BFF],
    [0x3000, 0x303F],
  ];
  const bank = [];
  for (const [a, b] of ranges) {
    for (let c = a; c <= b; c++) {
      const ch = String.fromCodePoint(c);
      if (used.has(ch)) continue;
      if (ch.trim() === '') continue;
      bank.push(ch);
    }
  }
  return bank;
}

// ---------------------------------------------------------------------------
// Build.
// ---------------------------------------------------------------------------
const banks = glyphBank();
const extra = {};
const usedNames = new Set(Object.values(JEST_BEASTS).map((e) => e.name));
const usedIds = new Set(Object.keys(JEST_BEASTS));
const usedGlyphs = new Set(Object.values(JEST_BEASTS).map((e) => e.glyph));
let gi = 0;

for (const vein of BEAST_VEINS) {
  if (!VEINS[vein]) continue;
  const v = VEINS[vein];
  const ladder = ladderFor(vein);
  const current = Object.values(JEST_BEASTS).filter((e) => e.vein === vein).length;
  const target = Math.max(40, current * 9); // to 10x
  const rng = lcg(hashStr(vein + '::jest'));
  const candidates = [];
  // Pattern A: "the Subject That Verbs"
  for (const s of v.subjects) {
    for (const vb of v.verbs) {
      candidates.push(`${s} That ${vb}`);
    }
  }
  // Pattern B: "the Adjective Noun"
  for (const a of v.adjectives) {
    for (const n of v.nouns) {
      candidates.push(`the ${a} ${n}`);
    }
  }
  // Pattern C: compounds
  for (const c of v.compounds) {
    candidates.push(`the ${c}`);
  }
  let ti = 0;
  let made = 0;
  for (const name of candidates) {
    if (made >= target) break;
    if (usedNames.has(name)) continue;
    if (gi >= banks.length) break;
    const id = name.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^the/, '');
    if (usedIds.has(id)) continue;
    const glyph = banks[gi++];
    if (usedGlyphs.has(glyph)) continue;
    usedGlyphs.add(glyph);
    const tier = ladder[ti++ % ladder.length];
    const arc = v.arcana[hashStr(id) % v.arcana.length];
    const quirk = QUIRK_POOL[hashStr(id + '::q') % QUIRK_POOL.length];
    const e = {
      name,
      glyph,
      color: ['#c9a86a', '#9fb0c0', '#8a6a4a', '#a8b8ff', '#e8c268'][hashStr(id) % 5],
      hp: tier[0],
      atk: tier[1],
      xp: tier[2],
      essence: tier[3],
      arcana: arc,
      glyphOnly: true,
      quirk,
      vein,
    };
    const r = lcg(hashStr(id + '::tags'));
    if (r() < 0.06) e.ranged = true;
    if (r() < 0.08) e.swarm = true;
    if (r() < 0.04) e.rooted = true;
    if (r() < 0.08) e.conductive = true;
    extra[id] = e;
    usedNames.add(name);
    usedIds.add(id);
    made++;
  }
  console.log(`  ${vein}: ${current} -> ${current + made}`);
}

// ---------------------------------------------------------------------------
// Emit.
// ---------------------------------------------------------------------------
const lines = [];
lines.push('// GENERATED by tools/gen_jest_extra.mjs — the v6.40 TENTH-FOLD of the');
lines.push('// second bestiary. Do not edit by hand. Re-run the generator to rebuild.');
lines.push('// Every beast clones its stats from an existing beast of the same vein;');
lines.push('// glyphs are unique across every roster; glyphOnly by decree.');
lines.push('');
lines.push('export const JEST_BEASTS_EXTRA = {');
for (const [id, e] of Object.entries(extra)) {
  const flags = [];
  if (e.ranged) flags.push('ranged: true');
  if (e.swarm) flags.push('swarm: true');
  if (e.rooted) flags.push('rooted: true');
  if (e.conductive) flags.push('conductive: true');
  const tail = flags.length ? ', ' + flags.join(', ') : '';
  lines.push(`  ${id}: { name: '${esc(e.name)}', glyph: '${e.glyph}', color: '${e.color}', hp: ${e.hp}, atk: ${e.atk}, xp: ${e.xp}, essence: ${e.essence}, arcana: '${e.arcana}', glyphOnly: true, quirk: '${e.quirk}', vein: '${e.vein}'${tail} },`);
}
lines.push('};');
lines.push('');
lines.push(`export const JEST_EXTRA_COUNTS = { beasts: ${Object.keys(extra).length} };`);

fs.writeFileSync(OUT, lines.join('\n') + '\n');
console.log(`jest_extra.js written: +${Object.keys(extra).length} beasts`);
