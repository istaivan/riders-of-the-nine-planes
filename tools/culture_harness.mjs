// tools/culture_harness.mjs
// ============================================================================
// THE CUSTOMS OF THE NINE PLANES (v11.45, _out/graft_culture_v1145.py).
//
// Proves, in a real game and on its real board:
//   1. culture.selfCheck();
//   2. the board keeps the customs: over a seeded stretch of board turns its
//      wars are declared or entered as breaches, transfers are witnessed, the
//      High Bench hears every crooked one, and no parcel is held by two
//      houses at once after the Arbiter returns ground;
//   3. an undeclared war is priced by one scale (culture.undeclaredCost), any striker;
//   4. a bare board (no customs attached, as world_harness builds it) runs
//      without them and records nothing;
//   5. the Old Accord bites a rival and the rider by the same guard;
//   6. the Quiet War: a declared one is worth QUIET_EDGE on the one mission
//      rule both ways; an undeclared knife costs the sender, the rider too;
//   7. Warden-in-Absence, Shares in the Ways and a royal match, under a rival
//      Emperor: the warden is never the Seat, the ten shares are all allotted,
//      the royal in-law is named warden, and the Exchequer row is the figure
//      the season pays;
//   8. the stations: a mount above station costs one favour of the bench's
//      heaviest hall a season, and nothing when it suits;
//   9. the Customs page by real keys (pause, E, TAB, TAB) draws, and B files a
//      Bloodwrit for the Assize's fee (before §10: a second boot takes the keys);
//  10. the customs ride the save;
//  11. the rider's Bloodwrit is an act: the seasonal yield takes from the writ
//      house first, and the Arbiter witnesses the taking under the writ.
//
//   node --import ./tools/register_hooks.mjs tools/culture_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const CULTURE = await import('../live/src/culture.js');
const IMPERIUM = await import('../live/src/imperium.js');
const AGENTS = await import('../live/src/agents.js');
const { GreatGame } = await import('../live/src/greatgame.js');
const { claimParcel } = await import('../live/src/ascent.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('culture harness');
{
  const s = CULTURE.selfCheck();
  if (s.length) fail('1 self', s.join('; ')); else ok('1 culture.js self-check');
}

const dom = globalThis.__riderDom;
function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed;
  g.newRun(MOUNTS[0], { seed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.state = 'play';
  return g;
}

const g = boot(11450);
claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
g.refreshHouse();
const gg = g.greatGame;
const rivals = () => (gg.lords || []).filter((l) => l && !l.isPlayer && !l.beaten && l.holdings && l.holdings.size);

// ---- 2. the board keeps the customs ------------------------------------------------
{
  if (!gg) fail('2 board', 'the run has no Great Game');
  else {
    g.customsLink();
    const docket0 = g.culture.docket.length;
    for (let i = 0; i < 80; i++) { g.customsLink(); gg.step(); g.customsBoard(); }
    const c = g.culture;
    const writs = c.writs.length, breaches = c.breaches.filter((b) => b.kind === 'undeclared').length;
    const witnessed = c.docket.length - docket0;
    const unheard = c.docket.filter((e) => !e.heard).length;
    const owners = new Map();
    let doubled = 0;
    for (const l of gg.lords || []) {
      if (!l || l.isPlayer) continue;
      for (const h of l.holdings || []) { if (owners.has(h) && owners.get(h) !== l.id) doubled++; owners.set(h, l.id); }
    }
    if (writs + breaches === 0) fail('2 wars', 'eighty board turns and no war was declared or breached');
    else if (unheard) fail('2 bench', `${unheard} crooked transfer(s) left unheard after a board turn`);
    else if (doubled) fail('2 ground', `${doubled} parcel(s) held by two houses at once`);
    else ok(`2 eighty board turns: ${writs} writ(s), ${breaches} undeclared war(s), ${witnessed} transfer(s) witnessed, ${c.rulings.length} ruling(s); no parcel held twice`);
  }
}

// ---- 3. an undeclared war costs the striker ---------------------------------------
{
  const [a, b] = rivals();
  let law = null, before = 0, t = 0;
  // find a turn on which this house does not file (the draw is a hash of the turn)
  const kept = gg.culture;
  for (t = 1000; t < 1200; t++) {
    gg.culture = CULTURE.emptyCulture();   // a fresh register each try, so a filed writ does not end the search
    gg.turn = t;
    before = a.power | 0;
    law = gg._customs(a, b);
    if (law && !law.lawful) break;
  }
  gg.culture = kept;
  const you = g.customsYou();
  const yb = you.power | 0;
  const yl = CULTURE.goToWar(g.culture, you, b, 1300);
  if (!law || law.lawful) fail('3 house', 'no undeclared war found for a board house in 200 turns');
  else if ((before - (a.power | 0)) !== CULTURE.undeclaredCost(before)) fail('3 house', `cost ${before - a.power}, not ${CULTURE.undeclaredCost(before)}`);
  else if (yl.lawful || (yb - (you.power | 0)) !== CULTURE.undeclaredCost(yb)) fail('3 rider', 'the rider\'s undeclared war was not priced by the same scale');
  else ok(`3 an undeclared war is priced by one scale: ${a.name} (power ${before}) pays ${before - a.power}, the rider (power ${yb}) ${yb - you.power}`);
}

// ---- 4. a bare board records nothing ------------------------------------------------
{
  const bare = new GreatGame(((s) => () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; })(7), gg.lords.map((l) => l.faction).filter(Boolean).slice(0, 6));
  let threw = null;
  try { for (let i = 0; i < 40; i++) bare.step(); } catch (e) { threw = e; }
  if (threw) fail('4 bare', `a board without customs threw: ${threw.message}`);
  else if (bare.culture) fail('4 bare', 'a bare board grew customs of its own');
  else ok('4 a bare board (as world_harness builds it) runs forty turns with no customs');
}

// ---- 5. the Old Accord bites any breaker by the same guard ----------------------------
{
  const r = rivals()[0];
  const rp = r.power | 0, ap = g.ascent.power = 60;
  const guard = CULTURE.guardOf(g.customsReignLord()).strength;   // nobody reigns yet: the Assize's own muster
  const resR = g.customsBurn(r, { name: 'Marrowby' }, 12);
  const resY = g.customsBurn(g.customsYou(), { name: 'Ketterel' }, 12);
  const none = g.customsBurn(r, { name: 'Ashes' }, 0);
  if (!resR || !resY) fail('5 accord', 'a burn with folk in it broke nothing');
  else if ((rp - (r.power | 0)) !== resR.bite || (ap - (g.ascent.power | 0)) !== resY.bite
    || resR.bite !== CULTURE.accordBite(guard, rp) || resY.bite !== CULTURE.accordBite(guard, ap)) fail('5 accord', `bites ${rp - r.power} / ${ap - g.ascent.power}, scale ${CULTURE.accordBite(guard, rp)} / ${CULTURE.accordBite(guard, ap)}`);
  else if (none) fail('5 empty', 'an empty town broke the Accord');
  else ok(`5 the Accord bites by one scale: ${r.name} (power ${rp}) ${resR.bite}, the rider (power ${ap}) ${resY.bite}; an empty town breaks nothing`);
}

// ---- 6. the Quiet War --------------------------------------------------------------
{
  const r = rivals()[1] || rivals()[0];
  const agent = { skill: 3, depth: 0 };
  const base = AGENTS.missionOdds(agent, 'sabotage', { wardens: 0 });
  const ap = g.ascent.power = 40;
  const knife = g.customsErrand('you', r, 'remove');
  const paid = ap - (g.ascent.power | 0);
  CULTURE.fileWrit(g.culture, r, g.customsYou(), 'quiet', gg.turn | 0);
  const mine = g.customsErrand('you', r, 'sabotage');
  const theirs = g.customsErrand(r, 'you', 'wreck');
  const edged = AGENTS.missionOdds(agent, 'sabotage', { wardens: 0, writ: mine.edge });
  if (!knife.breach || paid !== CULTURE.knifeCost(ap)) fail('6 knife', `an undeclared knife: breach ${knife.breach}, cost ${paid}`);
  else if (!mine.lawful || !theirs.lawful || mine.edge !== CULTURE.QUIET_EDGE || theirs.edge !== CULTURE.QUIET_EDGE) fail('6 writ', 'a declared Quiet War does not bind both ways');
  else if (edged - base !== CULTURE.QUIET_EDGE) fail('6 odds', `the mission rule moved ${edged - base}, not ${CULTURE.QUIET_EDGE}`);
  else ok(`6 a knife without a writ costs the rider ${paid}; under a Quiet War both sides' agents gain ${CULTURE.QUIET_EDGE} odds (${base} -> ${edged})`);
}

// ---- 7. the Seat: warden, shares, a royal match, the Exchequer -------------------------
{
  const emperor = rivals().sort((x, y) => (y.power | 0) - (x.power | 0))[0];
  IMPERIUM.crown(g.imperium, { key: `h:${emperor.id}`, given: 'Ottar', houseId: emperor.id, houseName: emperor.name }, g.turns | 0, 'pressed');
  g.culture.warden = null;
  g.customsBoard();
  const w1 = g.culture.warden && g.culture.warden.id;
  const total = Object.values(g.culture.shares).reduce((x, y) => x + y, 0);
  g.match = { houseId: emperor.id, houseName: emperor.name, dowry: { parcels: 0, children: [], coin: 0 }, lift: 0, seasons: 0, issue: false, widowed: false, returned: false,
    spouse: { given: 'Ysolde', sex: g.riderSex === 'f' ? 'm' : 'f', kind: 'x', houseName: emperor.name } };
  g.customsMarriage(emperor);
  g.culture.warden.until = 0;
  g.customsBoard();
  const shareYou = g.culture.shares.you | 0;
  const income = g.customsIncome();
  const row = (g.exchequerData().income || []).find((r) => r && r.kind === 'ways_income');
  const c0 = g.coin | 0;
  g.customsSeason();
  const paid = (g.coin | 0) - c0;
  if (!w1 || w1 === String(emperor.id)) fail('7 warden', `the Seat named ${w1}`);
  else if (total !== CULTURE.WAYS_SHARES) fail('7 shares', `${total} shares allotted`);
  else if (!g.match.royal || !/imperial blood/.test(g.match.spouse.kind) || !g.culture.royal) fail('7 royal', 'a marriage into the reigning house was not a royal match');
  else if (g.culture.warden.id !== 'you' || shareYou < 3) fail('7 in-law', `warden ${g.culture.warden.id}, rider's shares ${shareYou}`);
  else if (!row || row.gross !== income || paid < income) fail('7 exchequer', `row ${row && row.gross}, income ${income}, season paid ${paid}`);
  else ok(`7 ${emperor.name} reigns: warden ${w1} then the royal in-law; ${total} shares (rider ${shareYou}); the Exchequer shows ${income} and the season pays it`);
}

// ---- 8. the stations --------------------------------------------------------------------
{
  const high = MOUNTS.find((m) => (m.tier | 0) >= 7);
  const low = MOUNTS.find((m) => (m.tier | 0) === 0);
  g.ascent.rung = 0;
  const judge = () => CULTURE.benchOf(gg.lords).find((l) => l && !l.isPlayer);
  g.mount = Object.assign({}, low);
  let j = judge(); let f0 = j.favour | 0;
  g.customsSeason();
  const suitCost = f0 - (judge().favour | 0);
  g.mount = Object.assign({}, high);
  j = judge(); f0 = j.favour | 0;
  g.customsSeason();
  const overCost = f0 - (j.favour | 0);
  if (suitCost !== 0) fail('8 suits', `a mount within station cost ${suitCost} favour`);
  else if (overCost !== 1) fail('8 above', `${high.name} (tier ${high.tier}) above a cavalier's station cost ${overCost} favour`);
  else ok(`8 ${low.name} suits a cavalier; ${high.name} (tier ${high.tier}) costs ${j.name} one favour a season`);
}

// ---- 9. the page, by keys -----------------------------------------------------------------
{
  g.state = 'paused'; g.emperorsListOpen = false; g.housePageOpen = false; g.customsPageOpen = false;
  pressKey('e'); pressKey('Tab'); pressKey('Tab');
  const open = !!g.customsPageOpen;
  let drew = null;
  try { g.drawCustomsPage(); } catch (e) { drew = e; }
  const target = g.customsTarget();
  for (const w of g.culture.writs) if (w.by === 'you' || w.against === 'you') w.closed = 'term';
  g.coin = 50;
  const writs0 = g.culture.writs.filter((w) => !w.closed).length;
  pressKey('b');
  const filed = g.culture.writs.filter((w) => !w.closed).length - writs0;
  const sections = g.customsPageSections();
  pressKey('Tab');
  const back = !g.customsPageOpen && !g.housePageOpen && g.emperorsListOpen;
  if (!open) fail('9 keys', 'E, TAB, TAB did not open the Customs page');
  else if (drew) fail('9 draw', drew.message);
  else if (filed !== 1 || (g.coin | 0) !== 50 - CULTURE.WRIT_FEE) fail('9 file', `B filed ${filed}, purse ${g.coin}`);
  else if (sections.length !== 10 || !sections.some((s) => s.head === 'THE LANDSRAAD IN SESSION') || !sections[0].rows.some(   // V1197_FIXTURE_9 — ten sections since the Landsraad sits (was nine)
    (r) => target && r.includes(target.name))) fail('9 page', 'the Bloodwrit section does not show the writ');
  else if (!back) fail('9 tab', 'TAB from the Customs did not return to the Emperors');
  else ok(`9 pause, E, TAB, TAB opens THE CUSTOMS; B files a Bloodwrit against ${target.name} for ${CULTURE.WRIT_FEE}; TAB returns to the Emperors`);
}

// ---- 10. the customs ride the save ---------------------------------------------------------
{
  const payload = JSON.parse(JSON.stringify(g.serializeRun()));
  const dst = boot(11451);
  dst.deserializeRun(payload);
  const a = g.culture, b = dst.culture;
  if (!b || b.writs.length !== a.writs.length || b.docket.length !== a.docket.length || !b.royal || (b.warden && b.warden.id) !== (a.warden && a.warden.id)) {
    fail('10 save', `writs ${b && b.writs.length}/${a.writs.length}, docket ${b && b.docket.length}/${a.docket.length}, royal ${!!(b && b.royal)}`);
  } else ok(`10 ${a.writs.length} writs, ${a.docket.length} witnessed transfers, the warden and the royal match ride the save`);
}

// ---- 11. the rider's Bloodwrit is an act: the yield prefers it, the Arbiter sees it ------------
{
  // the yield fires only for a seated house; the game seats the rider on the board as it takes a seat
  gg.seatPlayer(g.ascent);
  const quarry = g.customsWritPrey();
  const w = g.culture.writs.find((x) => !x.closed && x.by === 'you' && x.kind === 'blood');
  const taken0 = w ? (w.taken | 0) : 0;
  const docket0 = g.culture.docket.length;
  const last0 = g.culture.docket[g.culture.docket.length - 1];   // v11.53 — the docket is capped: at the cap a witness is a push and a shift, so the new entry is told by identity
  const won = quarry ? g.conquerFromHouse(quarry, 'three seasons of holding') : null;
  const e = g.culture.docket[g.culture.docket.length - 1];
  if (!w || !quarry || String(quarry.id) !== w.against) fail('11 prey', `the yield's first choice is ${quarry && quarry.name}, the writ is against ${w && w.againstName}`);
  else if (!won) fail('11 taking', `${quarry.name} yielded nothing (conquestParcel found no parcel)`);
  else if (!e || e === last0 || (g.culture.docket.length !== docket0 + 1 && g.culture.docket.length !== docket0) || e.how !== 'writ' || e.crooked) fail('11 arbiter', `witnessed as ${e && e.how} (docket ${docket0} -> ${g.culture.docket.length})`);
  else if ((w.taken | 0) !== taken0 + 1) fail('11 count', 'the taking was not counted on the writ');
  else ok(`11 the Bloodwrit names ${quarry.name} to yield first; the Arbiter witnesses ${e.place} under the writ (${w.taken} taken)`);
}

console.log(problems.length ? `culture harness: ${problems.length} problem(s)` : 'culture harness: every custom holds');
process.exit(problems.length ? 1 : 0);
