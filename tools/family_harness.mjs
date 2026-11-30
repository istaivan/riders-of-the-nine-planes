// tools/family_harness.mjs
// ============================================================================
// THE LINE GOES ON (v11.46, _out/graft_family_v1146.py).
//
// Proves, in a real game, on the board's own seasons (tickStores):
//   1. family.selfCheck() (including 2,000 random forests: no overlaps, no
//      crossings, compact);
//   2. an heir weds within ten family years of riding in (18-25), dated, to a
//      named spouse of a real house;
//   3. their children are born at issue, dated, grow on the family clock and
//      at sixteen ride with the house, mounted, with their parent recorded;
//   4. succession: the eldest heir takes up the house WITH their marriage,
//      the fallen head is dated (born before died), and no flood of
//      sixteen-year-olds arrives;
//   5. the comrade road by real keys (pause, E, TAB, W), and a comrade's
//      death widows the marriage;
//   6. personal arms: the head bears the house's arms plain, every child a
//      differenced coat of its own, a grandchild differenced from its parent;
//   7. the trees: the family tree's real layout has no overlap; both trees
//      draw; ← → pan and clamp; a marriage between houses is a reference card;
//   8. everything rides the save.
//
//   node --import ./tools/register_hooks.mjs tools/family_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const FAMILY = await import('../live/src/family.js');
const HEIRS = await import('../live/src/heirs.js');
const { claimParcel } = await import('../live/src/ascent.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('family harness');
{
  const s = FAMILY.selfCheck();
  if (s.length) fail('1 self', s.join('; ')); else ok('1 family.js self-check (2,000 random forests: no overlap, no crossing, compact)');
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
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.refreshHouse();
  return g;
}

const g = boot(11460);
const heirs = () => g.familyPeople();
const house = (g.greatGame.lords || []).find((l) => l && !l.isPlayer && l.holdings && l.holdings.size);
g.match = { houseId: house.id, houseName: house.name, dowry: { parcels: 0, children: [], coin: 0 }, lift: 0, seasons: 0, issue: false, widowed: false, returned: false,
  spouse: HEIRS.spouseOf(house, 5, g.riderSex), weddedHS: g.familyNowHs() };

// ---- 2. an heir weds within ten family years ---------------------------------------------
let eldest = null;
{
  let n = 0;
  while (!heirs().length && n++ < 20) g.tickStores();
  eldest = HEIRS.eldestHeir(heirs());
  let s = 0;
  while (eldest && !eldest.match && s++ < 80) g.tickStores();
  const m = eldest && eldest.match;
  const at = m ? m.weddedAt : null;
  if (!eldest) fail('2 heir', 'no heir rode in');
  else if (!m) fail('2 wed', `${eldest.name} unwed after ${s} seasons (age ${FAMILY.familyAge(eldest)})`);
  else if (at < FAMILY.WED_FROM || at > 25 || at - 16 > 10) fail('2 age', `wed at ${at}`);
  else if (m.weddedHS == null || !m.spouse || !m.spouse.given || !m.houseName) fail('2 record', JSON.stringify(m));
  else ok(`2 ${eldest.name} weds ${m.spouse.given} of ${m.houseName} at ${at}, ${FAMILY.hsText(m.weddedHS)}`);
}

// ---- 3. children born, grow, and ride at sixteen ---------------------------------------------
{
  let s = 0;
  while (!(g.houseChildren || []).some((c) => c.parentId === eldest.id) && s++ < 20) g.tickStores();
  const child = (g.houseChildren || []).find((c) => c.parentId === eldest.id);
  if (!child) fail('3 born', 'no child of the heir after issue');
  else {
    const born = child.bornHS;
    const target = child.id;
    let k = 0;
    while ((g.houseChildren || []).some((c) => c.id === target) && k++ < 16 * FAMILY.FAMILY_YEAR + 8) g.tickStores();
    const rider = heirs().find((p) => p.id === target);
    if (born == null) fail('3 date', 'a child born undated');
    else if (!rider) fail('3 rides', `${child.name} did not come of age in ${k} seasons`);
    else if (FAMILY.familyAge(rider) !== 16 || !rider.mount || rider.parentId !== eldest.id) fail('3 heir', `age ${FAMILY.familyAge(rider)}, mount ${!!rider.mount}, parent ${rider.parentId}`);
    else ok(`3 ${child.name} born ${FAMILY.hsText(born)} to ${eldest.name}; at sixteen (${k} seasons) rides on ${rider.mount.name}`);
  }
}

// ---- 6. personal arms ----------------------------------------------------------------------------
{
  const t = g.familyTreeData();
  const byId = new Map(t.nodes.map((n) => [n.id, n]));
  const riderArms = g.personalArms(byId.get('rider'), byId);
  const kids = t.nodes.filter((n) => n.kind === 'heir' && n.parent === 'rider');
  const coats = kids.map((n) => g.personalArms(n, byId));
  const grand = t.nodes.find((n) => n.kind === 'heir' && n.parent && n.parent !== 'rider');
  const gArms = grand ? g.personalArms(grand, byId) : null;
  const pArms = grand ? g.personalArms(byId.get(grand.parent), byId) : null;
  const blaz = (a) => a && a.blazon;
  if (riderArms !== g.ascent.arms) fail('6 head', 'the head does not bear the house arms plain');
  else if (coats.some((c) => !c || blaz(c) === blaz(riderArms))) fail('6 child', 'a child bears the house arms undifferenced');
  else if (new Set(coats.map(blaz)).size !== coats.length && coats.length > 1) fail('6 siblings', 'two children bear the same coat');
  else if (grand && (!gArms || blaz(gArms) === blaz(pArms))) fail('6 grandchild', 'a grandchild bears their parent\'s coat');
  else ok(`6 the head bears the house arms plain; ${coats.length} children each differenced${grand ? `; ${grand.name} differences again: ${blaz(gArms)}` : ''}`);
}

// ---- 7. the trees ----------------------------------------------------------------------------------
{
  const t = g.familyTreeData();
  const overlap = t.nodes.some((a) => t.nodes.some((b) => a !== b && a.gen === b.gen && a.slot < b.slot + b.span - 1e-9 && b.slot < a.slot + a.span - 1e-9));
  g.state = 'play';
  g.dominionPage = 'lineage';
  const L = g.ledgerState('lineage');
  let drew = null;
  try {
    L.tab = 'kin'; g.drawLineagePlate(0, 0, 900, 640, 70);
    L.tab = 'tree'; g.drawLineagePlate(0, 0, 900, 640, 70);
  } catch (e) { drew = e; }
  L.tab = 'kin'; L.pan = { kin: 0 };
  g.ledgerKey('ArrowRight'); g.ledgerKey('ArrowRight');
  const panned = L.pan.kin;
  L.pan.kin = 999999; g.drawLineagePlate(0, 0, 900, 640, 70);
  const clamped = L.pan.kin;
  const fullW = t.width * 212, viewW = 900 - 60;
  // a marriage between two board houses is drawn as a reference card
  const lords = (g.greatGame.lords || []).filter((l) => l && !l.isPlayer);
  lords[0].spouseId = lords[1].id;
  const tree = g.lineageTree();
  FAMILY.houseSlots(tree);
  const ref = (tree.refs || []).find((r) => (r.beside === lords[0].id && r.of === lords[1].id) || (r.beside === lords[1].id && r.of === lords[0].id));
  if (overlap) fail('7 overlap', 'two cards overlap in the family tree');
  else if (drew) fail('7 draw', drew.message);
  else if (panned !== 360) fail('7 keys', `→ → panned ${panned}`);
  else if (clamped !== Math.max(0, fullW - viewW)) fail('7 clamp', `pan ${clamped}, most ${Math.max(0, fullW - viewW)}`);
  else if (!ref) fail('7 ref', 'a marriage between houses drew no reference card');
  else ok(`7 the family tree (${t.nodes.length} cards, ${t.gens} generations, ${t.width} slots) has no overlap; both trees draw; → pans, the far edge clamps; ${lords[0].name} wed to ${lords[1].name} is a reference card`);
}

// ---- 4. succession carries the heir's marriage -------------------------------------------------------
{
  const before = heirs().length;
  const wedHeir = HEIRS.eldestHeir(heirs());
  const theirMatch = wedHeir && wedHeir.match ? wedHeir.match : null;
  const riderBorn = g.riderBornHsNow();
  g.player.hp = 0;
  const took = g.heirTakesUp('a test');
  const past = (g.familyHistory || [])[g.familyHistory.length - 1];
  g.tickStores();
  const after = heirs().length;
  if (!took) fail('4 succession', 'the heir did not take up the house');
  else if (!theirMatch) fail('4 setup', 'the eldest heir was not married');
  else if (!g.match || g.match.houseName !== theirMatch.houseName || !g.match.carried || g.match.weddedHS !== theirMatch.weddedHS) fail('4 match', `the rider's match is ${JSON.stringify(g.match && { h: g.match.houseName, c: g.match.carried })}`);
  else if (!past || past.bornHS !== riderBorn || !(past.diedHS > past.bornHS)) fail('4 dates', `the fallen head reads b. ${past && past.bornHS} d. ${past && past.diedHS}`);
  else if (after > before) fail('4 flood', `${after - before} heirs arrived at once on succession`);
  else ok(`4 ${g.riderGiven()} takes up the house with their marriage to ${g.match.spouse.given} of ${g.match.houseName}; ${past.rider} b. ${FAMILY.hsText(past.bornHS)} d. ${FAMILY.hsText(past.diedHS)}; no flood (${before} -> ${after})`);
}

// ---- 5. the comrade road, by keys ----------------------------------------------------------------------
{
  const g2 = boot(11461);
  const want = g2.riderSex === 'f' ? 'm' : 'f';
  const comrade = (g2.party || []).find((c) => c && !c.heir) || g2.party[0];
  comrade.sex = want; comrade.planesServed = 14; comrade.alive = true; comrade.hp = comrade.hp || 10;
  g2.match = null;
  g2.tickStores();
  const ready = g2.comradeReady === comrade.id;
  g2.state = 'paused'; g2.emperorsListOpen = false; g2.housePageOpen = false; g2.customsPageOpen = false;
  pressKey('e'); pressKey('Tab'); pressKey('w');
  const m = g2.match;
  comrade.alive = false; comrade.hp = 0;
  g2.tickStores();
  if (!ready) fail('5 ready', 'a comrade of 14 planes was not offered');
  else if (!m || !m.comrade || m.spouse.companionId !== comrade.id || m.weddedHS == null) fail('5 wed', `W made ${JSON.stringify(m && { comrade: m.comrade })}`);
  else if (!m.widowed) fail('5 widow', 'the comrade\'s death did not widow the marriage');
  else ok(`5 pause, E, TAB, W weds ${comrade.name}, a comrade of 14 planes (${FAMILY.hsText(m.weddedHS)}); their death widows the marriage`);
}

// ---- 8. the save ------------------------------------------------------------------------------------------
{
  const payload = JSON.parse(JSON.stringify(g.serializeRun()));
  const dst = boot(11462);
  dst.deserializeRun(payload);
  const a = g.familyPeople().find((p) => p.match), b = a && dst.familyPeople().find((p) => p.id === a.id);
  if ((dst.familyCount | 0) !== (g.familyCount | 0) || dst.riderBornHS !== g.riderBornHS || (dst.houseChildren || []).length !== (g.houseChildren || []).length) fail('8 save', `count ${dst.familyCount}/${g.familyCount}, born ${dst.riderBornHS}/${g.riderBornHS}, children ${(dst.houseChildren || []).length}/${(g.houseChildren || []).length}`);
  else if (a && (!b || !b.match || b.match.weddedHS !== a.match.weddedHS || b.familySeasons !== a.familySeasons)) fail('8 heir', 'an heir\'s marriage or family clock did not ride the save');
  else if (!dst.match || dst.match.weddedHS !== g.match.weddedHS) fail('8 match', 'the rider\'s marriage date did not ride the save');
  else ok(`8 the reckoning (${g.familyCount} seasons), ${(g.houseChildren || []).length} children, every heir's marriage and the rider's marriage date ride the save`);
}

console.log(problems.length ? `family harness: ${problems.length} problem(s)` : 'family harness: the line goes on');
process.exit(problems.length ? 1 : 0);
