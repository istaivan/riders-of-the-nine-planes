// tools/v1120_harness.mjs — Verification harness for v11.20 features
// Tests:
// 1. Synthesized SFX events: horn-call, banner-flutter, victory-cheer in audio.js.
// 2. War Regalia, Standards & Tactical Morale Aura in fieldcraft.js.
// 3. War Regalia crests, standards rendering, and rout thresholds in battlefield.js.
// 4. Regalia metadata and propagation in cutaway.js.
// 5. Tactical resolve modifiers in battle.js fightTwin.
// 6. Version synchronization (screens.js, package.json, linecount.js) & splash lore.

import assert from 'node:assert';
import fs from 'node:fs';
import { installDom } from './domstub.mjs';

installDom();

const { AudioManager, SYNTH_EVENTS } = await import('../live/src/audio.js');
const { moraleTick, bannerMoraleAura, selfCheck: fieldcraftSelfCheck, MORALE } = await import('../live/src/fieldcraft.js');   // V1156 — MORALE.routShare
const { makeField, advanceTactical, render, defaultCam, WAR_REGALIA_CRESTS, inCp437, selfCheck: battlefieldSelfCheck } = await import('../live/src/battlefield.js');
const { regaliaOf, wingFigure, columnScene, fieldScene, yourRank } = await import('../live/src/cutaway.js');
const { fightTwin } = await import('../live/src/battle.js');
const { VERSION, STORY } = await import('../live/src/screens.js');
const { TALLY_VERSION } = await import('../live/src/linecount.js');

console.log('--- Testing v11.20 features ---');

// §1. Synthesized SFX events in audio.js
{
  console.log('Testing audio.js synthesized events...');
  const expectedEvents = ['horn-call', 'banner-flutter', 'victory-cheer'];
  for (const evt of expectedEvents) {
    assert(SYNTH_EVENTS.includes(evt), `SYNTH_EVENTS includes ${evt}`);
  }

  const audio = new AudioManager();
  for (const evt of expectedEvents) {
    assert.doesNotThrow(() => {
      audio.synth(evt);
    }, `audio.synth('${evt}') executes safely`);
  }
  console.log('  [OK] horn-call, banner-flutter, victory-cheer verified.');
}

// §2. War Regalia & Tactical Morale Aura in fieldcraft.js
{
  console.log('Testing fieldcraft.js banner morale aura & rout resistance...');
  assert.strictEqual(typeof bannerMoraleAura, 'function', 'bannerMoraleAura is exported');

  const mk = (side, i, kind, x, z, extra = {}) => Object.assign({
    side, i, fig: { kind, name: `${side}${i}` }, men: 1000, men0: 1000, ax: x, az: z,
    dir: side === 'left' ? 1 : -1, broken: false
  }, extra);

  const commanderUnit = mk('left', 0, 0, 0, 0, {
    isCommander: true,
    regalia: { aura: 0.10, isCommander: true, crest: '☼' }
  });
  const nearSquad = mk('left', 1, 0, 4, 0, { morale: 1.0 });
  const farSquad = mk('left', 2, 0, 20, 0, { morale: 1.0 });

  const bf = {
    tacticalTime: 5,
    left: [commanderUnit, nearSquad, farSquad],
    right: [],
    units: [commanderUnit, nearSquad, farSquad],
  };

  moraleTick(bf, 1.0);

  // nearSquad is within 4 paces (< 12), should receive banner aura
  assert.strictEqual(nearSquad.bannerResolve, 0.10, 'nearSquad received 0.10 banner resolve aura');
  assert.strictEqual(bannerMoraleAura(bf, nearSquad), 0.10, 'bannerMoraleAura helper returned 0.10');

  // farSquad is 20 paces away (> 12), should have 0 bannerResolve
  assert.strictEqual(farSquad.bannerResolve, 0, 'farSquad beyond 12 paces receives 0 aura');
  assert.strictEqual(bannerMoraleAura(bf, farSquad), 0, 'bannerMoraleAura helper returned 0 for distant squad');

  // Test rout resistance: near squad suffers attenuated rout shock from a routing neighbour
  const brokenAlly = mk('left', 3, 0, 6, 0, { broken: true, _routAt: 5.1 });
  const testBf = {
    tacticalTime: 5.2,
    left: [commanderUnit, nearSquad, brokenAlly],
    right: [],
    units: [commanderUnit, nearSquad, brokenAlly],
  };
  nearSquad._routsFelt = null;
  nearSquad.morale = 1.0;
  nearSquad.bannerResolve = 0.10;
  moraleTick(testBf, 0.05);
  // Unattenuated rout shock was a flat 0.12; since v11.56 (V1156_FRONTAGE_ADOPTED) it is the routing company's share of
  // its host (0.48 x men0 / host men0, 0.03 to 0.24: a third of this three-company host shakes 0.16). The banner's 0.10
  // still damps it to 0.9 of that, which is what this fixture proves.
  const hostMen0 = testBf.left.reduce((n, f) => n + ((f && f.men0) | 0), 0);
  const routBase = MORALE.routShare ? Math.max(0.03, Math.min(0.24, 0.48 * (brokenAlly.men0 | 0) / Math.max(1, hostMen0))) : 0.12;
  assert(nearSquad.morale > (1.0 - routBase), `near squad suffered less rout shock than ${routBase.toFixed(3)} due to banner aura`);
  assert(nearSquad.morale <= (1.0 - routBase * 0.9) + 0.06, 'the damped shock still landed');

  // Verify fieldcraft selfCheck is completely green
  const fcProblems = fieldcraftSelfCheck();
  assert.strictEqual(fcProblems.length, 0, `fieldcraft selfCheck had problems: ${fcProblems.join(', ')}`);
  console.log('  [OK] fieldcraft banner morale aura and rout damping verified.');
}

// §3. War Regalia, standards and rout threshold in battlefield.js
{
  console.log('Testing battlefield.js War Regalia, crests and tactical mechanics...');
  assert(WAR_REGALIA_CRESTS, 'WAR_REGALIA_CRESTS is exported');
  assert.strictEqual(WAR_REGALIA_CRESTS.commander, '☼', 'commander crest is ☼');
  assert.strictEqual(WAR_REGALIA_CRESTS.flank, '▲', 'flank crest is ▲');
  assert.strictEqual(WAR_REGALIA_CRESTS.standard, '♦', 'standard crest is ♦');
  assert(inCp437('☼'), '☼ is valid CP437');
  assert(inCp437('▲'), '▲ is valid CP437');

  const scene = {
    left: [
      { glyph: '#', color: '#ff8a3c', men: 200, commander: true },
      { glyph: '#', color: '#ff8a3c', men: 150, flank: true },
      { glyph: '#', color: '#ff8a3c', men: 100 }
    ],
    right: [
      { glyph: '#', color: '#8a9fc0', men: 200, commander: true },
      { glyph: '#', color: '#8a9fc0', men: 100 }
    ]
  };

  const bf = makeField(scene, 42);
  assert(bf.left[0].regalia, 'commander unit has regalia');
  assert.strictEqual(bf.left[0].regalia.crest, '☼', 'commander unit has sun crest ☼');
  assert.strictEqual(bf.left[0].bannerResolve, 0.10, 'commander unit has 0.10 banner resolve aura');
  assert(bf.left[1].regalia, 'flank unit has regalia');
  assert.strictEqual(bf.left[1].regalia.crest, '▲', 'flank unit has crest ▲');

  // Test rout threshold reduction under standard (0.18 vs 0.22)
  const cmd = bf.left[0];
  cmd.men0 = 100;
  cmd.men = 20; // 20% > 18% floor with bannerResolve
  cmd.morale = 0.5;
  cmd.broken = false;
  advanceTactical(bf, 0.05);
  assert.strictEqual(cmd.broken, false, 'commander unit at 20% strength does not break (rout floor is 18%)');

  // Verify rendering includes valid CP437 characters
  const pic = render(bf, defaultCam(scene), 80, 30);
  assert(pic && pic.cells.length === 80 * 30, 'render produced 80x30 picture');
  for (const c of pic.cells) {
    if (c) assert(inCp437(c.ch), `rendered glyph ${c.ch} is in CP437`);
  }

  // Verify battlefield selfCheck
  const bfProblems = battlefieldSelfCheck();
  assert.strictEqual(bfProblems.length, 0, `battlefield selfCheck had problems: ${bfProblems.join(', ')}`);
  console.log('  [OK] battlefield.js War Regalia and rendering verified.');
}

// §4. Regalia in cutaway.js
{
  console.log('Testing cutaway.js regaliaOf and figure regalia metadata...');
  assert.strictEqual(typeof regaliaOf, 'function', 'regaliaOf is exported');

  const cmdReg = regaliaOf({ commander: true, color: '#ffd76a' });
  assert(cmdReg, 'regaliaOf returned object for commander');
  assert.strictEqual(cmdReg.crest, '☼', 'commander crest is ☼');
  assert.strictEqual(cmdReg.aura, 0.10, 'commander aura is 0.10');

  const flankReg = regaliaOf({ flank: true, color: '#8a9fc0' });
  assert.strictEqual(flankReg.crest, '▲', 'flank crest is ▲');
  assert.strictEqual(flankReg.aura, 0.05, 'flank aura is 0.05');

  const rank = yourRank([], [], { name: 'the courser', color: '#e8c268' });
  assert(rank && rank.length > 0, 'yourRank returned figures');
  assert(rank[0].regalia, 'lead rider figure has regalia');
  assert.strictEqual(rank[0].regalia.crest, '☼', 'lead rider figure has ☼ regalia');
  console.log('  [OK] cutaway.js regalia metadata verified.');
}

// §5. battle.js fightTwin regalia resolution modifier
{
  console.log('Testing battle.js fightTwin regalia modifier...');
  const A = [{ kind: 0, form: 0, arcana: 0, strength: 100 }];
  const D = [{ kind: 0, form: 0, arcana: 0, strength: 100 }];

  const base = fightTwin(A, D, {});
  const regA = fightTwin(A, D, { regaliaA: true });
  assert(regA.attacker > base.attacker, `regaliaA boosted attacker resolve (${regA.attacker} > ${base.attacker})`);
  console.log('  [OK] battle.js fightTwin regalia modifier verified.');
}

// §6. Version synchronization and splash lore
{
  console.log('Testing version alignment and splash documentation...');
  assert(parseFloat(VERSION) >= 11.20, 'screens.js VERSION is >= 11.20');
  assert(parseFloat(TALLY_VERSION) >= 11.20, 'linecount.js TALLY_VERSION is >= 11.20');

  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert(parseFloat(pkg.version) >= 11.20, 'package.json version is >= 11.20.0');

  assert(STORY.battle.heading.includes('WAR REGALIA'), 'STORY.battle heading mentions WAR REGALIA');
  assert(STORY.battle.body.some((l) => l.includes('WAR REGALIA & STANDARDS')), 'STORY.battle body documents regalia');
  assert(STORY.battle.body.some((l) => l.includes('resolve aura')), 'STORY.battle body documents resolve aura');
  console.log('  [OK] Version 11.20 synchronization and splash lore verified.');
}

console.log('--- v11.20 harness completed successfully (ALL GREEN) ---');
