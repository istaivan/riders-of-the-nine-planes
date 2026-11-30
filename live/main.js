// Bootstrap. Mounts the canvas, starts the Game, opens the bridges that the
// music HUD and the three.js depth layer read from.
//
// No Rosebud runtime is referenced: ChatManager / ImageGenerator /
// ProgressLogger / OGP were CDN-hosted and are gone. This file boots offline.

import { Game } from './src/game.js';
import { audio } from './src/audio.js';
import { startDepthLayer } from './src/depth3d.js';
import { hydratePersist, flushAll, loadOptions, saveOptions } from './src/persist.js';
import { bootSteamExtra } from './src/steamextra.js';

function bootMark(pct, msg) {
  try {
    if (window.rnpBoot && window.rnpBoot.set) window.rnpBoot.set(pct, msg);
    if (window.dpsDesktop && window.dpsDesktop.progress) window.dpsDesktop.progress(pct / 100);
  } catch (_) { /* overlay is optional */ }
}

const container = document.getElementById('game-container');
const canvas = document.createElement('canvas');
canvas.id = 'game-canvas';
canvas.tabIndex = -1;
container.appendChild(canvas);

const game = await (async () => {
  bootMark(8, 'Opening the Register…');
  await hydratePersist();
  bootMark(24, 'The extra stables…');
  await bootSteamExtra();
  bootMark(40, 'Saddling…');
  const g = new Game(canvas);
  const opt = loadOptions();
  try { if (typeof opt.sfx === 'number') audio.setSfxVolume(opt.sfx); } catch (_) {}
  bootMark(90, 'The planes…');
  return g;
})();
window.__game = game;

// v10.90 — the AUTO control: the checkbox and its eagerness, remembered with the volumes.
try {
  const box = document.getElementById('auto-fire');
  const eager = document.getElementById('auto-eager');
  const label = document.getElementById('auto-label');
  if (box && eager) {
    const opt0 = loadOptions() || {};
    box.checked = !!opt0.autofire;
    if (Number.isFinite(opt0.autoEager)) eager.value = String(opt0.autoEager);
    const apply = () => {
      try { if (typeof game.setAutofire === 'function') game.setAutofire(box.checked, Number(eager.value)); } catch (_) { /* the bar is a convenience */ }
      if (label) label.classList.toggle('on', box.checked);
      try { const opt = loadOptions() || {}; opt.autofire = box.checked; opt.autoEager = Number(eager.value); saveOptions(opt); } catch (_) { /* remembered next time, if the store allows */ }
    };
    box.addEventListener('change', apply);
    eager.addEventListener('input', apply);
    // the bar's controls never keep the keyboard: a key after a click still rides
    for (const el of [box, eager]) el.addEventListener('change', () => { try { el.blur(); } catch (_) {} });
    apply();
  }
} catch (_) { /* no bar, no AUTO */ }
bootMark(100, 'Ride.');
try {
  if (window.rnpBoot && window.rnpBoot.done) window.rnpBoot.done();
  if (window.dpsDesktop && window.dpsDesktop.progress) window.dpsDesktop.progress(-1);
} catch (_) {}

if (window.dpsDesktop) {
  window.dpsDesktop.onFlush(() => {
    try {
      const opt = loadOptions();
      try {
        const mv = document.getElementById('music-vol');
        const sv = document.getElementById('sfx-vol');
        if (mv) opt.music = Number(mv.value) / 100;
        if (sv) opt.sfx = Number(sv.value) / 100;
      } catch (_) {}
      saveOptions(opt);
      if (typeof game.autosave === 'function') game.autosave();
      flushAll().then(() => window.dpsDesktop.flushed()).catch(() => window.dpsDesktop.flushed());
    } catch (_) {
      window.dpsDesktop.flushed();
    }
  });
  window.dpsDesktop.onStopMusic(() => {
    try {
      const m = window.RiderMusic;
      if (m && typeof m.halt === 'function') m.halt();
      else if (m && m.currentAudio) {
        m.currentAudio.pause();
        m.currentAudio.src = '';
      }
    } catch (_) { /* dying anyway */ }
  });
}

// ---------------------------------------------------------------------------
// THE MUSIC BRIDGE.
//
// MusicManager.js is a plain script with no import of the module graph, so the
// contract between them is this global. Phases map onto the music system's
// vocabulary: SPLASH | PLAYING | PAUSED | GAMEOVER.
// ---------------------------------------------------------------------------
window.RIDERGAME = {
  getState() {
    switch (game.state) {
      case 'play':
      case 'march':
      case 'town':
      case 'naval':
      case 'combat-view':
        return 'PLAYING';
      case 'paused':
      case 'naming':
      case 'files':
        return 'PAUSED';
      case 'initials':
      case 'dead':
      case 'death_cinematic':
        return 'GAMEOVER';
      default:
        return 'SPLASH';
    }
  },
  // Lets the music bed follow the descent — each plane pulls its own tracks,
  // and the March gets its own travelling-music pool, so crossing the overworld
  // sounds different from fighting on a plane.
  getPlane() {
    if (game.state === 'march') return 'march';
    return game.planeDef ? game.planeDef.id : null;
  },
  setSfxVolume(v) { audio.setSfxVolume(v); },
  unlock() { audio.unlock(); },
  // Handy for the console and for the UE5 bridge exporter.
  version() { return game.version; },
};

// ---------------------------------------------------------------------------
// THE DEPTH LAYER (three.js). Fails soft — if WebGL is unavailable, or three
// is missing, the game keeps its 2D backdrop and nothing else changes.
// ---------------------------------------------------------------------------
startDepthLayer(document.getElementById('depth-layer'), () => ({
  plane: game.planeDef,
  momentum: game.player ? game.player.mom : 0,
  momMax: game.mount ? game.mount.momMax : 5,
  depth: game.depth || 1,
  state: game.state,
  deathCinematic: game.deathCinematic,
}));
