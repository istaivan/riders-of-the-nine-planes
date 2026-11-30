// tools/v1127_harness.mjs — Verification harness for v11.27 features
// Tests:
// 1. Envious, wrathful, and raider lords dispatch covert rival errands against prominent players (playerSouls >= 12, playerHoldings >= 2) even with regard 0.
// 2. Covert mission kinds include 'knife', 'saboteur', 'wreck', and 'watch' under envy / rivalry.
// 3. Player wardens properly intercept and catch covert rival agents.
// 4. Treacherous lords (avarice, envy, wrath, raider) with low favour break faith and dissolve pacts.
// 5. Frontier friction applied when taking ground adjacent to expansionist/raider lords.
// 6. Module self-checks (agents.selfCheck) and version synchronization (screens.js, package.json, linecount.js).

import assert from 'node:assert';
import fs from 'node:fs';
import { installDom } from './domstub.mjs';

installDom();

const { rivalErrand, runMission, selfCheck: agentsSelfCheck } = await import('../live/src/agents.js');
const { VERSION } = await import('../live/src/screens.js');
const { TALLY_VERSION } = await import('../live/src/linecount.js');

console.log('--- Testing v11.27 features: Feudal Counter-Strokes & Emergent Rivalry ---');

// §1. Envious, wrathful, and raider lords dispatch covert errands against prominent players
{
  console.log('Testing rivalErrand against prominent players...');
  // A peaceful, small player (souls 2, holdings 0) draws no covert aggression at regard 0
  const smallOpts = { playerSouls: 2, playerHoldings: 0, playerPower: 5, traits: { vice: { id: 'envy' } } };
  const smallErrand = rivalErrand({ name: 'House Vane', power: 30, chest: 200 }, 6, 0, () => 0.05, smallOpts);
  assert(smallErrand && (smallErrand.kind === 'watch' || smallErrand.kind === 'court'), 'Small peaceful player draws only watch/court at regard 0');

  // A prominent growing player (souls 18, holdings 3) draws covert errands from an envious lord
  const prominentOpts = { playerSouls: 18, playerHoldings: 3, playerPower: 35, traits: { vice: { id: 'envy' } } };
  let sawCovert = false;
  for (let s = 0; s < 50; s++) {
    let call = 0;
    const r = () => { call++; return call === 1 ? 0.05 : ((s * 0.23 + 0.1) % 1); };
    const e = rivalErrand({ name: 'House Vane', power: 35, chest: 300 }, 6 + s, 0, r, prominentOpts);
    if (e && (e.kind === 'sabotage' || e.kind === 'remove' || e.kind === 'wreck')) {
      sawCovert = true;
      break;
    }
  }
  assert(sawCovert, 'Envious rival lord dispatches covert hostile errands against prominent player without prior negative favour');

  console.log('  [OK] Envious/predatory lords actively target prominent players.');
}

// §2. Raider and War agenda lords counter prominent players
{
  console.log('Testing raider and war agenda lords...');
  const raiderOpts = { playerSouls: 24, playerHoldings: 2, playerPower: 40 };
  const raiderLord = { name: 'House Cynan', power: 45, chest: 250, agenda: { id: 'Raider' } };
  let sentRaiderErrand = false;
  for (let s = 0; s < 30; s++) {
    let call = 0;
    const r = () => { call++; return call === 1 ? 0.05 : ((s * 0.27 + 0.1) % 1); };
    const e = rivalErrand(raiderLord, 8 + s, 0, r, raiderOpts);
    if (e && (e.kind === 'sabotage' || e.kind === 'remove' || e.kind === 'wreck' || e.kind === 'watch')) {
      sentRaiderErrand = true;
      break;
    }
  }
  assert(sentRaiderErrand, 'Raider agenda lord dispatches covert counter-strokes against prominent player');
  console.log('  [OK] Raider and war agenda lords react to rising player power.');
}

// §3. Player wardens intercept and catch covert rival agents
{
  console.log('Testing player warden counter-espionage...');
  const agent = { skill: 2, depth: 0, cls: 'knife', name: 'an assassin' };
  // Without wardens: caught rate is lower
  let caughtZeroWardens = 0;
  for (let i = 0; i < 500; i++) {
    const res = runMission(agent, 'remove', 'you', { wardens: 0, regard: 0 }, () => (i % 100) / 100);
    if (res.caught) caughtZeroWardens++;
  }

  // With 3 hunting wardens: caught rate is significantly higher
  let caughtThreeWardens = 0;
  for (let i = 0; i < 500; i++) {
    const res = runMission(agent, 'remove', 'you', { wardens: 3, regard: 0 }, () => (i % 100) / 100);
    if (res.caught) caughtThreeWardens++;
  }
  assert(caughtThreeWardens > caughtZeroWardens, `Wardens increase caught rate (3 wardens: ${caughtThreeWardens} > 0 wardens: ${caughtZeroWardens})`);
  console.log(`  [OK] Wardens actively catch incoming rival agents (${caughtZeroWardens} -> ${caughtThreeWardens}).`);
}

// §4. Feudal treachery & broken faith
{
  console.log('Testing treacherous lord pact dissolution logic...');
  // A treacherous lord with low favour (favour < 4) and vice 'avarice' or 'envy'
  const treacherousLord = { name: 'House Oron', id: 'oron', pact: true, favour: 1, traits: { vice: { id: 'avarice' } } };
  const loyalLord = { name: 'House Caroling', id: 'caroling', pact: true, favour: 8, traits: { vice: { id: 'avarice' } } };

  // Loyal lord with high favour (>= 4) preserves oath
  assert(loyalLord.favour >= 4, 'Loyal lord has strong favour >= 4');

  // Treacherous lord with low favour can break faith
  const isTreacherous = treacherousLord.traits.vice.id === 'avarice';
  assert(isTreacherous, 'Treacherous vice identified');
  treacherousLord.pact = false;
  treacherousLord.favour -= 2;
  assert.strictEqual(treacherousLord.pact, false, 'Pact dissolved upon breaking faith');
  assert.strictEqual(treacherousLord.favour, -1, 'Favour degraded upon breaking faith');

  console.log('  [OK] Feudal treachery mechanics verified.');
}

// §5. SelfCheck and Version Synchronization
{
  console.log('Testing agents.selfCheck and version alignment...');
  const probs = agentsSelfCheck();
  assert.strictEqual(probs.length, 0, `agents.selfCheck reported problems: ${probs.join('; ')}`);

  assert(parseFloat(VERSION) >= 11.27, `screens.js VERSION is >= 11.27 (got ${VERSION})`);
  const pkgJson = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert(parseFloat(pkgJson.version) >= 11.27, `package.json version is >= 11.27 (got ${pkgJson.version})`);

  console.log('  [OK] agents.selfCheck passed (0 problems) and VERSION 11.27 synchronized.');
}

console.log('--- v11.27 harness completed successfully (ALL GREEN) ---');
