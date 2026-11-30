// tools/v1192_harness.mjs
// V1192_MADE_AN_EXAMPLE + V1192_NEST_FIGURES — a press that can be argued
// either way on the day, a defeat the Assize can make an example of, a crown
// the houses stay jealous of; the nest peoples in their own forms; six silent
// sounds and two dead descriptions wired; undrawn art drawn; text that fits.
//
//   node --import ./tools/register_hooks.mjs tools/v1192_harness.mjs
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const rd = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const gs = rd('../live/src/game.js');
const ls = rd('../live/src/look.js');
const SCR = await import('../live/src/screens.js');
const INT = await import('../live/src/interregnum.js');
const COR = await import('../live/src/coronation.js');
const IP = await import('../live/src/inplay.js');
const NF = await import('../live/src/nestfigures.js');
const NESTS = await import('../live/src/nests.js');
const VIC = await import('../live/src/victuals.js');
const MANIFEST = await import('../live/src/gen-art-manifest.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { claimParcel } = await import('../live/src/ascent.js');
const { regionsOf } = await import('../live/src/reach.js');

const [maj, min] = String(SCR.VERSION).split('.').map(Number);
check(maj > 11 || (maj === 11 && min >= 91), '0 the version is 11.91 or later');
check(NF.MARK === 'V1192_NEST_FIGURES', '0b the nest-figures marker stands');

// ---- 1. arithmetic --------------------------------------------------------------
for (const [name, mod] of [['interregnum', INT], ['nestfigures', NF], ['inplay', IP]]) {
  const p = mod.selfCheck();
  check(p.length === 0, `1 ${name}.selfCheck is clean` + (p.length ? ': ' + p.join('; ') : ''));
}

// ---- 2. the seat, weighed and argued (pure) --------------------------------------
{
  const close = { id: 'you', name: 'You', scores: { election: 95, conquest: 10, acclamation: 10, precedent: 10 } };
  const near = { id: 'near', name: 'Near', scores: { election: 92, conquest: 10, acclamation: 10, precedent: 10 }, coalitionWeight: 0 };
  // the plates' weighing is pure and does not move between reads
  const v1 = INT.assizeVote(close, [near], 0), v2 = INT.assizeVote(close, [near], 0);
  check(v1.margin === 3 && v2.margin === 3 && v1.you === true, '2a the weighing itself is honest and still (+3, twice read)');
  let holds = 0, flips = 0, examples = 0, plain = 0;
  for (let srl = 0; srl < 80; srl++) {
    const o = INT.pressClaim({ ...close, pressSerial: srl }, [near], { weight: 0 });
    if (o.won) holds++;
    else { flips++; if (o.backfire) examples++; else plain++; }
  }
  check(holds > 0 && flips > 0, `2b a close press is a gamble now (${holds} carried, ${flips} argued away of 80)`);
  check(examples > 0 && plain > 0, `2c some defeats are made examples of (${examples}), most are plain refusals (${plain})`);
  const monster = { name: 'the field', scores: { election: 100, conquest: 100, acclamation: 100, precedent: 100 }, coalitionWeight: 0 };
  let two = false;
  for (let srl = 0; srl < 40 && !two; srl++) {
    const o = INT.pressClaim({ ...close, pressSerial: srl }, [monster], { weight: 0 });
    if (o.backfire && o.parcels === 2) two = true;
  }
  check(two, '2d a rout at the hearing escheats two parcels, not one');
  const inc = INT.assizeVote({ ...close, incumbent: true }, [near], 0);
  check(inc.weight - INT.assizeVote(close, [near], 0).weight === INT.INCUMBENT_WEIGHT, '2e the seated weigh heavier, both ways');
  // crown heat cools a season at a time and presses sooner while warm
  const ascent = {};
  COR.beginReign(ascent, 0);
  ascent.reign.held = true; ascent.reign.seasons = 5; ascent.reign.heat = 60;
  const mine = { scores: { election: 95, conquest: 60, acclamation: 40, precedent: 40 } };
  const weak = { id: 'w', name: 'Weak', scores: { election: 30, conquest: 30, acclamation: 30, precedent: 30 } };
  COR.reignSeason(ascent, mine, [weak], 3, 0.5);
  check(ascent.reign.heat === 54, `2f crown heat cools by seasons (60 -> ${ascent.reign.heat})`);
  const rival = { id: 'r', name: 'Rival', scores: { election: 60, conquest: 60, acclamation: 60, precedent: 60 } };
  const heldEv = COR.reignSeason(ascent, mine, [rival], 3, 0.5);
  check(heldEv.kind !== 'held' || ascent.reign.heat === 53, `2f2 a held-off press warms the halls again (${heldEv.kind}, heat ${ascent.reign.heat})`);
  check(COR.reignLine(ascent).includes('jealous'), '2g the strip says the houses are jealous while warm');
}

// ---- 3. seams stand --------------------------------------------------------------
for (const a of ['INPLAY.gallopHeld(this, dir)', 'applyPressBackfire(out', '_crownHeat',
  'reign.heat = this._crownHeat', 'NESTFIG.paintBack', 'NESTFIG.paintHead', 'NESTFIG.scaleOf(u)',
  'nestSpecies: N.species', "audio.fx('clash-volley'", "audio.synth('banner-wave'",
  "audio.synth('planar-rumble'", "audio.synth('palisade-creak'", "audio.synth('sconce-flare'",
  'describeEffects(it)', 'item-${String(_stem)', 'Math.floor(pct / 10)', 'promptY - 40 - bandTop']) {
  check(gs.includes(a), `3 seam stands: ${a}`);
}
check(ls.includes('describeFolk(f)'), '3 seam stands: look describes folk whole');
check(VIC.describeEffects({ effects: [['heal', 8]] }).length > 0, '3b a victual says what it does');
check(IP.recallBits({ _ipRecalled: {} }, { type: 'jestx', atk: 3, arcana: null, jest: 'folio' }, {}).join(' ').includes('of the folio vein'),
  '3c the jest vein is named on examination');
check(NESTS.SPECIES.every((sp) => !!NESTS.SPECIES_FORT[sp.id]), '3d every people has its fort kinds now');
check(MANIFEST.GEN_ART.includes('assets/gen/item-olive.png') && MANIFEST.GEN_ART.includes('assets/gen/throne-5.png')
  && MANIFEST.GEN_ART.includes('assets/gen/pennon-ember.png'), '3e the undrawn art the version draws is really in the manifest');

// ---- a live rider ---------------------------------------------------------------
function pressKey(key) {
  const d = globalThis.__riderDom;
  const ev = { key, code: key, preventDefault() {}, stopPropagation() {}, repeat: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false };
  for (const fn of (d.listeners && d.listeners.keydown) || []) fn(ev);
}
function boot(seed) {
  const d = globalThis.__riderDom;
  d.resetListeners();
  const g = new Game(d.canvas);
  g.render = () => {}; g.loop = () => {};
  g.runSeed = seed >>> 0;
  g._noDeathCinematic = true;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  g.arrivalGrace = 0; g._justCrossed = false;
  return g;
}

try {
  // -- 4. the example, applied to a live rider --
  const g = boot(11920);
  check(g.state === 'play' || g.state === 'march', '4a a live rider');
  g.movesMade = 600;
  if (g.ascent) {
    claimParcel(g.ascent, PLANES.find((x) => x.id === 'material'), 0, null);
    claimParcel(g.ascent, PLANES.find((x) => x.id === 'verdant') || PLANES[1], 1, null);
  }
  if (g.greatGame && g.greatGame.seatPlayer) g.greatGame.seatPlayer(g.ascent);
  const lines = [];
  const origLog = g.pushLog.bind(g);
  g.pushLog = (t, c) => { lines.push(String(t)); return origLog(t, c); };
  const before = (g.ascent.holdings || []).length;
  let elector = null;
  if (g.greatGame && g.greatGame.lords) {
    elector = g.greatGame.lords.find((l) => l && !l.isPlayer);
    if (elector) elector.favour = 8;
  }
  const taken = g.applyPressBackfire({ backfire: true, parcels: 2 }, null);
  g.pushLog = origLog;
  check(taken >= 1 && (g.ascent.holdings || []).length === before - taken,
    `4b the example escheats parcels from the roll (${before} -> ${(g.ascent.holdings || []).length})`);
  check(!elector || elector.favour === 6, '4c and the electors who backed the claimant withdraw');
  check(lines.some((l) => l.includes('Daring to be')) && !lines.some((l) => l.includes('[object Object]')),
    `4d and it is said out loud: "${lines.find((l) => l.includes('Daring')) || 'no line'}"`);

  // -- 5. a nest's siege, in its own forms (the v1173 staging) --
  const g2 = boot(11740);
  g2.movesMade = 600;
  claimParcel(g2.ascent, PLANES.find((x) => x.id === 'material'), 0, null);
  g2.greatGame.seatPlayer(g2.ascent);
  for (const r of regionsOf(g2.reach, 'reach')) { g2.regionId = r.id; g2.march = null; g2.enterMarch(true); break; }
  g2.state = 'march';
  const m = g2.march;
  let spot = null;
  for (let y = 4; y < m.h - 4 && !spot; y++) for (let x = 4; x < m.w - 4 && !spot; x++) {
    if (m.tiles[y][x] === 'plains' && !(m.objects || []).some((o) => o && Math.abs(o.x - x) + Math.abs(o.y - y) < 3)) spot = { x, y };
  }
  const N = { id: 'nest:h1192:probe', species: 'gnolls', name: 'Probe Kraal', bands: [], strength: 10, nextBand: 99999, seq: 0, form: 'village', depth: 1 };
  const o = { kind: 'nest', x: spot.x, y: spot.y, nest: N, name: N.name };
  m.objects.push(o);
  const opened = g2.openNestSiege(o);
  const bf = g2.cut3d && g2.cut3d.bf;
  check(!!opened && !!bf, '5a the kraal siege opens');
  if (bf) {
    check(bf.right.length > 0 && bf.right.every((u) => u.species === 'gnolls'), '5b every defender knows its people');
    check(bf.right.every((u) => u.glyph === 'G'), '5c and flies the gnoll glyph');
    check(bf.left.every((u) => !u.species), '5d the rider\'s side stays men');
    check(NF.formOf(bf.right[0]) && NF.formOf(bf.right[0]).cls === 'hunched', '5e and paints hunched, horns and mane');
  }
  try { g2.closeGreatField(); } catch (_) { /* closed */ }

  // -- 6. a short ride with everything live --
  const g3 = boot(11921);
  let threw = '';
  try { for (let i = 0; i < 16; i++) { g3.playerMove(i % 3 === 2 ? 'down' : 'right'); if (g3.state !== 'play') break; } } catch (err) { threw = String((err && err.message) || err); }
  check(!threw && g3.state === 'play', '6a sixteen strides with the example law live, still riding' + (threw ? ': ' + threw : ''));
} catch (err) {
  problems.push('harness threw: ' + String((err && err.stack) || err).split('\n').slice(0, 3).join(' | '));
}

console.log(problems.length ? `\nV1192 FAILED: ${problems.length}\n - ` + problems.join('\n - ') : '\nV1192 OK');
if (problems.length) process.exit(1);
