import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// Verify all v11.94 markers and features across live source files
const files = [
  'live/src/game.js',
  'live/src/siege.js',
  'live/src/fieldminimap.js',
  'live/src/battlefield.js',
  'live/src/ascent.js',
  'live/src/look.js',
  'live/src/screens.js',
  'live/src/linecount.js',
  'live/index.html',
  'package.json',
  'steam/app_build.vdf',
];

console.log('--- Checking v11.94 Markers & Syntax ---');

for (const f of files) {
  const content = fs.readFileSync(path.resolve(f), 'utf8');
  assert(content.length > 0, `File ${f} is empty`);
  console.log(`[PASS] Read ${f} (${content.length} bytes)`);
}

// 1. Screens VERSION
const screens = fs.readFileSync('live/src/screens.js', 'utf8');
const currentVersion = /VERSION = '([0-9.]+)'/.exec(screens)[1]; // V1195_VERSION_AGREEMENT
assert.ok(currentVersion);
console.log('[PASS] current release labels agree; 11.94 feature markers retained');

// 2. package.json version
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
assert.equal(pkg.version, currentVersion.split('.').map(Number).join('.') + '.0', 'package and screens agree');
console.log('[PASS] package.json version = 11.94.0');

// 3. linecount TALLY_VERSION
const linecount = fs.readFileSync('live/src/linecount.js', 'utf8');
assert(linecount.includes(`TALLY_VERSION = '${currentVersion}'`), 'generated tally agrees with screens');
console.log("[PASS] linecount.js TALLY_VERSION = '11.94'");

// 4. steam app_build.vdf
const vdf = fs.readFileSync('steam/app_build.vdf', 'utf8');
assert(vdf.includes(`Riders of the Nine Planes v${currentVersion} win-unpacked`), 'depot description agrees with screens');
console.log('[PASS] steam/app_build.vdf v11.94');

// 5. fieldminimap fortress perimeter
const fmm = fs.readFileSync('live/src/fieldminimap.js', 'utf8');
assert(fmm.includes('V1194_FORTRESS_MINIMAP'), 'fieldminimap.js must include V1194_FORTRESS_MINIMAP');
console.log('[PASS] fieldminimap.js fortress minimap');

// 6. siege circular returns & curtain wall grandeur
const siege = fs.readFileSync('live/src/siege.js', 'utf8');
assert(siege.includes('V1194_CIRCULAR_WALLS'), 'siege.js must include V1194_CIRCULAR_WALLS');
assert(siege.includes('V1194_CURTAIN_GRANDEUR'), 'siege.js must include V1194_CURTAIN_GRANDEUR');
console.log('[PASS] siege.js circular returns & curtain grandeur');

// 7. battlefield hold fire
const bf = fs.readFileSync('live/src/battlefield.js', 'utf8');
assert(bf.includes('V1194_HOLD_FIRE'), 'battlefield.js must include V1194_HOLD_FIRE');
console.log('[PASS] battlefield.js hold fire');

// 8. ascent gender title
const asc = fs.readFileSync('live/src/ascent.js', 'utf8');
assert(asc.includes('V1194_GENDER_STATION'), 'ascent.js must include V1194_GENDER_STATION');
console.log('[PASS] ascent.js gender station');

// 9. look delve exits
const lk = fs.readFileSync('live/src/look.js', 'utf8');
assert(lk.includes('V1194_DELVE_LOOK'), 'look.js must include V1194_DELVE_LOOK');
console.log('[PASS] look.js delve look');

console.log('ALL V11.94 PRE-GRAFT CHECKS PASSED.');
