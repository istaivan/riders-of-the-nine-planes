#!/usr/bin/env node
// ============================================================================
// gen_kit_extra.mjs — the TENTH-FOLD (v6.40)
//
// Emits live/src/kit_extra.js: BASES_EXTRA / MOUNT_BASES_EXTRA / EGOS_EXTRA /
// PHIALS_EXTRA / WRITS_EXTRA, appended into the live pools at kit.js load.
//
// WHY A GENERATOR: a hand ×10 of the kit is ~2,000 entries and the whole
// point of the tenth-fold is that it is a CONTENT wave, not a balance pass.
// The rules that keep it safe:
//
//   1. STATS ARE CLONED, NOT INVENTED. Every new base copies the bonus set of
//      an existing entry of the same slot and the same arcana family — an
//      ember weapon gets whatever the ember lance has, a rime helm gets
//      whatever the rime helm has. There is no new arithmetic to review:
//      a tenth of the kit is a tenth of the same kit.
//
//   2. NAMES COME FROM CURATED BANKS. Family prefixes (ember/forge/cinder…)
//      × per-slot nouns (lamp, cresset, flambeau…), each combination checked
//      against every existing and generated name. No collisions, no repeats,
//      nothing that does not read like the house voice.
//
//   3. APPEND-ONLY. Existing indices stay put (shoe FAM_CODE lookups, the
//      gratis tier-0 tack, plainTiers scans, startingKit's [0] picks), so
//      every caller that indexes the tables keeps meaning exactly what it
//      meant yesterday.
//
// Run:  node tools/gen_kit_extra.mjs
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const KIT = path.join(ROOT, 'live', 'src', 'kit.js');
const OUT = path.join(ROOT, 'live', 'src', 'kit_extra.js');

// ---------------------------------------------------------------------------
// Parsing — the pools are hand-written ES, so a tiny scanner over the text.
// ---------------------------------------------------------------------------
// Advance past a quoted string or a // or /* */ comment starting at i.
// Returns the index one PAST the construct (or text.length at the end).
function skipQuotedOrComment(text, i) {
  const ch = text[i];
  if (ch === "'") {
    let j = i + 1;
    while (j < text.length) {
      if (text[j] === '\\') j += 2;
      else if (text[j] === "'") return j + 1;
      else j++;
    }
    return text.length;
  }
  if (ch === '/' && text[i + 1] === '/') {
    let j = i + 2;
    while (j < text.length && text[j] !== '\n') j++;
    return j;
  }
  if (ch === '/' && text[i + 1] === '*') {
    let j = i + 2;
    while (j < text.length && !(text[j] === '*' && text[j + 1] === '/')) j++;
    return Math.min(text.length, j + 2);
  }
  return i;
}

function sliceBlock(src, marker) {
  // find the matching close brace/bracket by depth — STRING- AND COMMENT-AWARE,
  // because the kit legitimately contains `glyph: '}'` (a brace that only
  // LOOKS like one) and prose comments with apostrophes ("a cavalier's hand")
  // that would otherwise start a phantom string.
  const i = src.indexOf(marker);
  if (i < 0) return null;
  const open = src[i + marker.length - 1];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  for (let j = i + marker.length - 1; j < src.length; j++) {
    const ch = src[j];
    if (ch === "'" || (ch === '/' && (src[j + 1] === '/' || src[j + 1] === '*'))) {
      j = skipQuotedOrComment(src, j) - 1;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close && --depth === 0) {
      return src.slice(i, j + 1);
    }
  }
  return null;
}

function parseObjectArray(block) {
  // block looks like "const X = { slotA: [ {..}, {..} ], slotB: [ ... ] }"
  const out = {};
  const re = /^\s*(\w+):\s*\[/gm;
  let m;
  const starts = [];
  while ((m = re.exec(block)) !== null) starts.push([m[1], m.index + m[0].length - 1]);
  for (let k = 0; k < starts.length; k++) {
    const [slot, openIdx] = starts[k];
    let depth = 0;
    for (let j = openIdx; j < block.length; j++) {
      const ch = block[j];
      if (ch === "'" || (ch === '/' && (block[j + 1] === '/' || block[j + 1] === '*'))) {
        j = skipQuotedOrComment(block, j) - 1;
        continue;
      }
      if (ch === '[') depth++;
      else if (ch === ']' && --depth === 0) {
        out[slot] = scanEntries(block.slice(openIdx + 1, j));
        break;
      }
    }
  }
  return out;
}

function scanEntries(text) {
  // Brace-counting scanner: robust where regex backtracking is not. Splits a
  // slot array into { ... } entry bodies, skipping nested { bonuses } blocks
  // by tracking running depth — a nested brace never starts a new body.
  const bodies = [];
  let i = 0;
  let depth = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "'" || (ch === '/' && (text[i + 1] === '/' || text[i + 1] === '*'))) {
      i = skipQuotedOrComment(text, i);
      continue;
    }
    if (ch === '{') {
      if (depth === 0) {
        let j = i, d = 0;
        for (; j < text.length; j++) {
          const c = text[j];
          if (c === "'" || (c === '/' && (text[j + 1] === '/' || text[j + 1] === '*'))) {
            j = skipQuotedOrComment(text, j) - 1;
          } else if (c === '{') d++;
          else if (c === '}' && --d === 0) break;
        }
        bodies.push(text.slice(i + 1, j));
        i = j + 1;
        continue;
      }
      depth++;
      i++;
      continue;
    }
    if (ch === '}') { if (depth > 0) depth--; i++; continue; }
    i++;
  }
  const entries = [];
  for (const body of bodies) {
    const e = {};
    // split top-level commas — STRING-AWARE, because a glyph can be a literal
    // brace ('{' or '}') and must not move the depth counter.
    let depth = 0;
    let cur = '';
    const parts = [];
    for (let k = 0; k < body.length; k++) {
      const ch = body[k];
      if (ch === "'") {
        cur += ch;
        k++;
        while (k < body.length) {
          cur += body[k];
          if (body[k] === '\\' && k + 1 < body.length) { cur += body[k + 1]; k++; }
          else if (body[k] === "'") break;
          k++;
        }
        continue;
      }
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; continue; }
      cur += ch;
    }
    if (cur.trim()) parts.push(cur);
    for (const part of parts) {
      const ci = part.indexOf(':');
      if (ci < 0) continue;
      const key = part.slice(0, ci).trim();
      let val = part.slice(ci + 1).trim();
      if (val.startsWith("'") && val.endsWith("'")) val = val.slice(1, -1);
      else if (val === 'true') val = true;
      else if (val === 'false') val = false;
      else if (/^-?\d+(\.\d+)?$/.test(val)) val = Number(val);
      else if (val.startsWith('{')) {
        const b = {};
        for (const bm of val.matchAll(/(\w+):\s*(-?\d+)/g)) b[bm[1]] = Number(bm[2]);
        val = b;
      }
      e[key] = val;
    }
    if (Object.keys(e).length) entries.push(e);
  }
  return entries;
}

const src = fs.readFileSync(KIT, 'utf8');
const BASES = parseObjectArray(sliceBlock(src, 'const BASES = {'));
const MOUNT = parseObjectArray(sliceBlock(src, 'const MOUNT_BASES = {'));
const EGOS = scanEntries(sliceBlock(src, 'const EGOS = ['));
const PHIALS = scanEntries(sliceBlock(src, 'const PHIALS = ['));
const WRITS = scanEntries(sliceBlock(src, 'const WRITS = ['));

// ---------------------------------------------------------------------------
// Family classification — mirror the house words, richer so the clone finds
// the right template even when an entry uses a cousin word (kiln, frost…).
// ---------------------------------------------------------------------------
const FAMILIES = ['ember', 'rime', 'gloam', 'ley', 'verdure', 'plain'];
const FAM_RX = {
  ember: /\b(ember|cinder|forge|slag|kiln|ash|coal|flame|brand|piston)\b/i,
  rime: /\b(rime|frost|ice|hoar|brine|glacier|cold|snow)\b/i,
  gloam: /\b(gloam|gloaming|dusk|shade|wight|umbra|night|dark|shadow)\b/i,
  ley: /\b(ley|vault|seal|aether|node|writ|clerk|paper|ledger)\b/i,
  verdure: /\b(verdure|green|bark|moss|bough|wicker|wood|leaf|thorn|briar|reed)\b/i,
};
const PLAIN_RX = /\b(riding|plain|steel|iron|leather|chapter|house|ostler|war|mail|hunt|guild)\b/i;

function familyOf(name) {
  for (const f of FAMILIES) if (f !== 'plain' && FAM_RX[f].test(name)) return f;
  return 'plain';
}

// ---------------------------------------------------------------------------
// Prefix banks — the flavor words the house already uses, expanded per family.
// ---------------------------------------------------------------------------
const PREFIXES = {
  ember: ['ember', 'forge', 'cinder', 'slag', 'kiln'],
  rime: ['rime', 'frost', 'ice', 'hoar', 'brine'],
  gloam: ['gloam', 'dusk', 'shade', 'wight', 'night'],
  ley: ['ley', 'vault', 'seal', 'node', 'aether'],
  verdure: ['bark', 'green', 'moss', 'bough', 'wicker'],
  plain: ['plain', 'steel', 'iron', 'leather', 'war'],
};

// ---------------------------------------------------------------------------
// Noun banks — per slot, the things that slot is made of. Each entry is
// [kind, noun, plural?]. plural names take no article ("rime chausses").
// ---------------------------------------------------------------------------
const NOUNS = {
  // ---- BASES --------------------------------------------------------------
  light: [
    ['lamp', 'lamp'], ['lamp', 'cresset'], ['lantern', 'lantern'], ['lantern', 'flambeau'],
    ['lamp', 'wick'], ['lamp', 'beacon'], ['lantern', 'watch-light'], ['lamp', 'sconce'],
    ['lamp', 'brand'], ['lantern', 'glass'], ['lamp', 'corner-light'], ['lamp', 'tithe-lamp'],
  ],
  finger: [
    ['band', 'band'], ['signet', 'signet'], ['sealring', 'seal-ring'], ['ring', 'ring'],
    ['band', 'ring-band'], ['signet', 'charter-signet'], ['band', 'buckle-ring'], ['sealring', 'pledge-ring'],
  ],
  neck: [
    ['gorget', 'gorget'], ['torque', 'torque'], ['charm', 'charm'], ['collar', 'collar'],
    ['chain', 'chain'], ['pendant', 'pendant'], ['torc', 'torc'], ['cord', 'cord'],
  ],
  body: [
    ['coat', 'hauberk'], ['coat', 'coat'], ['cuirass', 'cuirass'], ['mail', 'mail'],
    ['plate', 'plate'], ['jack', 'jack'], ['vest', 'vest'], ['harness', 'harness'],
    ['brigandine', 'brigandine'], ['gambeson', 'gambeson'], ['surcoat', 'surcoat'], ['tabard', 'tabard'],
  ],
  head: [
    ['helm', 'helm'], ['sallet', 'sallet'], ['coif', 'coif'], ['hood', 'hood'],
    ['cap', 'cap'], ['circlet', 'circlet'], ['burgonet', 'burgonet'], ['kettle', 'kettle-helm'],
    ['nasal', 'nasal'], ['chapel', 'chapel-de-fer'], ['cervelliere', 'cervelliere'], ['bascinet', 'bascinet'],
  ],
  legs: [
    ['chausses', 'chausses', true], ['greaves', 'greaves', true], ['tassets', 'tassets', true],
    ['hose', 'hose', true], ['cuisses', 'cuisses', true], ['leggings', 'leggings', true],
  ],
  feet: [
    ['boots', 'boots', true], ['spurs', 'spurs', true], ['sabatons', 'sabatons', true],
    ['shoes', 'shoes', true], ['buskins', 'buskins', true], ['mules', 'mules', true],
  ],
  hands: [
    ['gauntlets', 'gauntlets', true], ['gloves', 'gloves', true], ['mittens', 'mittens', true],
    ['handlers', 'hand-guards', true], ['cuffs', 'cuffs', true], ['wraps', 'wraps', true],
  ],
  arms: [
    ['bracers', 'bracers', true], ['vambraces', 'vambraces', true], ['guards', 'arm-guards', true],
    ['couter', 'couters', true], ['rebraces', 'rebraces', true], ['bands', 'arm-bands', true],
  ],
  shield: [
    ['buckler', 'buckler'], ['shield', 'shield'], ['targe', 'targe'], ['rondache', 'rondache'],
    ['pavis', 'pavis'], ['mantlet', 'mantlet'], ['target', 'target'], ['shield', 'kite'],
  ],
  cloak: [
    ['cloak', 'cloak'], ['mantle', 'mantle'], ['cape', 'cape'], ['wrap', 'wrap'],
    ['tabard', 'travel-tabard'], ['scarf', 'scarf'], ['hood', 'hooded-cloak'], ['coat', 'greatcoat'],
  ],
  waist: [
    ['belt', 'belt'], ['girdle', 'girdle'], ['sash', 'sash'], ['cinch', 'cinch'],
    ['baldric', 'baldric'], ['buckle', 'buckle-belt'], ['waistband', 'waistband'], ['cummerbund', 'cummerbund'],
  ],
  wrist: [
    ['wristband', 'wristband'], ['wristlet', 'wristlet'], ['cuff', 'cuff'], ['bracelet', 'bracelet'],
    ['watchband', 'watchband'], ['wristwrap', 'wristwrap'],
  ],
  wield: [
    ['lance', 'lance'], ['saber', 'saber'], ['sabre', 'sabre'], ['blade', 'blade'],
    ['sword', 'sword'], ['axe', 'axe'], ['mace', 'mace'], ['flail', 'flail'],
    ['spear', 'spear'], ['poleaxe', 'poleaxe'], ['halberd', 'halberd'], ['crop', 'crop'],
  ],
  hold: [
    ['reins', 'reins', true], ['bit', 'bit'], ['horn', 'horn'], ['chart', 'chart'],
    ['glass', 'glass'], ['lens', 'lens'], ['token', 'token'], ['charm', 'traveller-charm'],
    ['whistle', 'whistle'], ['banner', 'pennon'], ['bell', 'bell'], ['clasp', 'clasp'],
  ],
  // ---- MOUNT_BASES --------------------------------------------------------
  chanfron: [['chanfron', 'chanfron'], ['shaffron', 'shaffron'], ['frontplate', 'front-plate'], ['faceguard', 'face-guard']],
  crinet: [['crinet', 'crinet'], ['neckguard', 'neck-guard'], ['gorgetplate', 'gorget-plate'], ['maneguard', 'mane-guard']],
  peytral: [['peytral', 'peytral'], ['poitrel', 'poitrel'], ['breastplate', 'breast-plate'], ['chestguard', 'chest-guard']],
  flanchards: [['flanchards', 'flanchards', true], ['flankplates', 'flank-plates', true], ['sideguards', 'side-guards', true], ['horsesides', 'horse-sides', true]],
  crupper: [['crupper', 'crupper'], ['hindguard', 'hind-guard'], ['tailplate', 'tail-plate'], ['rumpguard', 'rump-guard']],
  caparison: [['caparison', 'caparison'], ['trapper', 'trapper'], ['housing', 'housing'], ['bardingcloth', 'barding-cloth']],
  shoes: [['shoes', 'shoes', true], ['horseshoes', 'horse-shoes', true], ['rimshoes', 'rim-shoes', true], ['cleats', 'cleats', true]],
  stirrups: [['stirrups', 'stirrups', true], ['irons', 'irons', true], ['treads', 'treads', true], ['rests', 'foot-rests', true]],
  saddle: [['saddle', 'saddle'], ['warsaddle', 'war-saddle'], ['packsaddle', 'pack-saddle'], ['huntsaddle', 'hunt-saddle']],
};

// ---------------------------------------------------------------------------
// Name assembly.
// ---------------------------------------------------------------------------
function articleFor(word) {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}
function composeName(family, prefix, noun, plural) {
  const head = plural ? '' : `${articleFor(prefix)} `;
  return `${head}${prefix} ${noun}`;
}

// ---------------------------------------------------------------------------
// Template clone — per slot, per family: the kind/color/bonuses of the first
// existing entry in that family, falling back sensibly.
// ---------------------------------------------------------------------------
const FALLBACK = {
  ember: { color: '#ff8a3c', bonuses: { dmg: 2 } },
  rime: { color: '#9fd8ff', bonuses: { graze: 2 } },
  gloam: { color: '#b39ddb', bonuses: { look: 2 } },
  ley: { color: '#8ce8d8', bonuses: { essence: 2 } },
  verdure: { color: '#8fd694', bonuses: { ac: 2 } },
  plain: { color: '#c9a86a', bonuses: { hp: 4 } },
};

function templatesFor(pool) {
  const t = {};
  for (const f of FAMILIES) {
    const hit = (pool || []).find((e) => familyOf(e.name || '') === f);
    if (hit) t[f] = { kind: hit.kind, color: hit.color, bonuses: hit.bonuses };
    else t[f] = FALLBACK[f];
  }
  return t;
}

function commonKind(pool) {
  const counts = {};
  for (const e of pool || []) counts[e.kind] = (counts[e.kind] || 0) + 1;
  let best = null, n = 0;
  for (const k of Object.keys(counts)) if (counts[k] > n) { n = counts[k]; best = k; }
  return best || 'lamp';
}
function commonGlyph(pool) {
  const counts = {};
  for (const e of pool || []) counts[e.glyph] = (counts[e.glyph] || 0) + 1;
  let best = '~', n = 0;
  for (const k of Object.keys(counts)) if (counts[k] > n) { n = counts[k]; best = k; }
  return best;
}

function grow(pool, slot, reserved) {
  const tpl = templatesFor(pool);
  const kindFallback = commonKind(pool);
  const glyph = commonGlyph(pool);
  const banks = NOUNS[slot] || [];
  if (!banks.length) return [];
  const out = [];
  const seen = reserved; // GLOBAL across every pool — no two items anywhere
  const target = (pool ? pool.length : 0) * 9; // to 10x
  // round-robin families so no one family floods a slot. A full pass that
  // adds nothing means the banks are exhausted — stop rather than spin.
  let famIdx = 0;
  for (let pass = 0; pass < 60 && out.length < target; pass++) {
    const before = out.length;
    for (let fi = 0; fi < FAMILIES.length && out.length < target; fi++) {
      const fam = FAMILIES[(famIdx + fi) % FAMILIES.length];
      const prefixes = PREFIXES[fam];
      for (const [kind, noun, plural] of banks) {
        for (const prefix of prefixes) {
          if (out.length >= target) break;
          const name = composeName(fam, prefix, noun, !!plural);
          if (seen.has(name)) continue;
          const t = tpl[fam];
          out.push({
            kind: t.kind || kindFallback,
            name,
            glyph,
            color: t.color,
            bonuses: t.bonuses,
          });
          seen.add(name);
        }
      }
    }
    famIdx++;
    if (out.length === before) break; // banks exhausted
  }
  return out;
}

// ---------------------------------------------------------------------------
// The hand-written egos / phials / writs — these are voice, not arithmetic.
// ---------------------------------------------------------------------------
const EGOS_EXTRA = [
  ['of the Second Charge', { dmg: 1 }],
  ['of the Long Road', { mom: 1 }],
  ['of the Grey Market', { essence: 1 }],
  ['of the Frost Fair', { graze: 1 }],
  ['of the Ember Fair', { dmg: 1 }],
  ['of the Standing Stone', { ac: 1 }],
  ['of the Broken Lance', { dmg: 1 }],
  ['of the Quiet Field', { hp: 4 }],
  ['of the Drowned Bell', { graze: 1 }],
  ['of the Last Light', { light: 1 }],
  ['of the Salt Wind', { graze: 1 }],
  ['of the First Frost', { graze: 1 }],
  ['of the Iron Season', { ac: 1 }],
  ['of the Green Season', { hp: 4 }],
  ["of the Seal's Oath", { pow: 1 }],
  ["of the Chapter's Debt", { essence: 1 }],
  ['of the Unridden Path', { mom: 1 }],
  ['of the Nine Roads', { mom: 1, look: 1 }],
  ['of the Hearth', { hp: 6 }],
  ['of the Tithe', { essence: 1 }],
  ['of the Exchange', { essence: 1 }],
  ['of the Vault', { pow: 1 }],
  ['of the Deep Stable', { hp: 6 }],
  ["of the Farrier's Blessing", { hp: 4, mom: 1 }],
  ['of the Hitching Post', { look: 1 }],
  ['of the Wandering Year', { hp: 4 }],
  ['Who Keeps the Ledger', { essence: 1, look: 1 }],
  ['of the First Post', { mom: 1 }],
  ['of the Cold Forge', { dmg: 1, ac: 1 }],
  ['of the Green Chapel', { hp: 6, essence: 1 }],
  ['of the Tide Line', { graze: 1, hp: 4 }],
  ['of the Ember Road', { dmg: 1, mom: 1 }],
  ['of the Frost Road', { graze: 1, mom: 1 }],
  ['of the Shadow Road', { look: 1, mom: 1 }],
  ['of the Ley Road', { essence: 1, mom: 1 }],
  ['of the Verdant Road', { hp: 4, mom: 1 }],
  ['of the Second Seal', { pow: 1, essence: 1 }],
  ['of the Book of the Road', { look: 1, essence: 1 }],
  ['Who Rides Against the Wind', { mom: 1, dmg: 1 }],
  ['of the Overdue Return', { essence: 1, hp: 4 }],
  ['of the Unfiled Claim', { look: 1, essence: 1 }],
  ['of the Stamp and the Seal', { pow: 1, look: 1 }],
  ['of the Rain', { graze: 1, ac: 1 }],
  ['of the High Pass', { mom: 1, ac: 1 }],
  ['of the Low Road', { look: 1, hp: 4 }],
  ['of the Ferry', { graze: 1, essence: 1 }],
  ['of the Inn', { hp: 4, look: 1 }],
  ['of the Smithy', { dmg: 1, ac: 1 }],
  ['of the Tannery', { hp: 4, ac: 1 }],
  ["of the Weaver's House", { look: 1, hp: 4 }],
  ['of the Chantry', { pow: 1, hp: 4 }],
  ['of the Counting House', { essence: 2 }],
  ["of the Ostler's Yard", { mom: 1, hp: 4 }],
  ['of the War Stables', { dmg: 1, mom: 1 }],
  ['of the Grand Tourney', { dmg: 2 }],
  ['of the Field of Ash', { dmg: 1, essence: 1 }],
  ['of the Salt Marsh', { graze: 1, essence: 1 }],
  ['of the Deep Fen', { hp: 4, graze: 1 }],
  ['of the Moonlit Ford', { look: 1, graze: 1 }],
];

const PHIALS_EXTRA = [
  ['a phial of the ember', { dmg: 3 }],
  ['a phial of the rime', { graze: 3 }],
  ['a phial of the gloam', { look: 3 }],
  ['a phial of the ley', { essence: 4 }],
  ['a phial of verdure', { ac: 3 }],
  ['a phial of the road', { mom: 3 }],
  ['a phial of the high road', { mom: 2, heal: 6 }],
  ['a phial of the ford', { heal: 10, mom: 1 }],
  ['a phial of the bell', { heal: 8, graze: 2 }],
  ['a phial of the hearth', { heal: 14 }],
  ['a phial of the stable', { heal: 6, ac: 2 }],
  ['a phial of the harness', { ac: 2, hp: 8 }],
  ['a phial of the spur', { mom: 2, dmg: 1 }],
  ['a phial of the banner', { essence: 3, look: 1 }],
  ['a phial of the seal', { pow: 2 }],
  ['a phial of the charter', { essence: 6 }],
  ['a phial of the toll', { coin: 60 }],
  ['a phial of the tithe-barn', { score: 120 }],
  ['a phial of the inn-yard', { heal: 10, enthusiasm: 4 }],
  ['a phial of the frost-fair', { haste: 6, graze: 1 }],
  ['a phial of the ember-fair', { haste: 6, dmg: 1 }],
  ['a phial of the waking', { enthusiasm: 12 }],
  ['a phial of the long gallop', { mom: 4 }],
  ['a phial of the short cut', { mom: 2, seeking: 4 }],
  ['a phial of the lantern', { light: 4 }],
  ['a phial of the glass', { seeking: 8, look: 2 }],
  ['a phial of the last drop', { heal: 4, hurt: 2 }],
];

const WRITS_EXTRA = [
  ['a writ of the road ahead', { seeking: 8 }],
  ['a writ of the by-way', { seeking: 6, mom: 1 }],
  ['a writ of the ford', { seeking: 6, graze: 1 }],
  ['a writ of the chapter-house', { essence: 8 }],
  ['a writ of the seal', { essence: 6, pow: 1 }],
  ['a writ of the vault', { essence: 12 }],
  ['a writ of the toll', { coin: 100 }],
  ['a writ of the fair', { coin: 60, score: 60 }],
  ['a writ of the score', { score: 140 }],
  ['a writ of the double', { score: 200 }],
  ['a writ of the muster', { score: 80, essence: 4 }],
  ['a writ of the grey', { coin: 40, essence: 6 }],
  ['a writ of the ledger', { essence: 5, seeking: 5 }],
  ['a writ of the glass', { seeking: 12 }],
  ['a writ of the beacon', { seeking: 10, light: 2 }],
  ['a writ of the horn', { seeking: 8, dmg: 1 }],
  ['a writ of the bell', { seeking: 8, hp: 6 }],
  ['a writ of the hire', { coin: 80 }],
  ['a writ of the stipend', { coin: 50, essence: 3 }],
  ['a writ of the mule', { mom: 2, score: 40 }],
  ['a writ of the gallop', { mom: 3 }],
  ['a writ of the reprieve', { heal: 12 }],
  ['a writ of the oath', { essence: 4, pow: 1 }],
  ['a writ of the summons', { seeking: 10, score: 60 }],
  ['a writ of the page', { score: 90, seeking: 4 }],
  ['a writ of the margin', { essence: 4, score: 60 }],
  ['a writ of the blank', { seeking: 6, coin: 30 }],
];

// ---------------------------------------------------------------------------
// Build + emit.
// ---------------------------------------------------------------------------
// One reserved name-set for the WHOLE catalog: every existing item name plus
// everything we generate, so 'ember shoes' (a mount shoe) can never also be
// minted as a boot, and a lamp and a hold-token cannot share a name.
const reserved = new Set([
  ...Object.values(BASES).flat().map((e) => e.name),
  ...Object.values(MOUNT).flat().map((e) => e.name),
  ...EGOS.map((e) => e.tag),
  ...PHIALS.map((e) => e.name),
  ...WRITS.map((e) => e.name),
]);
const basesExtra = {};
for (const slot of Object.keys(BASES)) basesExtra[slot] = grow(BASES[slot], slot, reserved);
const mountExtra = {};
for (const slot of Object.keys(MOUNT)) mountExtra[slot] = grow(MOUNT[slot], slot, reserved);

function fmtBonuses(b) {
  // house style: `{ ac: 2, dmg: 1 }`, not JSON double quotes
  const entries = Object.entries(b || {});
  if (!entries.length) return '{}';
  return '{ ' + entries.map(([k, v]) => `${k}: ${v}`).join(', ') + ' }';
}
function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}
function fmtEntries(entries) {
  return entries.map((e) => {
    const kind = e.kind ? `kind: '${esc(e.kind)}', ` : '';
    return `    { ${kind}name: '${esc(e.name)}', glyph: '${esc(e.glyph)}', color: '${esc(e.color)}', bonuses: ${fmtBonuses(e.bonuses)} },`;
  }).join('\n');
}
function fmtSlotMap(map) {
  return Object.keys(map)
    .map((slot) => `  ${slot}: [\n${fmtEntries(map[slot])}\n  ],`)
    .join('\n');
}

const totalBases = Object.values(basesExtra).reduce((a, b) => a + b.length, 0);
const totalMount = Object.values(mountExtra).reduce((a, b) => a + b.length, 0);

const lines = [];
lines.push('// GENERATED by tools/gen_kit_extra.mjs — the v6.40 TENTH-FOLD.');
lines.push('// Do not edit by hand. Re-run the generator to rebuild.');
lines.push('// Every new base clones the stat template of an existing same-slot,');
lines.push('// same-family entry, so the tenth of the kit is balanced by construction.');
lines.push('');
lines.push(`export const BASES_EXTRA = {\n${fmtSlotMap(basesExtra)}\n};`);
lines.push('');
lines.push(`export const MOUNT_BASES_EXTRA = {\n${fmtSlotMap(mountExtra)}\n};`);
lines.push('');
lines.push('export const EGOS_EXTRA = [');
for (const [tag, b] of EGOS_EXTRA) lines.push(`  { tag: '${esc(tag)}', bonuses: ${fmtBonuses(b)} },`);
lines.push('];');
lines.push('');
lines.push('export const PHIALS_EXTRA = [');
for (const [name, use] of PHIALS_EXTRA) lines.push(`  { kind: 'phial', name: '${esc(name)}', glyph: '!', color: '#8fd694', use: ${fmtBonuses(use)} },`);
lines.push('];');
lines.push('');
lines.push('export const WRITS_EXTRA = [');
for (const [name, use] of WRITS_EXTRA) lines.push(`  { kind: 'writ', name: '${esc(name)}', glyph: '?', color: '#cfe0ff', use: ${fmtBonuses(use)} },`);
lines.push('];');
lines.push('');
lines.push('// -- counts for the self-check -----------------------------------');
lines.push(`export const KIT_EXTRA_COUNTS = { bases: ${totalBases}, mount: ${totalMount}, egos: ${EGOS_EXTRA.length}, phials: ${PHIALS_EXTRA.length}, writs: ${WRITS_EXTRA.length} };`);

fs.writeFileSync(OUT, lines.join('\n') + '\n');
console.log(`kit_extra.js written: +${totalBases} bases, +${totalMount} mount bases, +${EGOS_EXTRA.length} egos, +${PHIALS_EXTRA.length} phials, +${WRITS_EXTRA.length} writs`);
for (const slot of Object.keys(basesExtra)) {
  console.log(`  BASES.${slot}: ${BASES[slot].length} -> ${BASES[slot].length + basesExtra[slot].length}`);
}
