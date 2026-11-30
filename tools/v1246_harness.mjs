// tools/v1246_harness.mjs - Riders 12.46 (Gemini 4 Neon):
//  1. V1246_FLYING_DRAGONS taxonomy & roster: 5 researched winged dragon species in ENEMIES & PLANES,
//     all cast as winged forms & flying; walking drakes/wyrms/lindworms stay grounded; knob off = 12.45.
//  2. V1246_FLYING_DRAGONS live battle: Eclipse Dragon strafes with breath & tail-sweeps; Kiln Wyvern
//     overflies, talon-grabs & delivers venomous tail stings without breath; Brass Amphiptere flies on
//     feathered wings, breathes & tail-slaps.
//  3. V1246_TAIL_FIELD (T4): fielded plane monsters (salamanders, drakes, wyrms, dragons, wyverns)
//     execute tail strikes and resolve bodykit TAIL_POSES; all 19 salamanders cast as form-salamander;
//     "the Drake of Every Filing" casts as form-drake (not clerk); setMonsterTail(false) = 12.45.
//  4. V1246_TAIL_TIP (T3): Letter-of-Marque Manticore spike volleys launch from the measured snapped
//     tail tip (elevated y0 & heading-rotated origin); setTailTip(false) = 12.45.
//  5. V1246_SHELF_HEADS & 4 new shelf recipes: dragon, wyvern, amphiptere, salamander pass bodykit.check
//     across all frames; feathered/scaled shelf heads carry scallopTex while human faces stay flat.
//  6. V1246_PROJECTION_ALIGN & disorderUntil parity: exact continuous lift eliminates the 1.60x
//     glyph-vs-canvas divergence; setExactLift(false) restores 12.45; disorderUntil === _openUntil.
//
// Run: node --import ./tools/register_hooks.mjs tools/v1246_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
import fs from 'node:fs';
import * as THREE from 'three';

const DRAGONS = await import('../live/src/dragons.js');
const { ENEMIES, PLANES } = await import('../live/src/data.js');
const { foeRank } = await import('../live/src/cutaway.js');
const STAGE = await import('../live/src/monsterstage.js');
const BEASTFORMS = await import('../live/src/beastforms.js');
const MT = await import('../live/src/mounttraits.js');
const SKY = await import('../live/src/skyfight.js');
const TS = await import('../live/src/tailstrike.js');
const SP = await import('../live/src/tailspikes.js');
const BF = await import('../live/src/battlefield.js');
const TR = await import('../live/src/skyterror.js');
const BATTLE = await import('../live/src/battle.js');
const CUT = await import('../live/src/cutaway.js');
const KIT = await import('../live/polyasset/forms/bodykit.js');

const doc = JSON.parse(fs.readFileSync(new URL('../live/polyasset/forms/recipes.json', import.meta.url), 'utf8'));
BEASTFORMS.useShelf(doc);

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1246 harness');

const FLAT = { source: 'test', label: 'flat', at: () => ({ h: 0.4, water: false, wood: false, road: false }) };

// ---- 1. V1246_FLYING_DRAGONS taxonomy, roster, planes, casting, grounded drakes/wyrms, knob off ----
{
  const p = [].concat(DRAGONS.selfCheck(), BEASTFORMS.selfCheck(), MT.selfCheck(), SKY.selfCheck());
  const ids = Object.keys(DRAGONS.DRAGON_ENEMIES);
  const castMap = {};
  for (const id of ids) {
    const proto = ENEMIES[id];
    if (!proto) { p.push(`missing ENEMIES.${id}`); continue; }
    for (const pid of proto.planes || []) {
      const pl = PLANES.find((x) => x && x.id === pid);
      if (!pl || !pl.enemies.includes(id)) p.push(`${id} not in plane ${pid}`);
    }
    const fig = foeRank([{ type: id, glyph: proto.glyph, color: proto.color, name: proto.name, hp: proto.hp, arcana: proto.arcana, dragonKind: proto.dragonKind }])[0];
    const c = STAGE.cast({ fig, men: fig.men, men0: fig.men });
    castMap[id] = c && c.id;
    const wantBody = DRAGONS.TAXONOMY[proto.dragonKind].form;
    if (!c || c.id !== wantBody) p.push(`${id} cast as ${c && c.id}, want ${wantBody}`);
    if (!MT.isFlyingUnit({ fig }) || !MT.moatImmune({ fig })) p.push(`${id} did not fly or ignore moats`);
  }
  for (const gid of ['wardrake', 'writwyrm', 'firedwyrm']) {
    if (MT.isFlyingUnit(gid)) p.push(`stable mount ${gid} falsely flew`);
  }
  for (const eid of ['fanzinedrake', 'everycolour', 'hellwyrm', 'maulwyrm']) {
    const e = ENEMIES[eid];
    if (MT.isFlyingUnit({ fig: { type: eid, name: e.name, beast: true } })) p.push(`grounded enemy ${eid} falsely flew`);
  }
  DRAGONS.setFlyingDragons(false);
  const offFly = MT.isFlyingUnit({ fig: { type: 'umbradragon', name: ENEMIES.umbradragon.name, beast: true, dragonKind: 'dragon' } });
  const offArms = DRAGONS.armsOf({ fig: { type: 'ashwyvern', dragonKind: 'wyvern', beast: true } });
  DRAGONS.setFlyingDragons(true);
  // Note: generic FLY_NAME_RE still matches the literal word "dragon" in name when knob off; check DRAGONS.flightOf directly too
  DRAGONS.setFlyingDragons(false);
  const offDirect = DRAGONS.flightOf({ fig: { type: 'umbradragon', dragonKind: 'dragon', beast: true } });
  DRAGONS.setFlyingDragons(true);
  if (offDirect !== null || offArms !== null) p.push(`knob off leaked: direct=${!!offDirect} arms=${!!offArms}`);
  if (!p.length) ok(`1 V1246_FLYING_DRAGONS: 5 winged species wired (${Object.entries(castMap).map(([k, v]) => k + '->' + v).join(', ')}); walking drakes/wyrms grounded; knob off = 12.45 (generic dragon fallback ${offFly})`);
  else fail('1 dragons', p.join('; '));
}

// ---- 2. Live battle mechanics for true dragon, wyvern, amphiptere ----
{
  const p = [];
  // Eclipse Dragon: strafes with umbral breath AND sweeps foes behind it
  const dProto = ENEMIES.umbradragon;
  const dFig = foeRank([{ type: 'umbradragon', glyph: dProto.glyph, color: dProto.color, name: dProto.name, hp: dProto.hp, arcana: dProto.arcana, dragonKind: 'dragon', men: 120 }])[0];
  const dUnit = { i: 1, side: 'left', fig: dFig, men: 120, men0: 120, ax: 0, az: 0, heading: 0, order: 'move', targetX: 0, targetZ: 12, morale: 1 };
  const foeAhead = { i: 2, side: 'right', fig: { kind: 0, name: 'foot' }, men: 400, men0: 400, ax: 0, az: 1.0, order: 'hold', morale: 1 };
  const foeBehind = { i: 3, side: 'right', fig: { kind: 0, name: 'foot' }, men: 400, men0: 400, ax: 0, az: -2.8, order: 'hold', morale: 1 };
  const dBf = { g: { contact: 2.6, extentX: 24, extentZ: 30 }, units: [dUnit, foeAhead, foeBehind], left: [dUnit], right: [foeAhead, foeBehind], tacticalTime: 1, corpses: [] };
  const H = { kill: (u, n) => { u.men = Math.max(0, u.men - n); }, perSecond: () => 20, say: () => {} };
  for (let k = 0; k < 40; k++) { dBf.tacticalTime += 0.05; SKY.tick(dBf, 0.05, H); TS.tick(dBf, 0.05, H); }
  const dSweeps = (dBf.tailLedger && dBf.tailLedger.sweeps) | 0;
  if (!(foeAhead.men < 400) || !(dUnit._breathLeft < SKY.BREATH_FOR)) p.push(`umbradragon did not strafe foot (men ${foeAhead.men})`);
  if (!(dSweeps >= 1) || !(foeBehind.men < 400)) p.push(`umbradragon did not tail-sweep behind (sweeps ${dSweeps}, behind ${foeBehind.men})`);

  // Kiln Wyvern: talons grab (no breath!) + venomous tail sting
  const wProto = ENEMIES.ashwyvern;
  const wFig = foeRank([{ type: 'ashwyvern', glyph: wProto.glyph, color: wProto.color, name: wProto.name, hp: wProto.hp, arcana: wProto.arcana, dragonKind: 'wyvern', men: 80 }])[0];
  const wArms = SKY.armsOf({ fig: wFig });
  const wUnit = { i: 4, side: 'left', fig: wFig, men: 80, men0: 80, ax: 0, az: 0, heading: 0, order: 'attack', inCombat: true, morale: 1 };
  const wFoe = { i: 5, side: 'right', fig: { kind: 0, name: 'foot' }, men: 400, men0: 400, ax: 0, az: -2.5, order: 'hold', morale: 1 };
  wUnit.combatTarget = wFoe;
  const wBf = { g: { contact: 2.6, extentX: 24, extentZ: 30 }, units: [wUnit, wFoe], left: [wUnit], right: [wFoe], tacticalTime: 1, corpses: [] };
  for (let k = 0; k < 120; k++) { wBf.tacticalTime += 0.05; SKY.tick(wBf, 0.05, H); TS.tick(wBf, 0.05, H); }
  const wGrabs = (wBf.skyLedger && wBf.skyLedger.grabs) | 0;
  const wStings = (wBf.tailLedger && wBf.tailLedger.stings) | 0;
  if (wArms.breath || !wArms.talons) p.push(`wyvern arms wrong: ${JSON.stringify(wArms)}`);
  if (!(wGrabs >= 1) || !(wStings >= 1) || !(wFoe.slowUntil > 1)) p.push(`wyvern battle failed: grabs=${wGrabs} stings=${wStings} slowUntil=${wFoe.slowUntil}`);

  // Brass Amphiptere: feathered wings, breathes, tail slaps
  const aProto = ENEMIES.aetheramphiptere;
  const aFig = foeRank([{ type: 'aetheramphiptere', glyph: aProto.glyph, color: aProto.color, name: aProto.name, hp: aProto.hp, arcana: aProto.arcana, dragonKind: 'amphiptere', men: 80 }])[0];
  const aTr = MT.traitsOf({ fig: aFig });
  const aArms = SKY.armsOf({ fig: aFig });
  if (!aTr.flight || aTr.wings !== 'feathered' || !aArms.breath || TS.tailOf({ fig: aFig }) !== 'slap') {
    p.push(`amphiptere mismatch: wings=${aTr.wings} breath=${aArms.breath} tail=${TS.tailOf({ fig: aFig })}`);
  }
  if (!p.length) ok(`2 dragon battle mechanics: Eclipse Dragon strafed & swept (${dSweeps} sweep), Kiln Wyvern talon-grabbed (${wGrabs}) & venom-stung (${wStings}, no breath), Brass Amphiptere feathered/breathes/slaps`);
  else fail('2 battle', p.join('; '));
}

// ---- 3. V1246_TAIL_FIELD (T4): fielded salamanders/drakes/wyrms + everycolour fix + kitPoseOf + knob ----
{
  const p = [];
  const sals = Object.entries(ENEMIES).filter(([id, e]) => /salamander/i.test(`${id} ${e.name}`));
  let salBad = 0;
  for (const [id, e] of sals) {
    const body = BEASTFORMS.bodyOf({ type: id, name: e.name, arcana: e.arcana });
    const tail = TS.tailOf({ fig: { type: id, name: e.name, beast: true } });
    if (body !== 'form-salamander' || tail !== 'slap') salBad++;
  }
  if (sals.length < 15 || salBad > 0) p.push(`salamanders: total=${sals.length}, wrong=${salBad}`);
  const everyBody = BEASTFORMS.bodyOf({ type: 'everycolour', name: ENEMIES.everycolour.name, arcana: ENEMIES.everycolour.arcana });
  if (everyBody !== 'form-drake') p.push(`everycolour ("the Drake of Every Filing") cast as ${everyBody}, want form-drake`);
  const wyrmTail = TS.tailOf({ fig: { type: 'hellwyrm', name: ENEMIES.hellwyrm.name, beast: true } });
  const pose = TS.kitPoseOf({ fig: { type: 'ashwyvern', dragonKind: 'wyvern', beast: true }, _tailAt: 10, _tailMode: 'sting', _tailSide: 1 }, 10.1);
  if (wyrmTail !== 'sweep') p.push(`hellwyrm tail=${wyrmTail}`);
  if (!pose || pose.name !== 'snap' || pose.curl !== KIT.TAIL_POSES.snap.curl) p.push(`kitPoseOf sting wrong: ${JSON.stringify(pose)}`);
  TS.setMonsterTail(false);
  const offSal = TS.tailOf({ fig: { type: 'ashsalamander', name: 'ash salamander', beast: true } });
  const mountStillOn = TS.tailOf({ mount: 'wardrake' });
  TS.setMonsterTail(true);
  if (offSal !== null || mountStillOn !== 'slap') p.push(`setMonsterTail(false): sal=${offSal} mount=${mountStillOn}`);
  if (!p.length) ok(`3 V1246_TAIL_FIELD (T4): ${sals.length}/${sals.length} salamanders -> form-salamander + slap, everycolour -> form-drake, hellwyrm -> sweep, kitPoseOf snap OK, knob off = 12.45`);
  else fail('3 tail field', p.join('; '));
}

// ---- 4. V1246_TAIL_TIP (T3): spikes leave from the measured snapped manticore tail tip ----
{
  const p = [];
  const wing = (kind, strength) => ({ kind, form: 0, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name });
  const runMarque = (tipOn) => {
    SP.setTailTip(tipOn);
    try {
      const sc = CUT.hostScene([wing(BATTLE.WING.foot, 6), wing(BATTLE.WING.horse, 2)], [wing(BATTLE.WING.foot, 8)], 'L', 'R', {});
      const bf = BF.makeField(sc, 101, null);
      for (const u of bf.left) if (u.fig && (u.fig.kind | 0) === BATTLE.WING.horse) u.mount = 'marque';
      const spikes = [];
      for (let i = 0; i < 600 && !bf.resolved && spikes.length < 6; i++) {
        BF.advanceTactical(bf, 0.05);
        for (const v of bf.volleys || []) if (v.name === 'tail spikes') spikes.push(v);
      }
      return { spikes, manH: bf.g.manH };
    } finally { SP.setTailTip(true); }
  };
  const on = runMarque(true), off = runMarque(false);
  const s0 = on.spikes[0], o0 = off.spikes[0];
  if (!s0 || !s0.tailTip || !(s0.y0 > on.manH * 1.2)) p.push(`tail-tip on missing elevated origin: ${JSON.stringify(s0 && { tailTip: s0.tailTip, y0: s0.y0, manH: on.manH })}`);
  if (!o0 || o0.tailTip || o0.y0 !== null) p.push(`tail-tip off leaked: ${JSON.stringify(o0 && { tailTip: o0.tailTip, y0: o0.y0 })}`);
  const originDiff = (s0 && o0) ? Math.hypot(s0.x0 - o0.x0, s0.z0 - o0.z0) : 0;
  if (!(originDiff > 0.05)) p.push(`tail-tip origin did not shift from body center (diff=${originDiff.toFixed(4)})`);
  if (!p.length) ok(`4 V1246_TAIL_TIP (T3): spikes leave from snapped tail tip (y0=${s0.y0.toFixed(2)} > manH ${on.manH}, shift ${originDiff.toFixed(3)}); knob off = 12.45`);
  else fail('4 tail tip', p.join('; '));
}

// ---- 5. V1246_SHELF_HEADS & 4 new shelf recipes ----
{
  const p = [];
  const byId = (id) => doc.recipes.find((r) => r.id === id);
  for (const id of ['dragon', 'wyvern', 'amphiptere', 'salamander']) {
    const rec = byId(id);
    if (!rec) { p.push(`missing recipe ${id}`); continue; }
    const probs = KIT.check(THREE, rec);
    if (probs.length) p.push(`${id} check: ${probs.join(' | ')}`);
    const grp = KIT.build(THREE, rec, 'fold', {});
    if (!grp || !grp.getObjectByName('tail:root') || !grp.getObjectByName('tail:tip')) p.push(`${id} missing tail rig`);
  }
  // Verify scalloped head texture on roc/dragon vs flat human head on manticore (using a tiny canvas stub with arc)
  const prevCreate = document.createElement.bind(document);
  let headMapped = false, mantFlat = false;
  document.createElement = (tag) => {
    const el = prevCreate(tag);
    if (tag === 'canvas') {
      const fake2d = {
        fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
        fillRect() {}, beginPath() {}, ellipse() {}, arc() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {},
        createLinearGradient: () => ({ addColorStop() {} }),
      };
      el.getContext = () => fake2d;
    }
    return el;
  };
  try {
    const rocG = KIT.build(THREE, byId('roc'), 'fold', {});
    const mantG = KIT.build(THREE, byId('manticore'), 'fold', {});
    const mats = (g) => { const out = []; g.traverse((o) => { if (o.isMesh && o.material) out.push(o.material); }); return out; };
    // Roc head blob has position near y=0.9, z=0.52 and uses M.head
    rocG.traverse((o) => { if (o.isMesh && o.position && Math.abs(o.position.y - 0.9) < 0.02 && Math.abs(o.position.z - 0.52) < 0.02 && o.material && o.material.map) headMapped = true; });
    // Manticore human head near y=0.8, z=0.5 should remain flat (no scallop map)
    mantG.traverse((o) => { if (o.isMesh && o.position && Math.abs(o.position.y - 0.8) < 0.02 && Math.abs(o.position.z - 0.5) < 0.02 && o.material && !o.material.map) mantFlat = true; });
    void mats;
  } finally { document.createElement = prevCreate; }
  if (!headMapped || !mantFlat) p.push(`shelf head texture check failed: rocMapped=${headMapped} mantFlat=${mantFlat}`);
  if (!p.length) ok(`5 V1246_SHELF_HEADS & 4 recipes: dragon/wyvern/amphiptere/salamander pass bodykit.check (0 probs) with tail rigs; eagle/beast heads scalloped, manticore human face flat`);
  else fail('5 shelf', p.join('; '));
}

// ---- 6. V1246_PROJECTION_ALIGN & disorderUntil parity ----
{
  const p = [];
  const cam = { x: 0, z: -28, h: 7.6, heading: 0, pitch: 0.42, zoom: 1 };
  const cols = 120, rows = 40, cellH = 16;
  const roc = { mountId: 'roc', i: 0 };
  const alt = MT.altitudeOf(roc, 0);
  const g0 = BF.project(0, 0.4, 0, cam, cols, rows);
  const gHead = BF.project(0, 0.4 + 1.4, 0, cam, cols, rows);
  const gAir = BF.project(0, 0.4 + alt, 0, cam, cols, rows);
  const hPx = Math.max(4, Math.min(90, (g0.sy - gHead.sy) * cellH));
  const oldLift = SKY.liftPx(roc, 0, hPx);
  const newLift = SKY.exactLiftPx(roc, 0, hPx, (a) => BF.projectLiftPx(0, 0.4, 0, a, cam, cols, rows, cellH));
  const glyphLift = (g0.sy - gAir.sy) * cellH;
  SKY.setExactLift(false);
  const knobOff = SKY.exactLiftPx(roc, 0, hPx, (a) => BF.projectLiftPx(0, 0.4, 0, a, cam, cols, rows, cellH));
  SKY.setExactLift(true);
  if (!(Math.abs(newLift - glyphLift) < cellH * 0.5)) p.push(`aligned lift ${newLift.toFixed(1)}px still far from glyph ${glyphLift.toFixed(1)}px`);
  if (!(Math.abs(oldLift - glyphLift) > cellH)) p.push(`old lift did not show expected divergence (${oldLift.toFixed(1)} vs ${glyphLift.toFixed(1)})`);
  if (Math.abs(knobOff - oldLift) > 1e-6) p.push(`setExactLift(false) did not restore 12.45 (${knobOff} vs ${oldLift})`);

  // Verify disorderUntil === _openUntil parity with SCATTER.push === 0
  const runScatter = (useDisorder) => {
    TR.setSkyTerror(true); TR.setTerrorLayer('ground', false); TR.setTerrorLayer('scatter', true); TR.setTerrorLayer('panic', false);
    const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 120, name: 'roc wing', job: 'roc', kind: 5, mount: 'roc', mountId: 'roc' }], right: [{ men: 3000, name: 'levy', job: 'levy', kind: 4 }] }, 9001, FLAT);
    bf.autoAdvance = true; bf.g.attrition = true;
    const levy = bf.right[0]; let t = 0, broke = null;
    while (t < 60 && !bf.resolved) {
      if (useDisorder && (levy._openUntil || 0) > (bf.tacticalTime || 0)) { levy.disorderUntil = Math.max(levy.disorderUntil || 0, levy._openUntil); levy._openUntil = 0; }
      BF.advanceTactical(bf, 0.05); t += 0.05;
      if (broke == null && levy.broken) broke = t;
    }
    TR.setTerrorLayer('ground', true); TR.setTerrorLayer('panic', true);
    return { broke: +(broke || 0).toFixed(2), men: levy.men | 0 };
  };
  const aOpen = runScatter(false), aDis = runScatter(true);
  if (aOpen.broke !== aDis.broke || aOpen.men !== aDis.men) p.push(`disorderUntil parity failed: open=${JSON.stringify(aOpen)} dis=${JSON.stringify(aDis)}`);
  if (!p.length) ok(`6 V1246_PROJECTION_ALIGN & disorderUntil: z=0 lift ${oldLift.toFixed(1)}->${newLift.toFixed(1)}px vs glyph ${glyphLift.toFixed(1)}px (knob off ${knobOff.toFixed(1)}px); disorderUntil === _openUntil (${aOpen.broke}s, ${aOpen.men} men)`);
  else fail('6 projection/disorder', p.join('; '));
}

console.log(bad ? `v1246 FAIL ${bad} (ok ${okN})` : `v1246 OK ${okN}`);
process.exit(bad ? 1 : 0);
