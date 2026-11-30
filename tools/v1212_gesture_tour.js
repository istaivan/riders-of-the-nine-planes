// tools/v1212_gesture_tour.js - V1212_GESTURE_CORES + V1212_CIVIL_BUILDINGS browser proof. RNP_SHOTS_SCRIPT for desktop/main.js:
//   (from the game root)  RNP_SHOTS=_out/v1212/tour RNP_SHOTS_SCRIPT=tools/v1212_gesture_tour.js node node_modules/electron/cli.js . --mute-audio
// Opens a real siege (the v1210 toss tour's recipe), begins the great field, plants nest warbands (gnolls and ogres in the press,
// goblins at dart range) and a wolf against the defenders, and lets the REAL field run; then holds every planted body at the peak of
// its blow; then THE TOSS with the fall core. desktop/main.js names a still by calling run() BEFORE it waits and captures, so the
// counts in a name are CUMULATIVE up to that step ("cum-"): poses drawn (paintPose), core layers drawn, civil houses drawn, bodies
// loaded. The last still carries the totals. BLANK- marks a step whose cumulative core count has not moved since the one before.
window.__shotsReady = (async () => {
  const g = window.__game;
  const { MOUNTS, PLANES } = await import('./src/data.js');
  const WRIGHTS = await import('./src/wrights.js');
  const { regionsOf } = await import('./src/reach.js');
  const { claimParcel } = await import('./src/ascent.js');
  const BF = await import('./src/battlefield.js');
  const BFX = await import('./src/beastfx.js');
  const MODELS = await import('./src/monstermodels.js');
  const CIVIL = await import('./src/civilbuildings.js');
  const steps = [];
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const openBeside = () => {
    const m = g.march;
    for (const [d, [dx, dy]] of Object.entries(DIRV)) {
      const x = m.x + dx, y = m.y + dy;
      if (g.rideCost(x, y) == null) continue;
      if ((m.objects || []).some((o) => o && !o.gone && o.x === x && o.y === y)) continue;
      if (g.marchFolkAt && g.marchFolkAt(x, y)) continue;
      return { d, x, y };
    }
    return null;
  };
  let bf = null, S = null, status = 'unopened', lastCores = 0;
  const cum = () => {
    const ps = MODELS.poseStatus(), st = MODELS.status(), cs = CIVIL.status();
    const moved = ps.cores > lastCores; lastCores = ps.cores;
    return { tag: `cum-p${ps.posed}-c${ps.cores}-h${cs.drawn}-flat${cs.flat}-ld${st.loaded}-${st.state}`, moved };
  };
  steps.push({ wait: 900, run: () => {
    g.newRun(MOUNTS.find((m) => m.id === 'courser') || MOUNTS[0], { seed: 11510 });
    let k = 0; while (g.state === 'booting' && k++ < 600) g.tickBoot();
    g.closeAllModals && g.closeAllModals(); g.cutscene = null;
    claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
    g.greatGame.seatPlayer(g.ascent); g.ascent.rung = 3; g.movesMade = 600;
    for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
    g.state = 'march';
    const m = g.march;
    const spot = openBeside();
    const lord = g.greatGame.lords.filter((l) => l && !l.isPlayer)[0];
    if (!spot || !lord) { status = 'MISSING-nospot'; return status; }
    m.works = m.works || {};
    m.works[WRIGHTS.keyOf(spot.x, spot.y)] = { imp: null, stage: 0, seasons: 0, road: 0, fort: 2, by: lord.id };
    m.move = 99;
    g.marchMove(spot.d); g.marchMove(spot.d);
    S = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege;
    if (g.state !== 'combat-view' || !S) { status = `MISSING-siege-${g.state}`; return status; }
    g.beginGreatField();
    bf = g.cut3d.bf;
    status = 'open';
    return `00-field-open-${cum().tag}`;
  } });
  // the houses: pull the camera back so the field's hamlet and the circuit's granary are in frame
  steps.push({ wait: 2200, run: () => {
    if (status !== 'open') return `MISSING-houses-${status}`;
    const cam = g.cut3d.cam; if (cam) { cam.zoom = 1.0; }
    const list = (bf.civil && bf.civil.list) || [];
    return `01-houses-${list.map((b) => b.id.slice(6)).join('+') || 'none'}-${cum().tag}`;
  } });
  // plant the beasts against the defenders' biggest company
  let target = null; const planted = [];
  steps.push({ wait: 600, run: () => {
    if (status !== 'open') return `MISSING-plant-${status}`;
    const atk = S.attacker === 'left' ? bf.left : bf.right, def = S.defender === 'left' ? bf.left : bf.right;
    // in the OPEN ahead of the attacker's lead company, the camera behind it (inside the circuit the fort kit crowds the lens and the
    // first 12.12 tour drew no creature at all - _out/v1212/diag proved the bodies draw once they stand where a camera can see them)
    const proto = atk.filter((u) => u && u.men > 0 && !u.reserve).sort((a, b) => S.s * (b.az - a.az))[0];
    target = def.filter((u) => u && u.men > 20).sort((a, b) => b.men - a.men)[0];
    if (!proto || !target) return 'MISSING-plant-units';
    const plant = (i, extra, dx, dz) => {
      const u = Object.assign({}, proto, { i, men0: 40, men: 40, marks0: 8, marks: 8, files: 4, ax: proto.ax + dx, az: proto.az + S.s * 3 + dz, vx: proto.ax + dx, vz: proto.az + S.s * 3 + dz,
        _sideIn: true, order: 'charge', inCombat: false, broken: false, withdrawn: false, reserve: false, reload: 0.2 }, extra);
      delete u._sprite; delete u.shootAt; delete u._gMove;
      atk.push(u); bf.units.push(u); planted.push(u); return u;
    };
    plant(91, { species: 'gnolls', fig: { job: 'wing', name: 'gnolls', form: 0 } }, -4.5, 0);
    plant(92, { species: 'ogres', fig: { job: 'wing', name: 'ogres', form: 0 }, men0: 12, men: 12, marks0: 4, marks: 4 }, -0.5, S.s * 1.0);
    plant(93, { species: 'goblins', fig: { job: 'wing', name: 'goblins', form: 0 } }, 3.5, 0);
    plant(94, { fig: { job: 'adjunct', name: 'a wolf', glyph: 'w', form: 0, heads: 3 }, men0: 3, men: 3, marks0: 3, marks: 3, species: '' }, 7.0, S.s * 0.5);
    try { MODELS.warm(['gnolls', 'ogres', 'goblins', 'wolf', 'core-bestial-lunge', 'core-brute-slam', 'core-brute-stomp', 'core-slight-throw', 'core-slight-scurry', 'core-quad-crouch', 'core-quad-pounce', 'core-human-fall']); } catch (_) { /* lazy loads stand */ }
    const cam = g.cut3d.cam; if (cam) { cam.x = proto.ax + 1.5; cam.z = proto.az - S.s * 6; cam.zoom = 1.6; }
    g.cut3d.paused = true;   // held: the beasts stand where they were planted
    return `02-planted-${planted.length}-${cum().tag}`;
  } });
  steps.push({ wait: 2600, run: () => `03-standing-${cum().tag}` });
  // hold the field at a known instant: every planted body at the peak of its blow (k = 1)
  steps.push({ wait: 500, run: () => {
    if (!bf) return 'MISSING-peak';
    g.cut3d.paused = true;
    const now = bf.tacticalTime || 0;
    for (const u of planted) { u._lesserAt = now - 0.27; u.loosedAt = now - 0.1; u.clashTimer = 0; u.inCombat = false; }
    const c = cum(); return `04-peak-held-${c.tag}`;
  } });
  steps.push({ wait: 500, run: () => { const c = cum(); return `${c.moved ? '' : 'BLANK-'}05-peak-again-${c.tag}`; } });
  // THE TOSS with the fall core: fling 14 of the defenders' company by a colossus at its face, half a second into the flight
  steps.push({ wait: 400, run: () => {
    if (!bf || !target) return 'MISSING-toss';
    const colossus = { i: 99, ax: target.ax, az: target.az - S.s * 2.5, fig: { name: 'the Un-Colossus', id: 'uncolossus' } };
    const t0 = bf.tacticalTime || 0;
    const n = BFX.flingMarks(bf, target, 14, colossus, BF.killMarks);
    bf.tacticalTime = t0 + 0.5;
    return `06-toss-${n}airborne-${cum().tag}`;
  } });
  steps.push({ wait: 500, run: () => { if (bf) bf.tacticalTime += 0.4; const c = cum(); return `${c.moved ? '' : 'BLANK-'}07-toss-later-${c.tag}`; } });
  steps.push({ wait: 200, run: () => `99-totals-${cum().tag}-poses${g._posesDrawn | 0}-models${g._modelsDrawn | 0}-houses${g._civilDrawn | 0}` });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
