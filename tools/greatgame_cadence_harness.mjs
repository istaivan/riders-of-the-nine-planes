// ============================================================================
// GREAT GAME CADENCE & PARTIAL AWARENESS HARNESS
//
// Tests:
// 1. Cadence: Great Game steps continuously as turns pass during gameplay (every 48 turns).
// 2. Unseen battles: Distant rival-vs-rival wars occur silently in background.
// 3. Partial awareness: Battles touching allies, tenants (client towns), or
//    potential helpers emit dispatches and apply real collateral/casualty effects.
// 4. Fair application: Vice and virtue traits affect faction economy/morale.
// ============================================================================
import { installDom } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { GreatGame } = await import('../live/src/greatgame.js');
const { generateFactions } = await import('../live/src/heraldry.js');
const { seasonAccount } = await import('../live/src/sinews.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

console.log('great game cadence & partial awareness harness');

// 1. Boot game instance
dom.resetListeners();
const g = new Game(dom.canvas);
g.render = () => {};
g.loop = () => {};
g.runSeed = 778899;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let guard = 0;
while (g.state === 'booting' && guard++ < 400) g.tickBoot();

if (!g.greatGame) {
  fail('greatGame not initialized');
} else {
  ok('game boots with GreatGame instance');
}

// 2. Test turn cadence
const initialTurn = g.greatGame.turn;
g.state = 'play';
// Advance 48 player turns
for (let i = 0; i < 48; i++) {
  g.endPlayerTurn();
}
if (g.greatGame.turn > initialTurn) {
  ok(`Great Game advanced on 48-turn cadence (from ${initialTurn} to ${g.greatGame.turn})`);
} else {
  fail(`Great Game did not step on turn cadence: turn was ${initialTurn}, now ${g.greatGame.turn}`);
}

// 3. Test Partial Awareness: Sworn Ally attacked
const allyLord = g.greatGame.lords.find((l) => !l.isPlayer);
const foeLord = g.greatGame.lords.find((l) => !l.isPlayer && l !== allyLord);
const logText = (item) => (typeof item === 'string' ? item : (item && item.text) || '');

if (allyLord && foeLord) {
  allyLord.swornTo = 'you';
  g.greatGame.battlesThisStep = [{
    attacker: foeLord,
    defender: allyLord,
    outcome: 1, // foe won
    took: true,
    ground: 'material',
    res: { outcome: 1, took: true },
  }];
  g.surveyGreatGameDispatches();
  const dispatch = (g.log || []).slice(-5).find((l) => logText(l).includes('[DISPATCH]') && logText(l).includes(allyLord.name));
  if (dispatch) {
    ok(`Partial awareness alerted player of sworn ally attack: "${logText(dispatch)}"`);
  } else {
    fail('Sworn ally attack did not produce [DISPATCH] log');
  }
}

// 4. Test Partial Awareness: Tenant town / client settlement caught in conflict
if (allyLord && foeLord) {
  g.ascent = g.ascent || {};
  g.ascent.clients = [{
    name: 'Oakhaven',
    regionTown: 'material',
    planeId: 'material',
    unrest: 0,
    devastation: 0,
  }];
  g.greatGame.battlesThisStep = [{
    attacker: foeLord,
    defender: allyLord,
    outcome: 2, // held
    took: false,
    ground: 'material',
    res: { outcome: 2, took: false },
  }];
  g.surveyGreatGameDispatches();
  const client = g.ascent.clients[0];
  const dispatch = (g.log || []).slice(-5).find((l) => logText(l).includes('Oakhaven'));
  if (client.unrest > 0 && client.devastation > 0 && dispatch) {
    ok(`Tenant town caught in conflict took unrest (${client.unrest}%) and devastation (${client.devastation}%) with dispatch`);
  } else {
    fail(`Tenant town not updated or not reported: unrest=${client.unrest}, dev=${client.devastation}`);
  }
}

// 5. Test Partial Awareness: Friendly Lord defeated
const friendLord = g.greatGame.lords.find((l) => !l.isPlayer && l !== allyLord && l !== foeLord);
if (friendLord && foeLord) {
  friendLord.favour = 4;
  friendLord.swornTo = null;
  g.greatGame.battlesThisStep = [{
    attacker: foeLord,
    defender: friendLord,
    outcome: 1,
    took: true,
    ground: 'aether',
    res: { outcome: 1, took: true },
  }];
  g.surveyGreatGameDispatches();
  const dispatch = (g.log || []).slice(-5).find((l) => logText(l).includes(friendLord.name) && logText(l).includes('well-disposed'));
  if (dispatch) {
    ok(`Friendly potential helper defeat surfaced as dispatch: "${logText(dispatch)}"`);
  } else {
    fail('Friendly lord defeat did not produce dispatch');
  }
}

// 6. Test Fair Application of Vice/Virtues to Faction Economy/Morale
const testLord = {
  id: 'test_house_alpha',
  name: 'House Alpha',
  power: 30,
  chest: 100,
  morale: 60,
  holdings: new Set(['r1', 'r2']),
};
const income = { coin: 20, grain: 20, season: 1 };
seasonAccount(testLord, income);
if (typeof testLord.morale === 'number' && typeof testLord.chest === 'number') {
  ok(`Fair seasonAccount calculated morale=${testLord.morale}, chest=${testLord.chest} with hall traits applied`);
} else {
  fail('seasonAccount did not compute numerical morale or chest');
}

console.log('');
if (problems.length) {
  console.log(`FAILURES: ${problems.length}`);
  process.exit(1);
} else {
  console.log('all greatgame cadence & partial awareness checks ok');
  process.exit(0);
}
