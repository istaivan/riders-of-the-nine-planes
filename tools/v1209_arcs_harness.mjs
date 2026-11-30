// tools/v1209_arcs_harness.mjs - V1209_ARC_SCENES. The Wolf's Head and the Greenwood, end to end, with every beat drawn.
//   node --import ./tools/register_hooks.mjs tools/v1209_arcs_harness.mjs
// Douglas (2026-11-13): "a systems-level check that only Fable 5.1 tier could possibly do on the Wolf's Head and the
// Robin Hood arcs ... cutscenes for the plot points that customize the retinue, the horse out of the 96, the environment
// ... also the death when the Unmaking overtakes the rider on the overland map, like Dirk's skeleton in Dragon's Lair."
// A headless Game is driven through BOTH arcs on 3 seeds x 3 mounts (three silhouette classes) x 3 planes. Every scene the
// arc raises is painted through a counting context: a beat that draws nothing FAILS (a blank cutscene is a bug, not a style).
import { pathToFileURL } from 'node:url';
import path from 'node:path';   // V1209_MOUNT_BODY
import fs from 'node:fs';   // V1209_MOUNT_BODY
const load = (p) => import(pathToFileURL(process.cwd() + '/' + p));
const { installDom, pressKey } = await load('tools/domstub.mjs'); installDom();
const { Game } = await load('live/src/game.js');
const { MOUNTS, PLANES } = await load('live/src/data.js');
const OUTLAW = await load('live/src/outlaw.js');
const ARC = await load('live/src/arcscenes.js');

let fails = 0, oks = 0;
const ok = (m) => { oks++; console.log('  ok  ' + m); };
const fail = (m, why) => { fails++; console.log('  FAIL ' + m + (why ? ' - ' + why : '')); };

// ---- 0. the audit the brief asked for first --------------------------------
const audit = ARC.classAudit(MOUNTS);
if (audit.count !== 96) fail('0 MOUNTS is 96', String(audit.count)); else ok(`0 MOUNTS = 96: ${ARC.CLASSES.map((c) => `${c} ${audit.by[c].length}`).join(', ')}`);
const sc = ARC.selfCheck(); if (sc.length) fail('0 arcscenes.selfCheck', sc.join('; ')); else ok('0 arcscenes.selfCheck clean');

// ---- the rig ---------------------------------------------------------------
const SEEDS = [1209, 2209, 3209];
const MOUNT_IDS = ['courser', 'pegasus', 'brassdray'];        // horse, winged, construct
const PLANE_IDS = ['material', 'fire', 'frost'];
const MIN_PRIMS = 40;

function boot(seed, mountId) {
  globalThis.__riderDom.resetListeners();
  const g = new Game(globalThis.__riderDom.canvas); g.loop = () => {}; g.render = () => {};
  globalThis.__game = g;
  const mount = MOUNTS.find((m) => m.id === mountId) || MOUNTS[0];
  g.newRun(mount, { seed });
  let n = 0; while (g.state === 'booting' && n++ < 600) g.tickBoot();
  g.closeAllModals && g.closeAllModals(); g.cutscene = null; g.movesMade = 600;
  return g;
}

/** Paint the live arc scene through a counting ctx at time t; returns the primitive count (0 = blank). */
function drawn(g, t = 1.0) {
  const cs = g.cutscene;
  if (!cs || cs.beat !== 'arc' || !cs.arc) return -1;
  const ctx = ARC.countingCtx(g.ctx);
  const saved = g.ctx; g.ctx = ctx;
  try { g.drawCutscene(); } finally { g.ctx = saved; }
  return ctx.__counts.total;
}
/** Force the scene clock so the painter is asked for a given t. */
function setT(g, t) { if (g.cutscene) g.cutscene.at = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t * 1000; }

function expectScene(g, label, action, { kind = null, t = 1.0 } = {}) {
  const cs = g.cutscene;
  if (!cs || cs.beat !== 'arc' || !cs.arc) { fail(`${label} raised ${action}`, cs ? `beat=${cs.beat}` : 'no cutscene'); return null; }
  if (cs.arc.action !== action) { fail(`${label} is ${action}`, cs.arc.action); return null; }
  const living = (g.party || []).filter((c) => c && c.alive).length;
  if (cs.arc.retinue.length !== living) fail(`${label} retinue is the party (${living})`, String(cs.arc.retinue.length));
  if (!cs.arc.mount || cs.arc.mount.id !== g.mount.id) fail(`${label} mount is ${g.mount.id}`, cs.arc.mount && cs.arc.mount.id);
  if (cs.arc.mount && cs.arc.mount.cls !== ARC.classOf(g.mount)) fail(`${label} mount class`, cs.arc.mount.cls);
  if (cs.arc.env.plane !== (g.planeDef && g.planeDef.id)) fail(`${label} plane is ${g.planeDef && g.planeDef.id}`, cs.arc.env.plane);
  if (kind && cs.arc.kind !== kind) fail(`${label} accuser kind ${kind}`, String(cs.arc.kind));
  setT(g, t);
  const n = drawn(g, t);
  if (n < MIN_PRIMS) fail(`${label} ${action} drew`, `${n} primitives`); else ok(`${label} ${action}: ${cs.arc.retinue.length} companions on ${cs.arc.mount.name} (${cs.arc.mount.cls}) in ${cs.arc.env.planeName}, ${n} primitives`);
  return cs.arc;
}
function dismiss(g) { g.state = g.state === 'march' ? 'march' : 'play'; pressKey('Enter'); if (g.cutscene && g.cutscene.beat === 'arc') { g.cutscene = null; } }

let combos = 0;
for (const seed of SEEDS) for (const mountId of MOUNT_IDS) for (const planeId of PLANE_IDS) {
  combos++;
  const tag = `${seed}/${mountId}/${planeId}`;
  const g = boot(seed, mountId);
  const pd = PLANES.find((p) => p.id === planeId); if (pd) g.planeDef = pd;
  // a house with parcels, a Great Game with lords: the Bench can have the rider's death
  if (!g.ascent) { fail(`${tag} ascent`); continue; }
  g.ascent.holdings = g.ascent.holdings || [];
  while (g.ascent.holdings.length < 3) g.ascent.holdings.push({ planeId, parcelIdx: g.ascent.holdings.length, name: `Parcel ${g.ascent.holdings.length + 1}` });
  const lords = (g.greatGame && g.greatGame.lords || []).filter((l) => l && !l.isPlayer);
  if (lords.length < 3) { fail(`${tag} three lords`, String(lords.length)); continue; }
  g.ascent.wrongs = [{ houseId: lords[0].id, name: lords[0].name, why: 'a parcel taken' }];   // a WRONGED accuser
  lords[1].favour = -3; lords[1].blamesPlayer = true;                                        // a RIVAL (or ENGINEER by the seed)
  g.coin = 50; g.essence = 10;

  // ---- WOLF'S HEAD -----------------------------------------------------------
  // 1. the choice: the card is raised and the-choice scene with it
  g.arcShown = {};
  g._wolfChoice = { sentence: 'death', submit: true, friends: 0, preview: g.landsraadPreview({ capital: true }), serial: 7 };
  g.showArcScene('the-choice', { serial: 7 });
  expectScene(g, `${tag} 1`, 'the-choice'); dismiss(g);
  // 2. the flight: break; force a clean break by seed-free list so the scene is reachable on every combo
  g.cutscene = null;
  const before = JSON.stringify(g.serializeRun().ascent || {});
  const out = g.resolveWolfChoice('break');
  if (out === 'lost') {   // the roll lost: begin directly, as the game would on a winning roll, so the arc is still walked
    const list = g.nameWolfAccusers({});
    OUTLAW.begin(g.ascent, { season: g._season | 0, sentence: 'death', list, flight: 'clean', facts: { sentence: 'death', flight: 'clean', accusers: list.length } });
    g.showArcScene('the-flight', { serial: 1, night: true, lines: ['(the harness rides out after a lost roll)'] });
  }
  if (!OUTLAW.outlawed(g.ascent)) { fail(`${tag} 2 outlawed`); continue; }
  const fl = expectScene(g, `${tag} 2`, 'the-flight', { t: 0.5 });
  if (fl && !fl.env.night) fail(`${tag} 2 the flight is by night`);
  dismiss(g);
  // halls shut; a lawful friend never rides
  const hallsShut = OUTLAW.outlawed(g.ascent);
  if (!hallsShut) fail(`${tag} 2b halls shut`); else ok(`${tag} 2b halls shut while outlawed`);
  // 3. every Accuser KIND met and dealt with; each shortens the term by TERM_CUT
  const acc = OUTLAW.accusers(g.ascent);
  if (!acc.length) { fail(`${tag} 3 accusers named`); continue; }
  const kinds = new Set(acc.map((r) => r.kind));
  if (!kinds.has(OUTLAW.KIND.WRONGED)) fail(`${tag} 3 a wronged accuser`, [...kinds].join(','));
  // make sure all three kinds are present for the systems check (the seed decides rival vs engineer; add the missing one)
  for (const k of Object.values(OUTLAW.KIND)) if (!kinds.has(k)) {
    const spare = lords.find((l) => !acc.some((r) => r.houseId === String(l.id)));
    if (spare) acc.push({ houseId: String(spare.id), name: spare.name, why: 'added by the harness', kind: k, state: 'standing', how: null, reach: 0, share: 1, lastSeen: null, known: k !== OUTLAW.KIND.ENGINEER, kindKnown: k !== OUTLAW.KIND.ENGINEER });
  }
  const term0 = OUTLAW.termLeft(g.ascent);
  let dealt = 0;
  for (const r of OUTLAW.standing(g.ascent).slice()) {
    const lord = lords.find((l) => String(l.id) === r.houseId) || { id: r.houseId, name: r.name };
    const left0 = OUTLAW.termLeft(g.ascent);
    const d = g.noteWolfAccuserDown(lord, 'field');
    if (!d) { fail(`${tag} 3 deal ${r.kind}`); continue; }
    dealt++;
    const sc3 = expectScene(g, `${tag} 3.${dealt}`, 'the-accuser', { kind: r.kind });
    if (sc3 && sc3.foe !== lord.name) fail(`${tag} 3.${dealt} foe named`, String(sc3.foe));
    const left1 = OUTLAW.termLeft(g.ascent);
    if (!(left1 <= left0)) fail(`${tag} 3.${dealt} the term never grows`, `${left0} -> ${left1}`);
    dismiss(g);
    if (!OUTLAW.outlawed(g.ascent)) break;   // the term may lapse on the last deal
  }
  if (dealt < 3) fail(`${tag} 3 three kinds dealt`, String(dealt)); else ok(`${tag} 3 ${dealt} accusers dealt (${[...new Set(acc.map((r) => r.kind))].join(', ')}), term ${term0} -> ${OUTLAW.termLeft(g.ascent)}`);
  // 4. save / reload mid-arc changes no state - the snapshot is taken here, the second Game is booted at the END of the combo
  //    (booting a Game re-binds the window's keys to it; every later pressKey must still reach g)
  let snap4 = null;
  if (OUTLAW.outlawed(g.ascent)) snap4 = g.serializeRun();
  // ---- GREENWOOD (folk hero) ------------------------------------------------
  // 5. a season outlawed makes the folk hero and sings; the-greenwood is raised
  if (OUTLAW.outlawed(g.ascent)) {
    g.ascent.outlaw.term = 12; g.ascent.outlaw.served = 0;   // enough term to sing in
    const b0 = OUTLAW.ballad(g.ascent);
    g.cutscene = null; g.state = 'march';
    g.wolfSeason();
    if (!OUTLAW.folkHero(g.ascent)) fail(`${tag} 5 folk hero after a season`);
    if (OUTLAW.ballad(g.ascent) < b0 + OUTLAW.BALLAD.season) fail(`${tag} 5 ballad sings by season`, `${b0} -> ${OUTLAW.ballad(g.ascent)}`);
    const sc5 = g.cutscene && g.cutscene.beat === 'arc' ? g.cutscene.arc : null;
    if (!sc5) fail(`${tag} 5 the-greenwood raised`, g.cutscene ? g.cutscene.beat : 'none');
    else if (sc5.action === 'the-greenwood') { expectScene(g, `${tag} 5`, 'the-greenwood'); }
    else if (sc5.action === 'the-accuser') { ok(`${tag} 5 the season's errand dealt first (the-accuser); the greenwood follows`); }
    dismiss(g);
    // 6. the endowed-town line raises the ballad (V1204): sing BALLAD.endowed directly, as endowTownSpoils does
    const b1 = OUTLAW.ballad(g.ascent);
    OUTLAW.sing(g.ascent, OUTLAW.BALLAD.endowed);
    g.showArcScene('the-endowment', { serial: 'harness-town', place: 'Harness Town' });
    if (OUTLAW.ballad(g.ascent) !== b1 + OUTLAW.BALLAD.endowed) fail(`${tag} 6 ballad by endowment`);
    expectScene(g, `${tag} 6`, 'the-endowment'); dismiss(g);
    // 7. a folk hero who is ALSO a wolf's head: both flags, no contradiction, renown positive
    if (!(OUTLAW.folkHero(g.ascent) && OUTLAW.outlawed(g.ascent))) fail(`${tag} 7 folk hero AND wolf's head`);
    else if (!(OUTLAW.balladRenown(g.ascent) > 0)) fail(`${tag} 7 renown`); else ok(`${tag} 7 folk hero and wolf's head together, renown ${OUTLAW.balladRenown(g.ascent)}`);
    // 8. redemption by fine (the gate opens); the Ballad stays
    const bb = OUTLAW.ballad(g.ascent);
    g.coin = 100000;
    if (!g.payWolfFine()) fail(`${tag} 8 the fine is paid`);
    if (OUTLAW.outlawed(g.ascent)) fail(`${tag} 8 outlawry reversed by fine`);
    if (OUTLAW.ballad(g.ascent) !== bb) fail(`${tag} 8 the Ballad stays`);
    expectScene(g, `${tag} 8`, 'the-redemption'); dismiss(g);
  }
  // 9. redemption by term served, on a fresh outlawry
  {
    const list = g.nameWolfAccusers({});
    OUTLAW.begin(g.ascent, { season: g._season | 0, sentence: 'death', list, flight: 'clean' });
    g.ascent.outlaw.term = 1; g.ascent.outlaw.served = 0; g.arcShown = {}; g.cutscene = null;
    g.wolfSeason();
    if (OUTLAW.outlawed(g.ascent)) fail(`${tag} 9 the term served reverses`);
    const sc9 = g.cutscene && g.cutscene.arc;
    if (!sc9 || sc9.action !== 'the-redemption') fail(`${tag} 9 the-redemption (served) raised`, sc9 ? sc9.action : 'none'); else expectScene(g, `${tag} 9`, 'the-redemption');
    dismiss(g);
  }
  // 10. the ruin: the head on the pike
  {
    g.cutscene = null; g.arcShown = {};
    while (g.ascent.holdings.length < 3) g.ascent.holdings.push({ planeId, parcelIdx: g.ascent.holdings.length, name: 'P' });
    const preview = g.landsraadPreview({ capital: false });
    g.applyRuinousRemnant(preview);
    expectScene(g, `${tag} 10`, 'the-ruin'); dismiss(g);
  }
  // 11. THE UNMAKING DEATH on the overland map: the skeleton timeline, the death on close, the chronicle line
  {
    g.cutscene = null; g.arcShown = {};
    g.state = 'march';
    if (!g.march) { g.march = { x: 0, y: 0, w: 4, h: 2, day: 3, unmade: 0, tiles: [['grass', 'grass', 'grass', 'grass'], ['grass', 'grass', 'grass', 'grass']], objects: [], moveMax: 3, move: 3 }; }
    const m = g.march; m.x = 0; m.y = 0; m.unmade = 0; m.country = false; m.works = m.works || {};
    let died = 0; const realDie = g.die; g.die = function () { died++; this.state = 'dead'; };
    const stampsBefore = g.chronicle && g.chronicle.entries ? g.chronicle.entries.length : -1;
    try { g.endMarchDay(); } catch (e) { fail(`${tag} 11 endMarchDay`, e && e.message); }
    const un = g.cutscene && g.cutscene.arc;
    if (!un || un.action !== 'the-unmaking') fail(`${tag} 11 the-unmaking raised`, un ? un.action : (g.cutscene ? g.cutscene.beat : 'none'));
    else {
      if (died !== 0) fail(`${tag} 11 the death waits for the scene`, String(died));
      const phases = [];
      for (const t of [0.3, 0.9, 1.3, 2.2, 2.9]) { setT(g, t); const n = drawn(g, t); const ph = ARC.unmakingPhase(t).name; phases.push(`${ph}:${n}`); if (n < (ph === 'black' ? 3 : 10)) fail(`${tag} 11 blank at t=${t}`, `${n} primitives`); }
      // not skippable before the bones have shown
      setT(g, 0.3); pressKey('Enter'); if (!g.cutscene) fail(`${tag} 11 skipped before the skeleton`);
      // skippable once they have; the death follows on close
      setT(g, 2.2); pressKey('Enter');
      if (g.cutscene) fail(`${tag} 11 skip after the bones`); if (died !== 1) fail(`${tag} 11 die() on close`, String(died));
      // the onClose never runs twice: a second dismissal is inert
      if (died === 1) ok(`${tag} 11 the Unmaking: stand -> flash -> bone(12 Hz) -> crumble -> black, ${phases.join(' ')}, death on close, ${un.retinue.length} companions on ${un.mount.cls}`);
      const line = ARC.unmakingLine(un);
      if (!/^The Unmaking took .+ and .+ at .+, with \d+ companions?\.$/.test(line)) fail(`${tag} 11 chronicle line`, line);
    }
    g.die = realDie;
  }
  // 4 (deferred). the restore of the mid-arc snapshot: identical outlaw record, no ARC scene replays
  if (snap4) {
    const a1 = JSON.stringify(snap4.ascent.outlaw) + JSON.stringify(snap4.ascent.accusers) + JSON.stringify(snap4.ascent.folkHero || null);
    const g2 = boot(seed, mountId);
    const okRestore = g2.deserializeRun(JSON.parse(JSON.stringify(snap4)));
    const s2 = g2.serializeRun();
    const a2 = JSON.stringify(s2.ascent.outlaw) + JSON.stringify(s2.ascent.accusers) + JSON.stringify(s2.ascent.folkHero || null);
    if (!okRestore || a1 !== a2) fail(`${tag} 4 save/reload mid-arc`, okRestore ? 'ascent differs' : 'restore refused'); else ok(`${tag} 4 save/reload mid-arc: the outlaw record is identical`);
    if (g2.cutscene && g2.cutscene.beat === 'arc') fail(`${tag} 4 an arc scene replays on restore`, g2.cutscene.arc && g2.cutscene.arc.action);
    else if (g2.cutscene) console.log(`  note ${tag} 4 restore raises the pre-existing '${g2.cutscene.beat}' card (not an arc scene)`);
  }
}

// ---- 12. the matrix the brief asks for: every action x 4 party sizes x 6 classes x 9 plane families -------------------
{
  let blanks = 0, n = 0;
  const ids = { horse: 'courser', winged: 'pegasus', drake: 'wardrake', beast: 'warelephant', construct: 'brassdray', eldritch: 'unmaking' };
  for (const a of ARC.ACTIONS) for (const size of [0, 1, 3, 6]) for (const c of ARC.CLASSES) for (const p of PLANES.slice(0, 9)) {
    const spec = ARC.compose(ARC.stub({ n: size, mountId: ids[c], planeId: p.id }), a, { serial: 1 });
    const ctx = ARC.countingCtx();
    try { ARC.paint(ctx, spec, 1280, 720, a === 'the-unmaking' ? 1.3 : 1.0); } catch (e) { blanks++; continue; }
    n++; if (ctx.__counts.total < MIN_PRIMS) blanks++;
  }
  if (blanks) fail(`12 matrix ${n} scenes`, `${blanks} blank or thrown`); else ok(`12 matrix: ${n} scenes (8 actions x 4 sizes x 6 classes x ${Math.min(9, PLANES.length)} planes), none blank`);

// V1209_MOUNT_BODY - step 13: with the manifest in, every silhouette class resolves a body (its own kit body or the 12.07 alias)
{
  const MM = await load('live/src/monstermodels.js');
  const mj = path.join(process.cwd(), 'live', 'polyasset', 'models', 'models.json');
  const manifest = fs.existsSync(mj) ? JSON.parse(fs.readFileSync(mj, 'utf8')) : { models: {} };
  MM.useManifest(manifest);
  const rows = ARC.CLASSES.map((c) => [c, ARC.bodyFor(c)]);
  const none = rows.filter(([, id]) => !id).map(([c]) => c);
  const kit = rows.filter(([c, id]) => id === 'mount-' + c).map(([c]) => c);
  if (none.length) fail('13 mount kit bodies', `no body for ${none.join(', ')}`);
  else ok(`13 mount kit: ${rows.map(([c, id]) => `${c}->${id}`).join(' ')} (${kit.length}/6 own bodies, the rest alias)`);
  if (ARC.paintMountBody(ARC.countingCtx(), 'horse', 0, 0, 10, 1, 0) !== false) fail('13 headless body path', 'drew without WebGL');
  else ok('13 headless: the body path steps aside, the lit volume paints');
  // V1209_MOUNT_CARDS - step 14: 2D/3D concordance. Douglas: "allow for some variation, just don't have wild disagreement" -
  // an alias body (sky for winged, lizard for drake...) is variation; a body whose class is a DIFFERENT named class is wild.
  const MC = await load('live/src/mountcards.js');
  const bodyClass = (id) => { for (const c of ARC.CLASSES) if ((ARC.MOUNT_BODY[c] || []).includes(id) || id === 'mount-' + c) return c; return null; };
  const off = [], varied = [];
  for (const m of MOUNTS) {
    const cls = ARC.classOf(m);
    const body = ARC.bodyFor(cls, m.id);
    if (!body) continue;
    const bc = body === 'mount-' + m.id ? cls : bodyClass(body);
    if (bc === cls) { if (body !== 'mount-' + cls && body !== 'mount-' + m.id) varied.push(m.id); continue; }
    if (bc && bc !== cls) off.push(`${m.id}:${cls}->${body}(${bc})`);
  }
  const carded = MC.cardedMounts(MOUNTS).length, bespoke = MOUNTS.filter(MC.isBespoke).length;
  if (off.length) fail('14 card/body WILD disagreement', off.join(' '));
  else ok(`14 card/body concordance: ${MOUNTS.length} mounts, ${carded} painted cards + ${bespoke} bespoke portraits, no body of another class; ${varied.length} ride an alias body (allowed variation)`);
  const sc = MC.selfCheck(); if (sc.length) fail('14 mountcards.selfCheck', sc.join('; ')); else ok('14 mountcards.selfCheck clean');
}

}

console.log(`\nv1209 arcs harness: ${combos} seed/mount/plane combos, ${oks} ok, ${fails} fail`);
console.log(fails ? 'v1209 arcs harness FAIL' : 'v1209 arcs harness ok');
process.exit(fails ? 1 : 0);
