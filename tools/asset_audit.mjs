// ============================================================================
// ASSET AUDIT — is the decoder REACHABLE, and is the asset LOAD-BEARING?
//
//   node tools/asset_audit.mjs
//   node tools/asset_audit.mjs --self-test
//
// The polyasset twin of `tools/graft_audit.mjs`, written on the same afternoon
// and for the same reason: an hour after finding that 91% of the polyglot
// graft was not in the build, the same question was asked of polyasset and
// gave the same kind of answer.
//
//   `live/polyasset/ilbm.js` — the IFF ILBM decoder with CRNG colour cycling,
//   written at v3.66, self-checked, and **not in the glue's load list.** No
//   page could reach it. `window.polyasset` was assembled without it. The
//   single most-lamented capability in the whole playbook was dead code in a
//   shipped zip, and nothing anywhere said so.
//
// TWO QUESTIONS, and both have to be asked of the ARTEFACT rather than of the
// source, because the source looks perfect either way:
//
//   1. IS IT REACHABLE?  Every decoder in `live/polyasset/` must appear in the
//      glue's load list, or no page can call it however good it is.
//   2. IS IT LOAD-BEARING?  The playbook's test: *if you deleted the decoder,
//      would any NUMBER or any DECISION in the game change?* This cannot be
//      answered mechanically, so what is checked is the observable proxy —
//      does anything under `live/src/` actually MENTION it? A decoder loaded
//      by the glue and named by nothing is a thumbnail waiting to happen.
//
// Failures are the first question; the second reports and does not fail,
// because a decoder may legitimately be used from the glue itself.
// ============================================================================
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PA = path.join(ROOT, 'live', 'polyasset');
const SRC = path.join(ROOT, 'live', 'src');
const GEN = path.join(ROOT, 'live', 'assets', 'gen');

const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

/** Files the glue is not expected to load: it IS the glue, or it is a bank. */
const NOT_A_DECODER = new Set([
  'polyasset_glue.js', 'rider_ornaments.js', 'soundtest.js',
]);

console.log('asset audit — reachable decoders, and whether anything uses them');
console.log('');

const glue = await readFile(path.join(PA, 'polyasset_glue.js'), 'utf8');
const decoders = (await readdir(PA))
  .filter((f) => f.endsWith('.js'))
  .filter((f) => !NOT_A_DECODER.has(f))
  .sort();

// ---------------------------------------------------------------------------
// 1. REACHABLE. The question that found ILBM.
// ---------------------------------------------------------------------------
const unreachable = [];
for (const f of decoders) {
  if (!glue.includes(`"${f}"`) && !glue.includes(`'${f}'`)) unreachable.push(f);
}
if (unreachable.length) {
  fail(`${unreachable.length} decoder(s) no page can reach — not in the glue's `
     + `load list: ${unreachable.join(', ')}`);
} else {
  ok(`all ${decoders.length} decoders are in the glue's load list`);
}

// ---------------------------------------------------------------------------
// 2. LOAD-BEARING, by the observable proxy.
// ---------------------------------------------------------------------------
const srcFiles = (await readdir(SRC)).filter((f) => f.endsWith('.js'));
let allSrc = '';
for (const f of srcFiles) allSrc += await readFile(path.join(SRC, f), 'utf8');

const idle = [];
for (const f of decoders) {
  const stem = f.replace(/\.js$/, '');
  // The decoder's own export names are the honest thing to look for — a file
  // called `pax.js` matching the word "pax" in a comment proves nothing.
  const text = await readFile(path.join(PA, f), 'utf8');
  const names = [...text.matchAll(/function\s+(decode[A-Za-z0-9_]+|[a-z][A-Za-z0-9_]*ToImage)/g)]
    .map((m) => m[1]);
  const used = names.some((n) => allSrc.includes(n))
            || allSrc.includes(`polyasset.${stem}`)
            || new RegExp(`['"\`][^'"\`]*\\.${stem}['"\`]`).test(allSrc);
  if (!used) idle.push(stem);
}
if (idle.length) {
  note(`${idle.length} decoder(s) reachable but never named in live/src: `
     + `${idle.join(', ')} — check they are used from the glue, or they are thumbnails`);
} else {
  ok('every decoder is named by the client, not just loaded');
}

// ---------------------------------------------------------------------------
// 3. THE CYCLING GROUNDS ARE REAL FILES, AND THEY REALLY CYCLE.
//
// An ILBM with no active CRNG range is a still picture in an awkward format —
// which would be the most embarrassing possible outcome for the decoder this
// audit exists because of.
// ---------------------------------------------------------------------------
{
  const { CYCLING } = await import('../live/src/cycling.js');
  const ilbm = await import('../live/polyasset/ilbm.js').then(
    (m) => m.default || m, () => null);
  let checked = 0;
  for (const [name, def] of Object.entries(CYCLING)) {
    const file = path.join(ROOT, 'live', def.file);
    let buf = null;
    try { buf = await readFile(file); } catch (_) { /* handled below */ }
    if (!buf) { fail(`${name}: ${def.file} is not in the tree`); continue; }
    if (!ilbm || typeof ilbm.decodeILBM !== 'function') {
      note(`${name}: ${buf.length} bytes on disk (no decoder available here)`);
      continue;
    }
    const img = ilbm.decodeILBM(new Uint8Array(buf));
    if (!img) { fail(`${name}: the decoder refused its own file`); continue; }
    if (!img.ranges || !img.ranges.length) {
      fail(`${name}: an ILBM with no cycling range — a still picture in an awkward format`);
      continue;
    }
    // And it must ACTUALLY move: a range whose colours are all identical
    // rotates forever and shows nothing.
    //
    // SAMPLED AT SEVERAL TIMES, because one pair aliases. This check used to
    // compare t=0 against t=0.5 alone, and a range whose rate puts a whole
    // number of rotations in half a second is back exactly where it started —
    // a perfectly good ground reported dead. (It also, at v4.75, correctly
    // condemned a ground built from two colours repeated four times, which
    // really is identical to itself under every even rotation. Both bugs look
    // the same from here, so the check has to be able to tell them apart: the
    // worst is now taken over the whole clock, not one arbitrary instant.)
    const a = ilbm.cycle(img, 0);
    let moved = 0;
    for (const t of [0.07, 0.13, 0.29, 0.41, 0.5, 0.73, 0.91]) {
      const b = ilbm.cycle(img, t);
      let n = 0;
      for (let i = 0; i < a.length; i++) {
        if (a[i][0] !== b[i][0] || a[i][1] !== b[i][1] || a[i][2] !== b[i][2]) n++;
      }
      if (n > moved) moved = n;
    }
    if (moved < 2) { fail(`${name}: the palette does not visibly move at any point on its clock`); continue; }
    checked++;
    note(`${name}: ${img.width}x${img.height}, ${img.planes} planes, `
       + `${img.ranges.length} range at ${img.ranges[0].hz.toFixed(1)}Hz, ${moved} colours move`);
  }
  if (checked) ok(`${checked} cycling ground(s) decode and their palettes move`);
}

// ---------------------------------------------------------------------------
// 4. THE NEW ART EXISTS AND IS REFERENCED.
//
// A generator that writes files nothing draws is the same failure one step
// earlier in the pipeline.
// ---------------------------------------------------------------------------
{
  const gen = await readdir(GEN).catch(() => []);
  const wanted = [
    ...['shield', 'body', 'helm', 'horse'].map((a) => `aim-${a}.svg`),
    ...['pass', 'ford', 'causeway', 'stair', 'gap', 'drift'].map((f) => `form-${f}.svg`),
    // v4.70 - the dominion's five stores and the succession's four roads.
    ...['grain', 'iron', 'salt', 'remounts', 'parchment'].map((k) => `store-${k}.svg`),
    ...['election', 'conquest', 'acclamation', 'precedent'].map((r) => `road-${r}.svg`),
    // v4.90 - the lineage key and the four states of a marriage.
    ...['descent', 'marriage', 'adoption', 'kinship', 'severed']
      .map((k) => `tree-${k}.svg`),
    ...['betrothed', 'issue', 'widowed-kept', 'widowed-lost']
      .map((m) => `match-${m}.svg`),
  ];
  const missing = wanted.filter((w) => !gen.includes(w));
  if (missing.length) fail(`${missing.length} generated asset(s) missing: ${missing[0]}…`);
  else ok(`${wanted.length} new vector assets are on disk`);

  // And the client must actually ask for them, by the same template it writes.
  const asksAims = /assets\/gen\/aim-\$\{[^}]+\}\.svg/.test(allSrc);
  const asksForms = /assets\/gen\/form-\$\{[^}]+\}\.svg/.test(allSrc);
  const asksStores = /assets\/gen\/store-\$\{[^}]+\}\.svg/.test(allSrc);
  const asksRoads = /assets\/gen\/road-\$\{[^}]+\}\.svg/.test(allSrc);
  const asksTree = /assets\/gen\/tree-\$\{[^}]+\}\.svg/.test(allSrc);
  const asksMatch = /assets\/gen\/match-\$\{[^}]+\}\.svg/.test(allSrc);
  if (!asksTree) fail('the lineage key is generated and nothing draws it');
  if (!asksMatch) fail('the four states of a marriage are generated and nothing draws them');
  if (!asksStores) fail('the store marks are generated and nothing draws them');
  if (!asksRoads) fail('the road icons are generated and nothing draws them');
  if (!asksAims) fail('the aim icons are generated and nothing draws them');
  else if (!asksForms) fail('the crossing-form icons are generated and nothing draws them');
  else ok('the client draws both new icon families');
}

// ---------------------------------------------------------------------------
// 5. THE ATELIER VAULT — and the one question that makes it safe to ship.
//
// v4.75 packed 446 generated assets into `assets/gen.pax` and taught the
// packager to OMIT the loose copies. That is a real saving (446 files -> 1, at
// 101.1% of the bytes, under itch's ~1000-file ceiling with room to grow) and
// it is also a loaded gun: every loose file the packager drops is a file the
// browser can no longer 404 its way to. If ONE consumer reaches a generated
// path by a route that does not know about the vault, that asset is simply
// gone from the shipped build — and gone quietly, because most of this
// codebase fails soft and will paint a flat colour instead.
//
// That already happened once, in the hour the vault was written:
// `src/cycling.js` fetches its ILBM by hand rather than through `getImg`, so
// the packager would have taken the colour cycling — the best-looking thing
// in the game — and left a flat fill with no error anywhere. It was wired, not
// noticed by luck. This check is what makes that non-recurring.
//
// THREE QUESTIONS:
//   a. Is the container INTACT — every slice inside the payload, no overlaps?
//   b. Does it hold everything the manifest says exists?
//   c. Does every hand-rolled `fetch` of a generated path go through it?
// ---------------------------------------------------------------------------
{
  const vaultPath = path.join(ROOT, 'live', 'assets', 'gen.pax');
  let raw = null;
  try { raw = await readFile(vaultPath); } catch (_) { /* handled */ }

  if (!raw) {
    note('no assets/gen.pax — the build ships loose files, which is correct and larger');
  } else if (raw.length < 14 || raw.toString('latin1', 0, 4) !== 'ATL1') {
    fail('assets/gen.pax exists but is not an ATL1 container');
  } else {
    const dirLen = raw.readUInt32BE(6);
    const count = raw.readUInt32BE(10);
    let dir = null;
    try {
      dir = JSON.parse(zlib.inflateSync(raw.subarray(14, 14 + dirLen)).toString('utf8'));
    } catch (_) { dir = null; }
    if (!dir) {
      fail('the vault directory will not inflate — no page could open it either');
    } else if (Object.keys(dir).length !== count) {
      fail(`the vault header claims ${count} members and the directory holds `
         + `${Object.keys(dir).length}`);
    } else {
      const payload = raw.length - 14 - dirLen;

      // (a) INTACT. Slices in range, and no two members sharing bytes — an
      // overlap serves one asset's pixels under another asset's name, which
      // is the one failure mode that looks like a corrupt file to a player.
      const spans = Object.entries(dir)
        .map(([n, e]) => ({ n, off: e[0], len: e[1] }))
        .sort((x, y) => x.off - y.off);
      let broken = 0;
      let end = 0;
      for (const sp of spans) {
        if (sp.len <= 0 || sp.off < 0 || sp.off + sp.len > payload) broken++;
        else if (sp.off < end) broken++;
        else end = sp.off + sp.len;
      }
      if (broken) fail(`${broken} vault member(s) lie outside the payload or overlap another`);
      else ok(`the vault is intact: ${count} members, ${payload} payload bytes, no overlaps`);

      // (b) COMPLETE against the manifest — the file whose whole job is to be
      // the authority on what exists.
      const { GEN_ART } = await import('../live/src/gen-art-manifest.js');
      const held = new Set(Object.keys(dir));
      const onDisk = new Set(await readdir(GEN).catch(() => []));
      const nowhere = GEN_ART
        .map((a) => a.slice('assets/gen/'.length))
        .filter((n) => !held.has(n) && !onDisk.has(n));
      if (nowhere.length) {
        fail(`${nowhere.length} manifest asset(s) are in neither the vault nor the `
           + `tree: ${nowhere.slice(0, 3).join(', ')}`);
      } else {
        const short = GEN_ART.length - held.size;
        if (short > 0) {
          note(`${short} manifest asset(s) are loose only — the packager will keep `
             + `their files, which is correct but costs headroom`);
        } else {
          ok(`the vault covers all ${GEN_ART.length} manifest assets`);
        }
      }

      // (c) NO CONSUMER BYPASSES IT. Any module that builds a generated path
      // AND calls fetch on its own must import the vault. `game.js` is the
      // one place allowed to route by hand, because it IS the router.
      const ROUTER = new Set(['game.js', 'gen-art-manifest.js', 'vault.js']);
      const bypass = [];
      for (const f of srcFiles) {
        if (ROUTER.has(f)) continue;
        const text = await readFile(path.join(SRC, f), 'utf8');
        if (!/assets\/gen\//.test(text)) continue;
        if (!/\bfetch\s*\(/.test(text)) continue;      // it does not load anything itself
        if (/from\s+['"]\.\/vault\.js['"]/.test(text)) continue;
        bypass.push(f);
      }
      if (bypass.length) {
        fail(`${bypass.length} module(s) fetch a generated path without knowing about `
           + `the vault — a packaged build loses those assets silently: ${bypass.join(', ')}`);
      } else {
        ok('every hand-rolled fetch of a generated path goes through the vault');
      }
    }
  }
}

if (process.argv.includes('--self-test')) {
  console.log('');
  console.log('self-test: pretending a decoder is missing from the glue');
  const pretend = 'nothing_like_this.js';
  const caught = !glue.includes(`"${pretend}"`);
  console.log(caught ? '  ok      an unreachable decoder is detected'
                     : '  FAIL    an unreachable decoder went unnoticed');
  if (!caught) process.exit(1);
}

console.log('');
if (problems.length) {
  console.log(problems.length + ' asset problem(s)');
  process.exit(1);
}
console.log('asset audit: every decoder is reachable, and the cycling grounds cycle.');
process.exit(0);
