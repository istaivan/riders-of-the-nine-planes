// ============================================================================
// WONDERS — works of the age, invented from each run's own history. v9.62.
//
// Douglas, 2026-10-13:
//   - "the wonders of the world upcoming should be procedurally made to fit
//     the game's plot as it unfolds with each world history and not just be
//     sid meier clones";
//   - "the wonders should always have effects up-to-faction-wide or more that
//     are varied and make sense to the game's systems like magic effects etc";
//   - "in rare cases Wonders of the world granting a resistance buff to
//     everyone in a faction";
//   - and a rising wonder moves the world: rivals answer with agents,
//     coalitions and war before it completes.
//
// So nothing here is a list of wonders. `inventWonder` builds one from the
// pieces a run has already made: the house raising it, the town and plane
// it stands in, a rare it is built from, and a DEED pulled from the
// chronicle. Its effect is one of five house-wide kinds wired into systems
// that already exist, the same for the player and every rival:
//
//   proof    every soul of the house proof against one arcana (RARE)
//   sinews   every wing the house fields is stronger
//   renown   the house's standing grows each season (and weighs on a press)
//   harvest  every season the house's stores (or chest) fill
//   mounts   the house rides faster (the March, and its horse wings)
//
// Pure: no game state, no DOM, its own seeded draws.
// ============================================================================

export const EFFECTS = [
  { id: 'proof',   weight: 12, line: (w) => `every soul sworn to ${w.house} is proof against ${w.arcana} (${w.pct}%)` },
  { id: 'sinews',  weight: 24, line: (w) => `every wing ${w.house} fields fights ${w.pct}% stronger` },
  { id: 'renown',  weight: 22, line: (w) => `${w.house} grows in standing every season, and its writ weighs more at a gate` },
  { id: 'harvest', weight: 22, line: (w) => `${w.house}'s stores fill every season, war or no war` },
  { id: 'mounts',  weight: 20, line: (w) => `${w.house} rides faster: a longer march, and its horse hits harder` },
  { id: 'wildfire', weight: 10, line: (w) => `every naphtha thrower sworn to ${w.house} hurls the wildfire, and a town can be burned with it` },
];
export const EFFECT_BY_ID = Object.fromEntries(EFFECTS.map((e) => [e.id, e]));

/** What each kind of work is raised AS — its shape follows its effect. */
const SHAPES = {
  proof:   ['Bell', 'Mirror', 'Warding-stone', 'Lantern of Proof', 'Glass Chapter'],
  sinews:  ['Causeway', 'Armoury', 'Long Barracks', 'Drill-yard', 'Iron Gate'],
  renown:  ['Spire', 'Orrery', 'Hall of Names', 'Great Stair', 'Arch'],
  harvest: ['Cistern', 'Granary', 'Loom', 'Terraces', 'Mill-race'],
  mounts:  ['Course', 'Stables', 'Remount Field', 'Bridle-way', 'Horse-gate'],
  wildfire: ['Cache', 'Pot-yard', 'Green Vault', 'Jar-works', 'Pyre-hall'],
};
const OPENINGS = ['', 'Great ', 'Undying ', 'Ninefold ', 'Sunken ', 'Hanging ', 'Iron ', 'Pale '];
const ARCANA = ['ember', 'verdure', 'rime', 'umbra', 'aether'];
const GENERIC = new Set(['Order', 'House', 'Chapter', 'Directorate', 'Lord', 'Lady', 'Baron', 'Count', 'Duke', 'Seat', 'Hall', 'Town', 'Plane', 'Reach', 'March', 'Debug']);
const STOP = new Set(['The', 'And', 'You', 'Your', 'They', 'Their', 'With', 'From', 'This', 'That', 'There', 'Nobody', 'Elevated', 'Pressed', 'Hired', 'Somebody', 'Fire']);

function lcg(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
export function hashKey(str) {
  let h = 2166136261 >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
export function seededRng(seed) { return lcg((seed >>> 0) ^ 0xc2b2ae35); }
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

/**
 * The proper names a chronicle has made: capitalised words from its stamped
 * deeds, newest first, without the sentence-openers. These are the run's
 * own history — a town pressed, a lord fallen, a plane entered.
 */
export function deedNames(entries) {
  const out = [];
  for (const e of [...(entries || [])].reverse()) {
    const words = String((e && e.text) || e || '').split(/[^A-Za-z'-]+/).filter(Boolean);
    // runs of Capitalised words; leading openers and bare titles dropped,
    // so "Pressed Heskford" gives Heskford and "Corran Ford" stays whole
    let run = [];
    const flush = () => {
      while (run.length && (STOP.has(run[0]) || GENERIC.has(run[0]))) run.shift();
      const name = run.slice(0, 2).join(' ');
      if (name.length >= 4 && !GENERIC.has(name) && !out.includes(name)) out.push(name);
      run = [];
    };
    for (const w of words) {
      if (/^[A-Z][a-z]{2,}$/.test(w)) run.push(w); else flush();
    }
    flush();
    if (out.length >= 12) break;
  }
  return out;
}

/**
 * INVENT a wonder for `ctx` { house, place, plane, arcana, rare (a rare
 * def or null), deeds: [names], season }. Deterministic in `seedKey`.
 * Returns { id, name, effect, arcana, pct, needs, required, line, deed }.
 */
export function inventWonder(seedKey, ctx = {}) {
  const r = seededRng(hashKey(`wonder:${seedKey}`));
  // the effect: weighted; proof is the rare one
  const total = EFFECTS.reduce((n, e) => n + e.weight, 0);
  let roll = r() * total, effect = EFFECTS[0];
  for (const e of EFFECTS) { roll -= e.weight; if (roll < 0) { effect = e; break; } }
  const shape = pick(r, SHAPES[effect.id]);
  const deeds = (ctx.deeds || []).filter(Boolean);
  const deed = deeds.length ? deeds[Math.floor(r() * Math.min(4, deeds.length)) % Math.min(4, deeds.length)] : null;
  const rare = ctx.rare || null;
  const place = ctx.place || 'the Reach';
  const house = ctx.house || 'a house';
  const arcana = effect.id === 'proof'
    ? (ARCANA.includes(ctx.arcana) && r() < 0.6 ? ctx.arcana : pick(r, ARCANA))
    : (ARCANA.includes(ctx.arcana) ? ctx.arcana : null);
  const forms = [
    () => `The ${pick(r, OPENINGS)}${shape} of ${place}`,
    () => (deed ? `The ${shape} of ${deed}` : `The ${shape} of ${place}`),
    () => (rare ? `The ${cap(rare.name)} ${shape}` : `The ${pick(r, OPENINGS)}${shape} of ${place}`),
    () => `${house}'s ${shape}${deed ? ` for ${deed}` : ''}`,
  ];
  const name = pick(r, forms)().replace(/\s+/g, ' ').trim();
  const pct = effect.id === 'proof' ? 15 + Math.floor(r() * 11) : effect.id === 'sinews' ? 8 + Math.floor(r() * 5) : 0;
  // materials: what the house sends each season, until `required` is met
  const store = rare && rare.store ? rare.store : pick(r, ['iron', 'parchment', 'salt', 'grain']);
  const needs = { [store]: 2 + Math.floor(r() * 2), coin: 6 + Math.floor(r() * 5) };
  const required = 10 + Math.floor(r() * 7);
  const w = { house, arcana, pct };
  return {
    id: `w:${hashKey(seedKey).toString(36)}`,
    name, effect: effect.id, arcana, pct, needs, required,
    line: effect.line(w),
    deed: deed || null,
    why: deed ? `raised in the name of ${deed}` : `raised at ${place}`,
    rare: rare ? rare.id : null,
  };
}
function cap(s) { return String(s).replace(/(^|[ -])([a-z])/g, (m, a, b) => a + b.toUpperCase()); }

// ---------------------------------------------------------------------------
// THE WORK — one season of it, for anybody's project
// ---------------------------------------------------------------------------

/**
 * One season's work on a project, for player and rival alike: if the house
 * can send the needs, progress +1 (and +1 more on a surplus). Returns
 * { took: {store: n, coin}, progress, done, fear }. `fear` is true the
 * season the work crosses three quarters — the moment the world reacts.
 */
export function workSeason(project, can) {
  const p = project;
  if (!p || p.done) return { took: {}, progress: p ? p.progress | 0 : 0, done: !!(p && p.done), fear: false };
  const have = can || {};
  const took = {};
  let ok = true;
  for (const [k, v] of Object.entries(p.needs || {})) {
    if ((have[k] | 0) < v) { ok = false; break; }
  }
  const before = p.progress | 0;
  if (ok) {
    for (const [k, v] of Object.entries(p.needs || {})) took[k] = v;
    let step = 1;
    const surplus = Object.entries(p.needs || {}).every(([k, v]) => (have[k] | 0) >= v * 2);
    if (surplus) { step = 2; for (const [k, v] of Object.entries(p.needs || {})) took[k] = v * 2; }
    p.progress = Math.min(p.required, before + step);
  }
  const at = (n) => Math.floor((n * 4) / Math.max(1, p.required));
  const fear = at(before) < 3 && at(p.progress | 0) >= 3;
  if ((p.progress | 0) >= p.required) p.done = true;
  return { took, progress: p.progress | 0, done: !!p.done, fear };
}

/**
 * v10.86 — the fear moment comes however the work crossed three quarters:
 * a season's work, or a train's stone. Due while three quarters are raised
 * and the halls have not yet been afraid of it.
 */
export function fearDue(project) {
  const p = project;
  if (!p || p.feared) return false;
  return Math.floor(((p.progress | 0) * 4) / Math.max(1, p.required | 0)) >= 3;
}

/** A saboteur's success: a quarter of the work undone (never below zero). */
export function wreck(project) {
  if (!project || project.done) return 0;
  const n = Math.max(1, Math.round(project.required / 4));
  const lost = Math.min(project.progress | 0, n);
  project.progress = (project.progress | 0) - lost;
  return lost;
}

/**
 * Does a rival house begin a work this season? A rich house of at least
 * three holdings, from the eighth season, sometimes; never two at once.
 */
export function rivalBegins(lord, season, hasProject, rng) {
  const r = typeof rng === 'function' ? rng : () => 1;
  if (!lord || hasProject || (season | 0) < 8) return false;
  const held = lord.holdings ? (lord.holdings.size != null ? lord.holdings.size : lord.holdings.length) : 0;
  if (held < 3 || (lord.chest | 0) < 60) return false;
  return r() < 0.12;
}

// ---------------------------------------------------------------------------
// WHAT A FINISHED WONDER DOES — read by game.js for every house
// ---------------------------------------------------------------------------

/** The sum of a house's finished wonders, as the systems read them. */
export function houseBoons(wonders, holder) {
  const out = { proof: {}, sinews: 0, renown: 0, harvest: 0, mounts: 0, wildfire: 0, names: [] };
  for (const w of wonders || []) {
    if (!w || !w.done || w.holder !== holder) continue;
    out.names.push(w.name);
    if (w.effect === 'proof' && w.arcana) out.proof[w.arcana] = Math.max(out.proof[w.arcana] | 0, w.pct | 0);
    else if (w.effect === 'sinews') out.sinews += w.pct | 0;
    else if (w.effect === 'renown') out.renown += 1;
    else if (w.effect === 'harvest') out.harvest += 1;
    else if (w.effect === 'mounts') out.mounts += 1;
    else if (w.effect === 'wildfire') out.wildfire += 1;
  }
  out.sinews = Math.min(24, out.sinews);
  return out;
}

// ---------------------------------------------------------------------------
// SAVE
// ---------------------------------------------------------------------------
export function serializeWonders(list) {
  return (list || []).filter((w) => w && w.id && EFFECT_BY_ID[w.effect]).map((w) => ({
    id: String(w.id), name: String(w.name), effect: w.effect, arcana: w.arcana || null, pct: w.pct | 0,
    needs: Object.assign({}, w.needs || {}), required: Math.max(1, w.required | 0), progress: Math.max(0, w.progress | 0),
    done: !!w.done, loosed: w.loosed | 0, holder: String(w.holder || ''), holderName: String(w.holderName || ''), at: w.at || null,
    atName: w.atName || null, line: String(w.line || ''), why: String(w.why || ''), began: w.began | 0, feared: !!w.feared,
    war: w.war ? String(w.war) : null,   // v9.86 — who declared war over this work, if anybody did
  }));
}
export function restoreWonders(rows) { return Array.isArray(rows) ? serializeWonders(rows) : []; }

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const ctx = { house: 'The Emberlin Chapter', place: 'Heskford', plane: 'Fire', arcana: 'ember',
    rare: { id: 'emberglass', name: 'emberglass', store: 'iron' }, deeds: ['Dunhallow', 'Corran Ford'], season: 9 };
  const a = inventWonder('k1', ctx), b = inventWonder('k1', ctx);
  if (JSON.stringify(a) !== JSON.stringify(b)) problems.push('a wonder is not deterministic in its seed');
  // varied: many seeds give many names and every effect
  const names = new Set(), effects = new Set();
  let proof = 0;
  for (let i = 0; i < 400; i++) { const w = inventWonder(`s${i}`, ctx); names.add(w.name); effects.add(w.effect); if (w.effect === 'proof') proof++; }
  if (names.size < 120) problems.push(`only ${names.size} distinct names in 400`);
  if (effects.size !== EFFECTS.length) problems.push('not every effect kind is reachable');
  if (!(proof > 20 && proof < 90)) problems.push(`proof wonders are not rare-but-real: ${proof}/400`);
  // fit to the run: the deed, place or rare shows up in the names
  let fit = 0;
  for (let i = 0; i < 200; i++) { const w = inventWonder(`f${i}`, ctx); if (/Heskford|Dunhallow|Corran Ford|Emberglass|Emberlin/.test(w.name)) fit++; }
  if (fit < 150) problems.push(`only ${fit}/200 names carry the run's own history`);
  // never a real-world or Civ clone
  for (let i = 0; i < 400; i++) {
    const w = inventWonder(`c${i}`, ctx);
    if (/Pyramid|Colossus|Lighthouse|Hanging Gardens|Great Wall|Oracle|Stonehenge|Sistine|Shakespeare|Magellan|Copernicus|Leonardo/i.test(w.name)) { problems.push(`a clone: ${w.name}`); break; }
  }
  // every effect is house-wide or broader, and says so
  for (const e of EFFECTS) if (!/every|grows|fill|rides/.test(e.line({ house: 'H', arcana: 'rime', pct: 10 }))) problems.push(`${e.id} does not read house-wide`);
  // deeds from a chronicle
  const d = deedNames([{ text: 'Pressed Heskford with Hesk.' }, { text: 'Elevated by acclaim to baron.' }, { text: 'The Order of Starnock yields Corran Ford.' }]);
  if (!d.includes('Heskford') || !d.includes('Corran Ford') || d.includes('Pressed') || d.includes('Elevated')) problems.push(`deedNames read ${d}`);
  // the work: needs met, progress; surplus faster; fear once at three quarters; done
  const p = { needs: { iron: 2, coin: 6 }, required: 8, progress: 0 };
  if (workSeason(p, { iron: 1, coin: 99 }).progress !== 0) problems.push('work advanced without its materials');
  if (workSeason(p, { iron: 2, coin: 6 }).progress !== 1) problems.push('work did not advance on its needs');
  if (workSeason(p, { iron: 9, coin: 99 }).progress !== 3) problems.push('a surplus did not double the work');
  let feared = 0, s = 0;
  while (!p.done && s++ < 20) if (workSeason(p, { iron: 2, coin: 6 }).fear) feared++;
  if (!p.done || feared !== 1) problems.push(`the work finished ${p.done} with ${feared} fear moments`);
  const q = { needs: {}, required: 12, progress: 5 };
  if (wreck(q) !== 3 || q.progress !== 2) problems.push('a wreck did not undo a quarter');
  // rivals begin only late, rich and landed, one at a time
  const L = { holdings: new Set(['a', 'b', 'c']), chest: 100 };
  if (rivalBegins(L, 3, false, () => 0) || rivalBegins(L, 9, true, () => 0) || !rivalBegins(L, 9, false, () => 0)) problems.push('rivalBegins gates are wrong');
  // boons sum per holder only
  const boons = houseBoons([{ done: true, holder: 'you', effect: 'proof', arcana: 'rime', pct: 20, name: 'A' },
    { done: true, holder: 'you', effect: 'sinews', pct: 10, name: 'B' }, { done: false, holder: 'you', effect: 'harvest', name: 'C' },
    { done: true, holder: 'x', effect: 'mounts', name: 'D' }], 'you');
  if (boons.proof.rime !== 20 || boons.sinews !== 10 || boons.harvest || boons.mounts || boons.wildfire) problems.push(`boons ${JSON.stringify(boons)}`);
  const pots = houseBoons([{ done: true, holder: 'you', effect: 'wildfire', name: 'The Green Vault' }], 'you');
  if (pots.wildfire !== 1) problems.push('a finished cache did not arm the throwers');
  let wild = 0;
  for (let i = 0; i < 400; i++) if (inventWonder('wf' + i, ctx).effect === 'wildfire') wild++;
  if (wild < 8) problems.push('wildfire wonders are not real: ' + wild + '/400');
  if (restoreWonders(undefined).length) problems.push('an older save did not restore no wonders');
  return problems;
}
