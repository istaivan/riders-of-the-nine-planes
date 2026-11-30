// tools/v1224_steep_tour.js - V1224_STEEP proof stills (Douglas: "the users never seen you do really steep stuff"; "as steep as the most
// radical slope possible in the level editor OF, medieval 1"). An OPEN field (not a siege - a fortified scene keeps 12.23's ground) raised
// on a LOWLAND square of the real March whose 5x5 overland neighbourhood holds the most mountains; the camera turned to the high ground.
// Run from the game root:
//   RNP_SHOTS=_out/v1224/steep RNP_SHOTS_SCRIPT=tools/v1224_steep_tour.js node node_modules/electron/cli.js . --mute-audio
window.__shotsReady = (async () => {
  const g = window.__game;
  const { MOUNTS, PLANES } = await import('./src/data.js');
  const { regionsOf } = await import('./src/reach.js');
  const { claimParcel } = await import('./src/ascent.js');
  const STEEP = await import('./src/steepground.js');
  const steps = [];
  let bf = null, best = null, peak = null;
  const aim = (pitch, back, turn) => {   // stand `back` units short of the field's highest ground, looking at it
    const cam = g.cut3d.cam;
    cam.x = peak.x * 0.2; cam.z = peak.z - back;
    cam.heading = Math.atan2(peak.x - cam.x, peak.z - cam.z) + (turn || 0); cam.pitch = pitch; cam.zoom = 1;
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
    for (let y = 3; y < m.h - 3; y++) for (let x = 3; x < m.w - 3; x++) {
      const t = m.tiles[y][x]; if (t !== 'plains' && t !== 'scrub') continue;
      let mts = 0, hills = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const q = m.tiles[y + dy] && m.tiles[y + dy][x + dx]; if (q === 'mountain') mts++; if (q === 'hills') hills++; }
      const score = mts * 3 + hills;
      if (mts >= 2 && (!best || score > best.score)) best = { x, y, score, mts, hills, t };
    }
    if (!best) return '00-MISSING-nomountains';
    m.x = best.x; m.y = best.y;
    const scene = { kind: 'host', scale: 'host', nameA: 'The Rider', nameB: 'The Foe',
      left: [{ men: 900, name: 'foot', job: 'foot' }, { men: 600, name: 'archers', job: 'archer' }, { men: 300, name: 'lancers', job: 'lancer', kind: 1 }, { men: 6000, name: 'levy', job: 'levy', kind: 4 }],
      right: [{ men: 900, name: 'foot', job: 'foot' }, { men: 700, name: 'archers', job: 'archer' }, { men: 400, name: 'lancers', job: 'lancer', kind: 1 }, { men: 5000, name: 'levy', job: 'levy', kind: 4 }] };
    g.enterCombatView(scene);
    if (!g.cut3d || !g.cut3d.bf) return `00-MISSING-field-${g.state}`;
    bf = g.cut3d.bf;
    return `00-open-on-${best.t}-mts${best.mts}-hills${best.hills}-steep${bf.ground.steep ? 1 : 0}`;
  } });
  steps.push({ wait: 1800, run: () => {
    if (!bf) return '01-NOFIELD';
    let lo = Infinity, hi = -Infinity;
    for (let x = -24; x <= 24; x += 1) for (let z = -30; z <= 30; z += 1) { const h = STEEP.fieldHeight(bf, x, z); if (h < lo) lo = h; if (h > hi) { hi = h; peak = { x, z }; } }
    const st = STEEP.steepestGrade(bf.ground, bf.g.relief);
    g.cut3d.paused = true;
    aim(0.3, 34, 0);
    return `01-range${(hi - lo).toFixed(1)}-men${((hi - lo) / bf.g.manH).toFixed(1)}-steepest${st.degrees.toFixed(0)}deg`;
  } });
  steps.push({ wait: 1500, run: () => { aim(0.16, 26, 0.5); return '02-low-eye-along-the-face'; } });
  steps.push({ wait: 1500, run: () => { const cam = g.cut3d.cam; cam.x = 0; cam.z = -28; cam.heading = 0; cam.pitch = 0.42; return '03-the-deploy-view'; } });
  steps.push({ wait: 1500, run: () => { const cam = g.cut3d.cam; cam.x = peak.x; cam.z = peak.z; cam.heading = Math.atan2(-peak.x, -peak.z); cam.pitch = 0.5; return '04-from-the-height-looking-down'; } });
  steps.push({ wait: 1200, run: () => {   // the mesh as painted for that view: how many corners had no projection, and the eye's height over its ground
    const M = bf._reliefMesh, cam = g.cut3d.cam; if (!M) return '05-NOMESH';
    let nulls = 0, all = 0, rowsWithNull = 0; for (const row of M.V) { let any = 0; for (const v of row) { all++; if (!v.p) { nulls++; any = 1; } } rowsWithNull += any; }
    { const mid = (row) => row[row.length >> 1]; const txt = [4, 10, 16, 24, 34, 44].map((i) => { const v = mid(M.V[i]); return `r${i}dz${M.V[i].dz.toFixed(0)}y${v.y.toFixed(0)}py${v.p ? Math.round(v.p.py) : 'N'}`; }).join('-'); return `05-rows-${txt}-H${Math.round(g.vh || 0)}`; }
    let first = null, firstRow = -1; M.V.forEach((row, i) => row.forEach((v, j) => { if (!v.p && !first) { first = v; firstRow = i + '_' + j; } }));
    if (first) return `05-null-at-row${firstRow}-x${first.x.toFixed(1)}-z${first.z.toFixed(1)}-y${first.y.toFixed(1)}-camx${cam.x.toFixed(1)}-camz${cam.z.toFixed(1)}-eye${cam.h.toFixed(1)}-head${cam.heading.toFixed(2)}-rowdz${M.V[+firstRow.split('_')[0]].dz.toFixed(1)}-span${M.V[+firstRow.split('_')[0]].span.toFixed(0)}`;
    return `05-mesh-corners${all}-null${nulls}-rows${rowsWithNull}-eye${cam.h.toFixed(1)}-ground${STEEP.fieldHeight(bf, cam.x, cam.z).toFixed(1)}-pitch${cam.pitch.toFixed(2)}`;
  } });
  window.__shotSteps = steps;
  return steps.length;
})();
window.__shotsReady
