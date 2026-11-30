// Shot list for the v11.82 Windows unpack. Injected by desktop/main.js
// when RNP_SHOTS_SCRIPT points here. Returns the step count.
(async () => {
  const g = window.__game;
  if (!g || String(g.version) !== '11.82') {
    throw new Error('expected game 11.82, saw ' + (g && g.version));
  }
  const { audio } = await import('./src/audio.js');
  audio.muted = true;
  try { if (audio.master) audio.master.gain.value = 0; } catch (e) { /* silent */ }
  try { if (audio.music && audio.music.pause) audio.music.pause(); } catch (e) { /* silent */ }

  const { MOUNTS, PLANES } = await import('./src/data.js');
  const { SPLASH_DECK } = await import('./src/screens.js');
  const { fieldScene } = await import('./src/cutaway.js');
  const { pageantMark } = await import('./src/coronation.js');

  const mount = MOUNTS.find((m) => m.id === 'nightmare') || MOUNTS[0];
  g.newRun(mount, { seed: 8840 });
  const t0 = Date.now();
  while (g.state === 'booting' && Date.now() - t0 < 25000) {
    await new Promise((r) => setTimeout(r, 40));
  }
  g.cutscene = null;
  g.covetScene = null;
  if (g.state === 'booting') throw new Error('boot did not finish');

  for (const d of [0, 1, 2, 5, 8]) {
    const p = PLANES[d];
    if (!p) continue;
    g.getImg(p.floorTile);
    g.getImg(p.wallTile);
  }
  await new Promise((r) => setTimeout(r, 900));

  function tidy() {
    try { if (g.state === 'combat-view' && g.combatLeave) g.combatLeave(); } catch (e) { /* leave */ }
    try { if (g.closeGreatField) g.closeGreatField(); } catch (e) { /* leave */ }
    g.cutscene = null;
    g.covetScene = null;
    g.kitOpen = false;
    g.bagOpen = false;
    g.honourOpen = false;
    g.dominionPage = null;
    g.cityOpen = null;
    g.naval = null;
    g.coronation = null;
    g.townApproach = null;
    g.marchMsgTtl = 0;
  }

  function splash(id) {
    tidy();
    const i = SPLASH_DECK.indexOf(id);
    g.splashIdx = i < 0 ? 0 : i;
    g.state = i < 0 ? 'title' : 'splash';
    return 'attract-' + id;
  }

  function ride(depth) {
    tidy();
    g.thoroughfare = null;
    g.depth = depth;
    g.zoom = 1.65;
    g.state = 'play';
    g._surveyPlane();
    g._populatePlane();
    const tiles = g.world && g.world.tiles;
    const foes = (g.enemies || []).filter((e) => e && !e.benign && tiles && tiles[e.y] && tiles[e.y][e.x] === 0);
    let placed = false;
    for (const foe of foes) {
      for (const [dx, dy] of [[-5, 1], [5, -1], [0, -5], [-4, 4], [4, 3]]) {
        const x = foe.x + dx;
        const y = foe.y + dy;
        if (tiles[y] && tiles[y][x] === 0) {
          g.player.x = x;
          g.player.y = y;
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    if (!placed && g.world && g.world.floors && g.world.floors.length) {
      const spot = g.world.floors[(g.world.floors.length * 0.37) | 0];
      g.player.x = spot[0];
      g.player.y = spot[1];
    }
    g.player.momentum = 1;
    if (g.bringCompanyTo) g.bringCompanyTo([g.player.x, g.player.y]);
    g.cam.x = g.player.x;
    g.cam.y = g.player.y;
    g.achToast = null;
    g.floats = [];
    g.flash = 0;
    g.planeBanner = 2.6;
    const id = (g.planeDef && g.planeDef.id) || ('d' + depth);
    return 'ride-' + id;
  }

  function showMarch() {
    tidy();
    if (!g.march) g.enterMarch(true);
    else { g.state = 'march'; }
    const m = g.march;
    if (m && m.seen) {
      for (let y = 0; y < m.h; y++) {
        for (let x = 0; x < m.w; x++) if (m.seen[y]) m.seen[y][x] = 1;
      }
    }
    g.marchMsgTtl = 0;
    return 'the-march';
  }

  const steps = [];
  steps.push({ wait: 700, run: () => { tidy(); g.state = 'title'; return 'title-menagerie'; } });
  steps.push({ wait: 600, run: () => splash('menagerie') });
  steps.push({ wait: 700, run: () => splash('politics') });
  steps.push({ wait: 900, run: () => ride(0) });
  steps.push({ wait: 900, run: () => ride(1) });
  steps.push({ wait: 900, run: () => ride(2) });
  steps.push({ wait: 900, run: () => ride(5) });
  steps.push({ wait: 900, run: () => ride(8) });
  steps.push({ wait: 800, run: () => showMarch() });
  steps.push({
    wait: 900,
    run: () => {
      showMarch();
      const m = g.march;
      const city = (m && m.objects || []).find((o) => o && (o.kind === 'city' || o.kind === 'town' || o.kind === 'capital'));
      if (!city) return 'town-none';
      const ok = g.enterTown(city, { x: city.x, y: city.y });
      return ok === false ? 'town-refused' : 'a-town';
    },
  });
  steps.push({
    wait: 1600,
    run: () => {
      tidy();
      const tiles = [];
      const glyphs = ['#', 'V', '%', 'T', 'i', '@'];
      const left = ['the spears', 'the lance', 'the horse', 'the bows', 'the siege', 'the household'];
      const right = ['their line', 'their horse', 'their wings', 'their bows', 'their rams', 'their reserve'];
      left.forEach((name, i) => tiles.push({ side: 'attacker', glyph: glyphs[i], name, broken: false, kind: i, form: i === 1 ? 2 : 0, strength: 9, men: 1080 }));
      right.forEach((name, i) => tiles.push({ side: 'defender', glyph: glyphs[i], name, broken: false, kind: i, form: 0, strength: 9, men: 1080 }));
      const scene = fieldScene({ tiles }, 'House of the Road', 'the sitting house');
      scene.arcana = 'ember';
      g.enterCombatView(scene);
      if (g.beginGreatField) g.beginGreatField();
      const cam = g.cut3d && g.cut3d.cam;
      if (cam) { cam.zoom = 1.9; cam.pitch = 0.82; cam.z += 16; }
      if (g.cut3d) g.cut3d.offer = null;
      return 'the-field';
    },
  });
  steps.push({
    wait: 900,
    run: () => {
      tidy();
      g.wonders = g.wonders || [];
      if (!g.alephStands()) g.wonders.push({ done: true, effect: 'aleph', holder: 'you', name: 'the Aleph' });
      g.atlasFrom = 'march';
      g.atlasScale = 'aleph';
      g.alephClassic = false;
      g.alephZoom = 1.15;
      g.alephFocus = null;
      const st = g.alephViewState();
      st.yaw = 0.7;
      st.pitch = 0.95;
      g.state = 'atlas';
      return 'the-aleph';
    },
  });
  steps.push({
    wait: 900,
    run: () => {
      tidy();
      g.atlasFrom = 'march';
      g.atlasScale = 'speculum';
      g.alephSpecRealm = 'fire';
      g.alephZoom = 2.6;
      g.alephFocus = 0;
      const st = g.alephViewState();
      st.yaw = 0.5;
      st.pitch = 0.85;
      g.state = 'atlas';
      return 'ember-speculum';
    },
  });
  steps.push({
    wait: 700,
    run: () => {
      tidy();
      g.beginCoronation({ by: 'unopposed', margin: 6 });
      if (g.coronation) g.coronation.t = pageantMark('coronation', 'ladder');
      return 'the-coronation';
    },
  });

  window.__shotSteps = steps;
  return steps.length;
})()
