// tools/v1225_fort_tour.js - V1225_FORT_ON_SLOPE stills: a real siege on the steep ground beside mountains (from tools/v1223_steep_tour.js) (Douglas: "the users never seen you do really steep stuff"; the
// overland's terrain around the square commands the battle's heights). A real siege opened on a LOWLAND square whose 5x5 overland
// neighbourhood holds MOUNTAINS, the camera turned toward the field's highest ground. Run from the game root:
//   RNP_SHOTS=_out/v1225/fort RNP_SHOTS_SCRIPT=tools/v1225_fort_tour.js node node_modules/electron/cli.js . --mute-audio
window.__shotsReady = (async () => {
  const g = window.__game;
  const { MOUNTS, PLANES } = await import('./src/data.js');
  const WRIGHTS = await import('./src/wrights.js');
  const { regionsOf } = await import('./src/reach.js');
  const { claimParcel } = await import('./src/ascent.js');
  const steps = [];
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const openBeside = () => { const m = g.march; for (const [d, [dx, dy]] of Object.entries(DIRV)) { const x = m.x + dx, y = m.y + dy; if (g.rideCost(x, y) == null) continue; if ((m.objects || []).some((o) => o && !o.gone && o.x === x && o.y === y)) continue; if (g.marchFolkAt && g.marchFolkAt(x, y)) continue; return { d, x, y }; } return null; };
  let bf = null, S = null, best = null;
  steps.push({ wait: 900, run: () => {
    g.newRun(MOUNTS.find((m) => m.id === 'courser') || MOUNTS[0], { seed: 11510 });
    let k = 0; while (g.state === 'booting' && k++ < 600) g.tickBoot();
    g.closeAllModals && g.closeAllModals(); g.cutscene = null;
    claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
    g.greatGame.seatPlayer(g.ascent); g.ascent.rung = 3; g.movesMade = 600;
    for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
    g.state = 'march';
    const m = g.march;
    for (let y = 3; y < m.h - 3; y++) for (let x = 3; x < m.w - 3; x++) {   // a lowland square with mountains in its 5x5 overland neighbourhood
      const t = m.tiles[y][x]; if (t !== 'plains' && t !== 'scrub' && t !== 'forest') continue;
      let mts = 0, hills = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const q = m.tiles[y + dy] && m.tiles[y + dy][x + dx]; if (q === 'mountain') mts++; if (q === 'hills') hills++; }
      const score = mts * 3 + hills;
      if (mts >= 2 && (!best || score > best.score) && !(m.objects || []).some((o) => o && !o.gone && Math.abs(o.x - x) + Math.abs(o.y - y) < 2)) best = { x, y, score, mts, hills, t };
    }
    if (!best) return '00-MISSING-nomountains';
    m.x = best.x; m.y = best.y;
    const spot = openBeside();
    const lord = g.greatGame.lords.filter((l) => l && !l.isPlayer)[0];
    if (!spot || !lord) return '00-MISSING-nospot';
    m.works = m.works || {};
    m.works[WRIGHTS.keyOf(spot.x, spot.y)] = { imp: null, stage: 0, seasons: 0, road: 0, fort: 2, by: lord.id };
    m.move = 99;
    g.marchMove(spot.d); g.marchMove(spot.d);
    S = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege;
    if (g.state !== 'combat-view' || !S) return `00-MISSING-siege-${g.state}`;
    g.beginGreatField();
    bf = g.cut3d.bf;
    return `00-open-on-${best.t}-mts${best.mts}-hills${best.hills}`;
  } });
  steps.push({ wait: 1800, run: () => {
    const c3 = g.cut3d; if (!c3 || !bf) return '01-NOFIELD';
    let lo = Infinity, hi = -Infinity, hx = 0, hz = 0;
    for (let x = -40; x <= 40; x += 2) for (let z = -40; z <= 60; z += 2) { const h = bf.ground.at(x, z).h * ((bf.g && bf.g.relief) || 1); if (h < lo) lo = h; if (h > hi) { hi = h; hx = x; hz = z; } }
    c3.paused = true;
    if (c3.cam) { c3.cam.x = hx * 0.3; c3.cam.z = hz - 36; c3.cam.heading = Math.atan2(hx - c3.cam.x, hz - c3.cam.z); c3.cam.pitch = 0.3; c3.cam.zoom = 1; }
    const P = S.platform; if (c3.cam && P) { c3.cam.x = P.x - 6; c3.cam.z = P.z - S.s * (P.halfZ + 30); c3.cam.heading = S.s > 0 ? 0.15 : Math.PI + 0.15; c3.cam.pitch = 0.36; }
    return `01-fort-platform${P ? P.level.toFixed(1) : 'NONE'}-relief${(hi - lo).toFixed(1)}-steep${bf.ground.steep ? 1 : 0}`;
  } });
  steps.push({ wait: 1500, run: () => { const c3 = g.cut3d, P = S.platform; if (c3 && c3.cam && P) { c3.cam.x = P.x + P.halfX + 16; c3.cam.z = P.z - S.s * 6; c3.cam.heading = -Math.PI / 2 + (S.s > 0 ? 0.3 : -0.3); c3.cam.pitch = 0.3; } return '02-fort-from-the-flank'; } });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
