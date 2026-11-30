// tools/models_scale_check.mjs - V1208_SCALE. The kaiju clause.
// Douglas, 12.08: "these models might be beautiful in execution and be way wrong size" - a museum-grade hobgoblin
// fifty wall-heights tall. So every body in the manifest is measured against the game's OWN statures and the wall
// the field actually draws, and the result is written to live/polyasset/models/scale.json for polyasset's generic
// `models scale` verb (so the next DPS Phaser game inherits the check without this file).
//   node --import ./tools/register_hooks.mjs tools/models_scale_check.mjs          # report + write scale.json; exit 1 on a flag
// Units: a man is manH = 1.6 field units; manifest `height` is in MEN; monstermodels normalises every GLB to unit
// height, so a body's size on the field comes ONLY from `height` and the paint cap - the mesh's intrinsic metres
// cannot leak in (they are reported anyway, for fort meshes that will be placed by metres later).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as STAGE from '../live/src/monsterstage.js';
import * as SCALE from '../live/src/scaledoctrine.js';   // the one place a size lives

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mdir = path.join(root, 'live', 'polyasset', 'models');
const manifest = JSON.parse(fs.readFileSync(path.join(mdir, 'models.json'), 'utf8')).models || {};

// the walls the field draws (siege.js WALLS .height, field units) and a man (game.js manH)
const MAN = 1.6;
const WALLS = { stockade: 1.6, fort: 2.2, fortress: 3.0 };
const wallMen = Object.fromEntries(Object.entries(WALLS).map(([k, v]) => [k, +(v / MAN).toFixed(2)]));
// 12.06's pre-Aura statures: the baseline the bodies must not run away from
const EDGE_HP = { oculant: 88, maulwyrm: 96, hoarlevian: 96, pyrelisk: 84, graveregal: 88, uncolossus: 110 };
const NEST_TALL = { small: 1.05, hunched: 1.45, tall: 2.8, tailed: 1.45, winged: 1.6 };
const KIND_CLASS = { goblin: 'small', boggart: 'small', gloam: 'small', gnoll: 'hunched', bugbear: 'hunched', beastman: 'hunched', hobgoblin: 'hunched', ogre: 'tall', lizard: 'tailed', troglodyte: 'tailed', sky: 'winged' };
const CREATURE = { ogre: 2.8, wolf: 1.15 };
const expectOf = (id) => SCALE.tallOf(id, { edge: !!EDGE_HP[id], hp: EDGE_HP[id] || 0 });
// V1211_SCALE_CLASSES - a row's class by its id; non-creatures expect their class stature and are checked against their own band
const classOf = (id) => (SCALE.classOf ? SCALE.classOf(id) : 'creature');
const expectOfAny = (id) => (classOf(id) === 'creature' ? expectOf(id) : SCALE.expectOfClass(id));
const expectOf_1206 = (id) => {
  if (EDGE_HP[id]) return Math.max(12, Math.round(EDGE_HP[id] / 5));
  if (KIND_CLASS[id]) return NEST_TALL[KIND_CLASS[id]];
  if (CREATURE[id] != null) return CREATURE[id];
  return 1.7;   // 12.06's default creature stature
};
const MAX_RATIO = 1.5;        // a body more than 1.5x off its stature is flagged
const MAX_MEN = 24;           // nothing in this game is taller than the Un-Colossus envelope (22) + slack
const EDGE_CAP_PX = 560;      // monstermodels.paint cap for edge bodies; nest bodies cap at hPx*3.6

/** intrinsic bbox height from the glTF JSON (accessor min/max), metres - no BIN parse needed */
function intrinsicHeight(file) {
  const buf = fs.readFileSync(file);
  if (buf.readUInt32LE(0) !== 0x46546c67) return null;
  const jlen = buf.readUInt32LE(12);
  const doc = JSON.parse(buf.subarray(20, 20 + jlen).toString('utf8').replace(/\0+$/, ''));
  let lo = Infinity, hi = -Infinity;
  for (const m of doc.meshes || []) for (const p of m.primitives || []) {
    const a = doc.accessors?.[p.attributes?.POSITION];
    if (a?.min && a?.max) { lo = Math.min(lo, a.min[1]); hi = Math.max(hi, a.max[1]); }
  }
  return Number.isFinite(hi - lo) ? +(hi - lo).toFixed(3) : null;
}

const rows = [];
const flags = [];
for (const [id, e] of Object.entries(manifest).sort()) {
  const expect = expectOf(id);
  const h = +e.height;
  const klass = classOf(id);   // V1211_SCALE_CLASSES
  const ratio = +(h / expect).toFixed(2);
  const vsFortress = +(h / wallMen.fortress).toFixed(1);
  const file = path.join(mdir, e.file || `${id}.glb`);
  const intrinsic = fs.existsSync(file) ? intrinsicHeight(file) : null;
  const edge = !!EDGE_HP[id];
  // what the field will actually draw: the stage's cast() must agree with the manifest row
  const cast = STAGE.cast({ species: KIND_CLASS[id] ? `${id}s` : '', fig: { name: id, glyphOnly: !edge, job: edge ? 'outsider' : 'adjunct' }, men0: 1 });
  const problems = [];
  if (!(h > 0)) problems.push('no height');
  if (h > MAX_MEN) problems.push(`taller than the envelope (${MAX_MEN} men)`);
  if (ratio > MAX_RATIO || ratio < 1 / MAX_RATIO) problems.push(`${ratio}x its 12.06 stature (${expect} men)`);
  { const c = SCALE.check(edge ? 'edge' : 'nest', h); if (!c.ok) problems.push(c.why); }
  if (klass !== 'creature') { problems.length = 0; const c = SCALE.check(klass, h); if (!c.ok) problems.push(c.why); const e2 = expectOfAny(id); const r2 = h / e2; if (r2 > MAX_RATIO || r2 < 1 / MAX_RATIO) problems.push(`${r2.toFixed(2)}x its ${klass} stature (${e2} men)`); }   // V1211_SCALE_CLASSES - a pose, a building, a mount, a troop: their own band, not the nest's
  rows.push({ id, height: h, expect, ratio, wall_fortress: vsFortress, intrinsic_m: intrinsic, edge, cap_px: edge ? EDGE_CAP_PX : 'hPx*3.6', problems });
  for (const p of problems) flags.push(`${id}: ${p}`);
  console.log(`  ${problems.length ? '!!' : 'ok'}  ${id.padEnd(11)} ${String(h).padStart(5)} men  (doctrine ${String(expect).padStart(5)}, x${ratio})  ${String(vsFortress).padStart(4)} fortress walls  mesh ${intrinsic ?? '?'} m`);
}
const out = {
  mark: 'V1208_SCALE', when: new Date().toISOString().slice(0, 10),
  units: { man_field_units: MAN, height_unit: 'men', walls_men: wallMen },
  doctrine: { mark: SCALE.MARK, bands_fortress_walls: SCALE.BAND, edge_tall: SCALE.EDGE_TALL, kind_tall: SCALE.KIND_TALL, doctrine_selfcheck: SCALE.selfCheck() },
  rules: { max_ratio: MAX_RATIO, max_men: MAX_MEN, nest_max_fortress_walls: 2, edge_min_fortress_walls: 2, edge_cap_px: EDGE_CAP_PX },
  bodies: rows,
};
fs.writeFileSync(path.join(mdir, 'scale.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`scale check: ${rows.length} bodies, ${flags.length} flagged; walls = stockade ${wallMen.stockade} / fort ${wallMen.fort} / fortress ${wallMen.fortress} men -> live/polyasset/models/scale.json`);
for (const f of flags) console.log('  !! ' + f);
process.exit(flags.length ? 1 : 0);
