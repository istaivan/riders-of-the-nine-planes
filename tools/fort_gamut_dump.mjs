// tools/fort_gamut_dump.mjs - V1208 audit input: every plan in fortcraft.FORTIFICATIONS with its layers, closedness, and reach.
import fs from 'node:fs';
import * as FC from '../live/src/fortcraft.js';
import * as FOOT from '../live/src/fortfoot.js';

const plans = FC.FORTIFICATIONS;
const list = Array.isArray(plans) ? plans : Object.values(plans);
const byId = new Map(list.map((p) => [p.id, p]));
// which plans does pickFor reach? stage 1..3 x families x seeds
const fams = ['material', 'reach', 'caverns', 'verdant', 'fire', 'kiln', 'frost', 'nodes', 'void', 'shadow', 'seal', 'salt', 'cog', 'bureau', 'gilded', 'under'];
const reached = new Map();
for (let stage = 1; stage <= 3; stage++) for (const fam of fams) for (let seed = 0; seed < 64; seed++) {
  let k = null;
  try { k = FC.pickFor(stage, fam, seed); } catch (_) { k = null; }
  const id = k && (k.id || k.plan || k);
  if (!id) continue;
  const r = reached.get(id) || { stages: new Set(), fams: new Set() };
  r.stages.add(stage); r.fams.add(fam); reached.set(id, r);
}
const rows = [];
for (const p of list) {
  const parts = (() => { try { return FC.partsOfPlan ? FC.partsOfPlan(p) : (FC.partsOfDXF ? FC.partsOfDXF(p.dxf || p) : []); } catch (_) { return []; } })();
  const layers = {};
  for (const q of parts || []) { const L = (q.layer || q.kind || '?').toUpperCase(); layers[L] = (layers[L] || 0) + 1; }
  let foot = null; try { foot = FOOT.footprint(p.id, 24, 8); } catch (_) { foot = null; }
  const r = reached.get(p.id);
  rows.push({ id: p.id, name: p.name || '', stuff: p.stuff || p.material || '', tier: p.tier ?? p.stage ?? '', family: p.family || p.plane || '',
    layers, closed: !!(foot && foot.closed), inner: foot ? foot.inner.length : 0, towers: foot ? foot.towers.length : 0, gate: !!(foot && foot.gate),
    stages: r ? [...r.stages].sort().join('') : '', fams: r ? r.fams.size : 0, tags: (p.tags || p.kinds || []).join?.(',') || '' });
}
fs.writeFileSync('_out/fort_gamut_v1208.json', JSON.stringify({ count: rows.length, rows }, null, 1));
console.log(rows.length, 'plans;', rows.filter((r) => r.stages).length, 'reached;', rows.filter((r) => r.closed).length, 'closed');
for (const r of rows) console.log(`${r.id.padEnd(16)} ${String(r.name).slice(0, 26).padEnd(26)} ${String(r.stuff).padEnd(9)} t${r.tier} s${r.stages || '-'} f${r.fams} ${r.closed ? 'C' : 'o'} in${r.inner} tw${r.towers} ${r.gate ? 'G' : ' '} ${Object.entries(r.layers).map(([k, v]) => k + v).join(' ')}`);
