// tools/v1123_harness.mjs — Verification harness for v11.23 features
// Tests:
// 1. Synthesized SFX events: tack-clink, parchment-unroll, seal-stamp in audio.js.
// 2. Polyasset QOI heraldic badge generation & decoding: generateHeraldicBadgeQOI, decodeHeraldicBadgeQOI.
// 3. Polyasset PAX livery packaging & extraction: packHeraldicLiveryPAX, extractHeraldicLiveryPAX.
// 4. Retainer accoutrements equipment, removal, and prestige: ACCOUTREMENTS, equipAccoutrement, removeAccoutrement, companionPrestige.
// 5. Companions module selfCheck execution and consistency.
// 6. Version synchronization (screens.js, package.json, linecount.js) & splash lore.

import assert from 'node:assert';
import fs from 'node:fs';
import { installDom } from './domstub.mjs';

installDom();

const { AudioManager, SYNTH_EVENTS } = await import('../live/src/audio.js');
const {
  ACCOUTREMENTS, generateHeraldicBadgeQOI, decodeHeraldicBadgeQOI,
  packHeraldicLiveryPAX, extractHeraldicLiveryPAX, equipAccoutrement,
  removeAccoutrement, companionPrestige, makeCompanion, COMPANION_BY_ID,
  selfCheck: companionsSelfCheck
} = await import('../live/src/companions.js');
const { VERSION, STORY } = await import('../live/src/screens.js');
const { TALLY_VERSION } = await import('../live/src/linecount.js');

console.log('--- Testing v11.23 features ---');

// §1. Synthesized SFX events in audio.js
{
  console.log('Testing audio.js synthesized heraldic & retainer events...');
  const expectedEvents = ['tack-clink', 'parchment-unroll', 'seal-stamp'];
  for (const evt of expectedEvents) {
    assert(SYNTH_EVENTS.includes(evt), `SYNTH_EVENTS includes ${evt}`);
  }

  const audio = new AudioManager();
  for (const evt of expectedEvents) {
    assert.doesNotThrow(() => {
      audio.synth(evt);
    }, `audio.synth('${evt}') executes safely`);
  }
  console.log('  [OK] tack-clink, parchment-unroll, seal-stamp verified.');
}

// §2. Polyasset QOI Heraldic Badge Generation & Decoding
{
  console.log('Testing polyasset QOI heraldic badge generation & decoding...');
  assert.strictEqual(typeof generateHeraldicBadgeQOI, 'function', 'generateHeraldicBadgeQOI is exported');
  assert.strictEqual(typeof decodeHeraldicBadgeQOI, 'function', 'decodeHeraldicBadgeQOI is exported');

  const charges = ['cross', 'saltire', 'chevron', 'pale', 'fess', 'diamond'];
  for (const charge of charges) {
    const qoi = generateHeraldicBadgeQOI(charge, [218, 165, 32], [178, 34, 34], 8, 8);
    assert(qoi instanceof Uint8Array, `generated ${charge} is Uint8Array`);
    // Magic bytes: qoif
    assert.strictEqual(qoi[0], 0x71, 'qoif byte 0');
    assert.strictEqual(qoi[1], 0x6f, 'qoif byte 1');
    assert.strictEqual(qoi[2], 0x69, 'qoif byte 2');
    assert.strictEqual(qoi[3], 0x66, 'qoif byte 3');
    // End marker: 0,0,0,0,0,0,0,1
    const end = qoi.slice(-8);
    assert.deepStrictEqual(Array.from(end), [0, 0, 0, 0, 0, 0, 0, 1], 'valid QOI end marker');

    const decoded = decodeHeraldicBadgeQOI(qoi);
    assert.strictEqual(decoded.width, 8, 'decoded width is 8');
    assert.strictEqual(decoded.height, 8, 'decoded height is 8');
    assert.strictEqual(decoded.rgba.length, 8 * 8 * 4, 'decoded rgba length is 256 bytes');
  }
  console.log('  [OK] QOI badge generation and decoding across all charges verified.');
}

// §3. Polyasset PAX Livery Packaging & Extraction
{
  console.log('Testing polyasset PAX livery packaging & extraction...');
  assert.strictEqual(typeof packHeraldicLiveryPAX, 'function', 'packHeraldicLiveryPAX is exported');
  assert.strictEqual(typeof extractHeraldicLiveryPAX, 'function', 'extractHeraldicLiveryPAX is exported');

  const payload = generateHeraldicBadgeQOI('cross', [255, 215, 0], [139, 0, 0], 8, 8);
  const paxBuf = packHeraldicLiveryPAX('crest_cross.qoi', payload);
  assert(paxBuf instanceof Uint8Array, 'paxBuf is Uint8Array');
  assert(paxBuf.length > 50, 'paxBuf contains ZIP headers');
  // Check ZIP magic
  assert.strictEqual(paxBuf[0], 0x50, 'PK 0x50');
  assert.strictEqual(paxBuf[1], 0x4b, 'PK 0x4b');

  const extracted = extractHeraldicLiveryPAX(paxBuf, 'crest_cross.qoi');
  assert(extracted, 'extracted payload exists');
  assert.strictEqual(extracted.length, payload.length, 'extracted length matches original');
  assert.deepStrictEqual(Array.from(extracted), Array.from(payload), 'extracted bytes match original');

  console.log('  [OK] PAX livery packaging and extraction verified.');
}

// §4. Retainer Accoutrements Equipment & Prestige
{
  console.log('Testing retainer accoutrements equipment & prestige...');
  const expectedItems = ['mantle', 'signet', 'pennon', 'baldric', 'gorget'];
  for (const id of expectedItems) {
    assert(ACCOUTREMENTS[id], `ACCOUTREMENTS carries ${id}`);
    assert(ACCOUTREMENTS[id].prestige > 0, `${id} carries positive prestige`);
  }

  const footman = makeCompanion(COMPANION_BY_ID.footman);
  const baseAtk = footman.atk;
  const basePrestige = companionPrestige(footman);

  equipAccoutrement(footman, 'mantle');
  assert.strictEqual(footman.accoutrements.length, 1, 'equipped mantle');
  assert.strictEqual(footman.atk, baseAtk + ACCOUTREMENTS.mantle.bonusAtk, 'attack increased by mantle bonus');
  assert.strictEqual(companionPrestige(footman), basePrestige + ACCOUTREMENTS.mantle.prestige, 'prestige increased');

  equipAccoutrement(footman, 'signet');
  assert.strictEqual(footman.accoutrements.length, 2, 'equipped signet');
  assert.strictEqual(companionPrestige(footman), basePrestige + ACCOUTREMENTS.mantle.prestige + ACCOUTREMENTS.signet.prestige, 'prestige compounded');

  removeAccoutrement(footman, 'mantle');
  assert.strictEqual(footman.accoutrements.length, 1, 'removed mantle');
  assert.strictEqual(footman.atk, baseAtk, 'attack reverted');

  console.log('  [OK] equipAccoutrement, removeAccoutrement and companionPrestige verified.');
}

// §5. Companions selfCheck
{
  console.log('Testing companions selfCheck()...');
  const problems = companionsSelfCheck();
  assert.deepStrictEqual(problems, [], `companions selfCheck passed with 0 problems: ${problems.join('; ')}`);
  console.log('  [OK] companions selfCheck verified (0 problems).');
}

// §6. Version Synchronization & Documentation
{
  console.log('Testing version alignment and splash documentation...');
  assert(parseFloat(VERSION) >= 11.23, `screens.js VERSION is >= 11.23 (got ${VERSION})`);

  const pkgJson = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert(parseFloat(pkgJson.version) >= 11.23, `package.json version is >= 11.23 (got ${pkgJson.version})`);

  assert(parseFloat(TALLY_VERSION) >= 11.23, `linecount.js TALLY_VERSION is >= 11.23 (got ${TALLY_VERSION})`);

  assert(STORY.retinue, 'STORY.retinue splash exists');
  assert(STORY.retinue.heading.includes('HERALDIC LIVERY & ACCOUTREMENTS'), 'STORY.retinue mentions Heraldic Livery & Accoutrements');
  const text = STORY.retinue.body.join(' ');
  assert(text.includes('HERALDIC LIVERY & ACCOUTREMENTS'), 'retinue body documents Heraldic Livery');
  assert(text.includes('.pax') && text.includes('.qoi'), 'retinue body documents .pax and .qoi formats');

  console.log('  [OK] Version 11.23 synchronization and splash lore verified.');
}

console.log('--- v11.23 harness completed successfully (ALL GREEN) ---');
