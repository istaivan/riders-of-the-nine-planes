// ============================================================================
// desktop/main.js — Electron wrap of live/. Riders of the Nine Planes.
//
// Photograph of live/: no second art path, no second index.html, no game
// code here. The host adds a window that never paints black, a single
// instance, F11, file saves, and an ORIGIN.
//
// THE ORIGIN (Write This Down / Rosebud-export lesson): win.loadFile() is
// file://, and Chromium fetch() refuses file:// — every fetch-based graft
// (wasm, house formats) would silently fall to its twin. A privileged custom
// scheme with supportFetchAPI gives the page a real origin.
//
// THIS PRODUCT DOES SAVE. Named journeys, the Register, the Hall, masteries
// and career honour land under %APPDATA%\riders-of-the-nine-planes\saves
// (measured 2026-11-10: Electron names the folder after package.json's `name`;
// 11.92 and earlier wrote "Riders of the Nine Planes" here, which no build ever used)
// so Steam Auto-Cloud can sync them. localStorage remains the web fallback.
// ============================================================================
const { app, BrowserWindow, Menu, ipcMain, shell, dialog, net, protocol, session } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const steamPad = require('./steam_input');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// V1251_OFFLINE_LOCKDOWN — Silence Chromium background networking, updater,
// telemetry, Safe Browsing, and remote feature endpoints so the desktop / Steam
// build makes ZERO unsolicited outbound network connections (Steamworks IPC via
// steam_api64.dll and local rnp://app fetches stay untouched).
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-client-side-phishing-detection');
app.commandLine.appendSwitch('disable-domain-reliability');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('disable-default-apps');
app.commandLine.appendSwitch('disable-breakpad');
app.commandLine.appendSwitch('no-pings');
app.commandLine.appendSwitch('metrics-recording-only');
app.commandLine.appendSwitch(
  'disable-features',
  'MediaRouter,DialMediaRouteProvider,AutofillServerCommunication,OptimizationHints,Translate,CertificateTransparencyComponentUpdater,InterestFeedContentSuggestions,NetworkPrediction,SafeBrowsingEnhancedProtection',
);
const OFFLINE_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none';";
const BLOCKED_PERMISSIONS = new Set(['geolocation', 'notifications', 'media', 'mediaKeySystem', 'background-sync', 'push', 'openExternal']);
const blockedExternalRequests = [];
function installOfflineFirewall(targetSession) {
  if (!targetSession || targetSession.__rnpOfflineLocked) return;
  targetSession.__rnpOfflineLocked = true;
  targetSession.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'ftp://*/*'] },
    (details, callback) => {
      if (blockedExternalRequests.length < 64) {
        blockedExternalRequests.push(String(details && details.url || 'unknown').slice(0, 240));
      }
      callback({ cancel: true });
    },
  );
  if (typeof targetSession.setPermissionRequestHandler === 'function') {
    targetSession.setPermissionRequestHandler((_wc, perm, cb) => cb(!BLOCKED_PERMISSIONS.has(perm)));
  }
  if (typeof targetSession.setPermissionCheckHandler === 'function') {
    targetSession.setPermissionCheckHandler((_wc, perm) => !BLOCKED_PERMISSIONS.has(perm));
  }
}
// V1184_STEAM_OVERLAY — OPT-IN, off by default. Steam's overlay (Shift+Tab, the honour
// toasts) cannot draw into an Electron window whose GPU is a separate process. These are
// the two switches steamworks.js's electronEnableSteamOverlay sets. They are NOT on by
// default because no agent has run this build under the Steam client: set the Steam
// launch option `--steam-overlay` (or RNP_STEAM_OVERLAY=1), look, and decide.
if (process.env.RNP_STEAM_OVERLAY === '1' || process.argv.includes('--steam-overlay')) {
  app.commandLine.appendSwitch('in-process-gpu');
  app.commandLine.appendSwitch('disable-direct-composition');
}

const LIVE = path.join(__dirname, '..', 'live');
const SCHEME = 'rnp';
const ORIGIN = `${SCHEME}://app`;
const PARTITION = 'persist:rnp';
const PROBE = process.env.RNP_PROBE === '1';
// v8.74 — SHOTS: RNP_SHOTS=<dir> photographs every ledger plate, every tab,
// the city screen and the bar's breakdown into <dir>/*.png, then exits. Off
// unless the variable is set (tools/plate_shots.mjs). For an agent that can
// read images: the plates as a player sees them, not as a harness counts them.
const SHOTS = process.env.RNP_SHOTS || '';
// v9.20 — RNP_SHOTS_SCRIPT=<file.js>: a scene script that sets window.__shotSteps
// (each { run() -> name, wait?: ms }) and evaluates to their count. Replaces the
// plate tour for that run only, so any visual can be photographed.
const SHOTS_SCRIPT = process.env.RNP_SHOTS_SCRIPT || '';
// V1133_SCRATCH_USERDATA — probes and shots never touch the player's saves,
// Hall, Register or mount record: they get a throwaway userData of their own.
if (PROBE || SHOTS || SHOTS_SCRIPT) {
  // V1145_SCRATCH_APPDATA — appData too, in a plain-English ASCII folder made
  // before the path is set (ELECTRON_DESKTOP_PLAYBOOK, mandatory directory rule).
  const scratchAppData = path.join(require('os').tmpdir(), `rnp-agent-appdata-${process.pid}`);
  try { fs.mkdirSync(scratchAppData, { recursive: true }); app.setPath('appData', scratchAppData); } catch (_) { /* userData below still keeps the saves apart */ }
  app.setPath('userData', path.join(require('os').tmpdir(), `rnp-agent-userdata-${process.pid}`));
}
const SAVE_DIR = path.join(app.getPath('userData'), 'saves');

// v9.44 — ERROR CAPTURE. An uncaught JavaScript error used to surface only
// as Electron's own separate dialog box, and dismissing the box destroyed
// the only copy of the stack (Douglas saw exactly that box once, with no
// text left anywhere to diagnose). Now every main-process uncaught error,
// renderer error, unhandled rejection, failed load and dead renderer is
// appended FIRST to saves/error.log, and the dialog names that file. The
// log rotates once past half a megabyte so it cannot grow without bound.
const ERROR_LOG = path.join(SAVE_DIR, 'error.log');
function logError(kind, err, extra) {
  try {
    fs.mkdirSync(SAVE_DIR, { recursive: true });
    try {
      if (fs.statSync(ERROR_LOG).size > 512 * 1024) {
        try { fs.unlinkSync(ERROR_LOG + '.old'); } catch (_) {}
        fs.renameSync(ERROR_LOG, ERROR_LOG + '.old');
      }
    } catch (_) { /* no log yet */ }
    const body = err && err.stack ? err.stack : String((err && err.message) || err || '');
    const line = `[${new Date().toISOString()}] ${kind} (v${app.getVersion()})\n${String(body).slice(0, 4000)}`
      + (extra ? `\n${String(extra).slice(0, 1000)}` : '') + '\n---\n';
    fs.appendFileSync(ERROR_LOG, line, 'utf8');
  } catch (_) { /* logging must never become the next error */ }
}
process.on('uncaughtException', (err) => {
  logError('main-uncaught', err);
  try {
    dialog.showErrorBox('Riders of the Nine Planes — an error was logged',
      `A JavaScript error occurred and was saved to:\n${ERROR_LOG}\n\n${(err && err.message) || err}`);
  } catch (_) {}
  // Not killed: Electron's own default keeps running after the box, and an
  // exit here could cost the player an unsaved run.
});
process.on('unhandledRejection', (err) => { logError('main-unhandled-rejection', err); });

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const wins = BrowserWindow.getAllWindows();
    if (wins[0]) {
      if (wins[0].isMinimized()) wins[0].restore();
      wins[0].focus();
    }
  });
}

function ensureSaves() {
  fs.mkdirSync(SAVE_DIR, { recursive: true });
}

function atomicWrite(filePath, json) {
  ensureSaves();
  const tmp = filePath + '.tmp';
  const bak = filePath + '.bak';
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeSync(fd, json, 'utf8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  if (fs.existsSync(filePath)) {
    try { fs.rmSync(bak, { force: true }); } catch { /* keep going */ }
    try { fs.renameSync(filePath, bak); } catch { /* keep going */ }
  }
  fs.renameSync(tmp, filePath);
}

function readWithBackup(filePath) {
  const tryRead = (p) => {
    try { return fs.readFileSync(p, 'utf8'); } catch { return null; }
  };
  const main = tryRead(filePath);
  if (main != null) {
    try { JSON.parse(main); return main; } catch { /* fall through to bak */ }
  }
  const bak = tryRead(filePath + '.bak');
  if (bak != null) {
    try { JSON.parse(bak); return bak; } catch { return null; }
  }
  return main;
}

function safeName(name) {
  return String(name).replace(/[^a-z0-9._-]/gi, '_');
}

ipcMain.handle('dps-save', (_e, name, json) => {
  const safe = safeName(name);
  const filePath = path.join(SAVE_DIR, safe);
  atomicWrite(filePath, json);
  return { ok: true, path: filePath, bytes: Buffer.byteLength(json), at: Date.now() };
});

ipcMain.handle('dps-load', (_e, name) => {
  const safe = safeName(name);
  return readWithBackup(path.join(SAVE_DIR, safe));
});

ipcMain.handle('dps-list', () => {
  ensureSaves();
  try {
    return fs.readdirSync(SAVE_DIR).filter((n) => n.endsWith('.json') && !n.endsWith('.bak.json'));
  } catch {
    return [];
  }
});

ipcMain.handle('dps-userdata', () => app.getPath('userData'));
ipcMain.handle('dps-packaged', () => app.isPackaged);

const LISTEN_HOST = new Set([
  'open.spotify.com', 'play.spotify.com', 'spotify.com', 'www.spotify.com',
  'soundcloud.com', 'www.soundcloud.com', 'm.soundcloud.com', 'on.soundcloud.com',
  'tidal.com', 'www.tidal.com', 'listen.tidal.com',
  'music.apple.com', 'itunes.apple.com',
  'music.amazon.com', 'www.amazon.com', 'amazon.com',
  'geo.music.apple.com',
]);

function listenSafe(raw) {
  let u;
  try { u = new URL(String(raw || '')); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.toLowerCase();
  if (!LISTEN_HOST.has(host)) return null;
  u.hash = '';
  return u.toString();
}

function spotifyAppUri(httpsUrl) {
  try {
    const u = new URL(httpsUrl);
    if (!u.hostname.endsWith('spotify.com')) return null;
    const m = u.pathname.match(/^\/(track|album|artist|playlist)\/([A-Za-z0-9]+)/);
    if (!m) return null;
    return 'spotify:' + m[1] + ':' + m[2];
  } catch { return null; }
}

let lastListenAt = 0;
ipcMain.handle('dps-open-listen', async (e, raw, label) => {
  if (steamSituation().underSteam) return { ok: false, reason: 'under-steam' };   // V1193_UNDER_STEAM -- the bar does not leave Steam
  const url = listenSafe(raw);
  if (!url) return { ok: false, reason: 'not-a-listen-page' };
  const now = Date.now();
  if (now - lastListenAt < 1200) return { ok: false, reason: 'slow-down' };
  const win = BrowserWindow.fromWebContents(e.sender) || BrowserWindow.getAllWindows()[0];
  const name = String(label || 'that service').replace(/[^\w ./-]/g, '').slice(0, 40) || 'that service';
  const pick = await dialog.showMessageBox(win || undefined, {
    type: 'question',
    buttons: ['Open in browser', 'Stay here'],
    defaultId: 0,
    cancelId: 1,
    noLink: true,
    title: 'Listen on ' + name,
    message: 'Open this page in your browser?',
    detail: 'Riders of the Nine Planes keeps playing its own copy of the track. This is a normal visit in your browser (or the service app if you have it) — not a stream inside the game.',
  });
  if (pick.response !== 0) return { ok: false, reason: 'cancelled' };
  lastListenAt = now;
  const native = spotifyAppUri(url);
  if (native) {
    try {
      await shell.openExternal(native);
      return { ok: true, via: 'app' };
    } catch { /* fall through to https */ }
  }
  await shell.openExternal(url);
  return { ok: true, via: 'browser' };
});

ipcMain.on('dps-progress', (_e, pct) => {
  const win = BrowserWindow.getAllWindows()[0];
  if (!win || win.isDestroyed()) return;
  const n = Number(pct);
  if (!Number.isFinite(n) || n < 0) win.setProgressBar(-1);
  else win.setProgressBar(Math.max(0, Math.min(1, n)));
});

const STEAM_IDLE = { active: false, family: 'xbox', pressed: {}, move: { x: 0, y: 0 }, verb: { x: 0, y: 0 } };
// V1193_UNDER_STEAM -- was this process launched by Steam, and on what? Steam sets SteamClientLaunch /
// SteamGameId for a game it starts, SteamDeck=1 on a Deck and SteamTenfoot=1 in Big Picture. `attached`
// is the bridge's own word (it can be false under Steam on a machine without the Visual C++ runtime).
// RNP_UNDER_STEAM=1 / RNP_DECK=1 stage it for a photograph; a probe never inits Steam.
function steamSituation() {
  let attached = false;
  try { attached = !!steamPad.status().attached; } catch (_) { /* no bridge */ }
  const env = process.env;
  const deck = env.SteamDeck === '1' || env.RNP_DECK === '1';
  const bigPicture = env.SteamTenfoot === '1';
  const underSteam = attached || deck || bigPicture || env.SteamClientLaunch === '1' || !!env.SteamGameId || env.RNP_UNDER_STEAM === '1';
  return { attached, deck, bigPicture, underSteam };
}
ipcMain.on('rnp-steam-status', (ev) => { ev.returnValue = steamSituation(); });
ipcMain.on('rnp-steam-input', (ev, mode) => {
  try { ev.returnValue = steamPad.poll(mode); }
  catch (_) { ev.returnValue = STEAM_IDLE; }
});
ipcMain.on('rnp-steam-achieve', (_ev, id) => {
  try { steamPad.unlock(id); } catch (_) {}
});

let flushed = false;
ipcMain.handle('dps-flushed', () => {
  setImmediate(() => app.quit());
  return true;
});
// V1183_LEAVE_WINDOW — the in-saddle exit. app.quit() runs before-quit,
// which still stops the music and asks the ride to save. Setting flushed
// here would skip that save.
ipcMain.handle('dps-quit', () => {
  app.quit();
  return true;
});
app.on('before-quit', (e) => {
  if (flushed) return;
  const win = BrowserWindow.getAllWindows()[0];
  if (!win || win.isDestroyed()) return;
  e.preventDefault();
  flushed = true;
  win.webContents.send('dps-music-stop');
  win.webContents.send('dps-flush');
  setTimeout(() => app.quit(), 1500);
});

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg', // V1166_PLAYED_AUDIO — libopus writes an ogg page
  '.flac': 'audio/flac',
  '.webmanifest': 'application/manifest+json',
  '.glsl': 'text/plain; charset=utf-8',
  '.py': 'text/plain; charset=utf-8',
  '.pax': 'application/octet-stream',
  '.sld': 'application/octet-stream',
  '.doi': 'application/octet-stream',
  '.doa': 'application/octet-stream',
  '.qoi': 'application/octet-stream',
  '.iff': 'application/octet-stream',
  '.gld': 'application/octet-stream',
  '.tld': 'application/octet-stream',
  '.ndc': 'application/octet-stream',
  '.bin': 'application/octet-stream',
  '.map': 'application/json',
};

function resolveLive(pathname) {
  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.join(LIVE, requested);
  const rel = path.relative(LIVE, filePath);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return filePath;
}

async function handleScheme(request) {
  const url = new URL(request.url);
  if (url.host !== 'app') return new Response('', { status: 403 });
  const filePath = resolveLive(decodeURIComponent(url.pathname || '/'));
  if (!filePath) return new Response('', { status: 403 });
  try {
    const stat = fs.statSync(filePath);
    const resolved = stat.isDirectory() ? path.join(filePath, 'index.html') : filePath;
    const res = await net.fetch(pathToFileURL(resolved).toString());
    const type = MIME[path.extname(resolved).toLowerCase()];
    if (!type) return res;
    const headers = new Headers(res.headers);
    headers.set('Content-Type', type);
    if (path.extname(resolved).toLowerCase() === '.html') {
      headers.set('Content-Security-Policy', OFFLINE_CSP);
    }
    return new Response(res.body, { status: res.status, headers });
  } catch (_e) {
    return new Response('', { status: 404 });
  }
}

function iconPath() {
  const desk = path.join(__dirname, 'icon.png');
  if (fs.existsSync(desk)) return desk;
  const live = path.join(LIVE, 'assets', 'icon-512.png');
  if (fs.existsSync(live)) return live;
  return undefined;
}

function createWindow() {
  const ses = session.fromPartition(PARTITION);
  installOfflineFirewall(session.defaultSession);
  installOfflineFirewall(ses);
  ses.protocol.handle(SCHEME, handleScheme);
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 540,
    backgroundColor: '#07070c',
    autoHideMenuBar: true,
    show: false,
    icon: iconPath(),
    title: 'Riders of the Nine Planes',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      session: ses,
      backgroundThrottling: false,
    },
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => {
    if (PROBE) return;
    const where = steamSituation();   // V1193_UNDER_STEAM -- a Deck and Big Picture are full-screen places
    if ((where.deck || where.bigPicture) && !SHOTS && !SHOTS_SCRIPT) { try { win.setFullScreen(true); } catch (_) { /* windowed still plays */ } }
    win.show();
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    const safe = steamSituation().underSteam ? null : listenSafe(url);   // V1193_UNDER_STEAM
    if (safe) shell.openExternal(safe);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (ev, url) => {
    if (!String(url).startsWith(ORIGIN)) ev.preventDefault();
  });
  win.webContents.on('will-redirect', (ev, url) => {
    if (!String(url).startsWith(ORIGIN)) ev.preventDefault();
  });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') win.setFullScreen(!win.isFullScreen());
    if (input.key === 'F12' && !app.isPackaged) win.webContents.toggleDevTools();
  });

  // v9.44 — renderer errors are trapped in every mode, not just the probe:
  // window.onerror and unhandled rejections forward through the console
  // with a [renderer-error] tag, and the listener on app below files them.
  win.webContents.on('dom-ready', () => {
    win.webContents.executeJavaScript(`
      if (!window.__rnpErrorTrap) {
        window.__rnpErrorTrap = true;
        window.addEventListener('error', (e) => {
          console.error('[renderer-error] ' + (e.message || 'error') + ' @ '
            + (e.filename || '') + ':' + (e.lineno || 0) + ' '
            + ((e.error && e.error.stack) || ''));
        });
        window.addEventListener('unhandledrejection', (e) => {
          const r = e.reason || {};
          console.error('[renderer-error] unhandledrejection ' + (r.stack || r.message || r));
        });
      }`).catch(() => {});
  });
  win.webContents.on('render-process-gone', (_ev, details) => {
    logError('render-process-gone', new Error((details && details.reason) || 'gone'),
      `exitCode=${details && details.exitCode}`);
    try {
      dialog.showErrorBox('Riders of the Nine Planes — the renderer stopped',
        `The renderer stopped (${(details && details.reason) || 'gone'}). Details were saved to:\n${ERROR_LOG}`);
    } catch (_) {}
  });
  win.webContents.on('preload-error', (_ev, p, err) => { logError('preload-error', err, p); });
  win.webContents.on('did-fail-load', (_ev, code, desc, url) => {
    logError('did-fail-load', new Error(`${code} ${desc}`), url);
  });

  if (PROBE) {
    win.webContents.on('console-message', (ev, _lvl, legacyMsg) => {
      const msg = ev && typeof ev.message === 'string' ? ev.message : legacyMsg;
      if (/^\[(poly|renderer-error)/.test(msg) || /Content Security Policy/i.test(msg)) {
        process.stdout.write(msg + '\n');
      }
    });
    win.webContents.on('did-finish-load', async () => {
      const rawReport = await win.webContents.executeJavaScript(`
        new Promise((ok) => {
          const t0 = Date.now();
          (async function wait() {
            const g = window.__game;
            const p = window.polyitch || null;
            const pyReady = !!(p && p.modules && p.modules.python);
            if (g && g.version && (pyReady || Date.now() - t0 > 3500)) {
              const pi = p || { loaded: [], failed: [], modules: {} };
              ok(JSON.stringify({
                version: ${JSON.stringify(app.getVersion())},
                origin: location.origin,
                game: g.version,
                loaded: pi.loaded || [],
                failed: pi.failed || [],
                kernel: (window.RIDER_KERNEL && window.RIDER_KERNEL.source) || null,
                desk: !!(window.dpsDesktop),
                offlineLockdown: true,
                pythonOffline: !!(pi.modules && pi.modules.python && pi.modules.python.offline),
                pythonSelfCheck: (pi.modules && pi.modules.python && typeof pi.modules.python.selfCheck === 'function') ? pi.modules.python.selfCheck() : ['python-not-ready'],
                checks: { fieldPad: (await import('./src/mobile.js')).selfCheck(), /* V1193_FIELD_SMOKE */ councilContinuity: (await import('./src/downfall.js')).selfCheck(), thoroughfares: (await import('./src/thoroughfares.js')).selfCheck(), heirs: (await import('./src/heirs.js')).selfCheck() }, // V1144_RELAY V1176_COUNCIL_CONTINUITY
              }));
            } else if (Date.now() - t0 > 12000) ok(JSON.stringify({ error: 'boot timeout' }));
            else setTimeout(wait, 50);
          })();
        })`, true).catch((e) => JSON.stringify({ error: String(e) }));
      let finalReport = rawReport;
      try {
        const parsed = JSON.parse(rawReport);
        parsed.blockedNetCount = blockedExternalRequests.length;
        parsed.blockedNet = blockedExternalRequests.slice();
        finalReport = JSON.stringify(parsed);
      } catch (_) {}
      process.stdout.write('PROBE ' + finalReport + '\n');
      app.exit(0);
    });
  }

  if (SHOTS) {
    win.webContents.on('did-finish-load', async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      try {
        fs.mkdirSync(SHOTS, { recursive: true });
        await win.webContents.executeJavaScript(`new Promise((ok) => { const t0 = Date.now(); (function w() { if (window.__game && window.__game.version) ok(1); else if (Date.now() - t0 > 15000) ok(0); else setTimeout(w, 50); })(); })`, true);
        const count = SHOTS_SCRIPT
          ? await win.webContents.executeJavaScript(fs.readFileSync(SHOTS_SCRIPT, 'utf-8'), true)
          : await win.webContents.executeJavaScript("\nwindow.__shotsReady = (async () => {\n  const g = window.__game;\n  const { MOUNTS } = await import('./src/data.js');\n  const { regionsOf } = await import('./src/reach.js');\n  g.newRun(MOUNTS[0]);\n  let n = 0; while (g.state === 'booting' && n++ < 600) g.tickBoot();\n  g.cutscene = null;\n  g.grantParcel('the photographer');\n  const R = regionsOf(g.reach, 'reach');\n  for (const r of R.slice(0, 2)) {\n    g.regionId = r.id; g.march = null; g.enterMarch(true);\n    for (const c of g.march.objects.filter((o) => o.kind === 'city' && o.faction).slice(0, 2)) g.takeTown(c, null);\n  }\n  g.coin = 400; g.stores = { grain: 90, iron: 30, salt: 20, remounts: 6, parchment: 8 };\n  g.refreshClientSouls();\n  const t = g.ascent.clients[0];\n  if (t) { t.focus = 'trade'; t.specialists = { artisan: 2, administrator: 1 }; }\n  const steps = [];\n  const pages = ['dominion', 'stores', 'exchequer', 'arsenal', 'demesne', 'house', 'muster', 'enterprise', 'board', 'succession', 'lineage'];\n  for (const page of pages) {\n    for (const k of ['1', '2', '3', '4']) {\n      steps.push({ run: () => { g.cityOpen = null; g._barHoverKey = null; g.dominionPage = page; g.ledgerKey(k); return \`plate-${page}-${g.ledgerState(page).tab}\`; } });\n    }\n  }\n  steps.push({ run: () => { g.dominionPage = 'dominion'; g.ledgerState('dominion').tab = 'towns'; g.openCity(0); return 'city-screen'; } });\n  for (const k of ['grain', 'coin']) {\n    steps.push({ run: () => { g.cityOpen = null; g.dominionPage = null; g._barHoverKey = \`store:${k}\`; g.mx = g.vw - 160; g.my = 12; return \`bar-hover-${k}\`; } });\n  }\n  steps.push({ run: () => { g._barHoverKey = null; g.dominionPage = null; return 'march'; } });\n  window.__shotSteps = steps;\n  return steps.length;\n})();\n" + '; window.__shotsReady', true);
        const made = [];
        for (let i = 0; i < count; i++) {
          const name = await win.webContents.executeJavaScript(`(() => { try { return window.__shotSteps[${i}].run(); } catch (e) { return 'error-${i}-' + String(e && e.message || e).replace(/[^a-z0-9]+/gi, '-').slice(0, 40); } })()`, true);
          const ms = await win.webContents.executeJavaScript(`(() => { const s = window.__shotSteps[${i}]; return (s && s.wait) | 0; })()`, true);
          await wait(ms || 260);
          // v10.92 — the shot runner photographs the frame as it is now: a hidden window repaints on request
          try { win.webContents.invalidate(); } catch (_) { /* older Electron: capture as before */ }
          await wait(120);
          const img = await win.webContents.capturePage();
          fs.writeFileSync(path.join(SHOTS, `${String(i).padStart(2, '0')}-${name}.png`), img.toPNG());
          made.push(name);
        }
        process.stdout.write('SHOTS ' + JSON.stringify({ dir: SHOTS, count: made.length, names: made }) + '\n');
      } catch (e) {
        process.stdout.write('SHOTS ' + JSON.stringify({ error: String(e && e.stack || e) }) + '\n');
      }
      app.exit(0);
    });
  }

  win.loadURL(`${ORIGIN}/`);
}

// v9.44 — console errors from the renderer are filed in every mode. The
// listener lives outside the probe block (which only forwards [poly lines
// to stdout) so a shipped player's error is kept too.
app.on('web-contents-created', (_ev, contents) => {
  contents.on('console-message', (ev, _lvl, legacyMsg) => {
    const msg = ev && typeof ev.message === 'string' ? ev.message : legacyMsg;
    const lvl = ev && ev.level != null ? ev.level : _lvl;
    const isError = lvl === 'error' || lvl === 3 || /^\[renderer-error\]/.test(msg || '');
    if (isError && msg) logError('renderer-console', new Error(msg));
  });
});
app.whenReady().then(() => {
  createWindow();
  // Shots and probes stay off Steam so a photograph cannot init the client.
  if (PROBE || SHOTS || SHOTS_SCRIPT) return;
  try { steamPad.boot(); } catch (_) { /* Gamepad API remains the pad */ }
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
