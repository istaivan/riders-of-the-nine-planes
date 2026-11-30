// ============================================================================
// SPRITE RANKS — v11.41. Every man on the Great Field is a sprite.
//
// Douglas, 2026-10-20, agreed in conversation (session de29e308, 19:26):
// "the sprite system comes first". The idea only, from early Total War: each
// troop type has a sheet of the soldier from 8 compass facings through short
// cycles (stand, walk, run, strike, fall); on the field every man is a
// camera-facing sprite, its facing frame chosen from the angle between his
// heading and the camera. Nothing is carried over from those games: no
// assets, no formats, no art. Every frame here is drawn by this file.
//
// WHAT IS IN A SHEET (an "atlas"): one row per facing (8), one column per
// frame (15): stand 1 · walk 4 · run 4 · strike 3 · fall 3. It is drawn once,
// the first time a battle needs that troop type in that livery, onto an
// offscreen canvas, and every man of that unit is a copy of one cell.
//
// WHERE A TYPE'S LOOK COMES FROM — its real kit, never a name lookup table:
//   archetype   battlefield.troopArchetype (sling, javelin, crossbow, bow,
//               pike, pavise, horse, flyers, magi, naphtha, shock, foot...)
//   armour      the job's own words (cataphract, phalanx ... heavy;
//               slinger, peltast, ranger, stalker ... light)
//   palette     the ground the job is raised on (the same ten grounds as the
//               rosters: Ember reds, Rime blues, the Dark's violets ...)
//   livery      the unit's own field and charge colours (house arms), so two
//               houses' slingers are two sheets
//   mount       for horsemen, the body FAMILY of the beast (mountFamilyOf),
//               matched to the mount's lore and, where it has one, to its
//               portrait (looked at, 2026-10-20 — see MOUNT_BASIS)
//
// THE FACING: heading and camera share one convention (battlefield.project:
// world forward is (sin h, cos h), the camera looks along cam.heading). So
// rel = heading - cam.heading: 0 shows the man's back, PI his front, +PI/2
// has him facing screen-right. facingOf() rounds rel to the nearest eighth.
//
// A SHEET IS A CACHE, NOT A RULE. Nothing here decides a fight; the field's
// rules never read it. With no canvas (a harness's DOM stub), sheets are
// still described and framed, and the painter falls back to drawing.
// ============================================================================

import { troopArchetype } from './battlefield.js';
import { drawArms, drawArmsRect, blazonOf } from './heraldry.js';   // V1154_SURCOAT — the coat on the cloth and the shield

/** The eight facings, as eighths of a turn from "back to the camera". */
export const FACINGS = 8;

/** The cycles, in column order within a facing's row. */
export const CYCLES = [
  { id: 'stand',  frames: 1 },
  { id: 'walk',   frames: 4 },
  { id: 'run',    frames: 4 },
  { id: 'strike', frames: 3 },
  { id: 'fall',   frames: 3 },
];
/** First column of each cycle, and the row's width (15). */
export const CYCLE_START = {};
let columnCount = 0;
for (const c of CYCLES) { CYCLE_START[c.id] = columnCount; columnCount += c.frames; }
export const FRAMES_PER_FACING = columnCount;

/** Cell sizes, in atlas pixels. A rider's cell is wider for the beast. */
export const CELL_FOOT = { w: 28, h: 40 };
export const CELL_MOUNTED = { w: 48, h: 48 };

// ---------------------------------------------------------------------------
// THE GROUNDS' PALETTES — keyed by the words the roster jobs are made of.
// Order matters: first match wins ("Scorched Steppe Outrider" is Ember).
// ---------------------------------------------------------------------------
const GROUNDS = [
  { id: 'ember',   re: /ember|ash-|cinder|lava|pyro|basalt|crucible|scorch|magma|kiln/i, cloth: '#7a2a1a', leg: '#3a1c14', metal: '#9a8a78', plume: '#ff8a3c' },
  { id: 'rime',    re: /rime|frost|ice|glaci|hoarfrost|winter/i,                          cloth: '#3f6f8f', leg: '#22384a', metal: '#cfe6f2', plume: '#bfe9ff' },
  { id: 'verdant', re: /verdure|briar|canopy|green|weald|thorn|bramble/i,                 cloth: '#3f6a34', leg: '#2a3a20', metal: '#8f9a7a', plume: '#8fd694' },
  { id: 'salt',    re: /brine|tide|reed|harpoon|shoal|corsair|marine/i,                   cloth: '#2f5f6a', leg: '#1f343a', metal: '#a8b8bc', plume: '#9fd8ff' },
  { id: 'shadow',  re: /shadow|gloom|dusk|abyss|umbral|night|void/i,                      cloth: '#3a2a52', leg: '#1c1628', metal: '#6f6a80', plume: '#c39bff' },
  { id: 'bureau',  re: /brass|castellan|ordinance|writ|guild|toll|siege|paymaster/i,      cloth: '#6a5428', leg: '#33281a', metal: '#c9a86a', plume: '#e8c268' },
  { id: 'nodes',   re: /ley-|resonance|aetheric|node|flux/i,                              cloth: '#5a5228', leg: '#2a281c', metal: '#e8e0b0', plume: '#66e0ff' },
  { id: 'maze',    re: /cavern|crevice|scree|obsidian|tectonic|deep-/i,                   cloth: '#4a4038', leg: '#2a2420', metal: '#7a746c', plume: '#b8a890' },
  { id: 'reach',   re: /road-warden|hedge|rift|caravan|crossroads|boundary|planar|ether|wandering|naphtha thrower/i, cloth: '#4a3a5a', leg: '#2a2230', metal: '#b0a8c0', plume: '#c39bff' },
  { id: 'steppe',  re: /steppe|prairie|plains|freeholder|border|garrison|balearic/i,      cloth: '#7a6a40', leg: '#3a3020', metal: '#a89a80', plume: '#e8c268' },
];
const GROUND_DEFAULT = { id: 'field', cloth: '#5a5a5a', leg: '#2e2e2e', metal: '#9aa4ae', plume: '#d7dee6' };

export function groundOf(job) {
  const text = String(job || '');
  return GROUNDS.find((gr) => gr.re.test(text)) || GROUND_DEFAULT;
}

/** Armour from the job's own words; the archetype's habit when they are silent. */
export function armourOf(job, archId) {
  const text = String(job || '');
  if (/cataphract|phalanx|legion|greatsword|pavis|bracer|watcher|cohort|castellan|reaver|guard/i.test(text)) return 'heavy';
  if (/sling|peltast|darter|ranger|stalker|strider|skirmish|scout|infiltrator|corsair/i.test(text)) return 'light';
  if (archId === 'sling' || archId === 'javelin' || archId === 'archer') return 'light';
  if (archId === 'pavise' || archId === 'horse' || archId === 'lord') return 'heavy';
  return 'medium';
}

/** What the hands carry, by archetype. */
const WEAPON_OF = {
  sling: 'sling', javelin: 'javelin', crossbow: 'crossbow', archer: 'bow', magi: 'staff',
  naphtha: 'pot', flyers: 'lance', pike: 'pike', pavise: 'spear', horse: 'lance', shock: 'great',
  siege: 'hammer', lord: 'sword', foot: 'sword',
};

// ---------------------------------------------------------------------------
// MOUNT FAMILIES — the beast's body plan, by lore and portrait.
// ---------------------------------------------------------------------------

/**
 * Each family is a parameter set for one quadruped drawer (or a special
 * drawer for the bodies that are not quadrupeds). Lengths are in cell
 * fractions; the drawer is the only place they are read.
 */
export const MOUNT_FAMILIES = {
  horse:         { body: 'quad', len: 0.42, height: 0.30, leg: 0.30, neck: 0.20, head: 'long' },
  'winged-horse':{ body: 'quad', len: 0.42, height: 0.30, leg: 0.30, neck: 0.20, head: 'long', wings: 'feather' },
  stag:          { body: 'quad', len: 0.40, height: 0.30, leg: 0.34, neck: 0.22, head: 'long', antlers: true },
  'winged-stag': { body: 'quad', len: 0.40, height: 0.30, leg: 0.34, neck: 0.22, head: 'long', antlers: true, wings: 'feather' },
  gryphon:       { body: 'quad', len: 0.42, height: 0.30, leg: 0.28, neck: 0.18, head: 'beak', wings: 'feather' },
  wolf:          { body: 'quad', len: 0.40, height: 0.26, leg: 0.24, neck: 0.10, head: 'snout', tail: 'brush' },
  cat:           { body: 'quad', len: 0.42, height: 0.26, leg: 0.24, neck: 0.10, head: 'round', tail: 'long' },
  boar:          { body: 'quad', len: 0.40, height: 0.30, leg: 0.18, neck: 0.04, head: 'tusk' },
  bear:          { body: 'quad', len: 0.42, height: 0.34, leg: 0.22, neck: 0.06, head: 'round' },
  ox:            { body: 'quad', len: 0.44, height: 0.34, leg: 0.24, neck: 0.06, head: 'horned' },
  elephant:      { body: 'quad', len: 0.50, height: 0.42, leg: 0.30, neck: 0.04, head: 'trunk' },
  drake:         { body: 'quad', len: 0.48, height: 0.26, leg: 0.22, neck: 0.22, head: 'reptile', tail: 'long', wings: 'membrane' },
  lizard:        { body: 'quad', len: 0.50, height: 0.18, leg: 0.12, neck: 0.10, head: 'reptile', tail: 'long' },
  beetle:        { body: 'quad', len: 0.46, height: 0.26, leg: 0.12, neck: 0.02, head: 'horned', shell: true },
  construct:     { body: 'quad', len: 0.44, height: 0.36, leg: 0.28, neck: 0.12, head: 'block', block: true },
  behemoth:      { body: 'quad', len: 0.54, height: 0.44, leg: 0.24, neck: 0.04, head: 'round' },
  spirit:        { body: 'quad', len: 0.42, height: 0.30, leg: 0.30, neck: 0.20, head: 'long', ghost: true },
  seahorse:      { body: 'coil', len: 0.40, height: 0.40, head: 'long' },
  serpent:       { body: 'coil', len: 0.44, height: 0.34, head: 'reptile' },
  shark:         { body: 'fin',  len: 0.50, height: 0.24 },
  spider:        { body: 'spider', len: 0.40, height: 0.24 },
  bat:           { body: 'flyer', len: 0.30, height: 0.24, wings: 'membrane', head: 'round' },
  roc:           { body: 'flyer', len: 0.36, height: 0.26, wings: 'feather', head: 'beak' },
  blob:          { body: 'blob', len: 0.40, height: 0.30 },
};

/**
 * THE BASIS, mount by mount. Portraits were LOOKED AT on 2026-10-20 (a
 * contact sheet of all 22, by Claude) and the family set from what each
 * picture shows; `seen` records it. The rest are procedural, from the
 * mount's name and blurb in data.js. tools/mountshape_audit.mjs holds each
 * portrait's hash, and goes red when the art changes, so the shape is
 * looked at again.
 */
export const MOUNT_BASIS = {
  courser:      { family: 'horse',        seen: 'a bay saddle-horse' },
  pegasus:      { family: 'winged-horse', seen: 'a white feather-winged horse' },
  nightmare:    { family: 'horse',        seen: 'a black horse maned in fire', flame: true },
  elk:          { family: 'stag',         seen: 'a white antlered stag, barded' },
  peryton:      { family: 'winged-stag',  seen: 'a violet stag with dark wings' },
  dread:        { family: 'gryphon',      seen: 'an eagle-headed beast, barded' },
  direwolf:     { family: 'wolf',         seen: 'a grey wolf in harness' },
  warboar:      { family: 'boar',         seen: 'a tusked black boar, plated' },
  sabertooth:   { family: 'cat',          seen: 'a striped great cat' },
  giantbat:     { family: 'bat',          seen: 'a black bat-winged beast' },
  giantspider:  { family: 'spider',       seen: 'a red-black spider, saddled' },
  unicorn:      { family: 'horse',        seen: 'a white horse with a horn', horn: true },
  griffon:      { family: 'gryphon',      seen: 'a golden eagle-headed beast' },
  hippocampus:  { family: 'seahorse',     seen: 'a horse-headed sea coil' },
  wardrake:     { family: 'drake',        seen: 'a green drake on four legs, saddled' },
  warelephant:  { family: 'elephant',     seen: 'an elephant with a howdah' },
  aurelsown:    { family: 'winged-horse', seen: 'a silver winged horse, barded (shared art)' },
  trenchhorse:  { family: 'horse',        seen: 'a horse of ice crystal' },
  pistoncourser:{ family: 'horse',        seen: 'a dark horse edged in embers', flame: true },
  ashmare:      { family: 'horse',        seen: 'a dark smoke-shade horse', ghost: true },
  firstmare:    { family: 'horse',        seen: 'a green horse WITH ANTLERS (the verdure-stag art)', antlers: true },
  lastcavalier: { family: 'winged-horse', seen: 'a silver winged horse, barded (shared art)' },
};

/** Procedural families, by the mount's own words (name, id, blurb). First match wins. */
const FAMILY_WORDS = [
  ['winged-stag', /peryton/i], ['winged-horse', /pegasus/i], ['gryphon', /griffon|gryphon|hippogriff/i],
  ['stag', /\belk\b|stag\b/i], ['wolf', /wolf|hound/i], ['cat', /sabertooth|-cat\b|manticore/i],
  // "bear" as a whole word: "The Lance-Bearer's Palfrey" is a horse
  ['boar', /boar/i], ['bear', /bruin|\bbear\b/i], ['ox', /aurochs|bull\b/i], ['elephant', /elephant/i],
  ['spider', /spider/i], ['beetle', /beetle/i], ['bat', /\bbat\b/i], ['roc', /\broc\b/i],
  ['drake', /drake|wyrm/i], ['lizard', /salamander/i], ['serpent', /naga/i],
  ['seahorse', /hippocampus|kelpie/i], ['shark', /shark/i], ['blob', /quivering/i],
  ['construct', /colossus|engine|stanchion/i], ['behemoth', /behemoth|undermost|thing beneath|slag beast/i],
  ['spirit', /djinn|standing wave|first saddle|silence with legs|\bthe rest\b|between-beast/i],
  ['horse', /horse|mare|steed|courser|colt|cob\b|grey\b|palfrey|destrier|mule|dray|bay\b|regnant|sergeant|emeritus|unicorn|pride|rider|homeward|long way|unridden|king|thing that was ridden|moon keeps one/i],   // Vesh's Own: "the swift moon keeps one too" (a horse, like Aurel's)
];

/**
 * The beast's family and its touches (flame, horn, antlers, ghost), with the
 * basis it was set from. `generic: true` means no rule named it and the
 * horse was assumed; the mountshape audit goes red on any such mount.
 */
export function mountFamilyOf(mount) {
  if (!mount) return { family: 'horse', basis: 'none', generic: true };
  const seen = MOUNT_BASIS[mount.id];
  if (seen) {
    return { family: seen.family, basis: mount.portrait ? `portrait:${mount.portrait}` : 'seen',
      flame: !!seen.flame, horn: !!seen.horn, antlers: !!seen.antlers, ghost: !!seen.ghost };
  }
  const text = `${mount.id} ${mount.name || ''} ${mount.blurb || ''}`;
  for (const [family, re] of FAMILY_WORDS) {
    if (re.test(text)) {
      return { family, basis: 'procedural', flame: mount.arcana === 'ember' && family === 'horse' && /nightmare|fire|ember|ash|cinder/i.test(text),
        horn: false, antlers: false, ghost: family === 'spirit' };
    }
  }
  return { family: 'horse', basis: 'procedural', generic: true };
}

// ---------------------------------------------------------------------------
// THE SPEC — everything a sheet is drawn from, and its cache key.
// ---------------------------------------------------------------------------

/**
 * What one unit's sheet is drawn from.
 *   fig     the field figure (job, kind, form, shot)
 *   opts    { primary, secondary }  the unit's livery
 *           { mount }               the beast, for the rider's own wing
 */
export function specOf(fig, opts = {}) {
  const f = fig || {};
  const arch = troopArchetype(f);
  const job = String(f.job || '');
  const ground = groundOf(job);
  const mounted = arch.id === 'horse' || arch.id === 'flyers' || arch.id === 'lord'
    || (typeof f.kind === 'number' && ((f.kind | 0) === 1 || (f.kind | 0) === 2));
  let mount = null;
  if (mounted) {
    if (opts.mount) mount = mountFamilyOf(opts.mount);
    else if (/wolf/i.test(job)) mount = { family: 'wolf', basis: 'job' };
    else if (arch.id === 'flyers') mount = { family: 'winged-horse', basis: 'archetype' };
    else mount = { family: 'horse', basis: 'archetype', flame: ground.id === 'ember' };
  }
  const spec = {
    arch: arch.id,
    weapon: WEAPON_OF[arch.id] || 'sword',
    armour: armourOf(job, arch.id),
    ground: ground.id,
    cloth: ground.cloth, leg: ground.leg, metal: ground.metal, plume: ground.plume,
    primary: opts.primary || ground.cloth,
    secondary: opts.secondary || ground.plume,
    shield: arch.id === 'pavise' ? 'pavise' : (/sling|javelin|bow|crossbow|pike|great|staff|pot|hammer/.test(WEAPON_OF[arch.id] || '') ? 'none' : 'heater'),
    mounted,
    mount: mount ? mount.family : null,
    mountTouches: mount ? { flame: !!mount.flame, horn: !!mount.horn, antlers: !!mount.antlers, ghost: !!mount.ghost } : null,
    arms: opts.arms || null,   // V1154_SURCOAT — the house's coat, on the cloth and the shield
    wind: WIND_OF[ground.id] != null ? WIND_OF[ground.id] : 0.35,
  };
  spec.key = [spec.arch, spec.weapon, spec.armour, spec.ground, spec.primary, spec.secondary, spec.mount || '-',
    spec.mountTouches ? Object.entries(spec.mountTouches).filter(([, v]) => v).map(([k]) => k).join('+') : '', armsKey(spec.arms)].join('|');   // V1154_SURCOAT
  return spec;
}

// ---------------------------------------------------------------------------
// WHICH CELL A MAN IS IN, this frame.
// ---------------------------------------------------------------------------

/** The facing row for a heading seen from a camera: 0 back · 2 right · 4 front · 6 left. */
export function facingOf(heading, camHeading) {
  const rel = (heading || 0) - (camHeading || 0);
  const k = Math.round(rel / (Math.PI / 4));
  return ((k % FACINGS) + FACINGS) % FACINGS;
}

/**
 * The cycle a unit is in, from the field's own state: dying marks fall,
 * a shooter that has just loosed or a line in contact strikes, a unit
 * moving fast or breaking runs, a moving unit walks, the rest stand.
 */
export function cycleOf(u, now) {
  if (!u) return 'stand';
  if (u.inCombat) return 'strike';
  if (u.loosedAt != null && now - u.loosedAt >= 0 && now - u.loosedAt < 0.45) return 'strike';
  if (u.broken) return 'run';
  const speed = u.speedShown || 0;
  if (speed > 3.4) return 'run';
  if (speed > 0.15) return 'walk';
  return 'stand';
}

/** The column within a facing's row: the cycle's start plus the beat. */
export function frameColumn(cycle, beat) {
  const c = CYCLES.find((x) => x.id === cycle) || CYCLES[0];
  return CYCLE_START[c.id] + (((beat | 0) % c.frames) + c.frames) % c.frames;
}

/**
 * The whole answer for one man: facing row, cycle, column. `k` is the man's
 * place in his unit, so the ranks do not step in lockstep.
 */
export function cellFor(u, k, camHeading, now) {
  const heading = u && u.heading != null ? u.heading : (u && u.dir < 0 ? Math.PI : 0);
  const facing = facingOf(heading, camHeading);
  const cycle = cycleOf(u, now);
  const rate = cycle === 'run' ? 9 : cycle === 'walk' ? 5 : cycle === 'strike' ? 7 : 1;
  const beat = Math.floor(now * rate + (k | 0) * 0.37 * rate);
  return { facing, cycle, col: frameColumn(cycle, beat) };
}

// ---------------------------------------------------------------------------
// DRAWING ONE FRAME. Procedural, onto any 2D context, inside one cell.
// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// V1154_SURCOAT — THE CLOTH. The coat rendered once per spec, drawn in strips.
// ---------------------------------------------------------------------------

/** The wind on each ground, as a ripple amplitude in cell fractions. */
const WIND_OF = { rime: 1.0, nodes: 0.9, void: 0.9, salt: 0.7, ember: 0.6, kiln: 0.6, verdure: 0.4, material: 0.35, shadow: 0.3, aether: 0.5, cog: 0.2, gilded: 0.2, bureau: 0.1, caverns: 0, under: 0, seal: 0.3 };
const coats = new Map();
/** A small canvas of the coat (the arms as a rectangle), cached by blazon; null without a canvas or arms. */
function coatCanvas(arms) {
  if (!arms) return null;
  const key = armsKey(arms);
  if (coats.has(key)) return coats.get(key);
  const c = makeCanvas(24, 32);
  const ctx = c && c.getContext ? c.getContext('2d') : null;
  if (!ctx) { coats.set(key, null); return null; }
  try { drawArmsRect(ctx, arms, 0, 0, 24, 32); } catch (_) { coats.set(key, null); return null; }
  coats.set(key, c);
  return c;
}
/** The wind on a ground (or arcana) id, for the cloth and the flags. */
export function windOf(id) { return WIND_OF[id] != null ? WIND_OF[id] : 0.35; }
export function armsKey(arms) {
  if (!arms) return '-';
  try { return blazonOf(arms) || JSON.stringify(arms).slice(0, 80); } catch (_) { return JSON.stringify(arms).slice(0, 80); }
}
/**
 * Draw the coat as cloth over (x, y, w, h): strips displaced by a ripple (phase by the frame, amplitude
 * by the wind), stretched by the stride, folded at the three-quarter facing. `front` −1..1 as drawFrame has it.
 */
function drawCloth(ctx, coat, x, y, w, h, opts) {
  const strips = 6;
  const wind = opts.wind || 0;
  const sw = coat.width / strips;
  const stretch = 1 + 0.08 * (opts.stride || 0);       // the stride pulls the cloth
  const fold = Math.abs(opts.front) < 0.95 ? 1 : 0;      // at an angle the far third folds away
  const dw = w / strips;
  for (let i = 0; i < strips; i++) {
    const ph = (opts.phase || 0) * Math.PI * 2 + i * 0.9;
    const dy = Math.sin(ph) * wind * h * 0.06 + Math.sin(ph * 1.7) * wind * h * 0.02;
    const far = fold && ((opts.side >= 0 && i >= strips - 2) || (opts.side < 0 && i < 2));
    const sx = x + i * dw * (far ? 0.6 : 1) + (far && opts.side >= 0 ? dw * 0.8 : 0);
    const hh = h * stretch * (far ? 0.92 : 1);
    ctx.drawImage(coat, i * sw, 0, sw, coat.height, sx, y + dy, dw * (far ? 0.6 : 1) + 0.5, hh);
    if (far) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(sx, y + dy, dw * 0.6 + 0.5, hh); }
  }
}

/**
 * Draws a man (and his beast) into the cell at (ox, oy), size (w, h), feet
 * on the cell's floor. `facing` 0..7, `cycle` and `f` the frame within it.
 * side  = sin(rel): -1 left profile .. +1 right profile
 * front = -cos(rel): +1 faces the camera, -1 shows his back
 */
export function drawFrame(ctx, spec, facing, cycle, f, ox, oy, w, h) {
  const rel = facing * (Math.PI / 4);
  const side = Math.sin(rel);
  const front = -Math.cos(rel);
  const t = cycle === 'stand' ? 0 : (f + 0.5) / (CYCLES.find((c) => c.id === cycle) || CYCLES[0]).frames;
  const swing = Math.sin(t * Math.PI * 2);
  const floor = oy + h - 1;
  const cx = ox + w / 2;
  let saddleY = floor;

  if (cycle === 'fall') {
    // The man tips over in three beats; a rider goes over the beast's shoulder.
    ctx.save();
    ctx.translate(cx, floor);
    ctx.rotate((side >= 0 ? 1 : -1) * (0.45 + f * 0.5));
    ctx.translate(-cx, -floor);
  }

  if (spec.mounted) saddleY = drawBeast(ctx, spec, side, front, cycle, swing, cx, floor, w, h);

  const manH = spec.mounted ? h * 0.52 : h * 0.92;
  const legH = spec.mounted ? 0 : manH * 0.42;
  const hipY = saddleY - legH;
  const shoulderY = hipY - manH * 0.32;
  const headR = Math.max(1.5, manH * 0.1);
  const headY = shoulderY - headR * 1.05;
  const bodyW = Math.max(3, w * (spec.mounted ? 0.18 : 0.26)) * (0.75 + 0.25 * Math.abs(front));
  const bulk = spec.armour === 'heavy' ? 1.15 : spec.armour === 'light' ? 0.88 : 1;

  // LEGS (foot only): stride by the cycle, seen side-on or front-on
  if (!spec.mounted) {
    ctx.strokeStyle = spec.leg;
    ctx.lineWidth = Math.max(1, w * 0.07);
    ctx.lineCap = 'round';
    const stride = (cycle === 'run' ? 0.32 : cycle === 'walk' ? 0.2 : 0) * w;
    for (const s of [-1, 1]) {
      const footX = cx + s * bodyW * 0.22 * Math.abs(front) + swing * s * stride * Math.abs(side);
      ctx.beginPath(); ctx.moveTo(cx + s * bodyW * 0.18, hipY); ctx.lineTo(footX, floor); ctx.stroke();
    }
  }

  // SHIELD BEHIND (when he shows his back, the shield arm is toward us)
  if (front < 0) drawShield(ctx, spec, cx - side * bodyW * 0.5, shoulderY + manH * 0.12, w, manH);

  // TORSO: the tabard in livery, the trim, armour on the shoulders
  // V1154_SURCOAT — the coat as cloth where the house has one; the magi's robe falls to the ground
  const robe = spec.arch === 'magi' && !spec.mounted;
  const tabardH = (robe ? floor - shoulderY : hipY - shoulderY + (spec.mounted ? 0 : manH * 0.06));
  const coat = coatCanvas(spec.arms);
  if (coat) {
    drawCloth(ctx, coat, cx - bodyW * bulk / 2, shoulderY, bodyW * bulk, tabardH, { wind: spec.wind, phase: t + facing / FACINGS, stride: (cycle === 'run' ? 1 : cycle === 'walk' ? 0.5 : 0) * swing, front, side });
  } else {
    ctx.fillStyle = spec.primary;
    ctx.fillRect(cx - bodyW * bulk / 2, shoulderY, bodyW * bulk, tabardH);
    ctx.fillStyle = spec.secondary;
    ctx.fillRect(cx - bodyW * 0.12, shoulderY, bodyW * 0.24, hipY - shoulderY);
  }
  if (robe) { ctx.fillStyle = 'rgba(102,224,255,0.28)'; ctx.beginPath(); ctx.arc(cx, headY, headR * 2.2, 0, Math.PI * 2); ctx.fill(); }   // the magi's glow
  if (spec.armour !== 'light') {
    ctx.fillStyle = spec.metal;
    ctx.fillRect(cx - bodyW * bulk / 2 - 1, shoulderY - 1, bodyW * bulk + 2, Math.max(1.5, manH * 0.06));
  }

  // HEAD AND HELM
  ctx.fillStyle = spec.armour === 'light' ? '#c9a585' : spec.metal;
  ctx.beginPath(); ctx.arc(cx, headY, headR, 0, Math.PI * 2); ctx.fill();
  if (spec.armour === 'heavy') {
    ctx.fillStyle = spec.metal;
    ctx.fillRect(cx - headR, headY - headR, headR * 2, headR * 1.6);
    if (front > -0.3) { ctx.fillStyle = '#12151a'; ctx.fillRect(cx - headR * 0.7 + side * headR * 0.3, headY - headR * 0.15, headR * 1.4, Math.max(0.8, headR * 0.25)); }
  } else if (spec.armour === 'medium') {
    ctx.fillStyle = spec.metal;
    ctx.fillRect(cx - headR * 1.3, headY - headR * 0.35, headR * 2.6, Math.max(1, headR * 0.35));
  } else if (spec.ground === 'shadow') {
    ctx.fillStyle = spec.cloth;
    ctx.beginPath(); ctx.arc(cx, headY - headR * 0.2, headR * 1.1, Math.PI, 0); ctx.fill();
  }
  ctx.fillStyle = spec.plume;
  ctx.fillRect(cx - 0.5, headY - headR * 1.7, 1.5, headR * 0.8);

  // THE WEAPON, by the cycle
  drawWeapon(ctx, spec, side, front, cycle, f, swing, cx, shoulderY, hipY, w, manH, bodyW);

  // SHIELD IN FRONT
  if (front >= 0) drawShield(ctx, spec, cx - (side || 0.6) * bodyW * 0.55, shoulderY + manH * 0.12, w, manH);

  if (cycle === 'fall') ctx.restore();
}

function drawShield(ctx, spec, x, y, w, manH) {
  if (spec.shield === 'none') return;
  if (spec.shield === 'pavise') {
    const pw = w * 0.34, ph = manH * 0.74;
    if (spec.arms) { try { drawArmsRect(ctx, spec.arms, x - pw / 2, y - ph * 0.3, pw, ph); return; } catch (_) { /* the tinctures */ } }   // V1154_SURCOAT
    ctx.fillStyle = spec.primary; ctx.fillRect(x - pw / 2, y - ph * 0.3, pw, ph);
    ctx.fillStyle = spec.secondary; ctx.fillRect(x - pw * 0.1, y - ph * 0.3, pw * 0.2, ph);
    return;
  }
  const sw = w * 0.24, sh = manH * 0.3;
  if (spec.arms && sw >= 4) { try { drawArms(ctx, spec.arms, x - sw / 2, y - sh / 2, sw, sh); return; } catch (_) { /* the tinctures */ } }   // V1154_SURCOAT — the heater bears the coat
  ctx.fillStyle = spec.primary;
  ctx.beginPath();
  ctx.moveTo(x - sw / 2, y - sh / 2); ctx.lineTo(x + sw / 2, y - sh / 2);
  ctx.lineTo(x + sw / 2, y + sh * 0.1); ctx.lineTo(x, y + sh / 2); ctx.lineTo(x - sw / 2, y + sh * 0.1);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = spec.secondary; ctx.fillRect(x - 0.75, y - sh / 2, 1.5, sh * 0.8);
}

function drawWeapon(ctx, spec, side, front, cycle, f, swing, cx, shoulderY, hipY, w, manH, bodyW) {
  const hand = side >= 0 ? 1 : -1;
  const hx = cx + hand * bodyW * 0.55;
  const hy = shoulderY + manH * 0.1;
  const striking = cycle === 'strike';
  const p = striking ? f / 2 : 0;   // 0, 0.5, 1 across the three strike beats
  ctx.lineCap = 'round';
  const line = (x0, y0, x1, y1, ink, width) => {
    ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  };
  const reachX = (k) => hx + hand * w * k * (0.3 + 0.7 * Math.abs(side));
  switch (spec.weapon) {
    case 'sling': {   // the cord whirls overhead; on the last beat it is empty and forward
      const a = striking ? -0.6 + p * 2.4 : swing * Math.PI;
      const ex = hx + Math.cos(a) * w * 0.22, ey = shoulderY - manH * 0.12 + Math.sin(a) * w * 0.08;
      line(hx, hy, hx, shoulderY - manH * 0.12, spec.leg, Math.max(1, w * 0.05));
      line(hx, shoulderY - manH * 0.12, ex, ey, '#b89a6a', 0.8);
      if (!(striking && f === 2)) { ctx.fillStyle = '#8e9aa6'; ctx.fillRect(ex - 1, ey - 1, 2, 2); }
      break;
    }
    case 'javelin': {  // couched, drawn back, thrown (the hand is empty after)
      const back = striking ? (f === 0 ? 0.35 : f === 1 ? -0.1 : -0.6) : 0.2;
      const gx = hx - hand * w * back;
      if (!(striking && f === 2)) line(gx - hand * w * 0.25, hy - manH * 0.1, gx + hand * w * 0.4, hy - manH * 0.22, '#9c8159', Math.max(0.8, w * 0.03));
      break;
    }
    case 'crossbow': {  // a level stock with the prod across its nose; a kick on the loose
      const kick = striking && f > 0 ? -hand * w * 0.05 : 0;
      line(hx - hand * w * 0.08 + kick, hy, reachX(0.3) + kick, hy, '#6b4a2a', Math.max(1.2, w * 0.06));
      line(reachX(0.3) + kick, hy - manH * 0.08, reachX(0.3) + kick, hy + manH * 0.08, '#a7b3bf', 1);
      break;
    }
    case 'bow': {  // drawn to the ear, released
      const draw = striking ? (f === 2 ? 0 : 0.6) : 0.2;
      const bx = reachX(0.18);
      ctx.strokeStyle = '#7c532b'; ctx.lineWidth = Math.max(1, w * 0.04);
      ctx.beginPath(); ctx.arc(bx, hy - manH * 0.05, manH * 0.3, -Math.PI / 2, Math.PI / 2, hand < 0); ctx.stroke();   // V1154_SURCOAT — a taller arc, told at the field's scale
      line(bx, hy - manH * 0.27, bx - hand * w * 0.1 * draw, hy - manH * 0.05, '#f4ecd8', 0.6);
      line(bx - hand * w * 0.1 * draw, hy - manH * 0.05, bx, hy + manH * 0.17, '#f4ecd8', 0.6);
      break;
    }
    case 'pike': case 'spear': case 'lance': {  // level and long; a thrust on the strike
      const len = spec.weapon === 'pike' ? 1.1 : spec.weapon === 'lance' ? 0.95 : 0.6;
      const thrust = striking ? (p - 0.3) * w * 0.25 : 0;
      if (spec.weapon === 'pike' && !striking && cycle !== 'run') {   // V1154_SURCOAT — at rest the pike stands upright: the hedgehog
        line(hx, hipY, hx, shoulderY - manH * 0.95, '#9c8159', Math.max(1, w * 0.035));
        ctx.fillStyle = '#d2dce8'; ctx.fillRect(hx - 1, shoulderY - manH * 0.95 - 2, 2.5, 2.5);
        break;
      }
      line(hx - hand * w * 0.15 + thrust, hy + manH * 0.04, reachX(len) + thrust, hy - manH * 0.06, '#9c8159', Math.max(1, w * 0.035));
      ctx.fillStyle = '#d2dce8'; ctx.fillRect(reachX(len) + thrust - 1, hy - manH * 0.06 - 1, 2.5, 2);
      break;
    }
    case 'staff': {  // the head glows brighter on the strike
      line(hx, hipY, hx, shoulderY - manH * 0.2, '#634b35', Math.max(1, w * 0.04));
      ctx.fillStyle = striking ? '#bff4ff' : '#66e0ff';
      ctx.beginPath(); ctx.arc(hx, shoulderY - manH * 0.22, Math.max(1.5, w * (striking ? 0.08 : 0.05)), 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'pot': {  // the firepot in hand, lit, then thrown
      if (!(striking && f === 2)) {
        ctx.fillStyle = '#b84a28'; ctx.beginPath(); ctx.arc(reachX(0.12), hy - manH * 0.12, Math.max(1.5, w * 0.06), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffcc00'; ctx.fillRect(reachX(0.12) - 0.5, hy - manH * 0.22, 1.5, 1.5);
      }
      break;
    }
    default: {  // sword, great weapon, hammer: an overhead arc on the strike
      const big = spec.weapon === 'great' || spec.weapon === 'hammer';
      const a = striking ? (-1.2 + p * 2.2) : (0.5 + swing * 0.15);
      const len = manH * (big ? 0.55 : 0.4);
      const tx = hx + hand * Math.cos(a) * len, ty = hy - Math.sin(a) * len;
      line(hx, hy, tx, ty, spec.weapon === 'hammer' ? '#6b4a2a' : '#e4ecf4', Math.max(1, w * (big ? 0.06 : 0.045)));
      if (spec.weapon === 'hammer') { ctx.fillStyle = spec.metal; ctx.fillRect(tx - 2, ty - 2, 4, 3); }
    }
  }
}

/**
 * The beast under a rider. Returns the saddle's y. Every family shares one
 * quadruped drawer; coils, fins, spiders, flyers and blobs have their own.
 */
function drawBeast(ctx, spec, side, front, cycle, swing, cx, floor, w, h) {
  const fam = MOUNT_FAMILIES[spec.mount] || MOUNT_FAMILIES.horse;
  const touch = spec.mountTouches || {};
  const hide = spec.ground === 'ember' ? '#3a2018' : spec.ground === 'rime' ? '#d8e4ea' : spec.ground === 'shadow' ? '#2a2034' : '#6a4a30';
  const len = w * fam.len * (0.35 + 0.65 * Math.abs(side));   // foreshortened when it faces or leaves the camera
  const bodyH = h * fam.height * 0.5;
  const legH = h * (fam.leg || 0.2);
  const backY = floor - legH - bodyH;
  const dir = side >= 0 ? 1 : -1;
  const gallop = cycle === 'run' ? 1 : cycle === 'walk' ? 0.5 : 0;
  ctx.save();
  if (touch.ghost) ctx.globalAlpha = 0.6;
  ctx.fillStyle = hide;
  if (fam.body === 'coil') {
    ctx.beginPath(); ctx.ellipse(cx, floor - bodyH, len * 0.5, bodyH, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + dir * len * 0.45, backY - bodyH * 0.6, w * 0.07, bodyH * 0.6, -dir * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return backY;
  }
  if (fam.body === 'fin') {
    ctx.beginPath(); ctx.ellipse(cx, floor - bodyH * 0.6, len * 0.5, bodyH * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, floor - bodyH * 1.2); ctx.lineTo(cx - dir * w * 0.08, floor - bodyH * 2.1); ctx.lineTo(cx - dir * w * 0.14, floor - bodyH * 1.1); ctx.fill();
    ctx.restore();
    return floor - bodyH * 1.2;
  }
  if (fam.body === 'blob') {
    const wob = 1 + swing * 0.08;
    ctx.beginPath(); ctx.ellipse(cx, floor - bodyH, len * 0.5 * wob, bodyH / wob, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return floor - bodyH * 2;
  }
  if (fam.body === 'spider') {
    ctx.strokeStyle = hide; ctx.lineWidth = Math.max(1, w * 0.025);
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? -1 : 1, k = (i % 4) - 1.5;
      const lift = Math.sin(swing * Math.PI + i) * gallop * 2;
      ctx.beginPath(); ctx.moveTo(cx + k * len * 0.12, backY + bodyH * 0.5);
      ctx.lineTo(cx + k * len * 0.3 + s * w * 0.06, backY - bodyH * 0.2 - lift); ctx.lineTo(cx + k * len * 0.42 + s * w * 0.1, floor); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(cx, backY + bodyH * 0.5, len * 0.38, bodyH * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return backY;
  }
  if (fam.body === 'flyer') {
    const flap = Math.sin(swing * Math.PI) * 0.6;
    const ty = floor - h * 0.35;
    ctx.beginPath(); ctx.ellipse(cx, ty, len * 0.35, bodyH * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    drawWings(ctx, fam.wings, cx, ty, w, h, flap, hide);
    ctx.restore();
    return ty - bodyH * 0.4;
  }
  // THE QUADRUPED: four legs, a barrel, a neck and a head, by the family's lengths
  ctx.strokeStyle = hide; ctx.lineWidth = Math.max(1.2, w * 0.045); ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const fore = i < 2 ? 1 : -1;
    const lx = cx + dir * fore * len * 0.38 + (i % 2 ? 1 : -1) * w * 0.02 * Math.abs(front);
    const kick = Math.sin(swing * Math.PI * 2 + i * 1.6) * gallop * w * 0.05;
    ctx.beginPath(); ctx.moveTo(lx, backY + bodyH * 0.8); ctx.lineTo(lx + kick, floor); ctx.stroke();
  }
  ctx.fillStyle = hide;
  if (fam.block) ctx.fillRect(cx - len / 2, backY, len, bodyH * 1.1);
  else { ctx.beginPath(); ctx.ellipse(cx, backY + bodyH * 0.5, len / 2, bodyH * 0.6, 0, 0, Math.PI * 2); ctx.fill(); }
  if (fam.shell) { ctx.fillStyle = '#3a4a2a'; ctx.beginPath(); ctx.ellipse(cx, backY + bodyH * 0.3, len / 2, bodyH * 0.55, 0, Math.PI, 0); ctx.fill(); }
  // neck and head, toward the facing; hidden behind the rider seen from behind
  const nx = cx + dir * len * 0.45, ny = backY - h * (fam.neck || 0.1) * 0.6;
  if (front > -0.6) {
    ctx.strokeStyle = hide; ctx.lineWidth = Math.max(1.5, w * 0.07);
    ctx.beginPath(); ctx.moveTo(cx + dir * len * 0.35, backY + bodyH * 0.2); ctx.lineTo(nx, ny); ctx.stroke();
    ctx.fillStyle = hide;
    const hl = w * (fam.head === 'long' ? 0.1 : fam.head === 'trunk' ? 0.12 : 0.07);
    ctx.beginPath(); ctx.ellipse(nx + dir * hl * 0.5, ny, hl, w * 0.04, dir * 0.4, 0, Math.PI * 2); ctx.fill();
    if (fam.head === 'beak') { ctx.fillStyle = '#e8c268'; ctx.beginPath(); ctx.moveTo(nx + dir * hl, ny - 1); ctx.lineTo(nx + dir * hl * 1.8, ny + 1); ctx.lineTo(nx + dir * hl, ny + 2); ctx.fill(); }
    if (fam.head === 'tusk') { ctx.fillStyle = '#f4ecd8'; ctx.fillRect(nx + dir * hl, ny + 1, dir * 3, 1.2); }
    if (fam.head === 'trunk') { ctx.strokeStyle = hide; ctx.beginPath(); ctx.moveTo(nx + dir * hl, ny); ctx.lineTo(nx + dir * hl * 1.3, floor - legH * 0.3); ctx.stroke(); }
    if (fam.head === 'horned' || touch.horn) { ctx.strokeStyle = '#f4ecd8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(nx + dir * hl * 0.6, ny - 2); ctx.lineTo(nx + dir * hl * 1.4, ny - w * 0.08); ctx.stroke(); }
    if (fam.antlers || touch.antlers) {
      ctx.strokeStyle = '#cdbb98'; ctx.lineWidth = 1;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(nx, ny - 2); ctx.lineTo(nx + s * w * 0.05, ny - w * 0.14); ctx.lineTo(nx + s * w * 0.09, ny - w * 0.12); ctx.stroke(); }
    }
    if (touch.flame) { ctx.fillStyle = '#ff8a3c'; for (let i = 0; i < 3; i++) ctx.fillRect(nx - dir * i * 2.5, ny - 3 - (i % 2) * 2 + swing, 2, 3); }
  }
  if (fam.tail) {
    ctx.strokeStyle = hide; ctx.lineWidth = Math.max(1, w * (fam.tail === 'brush' ? 0.05 : 0.03));
    ctx.beginPath(); ctx.moveTo(cx - dir * len * 0.48, backY + bodyH * 0.3); ctx.lineTo(cx - dir * len * 0.75, backY + bodyH * (fam.tail === 'long' ? 0.9 : 0.4) + swing * 2); ctx.stroke();
  }
  if (fam.wings) drawWings(ctx, fam.wings, cx, backY + bodyH * 0.2, w, h, Math.sin(swing * Math.PI) * 0.4 * (gallop || 0.3), fam.wings === 'feather' ? '#e8eef4' : hide);
  // the saddle-cloth in the rider's livery (V1154_SURCOAT: the coat, where the house has one)
  ctx.fillStyle = spec.primary;
  ctx.fillRect(cx - len * 0.18, backY - 1, len * 0.36, Math.max(2, bodyH * 0.5));
  ctx.restore();
  return backY;
}

function drawWings(ctx, kind, cx, y, w, h, flap, ink) {
  ctx.fillStyle = ink;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(cx + s * w * 0.32, y - h * (0.22 + flap * 0.18));
    ctx.lineTo(cx + s * w * (kind === 'membrane' ? 0.28 : 0.36), y - h * 0.02);
    ctx.closePath();
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// THE ATLAS CACHE.
// ---------------------------------------------------------------------------

const atlases = new Map();
let built = 0;

/** How many sheets have been drawn this session (the harness reads it). */
export function atlasCount() { return built; }
export function clearAtlases() { atlases.clear(); built = 0; }

/** A canvas, where there is a document to make one; else null. */
function makeCanvas(w, h) {
  try {
    if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
    if (typeof document !== 'undefined' && document && document.createElement) {
      const c = document.createElement('canvas');
      if (!c || typeof c.getContext !== 'function') return null;
      c.width = w; c.height = h;
      return c;
    }
  } catch (_) { /* no canvas: the painter draws instead */ }
  return null;
}

/**
 * The sheet for a spec: { canvas, cell, key, spec } or null when there is no
 * canvas to draw on. Built the first time it is asked for, then reused.
 */
export function atlasFor(spec) {
  if (!spec) return null;
  if (atlases.has(spec.key)) return atlases.get(spec.key);
  const cell = spec.mounted ? CELL_MOUNTED : CELL_FOOT;
  const canvas = makeCanvas(cell.w * FRAMES_PER_FACING, cell.h * FACINGS);
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  if (!canvas || !ctx) { atlases.set(spec.key, null); return null; }
  for (let facing = 0; facing < FACINGS; facing++) {
    for (const c of CYCLES) {
      for (let f = 0; f < c.frames; f++) {
        const col = CYCLE_START[c.id] + f;
        drawFrame(ctx, spec, facing, c.id, f, col * cell.w, facing * cell.h, cell.w, cell.h);
      }
    }
  }
  const atlas = { canvas, cell, key: spec.key, spec };
  atlases.set(spec.key, atlas);
  built += 1;
  return atlas;
}

/**
 * Blit one man. (px, py) is where his feet touch the ground on screen and
 * hPx the height a standing man is there; a rider's cell is scaled by the
 * same factor so horse and foot keep their proportion.
 */
export function blitMan(ctx, atlas, cell, px, py, hPx) {
  if (!atlas || !(hPx > 0) || !isFinite(px) || !isFinite(py)) return false;
  const c = atlas.cell;
  const scale = hPx / (CELL_FOOT.h * 0.92);
  const dw = c.w * scale, dh = c.h * scale;
  ctx.drawImage(atlas.canvas, cell.col * c.w, cell.facing * c.h, c.w, c.h, px - dw / 2, py - dh, dw, dh);
  return true;
}

export function selfCheck() {
  const problems = [];
  if (FRAMES_PER_FACING !== 15) problems.push(`a facing holds ${FRAMES_PER_FACING} frames, not 15`);
  if (facingOf(0, 0) !== 0 || facingOf(Math.PI, 0) !== 4 || facingOf(Math.PI / 2, 0) !== 2 || facingOf(-Math.PI / 2, 0) !== 6) {
    problems.push('the facings do not read back, right, front, left');
  }
  if (frameColumn('fall', 2) !== 14 || frameColumn('stand', 9) !== 0 || frameColumn('walk', 5) !== 2) problems.push('frame columns are misnumbered');
  const a = specOf({ job: 'Crag-Scree Slinger' }), b = specOf({ job: 'Glacier Cataphract' });
  if (a.weapon !== 'sling' || a.armour !== 'light' || a.mounted) problems.push('a slinger is not a light foot slinger');
  if (b.weapon !== 'lance' || b.armour !== 'heavy' || !b.mounted || b.ground !== 'rime') problems.push('a glacier cataphract is not a heavy Rime lancer');
  if (specOf({ job: 'Rime-Wolf Outrider' }).mount !== 'wolf') problems.push('a wolf outrider rides no wolf');
  for (const id of Object.keys(MOUNT_BASIS)) if (!MOUNT_FAMILIES[MOUNT_BASIS[id].family]) problems.push(`${id}: no such family`);
  return problems;
}
