// ============================================================================
// PERSIST — one facade for the Register, journeys, Hall, masteries, options.
//
// Web/itch: localStorage, as it always was.
// Desktop/Steam: the same keys, written as named JSON files under
// %APPDATA%\Riders of the Nine Planes\saves so Steam Auto-Cloud can sync
// them. Cache is hydrated before Game() constructs. Writes update the cache
// immediately and fire the file save; the next key is never lost waiting.
//
// Do not cloud graphics/resolution. options.json holds volume and skip-attract
// only. rider.rtl is a stall dump and stays out of the cloud set.
// ============================================================================

const KEY_FILES = {
  'ridernineplanes:slot-index': 'slots.json',
  'ridernineplanes:register:v1': 'register.json',
  'ridernineplanes_achievements_v1': 'achievements.json',
  'ridernineplanes:recall': 'recall.json',
  'ridernineplanes_highscores_v1': 'scores.json',
  'ronp.initials': 'initials.json',
  'ridernineplanes:options': 'options.json',
  'ridernineplanes:steam-achs': 'steam.json',
};

const SKIP_CLOUD = new Set(['rider.rtl', 'rider.flightrec']);   // V1132_FLIGHTREC — debugging rings stay on this machine

const cache = new Map();
let lastSavedAt = 0;
let hydrating = false;

function desk() {
  return (typeof window !== 'undefined' && window.dpsDesktop) || null;
}

export function fileFor(key) {
  if (KEY_FILES[key]) return KEY_FILES[key];
  const k = String(key);
  if (k.startsWith('ridernineplanes:save:')) {
    return 'journey-' + String(k.slice('ridernineplanes:save:'.length)).replace(/[^a-z0-9._-]/gi, '_') + '.json';
  }
  return String(key).replace(/[^a-z0-9._-]/gi, '_') + '.json';
}

export function lastSaved() { return lastSavedAt; }

export function persistGet(key) {
  if (cache.has(key)) return cache.get(key);
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
  } catch (_) { /* private mode */ }
  return null;
}

export function persistSet(key, val) {
  const s = String(val);
  cache.set(key, s);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, s);
  } catch (_) { /* quota */ }
  if (SKIP_CLOUD.has(key)) {
    lastSavedAt = Date.now();
    return { ok: true, at: lastSavedAt };
  }
  const d = desk();
  lastSavedAt = Date.now();
  if (d && !hydrating) {
    d.save(fileFor(key), s).then((r) => {
      if (r && r.at) lastSavedAt = r.at;
    }).catch(() => { /* disk busy; cache holds */ });
  }
  return { ok: true, at: lastSavedAt };
}

export function persistRemove(key) {
  cache.delete(key);
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch (_) { /* ignore */ }
  const d = desk();
  if (d && !SKIP_CLOUD.has(key)) {
    d.save(fileFor(key), 'null').catch(() => {});
  }
}

export async function hydratePersist() {
  const d = desk();
  if (!d) return { ok: false, reason: 'web' };
  hydrating = true;
  try {
    const names = [
      'slots.json', 'register.json', 'achievements.json', 'recall.json',
      'scores.json', 'initials.json', 'options.json', 'steam.json',
    ];
    const reverse = Object.fromEntries(Object.entries(KEY_FILES).map(([k, v]) => [v, k]));
    for (const name of names) {
      const raw = await d.load(name);
      if (raw == null || raw === 'null') continue;
      const key = reverse[name];
      if (!key) continue;
      cache.set(key, raw);
      try { localStorage.setItem(key, raw); } catch (_) { /* ignore */ }
    }
    const idxRaw = cache.get('ridernineplanes:slot-index');
    if (idxRaw) {
      let idx;
      try { idx = JSON.parse(idxRaw); } catch { idx = []; }
      if (Array.isArray(idx)) {
        for (const row of idx) {
          if (!row || !row.name) continue;
          const key = 'ridernineplanes:save:' + row.name;
          const raw = await d.load(fileFor(key));
          if (raw == null || raw === 'null') continue;
          cache.set(key, raw);
          try { localStorage.setItem(key, raw); } catch (_) { /* ignore */ }
        }
      }
    }
    lastSavedAt = Date.now();
    return { ok: true, keys: cache.size };
  } finally {
    hydrating = false;
  }
}

export async function flushAll() {
  const d = desk();
  if (!d) return { ok: true, web: true };
  const jobs = [];
  for (const [k, v] of cache) {
    if (SKIP_CLOUD.has(k)) continue;
    jobs.push(d.save(fileFor(k), v));
  }
  await Promise.all(jobs);
  lastSavedAt = Date.now();
  return { ok: true, at: lastSavedAt, n: jobs.length };
}

export function savedHeartbeat() {
  if (!desk()) return '';
  if (!lastSavedAt) return 'SAVED';
  const s = Math.max(0, Math.floor((Date.now() - lastSavedAt) / 1000));
  if (s < 2) return 'SAVED';
  return `saved ${s}s ago`;
}

export function loadOptions() {
  try {
    const raw = persistGet('ridernineplanes:options');
    if (!raw) return { music: 0.42, sfx: 0.70, skipAttract: false };
    const o = JSON.parse(raw);
    return {
      music: typeof o.music === 'number' ? o.music : 0.42,
      sfx: typeof o.sfx === 'number' ? o.sfx : 0.70,
      skipAttract: !!o.skipAttract,
    };
  } catch (_) {
    return { music: 0.42, sfx: 0.70, skipAttract: false };
  }
}

export function saveOptions(o) {
  persistSet('ridernineplanes:options', JSON.stringify({
    music: o.music,
    sfx: o.sfx,
    skipAttract: !!o.skipAttract,
  }));
}

export function selfCheck() {
  const problems = [];
  if (fileFor('ridernineplanes:register:v1') !== 'register.json') {
    problems.push('register key did not map to register.json');
  }
  if (fileFor('ridernineplanes:save:ARN') !== 'journey-ARN.json') {
    problems.push(`named slot mapped to ${fileFor('ridernineplanes:save:ARN')}`);
  }
  // The name grid allows a space, not an underscore, so "A B" is the only
  // player-enterable name that sanitises to A_B. The collision with a
  // literal underscore is theoretical.
  if (fileFor('ridernineplanes:save:A B') !== 'journey-A_B.json') {
    problems.push(`spaced name mapped to ${fileFor('ridernineplanes:save:A B')}`);
  }
  persistSet('ridernineplanes:persist-self', '{"ok":1}');
  if (persistGet('ridernineplanes:persist-self') !== '{"ok":1}') {
    problems.push('persist round-trip failed');
  }
  persistRemove('ridernineplanes:persist-self');
  return problems;
}
