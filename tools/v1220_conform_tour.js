// tools/v1220_conform_tour.js - V1220_CONFORM browser proof (THE FORT THAT HUGS THE HILL): the 12.18 contour tour's real siege, with
// the step names carrying what the fort did to take its ground (siege.conform: class, seat, hug, cliffs, ditch). Run from the game root:
//   RNP_SHOTS=_out/v1220/tour RNP_SHOTS_SCRIPT=tools/v1220_conform_tour.js node node_modules/electron/cli.js . --mute-audio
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
  const CONTOURS = await import('./src/contours.js');
  const steps = [];
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const openBeside = () => { const m = g.march; for (const [d, [dx, dy]] of Object.entries(DIRV)) { const x = m.x + dx, y = m.y + dy; if (g.rideCost(x, y) == null) continue; if ((m.objects || []).some((o) => o && !o.gone && o.x === x && o.y === y)) continue; if (g.marchFolkAt && g.marchFolkAt(x, y)) continue; return { d, x, y }; } return null; };
  let bf = null, S = null, status = 'unopened'; const cum = () => ({ tag: 'x' });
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
  steps.push({ wait: 1500, run: () => {   // V1220_CONFORM - the minimap: the wall laid along the contour lines it took
    const L = (bf && bf._contours && bf._contours.lines) || []; const c = S && S.conform;
    const tag = c ? `${c.cls}-seat${c.ox}_${c.oz}-${c.hug ? 'hug' : 'nohug'}-cliffs${c.cliffs}${c.ditch ? '-ditch' : ''}` : `UNCONFORMED-${S && S.kind ? S.kind.id : 'nokind'}`;
    return `01-minimap-${tag}-${L.length}lines`;
  } });
  steps.push({ wait: 1500, run: () => {   // the field itself: the camera over the wall
    try { const cam = g.cut3d && g.cut3d.cam; if (cam && S) { cam.x = S.gate.x; cam.z = S.z - S.s * 26; cam.pitch = 0.62; cam.zoom = 1; } } catch (_) { /* the default view */ }
    return `02-field-${S && S.conform ? S.conform.cls : 'unconformed'}-${S && S.kind ? S.kind.id : 'nokind'}`;
  } });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
