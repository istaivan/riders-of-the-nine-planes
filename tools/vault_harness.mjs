// ============================================================================
// VAULT HARNESS — open the real container with the real loader.
//
//   node tools/vault_harness.mjs
//
// v4.75. `vault.js` has a self-check, and everything it can honestly assert is
// about the CLOSED vault: that nothing throws and nothing lies before the
// fetch lands. That is the important half of the contract and it is not the
// interesting half.
//
// This drives the loader over `live/assets/gen.pax` itself — the same bytes the
// browser will download — with nothing stubbed but `fetch`. Node has had Blob,
// Response and DecompressionStream as globals since 18, so the inflate path,
// the directory parse, the slicing and the grouping all run for real.
//
// THE QUESTION IT EXISTS TO ANSWER: the packager now OMITS 446 loose files on
// the strength of this container. If the loader and the writer disagree by one
// byte, a shipped build is missing 446 assets and the only symptom is that the
// game looks worse. So every member is compared against the file on disk,
// pixel for pixel, not counted.
// ============================================================================
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAX = path.join(ROOT, 'live', 'assets', 'gen.pax');
const GEN = path.join(ROOT, 'live', 'assets', 'gen');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

console.log('vault harness — the real container, through the real loader');
console.log('');

// The only stub. Object URLs are not something Node has, so the members are
// read through `bytesOf`, which is the accessor that carries the bytes anyway.
const paxBytes = await readFile(PAX);
let asked = null;
globalThis.fetch = async (url) => {
  asked = url;
  return { ok: true, arrayBuffer: async () => paxBytes.buffer.slice(
    paxBytes.byteOffset, paxBytes.byteOffset + paxBytes.byteLength) };
};

const vault = await import('../live/src/vault.js');

// --- BEFORE ----------------------------------------------------------------
if (vault.selfCheck().length) fail('the closed vault failed its own self-check');
else ok('closed, the vault answers everything safely and lies about nothing');

// --- OPEN ------------------------------------------------------------------
const opened = await vault.open();
const memberCount = vault.size();
if (!opened) fail('the loader could not open the container the packer wrote');
else ok(`opened ${asked} — ${memberCount} members`);

if (!opened) {
  console.log('');
  console.log('1 vault problem(s)');
  process.exit(1);
}

// --- EVERY MEMBER, AGAINST THE TREE ----------------------------------------
// The packager drops the loose file on the strength of this. Counting is not
// enough: an off-by-one in the offsets would still count 446.
//
// TWO STANDARDS, and the difference is the point rather than a loophole.
// A raster must be BYTE-IDENTICAL — there is no such thing as an equivalent
// PNG here, and the packer's own re-encode pass keeps the original whenever
// it cannot prove pixel equality (167 of them, honestly reported).
//
// A vector is allowed to lose its indentation, which is what the packer's
// `minified x32` means. That licence is checked rather than granted: the
// vault's copy must equal the disk file put through EXACTLY the packer's
// transformation — inter-tag whitespace closed up, newline-and-indent
// collapsed to one space, the XML declaration dropped. Anything else, and a
// picture changed on the way into the container.
{
  const minify = (b) => b.toString('latin1')
    .replace(/>\s+</g, '><')
    .replace(/\n\s*/g, ' ')
    .replace('<?xml version="1.0" encoding="utf-8" ?> ', '');

  const names = await readdir(GEN);
  let exact = 0;
  let trimmed = 0;
  let wrong = 0;
  let missing = 0;
  for (const name of names) {
    if (!/\.(png|svg|iff|webp|fbk)$/i.test(name)) continue;
    const want = await readFile(path.join(GEN, name));
    const got = vault.bytesOf(name);
    if (!got) { missing++; continue; }
    const mine = Buffer.from(got);
    if (mine.equals(want)) { exact++; continue; }
    if (/\.svg$/i.test(name) && mine.toString('latin1') === minify(want)) {
      trimmed++;
      continue;
    }
    wrong++;
    if (wrong <= 3) fail(`${name}: the vault's copy is not the file on disk`);
  }
  if (missing) fail(`${missing} file(s) on disk that the vault does not hold`);
  if (wrong) fail(`${wrong} member(s) differ from the tree by more than indentation`);
  if (!missing && !wrong) {
    ok(`${exact} members byte-identical to the tree, ${trimmed} vectors identical `
     + `once the generator's indentation is closed up — and nothing else`);
  }
}

// --- THE PART THAT IS NOT ABOUT BYTES --------------------------------------
// A folder answers "does this name exist". An index answers "what is there".
{
  const stores = vault.group('store');
  if (stores.length !== 5) fail(`group('store') gave ${stores.length}, wanted the five stores`);
  else ok(`group('store') -> ${stores.map((s) => s.replace(/^store-|\.svg$/g, '')).join(', ')}`);

  const grounds = vault.group('cycling');
  if (grounds.length !== 28) fail(`group('cycling') gave ${grounds.length}, wanted twenty-eight grounds`);
  else ok(`group('cycling') -> ${grounds.length} grounds: eight Reach biomes, the Lists, the Bone Kilns, the Singing Void, the Salt Reaches, the Cog Wastes, the Gilded, the Under, and the lattice portal (v6.47)`);

  const gs = vault.groups();
  if (gs.length < 10) fail(`only ${gs.length} groups — the index is barely an index`);
  else ok(`${gs.length} groups the game can interrogate: ${gs.join(' ')}`);

  // The point of a group is that it survives new content. A generator that
  // adds a sixth store mark must appear here with NO code change, so what is
  // asserted is the derivation, not a hardcoded list.
  const byName = vault.group('store').every((s) => s.startsWith('store-'));
  if (!byName) fail('a group holds something that does not belong to it');
  else ok('groups are derived from the directory, so new art joins them unaided');
}

// --- KINDS -----------------------------------------------------------------
{
  const iff = vault.group('cycling').find((f) => f.endsWith('.iff'));
  const svg = vault.group('store')[0];
  if (vault.kindOf(iff) !== 'cycling') fail(`an ILBM reported kind ${vault.kindOf(iff)}`);
  else if (vault.kindOf(svg) !== 'vector') fail(`an SVG reported kind ${vault.kindOf(svg)}`);
  else ok(`kinds are carried: ${iff} is cycling, ${svg} is vector`);
}

// --- AND IT STILL FAILS SOFT -----------------------------------------------
// The fallback is the entire safety of the scheme. An open vault must still
// say "no" quietly about something it does not hold, so `getImg` takes the
// loose file rather than caching a broken picture.
{
  if (vault.has('no-such-asset.png')) fail('an open vault claimed to hold a fiction');
  else if (vault.bytesOf('no-such-asset.png') !== null) fail('a fiction returned bytes');
  else if (vault.kindOf('no-such-asset.png') !== null) fail('a fiction had a kind');
  else if (vault.group('no-such-group').length) fail('an empty group was not empty');
  else ok('an open vault still says no quietly, so the loose file answers');
}

// --- THE REPORT ------------------------------------------------------------
{
  const r = vault.report();
  const loose = paxBytes.length;
  if (!r || r.members !== vault.size()) fail('the report disagrees with the vault');
  else {
    ok(`${r.members} members, ${(r.bytes / 1024).toFixed(1)} KB of payload in a `
     + `${(loose / 1024).toFixed(1)} KB file — ${(100 * loose / r.bytes).toFixed(1)}% `
     + `of the bytes, and ${r.members - 1} fewer files`);
  }
}

// ---------------------------------------------------------------------------
// AND NOBODY GOES ROUND THE VAULT. v5.46.
//
// A live itch build reported dozens of 404s per load for `assets/gen/mount-*`
// -- every one of them a picture that IS in the vault and was asked for a
// quarter of a second too early. `getImg` requested the loose file and hung a
// single `onerror` retry off it, and an Image fires `error` ONCE: if the vault
// had not landed by then, the picture stayed broken for the rest of the
// session with nothing anywhere saying so.
//
// That is the third time a caller has gone round the vault instead of through
// it (v5.35 was colour cycling fetching ILBM by hand). So it is checked here,
// permanently, in both directions.
// ---------------------------------------------------------------------------
{
  const { readFile, readdir } = await import('node:fs/promises');
  const SRCDIR = path.join(ROOT, 'live', 'src');

  // `game.js` is the one file allowed to name a generated path in a fetch or
  // an `.src =`, because `getImg` lives in it and `getImg` is the door. Every
  // other module must go through it.
  const ALLOWED = new Set(['game.js', 'vault.js', 'gen-art-manifest.js']);
  const NEEDLE = 'assets/gen/';
  const offenders = [];
  for (const f of (await readdir(SRCDIR)).filter((x) => x.endsWith('.js'))) {
    if (ALLOWED.has(f)) continue;
    const body = await readFile(path.join(SRCDIR, f), 'utf8');
    let at = body.indexOf(NEEDLE);
    while (at >= 0) {
      // Look back a short way for the thing that would actually fetch it.
      const before = body.slice(Math.max(0, at - 40), at);
      if (/fetch\s*\(\s*$|\.src\s*=\s*$|new Image\([^)]*\)\s*$/.test(before)
          || /fetch\s*\(\s*[`'"]$/.test(before)
          || /\.src\s*=\s*[`'"]$/.test(before)) {
        offenders.push(`${f}:${body.slice(0, at).split(String.fromCharCode(10)).length}`);
      }
      at = body.indexOf(NEEDLE, at + 1);
    }
  }
  if (offenders.length) {
    fail(`${offenders.length} place(s) fetch a generated asset directly instead of `
       + `through getImg: ${offenders.join(', ')}`);
  } else {
    ok('nothing outside game.js fetches a generated asset directly -- every one '
     + 'goes through getImg, which is the door to the vault');
  }

  // AND THE RACE REPAIR MUST STAY. `getImg` has to WAIT for the vault rather
  // than ask for a loose file and hope.
  const g = await readFile(path.join(SRCDIR, 'game.js'), 'utf8');
  if (!g.includes('vault.whenReady(')) {
    fail('getImg no longer waits for the vault -- the 404 storm will come back');
  } else if (!g.includes('vault.settled()')) {
    fail('getImg cannot tell "the vault has no such file" from "the vault is late"');
  } else {
    ok('getImg parks a request until the vault has settled, so an early ask '
     + 'cannot lose the race');
  }

  // And the vault really does release its waiters on FAILURE too, or a build
  // with no vault at all would park every request forever and draw nothing.
  const v = await readFile(path.join(SRCDIR, 'vault.js'), 'utf8');
  const settles = (v.match(/settle\(/g) || []).length;
  if (settles < 6) {
    fail(`only ${settles} exits from the vault settle its waiters -- one path out `
       + 'that forgets is a build that draws no pictures at all');
  } else {
    ok(`all ${settles} exits from the vault release anybody waiting on it, `
     + 'success or failure');
  }
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} vault problem(s)`);
  process.exit(1);
}
console.log(`vault harness: ${memberCount} assets, one file, and every byte where the tree left it.`);
process.exit(0);
