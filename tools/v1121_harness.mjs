// tools/v1121_harness.mjs — Verification harness for v11.21 features
// Tests:
// 1. Synthesized SFX events: palisade-creak, sconce-flare, drawbridge-drop in audio.js.
// 2. Polyasset DXF generation & parsing: generateFortificationDXF & parseDXFGeometry.
// 3. 3D Fortification Projection in battlefield.js: fortifications().
// 4. Fortification rendering and CP437 compliance in battlefield.js.
// 5. Holding defense rating & self-checks in holding.js.
// 6. Version synchronization (screens.js, package.json, linecount.js) & splash lore.

import assert from 'node:assert';
import fs from 'node:fs';
import { installDom } from './domstub.mjs';

installDom();

const { AudioManager, SYNTH_EVENTS } = await import('../live/src/audio.js');
const {
  makeField, render, defaultCam, generateFortificationDXF, parseDXFGeometry,
  fortifications, inCp437, selfCheck: battlefieldSelfCheck
} = await import('../live/src/battlefield.js');
const { FORTIFICATIONS, holdingDefense, selfCheck: holdingSelfCheck } = await import('../live/src/holding.js');
const { VERSION, STORY } = await import('../live/src/screens.js');
const { TALLY_VERSION } = await import('../live/src/linecount.js');

console.log('--- Testing v11.21 features ---');

// §1. Synthesized SFX events in audio.js
{
  console.log('Testing audio.js synthesized fortification events...');
  const expectedEvents = ['palisade-creak', 'sconce-flare', 'drawbridge-drop'];
  for (const evt of expectedEvents) {
    assert(SYNTH_EVENTS.includes(evt), `SYNTH_EVENTS includes ${evt}`);
  }

  const audio = new AudioManager();
  for (const evt of expectedEvents) {
    assert.doesNotThrow(() => {
      audio.synth(evt);
    }, `audio.synth('${evt}') executes safely`);
  }
  console.log('  [OK] palisade-creak, sconce-flare, drawbridge-drop verified.');
}

// §2. Polyasset DXF generation & parsing
{
  console.log('Testing DXF fortification generation & parsing...');
  assert.strictEqual(typeof generateFortificationDXF, 'function', 'generateFortificationDXF is exported');
  assert.strictEqual(typeof parseDXFGeometry, 'function', 'parseDXFGeometry is exported');

  const fortTypes = ['palisade', 'sconce', 'ravelin', 'bastion'];
  for (const t of fortTypes) {
    const dxf = generateFortificationDXF(t, 24, 8);
    assert(typeof dxf === 'string' && dxf.includes('ENTITIES') && dxf.includes('EOF'), `DXF generated for ${t}`);
    const parsed = parseDXFGeometry(dxf);
    assert(parsed && Array.isArray(parsed.lines) && Array.isArray(parsed.circles) && Array.isArray(parsed.polys),
      `DXF parsed structure valid for ${t}`);
    assert(parsed.lines.length > 0 || parsed.polys.length > 0, `Geometry contains entities for ${t}`);
  }
  console.log('  [OK] generateFortificationDXF and parseDXFGeometry verified.');
}

// §3. 3D Fortification Projection in battlefield.js
{
  console.log('Testing battlefield.js fortifications projection...');
  assert.strictEqual(typeof fortifications, 'function', 'fortifications is exported');

  const mockScene = {
    mode: 'field',
    nameA: 'Keep Garrison',
    nameB: 'Rival Host',
    retinueA: [{ kind: 0, form: 0, arcana: 0, strength: 100 }],
    retinueB: [{ kind: 0, form: 0, arcana: 0, strength: 100 }],
  };
  const bf = makeField(mockScene, 42);
  bf.fortification = 'bastion';
  bf.defending = true;
  bf.defendingSide = 'left';

  const cam = defaultCam(mockScene);
  const projected = fortifications(bf, cam, 80, 24);
  assert(projected, 'fortifications returned projected geometry');
  assert.strictEqual(projected.kind, 'bastion', 'projected kind matches bastion');
  assert(projected.lines.length > 0, 'bastion has projected lines');
  assert(projected.sconces.length > 0, 'bastion has projected sconces');
  assert(projected.count > 0, 'bastion total count > 0');

  // Verify sconce properties
  const sc0 = projected.sconces[0];
  assert(Number.isFinite(sc0.x) && Number.isFinite(sc0.y) && Number.isFinite(sc0.depth),
    'sconce coordinates projected as finite numbers');
  assert(inCp437(sc0.glyph), 'sconce glyph is valid CP437');
  console.log('  [OK] fortifications projection verified.');
}

// §4. Fortification Rendering & CP437 compliance
{
  console.log('Testing battlefield render() with fortifications...');
  const mockScene = {
    mode: 'field',
    nameA: 'Redoubt Watch',
    nameB: 'Assailants',
    retinueA: [{ kind: 0, form: 0, arcana: 0, strength: 100 }],
    retinueB: [{ kind: 0, form: 0, arcana: 0, strength: 100 }],
  };
  const bf = makeField(mockScene, 77);
  bf.fortification = 'palisade';
  bf.defending = true;
  const cam = defaultCam(mockScene);

  const pic = render(bf, cam, 80, 24);
  assert(pic && pic.cells && pic.cells.length === 80 * 24, 'render produced 80x24 cells');

  const bfProblems = battlefieldSelfCheck();
  assert.strictEqual(bfProblems.length, 0, `battlefield selfCheck problems: ${bfProblems.join(', ')}`);
  console.log('  [OK] battlefield rendering & selfCheck verified.');
}

// §5. Holding defense rating & self-checks in holding.js
{
  console.log('Testing holding.js FORTIFICATIONS and holdingDefense...');
  assert(FORTIFICATIONS.palisade, 'FORTIFICATIONS.palisade defined');
  assert(FORTIFICATIONS.sconce, 'FORTIFICATIONS.sconce defined');
  assert(FORTIFICATIONS.ravelin, 'FORTIFICATIONS.ravelin defined');
  assert(FORTIFICATIONS.bastion, 'FORTIFICATIONS.bastion defined');

  const baseDef = holdingDefense({ garrisonStrength: 20 });
  assert.strictEqual(baseDef.kind, 'none', 'default holding has kind none');
  assert.strictEqual(baseDef.totalPower, 20, 'base totalPower is 20');

  const fortified = holdingDefense({ garrisonStrength: 20, fortification: 'ravelin', seat: true });
  assert.strictEqual(fortified.kind, 'ravelin', 'fortified holding has kind ravelin');
  assert(fortified.mult > 1.6, 'seat ravelin has mult > 1.6');
  assert(fortified.totalPower > 40, `fortified totalPower (${fortified.totalPower}) > 40`);

  const holdingProblems = holdingSelfCheck();
  assert.strictEqual(holdingProblems.length, 0, `holding selfCheck problems: ${holdingProblems.join(', ')}`);
  console.log('  [OK] holdingDefense and holding selfCheck verified.');
}

// §6. Version synchronization and splash lore
{
  console.log('Testing version alignment and splash documentation...');
  assert(parseFloat(VERSION) >= 11.21, 'screens.js VERSION is >= 11.21');
  assert(parseFloat(TALLY_VERSION) >= 11.21, 'linecount.js TALLY_VERSION is >= 11.21');

  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert(parseFloat(pkg.version) >= 11.21, 'package.json version is >= 11.21.0');

  assert(STORY.holding.heading.includes('FORTIFICATIONS'), 'STORY.holding heading mentions FORTIFICATIONS');
  assert(STORY.holding.heading.includes('TERRITORIAL DEFENSE'), 'STORY.holding preserves TERRITORIAL DEFENSE');
  assert(STORY.holding.body.some((l) => l.includes('POLYASSET DXF FORTIFICATIONS')), 'STORY.holding documents DXF fortifications');
  assert(STORY.holding.body.some((l) => l.includes('TERRITORIAL DEFENSE CYCLE')), 'STORY.holding preserves TERRITORIAL DEFENSE CYCLE');
  console.log('  [OK] Version 11.21 synchronization and splash lore verified.');
}

console.log('--- v11.21 harness completed successfully (ALL GREEN) ---');
