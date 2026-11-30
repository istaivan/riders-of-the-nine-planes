// tools/v1223_mass_tour.js - V1223_MASS + V1223_WOUNDS browser proof: THE MASS on the Great Field. Run from the game root:
//   RNP_SHOTS=_out/v1223/tour RNP_SHOTS_SCRIPT=tools/v1223_mass_tour.js node node_modules/electron/cli.js . --mute-audio
// Opens the 12.20 tour's real siege, makes one attacking company a LEVY of 250,000 (a mass), pauses, puts the camera on it: whole;
// thinned to 55 % (its last card thinned, one figure bloody, the fallen and the smoke) beside a foot company that bleeds by its share;
// then an Essence fireball lands on it (the fractal crater). Names carry the cumulative cards drawn and the atlas state.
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
  let L = null, F = null;
  const frame = () => { const c3 = g.cut3d; if (c3) { c3.paused = true; if (c3.cam && L) { c3.cam.x = L.ax; c3.cam.z = L.az - 12; c3.cam.heading = 0; c3.cam.pitch = 0.42; c3.cam.zoom = 1; } } };
  steps.push({ wait: 2500, run: async () => {
    const MASS = await import('./src/mass.js');
    const left = (bf && bf.left) || [];
    L = left.find((u) => u && u.men > 0); F = left.find((u) => u && u !== L && u.men > 0);
    if (!L) return '01-NOLEVY';
    L.fig = Object.assign({}, L.fig || {}, { kind: 4, job: 'levy', name: 'levy' }); L.men0 = 250000; L.men = 250000; L._sprite = null; L.order = 'hold';
    L.ax = 4; L.vx = 4; L.az = -22; L.vz = -22;
    if (F) { F.ax = 13; F.vx = 13; F.az = -22; F.vz = -22; F.order = 'hold'; }
    MASS.loadAtlas(); frame();
    return `01-mass-whole-ready${MASS.ready() ? 1 : 0}-cards${MASS.stats.cards}`;
  } });
  steps.push({ wait: 2500, run: async () => {
    const MASS = await import('./src/mass.js');
    if (L) { L.men = Math.round(L.men0 * 0.55); L.marks = Math.max(1, Math.ceil(L.marks0 * L.men / L.men0)); const f = MASS.figuresOf(L, L.marks - 1); if (F) { F.men = Math.round(F.men0 * 0.93); F.marks = Math.max(1, Math.ceil(F.marks0 * F.men / F.men0)); } frame(); return `02-mass-55pc-marks${L.marks}of${L.marks0}-last${f.standing}fig-bloody${f.bloody ? 1 : 0}-perfig${Math.round(MASS.menPerFigure(L))}-cards${MASS.stats.cards}-builds${MASS.stats.builds}`; }
    return '02-NOLEVY';
  } });
  steps.push({ wait: 2500, run: async () => {
    const MASS = await import('./src/mass.js');
    if (L && bf) { const now = bf.tacticalTime || 0; (bf.spellMarks || (bf.spellMarks = [])).push({ side: 'right', arcana: 'ember', shape: 'burst', ink: '#ff7a2a', glyph: '*', frac: 0, x: L.ax + 0.4, z: L.az, x0: L.ax, z0: L.az + 20, radius: 3.2, born: now - 1, land: now - 0.5, life: 30, applied: true }); }
    frame(); return `03-mass-crater-craters${MASS.stats.craters}-cards${MASS.stats.cards}`;
  } });
  steps.push({ wait: 600, run: async () => { const MASS = await import('./src/mass.js'); return `04-totals-cards${MASS.stats.cards}-builds${MASS.stats.builds}-hits${MASS.stats.hits}-craters${MASS.stats.craters}`; } });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
