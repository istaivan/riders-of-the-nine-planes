/**
 * export_bridge.mjs — emit the UE5 Bridge data from the browser build's own
 * source of truth (live/src/data.js).
 *
 * The web client is the design authority for CONTENT (24 mounts, 9 planes, 16
 * foes); the C kernel is the design authority for RULES. This script keeps UE5
 * fed from the first of those, so nobody hand-copies a stat block and gets it
 * wrong. Output is CSV shaped for UE5 DataTable import against the USTRUCTs in
 * ue5/Source/RiderNinePlanes/Public/RiderTypes.h.
 *
 *   node tools/export_bridge.mjs
 *
 * Writes:
 *   ue5/Content/RiderNinePlanes/Bridge/Mounts.csv
 *   ue5/Content/RiderNinePlanes/Bridge/Planes.csv
 *   ue5/Content/RiderNinePlanes/Bridge/Enemies.csv
 *   ue5/Content/RiderNinePlanes/Bridge/manifest.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT = path.join(ROOT, 'ue5', 'Content', 'RiderNinePlanes', 'Bridge');

const dataUrl = 'file://' + path.join(ROOT, 'live', 'src', 'data.js').replace(/\\/g, '/');
const { MOUNTS, PLANES, ENEMIES, ARCANA_ORDER } = await import(dataUrl);

fs.mkdirSync(OUT, { recursive: true });

// UE5 enum names, matching ERiderArcana / ERiderGait in RiderKernel.h.
const ARC = { ember: 'Ember', verdure: 'Verdure', rime: 'Rime', umbra: 'Umbra', aether: 'Aether' };
const GAIT = { even: 'Even', burst: 'Burst', surge: 'Surge', grind: 'Grind' };

const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
const write = (name, header, rows) => {
  const csv = [header, ...rows].join('\r\n') + '\r\n';
  fs.writeFileSync(path.join(OUT, name), csv, 'utf8');
  console.log(`  ${name}  (${rows.length} rows)`);
};

// ---- Mounts ---------------------------------------------------------------
write('Mounts.csv',
  'Name,Id,DisplayName,Arcana,Gait,Hp,MomMax,SpellPow,Cost,Tier,HomePlane,Blurb',
  MOUNTS.map((m) => [
    q(m.id), q(m.id), q(m.name), ARC[m.arcana] || 'Verdure', GAIT[m.gait] || 'Even',
    m.hp, m.momMax, m.spellPow, m.cost, m.tier, q(m.home), q(m.blurb),
  ].join(',')));

// ---- Planes ---------------------------------------------------------------
write('Planes.csv',
  'Name,Id,DisplayName,Arcana,Depth,DensityPermille,Feeling,EnemyIds',
  PLANES.map((p, i) => [
    q(p.id), q(p.id), q(p.name), ARC[p.arcana] || 'Verdure',
    p.depth ?? i + 1, Math.round((p.density ?? 1) * 1000),
    q(p.feeling), q(`(${p.enemies.map((e) => `"${e}"`).join(',')})`),
  ].join(',')));

// ---- Enemies --------------------------------------------------------------
write('Enemies.csv',
  'Name,Id,DisplayName,Arcana,Hp,Atk,Xp,Essence,bConductive',
  Object.entries(ENEMIES).map(([id, e]) => [
    q(id), q(id), q(e.name), ARC[e.arcana] || 'None',
    e.hp, e.atk, e.xp, e.essence, e.conductive ? 'True' : 'False',
  ].join(',')));

// ---- Manifest -------------------------------------------------------------
const manifest = {
  generatedBy: 'tools/export_bridge.mjs',
  generatedAt: new Date().toISOString(),
  source: 'live/src/data.js',
  philosophy: 'additive',
  note: 'CONTENT authority = the web client. RULES authority = tools/wasm/rider_kernel.c.',
  counts: {
    mounts: MOUNTS.length,
    planes: PLANES.length,
    enemies: Object.keys(ENEMIES).length,
    arcana: ARCANA_ORDER.length,
  },
  stableIds: {
    mounts: MOUNTS.map((m) => m.id),
    planes: PLANES.map((p) => p.id),
    enemies: Object.keys(ENEMIES),
  },
};
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`  manifest.json  (${manifest.counts.mounts} mounts / ${manifest.counts.planes} planes / ${manifest.counts.enemies} foes)`);
console.log(`\nBridge written -> ${OUT}`);
