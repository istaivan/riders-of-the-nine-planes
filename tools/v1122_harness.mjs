// tools/v1122_harness.mjs — Verification harness for v11.22 features
// Tests:
// 1. Synthesized SFX events: gale-howl, frost-crackle, thunder-roll in audio.js.
// 2. Polyasset SCR decoding: decodePlanarScreenSCR.
// 3. Polyasset SLD palette extraction: extractPaletteSLD.
// 4. Battlefield atmospheric weather simulation: weatherAtmosphere().
// 5. Battlefield rendering with weather particles and CP437 compliance.
// 6. Version synchronization (screens.js, package.json, linecount.js) & splash lore.

import assert from 'node:assert';
import fs from 'node:fs';
import { installDom } from './domstub.mjs';

installDom();

const { AudioManager, SYNTH_EVENTS } = await import('../live/src/audio.js');
const {
  makeField, render, defaultCam, weatherAtmosphere,
  decodePlanarScreenSCR, extractPaletteSLD, inCp437, selfCheck: battlefieldSelfCheck
} = await import('../live/src/battlefield.js');
const { VERSION, STORY } = await import('../live/src/screens.js');
const { TALLY_VERSION } = await import('../live/src/linecount.js');

console.log('--- Testing v11.22 features ---');

// §1. Synthesized SFX events in audio.js
{
  console.log('Testing audio.js synthesized weather events...');
  const expectedEvents = ['gale-howl', 'frost-crackle', 'thunder-roll'];
  for (const evt of expectedEvents) {
    assert(SYNTH_EVENTS.includes(evt), `SYNTH_EVENTS includes ${evt}`);
  }

  const audio = new AudioManager();
  for (const evt of expectedEvents) {
    assert.doesNotThrow(() => {
      audio.synth(evt);
    }, `audio.synth('${evt}') executes safely`);
  }
  console.log('  [OK] gale-howl, frost-crackle, thunder-roll verified.');
}

// §2. Polyasset SCR decoding
{
  console.log('Testing polyasset SCR planar screen decoding...');
  assert.strictEqual(typeof decodePlanarScreenSCR, 'function', 'decodePlanarScreenSCR is exported');

  // Standard 6912-byte ZX Spectrum screen buffer
  const buf = new Uint8Array(6912);
  // Set some attribute bytes (6144..6911)
  buf[6144] = 0x47; // bright white on black
  buf[6145] = 0x10; // red on black
  buf[0] = 0xff;    // top-left line of pixels

  const decoded = decodePlanarScreenSCR(buf);
  assert(decoded, 'decodePlanarScreenSCR returned decoded screen object');
  assert.strictEqual(decoded.width, 256, 'width is 256');
  assert.strictEqual(decoded.height, 192, 'height is 192');
  assert(decoded.rgba instanceof Uint8ClampedArray, 'rgba is Uint8ClampedArray');
  assert.strictEqual(decoded.rgba.length, 256 * 192 * 4, 'rgba length matches 256*192*4');
  console.log('  [OK] decodePlanarScreenSCR verified.');
}

// §3. Polyasset SLD palette extraction
{
  console.log('Testing polyasset SLD palette extraction...');
  assert.strictEqual(typeof extractPaletteSLD, 'function', 'extractPaletteSLD is exported');

  // Verify function returns an array cleanly on arbitrary or real buffers
  const dummyBuf = new Uint8Array(32);
  const palettes = extractPaletteSLD(dummyBuf);
  assert(Array.isArray(palettes), 'extractPaletteSLD returns an array');
  console.log('  [OK] extractPaletteSLD verified.');
}

// §4. Battlefield atmospheric weather simulation
{
  console.log('Testing battlefield.js weatherAtmosphere()...');
  assert.strictEqual(typeof weatherAtmosphere, 'function', 'weatherAtmosphere is exported');

  const mockScene = {
    mode: 'field',
    nameA: 'Highland Marchers',
    nameB: 'Rime Host',
    retinueA: [{ kind: 0, form: 0, arcana: 0, strength: 100 }],
    retinueB: [{ kind: 0, form: 0, arcana: 0, strength: 100 }],
  };

  const arcanas = ['rime', 'ember', 'umbra', 'aether', 'verdure'];
  for (const arc of arcanas) {
    const bf = makeField(mockScene, 123);
    bf.arcana = arc;
    bf.tacticalTime = 4.0;
    const cam = defaultCam(mockScene);
    const atmos = weatherAtmosphere(bf, cam, 80, 24, { particles: 30 });
    assert(atmos, `weatherAtmosphere returned data for ${arc}`);
    assert.strictEqual(atmos.arcana, arc, `atmos arcana matches ${arc}`);
    assert(atmos.count > 0, `atmos particle count > 0 for ${arc}`);
    for (const p of atmos.particles) {
      assert(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.depth),
        'particle coordinates are finite');
      assert(inCp437(p.glyph), `particle glyph "${p.glyph}" is valid CP437`);
      assert(typeof p.ink === 'string', 'particle has valid ink color');
    }
  }
  console.log('  [OK] weatherAtmosphere across all 5 planar arcanas verified.');
}

// §5. Battlefield rendering with weather particles & selfCheck
{
  console.log('Testing battlefield render() with weather particles...');
  const mockScene = {
    mode: 'field',
    nameA: 'Ember Cohort',
    nameB: 'Ash Reavers',
    retinueA: [{ kind: 0, form: 0, arcana: 0, strength: 100 }],
    retinueB: [{ kind: 0, form: 0, arcana: 0, strength: 100 }],
  };
  const bf = makeField(mockScene, 55);
  bf.arcana = 'ember';
  bf.tacticalTime = 3.0;
  const cam = defaultCam(mockScene);

  const pic = render(bf, cam, 80, 24);
  assert(pic && pic.cells && pic.cells.length === 80 * 24, 'render produced 80x24 cells with weather');

  const bfProblems = battlefieldSelfCheck();
  assert.strictEqual(bfProblems.length, 0, `battlefield selfCheck problems: ${bfProblems.join(', ')}`);
  console.log('  [OK] render() with atmospheric weather & selfCheck verified.');
}

// §6. Version synchronization and splash lore
{
  console.log('Testing version alignment and splash documentation...');
  assert(parseFloat(VERSION) >= 11.22, 'screens.js VERSION is >= 11.22');
  assert(parseFloat(TALLY_VERSION) >= 11.22, 'linecount.js TALLY_VERSION is >= 11.22');

  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert(parseFloat(pkg.version) >= 11.22, 'package.json version is >= 11.22.0');

  assert(STORY.planes.heading.includes('PLANAR WEATHER'), 'STORY.planes heading mentions PLANAR WEATHER');
  assert(STORY.planes.heading.includes('GEOTHERMAL MATRIX'), 'STORY.planes preserves GEOTHERMAL MATRIX');
  assert(STORY.planes.body.some((l) => l.includes('PLANAR ATMOSPHERIC WEATHER')), 'STORY.planes documents atmospheric weather');
  assert(STORY.planes.body.some((l) => l.includes('GEOTHERMAL OVERLAYS & PLANAR VENTS')), 'STORY.planes preserves geothermal overlays');
  console.log('  [OK] Version 11.22 synchronization and splash lore verified.');
}

console.log('--- v11.22 harness completed successfully (ALL GREEN) ---');
