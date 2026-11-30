// tools/provocateur_harness.mjs
// ============================================================================
// v11.62 — the hot sale.
//
//   1. provocateurs.selfCheck.
//   2. A shelf marked with lords rolls the same lots as one without.
//   3. Filling stalls does not write provenance onto a catalogue mount.
//   4. A forced mark lands on the stall. swapMount copies it onto the seat.
//   5. A rival seen with a spite horse is filed against by the owner's writ,
//      and that writ is not in the player's name.
//
//   node --import ./tools/register_hooks.mjs tools/provocateur_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const PROV = await import('../live/src/provocateurs.js');
const MARKET = await import('../live/src/market.js');

let failed = 0;
const ok = (m) => console.log('ok  ' + m);
const fail = (m, why) => { failed++; console.log('NOT ' + m + (why ? ' — ' + why : '')); };

{
  const s = PROV.selfCheck();
  if (s.length) fail('module', s.join('; ')); else ok('module self-check');
}

{
  const seq = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = Math.imul(s ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
      return ((s >>> 8) & 0xffffff) / 0x1000000;
    };
  };
  const lw = MARKET.SHOP_BY_ID.lancewright;
  const lords = [{ id: 'ash', name: 'House Ash' }, { id: 'birch', name: 'House Birch' }];
  const marked = MARKET.stockShop(lw, seq(99), 0, 'verdure', { hostility: 0, lords, buyerId: 'you', provSeed: 99 });
  const clean = MARKET.stockShop(lw, seq(99), 0, 'verdure', { hostility: 0 });
  if (marked.length !== clean.length || marked.some((it, i) => !it || !clean[i] || it.name !== clean[i].name)) {
    fail('shelf', 'a marked shelf changed the lots');
  } else ok('shelf names match a shelf with no lords');
}

function boot(seed) {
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
  return g;
}

const g = boot(11620);
if (MOUNTS.some((m) => m && m.provenance)) fail('catalogue', 'a catalogue mount already had a provenance');
else ok('catalogue starts clean');

const rail = { x: 3, y: 4, offer: null };
g.ostlerStalls(rail, true);
if (MOUNTS.some((m) => m && m.provenance)) fail('catalogue', 'filling the stalls marked a catalogue mount');
else ok('stall fill left the catalogue clean');

const lords = ((g.greatGame && g.greatGame.lords) || []).filter((l) => l && l.id && l.name && !l.isPlayer);
if (lords.length < 2) fail('lords', 'the run has fewer than two houses');
else if (!rail.stalls || !rail.stalls.length) fail('stalls', 'the rail has no stall');
else {
  for (const s of rail.stalls) delete s.provenance;
  const stall = rail.stalls[0];
  PROV.markLot(stall, lords, { buyerId: g.provocateurBuyerId() }, () => 0);
  if (!stall.provenance || stall.provenance.what !== stall.mount.name) fail('mark', 'the stall was not marked with its own beast');
  else if (stall.mount.provenance) fail('mark', 'the provenance landed on the beast, not the stall');
  else ok('the mark is on the stall');
  g._tradingWith = { node: rail, offer: stall.mount };
  g.swapMount(stall.mount);
  g._tradingWith = null;
  if (!g.mount || !g.mount.provenance || g.mount.provenance.what !== stall.mount.name) fail('swap', 'the seated beast did not take the stall provenance');
  else if (MOUNTS.some((m) => m && m.provenance)) fail('swap', 'the catalogue beast gained a provenance');
  else ok('swapMount copied the stall provenance');

  const owner = lords[0];
  const buyer = lords[1];
  const favour0 = owner.favour | 0;
  const prov = {
    houseId: owner.id, houseName: owner.name, what: stall.mount.name,
    kind: 'mount', motive: 'spite', known: false, heard: false,
  };
  const hit = PROV.seenWith(g.greatGame.lords, buyer.id, prov);
  if (!hit || hit.how !== 'writ' || (owner.favour | 0) !== favour0 - 3) fail('seen', 'a rival was not seen with the horse');
  else {
    const before = (g.culture && g.culture.writs && g.culture.writs.length) | 0;
    const w = g.provocateurFile(hit);
    const after = (g.culture && g.culture.writs && g.culture.writs.length) | 0;
    const you = String(g.provocateurBuyerId());
    if (!w || after !== before + 1) fail('writ', 'the owner filed no writ');
    else if (String(w.by) === you) fail('writ', 'the writ was filed in the player name');
    else if (String(w.by) !== String(owner.id)) fail('writ', 'the writ was not the owner ' + w.by);
    else ok('a rival sale filed a writ, not in the player name');
  }
}

if (failed) {
  console.log('PROVOCATEUR NOT ' + failed);
  process.exit(1);
}
console.log('PROVOCATEUR OK');
