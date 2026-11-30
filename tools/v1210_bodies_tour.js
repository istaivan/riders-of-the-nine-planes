// tools/v1210_bodies_tour.js - V1209_ARC_SCENES browser proof. A scene script for desktop/main.js's RNP_SHOTS_SCRIPT:
//   set RNP_SHOTS=_out\v1209\tour && set RNP_SHOTS_SCRIPT=tools\v1210_bodies_tour.js && node node_modules\electron\cli.js . --mute-audio
// Photographs every arc action on three mount classes, and the Unmaking death at each of its five phases, on the real
// renderer (the March branch, where the arcs happen). The still's name carries its status: a scene that drew fewer than
// 40 primitives on the counting ctx is named BLANK-...; a scene the game refused to raise is named MISSING-....
window.__shotsReady = (async () => {
  const g = window.__game;
  const { MOUNTS, PLANES } = await import('./src/data.js');
  const ARC = await import('./src/arcscenes.js');
  const { regionsOf } = await import('./src/reach.js');
  const classIds = { drake: 'wardrake', beast: 'direwolf', eldritch: 'nightmare' };
  const steps = [];
  const now = () => (performance && performance.now ? performance.now() : Date.now());
  let booted = null;
  const boot = (mountId) => {
    if (booted === mountId) return;
    const m = MOUNTS.find((x) => x.id === mountId) || MOUNTS[0];
    g.newRun(m, { seed: 1209 });
    let n = 0; while (g.state === 'booting' && n++ < 600) g.tickBoot();
    g.closeAllModals && g.closeAllModals(); g.cutscene = null; g.movesMade = 600;
    const R = regionsOf(g.reach, 'reach');
    g.regionId = R[0].id; g.march = null; g.enterMarch(true); g.state = 'march';
    booted = mountId;
  };
  const count = () => {
    if (!g.cutscene || g.cutscene.beat !== 'arc') return -1;
    const ctx = ARC.countingCtx(g.ctx); const saved = g.ctx; g.ctx = ctx;
    try { g.drawCutscene(); } finally { g.ctx = saved; }
    return ctx.__counts.total;
  };
  const kinds = ['wronged', 'rival', 'engineer'];
  for (const [cls, mountId] of Object.entries(classIds)) {
    for (const action of ARC.ACTIONS) {
      if (action !== 'the-flight' && action !== 'the-greenwood') continue;
      steps.push({ wait: 2600, run: () => {
        boot(mountId); g.cutscene = null; g.arcShown = {}; g.state = 'march';
        const extra = { serial: `tour-${cls}` };
        if (action === 'the-accuser') { extra.kind = kinds[Object.keys(classIds).indexOf(cls) % 3]; extra.foe = 'House Harness'; }
        if (action === 'the-flight') extra.night = true;
        const spec = g.showArcScene(action, extra);
        if (!spec) return `MISSING-${action}-${cls}`;
        g.cutscene.at = now() - 2400;   // 2.4 s in: the body has had frames to load and render
        const n = count();
        return `${n < 40 ? 'BLANK-' : ''}${action}-${cls}-${spec.retinue.length}co-${spec.env.plane}-${n}p`;
      } });
    }
  }
  steps.push({ run: () => { g.cutscene = null; return 'march-after'; } });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
