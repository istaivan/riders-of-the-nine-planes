// ============================================================================
// v11.71 harness — The Burning Script (Claude, 2026-10-22).
//
//   0. screens VERSION is 11.71 or later;
//   1. burning.js's self-check; EVERY program in burning-ciphers.js runs and halts; none of the words or drawings
//      they print are in the module's source;
//   2. THE AUGURS: a spent seal is read for an omen, once, and the grade's gift lands;
//   3. THE PLANS: a siege reads its kind's plan fresh (the engines' edge, the inset's drawing), and burnt after;
//      the edge measured on the gate;
//   4. THE MANIFESTOS: a rising proclaims one; each season it ravages, the burnt reading sways it;
//   5. THE TARIFF: the guild's surcharges are the machine's figures;
//   6. THE PAPERS: every horse's papers name it; a planted horse's papers name another; an honest mistake's do not;
//   7. THE ORDO: a council sits as long as the ordo burns; a second sitting reads the burnt ordo;
//   8. THE COUNT: Malbolge lines against the 4,097 of v11.70.
//
//   node --import ./tools/register_hooks.mjs tools/v1171_harness.mjs
// ============================================================================

import { readFileSync, readdirSync } from 'node:fs';
import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const BURN = await import('../live/src/burning.js');
const CIPH = await import('../live/src/burning-ciphers.js');
const SEALS = await import('../live/src/seals.js');
const SIEGE = await import('../live/src/siege.js');
const SITES = await import('../live/src/sites.js');
const BF = await import('../live/src/battlefield.js');
const { GUILD_STAGES } = await import('../live/src/bureaucracy.js');
const { runMalbolge } = await import('../live/src/malbolge.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('v11.71 harness');
const [vMaj, vMin] = String(VERSION).split('.').map((s) => parseInt(s, 10));
if (!(vMaj > 11 || (vMaj === 11 && vMin >= 71))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);

// ---- 1. the module, every program, and the source keeps no payload ----
{
  const self = BURN.selfCheck();
  const all = [];
  for (const g of Object.values(CIPH.OMENS)) for (const ps of Object.values(g)) all.push(...ps);
  for (const p of CIPH.PLANS) all.push(...p.caption, ...p.rows);
  for (const ps of CIPH.MANIFESTOS) all.push(...ps);
  for (const ps of CIPH.ORDO) all.push(...ps);
  all.push(...CIPH.TARIFF);
  for (const ps of Object.values(CIPH.PAPERS)) all.push(...ps);
  let bad = 0, steps = 0;
  for (const prog of all) { const r = runMalbolge(prog, { budget: BURN.BUDGET, churnWidth: 0 }); steps += r.steps | 0; if (r.halted !== 1 || !String(r.text || '').length) bad++; }
  const src = readFileSync(new URL('../live/src/burning-ciphers.js', import.meta.url), 'utf8');
  const leaks = ['Steppe Courser', 'Guild papers', 'quarterage', 'The doors are barred', 'scythes', 'augur', 'timber palisade'].filter((w) => src.includes(w));
  if (self.length) fail('1 self', self.join('; '));
  else if (all.length !== CIPH.PROGRAM_COUNT) fail('1 count', `${all.length} programs found, the module says ${CIPH.PROGRAM_COUNT}`);
  else if (bad) fail('1 run', `${bad} of ${all.length} programs did not halt with output`);
  else if (leaks.length) fail('1 leak', `the module's source carries ${leaks.join(', ')}`);
  else ok(`1 burning.js self-check; all ${all.length} programs ran and halted (${steps.toLocaleString()} steps); the source holds none of what they print`);
}

function boot(seed, parcels = 2) {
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
  const planes = PLANES.filter((p) => p && p.id).slice(0, 6);
  for (let i = 0; i < parcels; i++) claimParcel(g.ascent, planes[i % planes.length], i, null);
  g.greatGame.seatPlayer(g.ascent);
  try { g.greatGame.syncPlayer(g.ascent); } catch (_) { /* read again */ }
  if (!g.ascent.houseName && g.greatGame.playerLord) g.ascent.houseName = g.greatGame.playerLord.name;
  g.noteRung();
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  return g;
}
const rivals = (g) => g.greatGame.lords.filter((l) => l && !l.isPlayer && !l.ruined);
const logText = (g) => (g.log || []).map((l) => String((l && l.text) || l)).join('\n');

// ---- 2. the augurs ----
{
  const tally = { clear: 0, clouded: 0, dark: 0 };
  let gifts = 0, again = 0, shown = null;
  for (const pl of SEALS.sealedPlanes()) {
    const g = boot(11720);
    g.seals = SEALS.newSealState();
    for (let i = 1; i <= SEALS.stanchionCount(pl); i++) SEALS.readStanchion(pl, i, g.seals);
    g.player.buffs = {};
    const read = g.readAugury(pl);
    const a = g._lastAugury;
    if (!read || !a) continue;
    tally[a.grade]++;
    if ((a.grade === 'clear' && g.player.buffs.ward >= 12) || (a.grade === 'clouded' && g.player.buffs.haste >= 6) || a.grade === 'dark') gifts++;
    if (g.readAugury(pl)) again++;
    if (!shown) shown = a;
  }
  const n = tally.clear + tally.clouded + tally.dark;
  if (n !== SEALS.sealedPlanes().length) fail('2 read', `${n} of ${SEALS.sealedPlanes().length} spent seals gave an augury`);
  else if (again) fail('2 once', `${again} seal(s) gave a second augury`);
  else if (gifts !== n) fail('2 gift', `${n - gifts} omen(s) did not give their grade's gift`);
  else ok(`2 the augurs read all ${n} spent seals once each: ${tally.clear} clear, ${tally.clouded} clouded, ${tally.dark} dark (e.g. ${shown.planeId}, ${shown.grade}: "${shown.text.slice(0, 60)}…")`);
}

// ---- 3. the plans ----
{
  const g = boot(11721);
  const lord = rivals(g)[0];
  const open = () => { g.openSiege({ attackerIsYou: true, lord, level: 2, at: { x: g.march.x, y: g.march.y }, name: 'the probe fort', site: SITES.SITE_BY_ID.level }); return g.cut3d && g.cut3d.bf; };
  const close = () => { try { g.closeGreatField(); } catch (_) { /* closed */ } g.cut = null; g.state = 'march'; };
  const bf1 = open();
  const S1 = bf1 && bf1.siege;
  const first = S1 ? { fresh: S1.planFresh, edge: S1.planEdge, rows: S1.planRows, kind: S1.kind && S1.kind.id,
    said: S1.lines.some((l) => /burning script/.test(l)) || /burning script/.test(logText(g)) } : null;   // V1171_HARNESS_FIX — the lines are drained to the log
  close();
  const bf2 = open();
  const S2 = bf2 && bf2.siege;
  const second = S2 ? { fresh: S2.planFresh, edge: S2.planEdge, kind: S2.kind && S2.kind.id } : null;
  close();
  // the edge on the gate: the same ram, sixty seconds, with and without
  const CONFORM = await import('../live/src/fortconform.js');   // V1220_ISOLATE - the plan's edge measured on the field as the plan knew it
  const TERR = await import('../live/src/steepground.js');   // V1236_H1171 - the terraces make the fort hold until the wall is gone: the edge saturates (H14)
  const gateAfter = (edge) => { CONFORM.setConform(false); TERR.setTerraces(false); SIEGE.setEngineSense(false); SIEGE.setRamAnyWall(false); SIEGE.setEnginePickup(false); try { return gateAfterIn(edge); } finally { CONFORM.setConform(true); TERR.setTerraces(true); SIEGE.setEngineSense(true); SIEGE.setRamAnyWall(true); SIEGE.setEnginePickup(true); } };   // V1237_H1171 - 12.37's engine judgment makes crews stop pounding and go in; the edge is measured on the pounding (H14, measured)
  const gateAfterIn = (edge) => {
    const h = boot(11722);
    const L = rivals(h)[0];
    h.openSiege({ attackerIsYou: true, lord: L, level: 2, at: { x: h.march.x, y: h.march.y }, name: 'x', site: SITES.SITE_BY_ID.level });
    const bf = h.cut3d.bf; bf.siege.planEdge = edge; bf.autoAdvance = true;
    // V1171_HARNESS_FIX2 — the whole wall, four minutes
    const wall = () => Math.max(0, bf.siege.gate.hp) + bf.siege.segs.reduce((n, s) => n + Math.max(0, s.hp), 0);
    const hp0 = wall();
    for (let k = 0; k < 4800 && !bf.resolved; k++) { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); }
    return hp0 - wall();
  };
  const plain = gateAfter(1), edged = gateAfter(BURN.PLAN_EDGE);
  if (!first || !second) fail('3 open', 'no siege opened');
  else if (!first.fresh || first.edge !== BURN.PLAN_EDGE || !first.rows || first.rows.length !== BURN.PLAN_ROWS || !first.said) fail('3 fresh', `first siege: fresh ${first.fresh}, edge ${first.edge}, rows ${first.rows && first.rows.length}, said ${first.said}`);
  else if (second.kind === first.kind && (second.fresh || second.edge !== 1)) fail('3 burnt', `the second siege of ${first.kind} read the plan fresh again`);
  else if (!(edged > plain)) fail('3 edge', `the gate took ${plain.toFixed(1)} without the plan and ${edged.toFixed(1)} with it`);
  else ok(`3 the first siege of ${first.kind} reads its plan fresh (32 rows printed, the engines' edge ${BURN.PLAN_EDGE}); the second reads it burnt (edge ${second.edge}); in four minutes the wall took ${plain.toFixed(0)} without the plan, ${edged.toFixed(0)} with it`);
}

// ---- 4. the manifestos ----
{
  const g = boot(11723, 4);
  const me = g.greatGame.playerLord;
  const target = me;   // V1171_HARNESS_FIX3 — the rider's four parcels: a ravage leaves the rising abroad
  g.ascent.power = 1;
  target.power = 1;   // V1171_HARNESS_FIX — a weak house: the rising rises at its floor and ravages
  const r = g.raiseRisingAgainst(target, 20);
  const proclaimed = /The manifesto, in the Seal's own script|already burnt/.test(logText(g));
  let swayed = 0, s = 20, expected = 0;
  const house = g.greatGame.lords.find((l) => l && l.id === r.houseId);
  while (g.rising && g.rising.state === 'abroad' && s < 30) {
    g._season = ++s; const before = logText(g).length, took = r.taken;
    g.downfallSeason();
    if (r.taken > took && r.state === 'abroad') expected++;   // V1171_HARNESS_FIX2 — a ravage that leaves it abroad is heard
    if (/The manifesto is read again in the villages/.test(logText(g).slice(before))) swayed++;
  }
  if (r.manifesto == null) fail('4 manifesto', 'the rising carried no manifesto');
  else if (!proclaimed) fail('4 proclaim', 'the rising proclaimed nothing');
  else if (swayed !== expected) fail('4 heard', `${expected} ravaging season(s) left the rising abroad and its manifesto was heard in ${swayed}`);
  else if (!expected) fail('4 heard', `the rising never ravaged and stayed abroad (${r.seasons} season(s), took ${r.taken})`);
  else ok(`4 the rising (${r.pretender}) proclaims manifesto ${r.manifesto + 1} of ${BURN.MANIFESTO_COUNT}; it was heard burnt in ${swayed} ravaging season(s) of ${r.seasons}`);
}

// ---- 5. the tariff ----
{
  const t = BURN.tariff();
  const m = MOUNTS.find((x) => (x.cost | 0) > 0) || { cost: 10 };
  const q = GUILD_STAGES.quarterage.surcharge(m), e = GUILD_STAGES.entryfine.surcharge(m);
  if (q !== Math.ceil(m.cost * t.quarterage.pct / 100) + t.quarterage.flat || e !== Math.ceil(m.cost * t.entryfine.pct / 100) + t.entryfine.flat) fail('5 tariff', `the guild charged ${q} / ${e} on ${m.cost}`);
  else ok(`5 the guild reads its tariff off the machine (quarterage ${t.quarterage.pct}%+${t.quarterage.flat}, entry fine ${t.entryfine.pct}%+${t.entryfine.flat}): ${q} and ${e} essence on a ${m.cost}-essence mount`);
}

// ---- 6. the papers ----
{
  const g = boot(11724);
  let named = 0;
  for (const m of MOUNTS) if (g.readStallPapers({ mount: m }).ok) named++;
  const m = MOUNTS[3];
  const planted = g.readStallPapers({ mount: m, provenance: { kind: 'mount', motive: 'spite', houseId: 'h1' } });
  const honest = g.readStallPapers({ mount: m, provenance: { kind: 'mount', motive: 'mistake', houseId: 'h1' } });
  if (named !== MOUNTS.length) fail('6 papers', `${named} of ${MOUNTS.length} horses' papers named them`);
  else if (planted.ok || !planted.names) fail('6 forged', `a planted horse's papers passed (${planted.names})`);
  else if (!honest.ok) fail('6 honest', 'an honest mistake\'s papers did not name the horse');
  else ok(`6 all ${named} horses' papers name them; a planted ${m.name}'s papers name ${planted.names}; one sold by honest mistake keeps its own`);
}

// ---- 7. the ordo ----
{
  const g = boot(11725, 4);
  g.ascent.power = 70;
  g.crownRider({ how: 'x', says: 'x', by: 'x', margin: 1 });
  g.cut = null; g.coronation = null; g.state = 'march';
  const { beginReign } = await import('../live/src/coronation.js');
  beginReign(g.ascent, g.turns | 0); g.noteRung();
  for (const l of rivals(g)) l.favour = 8;
  g.queueCouncil('pitched', null);
  const w1 = g._councilQueue[0] && g._councilQueue[0].wait;
  let turns1 = 0, v = null;
  while (!v && turns1 < 8) { turns1++; v = g.sitCouncils(); }
  g.queueCouncil('pitched', null);
  const w2 = g._councilQueue[0] && g._councilQueue[0].wait;
  const said = /ordo burns for (\d+) steps/g;
  const steps = [...logText(g).matchAll(said)].map((m) => +m[1]);
  if (!(w1 >= 1) || turns1 !== w1) fail('7 wait', `the first sitting was to take ${w1} turn(s) and sat after ${turns1}`);
  else if (steps.length < 2 || steps[0] === steps[1]) fail('7 burnt', `the ordo burned for ${steps.join(' then ')} steps`);
  else ok(`7 the first council's ordo burned ${steps[0]} steps (${w1} turn), and it sat on the ${turns1}${turns1 === 1 ? 'st' : 'th'} turn; the second read the burnt ordo: ${steps[1]} steps, ${w2} turn(s)`);
}

// ---- 8. the count ----
{
  const dir = new URL('../malbolge/progs/', import.meta.url);
  const lines = (u) => readFileSync(u, 'utf8').split('\n').filter((l, i, a) => !(i === a.length - 1 && l === '')).length;
  let total = lines(new URL('../malbolge/vm.c', import.meta.url)), files = 1, burning = 0;
  for (const f of readdirSync(dir)) if (f.endsWith('.mb')) { const n = lines(new URL(f, dir)); total += n; files++; if (!/^seal-|^ward/.test(f)) burning += n; }
  const ratio = total / 4097;
  if (!(ratio >= 6)) fail('8 count', `${total} Malbolge lines, ${ratio.toFixed(2)} times v11.70's 4,097`);
  else ok(`8 Malbolge: ${total.toLocaleString()} lines in ${files} files (${burning.toLocaleString()} of them the burning script's), ${ratio.toFixed(2)} times v11.70's 4,097`);
}

console.log(problems.length ? `v11.71 harness: ${problems.length} problem(s)` : 'v11.71 harness: the stanchions taught six trades their script, and the machine does each of them');
process.exit(problems.length ? 1 : 0);
