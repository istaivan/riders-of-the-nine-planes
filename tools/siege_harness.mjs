// tools/siege_harness.mjs
// ============================================================================
// SIEGE BATTLES (v11.51, live/src/siege.js, _out/graft_battlefield_siege_v1151.py,
// _out/graft_wrights_rivalforts_v1151.py, _out/graft_game_siege_v1151.py).
//
//   1. siege.selfCheck();
//   2. the plane's laws read the lore: Rime heavy, the Umbral Reach subjective,
//      the Aetheric Nodes light and wild, the Bureau's stamps, the Ember ash;
//   3. ASSAULT: riding at a rival's fort bars the rider, riding again opens the
//      siege (you attack; walls before them; a ram, ladders, a tower, an onager);
//   4. the assault is fought out on the field's own clock: no company ever
//      stands inside unbroken stone, the engines work, and it is decided;
//      leaving returns to the March and the aftermath matches the verdict;
//   5. DEFENCE: a field host reaching a rider standing in a fort of theirs must
//      assault its walls (you hold them), fought out and left the same way;
//   6. the laws in play: the Bureau's onager waits for its stamp, a Rime onager
//      is hauled closer than a Steppe one before it can reach;
//   7. the Nodes lose a stone upward and turn one into something else; a
//      wavering crew under subjective gravity loses faith in a stone;
//   8. a warlike rival house raises a fort by its town, season by season;
//   9. the field draws the walls (CP437) and the bar reads the siege.
//
//   node --import ./tools/register_hooks.mjs tools/siege_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const WRIGHTS = await import('../live/src/wrights.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('siege harness');
{ const s = SIEGE.selfCheck(); if (s.length) fail('1 self', s.join('; ')); else ok('1 siege.js self-check'); }

// ---- 2. the laws ----
{
  const L = (id) => SIEGE.planeLaws(id);
  const rime = L('frost'), umbra = L('shadow'), nodes = L('nodes'), bureau = L('bureau'), ember = L('fire');
  const bad = [];
  if (!(rime.range < 1 && rime.dmg > 1)) bad.push('Rime');
  if (!umbra.conviction) bad.push('Umbral');
  if (!(nodes.range > 1 && nodes.lost > 0 && nodes.transmute > 0)) bad.push('Nodes');
  if (!(bureau.permit > 0)) bad.push('Bureau');
  if (!ember.loft) bad.push('Ember');
  if (bad.length) fail('2 laws', bad.join(', '));
  else ok(`2 the laws read the lore: "${rime.lines[0]}" / "${umbra.lines[0]}" / "${bureau.lines[bureau.lines.length - 1]}"`);
}

const dom = globalThis.__riderDom;
function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {}; g.render = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  g.ascent.rung = 3;
  g.movesMade = 600;
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  const m = g.march;
  m.seen = m.seen || [];
  for (let y = 0; y < m.h; y++) { m.seen[y] = m.seen[y] || []; for (let x = 0; x < m.w; x++) m.seen[y][x] = true; }
  if (!g.marchBook) g.marchBook = {};
  g.marchBook[g.marchKeyNow()] = m;
  return g;
}
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
/** A direction from the rider onto open ground the rider can ride. */
function openBeside(g) {
  const m = g.march;
  for (const [d, [dx, dy]] of Object.entries(DIRV)) {
    const x = m.x + dx, y = m.y + dy;
    if (g.rideCost(x, y) == null) continue;
    if ((m.objects || []).some((o) => o && !o.gone && o.x === x && o.y === y)) continue;
    if (g.marchFolkAt && g.marchFolkAt(x, y)) continue;
    return { d, x, y };
  }
  return null;
}
/** Fight the open field out on its own clock, checking the stone each step. */
function fightOut(g, maxSeconds = 630) {   // V1173_SIEGE_CLOCK — the clock is 600 s
  const c3 = g.cut3d;
  g.beginGreatField();
  const bf = c3.bf, S = bf.siege;
  let through = 0, steps = 0;
  for (; steps < maxSeconds / 0.05 && !bf.resolved; steps++) {
    SIEGE.before(bf);
    BF.advanceTactical(bf, 0.05);
    SIEGE.tick(bf, 0.05);
    g.drainSiegeLines(bf);
    for (const u of bf.units) {
      if (u.withdrawn || u._sideIn) continue;
      if (S.ends && Math.abs(u.ax) > S.X + 0.4) continue;   // V1168_GO_ROUND — past a site's wall ends there is ground, not stone
      // V1226 - by the fort's OWN geometry (SIEGE.insideWalls), half a pace clear of the stone: the old test was the constant line z = WALL_Z
      // carried across the whole field - wrong beside a closed fort (ground a company may walk) and for a shaped front (a pukara's at 5.95)
      if (SIEGE.insideWalls(S, u.ax, u.az) && S.s * u.az > SIEGE.wallAt(S, u.ax) + 0.5 && !SIEGE.passage(S, u.ax) && !u._onWall) through++;
    }
  }
  return { bf, S, through, seconds: steps * 0.05 };
}
const rivalsOf = (g) => g.greatGame.lords.filter((l) => l && !l.isPlayer);

// ---- 3 + 4. the assault ----
{
  const g = boot(11510);
  const m = g.march;
  const spot = openBeside(g);
  const lord = rivalsOf(g)[0];
  if (!spot) fail('3 setup', 'no open square beside the rider');
  else {
    m.works = m.works || {};
    m.works[WRIGHTS.keyOf(spot.x, spot.y)] = { imp: null, stage: 0, seasons: 0, road: 0, fort: 2, by: lord.id };
    m.move = 99;
    const at0 = `${m.x},${m.y}`;
    g.marchMove(spot.d);
    const barred = `${m.x},${m.y}` === at0 && g.state === 'march';
    const msg = String((g.marchMsg && (g.marchMsg.text || g.marchMsg)) || '');
    g.marchMove(spot.d);
    const S = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege;
    const kit = S ? S.engines.map((e) => e.id).sort().join(',') : '';
    if (!barred || !/assault/.test(msg)) fail('3 bar', `the fort did not bar the rider (moved ${!barred}; "${msg}")`);
    else if (g.state !== 'combat-view' || !S || !g.cut.siege || !g.cut.siege.attackerIsYou) fail('3 open', `riding again: state ${g.state}, siege ${!!S}`);
    else if (S.defender !== 'right' || S.walls.id !== 'fort' || !/ram/.test(kit) || !/onager/.test(kit) || (!(S.kind && S.kind.noLadders) && (!/ladders/.test(kit) || !/tower/.test(kit)))) fail('3 kit', `defender ${S.defender}, walls ${S.walls.id}, engines ${kit}${S.kind && S.kind.noLadders ? ' (a kind with nothing to lean a ladder on)' : ''}`);   // V1175_FIXTURE — the fort's kind may take no ladder
    else ok(`3 ${lord.name}'s fort bars the rider ("${msg.slice(0, 60)}…"); riding again opens the siege: ${S.walls.name}, engines ${kit}`);
    if (S) {
      const ram = S.engines.find((e) => e.id === 'ram');
      const gate0 = S.gate.hp;
      const { bf, through, seconds } = fightOut(g);
      const verdict = SIEGE.result(bf);
      const engWorked = S.gate.hp < gate0 || S.segs.some((s) => s.breached || s.docked || s.laddered || s.hp < s.hp0) || S.engines.some((e) => (e.shots | 0) > 0);
      g.combatLeave();
      const w = m.works[WRIGHTS.keyOf(spot.x, spot.y)];
      const after = verdict === 'taken' ? !w || !(w.fort > 0) : !!(w && w.fort === 2);
      if (through) fail('4 stone', `${through} company-steps stood inside unbroken stone`);
      else if (!bf.resolved || !verdict) fail('4 decided', `after ${seconds.toFixed(0)}s: ${bf.resolved}, ${verdict}`);
      else if (!engWorked) fail('4 engines', `no engine touched the walls (gate ${S.gate.hp}/${gate0}, ram dead ${ram && ram.dead})`);
      else if (g.state !== 'march') fail('4 back', `leaving the field went to ${g.state}`);
      else if (!after) fail('4 aftermath', `verdict ${verdict} but the fort reads ${JSON.stringify(w)}`);
      else ok(`4 fought out in ${seconds.toFixed(0)}s: ${verdict} (gate ${S.gate.broken ? 'down' : Math.round(S.gate.hp)}, breaches ${S.segs.filter((s) => s.breached).length}, ladders ${S.segs.filter((s) => s.laddered).length}, tower docked ${S.segs.filter((s) => s.docked).length}); nobody walked through stone; back on the March: "${(g._siegeLast && g._siegeLast.line || '').slice(0, 70)}"`);
    }
  }
}

// ---- 5. the defence ----
{
  const g = boot(11520);
  const m = g.march;
  const lord = rivalsOf(g)[0];
  m.works = m.works || {};
  m.works[WRIGHTS.keyOf(m.x, m.y)] = { imp: null, stage: 0, seasons: 0, road: 0, fort: 3, by: 'you' };
  const host = { id: `rival_army:${lord.id}:siegetest`, kind: 'rival_army', owner: lord.id, ownerName: lord.name, color: '#a83232',
    march: g.marchKeyNow(), x: m.x + 1, y: m.y, tx: m.x, ty: m.y, strength: 6, arms: lord.arms, days: m.day | 0 };
  g.caravans = [host];
  g.meetRivalArmy(host);
  const S = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege;
  if (g.state !== 'combat-view' || !S || S.defender !== 'left' || S.walls.id !== 'fortress' || g.cut.siege.attackerIsYou) fail('5 open', `state ${g.state}, siege ${S && S.defender}/${S && S.walls.id}`);
  else {
    const { bf, through, seconds } = fightOut(g);
    const verdict = SIEGE.result(bf);
    g.combatLeave();
    const w = m.works[WRIGHTS.keyOf(m.x, m.y)];
    const after = verdict === 'held' ? !!(w && w.fort === 3) : (!w || (w.fort | 0) === 2);
    if (through) fail('5 stone', `${through} company-steps stood inside unbroken stone`);
    else if (!verdict) fail('5 decided', `after ${seconds.toFixed(0)}s undecided`);
    else if (g.state !== 'march' || !after) fail('5 aftermath', `state ${g.state}; verdict ${verdict}; fort ${JSON.stringify(w)}`);
    else ok(`5 ${lord.name}'s host must assault your fortress (towers, oil); fought out in ${seconds.toFixed(0)}s: ${verdict}; "${(g._siegeLast && g._siegeLast.line || '').slice(0, 70)}"`);
  }
}

// ---- 6. the laws in play ----
{
  const firstShot = (planeId) => {
    const g = boot(11530);
    const m = g.march;
    m.planeId = planeId;
    const lord = rivalsOf(g)[0];
    if (!g.openSiege({ attackerIsYou: true, lord, level: 2, at: { x: m.x, y: m.y }, name: 'the test fort' })) return null;
    const c3 = g.cut3d; g.beginGreatField();
    const bf = c3.bf, S = bf.siege;
    const on = S.engines.find((e) => e.id === 'onager');
    let shot = null;
    for (let k = 0; k < 4000 && !shot && !bf.resolved; k++) {
      SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05);
      if ((on.shots | 0) > 0) shot = { t: S.time, wallGap: Math.abs(S.z - on.z) };
    }
    g.combatLeave();
    return shot;
  };
  const steppe = firstShot('material'), bureau = firstShot('bureau'), rime = firstShot('frost');
  if (!steppe || !bureau || !rime) fail('6 shots', `first shots: steppe ${JSON.stringify(steppe)}, bureau ${JSON.stringify(bureau)}, rime ${JSON.stringify(rime)}`);
  else if (!(bureau.t >= steppe.t + 7)) fail('6 bureau', `the Bureau's onager loosed at ${bureau.t.toFixed(1)}s, the Steppe's at ${steppe.t.toFixed(1)}s`);
  else if (!(rime.wallGap < steppe.wallGap - 3)) fail('6 rime', `a Rime onager loosed from ${rime.wallGap.toFixed(1)} off the wall, a Steppe one from ${steppe.wallGap.toFixed(1)}`);
  else ok(`6 the Bureau's onager waits for its stamp (first stone at ${bureau.t.toFixed(1)}s against ${steppe.t.toFixed(1)}s); a Rime onager is hauled to ${rime.wallGap.toFixed(1)} paces off the wall, a Steppe one looses from ${steppe.wallGap.toFixed(1)}`);
}

// ---- 7. the stones that do not land as stones ----
{
  const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.8 }, order: 'hold', fig: {}, morale: side === 'left' ? -0.8 : 1 });
  const fates = (planeId) => {
    const left = [mk('left', 0, 0, -15, 400)], right = [mk('right', 0, 0, 15, 200)];
    const bf = { seed: 3, g: { extentX: 24, lineZ: 15, relief: 1 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0 };
    const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', planeId, engines: { ram: 0, ladders: 0, onager: 2 }, limit: 9999 });
    for (const e of S.engines) { e.z = SIEGE.WALL_Z - 12; e.permit = 0; }
    const seen = {};
    for (let k = 0; k < 24000; k++) {
      S.engines.forEach((e) => { e.dead = false; });
      for (const u of bf.units) { u.men = u.men0; u.broken = false; }
      SIEGE.tick(bf, 0.05);
      for (const f of S.flights) seen[f.fate] = (seen[f.fate] | 0) + 1;
      S.flights.length = 0;
    }
    return { seen, lines: S.lines.join(' ') };
  };
  const nodes = fates('nodes'), umbra = fates('shadow'), steppe = fates('material');
  if (!(nodes.seen.up > 0) || !(nodes.seen.changed > 0)) fail('7 nodes', JSON.stringify(nodes.seen));
  else if (!(umbra.seen.faithless > 0)) fail('7 umbra', JSON.stringify(umbra.seen));
  else if (steppe.seen.up || steppe.seen.changed || steppe.seen.faithless) fail('7 steppe', `the plain Steppe threw ${JSON.stringify(steppe.seen)}`);
  else ok(`7 the Nodes lose ${nodes.seen.up} stone(s) upward and change ${nodes.seen.changed}; a wavering Umbral crew loses faith in ${umbra.seen.faithless}; the Steppe's stones stay stones ("${(nodes.lines.match(/arrives as [^.]*\./) || [''])[0]}")`);
}

// ---- 8. a warlike rival fortifies ----
{
  const g = boot(11540);
  const m = g.march;
  const town = (m.objects || []).find((o) => o && !o.gone && (o.kind === 'town' || o.kind === 'city') && o.faction);
  const lord = town && g.greatGame.lords.find((l) => l && !l.isPlayer && l.name === town.faction.name);
  if (!town || !lord) fail('8 setup', 'no rival town on the March');
  else {
    lord.agenda = { id: 'war' };
    let fort = null;
    for (let s = 0; s < 80 && !fort; s++) {
      lord.chest = 500;
      g.wrightsSeason();
      for (const [k, w] of Object.entries(m.works || {})) if ((w.fort | 0) > 0 && String(w.by) === String(lord.id)) fort = { k, w };
    }
    if (!fort) fail('8 fort', `${lord.name} (war) raised no fort in 80 seasons`);
    else ok(`8 ${lord.name}, set on war, raises ${WRIGHTS.FORTS[fort.w.fort].name} by ${town.name} at ${fort.k}`);
  }
}

// ---- 9. drawn ----
{
  const g = boot(11550);
  const m = g.march;
  g.openSiege({ attackerIsYou: true, lord: rivalsOf(g)[0], level: 3, at: { x: m.x, y: m.y }, name: 'the drawn fortress' });
  const c3 = g.cut3d;
  const pic = BF.render(c3.bf, c3.cam, 160, 60);
  const cells = pic.cells.filter(Boolean).map((c) => c.ch);
  const walls = cells.filter((ch) => ch === '█' || ch === '▀' || ch === '╬').length;
  const bar = SIEGE.status(c3.bf);
  const laid = c3.bf.siege.towers.length;
  g.combatLeave();
  if (walls < 20) fail('9 draw', `${walls} wall cells drawn`);
  else if (!/gate 100%/.test(bar) || !new RegExp('towers ' + laid + '/' + laid).test(bar)) fail('9 bar', bar);
  else ok(`9 the field draws ${walls} cells of wall, gate and tower; the bar reads "${bar}"`);
}

console.log(problems.length ? `siege harness: ${problems.length} problem(s)` : 'siege harness: the walls stand until they are broken');
process.exit(problems.length ? 1 : 0);
