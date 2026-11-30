// tools/v1124_harness.mjs — Verification harness for v11.24 features
// Tests:
// 1. Synthesized SFX events: choral-drone, monolith-hum, glyph-resonate in audio.js.
// 2. Polyasset FBK binary inscription generation: generatePlanarInscriptionFBK.
// 3. Polyasset FBK decoding: decodePlanarInscriptionFBK.
// 4. Inscription chambers and reader: INSCRIPTION_CHAMBERS, readPlanarInscription.
// 5. Library module selfCheck execution and consistency.
// 6. Version synchronization (screens.js, package.json, linecount.js) & splash lore.

import assert from 'node:assert';
import fs from 'node:fs';
import { installDom } from './domstub.mjs';

installDom();

const { AudioManager, SYNTH_EVENTS } = await import('../live/src/audio.js');
const {
  generatePlanarInscriptionFBK, decodePlanarInscriptionFBK,
  INSCRIPTION_CHAMBERS, readPlanarInscription, selfCheck: librarySelfCheck
} = await import('../live/src/library.js');
const { VERSION, STORY } = await import('../live/src/screens.js');
const { TALLY_VERSION } = await import('../live/src/linecount.js');

console.log('--- Testing v11.24 features ---');

// §1. Synthesized SFX events in audio.js
{
  console.log('Testing audio.js synthesized choral and inscription events...');
  const expectedEvents = ['choral-drone', 'monolith-hum', 'glyph-resonate'];
  for (const evt of expectedEvents) {
    assert(SYNTH_EVENTS.includes(evt), `SYNTH_EVENTS includes ${evt}`);
  }

  const audio = new AudioManager();
  for (const evt of expectedEvents) {
    assert.doesNotThrow(() => {
      audio.synth(evt);
    }, `audio.synth('${evt}') executes safely`);
  }
  console.log('  [OK] choral-drone, monolith-hum, glyph-resonate verified.');
}

// §2. Polyasset FBK Binary Inscription Generation
{
  console.log('Testing polyasset FBK binary inscription generation...');
  assert.strictEqual(typeof generatePlanarInscriptionFBK, 'function', 'generatePlanarInscriptionFBK is exported');

  const arcanas = ['terrene', 'pyro', 'cryo', 'electro', 'void'];
  for (const arc of arcanas) {
    const fbk = generatePlanarInscriptionFBK('Ω', arc, 16, 16, 4);
    assert(fbk instanceof Uint8Array, 'fbk is Uint8Array');
    // Magic 'FBK1'
    assert.strictEqual(fbk[0], 0x46, 'magic F');
    assert.strictEqual(fbk[1], 0x42, 'magic B');
    assert.strictEqual(fbk[2], 0x4b, 'magic K');
    assert.strictEqual(fbk[3], 0x31, 'magic 1');
    assert.strictEqual(fbk[4], 1, 'version 1');
    assert.strictEqual(fbk[5] & 2, 2, 'looping flag set');
    assert.strictEqual(fbk[7], 4, '4 frames');
  }
  console.log('  [OK] generatePlanarInscriptionFBK verified across planar arcanas.');
}

// §3. Polyasset FBK Inscription Decoding
{
  console.log('Testing polyasset FBK decoding...');
  assert.strictEqual(typeof decodePlanarInscriptionFBK, 'function', 'decodePlanarInscriptionFBK is exported');

  const fbk = generatePlanarInscriptionFBK('☼', 'pyro', 16, 16, 4);
  const decoded = decodePlanarInscriptionFBK(fbk);
  assert(decoded, 'decoded object returned');
  assert.strictEqual(decoded.width, 16, 'width is 16');
  assert.strictEqual(decoded.height, 16, 'height is 16');
  assert.strictEqual(decoded.nFrames, 4, 'nFrames is 4');
  assert.strictEqual(decoded.loop, true, 'loop is true');
  assert.strictEqual(decoded.frames.length, 4, '4 frames decoded');
  for (const frame of decoded.frames) {
    assert.strictEqual(frame.width, 16, 'frame width is 16');
    assert.strictEqual(frame.height, 16, 'frame height is 16');
    assert.strictEqual(frame.rgba.length, 16 * 16 * 4, 'frame RGBA is 1024 bytes');
  }
  console.log('  [OK] decodePlanarInscriptionFBK verified.');
}

// §4. Inscription Chambers & Reader
{
  console.log('Testing inscription chambers and reader...');
  assert(INSCRIPTION_CHAMBERS.aleph, 'aleph chamber exists');
  assert(INSCRIPTION_CHAMBERS.pyro, 'pyro chamber exists');
  assert(INSCRIPTION_CHAMBERS.cryo, 'cryo chamber exists');
  assert(INSCRIPTION_CHAMBERS.electro, 'electro chamber exists');
  assert(INSCRIPTION_CHAMBERS.void, 'void chamber exists');

  for (const key in INSCRIPTION_CHAMBERS) {
    const res = readPlanarInscription(key);
    assert(res, `readPlanarInscription('${key}') returned result`);
    assert(res.chamber, 'chamber metadata present');
    assert(res.fbkBuffer instanceof Uint8Array, 'fbkBuffer present');
    assert(res.decoded && res.decoded.frames.length === 4, 'decoded frames present');
  }
  console.log('  [OK] INSCRIPTION_CHAMBERS and readPlanarInscription verified.');
}

// §5. Library Module selfCheck
{
  console.log('Testing library selfCheck()...');
  const problems = librarySelfCheck();
  assert.deepStrictEqual(problems, [], `library selfCheck passed with 0 problems: ${problems.join('; ')}`);
  console.log('  [OK] library selfCheck verified (0 problems).');
}

// §6. Version Synchronization & Documentation
{
  console.log('Testing version alignment and splash documentation...');
  assert(parseFloat(VERSION) >= 11.24, `screens.js VERSION is >= 11.24 (got ${VERSION})`);

  const pkgJson = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert(parseFloat(pkgJson.version) >= 11.24, `package.json version is >= 11.24 (got ${pkgJson.version})`);

  assert(parseFloat(TALLY_VERSION) >= 11.24, `linecount.js TALLY_VERSION is >= 11.24 (got ${TALLY_VERSION})`);

  assert(STORY.stair, 'STORY.stair splash exists');
  assert(STORY.stair.heading.includes('ANCIENT INSCRIPTIONS'), 'STORY.stair mentions Ancient Inscriptions');
  const text = STORY.stair.body.join(' ');
  assert(text.includes('ANCIENT PLANAR INSCRIPTIONS'), 'stair body documents Ancient Planar Inscriptions');
  assert(text.includes('.fbk'), 'stair body documents .fbk format');

  console.log('  [OK] Version 11.24 synchronization and splash lore verified.');
}

console.log('--- v11.24 harness completed successfully (ALL GREEN) ---');
