// Steam gameplay trailer for Riders of the Nine Planes.
// Serves live/ (the web game), steps it one frame at a time, and writes
// a 1920x1080 30fps H.264 + AAC mp4. First six seconds are play, because
// Steam cuts the microtrailer from that window.
//
//   node tools/steam_trailer.mjs --sample
//   node tools/steam_trailer.mjs
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire('C:/Users/exede/AppData/Local/Temp/rnp-trailer-node/package.json');
const puppeteer = require('puppeteer-core');

const SAMPLE = process.argv.includes('--sample');
const FPS = 30;
const TOTAL = 1860; // 62s
const PORT = 8773;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const LIVE = path.join(root, 'live');
const FRAME_DIR = path.join(root, '_out', 'trailer-frames');
const SAMPLE_DIR = path.join(root, '_out', 'trailer-sample');
const STATUS = path.join(root, '_out', 'trailer-status.txt');
const OUT_DIR = path.join(root, 'Steamworks Stuff 2026-10-30', 'Trailer');
const OUT_MP4 = path.join(OUT_DIR, 'Riders of the Nine Planes - Gameplay Trailer.mp4');
const OUT_POSTER = path.join(OUT_DIR, 'Riders of the Nine Planes - Trailer Poster.jpg');
const MUSIC = path.join(LIVE, 'assets', 'music', 'bgm01.mp3');
const LOGO = path.join(root, 'Steamworks Stuff 2026-10-30', 'Library Assets', 'Library Logo 1280x720.png');

const SAMPLE_AT = [
  [60, '01-ride'],
  [150, '02-ride-later'],
  [220, '03-charge'],
  [360, '04-cavalier'],
  [500, '05-beware-still'],
  [560, '06-unhorsed-early'],
  [680, '07-unhorsed-late'],
  [780, '08-press'],
  [880, '09-friend'],
  [980, '10-breach'],
  [1120, '11-war'],
  [1220, '12-essence'],
  [1320, '13-noble'],
  [1410, '14-town'],
  [1560, '15-emperor'],
  [1760, '16-end'],
];

function status(line) {
  fs.mkdirSync(path.dirname(STATUS), { recursive: true });
  fs.appendFileSync(STATUS, line + '\n');
  process.stdout.write(line + '\n');
}

function beatOf(frame) {
  if (frame < 180) return 'ride';
  if (frame < 300) return 'charge';
  if (frame < 480) return 'cavalier';
  if (frame < 525) return 'beware';
  if (frame < 720) return 'unhorsed';
  if (frame < 1020) return 'press';
  if (frame < 1260) return 'war';
  if (frame < 1380) return 'noble';
  if (frame < 1440) return 'town';
  if (frame < 1680) return 'emperor';
  return 'end';
}

const director = async (logoB64) => {
  const g = window.__game;
  const { audio } = await import('./src/audio.js');
  const { MOUNTS, ENEMIES } = await import('./src/data.js');
  const { fieldScene } = await import('./src/cutaway.js');
  const FM = await import('./src/fieldminimap.js');
  audio.muted = true;
  try { if (audio.master) audio.master.gain.value = 0; } catch (e) { /* silent */ }
  try { if (audio.music && audio.music.pause) audio.music.pause(); } catch (e) { /* silent */ }
  const Game = g.constructor;
  if (Game && 'HUD_SAFE' in Game) Game.HUD_SAFE = 0;
  try { g.resize(); } catch (e) { /* layout */ }

  const boot = document.getElementById('boot-overlay');
  if (boot) boot.classList.add('done');
  const hud = document.getElementById('music-hud');
  if (hud) hud.style.display = 'none';

  const style = document.createElement('style');
  style.textContent = `
    #sell { position: fixed; inset: 0; z-index: 80; pointer-events: none;
      font-family: Georgia, "Times New Roman", serif; }
    #sell .chyron { position: absolute; left: 72px; bottom: 230px;
      text-shadow: 0 2px 16px rgba(0,0,0,0.9); max-width: 1500px; }
    #sell .kicker { color: #e8c268; font-weight: 700; letter-spacing: 0.22em; }
    #sell .line { color: #f4efe2; margin-top: 8px; }
    #sell .card { position: absolute; left: 0; right: 0; top: 12%;
      text-align: center; text-shadow: 0 3px 18px rgba(0,0,0,0.88); }
    #sell .card .kicker { font-size: 84px; letter-spacing: 0.18em; }
    #sell .card .line { font-size: 36px; color: #d7e4f2; letter-spacing: 0.02em; }
    #sell .slim { position: absolute; left: 0; right: 0; top: 64px; text-align: center;
      color: #f4efe2; font-size: 28px; letter-spacing: 0.04em;
      text-shadow: 0 2px 12px rgba(0,0,0,0.9); }
    #sell [hidden] { display: none !important; }
    #sell .end { position: absolute; inset: 0; background: #05060c;
      display: flex; flex-direction: column; align-items: center; justify-content: center; }
    #sell .end img { width: 980px; height: auto; }
    #sell .end .sub { color: #c8e9ff; font-size: 28px; margin-top: 14px; letter-spacing: 0.03em; }
    #sell .end .prog { color: #e8c268; font-size: 22px; letter-spacing: 0.38em; margin-top: 28px; }
  `;
  document.head.appendChild(style);
  const sell = document.createElement('div');
  sell.id = 'sell';
  sell.innerHTML = '<div class="chyron" hidden><div class="kicker"></div><div class="line"></div></div>'
    + '<div class="card" hidden><div class="kicker"></div><div class="line"></div></div>'
    + '<div class="slim" hidden></div>'
    + '<div class="end" hidden><img alt=""><div class="sub"></div><div class="prog"></div></div>';
  document.body.appendChild(sell);
  sell.querySelector('.end img').src = logoB64;

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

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
    g.deathCinematic = null;
    g.marchMsgTtl = 0;
    g.dropOpen = false;
    g.pendingLoot = null;
    g.lookPrompt = null;
    if (g.player && (g.player.hp | 0) <= 0) g.player.hp = g.player.hpMax || 20;
  }

  function ride(depth) {
    tidy();
    g.thoroughfare = null;
    g.depth = depth;
    g.zoom = 2.15;
    g.state = 'play';
    g._surveyPlane();
    g._populatePlane();
    const tiles = g.world && g.world.tiles;
    const foes = (g.enemies || []).filter((e) => e && !e.benign && tiles && tiles[e.y] && tiles[e.y][e.x] === 0);
    let placed = false;
    for (const foe of foes) {
      for (const [dx, dy] of [[-6, 1], [6, -1], [0, -6], [-5, 4], [5, 3], [-8, 0], [8, 0]]) {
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
    g.player.facing = 'right';
    if (g.bringCompanyTo) g.bringCompanyTo([g.player.x, g.player.y]);
    g.cam.x = g.player.x;
    g.cam.y = g.player.y;
    g.achToast = null;
    g.floats = [];
    g.flash = 0;
    g.planeBanner = 2.4;
    g.__casted = false;
    g.__aim = null;
    g.__stuck = 0;
  }

  function floorAt(x, y) {
    const tiles = g.world && g.world.tiles;
    return !!(tiles && tiles[y] && tiles[y][x] === 0);
  }

  const STEP = [['right', 1, 0], ['left', -1, 0], ['down', 0, 1], ['up', 0, -1]];
  const OPP = { right: 'left', left: 'right', up: 'down', down: 'up' };

  function actorAt(x, y) {
    for (const e of g.enemies || []) {
      if (e && !e.benign && e.x === x && e.y === y && (e.hp | 0) > 0) return true;
    }
    for (const f of g.folk || []) {
      if (f && f.alive !== false && f.x === x && f.y === y) return true;
    }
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
    const prev = new Map();
    prev.set(start, '');
    const order = [];
    if (facing && DIRS[facing]) order.push(facing);
    for (const [name] of STEP) if (name !== facing && name !== OPP[facing]) order.push(name);
    if (facing && OPP[facing]) order.push(OPP[facing]);
    let qi = 0;
    let hit = null;
    while (qi < q.length && qi < 8000) {
      const [x, y] = q[qi++];
      for (const name of order) {
        const [dx, dy] = DIRS[name];
        const nx = x + dx;
        const ny = y + dy;
        const k = nx + ',' + ny;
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
      const name = rec.slice(0, at);
      const parent = rec.slice(at + 1);
      if (parent === start) return name;
      k = parent;
    }
  }

  function chooseAim(facing) {
    const sx = g.player.x, sy = g.player.y;
    const floors = (g.world && g.world.floors) || [];
    const fx = facing === 'right' ? 1 : facing === 'left' ? -1 : 0;
    const fy = facing === 'down' ? 1 : facing === 'up' ? -1 : 0;
    const old = g.__aim;
    let best = null;
    let bestS = -1;
    const score = (allowBack) => {
      best = null; bestS = -1;
      for (let i = 0; i < floors.length; i += 5) {
        const x = floors[i][0], y = floors[i][1];
        if (!planeOpen(x, y) || actorAt(x, y)) continue;
        const dx = x - sx, dy = y - sy;
        const man = Math.abs(dx) + Math.abs(dy);
        if (man < 18 || man > 64) continue;
        if (old && Math.abs(x - old.x) + Math.abs(y - old.y) < 10) continue;
        const forward = dx * fx + dy * fy;
        if (!allowBack && facing && forward < 6) continue;
        let n = 0;
        for (const [, ox, oy] of STEP) if (planeOpen(x + ox, y + oy)) n++;
        if (n < 3) continue;
        const s = man + n * 4 + Math.max(0, forward);
        if (s > bestS) { bestS = s; best = { x, y }; }
      }
    };
    score(false);
    if (!best) score(true);
    return best;
  }

  function clearRideChrome() {
    g.cutscene = null;
    g.covetScene = null;
    g.dropOpen = false;
    g.kitOpen = false;
    g.pendingLoot = null;
    g.lookPrompt = null;
    g.audience = null;
    if (g.state !== 'play') g.state = 'play';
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
        g.__aim = next;
        g.__stuck = 0;
        const dx = next.x - g.player.x, dy = next.y - g.player.y;
        g.player.facing = Math.abs(dx) >= Math.abs(dy)
          ? (dx >= 0 ? 'right' : 'left')
          : (dy >= 0 ? 'down' : 'up');
      }
    }
    const goal = g.__aim;
    if (!goal) return;
    const walk = (x, y) => planeOpen(x, y) && !actorAt(x, y);
    const dir = nextDir(g.player.x, g.player.y, goal.x, goal.y, walk, g.player.facing || facing);
    if (!dir) { g.__stuck = (g.__stuck | 0) + 1; g.__aim = null; return; }
    const [dx, dy] = DIRS[dir];
    const nx = g.player.x + dx, ny = g.player.y + dy;
    const beyond = nextDir(nx, ny, goal.x, goal.y, walk, dir);
    const before = g.player.x + ',' + g.player.y;
    try { g.playerMove(dir); } catch (e) { /* a stride can refuse */ }
    clearRideChrome();
    if ((g.player.x + ',' + g.player.y) === before) g.__stuck = (g.__stuck | 0) + 1;
    else g.__stuck = 0;
    const max = (g.mount && g.mount.momMax) || 6;
    const straight = dir === g.player.facing && (beyond === dir || beyond == null);
    if (straight && !g.__casted && g.player.momentum >= Math.max(3, max - 1)) {
      try { g.cast(1); } catch (e) { /* the spell can refuse */ }
      g.__casted = true;
      clearRideChrome();
    }
    if (g.player.momentum < 2) g.__casted = false;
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
        if (man < 8 || man > 16) continue;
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

  function stepMarch() {
    const m = g.march;
    if (!m) return;
    holdMarch();
    const left = g.__maim ? Math.abs(g.__maim.x - m.x) + Math.abs(g.__maim.y - m.y) : 0;
    if (!g.__maim || left < 2) g.__maim = marchAim();
    if (!g.__maim) return;
    const dir = nextDir(m.x, m.y, g.__maim.x, g.__maim.y, marchSafe, null);
    if (!dir) { g.__maim = null; return; }
    const [dx, dy] = DIRS[dir];
    const nx = m.x + dx, ny = m.y + dy;
    if (!marchSafe(nx, ny)) { g.__maim = null; return; }
    m.x = nx;
    m.y = ny;
    holdMarch();
  }

  function findPocket() {
    const floors = (g.world && g.world.floors) || [];
    const offs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    let best = null;
    for (let i = 0; i < floors.length; i += 2) {
      const x = floors[i][0];
      const y = floors[i][1];
      const spots = [];
      for (const [dx, dy] of offs) {
        if (floorAt(x + dx, y + dy)) spots.push([x + dx, y + dy]);
      }
      if (spots.length >= 6 && (!best || spots.length > best.spots.length)) best = { x, y, spots };
    }
    return best;
  }

  function stageMog() {
    tidy();
    g.state = 'play';
    g.zoom = 5.4;
    const pocket = findPocket();
    if (!pocket) { window.__reel.err = 'no pocket'; return; }
    g.party = [];
    g.muster = [];
    g.player.x = pocket.x;
    g.player.y = pocket.y;
    g.player.facing = 'right';
    g.player.momentum = 0;
    g.player.hp = g.player.hpMax || g.player.hp || 20;
    g.cam.x = pocket.x;
    g.cam.y = pocket.y;
    const kinds = ['brigand', 'wolf', 'gloamstalker', 'magmahound', 'wraith', 'thornbeast', 'imp', 'deepcrawler'];
    const ring = [];
    g.enemies = [];
    pocket.spots.forEach((s, i) => {
      const proto = ENEMIES[kinds[i % kinds.length]];
      if (!proto) return;
      const e = {
        x: s[0], y: s[1], type: kinds[i % kinds.length],
        glyph: proto.glyph, color: proto.color, name: proto.name,
        hp: proto.hp, hpMax: proto.hp, atk: proto.atk,
        benign: false, ranged: false,
      };
      g.enemies.push(e);
      ring.push(e);
    });
    g.__ring = ring;
    g.floats = [];
    g.achToast = null;
    g.pushLog('You hold still... perilous.');
  }

  function unhorse() {
    const ring = g.__ring || [];
    g.party = [];
    g.muster = [];
    g._debugInvincible = false;
    g._turnHitsOnPlayer = ring.map((e) => ({
      attacker: e,
      name: e.name,
      glyph: e.glyph || 'x',
      color: e.color || '#ff5566',
      dmg: 7,
      x: e.x,
      y: e.y,
      dx: e.x - g.player.x,
      dy: e.y - g.player.y,
      dist: Math.hypot(e.x - g.player.x, e.y - g.player.y),
      ranged: false,
      heading: g.compassHeading(e.x - g.player.x, e.y - g.player.y),
    }));
    g.player.hp = 0;
    g.player.momentum = 0;
    try { g.die(); } catch (e) { window.__reel.err = String(e && e.message || e); }
    if (g.deathCinematic) g.deathCinematic.maxT = 9;
    if (g.state !== 'death_cinematic') window.__reel.err = 'death state ' + g.state;
  }

  function showMarch() {
    tidy();
    if (!g.march) g.enterMarch(true);
    else g.state = 'march';
    const m = g.march;
    if (m && m.seen) {
      for (let y = 0; y < m.h; y++) {
        for (let x = 0; x < m.w; x++) if (m.seen[y]) m.seen[y][x] = 1;
      }
    }
    g.marchMsgTtl = 0;
    g.zoom = 1.35;
    g.__maim = null;
    parkOnMarch();
    g.__marchKeep = g.march;
    g.__regionKeep = g.regionId;
    holdMarch();
  }

  function showField() {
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
    g.__orbit = FM.orbit;
    if (g.player) g.player.momentum = Math.max(4, g.player.momentum | 0);
    armNaphtha();
    plantNaphtha();
  }

  function showTown() {
    showMarch();
    const m = g.march;
    const city = (m && m.objects || []).find((o) => o && (o.kind === 'city' || o.kind === 'town' || o.kind === 'capital'));
    if (!city) { window.__reel.err = 'no town'; return; }
    try { g.enterTown(city, { x: city.x, y: city.y }); } catch (e) { window.__reel.err = String(e && e.message || e); }
  }

  function showEmperor() {
    tidy();
    g.party = g.party || [];
    try { g.beginCoronation({ by: 'unopposed', margin: 6 }); } catch (e) { window.__reel.err = String(e && e.message || e); }
    if (g.coronation) g.coronation.t = 0;
  }

  function hideSell() {
    for (const el of sell.children) el.hidden = true;
  }

  function chyron(kicker, line, sizeK, sizeL) {
    hideSell();
    const box = sell.querySelector('.chyron');
    box.hidden = false;
    box.querySelector('.kicker').textContent = kicker;
    box.querySelector('.kicker').style.fontSize = (sizeK || 34) + 'px';
    box.querySelector('.line').textContent = line;
    box.querySelector('.line').style.fontSize = (sizeL || 42) + 'px';
  }

  function card(kicker, line) {
    hideSell();
    const box = sell.querySelector('.card');
    box.hidden = false;
    box.querySelector('.kicker').textContent = kicker;
    box.querySelector('.line').textContent = line;
  }

  function bowKit(launcher, color) {
    return {
      worn: { hold: { name: launcher, launcher, mult: 3, glyph: '}', color: color || '#e8c268' } },
      pack: [{ ammo: launcher, count: 80, name: launcher }],
    };
  }

  function enlistBow(spec, x, y) {
    const who = g.enlist({
      name: spec.name, job: spec.job, glyph: 'p', color: spec.color,
      alive: true, hp: 48, hpMax: 48, atk: 5, rung: 5,
      x, y, behavior: 'skirmish',
    });
    who.kit = bowKit(spec.launcher, spec.color);
    const where = g.enlistFollower(who);
    who.x = x; who.y = y;
    return where;
  }

  function findClearing() {
    const floors = (g.world && g.world.floors) || [];
    let best = null, bestN = -1;
    for (let i = 0; i < floors.length; i += 4) {
      const x = floors[i][0], y = floors[i][1];
      let n = 0;
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) if (floorAt(x + dx, y + dy)) n++;
      }
      if (n > bestN) { bestN = n; best = { x, y, n }; }
    }
    return best;
  }

  function showPress() {
    ride(6);
    g.zoom = 1.48;
    g.party = [];
    g.muster = [];
    g.enemies = [];
    g._debugInvincible = true;
    const clear = findClearing();
    if (clear) {
      g.player.x = clear.x;
      g.player.y = clear.y;
    }
    g.player.hp = g.player.hpMax || 40;
    g.player.momentum = 3;
    g.player.facing = 'right';
    g.cam.x = g.player.x;
    g.cam.y = g.player.y;
    const bows = [
      { name: 'Ansel', job: 'archer', launcher: 'arrow', color: '#e8c268' },
      { name: 'Brid', job: 'arbalist', launcher: 'bolt', color: '#cfe3f2' },
      { name: 'Cwen', job: 'archer', launcher: 'arrow', color: '#f4efe2' },
      { name: 'Dunn', job: 'slinger', launcher: 'shot', color: '#d7b98a' },
    ];
    const posts = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    bows.forEach((spec, i) => {
      const [dx, dy] = posts[i];
      const x = g.player.x + dx, y = g.player.y + dy;
      if (floorAt(x, y)) enlistBow(spec, x, y);
    });
    const kinds = ['brigand', 'wolf', 'gloamstalker', 'wraith', 'imp', 'thornbeast', 'magmahound', 'deepcrawler'];
    let made = 0;
    for (let r = 3; r <= 6 && made < 32; r++) {
      for (let dy = -r; dy <= r && made < 32; dy++) {
        for (let dx = -r; dx <= r && made < 32; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if ((dx + dy + r) % 2 !== 0) continue;
          const x = g.player.x + dx, y = g.player.y + dy;
          if (!floorAt(x, y)) continue;
          const id = kinds[made % kinds.length];
          const proto = ENEMIES[id];
          if (!proto) continue;
          g.enemies.push({
            x, y, type: id, glyph: proto.glyph, color: proto.color, name: proto.name,
            hp: proto.hp, hpMax: proto.hp, atk: proto.atk, benign: false,
            ranged: !!proto.ranged, frozen: 8,
          });
          made++;
        }
      }
    }
    g.pastFriends = [{
      id: 'hale-kept-road', name: 'Hale of the Kept Road', kind: 'lesser',
      job: 'captain', glyph: 'p', color: '#8fd694', impressed: 8, regard: 6,
      alive: true, atk: 6, hp: 40, hpMax: 40, rung: 5,
    }];
    g.pendingUnexpectedFriend = null;
    g.__friend = null;
    g.__pressShots = (g.party || []).slice();
    g.floats = [];
    g.achToast = null;
    g.state = 'play';
  }

  function looseRetinue() {
    const who = (g.__pressShots || g.party || []).filter((c) => c && c.alive !== false);
    for (const c of who) {
      let best = null, bestS = -1;
      for (const e of g.enemies || []) {
        if (!e || e.benign || (e.hp | 0) <= 0) continue;
        if (e.x !== c.x && e.y !== c.y) continue;
        const d = Math.abs(e.x - c.x) + Math.abs(e.y - c.y);
        if (d < 2 || d > 8) continue;
        const s = 20 - d;
        if (s > bestS) { bestS = s; best = e; }
      }
      if (!best) {
        let bd = 99;
        for (const e of g.enemies || []) {
          if (!e || e.benign || (e.hp | 0) <= 0) continue;
          const d = Math.abs(e.x - c.x) + Math.abs(e.y - c.y);
          if (d < 2 || d > 7) continue;
          if (d < bd) { bd = d; best = e; }
        }
      }
      if (best) {
        try { g.companionShoot(c, best); } catch (e) { /* a shot can refuse */ }
      }
    }
  }

  function arriveFriend() {
    g.pendingUnexpectedFriend = null;
    try { g.queueUnexpectedFriend({ x: g.player.x, y: g.player.y }); } catch (e) { /* no friend yet */ }
    if (g.pendingUnexpectedFriend) {
      g.pendingUnexpectedFriend.dueTurn = g.turns | 0;
      try { g.tickUnexpectedFriend(); } catch (e) { /* the rift can wait */ }
    }
    const friend = (g.folk || []).find((f) => f && f.helpedDuskbreach);
    if (!friend) return;
    let spot = null;
    for (let r = 5; r <= 8 && !spot; r++) {
      for (let dy = -r; dy <= r && !spot; dy++) {
        for (let dx = -r; dx <= r && !spot; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = g.player.x + dx, y = g.player.y + dy;
          if (floorAt(x, y) && !actorAt(x, y)) spot = [x, y];
        }
      }
    }
    if (spot) {
      friend.x = spot[0]; friend.y = spot[1];
      const fx = (g.effects || []).find((e) => e && e.kind === 'breach' && e.good);
      if (fx) { fx.cx = spot[0]; fx.cy = spot[1]; fx.age = 0; fx.ttl = 2.4; }
    }
    friend.kit = bowKit('arrow', '#8fd694');
    friend.alive = true;
    g.__friend = friend;
    g.__pressShots = (g.party || []).concat([friend]);
    g.pendingUnexpectedFriend = { hold: true };
  }

  function openBreach() {
    g.pendingUnexpectedFriend = { hold: true };
    let made = 0;
    try { made = g.foeReliefArrives({ size: 18, warned: true, saidSize: 18 }) | 0; } catch (e) { made = 0; }
    if (made < 8) {
      const kinds = ['wraith', 'imp', 'gloamstalker', 'brigand', 'deepcrawler'];
      for (let i = 0; i < 16; i++) {
        const ang = i / 16 * Math.PI * 2;
        const x = g.player.x + Math.round(Math.cos(ang) * 7);
        const y = g.player.y + Math.round(Math.sin(ang) * 7);
        if (!floorAt(x, y)) continue;
        const id = kinds[i % kinds.length];
        const proto = ENEMIES[id];
        if (!proto) continue;
        g.enemies.push({
          x, y, type: id, glyph: proto.glyph, color: proto.color, name: proto.name,
          hp: proto.hp, hpMax: proto.hp, atk: proto.atk, benign: false, frozen: 6, relief: true,
        });
      }
    }
    g.pendingUnexpectedFriend = { hold: true };
    g.state = 'play';
    g.deathCinematic = null;
  }

  function armNaphtha() {
    const bf = g.cut3d && g.cut3d.bf;
    if (!bf) return;
    const pots = [
      { kind: 'quick_naphtha', color: '#ff5522', glyph: 'ô', name: 'quick-naphtha', variant: 'quick' },
      { kind: 'vitriol_grenado', color: '#2ecc71', glyph: 'ò', name: 'vitriol grenado', variant: 'vitriol' },
      { kind: 'sun_naphtha', color: '#fff59d', glyph: '☼', name: 'sun-pitch', variant: 'sun' },
      { kind: 'void_naphtha', color: '#b58fff', glyph: '·', name: 'void-naphtha', variant: 'void' },
      { kind: 'siphon_fuel', color: '#ffaa00', glyph: '≈', name: 'siphon fire', variant: 'siphon', style: 'beam' },
    ];
    let n = 0;
    for (const u of bf.units || []) {
      if (!u || !u.fig || n >= 4) continue;
      const pot = pots[n];
      u.fig.ranged = true;
      u.fig.kind = 4;
      u.fig.shot = {
        kind: pot.kind, glyph: pot.glyph, color: pot.color, naphtha: true,
        name: pot.name, style: pot.style || 'arc', variant: pot.variant,
      };
      u.outOfAmmo = false;
      u.ammo = 40;
      u.reload = 0.2;
      n++;
    }
    g.__lob = 0;
  }

  const NAPHTHA = [
    { kind: 'quick_naphtha', color: '#ff5522', name: 'quick-naphtha', variant: 'quick', style: 'arc' },
    { kind: 'vitriol_grenado', color: '#2ecc71', name: 'vitriol grenado', variant: 'vitriol', style: 'arc' },
    { kind: 'sun_naphtha', color: '#fff59d', name: 'sun-pitch', variant: 'sun', style: 'arc' },
    { kind: 'void_naphtha', color: '#b58fff', name: 'void-naphtha', variant: 'void', style: 'arc' },
    { kind: 'siphon_fuel', color: '#ffaa00', name: 'siphon fire', variant: 'siphon', style: 'beam' },
  ];

  function plantNaphtha() {
    const c3 = g.cut3d;
    const bf = c3 && c3.bf;
    const cam = c3 && c3.cam;
    if (!bf || !cam || !FM.lookPoint) return;
    const L = FM.lookPoint(cam);
    const heading = cam.heading || 0;
    const sh = Math.sin(heading), ch = Math.cos(heading);
    const rx = Math.cos(heading), rz = -Math.sin(heading);
    const flights = [];
    NAPHTHA.forEach((pot, i) => {
      const side = (i - 2) * 2.6;
      flights.push({
        x0: L.x - sh * 9 + rx * side, z0: L.z - ch * 7 + rz * side,
        x1: L.x + sh * 6 + rx * side * 0.35, z1: L.z + ch * 4 + rz * side * 0.35,
        kind: pot.kind, ink: pot.color, glyph: 'ô',
        naphtha: true, fire: true, name: pot.name, variant: pot.variant, style: pot.style,
      });
    });
    const left = (bf.left || []).filter((u) => u && u.men > 0);
    const right = (bf.right || []).filter((u) => u && u.men > 0);
    for (let i = 0; i < Math.min(left.length, right.length, 4); i++) {
      const pot = NAPHTHA[i % NAPHTHA.length];
      const from = left[i], to = right[(i + 2) % right.length];
      flights.push({
        x0: from.ax, z0: from.az, x1: to.ax, z1: to.az,
        kind: pot.kind, ink: pot.color, glyph: 'ô',
        naphtha: true, fire: true, name: pot.name, variant: pot.variant,
        style: pot.style,
      });
    }
    bf.flights = flights;
  }

  function surgeSpell(spellId) {
    const c3 = g.cut3d;
    const bf = c3 && c3.bf;
    const cam = c3 && c3.cam;
    if (!bf || !cam || bf.resolved) return;
    const book = {
      1: { name: 'Cinder Burst', shape: 'line', ink: '#ff8a3c', radius: 3.2, life: 1.8 },
      5: { name: 'Umbral Cleave', shape: 'line', ink: '#c39bff', radius: 3.6, life: 3.6 },
      12: { name: 'Ninefold Answer', shape: 'burst', ink: '#f2f0ff', radius: 4.4, life: 3.4, all: true },
    };
    const spec = book[spellId];
    if (!spec) return;
    g.essence = 8000;
    c3.nextSurge = { burns: c3.essenceBurns | 0, spellId, price: 8, mapPrice: 2 };
    try { g.spendEssenceInBattle(c3); } catch (e) { /* the field can refuse; the mark below still lands */ }
    const L = FM.lookPoint(cam);
    const heading = cam.heading || 0;
    const sh = Math.sin(heading), ch = Math.cos(heading);
    const now = bf.tacticalTime || 0;
    (bf.surges || (bf.surges = [])).push({
      side: 'left', unit: -1, at: now - 1.05,
      x0: L.x - sh * 8, z0: L.z - ch * 4,
      x: L.x + sh * 1.5, z: L.z + ch,
      shape: spec.shape, radius: spec.radius, ink: spec.ink, name: spec.name,
      spellId, all: !!spec.all, life: spec.life, mend: false,
    });
  }

  const mount = MOUNTS.find((m) => m.id === 'nightmare') || MOUNTS[0];
  g.newRun(mount, { seed: 8840 });
  for (let i = 0; i < 500 && g.state === 'booting'; i++) window.__pump();
  g.cutscene = null;
  g.covetScene = null;
  if (g.state === 'booting') throw new Error('boot did not finish');
  ride(0);
  try { g.getImg(g.planeDef && g.planeDef.floorTile); g.getImg(g.planeDef && g.planeDef.wallTile); } catch (e) { /* art */ }

  window.__reel = { beat: '', err: '', fieldScene, showTown };
  window.__trailerAct = (frame) => {
    const beat = (frame < 180) ? 'ride'
      : (frame < 300) ? 'charge'
      : (frame < 480) ? 'cavalier'
      : (frame < 525) ? 'beware'
      : (frame < 720) ? 'unhorsed'
      : (frame < 1020) ? 'press'
      : (frame < 1260) ? 'war'
      : (frame < 1380) ? 'noble'
      : (frame < 1440) ? 'town'
      : (frame < 1680) ? 'emperor'
      : 'end';
    const reel = window.__reel;
    if (reel.beat !== beat) {
      reel.beat = beat;
      if (beat === 'cavalier') ride(1);
      if (beat === 'beware') stageMog();
      if (beat === 'unhorsed') unhorse();
      if (beat === 'press') showPress();
      if (beat === 'war') showField();
      if (beat === 'noble') showMarch();
      if (beat === 'town') showTown();
      if (beat === 'emperor') showEmperor();
    }
    if (beat === 'ride' || beat === 'charge' || beat === 'cavalier') {
      if (frame % 3 === 0) stepRide();
    }
    if (beat === 'press') {
      const t = frame - 720;
      g.cam.x = g.player.x;
      g.cam.y = g.player.y;
      g.zoom = 1.48;
      g.state = 'play';
      g.deathCinematic = null;
      if (g.player && (g.player.hp | 0) < 8) g.player.hp = g.player.hpMax || 40;
      if (t === 90) arriveFriend();
      if (t === 180 || t === 240) openBreach();
      if (t % 5 === 0) looseRetinue();
    }
    if (beat === 'war' && g.cut3d && g.cut3d.cam && g.__orbit) {
      try { g.__orbit(g.cut3d.cam, 0.012); } catch (e) { /* cam */ }
      plantNaphtha();
      const u = frame - 1020;
      if (u === 24) surgeSpell(1);
      if (u === 158) surgeSpell(5);
      if (u === 176) surgeSpell(12);
    }
    if (beat === 'noble') {
      holdMarch();
      if (g.march && frame % 8 === 0) stepMarch();
    }
    hideSell();
    if (beat === 'charge') chyron('CHARGE', 'Speed is potential energy. Spend it in one spell.');
    else if (beat === 'cavalier') chyron('A CAVALIER', 'The ride begins on the open plane.');
    else if (beat === 'beware') card('BEWARE!', "If you're stationary, you're vulnerable.");
    else if (beat === 'unhorsed') {
      const slim = sell.querySelector('.slim');
      slim.hidden = false;
      slim.textContent = "If you're stationary, you're vulnerable.";
    } else if (beat === 'press' && frame < 810) chyron('THE PRESS', 'Hemmed in, the retinue looses.');
    else if (beat === 'press' && frame < 900) chyron('AN UNEXPECTED FRIEND', 'A name you kept comes through.');
    else if (beat === 'press') chyron('THE DUSKBREACH', 'The far side pours its host in.');
    else if (beat === 'war') chyron('THEN A WAR', 'The middle of the ride is a field of houses.');
    else if (beat === 'noble') chyron('A SMALL NOBLE', 'A holding. A house. A name on the march.');
    else if (beat === 'town') chyron('A SMALL NOBLE', 'The town keeps the house.');
    else if (beat === 'emperor') chyron('UNTIL YOU ARE EMPEROR', 'The late ride is for the throne.');
    else if (beat === 'end') {
      const end = sell.querySelector('.end');
      end.hidden = false;
      end.querySelector('.sub').textContent = 'A mounted-cavalier roguelike across the multiverse';
      end.querySelector('.prog').textContent = 'CAVALIER   ·   NOBLE   ·   EMPEROR';
    }
    return {
      beat,
      state: g.state,
      mom: g.player ? g.player.momentum : null,
      hp: g.player ? g.player.hp : null,
      foes: (g.enemies || []).length,
      flights: (g.cut3d && g.cut3d.bf && g.cut3d.bf.flights) ? g.cut3d.bf.flights.length : 0,
      surges: (g.cut3d && g.cut3d.bf && g.cut3d.bf.surges) ? g.cut3d.bf.surges.length : 0,
      err: reel.err || '',
      log: (g.log || []).slice(-2).join(' | '),
    };
  };
};

async function main() {
  fs.writeFileSync(STATUS, '');
  status(SAMPLE ? 'TRAILER SAMPLE START' : 'TRAILER START');
  const logoB64 = 'data:image/png;base64,' + fs.readFileSync(LOGO).toString('base64');
  const server = spawn('python', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {
    cwd: LIVE,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverErr = '';
  server.stderr.on('data', (d) => { serverErr += d; });
  await new Promise((r) => setTimeout(r, 400));

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--mute-audio',
      '--hide-scrollbars',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--force-device-scale-factor=1',
      '--autoplay-policy=no-user-gesture-required',
      '--window-size=1920,1080',
    ],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => {
      window.__rafQ = [];
      window.__clock = 0;
      window.requestAnimationFrame = (cb) => {
        window.__rafQ.push(cb);
        return 1;
      };
      window.__pump = () => {
        const q = window.__rafQ.splice(0, window.__rafQ.length);
        window.__clock += 1000 / 30;
        for (const cb of q) {
          try { cb(window.__clock); } catch (e) { window.__pumpErr = String(e && e.stack || e); }
        }
        return q.length;
      };
    });
    page.on('pageerror', (err) => status('PAGE ' + (err && err.message || err)));
    await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    const born = Date.now();
    let ready = false;
    while (Date.now() - born < 40000) {
      ready = await page.evaluate(() => !!(window.__game && window.__game.version));
      if (ready) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!ready) throw new Error('web game did not mount. ' + serverErr.slice(0, 400));
    const version = await page.evaluate(() => window.__game.version);
    status('TRAILER GAME ' + version);
    await page.evaluate(director, logoB64);
    await new Promise((r) => setTimeout(r, 900));
    await page.evaluate(() => { for (let i = 0; i < 8; i++) window.__pump(); });

    const outDir = SAMPLE ? SAMPLE_DIR : FRAME_DIR;
    fs.mkdirSync(outDir, { recursive: true });
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const want = SAMPLE ? new Map(SAMPLE_AT) : null;
    const last = SAMPLE ? SAMPLE_AT[SAMPLE_AT.length - 1][0] : TOTAL - 1;
    let posterSaved = false;
    for (let frame = 0; frame <= last; frame++) {
      const info = await page.evaluate((f) => {
        const snap = window.__trailerAct(f);
        window.__pump();
        return snap;
      }, frame);
      if (info && info.err) status('BEAT ' + info.beat + ' ERR ' + info.err);
      const shot = !SAMPLE || want.has(frame) || frame === 120;
      if (shot) {
        const file = SAMPLE
          ? path.join(outDir, (want.get(frame) || 'poster') + '.jpg')
          : path.join(outDir, String(frame).padStart(5, '0') + '.jpg');
        await page.screenshot({ type: 'jpeg', quality: frame === 120 ? 95 : 84, path: file });
        if (!SAMPLE && frame === 120) {
          fs.copyFileSync(file, OUT_POSTER);
          posterSaved = true;
        }
        if (SAMPLE && frame === 120) {
          fs.mkdirSync(OUT_DIR, { recursive: true });
          fs.copyFileSync(file, path.join(SAMPLE_DIR, 'poster-frame.jpg'));
        }
      }
      if (frame % 60 === 0) {
        status('TRAILER FRAME ' + frame + ' ' + (info && info.beat) + ' ' + (info && info.state)
          + ' mom=' + (info && info.mom) + ' foes=' + (info && info.foes)
          + ' fly=' + (info && info.flights) + ' surge=' + (info && info.surges));
      }
    }
    if (SAMPLE) {
      status('TRAILER SAMPLE OK');
      return;
    }
    if (!posterSaved) throw new Error('poster frame was not saved');
    status('TRAILER ENCODE');
    await encode();
    status('TRAILER DONE ' + OUT_MP4);
  } finally {
    try { await browser.close(); } catch (e) { /* closed */ }
    try { server.kill(); } catch (e) { /* closed */ }
  }
}

function encode() {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const args = [
      '-y',
      '-framerate', '30',
      '-i', path.join(FRAME_DIR, '%05d.jpg'),
      '-i', MUSIC,
      '-t', '62',
      '-filter:a', 'afade=t=in:st=0:d=0.5,afade=t=out:st=60.4:d=1.6,aformat=channel_layouts=stereo',
      '-vf', 'scale=in_range=full:out_range=limited,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-color_range', 'tv',
      '-colorspace', 'bt709',
      '-color_primaries', 'bt709',
      '-color_trc', 'bt709',
      '-profile:v', 'high',
      '-level', '4.2',
      '-b:v', '8000k',
      '-maxrate', '12000k',
      '-bufsize', '16000k',
      '-r', '30',
      '-c:a', 'aac',
      '-b:a', '256k',
      '-ac', '2',
      '-movflags', '+faststart',
      '-shortest',
      OUT_MP4,
    ];
    const ff = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    ff.stderr.on('data', (d) => { err += d; if (err.length > 4000) err = err.slice(-4000); });
    ff.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error('ffmpeg ' + code + ' ' + err.slice(-800)));
    });
  });
}

main().catch((err) => {
  status('TRAILER FAIL ' + (err && err.stack || err));
  process.exit(1);
});
