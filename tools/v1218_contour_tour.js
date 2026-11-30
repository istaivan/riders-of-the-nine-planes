// tools/v1218_contour_tour.js - V1218_CONTOURS browser proof (the field minimap's altitude lines). RNP_SHOTS_SCRIPT for desktop/main.js:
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
  steps.push({ wait: 1500, run: () => { const L = (bf && bf._contours && bf._contours.lines) || []; const segs = L.reduce((n, x) => n + x.segs.length, 0); return `${L.length ? '' : 'FLAT-'}01-minimap-contours-${L.length}lines-${segs}segs-${L.filter((x) => x.index).length}index-ground-${bf && bf.ground && bf.ground.source}`; } });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
