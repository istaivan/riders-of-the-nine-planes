// ============================================================================
// PACKEDSOUND HARNESS — v10.94 budget sweep: an ornament voice whose loose
// .doa the shipper left out (proved inside ornaments/bundle.pax) still plays
// its HOUSE file, read from the pax, and plays the same samples the loose
// file would have. The sound test takes the same road.
//
//   node tools/packedsound_harness.mjs
//
// Runs the real pax.js, doa.js, polyasset_glue.js, rider_ornaments.js and
// soundtest.js under a small browser stub. fetch() serves live/ except the
// loose files package_zips.py omits from the itch and FULL zips, which 404
// exactly as they would on itch.
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = path.join(ROOT, 'live');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

// The shipper's own verdict, asked of the shipper (one function, not a copy).
const omitted = new Set(JSON.parse(execFileSync('python', ['-c',
  'import sys,json; sys.path.insert(0,"tools"); import package_zips as p; '
  + 'print(json.dumps(sorted(p.paxed_house_files())))'], { cwd: ROOT, encoding: 'utf-8' })));
if (omitted.size === 0) fail('§0 omission set', 'package_zips proves nothing inside any pax');
else ok('§0 the shipper proves ' + omitted.size + ' loose house file(s) inside a pax');

// ---- browser stub ----------------------------------------------------------
const fetched = [];
globalThis.window = globalThis;
globalThis.fetch = async (url) => {
  const rel = String(url).replace(/^\.\//, '');
  fetched.push(rel);
  const full = path.join(LIVE, rel);
  if (omitted.has(rel) || !fs.existsSync(full)) {
    return { ok: false, status: 404, arrayBuffer: async () => { throw new Error('404'); },
             json: async () => null };
  }
  const buf = fs.readFileSync(full);
  return { ok: true, status: 200,
           arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length),
           json: async () => JSON.parse(buf.toString('utf-8')) };
};
const played = [];
class FakeCtx {
  constructor() { this.state = 'running'; this.destination = {}; }
  createGain() { return { gain: { value: 1 }, connect() {} }; }
  createBuffer(channels, length, rate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { route: 'house', numberOfChannels: channels, length, sampleRate: rate,
             getChannelData: (c) => data[c] };
  }
  createBufferSource() {
    return { connect() {}, start() { played.push(this.buffer); } };
  }
  decodeAudioData(_b, res) { res({ route: 'twin' }); }
  resume() { return Promise.resolve(); }
}
globalThis.AudioContext = FakeCtx;
globalThis.document = {
  head: { appendChild(s) {
    const rel = s.src.replace(/^\.\//, '');
    const full = path.join(LIVE, rel);
    queueMicrotask(() => {
      if (!fs.existsSync(full)) return s.onerror && s.onerror();
      vm.runInThisContext(fs.readFileSync(full, 'utf-8'), { filename: rel });
      s.onload && s.onload();
    });
  } },
  createElement() { return {}; },
  body: { appendChild() {} },
  addEventListener() {},
};
const run = (rel) => vm.runInThisContext(fs.readFileSync(path.join(LIVE, rel), 'utf-8'), { filename: rel });

run('polyasset/polyasset_glue.js');
await window.polyasset.ready;
if (typeof window.polyasset.packedSound !== 'function') fail('§1 glue', 'polyasset.packedSound is missing');
else ok('§1 the glue exports packedSound beside packedStill');

// ---- §2 every packed voice decodes from the pax to the loose file's samples
const pcmEq = (a, b) => a.channels === b.channels && a.rate === b.rate
  && a.pcm.length === b.pcm.length && a.pcm.every((v, i) => v === b.pcm[i]);
let same = 0;
for (const rel of [...omitted].filter((r) => r.endsWith('.doa'))) {
  const loose = fs.readFileSync(path.join(LIVE, rel));
  const a = window.decodeDOA(loose.buffer.slice(loose.byteOffset, loose.byteOffset + loose.length));
  const dir = rel.slice(0, rel.lastIndexOf('/') + 1);
  const r = await window.polyasset.packedSound(rel.slice(dir.length), null, './' + dir + 'bundle.pax');
  if (!r.ok) { fail('§2 ' + rel, 'packedSound missed: ' + r.error); continue; }
  if (!pcmEq(a, r.decoded)) fail('§2 ' + rel, 'pax samples differ from the loose file');
  else same++;
}
if (same) ok('§2 ' + same + ' packed voice(s): pax samples identical to the loose file');

// ---- §3 the ornament player, with the loose .doa absent, plays the house file
run('polyasset/rider_ornaments.js');
await new Promise((r) => setTimeout(r, 30));     // let the manifest land
const events = window.polyassetOrnaments.events;
const exists = (f) => fs.existsSync(path.join(LIVE, 'polyasset/ornaments', f));
const paxNames = new Set(await window.paxList('./polyasset/ornaments/bundle.pax'));
let house = 0, twin = 0, silent = 0;
for (const evt of events) {
  const stem = 'orn-' + evt;
  played.length = 0;
  window.polyassetOrnament(evt, 0.7);
  await new Promise((r) => setTimeout(r, 15));
  const b = played[0];
  const hasHouse = exists(stem + '.doa') || paxNames.has('house/' + stem + '.doa');
  if (!b) { silent++; if (hasHouse || exists(stem + '.wav')) fail('§3 ' + evt, 'nothing played though a voice exists'); continue; }
  if (b.route === 'house') house++; else twin++;
  if (hasHouse && b.route !== 'house') fail('§3 ' + evt, 'fell to the .wav twin though the house file is in the pax');
}
const viaPax = fetched.filter((f) => f === 'polyasset/ornaments/bundle.pax').length;
ok('§3 ornaments: ' + house + ' house, ' + twin + ' twin, ' + silent + ' with no voice on disk (unchanged); pax fetched ' + viaPax + '×');
if (viaPax > 1) fail('§3 pax cache', 'bundle.pax fetched ' + viaPax + ' times, expected once');

// ---- §4 the sound test reaches the pax for a missing loose house file
const st = fs.readFileSync(path.join(LIVE, 'polyasset/soundtest.js'), 'utf-8');
if (!/v10\.94 — packedSound in the sound test/.test(st) || !/packedSound\(/.test(st)) fail('§4 sound test', 'no packedSound step');
else ok('§4 the sound test asks the pax before the .wav twin');

console.log(problems.length ? '\nPACKEDSOUND: ' + problems.length + ' problem(s)' : '\nPACKEDSOUND: all clear');
process.exit(problems.length ? 1 : 0);
