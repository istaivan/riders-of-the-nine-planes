// tools/v1119_harness.mjs — Verification harness for v11.19 features
// Tests:
// 1. Direct Audio (.doa) and Grain Ledger (.gld) decoders and playback in audio.js.
// 2. Synthesized SFX events: geothermal-vent, planar-rumble, clash-volley, banner-wave in audio.js.
// 3. Geothermal Overlay (.geo) decoder, renderer, and sampling in terrain.js.
// 4. Thermal matrix generation and vent triggers in game.js.
// 5. screens.js version & splash screen updates.

import assert from 'node:assert';
import { installDom } from './domstub.mjs';

installDom();

// Import polyasset decoders into runtime
await import('../live/polyasset/gld.js');
await import('../live/polyasset/doa.js');
await import('../live/polyasset/geo.js');

const { AudioManager, decodeDOA, decodeGLD, SYNTH_EVENTS } = await import('../live/src/audio.js');
const { decodeThermalOverlay, renderThermalField, geothermalAt } = await import('../live/src/terrain.js');
const { VERSION, STORY } = await import('../live/src/screens.js');
const { Game } = await import('../live/src/game.js');

console.log('--- Testing v11.19 features ---');

// §1. Audio decoders for Direct Audio (.doa) and Grain Ledger (.gld)
{
  console.log('Testing audio.js decodeDOA & decodeGLD...');
  assert.strictEqual(typeof decodeDOA, 'function', 'decodeDOA is exported');
  assert.strictEqual(typeof decodeGLD, 'function', 'decodeGLD is exported');

  // Test DOA decode with valid DOA1 header (raw mode)
  // n = 8 samples, plen = 4 bytes (8 nibbles)
  const doaBuf = new Uint8Array(28);
  doaBuf[0] = 0x44; doaBuf[1] = 0x4F; doaBuf[2] = 0x41; doaBuf[3] = 0x31; // DOA1
  doaBuf[4] = 0; // ver
  doaBuf[5] = 0; // mode raw
  doaBuf[6] = 0; doaBuf[7] = 1; // channels = 1
  doaBuf[8] = 0; doaBuf[9] = 0; doaBuf[10] = 0x56; doaBuf[11] = 0x22; // rate = 22050
  doaBuf[12] = 0; doaBuf[13] = 0; doaBuf[14] = 0; doaBuf[15] = 8; // n = 8
  // channel 0 header: pred=0, idx=0, plen=4
  doaBuf[16] = 0; doaBuf[17] = 0;
  doaBuf[18] = 0; doaBuf[19] = 0;
  doaBuf[20] = 0; doaBuf[21] = 0; doaBuf[22] = 0; doaBuf[23] = 4;
  // payload: 4 bytes of IMA nibbles at offset 24..27
  doaBuf[24] = 0x12; doaBuf[25] = 0x34; doaBuf[26] = 0x56; doaBuf[27] = 0x78;

  const decodedDOA = decodeDOA(doaBuf);
  assert(decodedDOA, 'decodeDOA returned decoded audio object');
  assert.strictEqual(decodedDOA.channels, 1, 'channels == 1');
  assert.strictEqual(decodedDOA.rate, 22050, 'rate == 22050');
  assert(decodedDOA.pcm instanceof Int16Array, 'pcm is Int16Array');
  assert.strictEqual(decodedDOA.pcm.length, 8, 'pcm length == 8');

  // Test GLD decode with valid GLD1 header
  // rate=22050, ch=1, grain=4, nunique=1, nseq=1 => 33 bytes
  const gldBuf = new Uint8Array(33);
  gldBuf[0] = 71; gldBuf[1] = 76; gldBuf[2] = 68; gldBuf[3] = 49; gldBuf[4] = 1;
  const gldView = new DataView(gldBuf.buffer);
  gldView.setUint32(5, 22050, false); // rate
  gldView.setUint16(9, 1, false);     // ch
  gldView.setUint16(11, 4, false);    // grain
  gldView.setUint32(13, 1, false);    // nunique
  gldView.setUint32(17, 1, false);    // nseq
  // 8 bytes of grain PCM data at offset 21
  for (let k = 0; k < 4; k++) gldView.setInt16(21 + k * 2, k * 1000, true);
  // sequence index at offset 29
  gldView.setUint32(29, 0, false);

  const decodedGLD = decodeGLD(gldBuf);
  assert(decodedGLD, 'decodeGLD returned ledger object');
  assert.strictEqual(decodedGLD.channels, 1, 'channels == 1');
  assert.strictEqual(decodedGLD.rate, 22050, 'rate == 22050');
  assert(decodedGLD.pcm instanceof Int16Array, 'pcm is Int16Array');
  assert.strictEqual(decodedGLD.pcm.length, 4, 'pcm length == 4');

  console.log('  [OK] decodeDOA & decodeGLD binary decoding verified.');
}

// §2. Synthesized SFX events in audio.js
{
  console.log('Testing synthesized SFX events in audio.js...');
  const expectedEvents = ['geothermal-vent', 'planar-rumble', 'clash-volley', 'banner-wave'];
  for (const evt of expectedEvents) {
    assert(SYNTH_EVENTS.includes(evt), `SYNTH_EVENTS includes ${evt}`);
  }

  const audio = new AudioManager();
  for (const evt of expectedEvents) {
    assert.doesNotThrow(() => {
      audio.synth(evt);
    }, `audio.synth('${evt}') executes safely`);
  }
  console.log('  [OK] Synthesized SFX events (geothermal-vent, planar-rumble, clash-volley, banner-wave) verified.');
}

// §3. Geothermal Overlay (.geo) in terrain.js
{
  console.log('Testing terrain.js decodeThermalOverlay, renderThermalField & geothermalAt...');
  assert.strictEqual(typeof decodeThermalOverlay, 'function', 'decodeThermalOverlay is exported');
  assert.strictEqual(typeof renderThermalField, 'function', 'renderThermalField is exported');
  assert.strictEqual(typeof geothermalAt, 'function', 'geothermalAt is exported');

  const width = 16;
  const height = 16;
  const geoBuf = new Uint8Array(11 + width * height);
  // Magic: 'GEO1'
  geoBuf[0] = 0x47; geoBuf[1] = 0x45; geoBuf[2] = 0x4F; geoBuf[3] = 0x31;
  geoBuf[4] = 1; // ver
  geoBuf[5] = (width >> 8) & 0xff; geoBuf[6] = width & 0xff;
  geoBuf[7] = (height >> 8) & 0xff; geoBuf[8] = height & 0xff;
  geoBuf[9] = 1;  // cell
  geoBuf[10] = 0; // flags
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      geoBuf[11 + y * width + x] = ((x + y) * 8) % 256;
    }
  }

  const overlay = decodeThermalOverlay(geoBuf);
  assert(overlay, 'decodeThermalOverlay returned overlay object');
  assert.strictEqual(overlay.width, width, `overlay width == ${width}`);
  assert.strictEqual(overlay.height, height, `overlay height == ${height}`);
  assert(overlay.heat instanceof Uint8Array, 'overlay heat is Uint8Array');

  const val55 = geothermalAt(overlay, 5, 5);
  assert(typeof val55 === 'number' && val55 >= 0 && val55 <= 255, 'geothermalAt returned heat byte');

  const img = renderThermalField(overlay);
  assert(img && img.rgba instanceof Uint8ClampedArray, 'renderThermalField produced RGBA image');
  assert.strictEqual(img.rgba.length, width * height * 4, 'RGBA length matches width * height * 4');
  console.log('  [OK] Geothermal overlay decoding, sampling, and rendering verified.');
}

// §4. Game.prototype.generateThermalField and vent mechanics
{
  console.log('Testing Game.prototype.generateThermalField...');
  assert.strictEqual(typeof Game.prototype.generateThermalField, 'function', 'generateThermalField defined on Game');

  const g = Object.create(Game.prototype);
  g.planeDef = { id: 'ember_wastes', name: 'Ember Wastes' };
  g.depth = 1;
  g.mapW = 32;
  g.mapH = 32;

  const field = g.generateThermalField(32, 32);
  assert(field, 'generateThermalField produced a field');
  assert.strictEqual(field.width, 32, 'field.width == 32');
  assert.strictEqual(field.height, 32, 'field.height == 32');
  assert(field.heat instanceof Uint8Array, 'field.heat is Uint8Array');
  assert.strictEqual(field.heat.length, 32 * 32, 'field heat length == 1024');

  // Test vent threshold detection
  let hasHighVent = false;
  for (let i = 0; i < field.heat.length; i++) {
    if (field.heat[i] >= 180) {
      hasHighVent = true;
      break;
    }
  }
  assert(hasHighVent, 'generated field contains active vent tiles (intensity >= 180)');
  console.log('  [OK] Game thermal field generation and vent mechanics verified.');
}

// §5. screens.js updates
{
  console.log('Testing screens.js version & splash updates...');
  assert(parseFloat(VERSION) >= 11.19, 'VERSION is >= 11.19');
  assert(STORY.planes.heading.includes('GEOTHERMAL MATRIX'), 'STORY.planes heading updated');
  assert(STORY.planes.body.some((l) => l.includes('GEOTHERMAL OVERLAYS & PLANAR VENTS')), 'STORY.planes mentions geothermal overlays');
  console.log('  [OK] screens.js VERSION and splash screen verified.');
}

console.log('--- v11.19 harness completed successfully ---');
