// tools/v1221_mounts_tour.js - V1221_FIELD_MOUNTS browser proof (Aura's 3D mounts off the 80 panes, on the Great Field). Run from the game root:
//   RNP_SHOTS=_out/v1221/tour RNP_SHOTS_SCRIPT=tools/v1221_mounts_tour.js node node_modules/electron/cli.js . --mute-audio
// Opens the 12.20 tour's real siege, makes two attacking companies horse (one the rider's OWN wing, on a pane mount), pauses the field,
// puts the camera on them, and shoots three of the 80 (the behemoth on the beast kit, the roc on the winged, the salamander on the
// drake, each tinted from its pane) and the unicorn on its own body (a Rosebud bust, untinted, its horn). Names carry the CUMULATIVE count of 3D mounted men drawn (g._mounts3d).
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
  const ride = (mountId) => {
    const { MOUNTS } = window.__riderData || {};
    return mountId;
  };
  const seat = async (mountId) => {
    const D = await import('./src/data.js');
    const mt = D.MOUNTS.find((x) => x.id === mountId);
    if (mt) g.mount = mt;
    const L = (bf && bf.left) || [];
    const take = L.filter((u) => u && u.men > 0).slice(0, 2);
    take.forEach((u, n) => {
      u.fig = Object.assign({}, u.fig || {}, { kind: 1, job: 'horse', name: 'horse' });
      u.isCommander = n === 0; u._sprite = null; u._fm = null;
      u.order = 'hold';
      u.ax = 15 + n * 6; u.vx = u.ax; u.az = -24; u.vz = u.az;   // open ground beside the engines, in clear view
    });
    const c3 = g.cut3d; if (c3) { c3.paused = true; if (c3.cam) { c3.cam.x = 18; c3.cam.z = -36; c3.cam.heading = 0; c3.cam.pitch = 0.38; c3.cam.zoom = 1; } }
    return take.length;
  };
  for (const [k, id] of [[1, 'behemoth'], [2, 'roc'], [3, 'salamander'], [4, 'unicorn']]) {   // three of the 80 panes (beast, winged, drake kits), then a Rosebud bust on its own body
    steps.push({ wait: 2200, run: async () => { const n = await seat(id); return `0${k}-${id}-horse${n}-cum3d-${g._mounts3d | 0}`; } });
  }
  steps.push({ wait: 600, run: async () => { const FM = await import('./src/fieldmounts.js'); const lv = Object.entries(FM.stats.liveries).map(([a, b]) => `${a}=${b}`).join('_').replace(/[^#a-z0-9=_(),. -]/gi, '').replace(/[ (),.]/g, ''); return `05-totals-cum3d-${g._mounts3d | 0}-liveries-${lv}`.slice(0, 180); } });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
