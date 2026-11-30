// ============================================================================
// WORKS PARITY — the town's works, in JavaScript and in Zig. v8.72.
//
//   node tools/works_parity.mjs [--n 4000]
//
// `live/src/townworks.js` is the authority (MUST rule 4); `zig/works.zig` is
// its twin in the shipped zig_module.wasm, and the game surveys through the
// twin when it has loaded. This drives both over random March ground: random
// terrain (including the edge of the map and the Unmaking), neighbouring
// towns in random order (a tie goes to the earlier one), sites in and out of
// reach, every setting, souls from one to thirty — and holds the survey and
// the works equal, count for count and coin for coin.
// ============================================================================
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TW = await import('../live/src/townworks.js');

const args = process.argv.slice(2);
const N = (() => { const i = args.indexOf('--n'); return i >= 0 ? Number(args[i + 1]) : 4000; })();
const wasmPath = (() => { const i = args.indexOf('--wasm'); return i >= 0 ? path.resolve(args[i + 1]) : path.join(HERE, '..', 'live', 'polyitch', 'pkg-zig', 'zig_module.wasm'); })();
const { instance } = await WebAssembly.instantiate(readFileSync(wasmPath), {});
const z = instance.exports;
if (typeof z.tw_begin !== 'function') { console.log('works parity: zig_module.wasm has no tw_* exports'); process.exit(1); }

let s = 0x8720beef >>> 0;
const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const KINDS = Object.keys(TW.TILE_WORK).concat(['mountain', 'water', 'plains', 'road']);
const SITES = TW.SITE_KINDS.concat(['chest', 'obelisk']);   // and two kinds a town does not work

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const norm = (g) => ({ counts: Object.fromEntries(Object.entries(g.counts).filter(([, v]) => v).sort()), sites: Object.fromEntries(Object.entries(g.sites).filter(([, v]) => v).sort()) });

let bad = 0, surveys = 0, works = 0;
for (let t = 0; t < N; t++) {
  const W = 8 + Math.floor(rnd() * 20), H = 6 + Math.floor(rnd() * 14);
  const tiles = Array.from({ length: H }, () => Array.from({ length: W }, () => pick(KINDS)));
  const objects = [];
  const nTowns = 1 + Math.floor(rnd() * 6);
  for (let i = 0; i < nTowns; i++) objects.push({ kind: rnd() < 0.7 ? 'city' : 'town', x: Math.floor(rnd() * W), y: Math.floor(rnd() * H) });
  const nSites = Math.floor(rnd() * 8);
  for (let i = 0; i < nSites; i++) objects.push({ kind: pick(SITES), x: Math.floor(rnd() * W), y: Math.floor(rnd() * H) });
  // shuffle so towns and sites interleave in the map's order
  for (let i = objects.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [objects[i], objects[j]] = [objects[j], objects[i]]; }
  const march = { w: W, h: H, tiles, objects };
  const site = pick(objects.filter((o) => o.kind === 'town' || o.kind === 'city'));
  const js = norm(TW.surveyGround(march, site));
  const zg = TW.surveyViaZig(z, march, site);
  surveys++;
  if (!zg || !eq(js, norm(zg))) {
    if (bad++ < 5) console.log('  SURVEY  ', JSON.stringify({ W, H, site, js, zig: zg && norm(zg) }));
    continue;
  }
  for (const setting of ['reach', 'open', 'deep']) {
    const pop = 1 + Math.floor(rnd() * 30);
    // v8.74 — every focus, and souls set aside as specialists (fewer working the land)
    const town = { setting, population: pop, ground: js, focus: pick(TW.FOCUS_IDS), working: rnd() < 0.5 ? Math.floor(rnd() * (pop + 1)) : undefined };
    const a = TW.worksOf(town);
    const b = TW.worksViaZig(z, town);
    works++;
    if (!b || a.coin !== b.coin || a.worked !== b.worked || !eq(a.stores, b.stores)) {
      if (bad++ < 5) console.log('  WORKS   ', JSON.stringify({ setting, pop, ground: js, js: { coin: a.coin, worked: a.worked, stores: a.stores }, zig: b }));
    }
  }
}
// and every setting's typical ground (the board's towns), at every size
for (const setting of ['reach', 'open', 'deep']) {
  for (let pop = 1; pop <= 24; pop++) {
    const a = TW.worksOf({ setting, population: pop });
    const b = TW.worksViaZig(z, { setting, population: pop });
    works++;
    if (!b || a.coin !== b.coin || !eq(a.stores, b.stores)) { if (bad++ < 5) console.log('  DEFAULT ', setting, pop, JSON.stringify(a), JSON.stringify(b)); }
  }
}
console.log(bad ? `works parity: ${bad} disagreements over ${surveys} surveys and ${works} works`
  : `works parity: JS and Zig agree on ${surveys} surveys and ${works} works (all settings, every soul count, every focus, specialists, the typical ground)`);
process.exit(bad ? 1 : 0);
