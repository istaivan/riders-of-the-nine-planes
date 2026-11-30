#!/usr/bin/env node
// ============================================================================
// emit_enemy_specs.mjs — derive sprite specs for the TENTH-FOLD bestiary.
//
// gen_rider_art.py draws its ENEMY_SPEC list by hand (32 entries). The
// tenth-fold added ~1,900 more; this emitter derives each one's plan from its
// NAME (a 'hound' is a quadruped, a 'wisp' is amorphous — the same logic a
// player uses to read the alphabet), its colour from its STAT LINE (hex ->
// h/s/v, so each sprite matches the glyph it replaces), and its flags from
// its tags (conductive -> spark, swarm -> legs, mounted -> mane).
//
// Writes live/tools/enemy_specs.json as:
//   [ [id, h, s, v, plan, {flags}], ... ]
// which gen_enemies() in gen_rider_art.py appends to ENEMY_SPEC.
//
//   node tools/emit_enemy_specs.mjs
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const OUT = path.join(ROOT, 'live', 'tools', 'enemy_specs.json');

const { ENEMIES_EXTRA } = await import(
  pathToFileURL(path.join(ROOT, 'live', 'src', 'roster_extra.js')).href
);

function hexToHsv(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return [0.33, 0.5, 0.6];
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const d = mx - mn;
  let h = 0;
  if (d !== 0) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = mx === 0 ? 0 : d / mx;
  const v = mx;
  return [h / 360, s, v];
}

// ---- name -> plan ---------------------------------------------------------
const QUAD = /hound|wolf|boar|horse|stag|beast|mule|mare|bull|shrike|badger|boar|jackal|mastiff|hog/;
const SERP = /serpent|cob\b|snake|wyrm|drake|eel|coil|worm/;
const ARTH = /crawler|grub|spider|beetle|mite|moth|fly|mantis|larva|wasp|bug/;
const AMORPH = /wisp|shade|ghast|wraith|thing|maw|cloud|fog|horror|spawn|chord|hush|ling|sough|vapour/;

function planFor(name) {
  const n = String(name).toLowerCase();
  if (QUAD.test(n)) return 'quadruped';
  if (SERP.test(n)) return 'serpent';
  if (ARTH.test(n)) return 'arthropod';
  if (AMORPH.test(n)) return 'amorphous';
  return 'biped';
}

// ---- name -> flags --------------------------------------------------------
function flagsFor(name, e) {
  const n = String(name).toLowerCase();
  const f = {};
  if (/hound|wolf|boar|stag|shrike|jackal|mastiff|hog|horse|bull/.test(n)) f.tail = true;
  if (/hound|wolf|horse|stag|bull|mule|mare/.test(n)) f.mane = true;
  if (/imp|brute|fiend|gargoyle|stag|bull|shrike|devil/.test(n)) f.horns = true;
  if (/imp|moth|fly|bat|owl|gargoyle|shrike|wing/.test(n)) f.wings = true;
  if (/wight|knight|paladin|wraith|mourner|auditor|watcher|keeper|scribe|page|reaper|jester|clerk|warlock|wizard/.test(n)) f.cloak = true;
  if (/knight|paladin|warden|watcher|brute|fiend|jester|guard/.test(n)) f.weapon = true;
  if (/beast|brute|maw|spike|juggernaut/.test(n)) f.spikes = true;
  if (/wraith|shade|ghast|hollow|husk|thing|wisp|hush|echo|sough/.test(n)) f.hollow = true;
  if (e.conductive || /wisp|chord|spark|sough/.test(n)) f.spark = true;
  if (/stalker|prowler|skulker|bat|fox/.test(n)) f.ears = true;
  if (e.swarm) f.legs = 8;
  else if (/crawler|grub|spider|beetle|mite|mantis|bug/.test(n)) f.legs = 8;
  if (e.mounted || /rider|horseman/.test(n)) f.mane = true;
  if (!Object.keys(f).length) {
    // a bare beast gets something to read
    const h = hashStr(n) % 3;
    if (h === 0) f.tail = true;
    else if (h === 1) f.spikes = true;
    else f.ears = true;
  }
  return f;
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const specs = [];
const seen = new Set();

// The tenth-fold roster — everything the founding roster does not already
// have art for, from ENEMIES_EXTRA (the jest veins stay glyphOnly by decree).
for (const [id, e] of Object.entries(ENEMIES_EXTRA)) {
  if (seen.has(id)) continue;
  seen.add(id);
  const [h, s, v] = hexToHsv(e.color);
  // a little per-id shade so the field does not read as one wall of identical
  // silhouettes — deterministic via the same seed family the art uses
  const jitter = (hashStr(id + '::shade') % 100) / 1000 - 0.05;
  specs.push([id, (h + 1) % 1, Math.max(0.15, Math.min(0.95, s + jitter)), Math.max(0.25, Math.min(0.95, v + jitter)), planFor(e.name), flagsFor(e.name, e)]);
}

fs.writeFileSync(OUT, JSON.stringify(specs) + '\n', 'utf8');
console.log(`enemy_specs.json: ${specs.length} specs -> ${OUT}`);
const byPlan = {};
for (const s of specs) byPlan[s[4]] = (byPlan[s[4]] || 0) + 1;
console.log('  plans:', JSON.stringify(byPlan));
