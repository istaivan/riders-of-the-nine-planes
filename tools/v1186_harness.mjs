// tools/v1186_harness.mjs
// V1186_UNPROMISED — seams the audits proved: town doors, the road out of a
// town, every gate reachable, bribery that reads the hall, verbs that move
// what they name, agent orders that survive a save, one works pool.
//
//   node --import ./tools/register_hooks.mjs tools/v1186_harness.mjs
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const gs = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
const SCR = await import('../live/src/screens.js');
const REGARD = await import('../live/src/regard.js');
const AGENTS = await import('../live/src/agents.js');
const TOWN = await import('../live/src/town.js');
const STORESPLATE = await import('../live/src/storesplate.js');

const [maj, min] = String(SCR.VERSION).split('.').map(Number);
check(maj > 11 || (maj === 11 && min >= 86), '0 the version is 11.86 or later');

// ---- 1. town doors + the road out -------------------------------------------
check(/tryLarderRequisition\(\) \{[\s\S]{0,500}state === 'town' && this\.townSite/.test(gs), '1a the Provender answers inside a town');
check(/tryForge\(\) \{[\s\S]{0,500}state === 'town' && this\.townSite/.test(gs), '1b the Kiln answers inside a town');
check(/pausedFrom === 'town' && this\.town\) \{ this\.leaveTown\(\)/.test(gs), '1c pause in a town offers the ride out (G)');
check(/ride out of the town, back to the road/.test(gs), '1d and the pause plate says so');
check(/tryTavern\(\) \{[^}]*townSite/.test(gs), '1e the tavern looks at the town you stand in');

// ---- 2. every gate reachable (the town-trap sweep) ---------------------------
{
  let bad = 0, plans = 0, first = '';
  for (const size of Object.keys(TOWN.SIZES)) {
    for (const water of [null, 'river', 'coast', 'port']) {
      for (let seed = 1; seed <= 60; seed++) {
        const plan = TOWN.generateTown(seed, { size, water, name: 'probe' });
        plans++;
        const seen = new Set([`${plan.entry.x},${plan.entry.y}`]);
        const stack = [[plan.entry.x, plan.entry.y]];
        while (stack.length) {
          const [x, y] = stack.pop();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
            if (seen.has(k) || !TOWN.walkable(plan, nx, ny)) continue;
            seen.add(k); stack.push([nx, ny]);
          }
        }
        for (const gt of plan.gates || []) {
          if (!seen.has(`${gt.x},${gt.y}`)) { bad++; if (!first) first = `${size}/${water}/${seed} gate ${gt.x},${gt.y}`; }
        }
        for (const b of plan.buildings || []) {
          if (b.door && !seen.has(`${b.door.x},${b.door.y}`)) { bad++; if (!first) first = `${size}/${water}/${seed} door ${b.door.x},${b.door.y}`; }
        }
      }
    }
  }
  check(bad === 0, `2 every gate and door reachable in ${plans} towns${bad ? ` (${bad} stranded, first ${first})` : ''}`);
}

// ---- 3. bribery reads the hall ----------------------------------------------
{
  const site = { name: 'Probe Hall', x: 7, y: 11, faction: { id: 'probe' } };
  const base = REGARD.bribeTemper(site);
  const idx = (id) => REGARD.BRIBE_TEMPERS.findIndex((t) => t.id === id);
  const greedy = REGARD.bribeTemper(site, -1);
  const proud = REGARD.bribeTemper(site, 1);
  if (base.id === 'insane') {
    check(greedy.id === 'insane' && proud.id === 'insane', '3 an insane hall never steps');
  } else {
    check(idx(greedy.id) === Math.max(0, idx(base.id) - 1), `3a a greedy lean steps toward venal (${base.id} -> ${greedy.id})`);
    check(idx(proud.id) === Math.min(REGARD.BRIBE_TEMPERS.length - 2, idx(base.id) + 1), `3b a proud lean steps toward scrupulous (${base.id} -> ${proud.id})`);
  }
  check(REGARD.bribeTemper(site).id === base.id, '3c no lean, the hash alone decides (twin-safe)');
  check(/bribeTried/.test(gs), '3d a refused offer is not the same offer forever (bribeTried in the salt)');
  check(/hallTraits\(_bl\)/.test(gs) && /_bl\.agenda/.test(gs), '3e the lean reads the hall traits and agenda the game already shows');
}

// ---- 4. verbs move what they name -------------------------------------------
check(/f\.gifts = \(f\.gifts \| 0\) \+ 1/.test(gs), '4a two coin pressed counts as a gift');
check(/findIndex\(\(x\) => x && x\.name === a\.demand\)/.test(gs), '4b yield hands over the demanded thing');
check(/demand\.impressed = \(demand\.impressed \| 0\) \+ 6/.test(gs), '4c the road demand: yes takes the prize and is remembered');
check(/marchFolk = this\.marchFolk\.filter/.test(gs), '4d a March hire leaves the March');
check(/sellPriceOf\(shop, item, band\) \/ this\.shopHaggle\.mult/.test(gs), '4e a won dicker settles sell prices too');
check(/You are whole;/.test(gs), '4f the hall does not charge to mend a whole rider');

// ---- 5. agent orders survive the save ---------------------------------------
{
  const rows = AGENTS.serializeAgents([{ id: 'a1', cls: 'confessor', name: 'Sister Probe', skill: 4, depth: 1, wage: 3, on: null, kind: 'sway', townKey: 'town:probe', townName: 'Probe' }]);
  const back = AGENTS.restoreAgents(rows);
  check(back.length === 1 && back[0].townKey === 'town:probe' && back[0].kind === 'sway', '5 a sway order keeps its town through save/load');
}

// ---- 6. one scale, one pool, one booking -------------------------------------
check(/lord\.essenceGifts \| 0;.*V1186/.test(gs), '6a gifts to a lord read where giftHouse writes them');
check(/lordOfFaction\(site\.faction\) \|\| site\.faction/.test(gs), '6b bribe taste judged from the actual lord');
check(/Math\.max\(fond \* 6, useful\)/.test(gs), '6c a lord can intervene from liking alone');
check(/\(band \| 0\) >= 2\) level = Math\.max\(level, 2\)/.test(gs), '6d clientela disclosure can fire (band tops at 2)');
check(/const pool = this\.works \| 0/.test(gs), '6e the works plate reads the pool buildWork spends');
check(/r\.kind === 'spoil'/.test(gs), '6f a spoil row speaks its record');
{
  const rows = STORESPLATE.commodityRows({ grain: 10 }, { totals: { grain: 5 } }, { grain: 2 }, 0, [], { factor: { sold: {}, coin: 0 }, worksYield: { grain: 2 }, remit: 0, towns: 0, wages: 0, asked: 0 });
  const grain = rows.find((r) => r.id === 'grain');
  check(grain && grain.net === 5, `6g commodity net counts built works (5+2-2=5, got ${grain && grain.net})`);
}
check(/R\.lastMountId = this\.mount\.id/.test(gs), '6h the register remembers the last mount ridden');
check(/sponsorHouse: \(this\.kin && this\.kin\.sponsorId\)/.test(gs), '6i sponsored men carry their sponsor house (webTie)');
check(/this\.shopOpen\) break;.*V1186/.test(gs), '6j speedWalk stops for a shop (shopOpen, not marketOpen)');

console.log(problems.length ? `V1186 FAIL ${problems.length}` : 'V1186 OK');
process.exit(problems.length ? 1 : 0);
