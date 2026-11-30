// ============================================================================
// NESTS HARNESS — v10.86: the barbarians' camps on the March, through the real
// play paths (marchMove, onKey's y, the day's turn, the save).
//
//   node --import ./tools/register_hooks.mjs tools/nests_harness.mjs
//
// Douglas, 2026-10-16 07:58: nests and villages of many peoples to attack, the
// lairs of the bandit armies; fairly good gold; the booty dressing the low
// footsoldiers en masse and the lesser gear sold; every other house at it too;
// "like the red-color barbarians in civ1 through civ3". nests.js holds the
// rules and its self-check; this harness holds the wiring.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const NESTS = await import('../live/src/nests.js');
const ONOM = await import('../live/src/onomasty.js');
const { describeMarchTile } = await import('../live/src/look.js');
const { worthOf } = await import('../live/src/specialty.js');
const { makeItem } = await import('../live/src/kit.js');   // V1168_HUNT_ROUTE — the storm's booty, rebuilt
const { canUse } = await import('../live/src/trickle.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

/** A March with at least one rival house town, the rider standing on it, its nests seeded. */
function onMarch(g) {
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    const rivals = g.march.objects.filter((o) => o.kind === 'city' && o.faction && g.lordOfFaction(o.faction) && !g.lordOfFaction(o.faction).isPlayer);
    if (!rivals.length) continue;
    g.state = 'march';
    g.tickNests();
    if (g.nestsHere().length) return rivals;
  }
  return null;
}

const DIR_OF = { '0,-1': 'up', '0,1': 'down', '-1,0': 'left', '1,0': 'right' };

/** Put the rider on open ground beside `o` and return the direction onto it. */
function besides(g, o) {
  const m = g.march;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = o.x + dx, y = o.y + dy;
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
    if (g.rideCost(x, y) == null) continue;
    if (m.objects.some((p) => !p.gone && p.x === x && p.y === y)) continue;
    m.x = x; m.y = y;
    m.move = m.moveMax || 12;
    return DIR_OF[`${-dx},${-dy}`];
  }
  return null;
}

console.log('nests harness');
{
  const a = NESTS.selfCheck(), b = ONOM.selfCheck();
  if (a.length) fail('0 nests self-check', a.join('; ')); else ok('0 nests.js self-check');
  if (b.length) fail('0 onomasty self-check', b.join('; ')); else ok('0 onomasty.js self-check (the name forge)');
}

const g = boot(10861);
g.debugElevate(); g.cutscene = null;
const rivals = onMarch(g);
if (!rivals) { fail('1 march', 'no March with a rival town and a nest'); }
else {
  const m = g.march;
  const nests = g.nestsHere();
  // ---- 1. seeded: within the cap, away from every town, armed, drawn, described --------
  {
    const cap = NESTS.nestCap(m.depth | 0);
    const towns = m.objects.filter((o) => o.kind === 'town' || o.kind === 'city');
    const close = nests.filter((o) => towns.some((t) => Math.max(Math.abs(t.x - o.x), Math.abs(t.y - o.y)) < 6));
    if (nests.length > cap) fail('1 cap', `${nests.length} nests over the cap of ${cap}`);
    else if (close.length) fail('1 place', `${close.length} nest(s) within six of a town`);
    else if (nests.some((o) => !o.nest.arms)) fail('1 arms', 'a nest was raised with no arms');
    else {
      for (const o of nests) m.seen[o.y][o.x] = true;
      besides(g, nests[0]);   // the look is fog-honest: close enough to read it
      const d = describeMarchTile(g, nests[0].x, nests[0].y);
      try { g.render(); g.drawNests(g.ctx, m, 0, 0, 16); } catch (e) { fail('1 draw', e.message); }
      // v11.06 — the hover says the nest's men as well (8 a point, unittypes.js)
      if (d.kind !== 'nest' || !/Strength \d+ \([\d,]+ men\) against your \d+/.test(d.detail)) fail('1 look', `the hover reads "${d.brief} ${d.detail}"`);
      else ok(`1 ${nests.length} nest(s) on a cap of ${cap}, none within six of a town, armed; hover: "${d.brief}"`);
    }
  }

  // ---- 2. a band rides out on the clock and makes for the nearest town ----------------
  {
    const o = nests[0];
    const N = o.nest;
    m.x = 1; m.y = 1;   // far off, so the band is not drawn to the rider
    let band = null;
    for (let d = 0; d < 12 && !band; d++) {
      m.day = (m.day | 0) + 1;
      g.tickNests();
      band = (N.bands || [])[0] || null;
    }
    if (!band) fail('2 band', `no band rode out of ${N.name} in twelve days`);
    else {
      const start = { x: band.x, y: band.y };
      const towns = g.nestTownsHere();
      const tg = NESTS.bandTarget(band, null, towns);
      const d0 = Math.abs(tg.x - band.x) + Math.abs(tg.y - band.y);
      for (let i = 0; i < 6; i++) g.tickNests();
      const still = (N.bands || []).includes(band);
      const d1 = still ? Math.abs(tg.x - band.x) + Math.abs(tg.y - band.y) : 0;
      if (still && d1 >= d0) fail('2 walk', `the band did not close on ${tg.name} (${d0} -> ${d1}) from ${start.x},${start.y}`);
      else ok(`2 a band of strength ${band.strength} (nest ${N.strength}) rides out of ${N.name} for ${tg.name}: ${d0} steps -> ${still ? d1 : 'arrived'}`);
    }
  }

  // ---- 3. riding onto a nest asks; n leaves it; y storms it ------------------------------
  {
    const o = g.nestsHere().find((x) => !x.gone);
    const N = o.nest;
    g._sendStipendMen({ men: 6, to: 'you' }, null);
    const soldiers = g.passDownTiers()[1];
    for (const s of soldiers) { if (s.kit && s.kit.worn) for (const k of Object.keys(s.kit.worn)) s.kit.worn[k] = null; }
    const dir = besides(g, o);
    const coin0 = g.coin | 0;
    if (!dir) fail('3 approach', 'no open ground beside the nest');
    else {
      g.marchMove(dir);
      if (g.pendingNest !== N.id) fail('3 ask', `riding onto ${N.name} did not ask (pending ${g.pendingNest})`);
      else {
        pressKey('n');
        if (o.gone || g.pendingNest) fail('3 n', 'n did not leave the nest standing');
        else ok(`3 riding onto ${N.name} asks first; n rides on: "${(g.marchMsg && g.marchMsg.text) || ''}"`.slice(0, 160));
        // y, with the odds made long in our favour; a 10% loss is retried on a later turn
        N.strength = 1;
        let won = false;
        for (let t = 0; t < 8 && !won; t++) {
          g.turns = (g.turns | 0) + 1;
          besides(g, o);
          g.marchMove(dir);
          pressKey('y');
          won = !!o.gone;
        }
        if (!won) fail('3 storm', 'eight storms at strength 1 all failed');
        else {
          const gold = g.coin - coin0;
          const dressed = soldiers.filter((s) => s.kit && s.kit.worn && Object.values(s.kit.worn).some(Boolean));
          const sold = (g.spoils || []).filter((e) => e && e.where === N.name && e.fate === 'sold').length;
          // V1168_HUNT_ROUTE — a roll with nothing a foot soldier is trained to is sold by the rule; a usable piece undressed fails.
          // The storm's booty, rebuilt from its own keyed stream (game.stormNest).
          const bootyRng = g.nestRngFor(`booty:${N.id}`);
          const booty = dressed.length ? [] : NESTS.gatherBooty(NESTS.bootyCount(N), () => makeItem(bootyRng, (g.depth | 0) + 4, { noJest: true }));
          const usable = booty.filter((it) => soldiers.some((s) => canUse(s, it)));
          if (!(gold >= 49)) fail('3 gold', `the storm paid ¤${gold}`);
          else if (!dressed.length && (!booty.length || usable.length)) fail('3 dress', `none of ${soldiers.length} bare soldiers was dressed from the booty (${usable.length} of ${booty.length} pieces usable)`);
          else if (!dressed.length) ok(`3 y storms it: ¤${gold} to the coffers; its booty (${booty.map((it) => `${it.name}: ${it.slotType}`).join('; ')}) fits no foot soldier's training, so ${sold} piece(s) sold on the spoils ledger`);
          else ok(`3 y storms it: ¤${gold} to the coffers (gold and sales), ${dressed.length}/${soldiers.length} bare soldiers dressed, ${sold} lesser piece(s) sold on the spoils ledger`);
          if (g.nestsHere().includes(o) && !o.gone) fail('3 razed', 'the stormed nest still stands');
        }
      }
    }
  }

  // ---- 4. a band on the rider is a fight; won pays its purse -------------------------------
  {
    const o = g.nestsHere().find((x) => !x.gone) || g.raiseNest(m, NESTS.nestRng(4), false);
    if (!o) fail('4 nest', 'no standing nest for a band');
    else {
      const N = o.nest;
      const b = NESTS.bandFrom(N, m.day | 0, 0);
      b.strength = 1;
      const dir = besides(g, o) && null;
      void dir;
      b.x = m.x + 1 < m.w && g.rideCost(m.x + 1, m.y) != null ? m.x + 1 : m.x - 1; b.y = m.y;
      N.bands = [b];
      const coin0 = g.coin | 0;
      g.meetBand(o, b);
      if ((N.bands || []).includes(b)) fail('4 meet', 'the band is still on the road after the fight');
      else ok(`4 a band on the rider is one clash: coin ${coin0} -> ${g.coin}; "${(g.marchMsg && g.marchMsg.text) || ''}"`.slice(0, 170));
    }
  }

  // ---- 5. everybody else is at it too: a house razes a nest by the same clash --------------
  {
    const town = rivals.find((t) => { const l = g.lordOfFaction(t.faction); return l && !l.isPlayer; }) || rivals[0];   // V1175_FIXTURE — rivals was read before the rider's house was seated
    const lord = g.lordOfFaction(town.faction);
    const o = g.raiseNest(m, NESTS.nestRng(77), false) || g.nestsHere().find((x) => !x.gone);
    if (!o || !lord) fail('5 setup', 'no nest or no lord');
    else {
      o.x = Math.min(m.w - 3, town.x + 6); o.y = town.y;   // within the house's reach
      o.nest.strength = 1;
      lord.power = Math.max(lord.power | 0, 40);
      const chest0 = lord.chest | 0;
      let razed = false;
      for (let i = 0; i < 400 && !razed; i++) {
        g.housesRazeNests(m, NESTS.nestRng(1000 + i), [o]);
        razed = !!o.gone;
      }
      if (!razed) fail('5 raze', `${lord.name} never razed a nest of strength 1 beside its town`);
      else if (!((lord.chest | 0) > chest0)) fail('5 gold', `${lord.name}'s chest did not grow`);
      else ok(`5 ${lord.name} razes ${o.nest.name}: chest ${chest0} -> ${lord.chest}, power ${lord.power}`);
    }
  }

  // ---- 6. a razed nest stays razed, and a standing one keeps its bands, across a save -------
  {
    const stand = g.nestsHere().find((x) => !x.gone);
    if (stand) stand.nest.bands = [Object.assign(NESTS.bandFrom(stand.nest, 1, 0.5), { x: stand.x + 1, y: stand.y })];
    const before = g.nestsHere().map((o) => `${o.nest.id}:${o.gone ? 'razed' : 'up'}:${(o.nest.bands || []).length}`).sort().join(' ');
    const payload = JSON.parse(JSON.stringify(g.serializeRun()));
    const h = boot(10861);
    h.deserializeRun(payload);
    const after = h.nestsHere ? (h.march ? h.nestsHere() : []) : [];
    const book = Object.values(h.marchBook || {}).flatMap((mm) => (mm.objects || []).filter((o) => o.kind === 'nest'));
    const all = (after.length ? after : book).map((o) => `${o.nest.id}:${o.gone ? 'razed' : 'up'}:${(o.nest.bands || []).length}`).sort().join(' ');
    if (all !== before) fail('6 save', `before "${before}" / after "${all}"`);
    else ok(`6 the nests survive a save: ${before}`);
  }
}

// ---- 7. the names: towns and people at the real sites ------------------------------------
{
  const towns = (g.march && g.march.objects || []).filter((o) => o.kind === 'city').map((o) => o.name);
  const people = (g.muster || []).map((x) => x.given || x.name).filter(Boolean).slice(0, 4);
  const sp = ONOM.spaces();
  if (sp.person < 16 * ONOM.OLD_SPACES.folk) fail('7 names', 'the person space is not sixteen times the old');
  else ok(`7 names: ${towns.slice(0, 3).join(' · ')} | ${people.join(' · ')} | person space ${sp.person.toLocaleString()} (was ${ONOM.OLD_SPACES.folk})`);
}

console.log(problems.length ? `\nNESTS HARNESS: ${problems.length} FAIL` : '\nNESTS HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
