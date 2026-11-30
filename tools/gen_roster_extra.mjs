#!/usr/bin/env node
// ============================================================================
// gen_roster_extra.mjs — the TENTH-FOLD BESTIARY (v6.40)
//
// Emits live/src/roster_extra.js: ENEMIES_EXTRA, a ~9x expansion of the
// founding roster (~169 -> ~1690), merged into ENEMIES at data.js load and
// wired into the plane pools there (arcana-matched, stats within each
// plane's existing range).
//
// The rules that keep it safe:
//
//   1. STATS ARE CLONED, NOT INVENTED. Every new beast copies its hp/atk/xp/
//      essence tuple from an EXISTING enemy of the same arcana — the tenth of
//      the bestiary is a tenth of the same bestiary. The apexes (the Lords,
//      hp 70) are not cloned from: new beasts top out well below them.
//
//   2. GLYPHS ARE UNIQUE. The bank is built from glyphs the founding roster
//      does NOT already use, so a player who learned the old alphabet can
//      read the new ecology.
//
//   3. NO ART REQUESTS. New beasts are NOT tagged glyphOnly — they fall back
//      to their glyph via the art manifest (v2.25b), which asks for nothing
//      when no sprite exists, so there are no 404s and a later art pass needs
//      no code change.
//
// Run:  node tools/gen_roster_extra.mjs
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const OUT = path.join(ROOT, 'live', 'src', 'roster_extra.js');
const { ENEMIES } = await import(pathToFileURL(path.join(ROOT, 'live', 'src', 'data.js')).href);

// Deterministic PRNG so the catalog is byte-identical across runs.
function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ---------------------------------------------------------------------------
// Per-arcana flavor banks. Names compose as "<prefix> <noun>" like the
// founding voice ("ash imp", "gloam stalker", "node wisp", "toll-man").
// ---------------------------------------------------------------------------
const FAM = {
  verdure: {
    prefixes: ['fen', 'moss', 'thorn', 'briar', 'reed', 'bark', 'hedge', 'root', 'green', 'marsh', 'sedge', 'bog', 'grove', 'vine', 'fern', 'wych', 'furze', 'dell', 'hollow', 'yew'],
    nouns: ['biter', 'stalker', 'wight', 'lurker', 'crawler', 'maw', 'brute', 'swarm', 'spitter', 'viper', 'boar', 'shrike', 'mantis', 'creeper', 'husk', 'prowler', 'stinger', 'strangler', 'grazelord', 'russet'],
    colors: ['#8fd694', '#6f9e4a', '#5f8f3a', '#a8e05f', '#7aa85a', '#4f7a3a'],
  },
  ember: {
    prefixes: ['ash', 'ember', 'cinder', 'slag', 'kiln', 'forge', 'coal', 'flue', 'vent', 'soot', 'magma', 'scoria', 'bellows', 'furnace', 'brand', 'cinder', 'smoke', 'grate', 'anvil', 'crucible'],
    nouns: ['imp', 'hound', 'wight', 'crawler', 'skulker', 'maw', 'drone', 'spawn', 'thing', 'brute', 'fiend', 'wraith', 'larva', 'horror', 'juggernaut', 'salamander', 'cinderling', 'emberling', 'scorch', 'blaze'],
    colors: ['#ff8a3c', '#ff6a3c', '#ff9d5c', '#e07a3c', '#d9a441', '#ff5a2a'],
  },
  rime: {
    prefixes: ['rime', 'frost', 'ice', 'hoar', 'brine', 'glacier', 'sleet', 'snow', 'hail', 'cold', 'drift', 'shiver', 'frost', 'ice', 'hoar', 'brine', 'glacial', 'winter', 'frost', 'tide'],
    nouns: ['ghast', 'hound', 'shade', 'crawler', 'maw', 'wraith', 'serpent', 'kelpie', 'thing', 'brute', 'fiend', 'spawn', 'sprite', 'golem', 'revenant', 'cob', 'shark', 'mantle', 'walker', 'sough'],
    colors: ['#9fd8ff', '#bfe9ff', '#7fd0c4', '#5fb8cc', '#4f8390', '#cfe8ff'],
  },
  umbra: {
    prefixes: ['gloam', 'dusk', 'shade', 'night', 'wight', 'dark', 'shadow', 'umbral', 'moonless', 'twilight', 'void', 'deep', 'hollow', 'black', 'sable', 'gloaming', 'darkling', 'penumbra', 'eclipse', 'raven'],
    nouns: ['stalker', 'crawler', 'wraith', 'thing', 'mourner', 'husk', 'fiend', 'brute', 'spawn', 'whisper', 'paladin', 'knight', 'wight', 'gargoyle', 'bat', 'owl', 'reaper', 'shade', 'prowler', 'jester'],
    colors: ['#c39bff', '#b39ddb', '#a98fc7', '#8a7ab8', '#7a68a8', '#6a5a9e'],
  },
  aether: {
    prefixes: ['node', 'ley', 'seal', 'vault', 'writ', 'clerk', 'ledger', 'margin', 'folio', 'index', 'cipher', 'aether', 'register', 'record', 'stamp', 'tally', 'quorum', 'brief', 'wisp', 'seam'],
    nouns: ['wisp', 'ling', 'hound', 'wraith', 'thing', 'fiend', 'brute', 'spawn', 'watcher', 'keeper', 'scribe', 'page', 'moth', 'hush', 'chord', 'hollow', 'searcher', 'auditor', 'filing', 'echo'],
    colors: ['#8ce8d8', '#9fd8ff', '#c9d8ff', '#a8b8ff', '#b8d8e8', '#8fb8d8'],
  },
};

// Deep-tier specials — "the X" names in the voice of the deep roster
// ("the betweener", "the auditor", "the toll-man").
const SPECIALS = {
  verdure: ['the Old Sward', 'the Root That Remembers', 'the Standing Grove', 'the Leaf-Court', 'the Thicket That Hunts', 'the First Furrow', 'the Warden of the Weald', 'the Green Debt', 'the Hollow Stump', 'the March of the Moss'],
  ember: ['the Last Kiln', 'the Unquenched', 'the Fire That Remembers', 'the Slag Prince', 'the Forge That Walks', 'the Vent-Lord', 'the Cinder Court', 'the Bellows of the Deep', 'the Unburnt', 'the Scorched Assembly'],
  rime: ['the Frozen Account', 'the Long Winter', 'the Tide That Waits', 'the Glacier Court', 'the Cold Ledger', 'the Deep Freeze', 'the Unmelting', 'the Rime Assembly', 'the Winter Debt', 'the Salt Throne'],
  umbra: ['the Unseen Court', 'the Long Shadow', 'the Night Ledger', 'the Deep Dark', 'the Moonless Account', 'the Shade Throne', 'the Unremembered', 'the Hollow Court', 'the Dark Assembly', 'the Void That Files'],
  aether: ['the Great Register', 'the Final Entry', 'the Unfiled', 'the Chief Auditor', 'the Index of the Lost', 'the Grand Ledger', 'the Last Stamp', 'the Sealed Court', 'the Uncrossable Margin', 'the Original Copy'],
};

// ---------------------------------------------------------------------------
// Stat ladders per arcana — cloned from the founding roster, sorted by hp,
// apexes (hp >= 60) excluded so the Lords stay apex.
// ---------------------------------------------------------------------------
function ladders() {
  const lads = {};
  for (const arc of Object.keys(FAM)) {
    const tuples = Object.values(ENEMIES)
      .filter((e) => e.arcana === arc && (e.hp | 0) < 60 && !e.benign)
      .map((e) => [e.hp | 0, e.atk | 0, e.xp | 0, e.essence | 0])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    // dedupe exact tuples, keep order
    const seen = new Set();
    const uniq = [];
    for (const t of tuples) {
      const k = t.join(',');
      if (!seen.has(k)) { seen.add(k); uniq.push(t); }
    }
    lads[arc] = uniq.length ? uniq : [[10, 4, 6, 1]];
  }
  return lads;
}

// ---------------------------------------------------------------------------
// Glyph bank — every glyph the founding roster does NOT use, in a stable
// order. Letters first (readable), then the stranger codepoints the house
// already leans on for the rare things.
// ---------------------------------------------------------------------------
function buildGlyphBank() {
  // Every register the house already leans on (the jest beasts ship Greek,
  // Cyrillic, IPA, math and dingbat glyphs), minus what the founding roster
  // already uses. Latin Extended first — it reads most like the old alphabet.
  const used = new Set(Object.values(ENEMIES).map((e) => e.glyph));
  const ranges = [
    [0x0100, 0x024F], // Latin Extended-A/B
    [0x0250, 0x02AF], // IPA Extensions
    [0x02B0, 0x02FF], // Spacing Modifier Letters
    [0x0370, 0x03FF], // Greek
    [0x1F00, 0x1FFF], // Greek Extended
    [0x0400, 0x04FF], // Cyrillic
    [0x0500, 0x052F], // Cyrillic Supplement
    [0x2C80, 0x2CFF], // Cyrillic Extended-B
    [0x0590, 0x05FF], // Hebrew
    [0x2190, 0x21FF], // Arrows
    [0x2200, 0x22FF], // Mathematical Operators
    [0x2300, 0x23FF], // Misc Technical
    [0x2400, 0x243F], // Control Pictures
    [0x2500, 0x257F], // Box Drawing
    [0x2580, 0x259F], // Block Elements
    [0x25A0, 0x25FF], // Geometric Shapes
    [0x2600, 0x26FF], // Misc Symbols
    [0x2700, 0x27BF], // Dingbats
    [0x2900, 0x297F], // Supplemental Arrows-B
    [0x2B00, 0x2BFF], // Misc Symbols and Arrows
    [0x3000, 0x303F], // CJK Symbols and Punctuation
  ];
  const bank = [];
  for (const [a, b] of ranges) {
    for (let c = a; c <= b; c++) {
      const ch = String.fromCodePoint(c);
      if (used.has(ch)) continue;
      if (ch.trim() === '') continue; // skip spaces and controls
      bank.push(ch);
    }
  }
  return bank;
}

// ---------------------------------------------------------------------------
// Tags: a small, deterministic fraction of new beasts carry the movement
// tags, mirroring the founding ratios (a ranged beast shoots, a swarm
// swarms, a rooted one holds ground).
// ---------------------------------------------------------------------------
function tagsFor(id, arc) {
  const r = lcg(hashStr(id + '::tags'));
  const tags = [];
  if (r() < 0.06) tags.push('ranged: true');
  if (r() < 0.08) tags.push('swarm: true');
  if (r() < 0.05) tags.push('rooted: true');
  if (r() < 0.10) tags.push('conductive: true');
  if (arc === 'rime' && r() < 0.05) tags.push('mounted: true');
  if (arc === 'verdure' && r() < 0.04) tags.push('mounted: true');
  return tags;
}

// ---------------------------------------------------------------------------
// Build.
// ---------------------------------------------------------------------------
const lads = ladders();
const glyphBank = buildGlyphBank();
const existingNames = new Set(Object.values(ENEMIES).map((e) => e.name));
const existingIds = new Set(Object.keys(ENEMIES));
const extra = {};
let glyphIdx = 0;
let nameCount = 0;

for (const arc of Object.keys(FAM)) {
  const f = FAM[arc];
  const tiers = lads[arc];
  const specials = SPECIALS[arc];
  // combos: prefix x noun, deterministic, deduped against existing names
  const combos = [];
  for (const p of f.prefixes) {
    for (const n of f.nouns) {
      let name;
      if (p === 'cinder' && n === 'cinderling') continue;
      name = `${p} ${n}`;
      // the founding voice hyphenates some compounds; keep most as two words
      if (!existingNames.has(name) && !combos.includes(name)) combos.push(name);
    }
  }
  // "the X" specials go on the deepest tiers
  const tierTarget = Math.ceil((Object.keys(ENEMIES).length * 9) / Object.keys(FAM).length); // to 10x
  let tierIdx = 0;
  let made = 0;
  for (const name of combos) {
    if (made >= tierTarget) break;
    const tier = tiers[tierIdx % tiers.length];
    tierIdx++;
    const id = name.replace(/[^a-z0-9]/g, '');
    if (existingIds.has(id)) continue;
    if (glyphIdx >= glyphBank.length) break;
    const glyph = glyphBank[glyphIdx++];
    const color = f.colors[hashStr(id) % f.colors.length];
    const tags = tagsFor(id, arc);
    const entry = {
      name,
      glyph,
      color,
      hp: tier[0],
      atk: tier[1],
      xp: tier[2],
      essence: tier[3],
      arcana: arc,
    };
    if (tags.length) entry.tagsLine = tags;
    extra[id] = entry;
    existingNames.add(name);
    existingIds.add(id);
    made++;
  }
  // deep specials — one per tier slot, capped well under the apexes
  for (let s = 0; s < specials.length && made < tierTarget; s++) {
    const name = specials[s];
    const id = name.replace(/[^a-z0-9]/g, '').toLowerCase();
    if (existingIds.has(id)) continue;
    if (glyphIdx >= glyphBank.length) break;
    const glyph = glyphBank[glyphIdx++];
    const tier = tiers[(tiers.length - 1 - s) % tiers.length];
    const tags = tagsFor(id, arc);
    const entry = {
      name,
      glyph,
      color: f.colors[hashStr(id) % f.colors.length],
      hp: Math.max(tier[0], 34),
      atk: Math.max(tier[1], 10),
      xp: Math.max(tier[2], 18),
      essence: Math.max(tier[3], 6),
      arcana: arc,
    };
    if (tags.length) entry.tagsLine = tags;
    extra[id] = entry;
    existingIds.add(id);
    made++;
  }
  nameCount += made;
}

// ---------------------------------------------------------------------------
// Emit.
// ---------------------------------------------------------------------------
function fmtEntry(id, e) {
  const tags = e.tagsLine ? ' ' + e.tagsLine.join(', ') : '';
  return `  ${id}: { name: '${e.name.replace(/'/g, "\\'")}', glyph: '${e.glyph}', color: '${e.color}', hp: ${e.hp}, atk: ${e.atk}, xp: ${e.xp}, essence: ${e.essence}, arcana: '${e.arcana}'${tags ? ',' + tags : ''} },`;
}

const lines = [];
lines.push('// GENERATED by tools/gen_roster_extra.mjs — the v6.40 TENTH-FOLD BESTIARY.');
lines.push('// Do not edit by hand. Re-run the generator to rebuild.');
lines.push('// Every beast clones its hp/atk/xp/essence from an existing same-arcana');
lines.push('// entry; glyphs are unique; no art is requested (glyph fallback via the');
lines.push('// art manifest). Merged into ENEMIES and wired into the plane pools in');
lines.push('// data.js.');
lines.push('');
lines.push('export const ENEMIES_EXTRA = {');
for (const [id, e] of Object.entries(extra)) lines.push(fmtEntry(id, e));
lines.push('};');
lines.push('');
lines.push(`export const ROSTER_EXTRA_COUNTS = { enemies: ${Object.keys(extra).length} };`);

fs.writeFileSync(OUT, lines.join('\n') + '\n');
console.log(`roster_extra.js written: +${Object.keys(extra).length} enemies`);
console.log('  per arcana:', Object.keys(FAM).map((a) => `${a}=${Object.values(extra).filter((e) => e.arcana === a).length}`).join(' '));
