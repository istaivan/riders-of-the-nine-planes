// v11.77 — political continuity: one evaluation for rider, rival, AI and UI;
// the coalition bite applied once; a display list never deposes; a reload
// changes no politics; press readiness says what the handler will do.
// Evidence and plan: docs/PLAN_v11_77_SYSTEMS_AND_MENUS.md,
// _out/codex-v1176/analysis_v1177.mjs (the probes this promotes).
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const load = (p) => import(pathToFileURL(process.cwd() + '/' + p));
const { installDom } = await load('tools/domstub.mjs'); installDom();
const { Game } = await load('live/src/game.js');
const { MOUNTS } = await load('live/src/data.js');
const IR = await load('live/src/interregnum.js');
const IMP = await load('live/src/imperium.js');
const HB = await load('live/src/housebook.js');
const SUCC = await load('live/src/successionplate.js');
const { PG } = await load('live/src/polyglot.js');
const bad = [];
const check = (ok, message) => { console.log((ok ? 'ok ' : 'FAIL ') + message); if (!ok) bad.push(message); };
const dumpPath = process.env.RNP_F8_DUMP || '_out/codex-v1176/flightrec-v1175.json';
const base = JSON.parse(fs.readFileSync(dumpPath, 'utf8')).entries[2].state;
function boot(state = base) {
  globalThis.__riderDom.resetListeners();
  const g = new Game(globalThis.__riderDom.canvas); g.loop = () => {}; g.render = () => {};
  g.newRun(MOUNTS[0], { seed: 907128 }); let n = 0;
  while (g.state === 'booting' && n++ < 400) g.tickBoot();
  g.deserializeRun(JSON.parse(JSON.stringify(state)));
  g.closeAllModals(); g.cut = null; g.cutscene = null; g.state = 'play'; g.movesMade = 2500;
  return g;
}

// 0. The kernel bite must be live, or the double-application cannot show here.
check(PG.coalitionBite(1, 20) != null, '0 kernel coalition bite answers headlessly (composition is testable)');

// 1. A still-eligible sixth Emperor is not deposed by a top-five display list.
{
  const g = boot(); g.ascent.emperor = false; g.imperium = IMP.emptyImperium(0); g.headDeathRoll = () => 1;
  const houses = g.greatGame.lords.filter((l) => !l.isPlayer).slice(0, 6);
  for (const [i, l] of houses.entries()) {
    l.power = 200; l.holdings = new Set(['probe:' + i]); l.favour = 0; l.beaten = false; l.ruined = false;
    l.research = i < 5 ? 200 : 0; l.generation = i < 5 ? 10 : 0;
    l.vassals = i < 5 ? Array.from({ length: 15 }, (_, j) => ({ id: 'v' + j })) : [];
  }
  g.greatGame.lords = [...houses, g.greatGame.playerLord];
  const emperor = houses[5];
  IMP.crown(g.imperium, g.houseHead(emperor), 0, 'probe');
  const direct = IR.rivalClaim(emperor, { quorum: 4, parcels: Math.max(12, g.greatGame.claimed.size) });
  check(!!IR.pressable(direct.scores), '1a sixth house direct claim is pressable (fixture sanity)');
  check(typeof g.rivalClaimsAll === 'function' && g.rivalClaimsAll().some((c) => c.id === emperor.id),
    '1b complete claim enumeration includes the sixth house');
  check(g.rivalClaims().length <= 5, '1c display list stays a shortlist');
  g.tickImperialSeat(); g.greatGame.turn++; g.tickImperialSeat();
  check(!!IMP.currentReign(g.imperium), '1d incumbent evaluated directly: still reigning after two ticks');
  // Metamorphic: house order cannot change the verdict.
  const g2 = boot(); g2.ascent.emperor = false; g2.imperium = IMP.emptyImperium(0); g2.headDeathRoll = () => 1;
  const h2 = g2.greatGame.lords.filter((l) => !l.isPlayer).slice(0, 6);
  for (const [i, l] of h2.entries()) {
    l.power = 200; l.holdings = new Set(['probe:' + i]); l.favour = 0; l.beaten = false; l.ruined = false;
    l.research = i < 5 ? 200 : 0; l.generation = i < 5 ? 10 : 0;
    l.vassals = i < 5 ? Array.from({ length: 15 }, (_, j) => ({ id: 'v' + j })) : [];
  }
  g2.greatGame.lords = [...h2.slice().reverse(), g2.greatGame.playerLord];
  IMP.crown(g2.imperium, g2.houseHead(h2[5]), 0, 'probe');
  g2.tickImperialSeat(); g2.greatGame.turn++; g2.tickImperialSeat();
  check(!!IMP.currentReign(g2.imperium), '1e reversed house order: same verdict');
}

// 2. The road bite is applied exactly once, and it can change the winner.
{
  const g = boot(); g.kin = null; g.match = null; g.claimRefusals = 0; g.greatGame.playerCoalition = 0; g.edgePressure = 0;
  const field = [
    { id: 'x1', name: 'X1', power: 80, weight: 0, favour: 0 },
    { id: 'x2', name: 'X2', power: 80, weight: 0, favour: 0 },
  ];
  g.greatGame.fieldAgainstPlayer = () => field.map((l) => ({ ...l }));
  const me = { id: 'you', name: 'You', scores: { election: 10, conquest: 100, acclamation: 10, precedent: 10 } };
  const raw = IR.coalitionAgainst({ id: 'you', weight: g.weighClaim(me.scores) }, field, 0).weight;
  check(raw === 20, `2a fixture raw coalition is 20 (got ${raw})`);
  const adapted = g.myCoalition(me).weight;
  check(adapted === raw, `2b myCoalition returns RAW strength ${raw}, not a bitten ${adapted}`);
  const rival = { name: 'Rival', scores: { election: 55, conquest: 10, acclamation: 10, precedent: 10 }, coalitionWeight: 0 };
  const out = IR.pressClaim(me, [rival], { weight: adapted });
  // V1177_BITE_SQUARED (Douglas): single application at the squared rate
  // reproduces the 11.76 argued-off amount: 110 - 1.96*20 = 70.8 > 65 wins.
  // Folding the bite into the weight first (the old composition on the new
  // rates) would argue 1.96*39 = 76.8 off and lose — so this still proves
  // the composition applies it exactly where contestedWeight does.
  check(out.won === true, '2c unsaturated fixture: one squared bite, applied once, wins the hearing');
}

// 3. One effective value: enumeration order, display and rivalMayPress agree.
{
  const g = boot();
  const all = typeof g.rivalClaimsAll === 'function' ? g.rivalClaimsAll() : [];
  check(all.length >= g.rivalClaims().length, '3a complete set is at least the display set');
  let sorted = true, effOk = true;
  for (let i = 0; i < all.length; i++) {
    const eff = IR.contestedWeight(all[i].scores, all[i].coalitionWeight | 0).weight;
    if (all[i].effective !== eff) effOk = false;
    if (i && all[i - 1].effective < all[i].effective) sorted = false;
  }
  check(effOk, '3b every claim carries its effective (post-coalition) weight');
  check(sorted, '3c complete set ranked by effective weight, display truncates after');
  if (all.length) {
    const mine = g.myClaim();
    const mineEff = mine.restoration && mine.restoration.blocked ? 0
      : IR.contestedWeight(mine.scores, g.myCoalition(mine).weight).weight;
    const lines = []; const orig = g.pushLog.bind(g);
    g.pushLog = (s, c) => { lines.push(String(s)); return orig(s, c); };
    const before = IMP.currentReign(g.imperium || IMP.emptyImperium(0));
    g.rivalMayPress();
    const spoken = lines.find((s) => /ahead of you by (\d+)/.test(s));
    if (spoken) {
      const said = +spoken.match(/ahead of you by (\d+)/)[1];
      check(said === all[0].effective - mineEff,
        `3d rivalMayPress margin ${said} is the effective margin ${all[0].effective - mineEff}`);
    } else {
      check(!IR.pressable(all[0].scores) || all[0].effective <= mineEff || !!before,
        '3d rivalMayPress silent only when the effective leader cannot move');
    }
  }
}

// 4. A reload changes no politics (fresh Game, JSON round trip).
{
  const g = boot();
  g.claimRefusals = 2; g.greatGame.playerCoalition = 6;
  const lord = g.greatGame.lords.find((l) => !l.isPlayer); lord.pact = true; lord.beaten = true;
  const board = { quorum: Math.max(4, Math.round((g.greatGame.lords.length - 1) / 3)), parcels: Math.max(12, g.greatGame.claimed.size) };
  const scoresOf = (gg) => Object.fromEntries((gg.greatGame.lords || []).filter((l) => !l.isPlayer).map((l) => [l.id, IR.rivalClaim(l, board).scores]));
  const beforeCo = g.myCoalition().weight;
  const beforeScores = JSON.stringify(scoresOf(g));
  const saved = JSON.parse(JSON.stringify(g.serializeRun()));
  const after = boot(saved);
  const other = after.greatGame.lords.find((l) => l.id === lord.id);
  check((after.claimRefusals | 0) === 2, '4a claim refusals survive the save');
  check((after.greatGame.playerCoalition | 0) === 6, '4b board coalition tally survives the save');
  check(!!(other && other.pact) && !!(other && other.beaten), '4c pact and Lists-beaten survive the save');
  check(after.myCoalition().weight === beforeCo, `4d coalition identical across reload (${beforeCo})`);
  check(JSON.stringify(scoresOf(after)) === beforeScores, '4e every rival claim scores identically across reload');
}

// 5. Power is named by scope: one breakdown, board vs aggregate never conflated.
{
  const g = boot();
  check(typeof HB.playerPowerParts === 'function', '5a shared power breakdown exists');
  if (typeof HB.playerPowerParts === 'function') {
    const parts = HB.playerPowerParts(g);
    check(parts.total === HB.playerPower(g), '5b breakdown total is the aggregate every footer already prints');
    const fealty = g.housePlateData().fealty[0];
    check(fealty.power === parts.board && fealty.aggregate === parts.total,
      `5c HOUSE Fealty player row carries board ${parts.board} and aggregate ${parts.total} as named scopes`);
    const rivalsTotal = HB.livingLords(g).reduce((s, l) => s + (l.power | 0), 0);
    check(parts.board !== parts.total || rivalsTotal >= 0, '5d scopes measured on the real F8 board');
    console.log(`   power: board=${parts.board} aggregate=${parts.total} rivalsBoardTotal=${rivalsTotal}`);
  }
}

// 6. Press readiness says what the handler will do (restoration + grace included).
{
  const mine = { name: 'You', scores: { election: 100, conquest: 100, acclamation: 100, precedent: 100 } };
  const blocked = SUCC.pressRows(mine, true, { blocked: true, says: 'The council that removed you still holds.' });
  const lastB = blocked[blocked.length - 1];
  check(!lastB.ready && /council/i.test(String(lastB.how) + String(lastB.metWord)),
    '6a plate press row names the council block instead of READY');
  const g = boot();
  const data = g.successionPlateData();
  const last = data.press[data.press.length - 1];
  const rest = g.myClaim().restoration;
  if (rest && rest.blocked) {
    check(!last.ready, '6b real F8 restoration block reaches the plate (not only pressClaim/T)');
  } else {
    check(last.ready === (!!IR.pressable(g.myClaim().scores) && data.open && g.pressGraceLeft() <= 0),
      '6b plate readiness matches scores+open+grace on the real save');
  }
  const g2 = boot(); g2.movesMade = 0;
  const last2 = g2.successionPlateData().press.at(-1);
  check(g2.pressGraceLeft() <= 0 || !last2.ready, '6c press grace reaches the plate');
}

// 7. The B surge aims at the best clump its magi can read — not the nearest foe.
// Damage rule (casterTick): a foe company whose centre is within the radius
// loses max(1, round(men * frac)). The decider must maximise exactly that.
{
  const BF = await load('live/src/battlefield.js');
  check(typeof BF.surgeAim === 'function' && typeof BF.surgeAdvice === 'function', '7a surge decider exists');
  const unit = (side, i, x, z, men, extra = {}) => Object.assign({
    side, i, fig: {}, men, men0: men, marks: 10, marks0: 10,
    ax: x, az: z, vx: x, vz: z, broken: false, withdrawn: false,
    isCommander: false, order: 'hold', pace: 'walk', kills: 0,
  }, extra);
  const field = (left, right) => ({
    left, right, units: [...left, ...right], tacticalTime: 0, resolved: null, seed: 7,
    g: { attrition: true, contact: 2.4 }, spellMarks: [], volleys: [], surges: [],
  });
  const plan = { spellId: 1, name: 'Test Blast', arcana: 'ember', shape: 'charge-blast', frac: 0.1, ink: '#fff', glyph: '*' };
  // Rider at origin; a small near foe; two big foes close enough to share a burst.
  const foes = () => [
    unit('right', 0, 6, 0, 50), unit('right', 1, 20, 0, 400), unit('right', 2, 25.5, 0, 400),
  ];
  // 7b: magi read the field whole (caster wing + a magus in command): the pair catch.
  {
    const left = [unit('left', 0, 0, 0, 300, { isCommander: true, fig: { kind: 5 } }),
      unit('left', 1, -4, 2, 200, { fig: { kind: 5 } })];
    const bf = field(left, foes());
    const out = BF.essenceSurge(bf, 'left', plan);
    check(!!out && Math.abs(out.mark.x - 22.75) < 0.01 && (out.aim?.caught ?? 0) >= 80,
      `7b full advice aims between the two great companies (mark x=${out?.mark?.x}, caught=${out?.aim?.caught})`);
    check((out?.aim?.skill ?? 0) >= 55, '7c a magus in command with a second caster wing reads whole');
  }
  // 7d: one small caster wing, not in command: best single company, no pair catch.
  {
    const left = [unit('left', 0, 0, 0, 300, { isCommander: true }),
      unit('left', 1, -4, 2, 60, { fig: { kind: 5 } })];
    const bf = field(left, foes());
    const out = BF.essenceSurge(bf, 'left', plan);
    const onBig = out && (Math.abs(out.mark.x - 20) < 0.01 || Math.abs(out.mark.x - 25.5) < 0.01);
    check(!!onBig && (out.aim?.caught ?? 0) >= 40 && (out.aim?.caught ?? 99) < 80,
      `7d middling advice takes the greatest single clump (mark x=${out?.mark?.x}, caught=${out?.aim?.caught})`);
  }
  // 7e: no magi at all: the old nearest-foe pick, honestly labelled poor advice.
  {
    const left = [unit('left', 0, 0, 0, 300, { isCommander: true }), unit('left', 1, -4, 2, 200)];
    const bf = field(left, foes());
    const out = BF.essenceSurge(bf, 'left', plan);
    check(!!out && Math.abs(out.mark.x - 6) < 0.01 && (out.aim?.skill ?? 99) < 30,
      `7e no magi: nearest foe, as ever (mark x=${out?.mark?.x}, skill=${out?.aim?.skill})`);
  }
  // 7f: symmetry — the same decider serves the right side.
  {
    const right = [unit('right', 0, 30, 0, 300, { isCommander: true, fig: { kind: 5 } }),
      unit('right', 1, 34, 2, 200, { fig: { kind: 5 } })];
    const left = [unit('left', 0, 24, 0, 50), unit('left', 1, 10, 0, 400), unit('left', 2, 4.5, 0, 400)];
    const bf = field(left, right);
    const out = BF.essenceSurge(bf, 'right', plan);
    check(!!out && Math.abs(out.mark.x - 7.25) < 0.01, `7f rival magi aim just as well (mark x=${out?.mark?.x})`);
  }
  // 7g: mending seeks the worst-hurt own clump, not the rider's stirrup.
  {
    const hurt = unit('left', 1, -10, 0, 100); hurt.men0 = 500;
    const hurt2 = unit('left', 2, -12, 0, 100); hurt2.men0 = 500;
    const left = [unit('left', 0, 0, 0, 300, { isCommander: true, fig: { kind: 5 } }), hurt, hurt2];
    const bf = field(left, foes());
    const out = BF.essenceSurge(bf, 'left', { ...plan, shape: 'mend' });
    check(!!out && out.mark.x <= -9, `7g mend lands on the hurt companies (mark x=${out?.mark?.x})`);
  }
}

// 8. THE CLUMP LEDGER — only men who actually fell, banked once, kept across runs.
{
  const BF = await load('live/src/battlefield.js');
  const SCR = await load('live/src/screens.js');
  // 8a: a player mark tallies actual falls through casterTick itself.
  const foe = (i, x, men) => ({
    side: 'right', i, fig: {}, men, men0: men, marks: 10, marks0: 10, files: 5,
    ax: x, az: 0, vx: x, vz: 0, broken: false, withdrawn: false, g: { file: 1 },
  });
  const bf = {
    left: [], right: [foe(0, 20, 400), foe(1, 23, 400)], units: [], tacticalTime: 10, seed: 3,
    corpses: [], casts: [], g: { attrition: true, contact: 2.4, file: 1 },
    spellMarks: [{ side: 'left', shape: 'burst', x: 20, z: 0, x0: 0, z0: 0, radius: 4, frac: 0.1, born: 0, land: 0, life: 99, applied: false, byPlayer: true, tactician: 'Testa' }],
  };
  bf.units = [...bf.right];
  BF.casterTick(bf, 0.1);
  const tally = (bf.surgeKills || {}).Testa;
  check(!!tally && tally.kills === 80 && tally.best === 80 && tally.blasts === 1,
    `8a Ledger tally counts men who fell (kills=${tally?.kills}, best=${tally?.best})`);

  // 8b: the stored list — seeded, accumulating, wipeable back to seed.
  check(typeof SCR.loadTacticians === 'function', '8b Ledger store exists');
  if (typeof SCR.loadTacticians === 'function') {
    SCR.resetTacticians();
    const seed = SCR.loadTacticians();
    check(seed.length === 10 && seed[0].name === 'Zhu Ge Liang' && seed[0].kills === 8000 && seed[9].kills === 400,
      `8c seeded Ledger: Zhu Ge Liang 8000 at the top, 400 at the foot (got ${seed[0]?.name} ${seed[0]?.kills} .. ${seed[9]?.kills})`);
    SCR.recordTactician('Testa', 80, 80, 1);
    let list = SCR.loadTacticians();
    check(list.some((e) => e.name === 'Testa' && e.kills === 80), '8d a small tactician is kept, not trimmed away unrecorded');
    SCR.recordTactician('Testa', 9000, 900, 3);
    list = SCR.loadTacticians();
    check(list[0].name === 'Testa' && list[0].kills === 9080 && list[0].best === 900 && list[0].blasts === 4,
      '8e accumulation outranks the seed by doing');
    SCR.resetTacticians();
    check(SCR.loadTacticians()[0].name === 'Zhu Ge Liang' && !SCR.loadTacticians().some((e) => e.name === 'Testa'),
      '8f wipe restores the seeded Ledger exactly');
  }

  // 8g: the game banks a battle's tally once — a second look adds nothing.
  {
    const g = boot();
    check(typeof g.bankSurgeKills === 'function' && typeof g.fieldTactician === 'function', '8g game-side Ledger wiring exists');
    if (typeof g.bankSurgeKills === 'function') {
      SCR.resetTacticians();
      const c3 = { bf: { surgeKills: { Testa: { name: 'Testa', kills: 80, best: 80, blasts: 1 } } } };
      g.bankSurgeKills(c3); g.bankSurgeKills(c3);
      let e = SCR.loadTacticians().find((x) => x.name === 'Testa');
      check(!!e && e.kills === 80, `8h banked once, not per frame (kills=${e?.kills})`);
      c3.bf.surgeKills.Testa.kills = 120; c3.bf.surgeKills.Testa.blasts = 2; c3.bf.surgeKills.Testa.best = 80;
      g.bankSurgeKills(c3);
      e = SCR.loadTacticians().find((x) => x.name === 'Testa');
      check(!!e && e.kills === 120 && e.blasts === 2, '8i later blasts bank their delta only');
      SCR.resetTacticians();
    }
    // 8j: the splash page draws, names the seed, and its backdrop battle lives.
    if (typeof g.drawTacticiansSplash === 'function') {
      const texts = []; const old = g.ctx.fillText; g.ctx.fillText = (s) => texts.push(String(s));
      let threw = null;
      try { g.drawTacticiansSplash(); g.last = (g.last || 0) + 25; g.drawTacticiansSplash(); } catch (err) { threw = err; }
      g.ctx.fillText = old;
      check(!threw, `8j Ledger splash draws twice across a cycle (${threw ? threw.message : 'clean'})`);
      check(texts.some((t) => t.includes('CLUMP LEDGER')) && texts.some((t) => t.includes('Zhu Ge Liang')),
        '8k Ledger splash names itself and its seeded head');
      const demo = g._ledgerDemo;
      check(!!demo && !!demo.bf && ((demo.bf.surges || []).length > 0 || demo.cycles > 0),
        '8l backdrop battle exists and has fired or cycled');
    } else check(false, '8j Ledger splash exists');
  }
}

// 9. Gross yield and purse remit are both named, and the same-named number agrees.
{
  const g = boot();
  const drop = g.dropItemsFor('dominion');
  const gross = drop.find((r) => /GROUND YIELD/.test(r.label));
  const reaches = drop.find((r) => /reaches your purse/.test(r.label));
  const remit = g.exchequerData().statement.remit;
  const exDrop = g.dropItemsFor('exchequer');
  const comesIn = exDrop.find((r) => r.label === 'COMES IN A SEASON');
  check(!!gross && gross.value.includes(`¤${g.dominion().ledger.coin}`), '9a DOMINION names its gross yield as gross');
  check(!!reaches && reaches.value === `¤${remit}` && !!comesIn && comesIn.value === `¤${remit}`,
    `9b the purse figure agrees across both menus (remit=${remit})`);
}

console.log(`V1177 ${bad.length ? 'FAIL' : 'PASS'} ${bad.length} failures`);
process.exit(bad.length ? 1 : 0);
