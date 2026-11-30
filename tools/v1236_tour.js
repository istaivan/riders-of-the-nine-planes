// tools/v1236_tour.js - 12.36 stills, to LOOK at: THE CHASM (its opening flight round the far tower, the span), THE MOAT RING by water
// (a composite capital), THE TERRACES against a mountain (a composite on the slope, the mountain end abutted). Run from the game root:
//   RNP_SHOTS=_out/claude-v1236/shots RNP_SHOTS_SCRIPT=tools/v1236_tour.js node node_modules/electron/cli.js . --mute-audio
// Lessons kept (rider-shots-tour-lessons): the field unpaused (paused=false, auto=false) so the view lives; waits long enough for a frame.
window.__shotsReady = (async () => {
  const g = window.__game;
  const { MOUNTS, PLANES } = await import('./src/data.js');
  const { regionsOf } = await import('./src/reach.js');
  const { claimParcel } = await import('./src/ascent.js');
  const FOOTC = await import('./src/fortcomposite.js');
  const FORT = await import('./src/fortcraft.js');
  const steps = [];
  const boot = () => {
    g.newRun(MOUNTS.find((m) => m.id === 'courser') || MOUNTS[0], { seed: 11510 });
    let k = 0; while (g.state === 'booting' && k++ < 600) g.tickBoot();
    g.closeAllModals && g.closeAllModals(); g.cutscene = null;
    claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
    g.greatGame.seatPlayer(g.ascent); g.ascent.rung = 3; g.movesMade = 600;
    for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
    g.state = 'march';
  };
  const live = () => { const c = g.cut3d; if (c) { c.paused = false; c.auto = false; } return c; };
  const leave = () => { try { g.closeGreatField && g.closeGreatField(); } catch (_) { /* */ } g.cut = null; g.cut3d = null; g.state = 'march'; };

  // THE CHASM: a road between two mountains, met by a band of brigands
  steps.push({ wait: 700, run: () => {
    boot();
    const m = g.march, x = Math.floor(m.w / 2), y = Math.floor(m.h / 2);
    m.x = x; m.y = y;
    for (let dx = -2; dx <= 2; dx++) { m.tiles[y][x + dx] = 'road'; m.tiles[y - 1][x + dx] = 'mountain'; m.tiles[y + 1][x + dx] = 'mountain'; }
    const ch = g.chasmAt(m, x, y);
    if (!ch) return 'MISSING-nochasm';
    if (!g.openRiverBattle({ lord: null, name: 'the bandits', strength: 4, riderCrosses: true, at: { x, y }, chasm: ch })) return 'MISSING-noopen';
    g.beginGreatField && g.beginGreatField();
    const c = live();
    if (c && c.intro) c.intro.t0 = performance.now();
    return `chasm-open-${c && c.bf && c.bf.river ? c.bf.river.spanId : 'none'}`;
  } });
  steps.push({ wait: 1500, run: () => { live(); return 'chasm-flight-early'; } });
  steps.push({ wait: 2200, run: () => { live(); return 'chasm-flight-mid'; } });
  steps.push({ wait: 4000, run: () => { live(); return 'chasm-flight-done'; } });
  steps.push({ wait: 1400, run: () => {
    const c = live(); const r = c && c.bf && c.bf.river; if (!r) return 'MISSING-river';
    if (c.intro) g.endFlight(c);
    c.cam.x = r.bridge + 14; c.cam.z = r.z - 14; c.cam.heading = -0.78; c.cam.pitch = 0.72; c.cam.zoom = 1.0;
    return `chasm-span-${r.spanId}-from-the-side`;
  } });

  // THE MOAT RING: a composite capital (wasserburg), water near its square
  steps.push({ wait: 1800, run: () => {
    leave();
    const m = g.march;
    let best = null;
    for (let y = 4; y < m.h - 4 && !best; y++) for (let x = 4; x < m.w - 4 && !best; x++) {
      const t = m.tiles[y][x]; if (t !== 'plains' && t !== 'scrub') continue;
      let w = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((m.tiles[y + dy] || [])[x + dx] === 'water') w++;
      if (w >= 2 && w <= 9) best = { x, y };
    }
    best = { x: Math.floor(m.w / 2) + 6, y: Math.floor(m.h / 2) + 6 };   // the ground forced: plains, and a river two squares to the south
    for (let dy = -3; dy <= 3; dy++) for (let dx = -4; dx <= 4; dx++) m.tiles[best.y + dy][best.x + dx] = 'plains';
    for (let dx = -4; dx <= 4; dx++) m.tiles[best.y + 2][best.x + dx] = 'water';
    m.x = best.x; m.y = best.y;
    const lord = g.greatGame.lords.filter((l) => l && !l.isPlayer)[0];
    g.compositeForSite = () => FOOTC.planFor({ capital: true, stage: 4, seed: 'tour' });
    if (!g.openSiege({ attackerIsYou: true, lord, level: 3, at: { x: best.x, y: best.y }, name: 'the water capital', kind: FORT.byId('wasserburg') })) return 'MISSING-siege';
    g.beginGreatField && g.beginGreatField();
    const c = live(), S = c.bf.siege, R = S.moat && S.moat.ring;
    c.cam.x = 0; c.cam.z = -34; c.cam.heading = 0; c.cam.pitch = 1.05; c.cam.zoom = 0.62;
    return `moat-ring-${R ? `wet${R.wetReaches}of${R.reaches}-leat${R.leat}-spill${R.spill}-joined${R.merged}` : 'none'}`;
  } });
  steps.push({ wait: 1400, run: () => { const c = live(); if (!c) return 'MISSING'; c.cam.x = 30; c.cam.z = 4; c.cam.heading = -Math.PI / 2 - 0.25; c.cam.pitch = 0.75; c.cam.zoom = 0.75; return 'moat-ring-along-the-flank'; } });

  // THE TERRACES: a composite on a slope with mountains in its neighbourhood
  steps.push({ wait: 2000, run: () => {
    leave();
    const m = g.march;
    let best = null;
    for (let y = 3; y < m.h - 3; y++) for (let x = 3; x < m.w - 3; x++) {
      const t = m.tiles[y][x]; if (t !== 'plains' && t !== 'scrub' && t !== 'forest' && t !== 'hills') continue;
      let mts = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((m.tiles[y + dy] || [])[x + dx] === 'mountain') mts++;
      if (mts >= 2 && (!best || mts > best.mts)) best = { x, y, mts };
    }
    best = { x: Math.floor(m.w / 2) - 6, y: Math.floor(m.h / 2) - 6 };   // the ground forced (as v1225/v1236's harness slope): hills, then a range to the east
    for (let dy = -3; dy <= 3; dy++) { for (let dx = -3; dx <= 0; dx++) m.tiles[best.y + dy][best.x + dx] = 'plains'; m.tiles[best.y + dy][best.x + 1] = 'hills'; m.tiles[best.y + dy][best.x + 2] = 'mountain'; m.tiles[best.y + dy][best.x + 3] = 'mountain'; }
    m.x = best.x; m.y = best.y;
    const lord = g.greatGame.lords.filter((l) => l && !l.isPlayer)[0];
    g.compositeForSite = () => FOOTC.planFor({ capital: true, stage: 4, seed: 'tour2' });
    if (!g.openSiege({ attackerIsYou: true, lord, level: 3, at: { x: best.x, y: best.y }, name: 'the hill capital', kind: FORT.byId('concentric') })) return 'MISSING-siege2';
    g.beginGreatField && g.beginGreatField();
    const c = live(), S = c.bf.siege, P = S.platform;
    if (P) { c.cam.x = P.x - 4; c.cam.z = P.z - S.s * (P.halfZ + 30); c.cam.heading = S.s > 0 ? 0.12 : Math.PI + 0.12; c.cam.pitch = 0.4; c.cam.zoom = 0.8; }
    return `terraces-${P && P.bands ? `${P.axis}-${P.bands.length}-abut${P.abutted}` : P ? 'one-platform' : 'flat'}`;
  } });
  steps.push({ wait: 1400, run: () => { const c = live(); const S = c && c.bf && c.bf.siege, P = S && S.platform; if (!P) return 'MISSING-p'; c.cam.x = P.x + P.halfX + 18; c.cam.z = P.z - S.s * 4; c.cam.heading = -Math.PI / 2 + (S.s > 0 ? 0.35 : -0.35); c.cam.pitch = 0.45; c.cam.zoom = 0.85; return 'terraces-from-the-flank'; } });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
