// tools/v1210_toss_tour.js - V1210_BEAST_FX browser proof. RNP_SHOTS_SCRIPT for desktop/main.js:
//   set RNP_SHOTS=_out\v1210\toss && set RNP_SHOTS_SCRIPT=tools\v1210_toss_tour.js && node node_modules\electron\cli.js . --mute-audio
// Opens a real siege (the siege_harness recipe: a rival's fort beside the rider, ride into it), begins the great field, then:
//   A. flings 14 men of a defending company by an Un-Colossus standing at its face (flingMarks on the LIVE renderer) - captured
//      0.5 s in, mid-flight: the still's name carries the airborne count (BLANK- when none drew)
//   B. plants a real Un-Colossus unit in the attacking line, lets the field run 3 s, and names the still by bf.tossed and the ledger
window.__shotsReady = (async () => {
  const g = window.__game;
  const { MOUNTS, PLANES } = await import('./src/data.js');
  const WRIGHTS = await import('./src/wrights.js');
  const { regionsOf } = await import('./src/reach.js');
  const { claimParcel } = await import('./src/ascent.js');
  const BF = await import('./src/battlefield.js');
  const BFX = await import('./src/beastfx.js');
  const SIEGE = await import('./src/siege.js');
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
  let bf = null, S = null, status = 'unopened';
  steps.push({ wait: 600, run: () => {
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
    return `00-siege-open-${S.walls && S.walls.stuff ? String(S.walls.stuff).split(' ')[0] : 'wall'}`;
  } });
  // A. the direct fling on the live renderer
  steps.push({ wait: 500, run: () => {
    if (status !== 'open') return `MISSING-A-${status}`;
    const near = (S.attacker === 'left' ? bf.left : bf.right).filter((u) => u && u.men > 20 && !u._sideIn);
    const u = near.sort((a, b) => b.men - a.men)[0];
    if (!u) return 'MISSING-A-noattacker';
    const colossus = { i: 99, ax: u.ax, az: u.az + (S.s) * 2.5, fig: { name: 'the Un-Colossus', id: 'uncolossus' } };   // standing on the wall side of the column
    g.cut3d.paused = true;                           // hold the field so the flight is what the still shows
    const cam = g.cut3d.cam; if (cam) { cam.x = u.ax; cam.z = u.az - S.s * 9; cam.zoom = Math.max(cam.zoom || 1, 1.8); }   // close on the column
    const t0 = bf.tacticalTime || 0;
    const n = BFX.flingMarks(bf, u, 14, colossus, BF.killMarks);
    bf.tacticalTime = t0 + 0.5;                      // half a second into the flight
    return `${n ? '' : 'BLANK-'}01-toss-direct-${n}airborne-of14-${bf.tossed ? bf.tossed.filter((p) => p.gore).length : 0}gore-men${u.men}`;
  } });
  steps.push({ wait: 200, run: () => {
    if (!bf) return 'MISSING-A2';
    bf.tacticalTime = (bf.tacticalTime || 0) + 0.6;   // 1.1 s in: the tumble near apogee, the first landings' dust
    return `02-toss-direct-t1_1-${bf.tossed ? bf.tossed.filter((p) => !p.landed).length : 0}aloft`;
  } });
  // B. a real Un-Colossus in the attacking line, the field running
  steps.push({ wait: 300, run: () => {
    if (status !== 'open') return `MISSING-B-${status}`;
    const atk = S.attacker === 'left' ? bf.left : bf.right, def = S.defender === 'left' ? bf.left : bf.right;
    const proto = atk.find((u) => u && u.men > 0);
    const target = def.filter((u) => u && u.men > 20).sort((a, b) => b.men - a.men)[0];
    if (!proto || !target) return 'MISSING-B-units';
    const beast = Object.assign({}, proto, {
      i: 97, fig: { name: 'the Un-Colossus', id: 'uncolossus', form: 0 }, species: '', men0: 1, men: 1, marks0: 1, marks: 1, files: 1,
      ax: target.ax, az: target.az - S.s * 1.2, vx: target.ax, vz: target.az - S.s * 1.2, _sideIn: true, order: 'charge', inCombat: false, broken: false, withdrawn: false, reserve: false,
    });
    delete beast._sprite; delete beast.shootAt;
    atk.push(beast); bf.units.push(beast);
    bf.tossed = []; g.cut3d.paused = false;
    return '03-colossus-planted';
  } });
  steps.push({ wait: 3200, run: () => `04-colossus-melee-${bf && bf.tossed ? bf.tossed.length : 0}tossed-${bf && bf.tossed ? bf.tossed.filter((p) => !p.landed).length : 0}aloft-ledger${S && S.ledger && S.ledger.beast ? Object.keys(S.ledger.beast).length : 0}` });
  steps.push({ wait: 1500, run: () => `05-colossus-melee-after-${bf && bf.tossed ? bf.tossed.length : 0}tossed-${bf ? bf.corpses.length : 0}corpses` });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
