// ============================================================================
// Steam Input for Riders of the Nine Planes.
//
// Lives in the main process. The renderer is sandboxed and only receives a
// plain snapshot. When Steam is not running, or the action manifest has not
// been accepted yet, poll() says active:false and the game keeps the
// Gamepad API (Xbox, DualShock USB / Bluetooth, DualSense USB).
//
// Never 480. The integer is steam/APPID, the store item created 2026-10-30.
// ============================================================================
const fs = require('fs');
const path = require('path');

const ACTIONS = [
  'Confirm', 'Back', 'Wait', 'Look', 'Prev', 'Next', 'Pickup', 'Loose',
  'Help', 'Pause', 'Kit', 'Honour', 'Up', 'Down', 'Left', 'Right', 'Touch', 'Map',
];
const MENU_MODES = new Set([
  'title', 'splash', 'files', 'naming', 'initials', 'paused', 'dead',
  'coronation', 'interregnum_defeat', 'shuffle', 'booting',
]);

const TYPE_FAMILY = {
  XBox360Controller: 'xbox',
  XBoxOneController: 'xbox',
  GenericGamepad: 'xbox',
  SteamController: 'xbox',
  SteamDeckController: 'xbox',
  PS4Controller: 'dualshock',
  PS3Controller: 'dualshock',
  PS5Controller: 'dualsense',
};

function readAppId() {
  const fromEnv = parseInt(process.env.RNP_APPID || '', 10);
  if (fromEnv && fromEnv !== 480) return fromEnv;
  const file = path.join(__dirname, '..', 'steam', 'APPID');
  try {
    const n = parseInt(String(fs.readFileSync(file, 'utf8')).trim(), 10);
    if (n && n !== 480) return n;
  } catch (_) { /* no file yet */ }
  return 0;
}

function manifestPath() {
  const beside = path.join(path.dirname(process.execPath), 'steam', 'input', 'actions.vdf');
  if (fs.existsSync(beside)) return beside;
  const dev = path.join(__dirname, '..', 'steam', 'input', 'actions.vdf');
  if (fs.existsSync(dev)) return dev;
  return null;
}

function familyOf(type) {
  const key = typeof type === 'string' ? type : '';
  return TYPE_FAMILY[key] || 'xbox';
}

function normalizeStick(v) {
  const n = Number(v) || 0;
  if (Math.abs(n) > 1.5) return Math.max(-1, Math.min(1, n / 32767));
  return Math.max(-1, Math.min(1, n));
}

function actionSetFor(mode) {
  return MENU_MODES.has(mode) ? 'MenuControls' : 'GameControls';
}

let client = null;
let steamworks = null;
let booted = false;
let reason = 'not-booted';
const handles = { digital: {}, analog: {}, sets: {} };
let lastSet = '';

function boot() {
  if (booted) return status();
  booted = true;
  const appId = readAppId();
  if (!appId) { reason = 'no-appid'; return status(); }
  try {
    // steamworks.js 0.4.0: init(appId) returns the API object and pumps
    // runCallbacks on its own timer. It throws when Steam is not running.
    // There is no SetInputActionManifestFilePath in that build; the call
    // below is kept for a binding that grows one. Until then the partner
    // site path is what makes Steam open steam/input/actions.vdf.
    steamworks = require('steamworks.js');
    client = steamworks.init(appId);
    flushPending();   // V1184_HONOURS_REACH_STEAM — honours asked for before Steam was up
    const input = client && client.input;
    if (!input) { reason = 'no-input-api'; return status(); }
    const manifest = manifestPath();
    if (manifest && typeof input.setInputActionManifestFilePath === 'function') {
      try { input.setInputActionManifestFilePath(manifest); } catch (_) { /* older binding */ }
    }
    input.init();
    handles.sets.MenuControls = input.getActionSet('MenuControls');
    handles.sets.GameControls = input.getActionSet('GameControls');
    for (const name of ACTIONS) handles.digital[name] = input.getDigitalAction(name);
    handles.analog.Move = input.getAnalogAction('Move');
    handles.analog.Verb = input.getAnalogAction('Verb');
    if (!handles.digital.Confirm) { reason = 'no-manifest'; return status(); }
    reason = 'ready';
  } catch (err) {
    // V1184_HONOURS_REACH_STEAM — a pad that will not initialise used to null the client,
    // and the honours went down with it. The client is kept when Steam itself came up.
    reason = client ? 'input-failed' : 'steam-offline';
    if (err && err.message) reason = String(err.message).slice(0, 180);
  }
  return status();
}

function status() {
  // V1193_UNDER_STEAM -- `attached` is Steam itself (the client came up as this app); `active` is the pad on top of it.
  return { appId: readAppId(), reason, active: reason === 'ready', attached: !!client };
}

const pending = new Set();
function flushPending() {
  if (!client) return 0;
  let n = 0;
  for (const id of [...pending]) { pending.delete(id); if (unlock(id)) n++; }
  return n;
}

function unlock(id) {
  if (!id) return false;
  if (!client) { if (pending.size < 256) pending.add(String(id)); return false; }
  try {
    const ok = client.achievement.activate(String(id));
    if (client.stats && typeof client.stats.store === 'function') client.stats.store();
    return !!ok;
  } catch (_) { return false; }
}

function poll(mode) {
  const idle = { active: false, family: 'xbox', pressed: {}, move: { x: 0, y: 0 }, verb: { x: 0, y: 0 } };
  if (!client || reason !== 'ready') return idle;
  try {
    if (steamworks && typeof steamworks.runCallbacks === 'function') steamworks.runCallbacks();
    const input = client.input;
    const list = input.getControllers() || [];
    if (!list.length) return idle;
    const pad = list[0];
    const setName = actionSetFor(mode || '');
    if (setName !== lastSet && handles.sets[setName] && typeof pad.activateActionSet === 'function') {
      pad.activateActionSet(handles.sets[setName]);
      lastSet = setName;
    }
    const pressed = {};
    for (const name of ACTIONS) {
      const h = handles.digital[name];
      pressed[name] = !!(h && pad.isDigitalActionPressed(h));
    }
    const move = hVec(pad, handles.analog.Move);
    const verb = hVec(pad, handles.analog.Verb);
    const family = familyOf(typeof pad.getType === 'function' ? pad.getType() : '');
    return { active: true, family, pressed, move, verb };
  } catch (_) {
    return idle;
  }
}

function hVec(pad, handle) {
  if (!handle || !pad || typeof pad.getAnalogActionVector !== 'function') return { x: 0, y: 0 };
  try {
    const v = pad.getAnalogActionVector(handle) || {};
    return { x: normalizeStick(v.x), y: normalizeStick(v.y) };
  } catch (_) { return { x: 0, y: 0 }; }
}

function selfCheck() {
  const problems = [];
  const prev = process.env.RNP_APPID;
  delete process.env.RNP_APPID;
  if (readAppId() !== 5538240) problems.push('steam/APPID is not 5538240');
  process.env.RNP_APPID = '480';
  if (readAppId() === 480) problems.push('AppID 480 was accepted');
  process.env.RNP_APPID = '0';
  if (readAppId() !== 5538240) problems.push('a zero RNP_APPID hid steam/APPID');
  if (prev == null) delete process.env.RNP_APPID;
  else process.env.RNP_APPID = prev;
  if (familyOf('PS5Controller') !== 'dualsense') problems.push('PS5 was not DualSense');
  if (familyOf('PS4Controller') !== 'dualshock') problems.push('PS4 was not DualShock');
  if (familyOf('PS3Controller') !== 'dualshock') problems.push('PS3 was not DualShock');
  if (familyOf('XBox360Controller') !== 'xbox') problems.push('Xbox 360 was not xbox');
  if (familyOf('XBoxOneController') !== 'xbox') problems.push('Xbox One was not xbox');
  if (familyOf('SteamDeckController') !== 'xbox') problems.push('Steam Deck was not xbox');
  if (familyOf('GenericGamepad') !== 'xbox') problems.push('a generic pad was not xbox');
  if (actionSetFor('naming') !== 'MenuControls') problems.push('naming left the menu set');
  if (actionSetFor('paused') !== 'MenuControls') problems.push('pause left the menu set');
  if (actionSetFor('town') !== 'GameControls') problems.push('town left the ride set');
  if (actionSetFor('market') !== 'GameControls') problems.push('market left the ride set');
  if (normalizeStick(32767) !== 1) problems.push('a raw stick was not scaled');
  if (normalizeStick(-32767) !== -1) problems.push('a negative raw stick was not scaled');
  if (Math.abs(normalizeStick(0.25) - 0.25) > 1e-6) problems.push('a unit stick was rescaled');
  const manifest = manifestPath() || '';
  if (!/actions\.vdf$/i.test(manifest)) problems.push('manifest was ' + manifest);
  if (!client) {
    const before = pending.size;
    if (unlock('V1184_SELFCHECK') !== false || !pending.has('V1184_SELFCHECK')) problems.push('an honour asked for before Steam was up was dropped');
    pending.delete('V1184_SELFCHECK');
    if (pending.size !== before) problems.push('the selfCheck left an honour queued');
  }
  const idle = poll('play');
  if (!idle || idle.active) problems.push('a poll before Steam was ready still drove the pad');
  return problems;
}

module.exports = {
  boot, poll, unlock, status, readAppId, familyOf, normalizeStick, actionSetFor, manifestPath, selfCheck,
};
