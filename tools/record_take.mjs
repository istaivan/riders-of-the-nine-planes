#!/usr/bin/env node
// tools/record_take.mjs — Riders of the Nine Planes (v12.50) Full 5-Minute (300.0 s) Playthrough Video
// & Combined Y8 / Game Jolt / itch.io Catty-Spec Store Art Recorder.
//
// FAR MORE EXTENSIVE than the old 62-second Steamworks trailer (`tools/steam_trailer.mjs`):
//   - Full 300.0 s (5 full minutes) across 15 curated partway-through progression waypoints (the seminal
//     waypoint-progression model enshrined in D:\DPS Playthrough Utility v0.15!).
//   - KEEPS THE BOTTOM MUSIC DISPLAY SYSTEM (`#music-hud`) 100% VISIBLE & SYNCED 1:1 to 9 distinct
//     Douglas P. Stoothoff tracks so viewers indirectly see track titles, catalogue serials, Roman
//     release numerals, remaster letters, and albums!
//   - Showcases v12.24–v12.50 flagships: posed 3D mounts, momentum-magic gallop & charge-casting,
//     v12.48 surveyor contours, exotic planes, Interplanar March & towns, retinue & Unexpected Friend
//     + Duskbreach, Total War 3D battles with v12.46–v12.47 Flying Dragons / tail strikes / 8-heading
//     chirality / v12.50 Caster Tactics lock-on reticles & naphtha volleys, v12.49 Plane-Physics Siege
//     with Node-Ram & fort walls, v12.49 Live Dawnbreach & Duskbreach 3D reinforcement portals,
//     v12.50 THE BILL illuminated parchment plate + playable Wager of Battle in the Lists, Dominion /
//     Succession plates, Emperor Coronation ceremony, and in-game splash screen explanations + Hall of Riders!
//   - Tested version (`v12.50`) enshrined in BOTH MP4 filenames (`videoFilespec`).
//   - Zero Playwright/Puppeteer dependency — powered by D:\DPS Playthrough Utility `lib/cdp.mjs`!
//   - Supports `DRY=1` fast telemetry verification gate before full capture.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE_DIR = path.join(ROOT, 'live');
const UTIL_DIR = 'D:/DPS Playthrough Utility';

const { startStaticServer, launchCdpSession, sweepOrphans, openVideoPipe, mixTracksAndMux } =
  await import(pathToFileURL(path.join(UTIL_DIR, 'lib/cdp.mjs')).href);
const { freshSeed, parseSeed, formatSeed, deriveRunSeed, mulberry32, readHistory, appendHistory, latestTake, selectDiverse } =
  await import(pathToFileURL(path.join(UTIL_DIR, 'lib/diversity.mjs')).href);
const { videoFilespec, nextKeepForeverTake, auditVideo } =
  await import(pathToFileURL(path.join(UTIL_DIR, 'lib/video.mjs')).href);
const { buildStoreArtSuite } =
  await import(pathToFileURL(path.join(UTIL_DIR, 'lib/storeart.mjs')).href);

const DRY = process.env.DRY === '1' || process.argv.includes('--dry');
const FPS = 30;
const SLUG = 'RidersOfTheNinePlanes';
function readLiveVersion() {
  try {
    const s = fs.readFileSync(path.join(LIVE_DIR, 'src/screens.js'), 'utf8');
    const m = s.match(/export\s+const\s+VERSION\s*=\s*['"]([0-9.]+)['"]/);
    if (m) return m[1];
  } catch (_) {}
  try {
    const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    if (p.version) return p.version.replace(/\.0$/, '');
  } catch (_) {}
  return '12.50';
}
const VERSION = readLiveVersion();

const TAKE_SEED = parseSeed(process.env.TAKE_SEED) || freshSeed();
const RUN_SEED = parseSeed(process.env.RUN_SEED) || deriveRunSeed(TAKE_SEED);
const rng = mulberry32(TAKE_SEED);
const history = readHistory(ROOT, 'Riders of the Nine Planes');
const prev = latestTake(history);

// Discover real bundled Douglas P. Stoothoff MP3s in live/assets/music/
const MUSIC_DIR = path.join(LIVE_DIR, 'assets/music');
const CANDIDATE_BGM = Array.from({ length: 39 }, (_, i) => `bgm${String(i + 1).padStart(2, '0')}`)
  .filter((k) => fs.existsSync(path.join(MUSIC_DIR, `${k}.mp3`)));
const chosenBgm = selectDiverse(CANDIDATE_BGM, 8, prev.tracks || [], rng, (x) => x);

function trackFile(id) {
  if (id === 'title') return fs.existsSync(path.join(MUSIC_DIR, 'titlebgm.mp3')) ? path.join(MUSIC_DIR, 'titlebgm.mp3') : path.join(MUSIC_DIR, 'titlebgm.ogg');
  if (id === 'hiscore') return fs.existsSync(path.join(MUSIC_DIR, 'hiscore.mp3')) ? path.join(MUSIC_DIR, 'hiscore.mp3') : path.join(MUSIC_DIR, 'hiscore.ogg');
  return path.join(MUSIC_DIR, `${id}.mp3`);
}

// Seeded mount & exotic plane variety across takes (exact MOUNTS IDs from live/src/data.js)
const mountPool = ['nightmare', 'pegasus', 'elk', 'wardrake', 'griffon', 'roc', 'peryton', 'dread', 'djinn'];
const chosenMounts = selectDiverse(mountPool, 3, prev.mounts || [], rng, (x) => x);
const planePairPool = [
  { p1: 1, p2: 2, siegePlane: 'frost', siegeName: 'Rime Bastion' },
  { p1: 2, p2: 4, siegePlane: 'fire',  siegeName: 'Ember Citadel' },
  { p1: 3, p2: 5, siegePlane: 'void_hush', siegeName: 'Void Hold' },
];
const planePick = selectDiverse(planePairPool, 1, prev.branches || [], rng, (x) => x.siegePlane)[0];

// 15-Waypoint 300.0 s exact Progression Tour (far more extensive than 62 s Steamworks trailer!)
const WAYPOINTS = [
  { id: 'title_menagerie',        secs: 6.0,  track: 'title',       kind: 'title',     desc: 'Title Screen & Menagerie Mount Draw (The Crystal Castle)' },
  { id: 'early_material_ride',    secs: 20.0, track: chosenBgm[0],  kind: 'ride',      depth: 0, mount: chosenMounts[0], desc: 'Early Cavalier: Material Plane Gallop, Momentum Bar & Charge-Cast Spells' },
  { id: 'deep_plane_contours',    secs: 22.0, track: chosenBgm[1],  kind: 'ride',      depth: planePick.p1, mount: chosenMounts[1], desc: 'Deeper Plane Descent: Surveyor Contours (v12.48), Exotic Mount & Warden Charge' },
  { id: 'retinue_duskbreach',     secs: 24.0, track: chosenBgm[2],  kind: 'press',     depth: planePick.p2, mount: chosenMounts[2], desc: 'Company Skirmish: Archers Volleys, Unexpected Friend Rift & Hostile Duskbreach' },
  { id: 'interplanar_march',      secs: 22.0, track: chosenBgm[3],  kind: 'march',     desc: 'Interplanar March Overworld: House Borders, Contours, Caravans & The Unmaking' },
  { id: 'walled_town_honour',     secs: 18.0, track: chosenBgm[3],  kind: 'town',      desc: 'Walled Town & Feudal Honour: Walking Town Streets, Ordinance, Kit & Company' },
  { id: 'field_dragons_casters',  secs: 32.0, track: chosenBgm[4],  kind: 'battle_dragons', desc: 'Total War 3D Field Clash: Flying Dragons (v12.46-47), Winged Mounts, Caster Tactics Reticles (v12.50) & Naphtha' },
  { id: 'plane_physics_siege',    secs: 34.0, track: chosenBgm[5],  kind: 'battle_siege', siegePlane: planePick.siegePlane, siegeName: planePick.siegeName, desc: 'Total War 3D Plane-Physics Siege (v12.49): Walls, Towers, Node-Ram/Engines, Flyers & Breach Storm' },
  { id: 'field_portal_reinforce', secs: 30.0, track: chosenBgm[6],  kind: 'battle_portals', desc: 'Total War 3D Interplanar Reinforcements (v12.49): Live Swirling Dawnbreach & Duskbreach 3D Portals + Essence Surge' },
  { id: 'steep_beasts_hover',     secs: 22.0, track: chosenBgm[7],  kind: 'battle_steep', desc: 'Steep Relief Clash (v12.24-47): Beast Warbands, Tail Strikes & Luminescent Beam-Font Unit Hover' },
  { id: 'the_bill_wager',         secs: 18.0, track: chosenBgm[2],  kind: 'wolf_bill', desc: 'Wolf\'s Head Complete (v12.50): THE BILL Illuminated Parchment & Live Wager of Battle in the Lists' },
  { id: 'dominion_succession',    secs: 16.0, track: chosenBgm[1],  kind: 'plates',    desc: 'Great Game 4X Politics: Dominion Ribbon, Honour Pyramid, Powergraph & Succession Roads' },
  { id: 'emperor_coronation',     secs: 18.0, track: chosenBgm[4],  kind: 'emperor',   desc: 'Climax: Imperial Coronation Ceremony Across the Nine Planes' },
  { id: 'splash_explanations',    secs: 12.0, track: 'hiscore',     kind: 'splashes',  desc: 'In-Game Splash Screen Explanations (Momentum, Charge-Cast, Battle Regalia, Troops)' },
  { id: 'hall_of_riders',         secs: 6.0,  track: 'hiscore',     kind: 'scores',    desc: 'Hall of Riders High Scores Finale' },
];
const TOTAL_SECS = +WAYPOINTS.reduce((a, w) => a + w.secs, 0).toFixed(1);

async function main() {
  console.log(`\n=== RIDERS OF THE NINE PLANES v${VERSION} PLAYTHROUGH RECORDER (${DRY ? 'DRY=1 GATE' : 'FULL 300s CAPTURE'}) ===`);
  console.log(`Seeds: TAKE_SEED=${formatSeed(TAKE_SEED)}  RUN_SEED=${formatSeed(RUN_SEED)}  Target=${TOTAL_SECS}s`);
  console.log(`Mounts: [${chosenMounts.join(', ')}] · Siege Plane: ${planePick.siegePlane} · Tracks: title + [${chosenBgm.join(', ')}] + hiscore`);

  sweepOrphans('rnp-rec-');
  const srv = await startStaticServer(LIVE_DIR);
  const url = `${srv.baseUrl}index.html`;

  const outBase = path.join(ROOT, '_out', `promo-v${VERSION.replace(/\./g, '_')}`);
  fs.mkdirSync(outBase, { recursive: true });
  const promoDir = path.join(ROOT, 'promo', `v${VERSION}`);
  fs.mkdirSync(promoDir, { recursive: true });

  const takeN = nextKeepForeverTake(promoDir, SLUG, VERSION);
  const out16 = path.join(promoDir, videoFilespec(SLUG, VERSION, '16x9', takeN));
  const out43 = path.join(promoDir, videoFilespec(SLUG, VERSION, '4x3', takeN));
  const videoOnly = path.join(outBase, `video_only_take${takeN}.mp4`);

  const sess = await launchCdpSession(url, {
    width: 1280,
    height: 720,
    fps: FPS,
    rafPump: true,
    tag: 'rnp-rec-',
  });

  let pipe = null;
  const phaseMarks = {};
  const audioCues = [];
  const telemetry = [];
  let framesWritten = 0;

  try {
    // Wait for window.__game & window.RiderMusic
    for (let i = 0; i < 300; i++) {
      const ok = await sess.cdp.ev(`(() => {
        if (window.__pump) window.__pump(1);
        const b = document.getElementById('boot-overlay');
        if (b && window.__game) b.classList.add('done');
        return !!(window.__game && window.RiderMusic);
      })()`).catch(() => false);
      if (ok) break;
      await new Promise((r) => setTimeout(r, 50));
    }

    // Install Riders v12.50 director inside the page — KEEPING #music-hud 100% VISIBLE & SYNCED!
    const initOk = await sess.cdp.ev(`(async () => {
      const g = window.__game;
      if (!g) throw new Error('window.__game missing');
      const { audio } = await import('./src/audio.js');
      const { MOUNTS, ENEMIES, PLANES } = await import('./src/data.js');
      const { fieldScene } = await import('./src/cutaway.js');
      const FM = await import('./src/fieldminimap.js');
      const OUTLAW = await import('./src/outlaw.js');
      const ASCENT = await import('./src/ascent.js');
      const WOLFPLATE = await import('./src/wolfplate.js');
      const FIELDREINFORCE = await import('./src/fieldreinforce.js');
      const SIEGE = await import('./src/siege.js');
      const DRAGONS = await import('./src/dragons.js');
      const { SPLASH_DECK } = await import('./src/screens.js');

      audio.muted = true;
      try { if (audio.master) audio.master.gain.value = 0; } catch (_) {}
      try { if (audio.music && audio.music.pause) audio.music.pause(); } catch (_) {}

      const boot = document.getElementById('boot-overlay');
      if (boot) boot.classList.add('done');

      // STANDING RULE (Douglas P. Stoothoff, 2026-11-22):
      // KEEP #music-hud VISIBLE at the bottom of gameplay like normal!
      const hud = document.getElementById('music-hud');
      if (hud) { hud.style.display = 'flex'; hud.style.visibility = 'visible'; }
      try { g.resize(); } catch (_) {}

      // Prevent RiderMusic's autonomous drive loop from overriding our synced waypoint track!
      if (window.RiderMusic) {
        window.RiderMusic._origPlay = window.RiderMusic.play.bind(window.RiderMusic);
        window.RiderMusic.shuffleGameplay = () => {};
      }

      const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      const STEP = [['right', 1, 0], ['left', -1, 0], ['down', 0, 1], ['up', 0, -1]];
      const OPP = { right: 'left', left: 'right', up: 'down', down: 'up' };

      function syncMusic(trackId) {
        try {
          if (window.RiderMusic && window.RiderMusic._origPlay) {
            window.RiderMusic.currentTrackId = null;
            window.RiderMusic._origPlay(trackId);
            if (window.RiderMusic.currentAudio) {
              try { window.RiderMusic.currentAudio.pause(); } catch (_) {}
            }
          }
          const hudEl = document.getElementById('music-hud');
          if (hudEl) { hudEl.style.display = 'flex'; hudEl.style.visibility = 'visible'; }
        } catch (_) {}
        return {
          trackId,
          title: (document.getElementById('track-title')?.textContent || '').trim(),
          album: (document.getElementById('music-album')?.textContent || '').trim(),
        };
      }

      function tidy() {
        try { if (g.state === 'combat-view' && g.combatLeave) g.combatLeave(); } catch (_) {}
        try { if (g.closeGreatField) g.closeGreatField(); } catch (_) {}
        g.cutscene = null; g.covetScene = null; g.kitOpen = false; g.bagOpen = false;
        g.honourOpen = false; g.dominionPage = null; g.cityOpen = null; g.naval = null;
        g.coronation = null; g.townApproach = null; g.deathCinematic = null;
        g.marchMsgTtl = 0; g.dropOpen = false; g.pendingLoot = null; g.lookPrompt = null;
        g.wolfBillOpen = false; g.customsPageOpen = false; g.emperorsListOpen = false;
        g.housePageOpen = false;
        if (g.player && (g.player.hp | 0) <= 0) g.player.hp = g.player.hpMax || 32;
      }

      function floorAt(x, y) {
        const tiles = g.world && g.world.tiles;
        return !!(tiles && tiles[y] && tiles[y][x] === 0);
      }
      function actorAt(x, y) {
        for (const e of g.enemies || []) if (e && !e.benign && e.x === x && e.y === y && (e.hp | 0) > 0) return true;
        for (const f of g.folk || []) if (f && f.alive !== false && f.x === x && f.y === y) return true;
        return false;
      }
      function planeOpen(x, y) {
        if (!floorAt(x, y)) return false;
        if (g.gateUnder && g.world && g.gateUnder(g.world, x, y)) return false;
        if (g.planeShopAt && g.planeShopAt(x, y)) return false;
        if (g.planeTown && g.planeTown.x === x && g.planeTown.y === y) return false;
        return true;
      }
      function nextDir(sx, sy, tx, ty, open, facing) {
        if (sx === tx && sy === ty) return null;
        const start = sx + ',' + sy;
        const q = [[sx, sy]];
        const prev = new Map([[start, '']]);
        const order = [];
        if (facing && DIRS[facing]) order.push(facing);
        for (const [name] of STEP) if (name !== facing && name !== OPP[facing]) order.push(name);
        if (facing && OPP[facing]) order.push(OPP[facing]);
        let qi = 0, hit = null;
        while (qi < q.length && qi < 7000) {
          const [x, y] = q[qi++];
          for (const name of order) {
            const [dx, dy] = DIRS[name];
            const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
            if (prev.has(k)) continue;
            if (!((nx === tx && ny === ty) || open(nx, ny))) continue;
            prev.set(k, name + '@' + x + ',' + y);
            if (nx === tx && ny === ty) { hit = k; break; }
            q.push([nx, ny]);
          }
          if (hit) break;
        }
        if (!hit) return null;
        let k = hit;
        while (true) {
          const rec = prev.get(k);
          if (!rec) return null;
          const at = rec.indexOf('@');
          const name = rec.slice(0, at), parent = rec.slice(at + 1);
          if (parent === start) return name;
          k = parent;
        }
      }

      function chooseAim(facing) {
        const sx = g.player.x, sy = g.player.y;
        const floors = (g.world && g.world.floors) || [];
        const fx = facing === 'right' ? 1 : facing === 'left' ? -1 : 0;
        const fy = facing === 'down' ? 1 : facing === 'up' ? -1 : 0;
        let best = null, bestS = -1;
        for (let i = 0; i < floors.length; i += 5) {
          const x = floors[i][0], y = floors[i][1];
          if (!planeOpen(x, y) || actorAt(x, y)) continue;
          const dx = x - sx, dy = y - sy, man = Math.abs(dx) + Math.abs(dy);
          if (man < 16 || man > 58) continue;
          const forward = dx * fx + dy * fy;
          let n = 0;
          for (const [, ox, oy] of STEP) if (planeOpen(x + ox, y + oy)) n++;
          if (n < 3) continue;
          const s = man + n * 4 + Math.max(0, forward);
          if (s > bestS) { bestS = s; best = { x, y }; }
        }
        return best;
      }

      function clearRideChrome() {
        g.cutscene = null; g.covetScene = null; g.dropOpen = false; g.kitOpen = false;
        g.pendingLoot = null; g.lookPrompt = null; g.audience = null;
        if (g.state !== 'play') g.state = 'play';
      }

      // Initialize a strong seeded journey once (so all Great Game houses, lords, holdings & mounts are REAL!)
      const startMount = MOUNTS.find((m) => m.id === ${JSON.stringify(chosenMounts[0])}) || MOUNTS[0];
      g.newRun(startMount, { seed: ${RUN_SEED} });
      for (let i = 0; i < 600 && g.state === 'booting'; i++) window.__pump(1);
      g.cutscene = null; g.covetScene = null; g._debugInvincible = true;
      // Grant real holdings so Dominion / Honour / Succession / Field Reinforcements have authentic houses & parcels!
      try {
        ASCENT.claimParcel(g.ascent, PLANES[0], 0, null);
        ASCENT.claimParcel(g.ascent, PLANES[0], 1, null);
        ASCENT.claimParcel(g.ascent, PLANES[1], 0, null);
        if (g.greatGame && g.greatGame.seatPlayer) g.greatGame.seatPlayer(g.ascent);
        g.essence = Math.max(g.essence | 0, 2400);
        g.coin = Math.max(g.coin | 0, 1800);
      } catch (_) {}

      let moveCount = 0, castCount = 0;

      function stageRide(depth, mountId) {
        tidy();
        const m = MOUNTS.find((x) => x.id === mountId) || g.mount || MOUNTS[0];
        if (g.swapMount && m) { try { g.swapMount(m); } catch (_) {} }
        g.thoroughfare = null;
        g.depth = depth | 0;
        g.zoom = 2.05;
        g.state = 'play';
        g._surveyPlane();
        g._populatePlane();
        const tiles = g.world && g.world.tiles;
        const foes = (g.enemies || []).filter((e) => e && !e.benign && tiles && tiles[e.y] && tiles[e.y][e.x] === 0);
        let placed = false;
        for (const foe of foes) {
          for (const [dx, dy] of [[-6, 1], [6, -1], [0, -6], [-5, 4], [5, 3]]) {
            const x = foe.x + dx, y = foe.y + dy;
            if (tiles[y] && tiles[y][x] === 0) { g.player.x = x; g.player.y = y; placed = true; break; }
          }
          if (placed) break;
        }
        if (!placed && g.world?.floors?.length) {
          const sp = g.world.floors[(g.world.floors.length * 0.35) | 0];
          g.player.x = sp[0]; g.player.y = sp[1];
        }
        g.player.momentum = 2; g.player.facing = 'right';
        g.cam.x = g.player.x; g.cam.y = g.player.y;
        g.planeBanner = 2.6; g.__aim = null; g.__stuck = 0; g.__casted = false;
        return { plane: g.planeDef?.name || 'Plane', mount: g.mount?.name || mountId };
      }

      function stepRide() {
        if (!g.player) return;
        clearRideChrome();
        const facing = g.player.facing || 'right';
        const aim = g.__aim;
        const left = aim ? Math.abs(aim.x - g.player.x) + Math.abs(aim.y - g.player.y) : 0;
        if (!aim || left < 4 || (g.__stuck | 0) >= 2) {
          const next = chooseAim(facing);
          if (next) {
            g.__aim = next; g.__stuck = 0;
            const dx = next.x - g.player.x, dy = next.y - g.player.y;
            g.player.facing = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
          }
        }
        const goal = g.__aim;
        if (!goal) return;
        const walk = (x, y) => planeOpen(x, y) && !actorAt(x, y);
        const dir = nextDir(g.player.x, g.player.y, goal.x, goal.y, walk, g.player.facing || facing);
        if (!dir) { g.__stuck = (g.__stuck | 0) + 1; g.__aim = null; return; }
        const before = g.player.x + ',' + g.player.y;
        try { g.playerMove(dir); } catch (_) {}
        clearRideChrome();
        if ((g.player.x + ',' + g.player.y) !== before) { moveCount++; g.__stuck = 0; }
        else g.__stuck = (g.__stuck | 0) + 1;
        const max = (g.mount && g.mount.momMax) || 6;
        if (dir === g.player.facing && !g.__casted && g.player.momentum >= Math.max(3, max - 1)) {
          try { g.cast(castCount % 2 === 0 ? 1 : 2); castCount++; } catch (_) {}
          g.__casted = true;
          clearRideChrome();
        }
        if (g.player.momentum < 2) g.__casted = false;
      }

      function bowKit(launcher, color) {
        return {
          worn: { hold: { name: launcher, launcher, mult: 3, glyph: '}', color: color || '#e8c268' } },
          pack: [{ ammo: launcher, count: 80, name: launcher }],
        };
      }

      function stagePress(depth, mountId) {
        stageRide(depth, mountId);
        g.zoom = 1.48;
        g.party = []; g.muster = []; g.enemies = [];
        const floors = g.world?.floors || [];
        let best = null, bestN = -1;
        for (let i = 0; i < floors.length; i += 4) {
          const x = floors[i][0], y = floors[i][1];
          let n = 0;
          for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (floorAt(x + dx, y + dy)) n++;
          if (n > bestN) { bestN = n; best = { x, y }; }
        }
        if (best) { g.player.x = best.x; g.player.y = best.y; g.cam.x = best.x; g.cam.y = best.y; }
        const bows = [
          { name: 'Ansel', job: 'archer', launcher: 'arrow', color: '#e8c268' },
          { name: 'Brid', job: 'arbalist', launcher: 'bolt', color: '#cfe3f2' },
          { name: 'Cwen', job: 'archer', launcher: 'arrow', color: '#f4efe2' },
          { name: 'Dunn', job: 'slinger', launcher: 'shot', color: '#d7b98a' },
        ];
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => {
          const x = g.player.x + dx, y = g.player.y + dy;
          if (!floorAt(x, y)) return;
          const who = g.enlist({ name: bows[i].name, job: bows[i].job, glyph: 'p', color: bows[i].color, alive: true, hp: 48, hpMax: 48, atk: 5, rung: 5, x, y, behavior: 'skirmish' });
          who.kit = bowKit(bows[i].launcher, bows[i].color);
          g.enlistFollower(who);
          who.x = x; who.y = y;
        });
        const kinds = ['brigand', 'wolf', 'gloamstalker', 'wraith', 'imp', 'thornbeast', 'magmahound', 'deepcrawler'];
        let made = 0;
        for (let r = 3; r <= 6 && made < 28; r++) {
          for (let dy = -r; dy <= r && made < 28; dy++) {
            for (let dx = -r; dx <= r && made < 28; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || (dx + dy + r) % 2 !== 0) continue;
              const x = g.player.x + dx, y = g.player.y + dy;
              if (!floorAt(x, y)) continue;
              const id = kinds[made % kinds.length], proto = ENEMIES[id];
              if (!proto) continue;
              g.enemies.push({ x, y, type: id, glyph: proto.glyph, color: proto.color, name: proto.name, hp: proto.hp, hpMax: proto.hp, atk: proto.atk, benign: false, frozen: 8 });
              made++;
            }
          }
        }
        g.pastFriends = [{ id: 'hale-kept-road', name: 'Hale of the Kept Road', kind: 'lesser', job: 'captain', glyph: 'p', color: '#8fd694', impressed: 8, regard: 6, alive: true, atk: 6, hp: 40, hpMax: 40, rung: 5 }];
        g.pendingUnexpectedFriend = null;
        g.__pressShots = (g.party || []).slice();
        return { party: g.party.length, foes: g.enemies.length };
      }

      function stepPress(f) {
        g.cam.x = g.player.x; g.cam.y = g.player.y; g.state = 'play'; g.deathCinematic = null;
        if (f === 120) {
          try {
            g.queueUnexpectedFriend({ x: g.player.x, y: g.player.y });
            if (g.pendingUnexpectedFriend) { g.pendingUnexpectedFriend.dueTurn = g.turns | 0; g.tickUnexpectedFriend(); }
          } catch (_) {}
        }
        if (f === 280) {
          try { g.foeReliefArrives({ size: 16, warned: true, saidSize: 16 }); } catch (_) {}
        }
        if (f % 5 === 0) {
          for (const c of (g.party || [])) {
            if (!c || c.alive === false) continue;
            const tgt = (g.enemies || []).find((e) => e && !e.benign && (e.hp | 0) > 0 && Math.abs(e.x - c.x) + Math.abs(e.y - c.y) <= 8);
            if (tgt) { try { g.companionShoot(c, tgt); } catch (_) {} }
          }
        }
      }

      function marchSafe(x, y) {
        const m = g.march;
        if (!m || x < 4 || y < 4 || x >= m.w - 4 || y >= m.h - 4) return false;
        if (!g.rideCost || g.rideCost(x, y) == null) return false;
        if (g.gateUnder && g.gateUnder(m, x, y)) return false;
        for (const o of m.objects || []) {
          if (!o || Math.abs(o.x - x) + Math.abs(o.y - y) > 2) continue;
          if (o.kind === 'town' || o.kind === 'city' || o.kind === 'capital'
            || o.kind === 'guardian' || o.kind === 'nest') return false;
        }
        return true;
      }

      function parkOnMarch() {
        const m = g.march;
        if (!m) return;
        const cx = (m.w / 2) | 0, cy = (m.h / 2) | 0;
        let guard = 0;
        while (!marchSafe(m.x, m.y) && guard++ < 24) {
          if (m.x !== cx) m.x += Math.sign(cx - m.x);
          else if (m.y !== cy) m.y += Math.sign(cy - m.y);
          else break;
        }
      }

      function marchAim() {
        const m = g.march;
        if (!m) return null;
        const towns = (m.objects || []).filter((o) => o && (o.kind === 'town' || o.kind === 'city' || o.kind === 'capital'));
        let best = null, bestS = -1;
        for (let y = 6; y < m.h - 6; y += 2) {
          for (let x = 6; x < m.w - 6; x += 2) {
            if (!marchSafe(x, y)) continue;
            const man = Math.abs(x - m.x) + Math.abs(y - m.y);
            if (man < 8 || man > 20) continue;
            let nearTown = 0;
            for (const t of towns) {
              const d = Math.abs(t.x - x) + Math.abs(t.y - y);
              if (d > 0 && d <= 6) nearTown = 40 - d;
            }
            let n = 0;
            for (const [, ox, oy] of STEP) if (marchSafe(x + ox, y + oy)) n++;
            if (n < 2) continue;
            const s = nearTown * 3 + n;
            if (s > bestS) { bestS = s; best = { x, y }; }
          }
        }
        return best;
      }

      function holdMarch() {
        if (g.__marchKeep) g.march = g.__marchKeep;
        if (g.__regionKeep != null) g.regionId = g.__regionKeep;
        g.state = 'march';
        g.townApproach = null;
        g.cutscene = null;
        g.rivalMeet = null;
        g.naval = null;
        g.audience = null;
        g.heraldOffice = null;
        if (g.player) g.player.momentum = Math.max(4, g.player.momentum | 0);
      }

      function stageMarch() {
        tidy();
        if (!g.march) g.enterMarch(true);
        else g.state = 'march';
        const m = g.march;
        if (m && m.seen) {
          for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.seen[y]) m.seen[y][x] = 1;
        }
        g.marchMsgTtl = 0;
        g.zoom = 1.35; g.__maim = null;
        parkOnMarch();
        g.__marchKeep = g.march; g.__regionKeep = g.regionId;
        holdMarch();
        return { w: m?.w, h: m?.h, objs: m?.objects?.length || 0 };
      }

      function stepMarch(f) {
        if (f % 4 !== 0 || !g.march) return;
        const m = g.march;
        holdMarch();
        const left = g.__maim ? Math.abs(g.__maim.x - m.x) + Math.abs(g.__maim.y - m.y) : 0;
        if (!g.__maim || left < 2) g.__maim = marchAim();
        if (!g.__maim) return;
        const dir = nextDir(m.x, m.y, g.__maim.x, g.__maim.y, marchSafe, null);
        if (!dir) { g.__maim = null; return; }
        const [dx, dy] = DIRS[dir];
        const nx = m.x + dx, ny = m.y + dy;
        if (!marchSafe(nx, ny)) { g.__maim = null; return; }
        m.x = nx; m.y = ny; moveCount++;
        holdMarch();
      }

      function stageTown() {
        stageMarch();
        const m = g.march;
        const city = (m && m.objects || []).find((o) => o && (o.kind === 'city' || o.kind === 'town' || o.kind === 'capital'));
        if (city) { try { g.enterTown(city, { x: city.x, y: city.y }); } catch (_) {} }
        return { town: city?.name || 'Market Town', state: g.state };
      }

      function plantNaphtha() {
        const c3 = g.cut3d, bf = c3 && c3.bf, cam = c3 && c3.cam;
        if (!bf || !cam || !FM.lookPoint) return;
        const L = FM.lookPoint(cam), h = cam.heading || 0;
        const sh = Math.sin(h), ch = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
        const pots = [
          { kind: 'quick_naphtha', color: '#ff5522', variant: 'quick', style: 'arc' },
          { kind: 'vitriol_grenado', color: '#2ecc71', variant: 'vitriol', style: 'arc' },
          { kind: 'sun_naphtha', color: '#fff59d', variant: 'sun', style: 'arc' },
          { kind: 'void_naphtha', color: '#b58fff', variant: 'void', style: 'arc' },
          { kind: 'siphon_fuel', color: '#ffaa00', variant: 'siphon', style: 'beam' },
        ];
        const flights = (bf.flights || []).slice(-10);
        pots.forEach((pot, i) => {
          const side = (i - 2) * 2.5;
          flights.push({
            x0: L.x - sh * 9 + rx * side, z0: L.z - ch * 7 + rz * side,
            x1: L.x + sh * 6 + rx * side * 0.35, z1: L.z + ch * 4 + rz * side * 0.35,
            kind: pot.kind, ink: pot.color, glyph: 'ô', naphtha: true, fire: true, name: pot.kind, variant: pot.variant, style: pot.style,
          });
        });
        bf.flights = flights;
      }

      function fireSurge(spellId) {
        const c3 = g.cut3d, bf = c3 && c3.bf, cam = c3 && c3.cam;
        if (!bf || !cam || bf.resolved) return;
        const book = {
          1: { name: 'Cinder Burst', shape: 'line', ink: '#ff8a3c', radius: 3.4, life: 2.2 },
          5: { name: 'Umbral Cleave', shape: 'line', ink: '#c39bff', radius: 3.8, life: 3.4 },
          12: { name: 'Ninefold Answer', shape: 'burst', ink: '#f2f0ff', radius: 4.6, life: 3.6, all: true },
        };
        const spec = book[spellId] || book[1];
        const L = FM.lookPoint ? FM.lookPoint(cam) : { x: 0, z: 0 };
        const h = cam.heading || 0, sh = Math.sin(h), ch = Math.cos(h), now = bf.tacticalTime || 0;
        (bf.surges || (bf.surges = [])).push({
          side: 'left', unit: -1, at: now - 0.9,
          x0: L.x - sh * 8, z0: L.z - ch * 4, x: L.x + sh * 1.5, z: L.z + ch,
          shape: spec.shape, radius: spec.radius, ink: spec.ink, name: spec.name,
          spellId, all: !!spec.all, life: spec.life, mend: false,
        });
        castCount++;
      }

      // Build rich v12.46–v12.50 Total War 3D Battlefields!
      function stageBattle(variant, opts = {}) {
        tidy();
        const tiles = [];
        if (variant === 'dragons') {
          // Flying dragons (ashwyvern, umbradragon), winged riders (roc, griffon), arcane magi (v12.50 Caster Tactics!), levy masses
          const left = [
            { glyph: 'D', name: 'Eclipse Dragon Wing', kind: 5, type: 'umbradragon', dragonKind: 'dragon', beast: true, strength: 12, men: 18 },
            { glyph: 'V', name: 'Roc Lancers', kind: 1, mount: 'roc', form: 2, strength: 10, men: 240 },
            { glyph: '*', name: 'Imperial Magi', kind: 3, job: 'magi', caster: true, rung: 5, strength: 9, men: 180 },
            { glyph: '#', name: 'Provincial Levy Mass', kind: 0, form: 0, strength: 9, men: 2200 },
            { glyph: 'i', name: 'Naphtha Arbalists', kind: 4, ranged: true, strength: 8, men: 420 },
            { glyph: '@', name: 'Household Guard', kind: 5, strength: 10, men: 520 },
          ];
          const right = [
            { glyph: 'W', name: 'Kiln Wyvern Flight', kind: 5, type: 'ashwyvern', dragonKind: 'wyvern', beast: true, strength: 11, men: 22 },
            { glyph: 'V', name: 'Griffon Knights', kind: 1, mount: 'griffon', form: 2, strength: 10, men: 240 },
            { glyph: '*', name: 'Ashen Warlocks', kind: 3, job: 'magi', caster: true, rung: 4, strength: 9, men: 160 },
            { glyph: '#', name: 'Rival Levy Mass', kind: 0, form: 0, strength: 9, men: 2400 },
            { glyph: 'i', name: 'Longbowmen', kind: 4, ranged: true, strength: 8, men: 440 },
            { glyph: 'T', name: 'Heavy Spearmen', kind: 0, strength: 9, men: 680 },
          ];
          left.forEach((u) => tiles.push({ side: 'attacker', broken: false, ...u }));
          right.forEach((u) => tiles.push({ side: 'defender', broken: false, ...u }));
        } else if (variant === 'siege') {
          const left = [
            { glyph: 'V', name: 'Tempest Roc Wing', kind: 1, mount: 'roc', strength: 11, men: 220 },
            { glyph: 'T', name: 'Battering Pioneers', kind: 0, strength: 10, men: 720 },
            { glyph: '#', name: 'Storming Columns', kind: 0, strength: 10, men: 1800 },
            { glyph: '*', name: 'Siege Magi', kind: 3, job: 'magi', caster: true, rung: 5, strength: 9, men: 180 },
            { glyph: 'i', name: 'Wall Crossbows', kind: 4, ranged: true, strength: 8, men: 480 },
            { glyph: '@', name: 'Vanguard Guard', kind: 5, strength: 10, men: 540 },
          ];
          const right = [
            { glyph: '#', name: 'Citadel Garrison', kind: 0, strength: 10, men: 1200 },
            { glyph: 'i', name: 'Curtain Archers', kind: 4, ranged: true, strength: 9, men: 560 },
            { glyph: 'T', name: 'Gatehouse Pikes', kind: 0, strength: 10, men: 680 },
            { glyph: '*', name: 'Tower Wardens', kind: 3, job: 'magi', caster: true, rung: 4, strength: 8, men: 160 },
            { glyph: 'V', name: 'Sortie Cavalry', kind: 1, mount: 'nightmare', strength: 9, men: 280 },
            { glyph: '@', name: 'Castellan Guard', kind: 5, strength: 10, men: 440 },
          ];
          left.forEach((u) => tiles.push({ side: 'attacker', broken: false, ...u }));
          right.forEach((u) => tiles.push({ side: 'defender', broken: false, ...u }));
        } else if (variant === 'portals') {
          const left = [
            { glyph: 'V', name: 'Pegasus Outriders', kind: 1, mount: 'pegasus', strength: 10, men: 320 },
            { glyph: '#', name: 'Imperial Spears', kind: 0, strength: 10, men: 1400 },
            { glyph: '*', name: 'Planar Magi', kind: 3, job: 'magi', caster: true, rung: 5, strength: 9, men: 200 },
            { glyph: 'i', name: 'Marksmen', kind: 4, ranged: true, strength: 8, men: 440 },
            { glyph: '@', name: 'Banner Household', kind: 5, strength: 10, men: 500 },
          ];
          const right = [
            { glyph: 'V', name: 'Iron Lancers', kind: 1, mount: 'charger', strength: 10, men: 340 },
            { glyph: '#', name: 'Rival Halberds', kind: 0, strength: 10, men: 1500 },
            { glyph: '*', name: 'Rift Conjurers', kind: 3, job: 'magi', caster: true, rung: 4, strength: 9, men: 180 },
            { glyph: 'i', name: 'Arbalists', kind: 4, ranged: true, strength: 8, men: 460 },
            { glyph: 'T', name: 'House Guard', kind: 5, strength: 10, men: 520 },
          ];
          left.forEach((u) => tiles.push({ side: 'attacker', broken: false, ...u }));
          right.forEach((u) => tiles.push({ side: 'defender', broken: false, ...u }));
        } else {
          // Steep ground beast warband clash + unit hover beam-font readout
          const left = [
            { glyph: 'M', name: 'Peryton Flight', kind: 5, mount: 'peryton', beast: true, strength: 11, men: 48 },
            { glyph: 'V', name: 'Frost Elk Riders', kind: 1, mount: 'elk', strength: 10, men: 300 },
            { glyph: '#', name: 'Highland Levy', kind: 0, strength: 9, men: 1600 },
            { glyph: 'i', name: 'Alpine Bows', kind: 4, ranged: true, strength: 8, men: 420 },
          ];
          const right = [
            { glyph: 'H', name: 'Hydra Brood', kind: 5, species: 'hydra', beast: true, strength: 12, men: 24 },
            { glyph: 'O', name: 'Ogre Warband', kind: 5, species: 'ogre', beast: true, strength: 10, men: 140 },
            { glyph: '#', name: 'Ridge Pikes', kind: 0, strength: 9, men: 1200 },
            { glyph: 'i', name: 'Crag Archers', kind: 4, ranged: true, strength: 8, men: 420 },
          ];
          left.forEach((u) => tiles.push({ side: 'attacker', broken: false, ...u }));
          right.forEach((u) => tiles.push({ side: 'defender', broken: false, ...u }));
        }

        const scene = fieldScene({ tiles }, 'Your House', opts.siegeName || 'Rival Coalition');
        scene.arcana = variant === 'siege' ? (opts.siegePlane === 'frost' ? 'rime' : opts.siegePlane === 'void_hush' ? 'umbra' : 'ember')
          : variant === 'portals' ? 'aether'
          : variant === 'steep' ? 'rime'
          : 'ember';
        if (variant === 'siege') {
          scene.siege = { level: 3, planeId: opts.siegePlane || 'frost', engines: { ram: 1, tower: 1, onager: 2, ladders: 2 } };
        }
        g.enterCombatView(scene);
        if (g.beginGreatField) g.beginGreatField();
        const c3 = g.cut3d, bf = c3 && c3.bf, cam = c3 && c3.cam;
        if (cam) {
          cam.zoom = variant === 'siege' ? 1.55 : 1.85;
          cam.pitch = variant === 'siege' ? 0.72 : 0.80;
          cam.z += variant === 'siege' ? 12 : 15;
        }
        if (c3) c3.offer = null;

        // If siege variant didn't auto-construct planar siege via scene.siege, build it directly via SIEGE.makeSiege!
        if (variant === 'siege' && bf && !bf.siege) {
          try {
            bf.siege = SIEGE.makeSiege(bf, { level: 3, planeId: opts.siegePlane || 'frost', engines: { ram: 1, tower: 1, onager: 2, ladders: 2 } });
          } catch (_) {}
        }

        // For v12.49 portals variant, queue REAL Dawnbreach (friendly) & Duskbreach (hostile gear-grudge!) 3D portals!
        if (variant === 'portals' && bf) {
          try {
            const pSpotL = FIELDREINFORCE.portalSpotFor('left', 'west', bf.siege, 22, 26, 0.25);
            const pSpotR = FIELDREINFORCE.portalSpotFor('right', 'east', bf.siege, 22, 26, 0.75);
            bf.reinforceQueue = [
              {
                id: 'dawn-1', mode: 'portal', side: 'left', kind: 'dawnbreach',
                due: 1.5, spawned: false, done: false, phase: 'wait',
                fromHouse: 'House Aurelia', fromPlane: 'aether', fromPlaneName: 'the Ley Spire', color: '#8fd8ff',
                men: 360, unitKind: 'horse', mount: 'pegasus',
                x: pSpotL.x, z: pSpotL.z, heading: 0,
                banner: 'DAWNBREACH · House Aurelia portals in from the Ley Spire!',
              },
              {
                id: 'dusk-1', mode: 'portal', side: 'right', kind: 'duskbreach',
                due: 8.5, spawned: false, done: false, phase: 'wait',
                fromHouse: 'House Ironvale', fromPlane: 'fire', fromPlaneName: 'the Ember Wastes', color: '#ff66aa',
                men: 340, unitKind: 'horse', mount: 'nightmare',
                x: pSpotR.x, z: pSpotR.z, heading: Math.PI,
                banner: FIELDREINFORCE.gearGrudgeLine('House Ironvale', 'Gilded Spurs', true, ${RUN_SEED}),
              },
            ];
          } catch (_) {}
        }

        return { units: bf?.units?.length || 0, hasSiege: !!bf?.siege, hasReinforce: !!(bf?.reinforceQueue?.length) };
      }

      function stepBattle(variant, f) {
        const c3 = g.cut3d, bf = c3 && c3.bf, cam = c3 && c3.cam;
        if (cam && FM.orbit) {
          try { FM.orbit(cam, variant === 'siege' ? 0.0085 : 0.010); } catch (_) {}
        }
        if (variant === 'dragons') {
          if (f % 18 === 0) plantNaphtha();
          if (f === 210) fireSurge(1);
          if (f === 480) fireSurge(5);
          if (f === 720) fireSurge(12);
        } else if (variant === 'portals') {
          if (f === 420) fireSurge(12);
        } else if (variant === 'steep' && bf && bf.units && bf.units.length) {
          // Hover pointer over a live unit so V1230_UNIT_HOVER vector beam-font readout shines on screen!
          const u = bf.units[Math.floor(f / 150) % bf.units.length];
          if (u && c3) c3.hoverUnit = u;
        }
      }

      function stageWolfBill() {
        tidy();
        stageMarch();
        const lords = (g.greatGame && g.greatGame.lords) || [];
        const acc1 = lords.find((l) => l && !l.isPlayer) || { id: 'acc1', name: 'House Falkirk' };
        const acc2 = lords.find((l) => l && !l.isPlayer && l.id !== acc1.id) || { id: 'acc2', name: 'House Redwall' };
        OUTLAW.begin(g.ascent, {
          season: 3, sentence: 'death', flight: 'clean',
          list: [
            { houseId: String(acc1.id), name: acc1.name, kind: OUTLAW.KIND.RIVAL, why: 'signed', state: 'standing', known: true },
            { houseId: String(acc2.id), name: acc2.name, kind: OUTLAW.KIND.WRONGED, why: 'seized toll', state: 'standing', known: true },
          ],
          facts: { sentence: 'death', flight: 'clean', wild: true },
        });
        OUTLAW.makeFolkHero(g.ascent, 3);
        OUTLAW.sing(g.ascent, 7);
        g.state = 'paused';
        g.pausedFrom = 'march';
        g.emperorsListOpen = true;
        g.customsPageOpen = true;
        g.wolfBillOpen = true;
        return { outlawed: OUTLAW.outlawed(g.ascent), billOpen: g.wolfBillOpen };
      }

      function triggerWager() {
        try {
          const res = WOLFPLATE.resolveWagerOfBattle(g, 0);
          return res ? { won: res.won, odds: res.odds } : null;
        } catch (_) { return null; }
      }

      function stagePlates(which) {
        tidy();
        stageMarch();
        if (which === 'honour') { g.honourOpen = true; }
        else if (which === 'powergraph') { g.dominionPage = 'board'; }
        else if (which === 'succession') { g.dominionPage = 'succession'; }
      }

      function stageEmperor() {
        tidy();
        try { g.beginCoronation({ by: 'acclamation', margin: 9 }); } catch (_) {}
        if (g.coronation) g.coronation.t = 0;
        return { state: g.state, hasCoronation: !!g.coronation };
      }

      function stageSplash(id) {
        tidy();
        g.state = 'title';
        const idx = SPLASH_DECK.indexOf(id);
        g.splashIdx = idx >= 0 ? idx : 0;
        g.splashScroll = 0;
        return { splashIdx: g.splashIdx, id: SPLASH_DECK[g.splashIdx] };
      }

      window.__rnpRec = {
        syncMusic, stageRide, stepRide, stagePress, stepPress,
        stageMarch, stepMarch, stageTown, stageBattle, stepBattle,
        stageWolfBill, triggerWager, stagePlates, stageEmperor, stageSplash,
        stats: () => ({ moves: moveCount, casts: castCount, state: g.state }),
      };
      return { ok: true, version: g.version, mount: g.mount?.name };
    })()`);
    console.log('Director ready:', JSON.stringify(initOk));

    if (!DRY) {
      pipe = openVideoPipe(videoOnly, { fps: FPS, targetSecs: TOTAL_SECS, width: 1280, height: 720 });
    }

    async function captureFrames(count, stepFn) {
      for (let f = 0; f < count; f++) {
        if (stepFn) await stepFn(f);
        await sess.cdp.ev('window.__pump(1)');
        if (!DRY) {
          const jpg = await sess.cdp.captureJpeg(84);
          await pipe.writeFrame(jpg);
        }
        framesWritten++;
      }
    }

    let elapsedSec = 0;
    let musicHudVerifiedCount = 0;

    for (let wi = 0; wi < WAYPOINTS.length; wi++) {
      const w = WAYPOINTS[wi];
      const frames = Math.round(w.secs * FPS);
      phaseMarks[w.id] = +elapsedSec.toFixed(2);
      audioCues.push({ id: w.id, track: w.track, file: trackFile(w.track), startSec: elapsedSec, durationSec: w.secs });

      const musInfo = await sess.cdp.ev(`window.__rnpRec.syncMusic(${JSON.stringify(w.track)})`);
      const hudVis = await sess.verifyMusicHudVisible(['#music-hud', '#track-title']);
      if (hudVis.anyVisible) musicHudVerifiedCount++;

      let info = {};
      if (w.kind === 'title') {
        info = await sess.cdp.ev(`window.__rnpRec.stageSplash('title')`);
        await captureFrames(frames);
      } else if (w.kind === 'ride') {
        info = await sess.cdp.ev(`window.__rnpRec.stageRide(${w.depth}, ${JSON.stringify(w.mount)})`);
        await captureFrames(frames, async (f) => {
          if (f % 3 === 0) await sess.cdp.ev(`window.__rnpRec.stepRide()`);
        });
      } else if (w.kind === 'press') {
        info = await sess.cdp.ev(`window.__rnpRec.stagePress(${w.depth}, ${JSON.stringify(w.mount)})`);
        await captureFrames(frames, async (f) => {
          if (f % 5 === 0 || f === 120 || f === 280) await sess.cdp.ev(`window.__rnpRec.stepPress(${f})`);
        });
      } else if (w.kind === 'march') {
        info = await sess.cdp.ev(`window.__rnpRec.stageMarch()`);
        await captureFrames(frames, async (f) => {
          if (f % 4 === 0) await sess.cdp.ev(`window.__rnpRec.stepMarch(${f})`);
        });
      } else if (w.kind === 'town') {
        info = await sess.cdp.ev(`window.__rnpRec.stageTown()`);
        await captureFrames(frames, async (f) => {
          if (f === Math.round(10 * FPS)) await sess.cdp.ev(`window.__game.honourOpen = true;`);
        });
      } else if (w.kind.startsWith('battle_')) {
        const variant = w.kind.replace('battle_', '');
        info = await sess.cdp.ev(`window.__rnpRec.stageBattle(${JSON.stringify(variant)}, ${JSON.stringify({ siegePlane: w.siegePlane, siegeName: w.siegeName })})`);
        await captureFrames(frames, async (f) => {
          await sess.cdp.ev(`window.__rnpRec.stepBattle(${JSON.stringify(variant)}, ${f})`);
        });
      } else if (w.kind === 'wolf_bill') {
        info = await sess.cdp.ev(`window.__rnpRec.stageWolfBill()`);
        await captureFrames(frames, async (f) => {
          if (f === Math.round(7 * FPS)) await sess.cdp.ev(`window.__rnpRec.triggerWager()`);
        });
      } else if (w.kind === 'plates') {
        const seq = ['honour', 'powergraph', 'succession'];
        const per = Math.floor(frames / seq.length);
        for (let pi = 0; pi < seq.length; pi++) {
          await sess.cdp.ev(`window.__rnpRec.stagePlates(${JSON.stringify(seq[pi])})`);
          await captureFrames(pi === seq.length - 1 ? (frames - per * pi) : per);
        }
      } else if (w.kind === 'emperor') {
        info = await sess.cdp.ev(`window.__rnpRec.stageEmperor()`);
        await captureFrames(frames);
      } else if (w.kind === 'splashes') {
        const pages = ['tutorial1', 'tutorial2', 'battle', 'troops'];
        const per = Math.floor(frames / pages.length);
        for (let pi = 0; pi < pages.length; pi++) {
          await sess.cdp.ev(`window.__rnpRec.stageSplash(${JSON.stringify(pages[pi])})`);
          await captureFrames(pi === pages.length - 1 ? (frames - per * pi) : per);
        }
      } else if (w.kind === 'scores') {
        info = await sess.cdp.ev(`window.__rnpRec.stageSplash('scores')`);
        await captureFrames(frames);
      }

      const st = await sess.cdp.ev(`window.__rnpRec.stats()`);
      telemetry.push({ id: w.id, kind: w.kind, secs: w.secs, track: w.track, trackTitle: musInfo?.title, hudVis: hudVis.anyVisible, info, ...st });
      console.log(`  [${String(wi + 1).padStart(2, '0')}/${WAYPOINTS.length}] ${w.id.padEnd(23)} ${String(w.secs).padStart(4)}s · track=${w.track} ("${(musInfo?.title || '').slice(0, 32)}") · hud=${hudVis.anyVisible} · moves=${st.moves} casts=${st.casts}`);
      elapsedSec += w.secs;
    }

    if (pipe) await pipe.finish();

    const finalStats = await sess.cdp.ev(`window.__rnpRec.stats()`);
    const errs = sess.consoleErrors.length;
    const gateOk = errs === 0 && finalStats.moves >= 25 && finalStats.casts >= 4 && musicHudVerifiedCount === WAYPOINTS.length;

    const solverLog = {
      game: 'Riders of the Nine Planes',
      version: VERSION,
      takeSeed: formatSeed(TAKE_SEED),
      runSeed: formatSeed(RUN_SEED),
      dry: DRY,
      totalSecs: TOTAL_SECS,
      framesWritten,
      musicHudVerifiedCount,
      consoleErrors: sess.consoleErrors,
      phaseMarks,
      audioCues: audioCues.map((c) => ({ id: c.id, track: c.track, startSec: c.startSec, durationSec: c.durationSec })),
      telemetry,
      gateOk,
    };
    fs.writeFileSync(path.join(outBase, `solver-log-v${VERSION}.json`), JSON.stringify(solverLog, null, 2) + '\n');
    fs.writeFileSync(path.join(promoDir, `phase_marks_v${VERSION.replace(/\./g, '_')}.json`), JSON.stringify({ phaseMarks, takeSeed: formatSeed(TAKE_SEED), runSeed: formatSeed(RUN_SEED) }, null, 2) + '\n');

    console.log(`\nDRY/CAPTURE SUMMARY: frames=${framesWritten} (${(framesWritten / FPS).toFixed(1)}s) · moves=${finalStats.moves} · casts=${finalStats.casts} · musicHud=${musicHudVerifiedCount}/${WAYPOINTS.length} · errors=${errs} · gateOk=${gateOk}`);
    if (errs > 0) console.log('Console errors:', sess.consoleErrors.slice(0, 5));

    if (DRY) {
      if (!gateOk) process.exitCode = 1;
      return;
    }

    console.log('\nMixing multi-track Douglas P. Stoothoff soundtrack & muxing 16:9 + 4:3 MP4s...');
    mixTracksAndMux({
      videoOnlyMp4: videoOnly,
      cues: audioCues,
      totalSecs: TOTAL_SECS,
      out16x9: out16,
      out4x3: out43,
    });

    const a16 = auditVideo(out16);
    const a43 = auditVideo(out43);
    console.log(`16:9 AUDIT: ${a16.ok ? 'PASS' : 'FAIL'} · ${path.basename(out16)} (${a16.probe?.mb} MB, ${a16.probe?.duration}s)`);
    for (const c of a16.checks) if (!c.ok) console.log(`  FAIL ${c.name}: ${c.detail}`);
    console.log(`4:3  AUDIT: ${a43.ok ? 'PASS' : 'FAIL'} · ${path.basename(out43)} (${a43.probe?.mb} MB, ${a43.probe?.duration}s)`);
    for (const c of a43.checks) if (!c.ok) console.log(`  FAIL ${c.name}: ${c.detail}`);

    console.log('\nGenerating combined Y8 + Game Jolt + itch.io Catty-spec store art suite...');
    const art = buildStoreArtSuite(ROOT, {
      fromVideo: out16,
      outDir: promoDir,
      seed: TAKE_SEED,
      smooth: true,
      version: VERSION,
      slug: SLUG,
    });
    console.log(`STORE ART: ${art.writtenCount} images · contact sheet -> ${art.contactSheet}`);
    console.log(`PACK AUDIT: ${art.audit.ok ? 'PACK PASS' : 'PACK INCOMPLETE'}`);
    for (const c of art.audit.checks) console.log(`  ${c.ok ? 'ok ' : 'NOT'} ${c.name} :: ${c.detail}`);

    appendHistory(ROOT, 'Riders of the Nine Planes', {
      version: VERSION,
      takeN,
      takeSeed: formatSeed(TAKE_SEED),
      runSeed: formatSeed(RUN_SEED),
      tracks: chosenBgm,
      mounts: chosenMounts,
      branches: [planePick.siegePlane],
      mp4_16x9: path.basename(out16),
      mp4_4x3: path.basename(out43),
      contactSheet: art.contactSheet,
    });

    if (!gateOk || !a16.ok || !a43.ok || !art.audit.ok) process.exitCode = 1;
  } finally {
    await sess.cleanup();
    srv.server.close();
  }
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
