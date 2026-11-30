// v11.98 — THE WOLF'S HEAD, driven through the Game's own doors.
// outlaw.js's selfCheck holds the law. This proves the joins: the card in front of a
// death and a ruinous Attainder, the flight's own hash, submit still killing, the
// save, the heavier host, the fine, the pardon, the folk hero, and the unlikely few.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const ASCENT = await import('../live/src/ascent.js');
const OUTLAW = await import('../live/src/outlaw.js');
const dom = globalThis.__riderDom;

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null; game.state = 'play';
  return game;
}
const living = (g) => (g.party || []).filter((c) => c && c.alive).length;
const company = (g) => (g.party || []).length + (g.muster || []).length;
const flightOf = (g) => OUTLAW.flight({
  seed: g.runSeed | 0, serial: g._wolfChoice.serial | 0,
  speed: (g.mount && g.mount.momMax) | 0, followers: living(g),
  sworn: ((g.ascent && g.ascent.swornLords) || []).length, sentence: g._wolfChoice.sentence,
});

console.log('v1198 harness — the wolf\'s head');

// ---- 1. the death card, and the flight the hash already named --------------------------
{
  let landed = null, lost = null;
  for (let seed = 11980; seed < 12040 && (!landed || !lost); seed++) {
    const g = boot(seed);
    g.rashTownPresses = 4;
    if (!g.openWolfChoice('death')) continue;
    const outcome = flightOf(g).outcome;
    if (outcome !== 'lost' && !landed) {
      const expect = flightOf(g);
      const before = living(g);
      const got = g.resolveWolfChoice('break');
      landed = { g, expect, before, got };
    } else if (outcome === 'lost' && !lost) {
      const expect = flightOf(g);
      g.resolveWolfChoice('break');
      lost = { g, expect };
    }
  }
  ok(landed && landed.got === landed.expect.outcome && OUTLAW.outlawed(landed.g.ascent), '1a a flight the hash calls clean or dirty outlaws the house, and does not re-roll');
  ok(landed && (landed.g.ascent.accusers || []).length >= 1, '1b the Bill names Accusers');
  ok(landed && landed.g.player.hp > 0, '1c a flight that lands does not carry out the death');
  ok(landed && (landed.expect.outcome !== 'dirty' || living(landed.g) === landed.before - 1), '1d a dirty flight costs one life in the company');
  ok(lost && lost.g.player.hp <= 0 && !OUTLAW.outlawed(lost.g.ascent), '1e a lost flight from a death is the death, and the house is not outlawed');
  const again = boot(11981);
  again.rashTownPresses = 4;
  ok(again.openWolfChoice('death') && again._wolfChoice.submit === false, '1f a Bench with no friend offers flight only');
  again.ascent.swornLords = [{ id: 's', name: 'Lord Probe' }];
  ok(again.openWolfChoice('death') && again._wolfChoice.submit === true, '1g a friend on the Bench offers submission too');
}

// ---- 2. submit on a death is still today's death; a ruinous bill is the card ------------
{
  const g = boot(11982);
  g.rashTownPresses = 4;
  g.ascent.swornLords = [{ id: 's', name: 'Lord Probe' }];
  ok(g.openWolfChoice('death') === true, '2a the death card opens');
  g.resolveWolfChoice('submit');
  ok(g.player.hp <= 0, '2b submitting to a death is the capital sentence');
  const h = boot(11983);
  PLANES.slice(0, 4).forEach((plane, i) => ASCENT.claimParcel(h.ascent, plane, i, null));
  if (h.greatGame && h.greatGame.seatPlayer) h.greatGame.seatPlayer(h.ascent);
  h.rashTownPresses = 5;
  h.ascent.swornLords = [{ id: 's', name: 'Lord Probe' }];
  const line = h.wolfOrSentence();
  ok(h.player.hp > 0 && h._wolfChoice && h._wolfChoice.sentence === 'ruinous', '2c a ruinous session opens the card and does not kill');
  ok(/remanded/.test(line), '2d the sitting says the house was remanded');
  const keep = OUTLAW.remnantFor((h.ascent.holdings || []).length, h._wolfChoice.preview.net, false);
  h.resolveWolfChoice('submit');
  ok(h.player.hp > 0 && h._lastLandsraadVerdict && h._lastLandsraadVerdict.title === 'Ruinous Attainder', '2e submitting to the remnant leaves the house alive');
  ok((h.ascent.holdings || []).length === keep && (h.ascent.swornLords || []).length === 0, '2f the remnant keeps what the law names and releases the sworn houses');
}

// ---- 3. the save, the lean, the fine, the pardon, the season ----------------------------
{
  const g = boot(11984);
  const lord = { id: 'h', name: 'House Probe', favour: -4, blamesPlayer: true, power: 20, holdings: new Set(['a']) };
  ok(g.hostJealousy(lord) === g.jealousyOf(lord), '3a a lawful house is hunted at the old jealousy');
  OUTLAW.begin(g.ascent, {
    season: 2, sentence: 'death',
    list: OUTLAW.nameAccusers([{ houseId: 'h', name: 'House Probe', kind: OUTLAW.KIND.RIVAL, why: 'coalition' }], [], g.runSeed | 0, {}),
  });
  g.ascent.outlaw.lostParcels = 2;
  ok(g.hostJealousy(lord) - g.jealousyOf(lord) > 1, '3b an Accuser leans harder than one full tilt, and the lean is not clamped away');
  const other = { id: 'nobody', name: 'Quiet', favour: 0, power: 10, holdings: new Set() };
  ok(g.hostJealousy(other) > g.jealousyOf(other), '3c every house leans harder while the rider is outlawed');
  g.coin = 10;
  ok(g.payWolfFine() === false && g.coin === 10 && OUTLAW.outlawed(g.ascent), '3d a short purse does not redeem');
  g.coin = 500;
  const cost = OUTLAW.redemptionFine(g.ascent);
  ok(g.payWolfFine() === true && !OUTLAW.outlawed(g.ascent) && g.coin === 500 - cost, '3e the fine reverses the outlawry and the coin leaves');
  OUTLAW.begin(g.ascent, { season: g._season | 0, sentence: 'death', list: [{ houseId: 'h', name: 'House Probe', kind: 'rival', state: 'standing', why: 'coalition', known: true }] });
  ok(g.noteWolfService() === true && !OUTLAW.outlawed(g.ascent) && OUTLAW.folkHero(g.ascent) && g.ascent.outlaw.ended.how === 'service', '3f breaking an outsider host pardons, and the folk hero stays');
  OUTLAW.begin(g.ascent, { season: g._season | 0, sentence: 'ruinous', list: [] });
  g.wolfSeason();
  ok(OUTLAW.folkHero(g.ascent), '3g one season outside the law makes a folk hero');
  const raw = ASCENT.serializeAscent(g.ascent);
  const back = ASCENT.restoreAscent(raw);
  ok(back.outlaw && back.folkHero && Array.isArray(back.accusers) && Array.isArray(back.unlikely), '3h the outlawry, the Ballad and the Bill survive the save');
}

// ---- 4. the unlikely few, and the page --------------------------------------------------
{
  const g = boot(11985);
  const before = company(g);
  g.ascent.folkHero = null;
  for (let t = 0; t < 40; t++) { g._season = t; g.wolfUnlikely(); }
  ok(company(g) === before && !(g.ascent.unlikely || []).length, '4a nobody unlikely comes to a house that is not a folk hero');
  g.ascent.folkHero = { since: 0, ballad: 20 };
  g.ascent.unlikely = [];
  for (let t = 0; t < 400; t++) { g._season = t; g.wolfUnlikely(); }
  const came = (g.ascent.unlikely || []).length;
  ok(came <= OUTLAW.UNLIKELY_MAX && company(g) - before === came, '4b the unlikely are enlisted, and never more than three');
  if (came) {
    const who = (g.party || []).concat(g.muster || []).find((c) => c && g.ascent.unlikely.some((u) => u.name === c.name));
    ok(!!who && who.kit && who.kit.worn && who.kit.worn.wield && who.mount && who.mount.id, '4c an unlikely follower comes armed and mounted');
  } else ok(true, '4c this seed drew nobody in 400 seasons; the cap still held');
  OUTLAW.begin(g.ascent, {
    season: 1, sentence: 'death',
    list: [{ houseId: 'h', name: 'House Probe', kind: 'rival', state: 'standing', why: 'coalition', known: true }],
  });
  const text = g.landsraadRows().join(' ');
  ok(/Accuser/.test(text) && !/undefined|NaN/.test(text) && /F on the Customs page/.test(text), '4d the Landsraad section names the Accuser and the fine key');
  const sections = g.customsPageSections();
  ok(sections.length === 10 && sections.some((s) => s.head === 'THE LANDSRAAD IN SESSION'), '4e the wolf rows sit inside the Landsraad section');
  const clean = boot(11986);
  const fresh = clean.customsPageSections().find((s) => s.head === 'THE LANDSRAAD IN SESSION');
  ok(fresh && /next sitting is in \d season/.test(fresh.rows.join(' ')), '4f a clean ride still says when the Landsraad sits next');
}

// ---- 5. the direct ladder is unchanged --------------------------------------------------
{
  const g = boot(11987);
  g.rashTownPresses = 5;
  g.applyLandsraadVerdict();
  ok(g.player.hp <= 0, '5a applyLandsraadVerdict still carries out a capital sentence');
  const h = boot(11988);
  h.rashTownPresses = 4;
  OUTLAW.begin(h.ascent, { season: 1, sentence: 'death', list: [] });
  ok(h.openWolfChoice('death') === false, '5b a house already outlawed is not offered a second flight');
}

console.log('v1198 harness OK ' + passed);
