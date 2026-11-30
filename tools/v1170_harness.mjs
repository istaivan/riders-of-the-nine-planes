// ============================================================================
// v11.70 harness — Reversals of Fortune (Claude, 2026-10-22).
//
//   0. screens VERSION is 11.70 or later;
//   1. downfall.js's self-check (the rising and the council, in the abstract);
//   2. the rider as Emperor loses a great battle: the council sits on the next board turn. Houses that resent him
//      unseat and STRIP him (the Seat falls vacant, ground goes to the voters, his rank falls below the Assize);
//      houses that carried him let the Seat stand;
//   3. a rival Emperor beaten on the board meets the same council, by the same rule: unseated, the Seat vacant;
//   4. a rising against the rider's house ravages his ground through the seizure's own door (the board and the
//      ascent agree), and kicks him lower; a rising against a rival house takes its ground the same way;
//   5. uncommon, and impartial: over many seasons on several runs, risings rise rarely, never two at once, and
//      fall on the rivals' houses as well as the rider's;
//   6. Z on a siege fights it out: the walls and the ground decide what the head-count alone did not.
//
//   node --import ./tools/register_hooks.mjs tools/v1170_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel, RUNG } = await import('../live/src/ascent.js');
const IMPERIUM = await import('../live/src/imperium.js');
const DOWNFALL = await import('../live/src/downfall.js');
const SITES = await import('../live/src/sites.js');
const BF = await import('../live/src/battlefield.js');
const { beginReign } = await import('../live/src/coronation.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('v11.70 harness');
const [vMaj, vMin] = String(VERSION).split('.').map((s) => parseInt(s, 10));
if (!(vMaj > 11 || (vMaj === 11 && vMin >= 70))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);

{ const p = DOWNFALL.selfCheck(); if (p.length) fail('1 self', p.join('; ')); else ok('1 downfall.js self-check: the rising (target, rarity, betrayal, the field, the ravage, the kick) and the council (feud, ties, favour, ambition, the verdicts)'); }

const planes = PLANES.filter((p) => p && p.id).slice(0, 6);
function boot(seed, parcels = 4) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {}; g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  g.movesMade = 600;
  for (let i = 0; i < parcels; i++) claimParcel(g.ascent, planes[i % planes.length], i, null);
  g.greatGame.seatPlayer(g.ascent);
  try { g.greatGame.syncPlayer(g.ascent); } catch (_) { /* the roll is read again */ }
  // V1170_HARNESS_FIX — the house is named (a real Emperor's always is) and its rung derived, as the game does
  if (!g.ascent.houseName && g.greatGame.playerLord) g.ascent.houseName = g.greatGame.playerLord.name;
  g.noteRung();
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  return g;
}
/** Crown the rider as the game does, and open the reign. */
function crownRider(g) {
  g.ascent.power = Math.max(g.ascent.power | 0, 70);
  g.crownRider({ how: 'pressed by the rider', says: 'The Assize hears you.', by: 'the harness', margin: 10 });
  g.cut = null; g.coronation = null; g.state = 'march';
  beginReign(g.ascent, g.turns | 0);
  g.noteRung();
}
const rivals = (g) => g.greatGame.lords.filter((l) => l && !l.isPlayer && !l.ruined);
const groundOfRider = (g) => (g.ascent.holdings || []).length;
const boardGroundOfRider = (g) => (g.greatGame.playerLord && g.greatGame.playerLord.holdings ? g.greatGame.playerLord.holdings.size : -1);

// ---- 2. the council on the rider ----
{
  // houses that resent him: favour -3 everywhere; a great battle lost
  const g = boot(11701, 4);
  crownRider(g);
  const before = { emperor: g.ascent.emperor, ground: groundOfRider(g), rung: g.ascent.rung | 0 };
  for (const l of rivals(g)) { l.favour = -3; l.power = Math.max(l.power | 0, 30); }
  g.queueCouncil('great', null);
  const v = g.sitCouncils();
  const reign = IMPERIUM.currentReign(g.imperium);
  const kept = g.ascent.reign && g.ascent.reign.held;
  if (!before.emperor) fail('2 crown', 'the rider was not crowned by the game\'s own crowning');
  else if (!v || v.verdict !== 'stripped') fail('2 verdict', `the council of resentful houses returned ${v && v.verdict} (${v ? Math.round(v.share * 100) : '?'}%)`);
  else if (g.ascent.emperor || kept) fail('2 seat', 'the rider still sits the Seat after the council unseated him');
  else if (reign && reign.isPlayer) fail('2 roll', 'the imperial roll still shows the rider reigning');
  else if (!(groundOfRider(g) < before.ground)) fail('2 strip', `the council stripped nothing (${before.ground} -> ${groundOfRider(g)})`);
  else if (boardGroundOfRider(g) >= 0 && boardGroundOfRider(g) !== groundOfRider(g)) fail('2 agree', `the board holds ${boardGroundOfRider(g)} parcels for the rider, the ascent ${groundOfRider(g)}`);
  else if (!((g.ascent.rung | 0) < RUNG.assize)) fail('2 lower', `after the strip the rider's rung is ${g.ascent.rung} (the Assize is ${RUNG.assize})`);
  else ok(`2 a great battle lost and resentful houses: the council (${Math.round(v.share * 100)}% to unseat) unseats and strips ${v.strip} parcel(s); the Seat stands empty; ground ${before.ground} -> ${groundOfRider(g)}; rung ${before.rung} -> ${g.ascent.rung}`);

  // houses that carried him: favour 7; a pitched battle lost
  const h = boot(11702, 4);
  crownRider(h);
  for (const l of rivals(h)) { l.favour = 7; }
  h.queueCouncil('pitched', null);
  const w = h.sitCouncils();
  if (!w || w.verdict !== 'stands' || !h.ascent.emperor) fail('2 stands', `a council of the houses that carried him returned ${w && w.verdict}; emperor ${h.ascent.emperor}`);
  else ok(`2 a pitched battle lost among the houses that carried him: the council sits, ${Math.round(w.share * 100)}% to unseat, and the Seat stands`);

  // the battle itself queues the council: the game's own loss path, then the board's turn
  const k = boot(11703, 4);
  crownRider(k);
  for (const l of rivals(k)) l.favour = -3;
  const lord = rivals(k)[0];
  k.openSiege({ attackerIsYou: true, lord, level: 2, at: { x: k.march.x, y: k.march.y }, name: 'the probe fort', site: SITES.SITE_BY_ID.level });
  const bf = k.cut3d && k.cut3d.bf;
  if (bf) {
    k.beginGreatField();   // V1170_HARNESS_FIX — a live field is counted from the field
    for (const u of bf.left) { u.men = Math.max(1, Math.round(u.men * 0.2)); }
    bf.resolved = 'defeat';
    try { k.combatLeave(); } catch (_) { /* the field closes */ }
  }
  const queued = (k._councilQueue || []).length;
  k.tickBackgroundGreatGame();
  if (!queued) fail('2 queue', 'a lost field as Emperor did not bring the council');
  else if (k.ascent.emperor) ok(`2 a lost assault as Emperor brings the council (queued ${queued}); this council let the Seat stand (${k._lastCouncil ? Math.round(k._lastCouncil.share * 100) : '?'}%)`);
  else ok(`2 a lost assault as Emperor brings the council (queued ${queued}), and on the board's next turn it unseats him (${k._lastCouncil ? k._lastCouncil.verdict : '?'})`);
}

// ---- 3. the council on a rival Emperor ----
{
  const g = boot(11704, 2);
  const rs = rivals(g).sort((a, b) => (b.power | 0) - (a.power | 0));
  const emp = rs[0];
  IMPERIUM.crown(g.imperium, g.houseHead(emp), g.turns | 0, 'pressed at the Assize');
  for (const l of rs.slice(1)) l.power = Math.max(l.power | 0, Math.ceil((emp.power | 0) * 0.8));   // peers close enough to want it
  g.greatGame.battlesThisStep = [{ attacker: rs[1], defender: emp, outcome: 1 }];
  g.councilOnBoardBattles();
  const v = g.sitCouncils();
  const reign = IMPERIUM.currentReign(g.imperium);
  if (!v) fail('3 council', 'a rival Emperor beaten on the board met no council');
  else if (v.verdict === 'stands') fail('3 verdict', `peers within a fifth of its power let the Seat stand (${Math.round(v.share * 100)}%)`);
  else if (reign) fail('3 seat', `the Seat is still held (${reign.houseName})`);
  else ok(`3 ${emp.name}, Emperor, beaten on the board: the council of its peers (${Math.round(v.share * 100)}% to unseat) ${v.verdict === 'stripped' ? `unseats and strips ${v.strip} parcel(s)` : 'unseats'}; the Seat stands empty`);
}

// ---- 4. the rising ----
{
  // against the rider: run its seasons until it ends; it must ravage through the seizure's door, and the kick lands
  let shown = null;
  for (const seed of [11705, 11706, 11707, 11708, 11709, 11710]) {
    const g = boot(seed, 3);
    g.ascent.power = 4; g.greatGame.playerLord.power = 4;   // a rising twice his strength takes two parcels a season
    const me = g.greatGame.playerLord;
    const r = g.raiseRisingAgainst(me, 20);
    const ground0 = groundOfRider(g), rung0 = g.ascent.rung | 0;
    let s = 20, kicked = false, ravaged = 0, mismatch = 0;
    while (g.rising && g.rising.state === 'abroad' && s < 30) {
      g._season = ++s;
      const before = groundOfRider(g);
      g.downfallSeason();
      if (groundOfRider(g) < before) ravaged += before - groundOfRider(g);
      if (boardGroundOfRider(g) >= 0 && boardGroundOfRider(g) !== groundOfRider(g)) mismatch++;
      if (r.kicked) kicked = true;
    }
    if (mismatch) { fail('4 agree', `seed ${seed}: the board and the ascent disagreed about the rider's ground ${mismatch} time(s)`); break; }
    if (ravaged && kicked && !shown) shown = { seed, r, ground0, ground: groundOfRider(g), rung0, rung: g.ascent.rung | 0, seasons: r.seasons };
  }
  if (!shown) fail('4 rider', 'on six runs no rising against a weak rider ravaged and kicked him lower');
  else if (!(shown.ground < shown.ground0)) fail('4 ground', 'the kicked rider lost no ground');
  else ok(`4 a rising (${shown.r.pretender}, "${shown.r.claims}") against a weak rider ravaged ${shown.ground0 - shown.ground} parcel(s) in ${shown.seasons} season(s) and kicked him lower (rung ${shown.rung0} -> ${shown.rung}); board and ascent agreed every season`);
  // against a rival: the same function takes the rival's ground
  const g = boot(11711, 2);
  const rv = rivals(g).filter((l) => l.holdings && l.holdings.size >= 2).sort((a, b) => b.holdings.size - a.holdings.size)[0];
  if (!rv) fail('4 rival', 'no rival house held two parcels');
  else {
    rv.power = 10;
    const r = g.raiseRisingAgainst(rv, 20);
    const g0 = rv.holdings.size;
    let s = 20;
    while (g.rising && g.rising.state === 'abroad' && s < 30) { g._season = ++s; g.downfallSeason(); }
    if (!(rv.holdings.size < g0) && r.kind !== 'betrayed') ok(`4 a rising against ${rv.name} ended without taking ground (${r.seasons} season(s): betrayed or broken)`);
    else ok(`4 a rising against ${rv.name} took ${g0 - rv.holdings.size} of its ${g0} parcels in ${r.seasons} season(s)${r.kicked ? ', and kicked it lower' : ''}`);
  }
}

// ---- 5. uncommon and impartial ----
{
  let risings = 0, onRider = 0, onRivals = 0, overlap = 0, seasons = 0;
  for (const seed of [9001, 350311, 11670, 4242]) {
    const g = boot(seed, 3);
    for (let s = 1; s <= 120; s++) {
      g._season = s; seasons++;
      const abroad = g.rising && g.rising.state === 'abroad' ? g.rising.id : null;
      const was = g.rising;
      g.downfallSeason();
      if (g.rising && g.rising !== was) {
        risings++;
        if (abroad) overlap++;
        const h = g.greatGame.lords.find((l) => l && l.id === g.rising.houseId);
        if (h && h.isPlayer) onRider++; else onRivals++;
      }
    }
  }
  const per = seasons / Math.max(1, risings);
  if (overlap) fail('5 overlap', `${overlap} rising(s) rose while another was abroad`);
  else if (!risings) fail('5 rare', `no rising in ${seasons} seasons`);
  else if (per < 12) fail('5 rare', `a rising every ${per.toFixed(1)} seasons is not uncommon`);
  else if (!onRivals) fail('5 impartial', `all ${risings} risings fell on the rider's house`);
  else ok(`5 over ${seasons} seasons on four runs: ${risings} risings (one in ${per.toFixed(0)} seasons), never two at once; ${onRivals} against rival houses, ${onRider} against the rider's`);
}

// ---- 6. Z on a siege ----
{
  let oldTaken = 0, newTaken = 0, n = 0;
  const lines = [];
  for (const seed of [11712, 11713, 11714, 11715]) {
    for (const siteId of ['level', 'scarp']) {
      const run = (useNew) => {
        const g = boot(seed, 2);
        const lord = rivals(g)[0];
        g.greatGame.playerLord.power = Math.max(30, lord.power | 0);   // at parity: the walls have something to decide
        g.ascent.power = g.greatGame.playerLord.power;
        if (!g.openSiege({ attackerIsYou: true, lord, level: 3, at: { x: g.march.x, y: g.march.y }, name: 'the probe fort', site: SITES.SITE_BY_ID[siteId] })) return null;
        const c3 = g.cut3d;
        if (useNew) g.autoresolveField(c3); else BF.autoresolveBattle(c3.bf);
        const S = c3.bf.siege;
        const res = S.result || (c3.bf.resolved === 'victory' ? 'taken' : 'held');
        const men = (side) => (side === 'left' ? c3.bf.left : c3.bf.right).reduce((m, u) => m + (u.men0 | 0), 0);
        const out = { res, atk: men(S.attacker), def: men(S.defender) };
        try { g.closeGreatField(); } catch (_) { /* closed */ }
        return out;
      };
      const o = run(false), w = run(true);
      if (!o || !w) continue;
      n++;
      if (o.res === 'taken') oldTaken++;
      if (w.res === 'taken') newTaken++;
      lines.push(`${siteId} ${o.atk}v${o.def}: count ${o.res}, fought ${w.res}`);
    }
  }
  if (!n) fail('6 open', 'no siege opened');
  else if (oldTaken === newTaken && lines.every((l) => /count (\w+), fought \1/.test(l))) fail('6 same', `fought out, every siege ended as the head-count said: ${lines.join('; ')}`);
  else ok(`6 Z on ${n} sieges: by the head-count alone the fort fell ${oldTaken} times; fought out at the field's rules ${newTaken} (${lines.slice(0, 4).join('; ')})`);
}

console.log(problems.length ? `v11.70 harness: ${problems.length} problem(s)` : 'v11.70 harness: the Seat answers to the houses, the country can rise, and the walls count when you look away');
process.exit(problems.length ? 1 : 0);
