// ============================================================================
// v11.75 harness — The Lie of the Whole Plane (Claude, Fable 5.1, 2026-10-22).
//
// Douglas, on the 11.74 ship: deepen the Total War game; drastic hills from a compact per-plane geodesy that
// persists in the save; the fluids (water, magma, the exotics); poisonous fumes as coloured animation; noncombatant
// steadings on the field; open-field battles against the tiers with and without a fortification; the town's plea and
// the Unmaking's dark made reachable (F7); the rising's host and the bulletins owed since 11.70; the Writs of passage.
//
//   0. screens VERSION is 11.75 or later;
//   1. the modules' self-checks: geodesy (thirty hex characters, 2^120, deterministic, continuous), fumes, steadings,
//      writs (each four times the last; the variants a sixteenth of the door);
//   2. a March is laid on its plane's geodesy: the packed record travels with it; the same record gives the same
//      heights; peaks and hills stand where the tiles say; a water tile is the plane's fluid; the relief is steeper;
//   3. the save keeps it: journey's book round-trips the record and the heights;
//   4. a host's field on a geodesy March: the ground carries the geodesy through the locale, the relief is drastic,
//      the fumes and steadings draw, the fluid pulses;
//   5. at the walls: a house's war-band of 120 at your walled town lays its siege with 120 men (not three fifths of
//      its house); outlaws of 300 at your walls lay theirs;
//   6. the rising's host: a rising against your house puts its host on the March, met on the field; a field won
//      weakens it; the bulletin shows on the March's banner;
//   7. F7: the plea with the dark at the lip; Y rings you in; the dark takes you off after its grace;
//   8. the Writs: door, teleport, recall, friendly (quiet, and in trouble: a siege inside the walls), enemy (outside
//      the walls, the reserves drawn), plane; a Reliquary lays them out.
//
//   node --import ./tools/register_hooks.mjs tools/v1175_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const GEODESY = await import('../live/src/geodesy.js');
const FUMES = await import('../live/src/fumes.js');
const STEADINGS = await import('../live/src/steadings.js');
const WRITS = await import('../live/src/writs.js');
const HOSTS = await import('../live/src/hosts.js');
const TOWNWALLS = await import('../live/src/townwalls.js');
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const { reachGround } = await import('../live/src/battleground.js');
const { serializeMarchBook, restoreMarchBook } = await import('../live/src/journey.js');
const { makeConsumable } = await import('../live/src/victuals.js');
const { stockShop, SHOP_BY_ID } = await import('../live/src/market.js');
const { GRACE } = await import('../live/src/portals.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('v11.75 harness');
const [vMaj, vMin] = String(VERSION).split('.').map((s) => parseInt(s, 10));
if (!(vMaj > 11 || (vMaj === 11 && vMin >= 75))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);

// ---- 1. the modules ----
{
  const bad = [];
  for (const [name, mod] of [['geodesy', GEODESY], ['fumes', FUMES], ['steadings', STEADINGS], ['writs', WRITS]]) {
    const p = mod.selfCheck();
    if (p.length) bad.push(`${name}: ${p.join('; ')}`);
  }
  const geo = GEODESY.geoFor(9001, 'fire', 'ember');
  if (geo.packed.length !== 30) bad.push(`packed ${geo.packed.length} characters`);
  if (GEODESY.PERMUTATIONS_LOG2 !== 120) bad.push('permutations');
  if (bad.length) fail('1 self', bad.join(' | '));
  else ok(`1 geodesy (${geo.packed}: 30 hex characters a plane, 2^${GEODESY.PERMUTATIONS_LOG2} reliefs), fumes, steadings (${STEADINGS.STEADINGS.length} kinds) and writs (${WRITS.WRITS_OF_PASSAGE.map((w) => `${w.phase} ¤${w.coin}`).join(', ')}) self-check`);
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
  const planes = PLANES.filter((p) => p && p.id).slice(0, 8);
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
const leaveField = (g, res = 'victory') => { if (g.cut3d && g.cut3d.bf) g.cut3d.bf.resolved = res; try { g.combatLeave(); } catch (_) { /* left */ } g.cut = null; g.state = 'march'; };
const townsOf = (m) => (m.objects || []).filter((o) => o && !o.gone && (o.kind === 'town' || o.kind === 'city'));
const shares = (m) => { const n = {}; for (const row of m.tiles) for (const t of row) n[t] = (n[t] || 0) + 1; const tot = m.w * m.h; return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v / tot])); };

// ---- 2. the March on the geodesy ----
{
  const g = boot(11750, 1);
  const m = g.march;
  const bad = [];
  if (!m.geo || typeof m.geo.packed !== 'string' || m.geo.packed.length !== 30) bad.push('the March carries no geodesy');
  else {
    const geo = GEODESY.geoFromStored(m.geo);
    const again = GEODESY.geoFor(g.runSeed, m.geo.planeId, m.geo.arcana, m.geo.ox, m.geo.oy);
    let diff = 0;
    for (let i = 0; i < 50; i++) { const x = (i * 7) % m.w + 0.3, y = (i * 5) % m.h + 0.6; if (Math.abs(GEODESY.heightAt(geo, x, y) - GEODESY.heightAt(again, x, y)) > 1e-12) diff++; }
    if (diff) bad.push(`${diff} of 50 heights differ between the stored record and the run's own`);
    const sh = shares(m);
    if (!((sh.mountain || 0) + (sh.hills || 0) >= 0.12)) bad.push(`peaks and hills are ${(((sh.mountain || 0) + (sh.hills || 0)) * 100).toFixed(0)}% of the March`);
    if (!((sh.water || 0) + (sh.ford || 0) >= 0.004)) bad.push('no water on the March');
    // the heights stand where the tiles say
    let hiSum = 0, hiN = 0, loSum = 0, loN = 0;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const h = GEODESY.heightAt(geo, x, y);
      if (m.tiles[y][x] === 'mountain') { hiSum += h; hiN++; } else if (m.tiles[y][x] === 'plains') { loSum += h; loN++; }
    }
    if (hiN && loN && !(hiSum / hiN > loSum / loN + 0.25)) bad.push(`peaks read ${(hiSum / hiN).toFixed(2)} against plains ${(loSum / loN).toFixed(2)}`);
    // the sampler
    const ground = reachGround(m, m.x | 0, m.y | 0, 7);
    if (ground.source !== 'geodesy' || !ground.fluid || !(ground.reliefScale > 1)) bad.push(`the sampler is ${ground.source}, relief x${ground.reliefScale}`);
    let wx = -1, wy = -1;
    for (let y = 1; y < m.h - 1 && wx < 0; y++) for (let x = 1; x < m.w - 1 && wx < 0; x++) if (m.tiles[y][x] === 'water') { wx = x; wy = y; }
    if (wx >= 0) {
      const gw = reachGround(m, wx, wy, 7).at(0, 0);
      const want = GEODESY.fluidOf(m.geo.planeId, m.geo.arcana).id;
      if (!gw.water || gw.fluid !== want || !(gw.h <= 0.14)) bad.push(`a water tile reads ${JSON.stringify(gw)}, wanted the ${want}`);
    }
    if (bad.length) fail('2 march', bad.join(' | '));
    else ok(`2 the March of ${m.geo.planeId} is laid on its geodesy (${m.geo.packed}): peaks ${((sh.mountain || 0) * 100).toFixed(0)}%, hills ${((sh.hills || 0) * 100).toFixed(0)}%, water ${(((sh.water || 0) + (sh.ford || 0)) * 100).toFixed(1)}%; peaks read ${(hiSum / hiN).toFixed(2)} against plains ${(loSum / loN).toFixed(2)}; the field reads it at relief x${ground.reliefScale}, its water the ${ground.fluid.name}`);
  }
  if (bad.length && !m.geo) fail('2 march', bad.join(' | '));

  // ---- 3. the save keeps it ----
  {
    const packed = serializeMarchBook({ k: m });
    const back = restoreMarchBook(JSON.parse(JSON.stringify(packed)), null, []);
    const r = back.k;
    const bad3 = [];
    if (!r || !r.geo || r.geo.packed !== m.geo.packed) bad3.push('the record did not round-trip');
    else {
      const a = reachGround(m, 20, 20, 3), b = reachGround(r, 20, 20, 3);
      let diff = 0;
      for (let i = 0; i < 50; i++) { const x = (i % 10) * 2.3 - 11, z = Math.floor(i / 10) * 3.1 - 7; if (Math.abs(a.at(x, z).h - b.at(x, z).h) > 1e-12) diff++; }
      if (diff) bad3.push(`${diff} of 50 field heights differ after the save`);
    }
    if (bad3.length) fail('3 save', bad3.join(' | '));
    else ok('3 the save keeps the geodesy: the March book round-trips the record, and the field reads the same heights after it');
  }

  // ---- 4. a host's field on it ----
  {
    const at = (dx) => ({ x: m.x + dx, y: m.y });
    const big = Object.assign({ id: 'b-big', kind: 'bandit', owner: 'bandit', ownerName: 'Wild Outlaws', march: g.marchKeyNow(), strength: 40, men: 1500, tier: 'host', days: m.day | 0 }, at(1));
    g.caravans = [big];
    g.meetBanditArmy(big);
    const bad4 = [];
    const bf = g.cut3d && g.cut3d.bf;
    if (g.state !== 'combat-view' || !bf) bad4.push(`a host of 1,500 opened ${g.state}`);
    else {
      const gr = bf.ground;
      if (!gr || !gr.geo) bad4.push(`the field's ground (${gr && gr.source}) carries no geodesy`);
      if (!(bf.g.relief > 1.7)) bad4.push(`the field's relief is ${bf.g.relief}`);
      const fum = GEODESY.fumesOf(gr.geo.planeId, gr.geo.arcana);
      if (fum && typeof bf.fumesOverlay !== 'function') bad4.push('the fumes are not on the field');
      const cam = g.cut3d.cam;
      if (fum) {
        // V1224_STEEP - MEASURED (12.24 battery): this plane's fume rises from its FLUID, and on the steep ground the field is the 5x5 overland
        // squares round the host - here with no water square among them (0 wet of 720 samples), so no source, rightly. The gate still proves
        // the plume DRAWS: with no source of the field's own, one is set at the field's middle on its ground.
        if (!FUMES.sources(bf).length) bf.fumeSources = [{ x: 0, z: 0, h: gr.at(0, 0).h, k: 0.5 }];
        bf.tacticalTime = 0.2; const p0 = FUMES.overlay(bf, cam, 160, 50);
        bf.tacticalTime = 1.7; const p1 = FUMES.overlay(bf, cam, 160, 50);
        const inks = new Set(p0.map((c) => c.ink));
        if (!p0.length) bad4.push('no plume drew (no source on this field)');
        else if (inks.size < 2) bad4.push('the plumes are one colour');
        else if (p0.length === p1.length && p0.every((c, i) => c.sy === p1[i].sy && c.ink === p1[i].ink)) bad4.push('the plumes stand still');
      }
      if (!Array.isArray(bf.steadings)) bad4.push('no steadings were laid');
      else if (bf.steadings.length && !STEADINGS.overlay(bf, cam, 160, 50).length) bad4.push('the steadings do not draw');
      const f0 = GEODESY.fluidCell(gr.fluid, 1.5, 2.5, 0), f1 = GEODESY.fluidCell(gr.fluid, 1.5, 2.5, gr.fluid.period * 0.6);
      if (f0.ink === f1.ink && f0.ch === f1.ch) bad4.push('the fluid does not move');
      const lines = logText(g);
      if (!/THE LIE OF THE LAND/.test(lines)) bad4.push('no line about the lie of the land');
      if (bad4.length) fail('4 field', bad4.join(' | '));
      else ok(`4 the field stands on the geodesy through the locale (${gr.source}, relief x${bf.g.relief.toFixed(2)}); ${fum ? `${fum.name} rises in ${new Set(FUMES.overlay(bf, cam, 160, 50).map((c) => c.ink)).size} inks` : 'no fumes on this plane'}; ${bf.steadings.length} steading(s) laid${bf.steadings.length ? ` (${bf.steadings.map((s) => s.name).join(', ')})` : ''}; the ${gr.fluid.name} pulses`);
    }
    if (bad4.length && !bf) fail('4 field', bad4.join(' | '));
    leaveField(g);
  }
}

// ---- 5. at the walls ----
{
  const g = boot(11751, 2);
  const m = g.march;
  const site = townsOf(m)[0];
  const bad = [];
  if (!site) bad.push('no town on this March');
  else {
    site.liege = 'you'; TOWNWALLS.raise(site, 1);
    m.x = site.x; m.y = site.y;
    const lord = rivals(g).sort((p, q) => (q.power | 0) - (p.power | 0))[0];
    const band = { id: 'r-band', kind: 'rival_army', owner: lord.id, ownerName: lord.name, march: g.marchKeyNow(), x: site.x + 1, y: site.y, strength: 13, men: 120, tier: 'warband', days: m.day | 0 };
    g.caravans = [band]; g.state = 'march';
    g.meetRivalArmy(band);
    const s1 = g.cut && g.cut.siege;
    const bf1 = g.cut3d && g.cut3d.bf;
    const men1 = bf1 ? bf1.units.filter((u) => u.side === 'right' && !u.company).reduce((n, u) => n + (u.men0 | 0), 0) : 0;
    const house = Math.round(0.6 * 900 * Math.sqrt(Math.max(1, lord.power | 0)));
    if (!s1 || s1.attackerIsYou || !s1.town) bad.push(`a war-band at your walls opened ${g.state}`);
    else if (!(men1 >= 120 && men1 <= 240)) bad.push(`the siege put ${men1} men at the walls for a war-band of 120 with its relief (three fifths of the house would be ${house})`);
    if (bf1) { g.cut = null; g.closeGreatField(); g.state = 'march'; }
    const outlaws = { id: 'o-raid', kind: 'bandit', owner: 'bandit', ownerName: 'Wild Outlaws', march: g.marchKeyNow(), x: site.x + 1, y: site.y, strength: 20, men: 300, tier: 'raid', days: m.day | 0 };
    g.caravans = [outlaws];
    g.meetBanditArmy(outlaws);
    const s2 = g.cut && g.cut.siege;
    const bf2 = g.cut3d && g.cut3d.bf;
    const men2 = bf2 ? bf2.units.filter((u) => u.side === 'right' && !u.company).reduce((n, u) => n + (u.men0 | 0), 0) : 0;
    if (!s2 || !/^outlaws:/.test(String(s2.lordId)) || !s2.town) bad.push(`outlaws of 300 at your walls opened ${g.state} (${s2 && s2.lordId})`);
    else if (!(men2 >= 300 && men2 <= 600)) bad.push(`the outlaws' siege put ${men2} men at the walls for a raid of 300`);
    if (bf2) { g.cut = null; g.closeGreatField(); g.state = 'march'; }
    if (bad.length) fail('5 walls', bad.join(' | '));
    else ok(`5 at ${site.name}'s walls: ${lord.name}'s war-band of 120 lays its siege with ${men1} men, the 120 and its vassals' relief in the host's proportion (three fifths of its house would be ${house.toLocaleString()}); Wild Outlaws' raid of 300 lays theirs with ${men2} (as ${s2.lordId})`);
  }
  if (bad.length && !site) fail('5 walls', bad.join(' | '));
}

// ---- 6. the rising's host ----
{
  const g = boot(11752, 3);
  const m = g.march;
  g._season = 6;
  const me = g.greatGame.playerLord;
  g.raiseRisingAgainst(me, 6);
  const r = g.rising;
  const bad = [];
  if (!r || r.state !== 'abroad') bad.push('no rising rose');
  else {
    const msg0 = g.marchMsg && g.marchMsg.text;
    if (!/A RISING/.test(String(msg0))) bad.push('the rising did not reach the March banner');
    let host = null;
    for (let d = 0; d < 40 && !host; d++) { m.day = (m.day | 0) + 1; g.caravans = []; g.spawnMarchArmies(); host = (g.caravans || []).find((c) => c && c.rising); }
    if (!host) bad.push('no rising host came onto the March in 40 days');
    else {
      const want = HOSTS.risingMen(r.strength | 0, (p, s) => Math.round(900 * Math.sqrt(Math.max(1, p)) * (s || 1)));
      if (host.men !== want) bad.push(`the host has ${host.men} men, not ${want}`);
      host.x = m.x + 1; host.y = m.y;
      const s0 = r.strength;
      g.caravans = [host];
      g.meetBanditArmy(host);
      if (g.state !== 'combat-view' || !g.cut || !g.cut.mapHost || !g.cut.mapHost.rising) bad.push(`the rising's host opened ${g.state}`);
      else {
        leaveField(g, 'victory');
        if (!(r.strength < s0)) bad.push(`the rising kept its strength (${s0} -> ${r.strength})`);
        if (!/break the rising/i.test(String(g.marchMsg && g.marchMsg.text))) bad.push('the field won did not reach the banner');
      }
      if (bad.length) fail('6 rising', bad.join(' | '));
      else ok(`6 a rising against your house (${r.strength + Math.max(1, Math.ceil(s0 * HOSTS.RISING_CUT))} strong) put ${HOSTS.TIER_BY_ID[host.tier].name} of ${host.men.toLocaleString()} on the March under ${r.pretender}; beaten on the field it is weaker by ${s0 - r.strength} (${r.strength} left); both reached the banner`);
    }
  }
  if (bad.length && (!r || r.state !== 'abroad')) fail('6 rising', bad.join(' | '));
  else if (bad.length && !(g.caravans || []).some((c) => c && c.rising)) fail('6 rising', bad.join(' | '));
}

// ---- 7. F7: the plea with the dark at the lip ----
{
  const g = boot(11753, 2);
  const m = g.march;
  const bad = [];
  const site = townsOf(m).sort((a, b) => a.x - b.x)[0];
  if (!site) bad.push('no town');
  else {
    // stand east of the town so the lip can be laid a league west of it
    m.x = Math.min(m.w - 3, site.x + 6); m.y = site.y;
    g.caravans = []; g.pendingPlea = null;
    pressKey('F7');
    const p = g.pendingPlea;
    const host = (g.caravans || []).find((c) => c && c.pleaTown);
    if (!p) bad.push('no plea stands after F7');
    if (!host) bad.push('no host aimed at a town after F7');
    const begged = p ? townsOf(m).find((t) => t.x === p.x && t.y === p.y) : null;
    if (begged && !(g.wrightsHeld(begged) && TOWNWALLS.stageOf(begged) >= 1)) bad.push('the begging town is not yours and walled');
    if (begged && !((m.unmade | 0) >= 1 && (begged.x | 0) - (m.unmade | 0) <= 1)) bad.push(`the lip is at ${m.unmade}, the town at ${begged.x}`);
    if (!bad.length) {
      pressKey('y');
      const S = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege;
      if (g.state !== 'combat-view' || !S || !g.cut || !g.cut.siege || !g.cut.siege.town) bad.push(`Y opened ${g.state}`);
      else if (!S.dark || !S.dark.exit) bad.push(`the dark does not press (${JSON.stringify(S.dark)})`);
      else {
        const bf = g.cut3d.bf;
        g.beginGreatField();
        let t = 0;
        for (; t < (GRACE + 30) / 0.05 && !S.riderOut; t++) { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); g.drainSiegeLines(bf); }
        if (!S.riderOut) bad.push(`the dark did not take the rider off within ${GRACE + 30} s`);
        else if (!/ring takes you/i.test(logText(g))) bad.push('the dark took the rider off without saying so');
        g.cut = null; g.closeGreatField(); g.state = 'march';
      }
    }
    if (bad.length) fail('7 F7', bad.join(' | '));
    else ok(`7 F7: ${begged.name} begs (${host.ownerName}'s ${HOSTS.TIER_BY_ID[host.tier].name} of ${host.men.toLocaleString()} on its road, the lip at league ${m.unmade} beside it); Y rings you in, the dark presses (${g.cut3d && g.cut3d.bf && g.cut3d.bf.siege ? g.cut3d.bf.siege.dark.why : 'seen'}), and the ring takes you off the field after its grace of ${GRACE} s`);
  }
  if (bad.length && !site) fail('7 F7', bad.join(' | '));
}

// ---- 8. the Writs ----
{
  const g = boot(11754, 2);
  const m = g.march;
  const bad = [];
  const read = (id) => { const it = makeConsumable(id); g.kit.pack.push(it); g.useConsumable(g.kit.pack.length - 1); return it; };
  const dist = (x0, y0) => Math.abs(m.x - x0) + Math.abs(m.y - y0);
  // door and teleport
  let x0 = m.x, y0 = m.y; read('writ_phase_door'); const dDoor = dist(x0, y0);
  if (!(dDoor >= 1 && dDoor <= 4)) bad.push(`phase door moved ${dDoor} leagues`);
  x0 = m.x; y0 = m.y; read('writ_teleport'); const dTele = dist(x0, y0);
  if (!(dTele >= 4 && dTele <= 16)) bad.push(`teleport moved ${dTele} leagues`);
  // recall: no town of yours yet, so the way you came in
  read('writ_recall');
  if (!(m.x === m.entry[0] && m.y === m.entry[1]) && !/further than the word reaches/.test(logText(g))) bad.push(`recall put you at ${m.x},${m.y}, not the entry ${m.entry}`);
  // friendly, quiet
  const mine = townsOf(m)[0]; mine.liege = 'you'; TOWNWALLS.raise(mine, 1);
  g.player.hp = g.player.hpMax; g.caravans = []; g.pendingPlea = null;
  read('writ_teleport_friendly');
  if (!(g.march && g.wrightsHeld(townsOf(g.march).find((t) => t.x === g.march.x && t.y === g.march.y) || null))) bad.push('friendly (quiet) did not put you in a town of yours');
  if (!/All is quiet/.test(logText(g))) bad.push('friendly (quiet) did not say so');
  // friendly, in trouble: the siege inside the walls
  g.player.hp = Math.max(1, Math.floor(g.player.hpMax * 0.2));
  read('writ_teleport_friendly');
  const S = g.cut && g.cut.siege;
  if (g.state !== 'combat-view' || !S || S.attackerIsYou || !S.town) bad.push(`friendly (in trouble) opened ${g.state}`);
  else if (!/so is it/.test(logText(g))) bad.push('friendly (in trouble) did not say the town is in trouble');
  const unluckyLip = (g.march.unmade | 0) >= 1;
  if (S) { g.cut = null; g.closeGreatField(); g.state = 'march'; }
  g.player.hp = g.player.hpMax;
  // enemy: outside their walls
  const foeTowns = townsOf(g.march).filter((t) => t.faction && !g.wrightsHeld(t) && rivals(g).some((l) => String(l.id) === String(t.faction.id)));
  read('writ_teleport_enemy');
  const near = townsOf(g.march).find((t) => !g.wrightsHeld(t) && Math.abs(t.x - g.march.x) + Math.abs(t.y - g.march.y) <= 3 && Math.abs(t.x - g.march.x) + Math.abs(t.y - g.march.y) >= 1);
  if (foeTowns.length && !near) bad.push(`enemy did not put you outside an enemy town (at ${g.march.x},${g.march.y})`);
  if (!/outside the walls|no enemy town/.test(logText(g))) bad.push('enemy did not say where it put you');
  const reservesLine = /reserves are drawn|no reserves|do not answer/.test(logText(g));
  if (!reservesLine) bad.push('enemy said nothing of the reserves');
  // a Reliquary lays them out
  let laid = 0, tries = 0;
  for (let i = 0; i < 40; i++) { let s = 1234 + i; const rng = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }; const stock = stockShop(SHOP_BY_ID.reliquary, rng, 3, 'verdure', {}); tries++; if (stock.some((it) => it && /^writ_/.test(String(it.id)))) laid++; }
  if (!laid) bad.push('the Reliquary never laid out a writ in 40 stockings');
  // plane: through
  const d0 = g.depth | 0;
  const hasWay = (g.march.objects || []).some((o) => o && !o.gone && (o.kind === 'descent' || o.kind === 'ascent'));
  read('writ_phase_plane');
  if (hasWay && !((g.depth | 0) !== d0 || g.state !== 'march')) bad.push(`phase plane left you on the same March at depth ${g.depth}`);
  if (bad.length) fail('8 writs', bad.join(' | '));
  else ok(`8 the Writs: door ${dDoor} league(s), teleport ${dTele}, recall home, friendly to ${mine.name} (quiet), friendly in trouble opened the siege inside the walls${unluckyLip ? ' with the lip beside it' : ''}, enemy put you outside ${near ? near.name : 'the walls'} and spoke of the reserves; the Reliquary laid a writ out ${laid} times in ${tries}; phase plane went through (depth ${d0} -> ${g.depth}, ${g.state})`);
}

console.log(problems.length ? `v11.75 harness: ${problems.length} problem(s)` : 'v11.75 harness: the plane has a shape, the field stands on it, the hosts come to the walls, and the writs carry you');
process.exit(problems.length ? 1 : 0);
