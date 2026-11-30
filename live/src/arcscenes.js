// ============================================================================
// ARC SCENES - V1209_ARC_SCENES. The Wolf's Head and the Greenwood, as scenes.
//
// Douglas (2026-11-13): "for those arcs we want cutscenes for the plot points
// that customize the visual element of what the composition of the retinue is,
// what horse type they are riding out of the 96, and the environmental variation
// of where they are. These malleable elements supplement a main action type for
// each cutscene. Also this is needed for the death when the Unmaking overtakes
// the rider on the overland map - a little like one of the skeleton deaths in
// Dragon's Lair when Dirk dies and is a skeleton."
//
// A SCENE = one MAIN ACTION + three MALLEABLES.
//   action   - one of ACTIONS; owns the camera, the feature and the timing.
//   retinue  - g.party as it IS: the living, by job, the lead at the left stirrup.
//   mount    - the MOUNTS entry ridden: its silhouette CLASS (six), colour, glyph.
//   environment - the plane family's tint/floor/wall, the tile stood on, the
//                 season, night, the plane's weather, the feature nearby.
// No scene draws a companion, mount or ground the save does not hold: compose()
// reads them, paint() draws only what compose() returned.
//
// ADDITIVE. The existing cutscene beats (prologue, pressing, coda, stair) are
// untouched; game.drawCutscene branches to paint() only for beat === 'arc'.
// Headless-safe: paint() needs only a 2D context and never touches the DOM.
// ============================================================================

import { MOUNTS, PLANES } from './data.js';
import * as MM from './monstermodels.js';   // V1209_MOUNT_BODY - the 12.07 GLB loader; a mount body rides the same pipe
import * as TRUEB from './truebodies.js';   // V1230_TRUE_BODIES - the winged mounts' own bodies, by their cards
// V1231_ALIAS_BODIES - the Dire Wolf and the Kiln Hound ride Aura's wolf, registered by name (seen: head +x, as the beast kit); sized as
// the beast kit (1.8 men; the wolf's own row is 1.15 and its rider would be a child). The Yard Engine falls to its class kit.
export const ALIAS_BODY = Object.freeze({ direwolf: 'wolf', kilnhound: 'wolf' });
export const ALIAS_HEIGHT = 1.8;
for (const [mid, src] of Object.entries(ALIAS_BODY)) { try { if (MM.registerAlias) MM.registerAlias('mount-' + mid, src, { height: ALIAS_HEIGHT }); } catch (_) { /* the sprite stands */ } }
/** Is this body another's model under the mount's name (its card's colours go on it, as on a kit body)? */
export function isAliasBody(id) { try { return !!(MM.aliasOf && MM.aliasOf(id)); } catch (_) { return false; } }

export const MARK = 'V1209_ARC_SCENES';

export const ACTIONS = [
  'the-choice',      // the Bill read at the gate
  'the-flight',      // riding out under the wall by night
  'the-accuser',     // one of the three KINDs confronted
  'the-greenwood',   // the first ballad: a fire, the company, the first verse
  'the-endowment',   // gold left at a town gate at dawn
  'the-redemption',  // the fine paid / the term served: the gate opens
  'the-ruin',        // RUINOUS_NET: the head on the pike
  'the-unmaking',    // the Unmaking takes the rider on the overland map
];

export const TITLES = {
  'the-choice': 'THE BILL IS READ',
  'the-flight': 'A WOLF\'S HEAD RIDES OUT',
  'the-accuser': 'AN ACCUSER',
  'the-greenwood': 'THE FIRST VERSE',
  'the-endowment': 'GOLD AT THE GATE',
  'the-redemption': 'THE GATE OPENS',
  'the-ruin': 'THE HEAD ON THE PIKE',
  'the-unmaking': 'THE UNMAKING',
};

/** The game's Unmaking colour (game.js setMarchMsg '#ff7ad9'), the bone of the laserdisc skeleton, its joints. */
export const UNMAKING_INK = '#ff7ad9';
export const BONE = '#efe9d6';
export const JOINT = '#2a2430';
export const FLICKER_HZ = 12;

/** The Unmaking death's timeline, in seconds. Comic-grim, over in ~3 s, skippable. */
export const UNMAKING = { stand: 0.8, flash: 0.15, bone: 0.8, crumble: 0.8, black: 0.6 };
export const UNMAKING_SECONDS = UNMAKING.stand + UNMAKING.flash + UNMAKING.bone + UNMAKING.crumble + UNMAKING.black;
/** Every other action: title in, hold, text in; closable any time. */
export const SCENE_SECONDS = 4.0;

// ----------------------------------------------------------------------------
// MOUNT SILHOUETTE CLASSES. MOUNTS carries no class field (audit 2026-11-13:
// 96 ids, 24 base / 72 unlockable); the class is read off the id and name.
// Order matters: the first rule that matches wins. 'horse' is the floor.
// ----------------------------------------------------------------------------
export const CLASSES = ['horse', 'winged', 'drake', 'beast', 'construct', 'eldritch'];

// V1209_MOUNT_BODY - the mount KIT: one Fable body per silhouette class, keyed 'mount-<class>' in polyasset/models/models.json
// (polyasset models plan --mounts writes the cards; tools/models_fetch.py + models_ingest.py land them). Until a class's own body
// lands it borrows the 12.07 monster body nearest its silhouette (sky-reaver for winged, lizardfolk for drake, the construct, the
// wraith for eldritch) - the KIT_ALIAS idea from 12.08's forts. A per-mount body 'mount-<id>' wins over its class when it exists.
export const MOUNT_BODY = {
  horse: ['mount-horse'],
  winged: ['mount-winged', 'sky'],
  drake: ['mount-drake', 'lizard'],
  beast: ['mount-beast', 'beast'],
  construct: ['mount-construct', 'construct'],
  eldritch: ['mount-eldritch', 'wraith'],
};
/** The manifest id that will draw this mount (per-mount body, then the class kit, then the alias), or null when none is known. */
export function bodyFor(cls, mountId = null) {
  const tb = TRUEB.bodyOfMount(mountId);   // V1230_TRUE_BODIES - a mount's own body by its card first
  if (tb) { try { if (MM.hasModel(tb)) return tb; } catch (_) { /* no manifest yet */ } }
  const ids = (mountId ? ['mount-' + mountId] : []).concat(MOUNT_BODY[cls] || []);
  for (const id of ids) {   // V1231_ALIAS_BODIES - a per-mount body is its own row (exact, derived or a registered alias), never a guess by name
    try { if (MM.hasModel(id) && (!mountId || id !== 'mount-' + mountId || MM.resolveId(id) === id)) return id; } catch (_) { /* no manifest yet */ }
  }
  return null;
}
// V1229_MOUNT_FACING - MEASURED (_out/claude-v1229/facing.py + sideviews.py, looked at): Aura's ten mount bodies face five ways in
// their own model space. Each is turned (rotation about y, radians) so its head is at +z, the horse kit's way, which the troop-horse
// rider was made to sit. The aliases (sky, lizard, beast, construct, wraith) were not looked at and are left as they are.
export const BODY_YAW = Object.freeze({
  'mount-horse': 0, 'mount-construct': 0, 'mount-drownedgrey': 0, 'mount-nightmare': 0,
  'mount-drake': Math.PI, 'mount-eldritch': Math.PI, 'mount-kelpie': Math.PI, 'mount-unicorn': Math.PI,
  'mount-winged': -Math.PI / 2, 'mount-beast': -Math.PI / 2,
  'mount-direwolf': -Math.PI / 2, 'mount-kilnhound': -Math.PI / 2,   // V1231_ALIAS_BODIES - Aura's wolf: head +x (seen, alias_sideviews.py)
});
let FACING_ON = true;
/** The knob: off is 12.28 (every body by one heading). */
export function setMountFacing(v) { FACING_ON = !!v; return FACING_ON; }
export function mountFacingOn() { return FACING_ON; }
/** The turn a body (or a frame of it, 'mount-winged~up') needs to face its rider's way; 0 when off or not measured. */
export function yawOf(id) { if (!FACING_ON || !id) return 0; return BODY_YAW[String(id).split('~')[0]] || 0; }
/** Draw the Fable body for a mount class at its hooves (x, y) with shoulder height h. False -> the lit volume paints. */
export function paintMountBody(ctx, cls, x, y, h, facing, t, mountId = null) {
  if (!ctx || !MM.isReady()) return false;
  const id = bodyFor(cls, mountId);
  if (!id) return false;
  const e = MM.entryFor(id);
  const tall = (e && e.height) || 1.6;                       // the manifest height in men; monstermodels sizes hPx * tall
  const cam = { heading: Math.PI / 2 - yawOf(id), pitch: 0.35 };   // side-on, a touch above - the scene's eye; V1229_MOUNT_FACING - the body turned to face the scene's way
  return !!MM.paint(ctx, { id, menTall: tall }, x, y, h / tall, cam, { dir: facing }, t || 0, 0, 0);
}

const CLASS_RULES = [
  ['eldritch',  /unmaking|ninth|firstridden|thingbeneath|undermost|void behemoth|between|hush|chord|standing wave|unridden|quivering|consignment|yonder|gallows|the rest|first saddle|firstsaddle|null roc|nullroc/i],
  ['construct', /colossus|dray|engine|piston|governor|flywheel|slade|stanchion|vault|audit|exchange|chain|nail|lastlink|\blink\b|clockwork|clockdrake|yard/i],
  ['winged',    /pegasus|hippogriff|griffon|\broc\b|bondedroc|dread|sable|tourney|bat\b|peryton/i],
  ['drake',     /drake|wyrm|salamander|naga|djinn|manticore|marque|cockatrice|tariff|escrow|writ|fired/i],
  ['beast',     /wolf|boar|sabertooth|spider|beetle|elephant|aurochs|bruin|tuftbeak|shark|hound|bull|hippocampus|\belk\b|cat\b|mule|slag|behemoth|caravan/i],
  ['horse',     /.*/],
];

/** The silhouette class of a MOUNTS entry (or id string). Never null: 'horse' is the floor. */
export function classOf(m) {
  const id = typeof m === 'string' ? m : (m && m.id) || '';
  const name = (m && typeof m === 'object' && m.name) || '';
  const text = `${id} ${name}`;
  for (const [cls, re] of CLASS_RULES) if (re.test(text)) return cls;
  return 'horse';
}

/** Every mount, by class - the audit the brief asked for first. */
export function classAudit(mounts = MOUNTS) {
  const by = Object.fromEntries(CLASSES.map((c) => [c, []]));
  for (const m of mounts) by[classOf(m)].push(m.id);
  return { count: mounts.length, by };
}

// ----------------------------------------------------------------------------
// COMPOSE. Reads the game; returns a plain spec the painter can draw headless.
// ----------------------------------------------------------------------------
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

function planeOf(g) {
  const pd = (g && g.planeDef) || null;
  if (pd) return pd;
  return PLANES[0] || { id: 'material', name: 'the plane', floor: '#274b2e', wall: '#5a4a33', accent: '#8fd694', tint: '#0a1410' };
}

/**
 * @param g      the Game (or a plain object with party / mount / planeDef / march / _season)
 * @param action one of ACTIONS
 * @param extra  { lines, feature, serial, kind, foe, place, tileName, night, onClose }
 */
export function compose(g, action, extra = {}) {
  if (!ACTIONS.includes(action)) return null;
  const party = ((g && g.party) || []).filter((c) => c && c.alive !== false);
  const retinue = party.map((c) => ({
    id: c.id || null, name: c.name || '', job: c.job || '', species: c.species || null,
    color: c.color || null, lead: false,
  }));
  if (retinue.length) retinue[0].lead = true;   // the lead at the left stirrup
  const m = (g && g.mount) || null;
  const mount = m ? {
    id: m.id, name: m.name || m.id, cls: classOf(m), color: m.color || '#d9c9a3',
    glyph: m.glyph || 'I~', arcana: m.arcana || 'verdure', gait: m.gait || 'even',
  } : null;
  const pd = planeOf(g);
  const mar = (g && g.march) || null;
  const tileId = (mar && Array.isArray(mar.tiles) && mar.tiles[mar.y] && mar.tiles[mar.y][mar.x]) || null;
  const night = extra.night != null ? !!extra.night : !!(mar && mar.night);
  const env = {
    plane: pd.id || 'material', planeName: pd.name || 'the plane',
    tint: pd.tint || '#0a1410', floor: pd.floor || '#274b2e', wall: pd.wall || '#5a4a33',
    accent: pd.accent || '#8fd694',
    tile: typeof tileId === 'string' ? tileId : (tileId && tileId.id) || null,
    tileName: extra.tileName || null,
    season: SEASONS[((g && g._season) | 0) % 4] || 'spring',
    night,
    weather: pd.weather || null,
    feature: extra.feature || STAGE[action].feature,
    place: extra.place || (pd.name || 'the open country'),
  };
  return {
    action, title: extra.title || TITLES[action], retinue, mount, env,
    kind: extra.kind || null, foe: extra.foe || null, serial: extra.serial != null ? String(extra.serial) : null,
    lines: Array.isArray(extra.lines) && extra.lines.length ? extra.lines.slice() : defaultLines(action, { retinue, mount, env, kind: extra.kind, foe: extra.foe }),
    riderName: extra.riderName || (g && g.cavalierGiven) || 'the rider',
  };
}

/** The chronicle's line for the Unmaking: "The Unmaking took <rider> and <mount> at <place>, with <n> companions." */
export function unmakingLine(spec) {
  const n = spec.retinue.length;
  return `The Unmaking took ${spec.riderName} and ${spec.mount ? spec.mount.name : 'no mount'} at ${spec.env.place}, with ${n} companion${n === 1 ? '' : 's'}.`;
}

function defaultLines(action, s) {
  const n = s.retinue.length;
  const who = n === 0 ? 'alone' : n === 1 ? `with ${s.retinue[0].name || 'one companion'}` : `with ${n} companions`;
  const on = s.mount ? `on ${s.mount.name}` : 'afoot';
  switch (action) {
    case 'the-choice': return [`The Bench's Bill is read at the gate of ${s.env.planeName}. Break from the court, or submit.`, `You stand ${on}, ${who}.`];
    case 'the-flight': return [`By night, under the wall, ${on}, ${who}. The house is a wolf's head.`];
    case 'the-accuser': return [`${s.foe || 'An Accuser'} - ${s.kind ? `the ${s.kind}` : 'one of the Bill'} - confronted. The term shortens by a quarter.`];
    case 'the-greenwood': return ['A fire in the greenwood. The company, and the first verse of the Ballad.', `${who[0].toUpperCase()}${who.slice(1)}, the country is singing.`];
    case 'the-endowment': return [`Gold left at a town gate at dawn. The Ballad grows.`];
    case 'the-redemption': return ['The outlawry is redeemed. The gate opens. The Ballad stays.'];
    case 'the-ruin': return ['A ruinous Attainder. The head on the pike; the sworn houses released.'];
    case 'the-unmaking': return [`The Unmaking closes over ${s.env.place}.`];
    default: return [];
  }
}

// ----------------------------------------------------------------------------
// THE STAGE each action sets: feature, mount x-fraction, facing, light.
// ----------------------------------------------------------------------------
export const STAGE = {
  'the-choice':     { feature: 'wall', mountX: 0.36, facing: 1,  light: 'day' },
  'the-flight':     { feature: 'wall', mountX: 0.58, facing: -1, light: 'night' },
  'the-accuser':    { feature: 'none', mountX: 0.30, facing: 1,  light: 'day', foe: true },
  'the-greenwood':  { feature: 'wood', mountX: 0.64, facing: -1, light: 'fire' },
  'the-endowment':  { feature: 'wall', mountX: 0.30, facing: 1,  light: 'dawn', gold: true },
  'the-redemption': { feature: 'wall', mountX: 0.50, facing: 1,  light: 'day', gateOpen: true },
  'the-ruin':       { feature: 'pike', mountX: 0.30, facing: 1,  light: 'dusk' },
  'the-unmaking':   { feature: 'edge', mountX: 0.42, facing: -1, light: 'day' },
};

/** Where the Unmaking death is in its timeline. */
export function unmakingPhase(t) {
  let a = 0;
  for (const name of ['stand', 'flash', 'bone', 'crumble', 'black']) {
    const d = UNMAKING[name];
    if (t < a + d) return { name, k: Math.max(0, Math.min(1, (t - a) / d)), t };
    a += d;
  }
  return { name: 'done', k: 1, t };
}

/** The laserdisc flicker: true on the lit half of each 1/12 s. */
export function flickerOn(t) { return (Math.floor(t * FLICKER_HZ * 2) & 1) === 0; }   // on for 1/24 s, off for 1/24 s: 12 flashes a second

// ----------------------------------------------------------------------------
// PAINT HELPERS. Lit volumes in the 12.06 manner: shadow, mass, rim, specular.
// ----------------------------------------------------------------------------
function hexRgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || '#888888'));
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [136, 136, 136];
}
function shade(hex, k, a = 1) {
  const [r, g, b] = hexRgb(hex).map((c) => Math.max(0, Math.min(255, Math.round(c * k))));
  return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
}
function ell(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2); ctx.fill();
}
function rrect(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.fill();
}
function joint(ctx, x, y, r) { ell(ctx, x, y, r, r, JOINT); }

/** A man of the retinue: 12.06 lit volume, or his skeleton. h = height in px. */
export function paintFigure(ctx, x, y, h, col, opts = {}) {
  const bone = !!opts.bone;
  const body = bone ? BONE : (col || '#9fb0c0');
  const dark = bone ? shade(BONE, 0.7) : shade(body, 0.55);
  const lit = bone ? '#ffffff' : shade(body, 1.3);
  ctx.save();
  ctx.translate(x, y);
  if (bone && opts.flickerOff) ctx.globalAlpha *= 0.35;
  ell(ctx, 0, 0, h * 0.22, h * 0.06, 'rgba(0,0,0,0.35)');            // shadow
  const legW = h * 0.09, legH = h * 0.42;
  rrect(ctx, -legW * 1.3, -legH, legW, legH, legW * 0.4, dark);        // legs
  rrect(ctx, legW * 0.3, -legH, legW, legH, legW * 0.4, body);
  const torsoH = h * 0.36, torsoW = h * 0.28;
  rrect(ctx, -torsoW / 2, -legH - torsoH, torsoW, torsoH, torsoW * 0.3, body);
  rrect(ctx, -torsoW / 2, -legH - torsoH, torsoW * 0.35, torsoH, torsoW * 0.3, lit);   // rim
  ell(ctx, 0, -legH - torsoH - h * 0.1, h * 0.1, h * 0.1, bone ? BONE : shade(body, 1.1));   // head
  if (bone) {
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = JOINT; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-torsoW * 0.4, -legH - torsoH + torsoH * (0.2 + i * 0.18)); ctx.lineTo(torsoW * 0.4, -legH - torsoH + torsoH * (0.2 + i * 0.18)); ctx.stroke(); }
    joint(ctx, -torsoW * 0.45, -legH - torsoH + h * 0.02, h * 0.025); joint(ctx, torsoW * 0.45, -legH - torsoH + h * 0.02, h * 0.025);
    joint(ctx, -legW * 0.8, -legH * 0.5, h * 0.022); joint(ctx, legW * 0.8, -legH * 0.5, h * 0.022);
    ell(ctx, -h * 0.035, -legH - torsoH - h * 0.1, h * 0.02, h * 0.025, JOINT);          // eye sockets
    ell(ctx, h * 0.035, -legH - torsoH - h * 0.1, h * 0.02, h * 0.025, JOINT);
  } else if (opts.job) {
    ctx.fillStyle = shade(body, 0.4); ctx.font = `${Math.max(7, h * 0.11) | 0}px "Courier New", monospace`; ctx.textAlign = 'center';
    ctx.fillText(String(opts.job).slice(0, 10), 0, h * 0.2);
  }
  ctx.restore();
  return true;
}

/** A mount by silhouette class. (x, y) is the ground point under its chest; h the body height in px. */
export function paintMount(ctx, cls, x, y, h, col, opts = {}) {
  const bone = !!opts.bone;
  const facing = opts.facing || 1;
  // V1209_MOUNT_BODY - a Fable body when the kit has one for this class; the bone phase is always the lit volume's skeleton
  if (!bone && opts.body !== false && paintMountBody(ctx, cls, x, y, h, facing, opts.t || 0, opts.mountId || null)) return true;   // V1210_RIDER_SEAT - the caller seats the rider on the body
  const body = bone ? BONE : (col || '#d9c9a3');
  const dark = bone ? shade(BONE, 0.72) : shade(body, 0.5);
  const lit = bone ? '#ffffff' : shade(body, 1.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (bone && opts.flickerOff) ctx.globalAlpha *= 0.35;
  const L = h * 1.5;                                                  // body length
  ell(ctx, 0, 0, L * 0.55, h * 0.1, 'rgba(0,0,0,0.38)');              // shadow
  const legs = (n, lw, lh, spread) => {
    for (let i = 0; i < n; i++) {
      const lx = -L * spread / 2 + (L * spread) * (n === 1 ? 0.5 : i / (n - 1));
      rrect(ctx, lx - lw / 2, -lh, lw, lh, lw * 0.4, i % 2 ? body : dark);
      if (bone) joint(ctx, lx, -lh * 0.5, lw * 0.35);
    }
  };
  const ribs = (cx, cy, rx, ry) => {
    if (!bone) return;
    ctx.strokeStyle = JOINT; ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(cx + i * rx * 0.3, cy, ry * 0.7, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
  };
  switch (cls) {
    case 'winged':
    case 'horse': {
      legs(4, h * 0.09, h * 0.5, 0.78);
      ell(ctx, 0, -h * 0.68, L * 0.42, h * 0.24, body);               // barrel
      ell(ctx, -L * 0.1, -h * 0.74, L * 0.3, h * 0.12, lit);          // back rim
      ribs(0, -h * 0.68, L * 0.42, h * 0.24);
      ctx.fillStyle = body; ctx.beginPath();                          // neck
      ctx.moveTo(L * 0.3, -h * 0.72); ctx.lineTo(L * 0.52, -h * 1.12); ctx.lineTo(L * 0.62, -h * 1.05); ctx.lineTo(L * 0.42, -h * 0.6); ctx.closePath(); ctx.fill();
      ell(ctx, L * 0.62, -h * 1.1, h * 0.17, h * 0.1, bone ? BONE : shade(body, 1.08));   // head
      if (bone) { ell(ctx, L * 0.64, -h * 1.12, h * 0.03, h * 0.035, JOINT); joint(ctx, L * 0.52, -h * 1.1, h * 0.03); }
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, h * 0.05); ctx.beginPath();     // tail
      ctx.moveTo(-L * 0.42, -h * 0.72); ctx.quadraticCurveTo(-L * 0.6, -h * 0.5, -L * 0.56, -h * 0.2); ctx.stroke();
      if (cls === 'winged') {
        ctx.fillStyle = bone ? shade(BONE, 0.9, 0.85) : shade(body, 1.15, 0.9); ctx.beginPath();
        ctx.moveTo(-L * 0.05, -h * 0.85); ctx.lineTo(-L * 0.55, -h * 1.75); ctx.lineTo(L * 0.3, -h * 1.3); ctx.closePath(); ctx.fill();
        if (bone) { ctx.strokeStyle = JOINT; ctx.lineWidth = 1; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-L * 0.05, -h * 0.85); ctx.lineTo(-L * 0.55 + i * L * 0.2, -h * 1.75 + i * h * 0.1); ctx.stroke(); } }
      }
      break;
    }
    case 'drake': {
      legs(4, h * 0.11, h * 0.3, 0.7);
      ell(ctx, 0, -h * 0.42, L * 0.5, h * 0.2, body);                 // low long body
      ell(ctx, 0, -h * 0.48, L * 0.36, h * 0.09, lit);
      ribs(0, -h * 0.42, L * 0.5, h * 0.2);
      ctx.strokeStyle = body; ctx.lineWidth = Math.max(1.5, h * 0.12); ctx.beginPath();  // tail
      ctx.moveTo(-L * 0.48, -h * 0.4); ctx.quadraticCurveTo(-L * 0.9, -h * 0.3, -L * 1.0, -h * 0.75); ctx.stroke();
      ctx.fillStyle = body; ctx.beginPath();                          // neck + head
      ctx.moveTo(L * 0.4, -h * 0.5); ctx.lineTo(L * 0.6, -h * 0.95); ctx.lineTo(L * 0.72, -h * 0.9); ctx.lineTo(L * 0.5, -h * 0.35); ctx.closePath(); ctx.fill();
      ell(ctx, L * 0.74, -h * 0.95, h * 0.2, h * 0.09, body);
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(L * 0.66, -h * 1.02); ctx.lineTo(L * 0.6, -h * 1.3); ctx.lineTo(L * 0.72, -h * 1.05); ctx.closePath(); ctx.fill();   // horn
      ctx.fillStyle = bone ? shade(BONE, 0.9, 0.8) : shade(body, 0.8, 0.85); ctx.beginPath();   // wing
      ctx.moveTo(0, -h * 0.55); ctx.lineTo(-L * 0.35, -h * 1.4); ctx.lineTo(L * 0.25, -h * 0.9); ctx.closePath(); ctx.fill();
      if (bone) ell(ctx, L * 0.78, -h * 0.97, h * 0.03, h * 0.035, JOINT);
      break;
    }
    case 'beast': {
      legs(4, h * 0.16, h * 0.42, 0.72);
      ell(ctx, 0, -h * 0.75, L * 0.5, h * 0.36, body);                // bulk
      ell(ctx, -L * 0.05, -h * 0.9, L * 0.36, h * 0.14, lit);
      ribs(0, -h * 0.75, L * 0.5, h * 0.36);
      ell(ctx, L * 0.5, -h * 0.8, h * 0.3, h * 0.26, bone ? BONE : shade(body, 1.05));    // big head
      ctx.fillStyle = bone ? BONE : '#efe9d6';                        // tusks
      ctx.beginPath(); ctx.moveTo(L * 0.66, -h * 0.68); ctx.lineTo(L * 0.86, -h * 0.5); ctx.lineTo(L * 0.7, -h * 0.6); ctx.closePath(); ctx.fill();
      if (bone) { ell(ctx, L * 0.55, -h * 0.86, h * 0.045, h * 0.05, JOINT); joint(ctx, L * 0.3, -h * 0.85, h * 0.04); }
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, h * 0.04); ctx.beginPath(); ctx.moveTo(-L * 0.5, -h * 0.8); ctx.lineTo(-L * 0.64, -h * 0.55); ctx.stroke();
      break;
    }
    case 'construct': {
      for (let i = 0; i < 4; i++) {                                   // pillar legs
        const lx = -L * 0.38 + i * (L * 0.76 / 3);
        rrect(ctx, lx - h * 0.07, -h * 0.5, h * 0.14, h * 0.5, 1, i % 2 ? body : dark);
        if (bone) joint(ctx, lx, -h * 0.25, h * 0.03);
      }
      rrect(ctx, -L * 0.5, -h * 1.0, L, h * 0.5, h * 0.06, body);     // boxy body
      rrect(ctx, -L * 0.5, -h * 1.0, L * 0.3, h * 0.5, h * 0.06, lit);
      rrect(ctx, L * 0.42, -h * 1.3, h * 0.26, h * 0.8, 2, dark);     // head block
      rrect(ctx, -L * 0.15, -h * 1.3, h * 0.12, h * 0.3, 1, dark);    // stack
      ctx.strokeStyle = bone ? JOINT : shade(body, 1.5); ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-L * 0.3 + i * L * 0.3, -h * 0.9); ctx.lineTo(-L * 0.3 + i * L * 0.3, -h * 0.6); ctx.stroke(); }   // pistons
      if (bone) ribs(0, -h * 0.75, L * 0.5, h * 0.25);
      ell(ctx, L * 0.58, -h * 1.1, h * 0.04, h * 0.04, bone ? JOINT : '#ffd76a');          // the lamp eye
      break;
    }
    case 'eldritch': {
      const hover = Math.sin((opts.t || 0) * 2) * h * 0.06;
      for (let i = 3; i >= 0; i--) {                                  // nested rings, no legs
        ell(ctx, 0, -h * 0.75 + hover, L * (0.2 + i * 0.1), h * (0.14 + i * 0.07), i % 2 ? dark : body);
      }
      ell(ctx, -L * 0.1, -h * 0.85 + hover, L * 0.22, h * 0.08, lit);
      ribs(0, -h * 0.75 + hover, L * 0.4, h * 0.3);
      ctx.strokeStyle = bone ? BONE : shade(body, 0.8); ctx.lineWidth = Math.max(1, h * 0.04);
      for (let i = 0; i < 5; i++) {                                   // tendrils reaching the ground
        const tx = -L * 0.4 + i * L * 0.2;
        ctx.beginPath(); ctx.moveTo(tx, -h * 0.55 + hover); ctx.quadraticCurveTo(tx + h * 0.15, -h * 0.25, tx - h * 0.1, 0); ctx.stroke();
        if (bone) joint(ctx, tx, -h * 0.3 + hover, h * 0.025);
      }
      ell(ctx, L * 0.3, -h * 0.85 + hover, h * 0.06, h * 0.06, bone ? JOINT : '#ffffff');  // one eye
      break;
    }
    default:
      return paintMount(ctx, 'horse', 0, 0, h, col, opts);
  }
  ctx.restore();
  return true;
}

/** The rider in the saddle: seated on the back, legs astride the barrel. */
function paintRider(ctx, cls, x, y, h, col, opts) {
  const seat = opts.seat != null ? opts.seat : (cls === 'drake' ? h * 0.42 : cls === 'construct' ? h * 0.92 : cls === 'eldritch' ? h * 0.68 : cls === 'beast' ? h * 0.98 : h * 0.62);   // V1210_RIDER_SEAT - a Fable body hands its back in
  // the figure's ground point is its feet; seated, the hips sit at the seat, so the feet hang h*0.9*0.42 below it
  const legH = h * 0.9 * 0.42;
  paintFigure(ctx, x - (opts.facing || 1) * h * 0.04, y - seat + legH * 0.75, h * 0.9, col, { bone: opts.bone, flickerOff: opts.flickerOff });
}

// ---- environment ------------------------------------------------------------
function paintSky(ctx, env, stage, W, H) {
  const light = stage.light;
  const horizon = H * 0.62;
  const night = env.night || light === 'night';
  const top = night ? '#05070f' : light === 'dawn' ? '#3a2a3f' : light === 'dusk' ? '#4a2a2a' : light === 'fire' ? '#0b0a12' : shade(env.tint, 2.2);
  const low = night ? shade(env.tint, 1.2) : light === 'dawn' ? '#c88a5a' : light === 'dusk' ? '#a85a4a' : light === 'fire' ? '#2a1810' : shade(env.accent, 0.55);
  const grd = ctx.createLinearGradient(0, 0, 0, horizon);
  if (grd && grd.addColorStop) { grd.addColorStop(0, top); grd.addColorStop(1, low); ctx.fillStyle = grd; } else ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, horizon);
  if (night) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 40; i++) { const sx = ((i * 7919) % 1000) / 1000 * W, sy = ((i * 104729) % 1000) / 1000 * horizon * 0.8; ctx.fillRect(sx, sy, 1.5, 1.5); } }
  // ground: the plane's floor, the season's cast
  const seasonK = env.season === 'winter' ? 1.45 : env.season === 'autumn' ? 1.1 : env.season === 'summer' ? 0.95 : 1.0;
  let ground = shade(env.floor, seasonK * (night ? 0.6 : 1));
  if (env.season === 'winter') ground = shade('#cfd8e0', night ? 0.55 : 0.95);
  if (env.season === 'autumn') ground = shade(env.floor, 1.0).replace('rgb(', 'rgb(') ;   // kept: the floor darkened by the plane itself
  ctx.fillStyle = ground; ctx.fillRect(0, horizon, W, H - horizon);
  ctx.fillStyle = shade(env.floor, night ? 0.4 : 0.7); ctx.fillRect(0, horizon, W, 3);   // horizon line
  // the tile stood on: a strip of its glyphs at the feet
  ctx.fillStyle = shade(env.accent, night ? 0.6 : 0.9, 0.5); ctx.font = '12px "Courier New", monospace'; ctx.textAlign = 'left';
  const glyph = env.tile === 'river' || env.tile === 'water' ? '~' : env.tile === 'forest' ? '♣' : env.tile === 'hills' || env.tile === 'mountain' ? '^' : '"';
  for (let i = 0; i < 24; i++) ctx.fillText(glyph, (i / 24) * W + ((i * 37) % 11), horizon + 18 + ((i * 53) % 40));
  // weather
  if (env.weather && env.weather.glyph) {
    ctx.fillStyle = env.weather.color || '#9fb0c0'; ctx.globalAlpha = 0.5;
    for (let i = 0; i < 18; i++) ctx.fillText(env.weather.glyph, ((i * 613) % 1000) / 1000 * W, ((i * 389) % 1000) / 1000 * horizon);
    ctx.globalAlpha = 1;
  }
  return horizon;
}

function paintWall(ctx, env, x, w, horizon, H, opts = {}) {
  const wh = H * 0.3;
  const top = horizon - wh;
  ctx.fillStyle = shade(env.wall, env.night ? 0.55 : 1);
  ctx.fillRect(x, top, w, wh + 4);
  ctx.fillStyle = shade(env.wall, env.night ? 0.75 : 1.3);
  ctx.fillRect(x, top, w * 0.12, wh);                                 // the lit face
  const merlon = w / 11;
  for (let i = 0; i < 11; i += 2) ctx.fillRect(x + i * merlon, top - merlon * 0.8, merlon, merlon * 0.8);   // crenellations
  // the gate
  const gw = w * 0.22, gx = x + w / 2 - gw / 2;
  ctx.fillStyle = opts.gateOpen ? shade(env.accent, 0.8) : shade(env.wall, 0.3);
  ctx.beginPath(); ctx.moveTo(gx, horizon + 2); ctx.lineTo(gx, horizon - wh * 0.45); ctx.arc(gx + gw / 2, horizon - wh * 0.45, gw / 2, Math.PI, 0); ctx.lineTo(gx + gw, horizon + 2); ctx.closePath(); ctx.fill();
  if (opts.gateOpen) { ctx.fillStyle = 'rgba(255,215,106,0.35)'; ctx.fillRect(gx - 6, horizon - wh * 0.5, gw + 12, wh * 0.5 + 2); }
  if (opts.gold) { ctx.fillStyle = '#ffd76a'; for (let i = 0; i < 7; i++) ell(ctx, gx + gw * 0.2 + i * 5, horizon - 3 - (i % 2) * 3, 3, 2, '#ffd76a'); }
  return top;
}

function paintWood(ctx, env, W, horizon, H, t) {
  for (let i = 0; i < 9; i++) {
    const tx = (i / 9) * W + 20, th = H * (0.28 + ((i * 7) % 5) * 0.03);
    ctx.fillStyle = shade(env.wall, 0.5); ctx.fillRect(tx - 7, horizon - th, 14, th + 2);
    ell(ctx, tx, horizon - th, 36 + (i % 3) * 8, 26, shade(env.accent, 0.35 + (i % 2) * 0.1));
  }
  // the fire
  const fx = W * 0.4, fy = horizon + H * 0.12;
  ell(ctx, fx, fy, 60 + Math.sin(t * 9) * 5, 14, 'rgba(255,140,60,0.25)');
  for (let i = 0; i < 6; i++) {
    const fl = 18 + Math.sin(t * 11 + i) * 6;
    ell(ctx, fx + (i - 2.5) * 6, fy - fl / 2, 6, fl, i % 2 ? '#ff8a3c' : '#ffd76a');
  }
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(fx - 24, fy - 3, 48, 6);
  return fx;
}

function paintPike(ctx, env, x, horizon, H) {
  ctx.fillStyle = shade(env.wall, 0.6); ctx.fillRect(x - 2, horizon - H * 0.34, 4, H * 0.34);
  ell(ctx, x, horizon - H * 0.35, 9, 11, '#2a2430');
  ctx.fillStyle = '#4a2a2a'; ctx.fillRect(x - 3, horizon - H * 0.39, 6, 5);
}

/** The Unmaking's edge: the pink-white tide from the right, covering frac of the width, jagged. */
export function paintEdge(ctx, W, H, frac, t) {
  const x0 = W * (1 - frac);
  const grd = ctx.createLinearGradient(x0 - 60, 0, x0 + 20, 0);
  if (grd && grd.addColorStop) { grd.addColorStop(0, 'rgba(255,122,217,0)'); grd.addColorStop(1, UNMAKING_INK); ctx.fillStyle = grd; } else ctx.fillStyle = UNMAKING_INK;
  ctx.fillRect(x0 - 60, 0, W - x0 + 60, H);
  ctx.fillStyle = '#fff1fb';
  ctx.beginPath(); ctx.moveTo(x0 + 20, 0);
  for (let y = 0; y <= H; y += 18) ctx.lineTo(x0 + 20 + Math.sin(y * 0.11 + t * 6) * 14, y);
  ctx.lineTo(W, H); ctx.lineTo(W, 0); ctx.closePath(); ctx.fill();
}

// ---- text ------------------------------------------------------------------
function wrapLines(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/);
  const out = []; let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    const wd = ctx.measureText ? ctx.measureText(test).width : test.length * 7;
    if (wd > maxW && line) { out.push(line); line = w; } else line = test;
  }
  if (line) out.push(line);
  return out;
}

function paintText(ctx, spec, W, H, t, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = spec.action === 'the-unmaking' ? 'rgba(3,4,9,0.92)' : 'rgba(3,4,9,0.72)'; ctx.fillRect(0, H * 0.78, W, H * 0.22);
  if (spec.action === 'the-unmaking') { ctx.fillStyle = 'rgba(3,4,9,0.82)'; ctx.fillRect(0, H * 0.04, W, H * 0.08); }   // the title reads over the pink edge
  ctx.textAlign = 'center';
  ctx.fillStyle = spec.action === 'the-unmaking' ? UNMAKING_INK : spec.action === 'the-ruin' ? '#ff7a7a' : spec.action === 'the-greenwood' || spec.action === 'the-redemption' ? '#8fd694' : '#ffd76a';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText(spec.title, W / 2, H * 0.09);
  ctx.fillStyle = '#c9d4de'; ctx.font = '14px "Courier New", monospace';
  let y = H * 0.83;
  const maxW = Math.min(W * 0.82, 880);
  for (const line of spec.lines) for (const l of wrapLines(ctx, line, maxW)) { ctx.fillText(l, W / 2, y); y += 19; }
  ctx.fillStyle = '#7f8a96'; ctx.font = 'italic 12px "Courier New", monospace';
  const foot = [spec.mount ? `${spec.mount.name} (${spec.mount.cls})` : 'afoot', `${spec.retinue.length} in the retinue`, `${spec.env.planeName}, ${spec.env.season}${spec.env.night ? ', night' : ''}`].join('  -  ');
  ctx.fillText(foot, W / 2, H * 0.975);
  ctx.restore();
}

// ----------------------------------------------------------------------------
// PAINT. The whole scene for action `spec.action` at time t (seconds since open).
// Returns true when something was drawn. Never throws on an empty retinue or a
// missing mount: the rider is drawn afoot.
// ----------------------------------------------------------------------------
export function paint(ctx, spec, W, H, t = 0) {
  if (!ctx || !spec || !(W > 0) || !(H > 0)) return false;
  const stage = STAGE[spec.action] || STAGE['the-choice'];
  const env = spec.env;
  const un = spec.action === 'the-unmaking' ? unmakingPhase(t) : null;
  ctx.save();
  ctx.fillStyle = '#030409'; ctx.fillRect(0, 0, W, H);
  if (un && un.name === 'black') { ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); paintText(ctx, spec, W, H, t, un.k); ctx.restore(); return true; }
  if (un && un.name === 'done') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); paintText(ctx, spec, W, H, t, 1); ctx.restore(); return true; }

  const horizon = paintSky(ctx, env, stage, W, H);
  // the feature the action asks for, from the save: the wall of the town just left, the wood, the pike, the edge
  if (env.feature === 'wall') paintWall(ctx, env, W * 0.56, W * 0.4, horizon, H, { gateOpen: !!stage.gateOpen, gold: !!stage.gold });
  else if (env.feature === 'wood') paintWood(ctx, env, W, horizon, H, t);
  else if (env.feature === 'pike') paintPike(ctx, env, W * 0.7, horizon, H);

  // figures: the mount at stage.mountX, the rider up, the retinue stepped back and to the right (the lead at the left stirrup)
  const bone = !!(un && (un.name === 'bone' || un.name === 'crumble'));
  const retinueBone = !!(un && ((un.name === 'bone' && un.k > 0.25) || un.name === 'crumble'));   // a beat behind
  const flickerOff = bone && !flickerOn(t);
  const h = Math.min(H * 0.2, 150);
  const mx = W * stage.mountX, my = horizon + H * 0.16;
  const facing = stage.facing || 1;
  const crumble = un && un.name === 'crumble' ? un.k : 0;

  if (crumble < 1) {
    ctx.save();
    if (crumble > 0) { ctx.globalAlpha = 1 - crumble; ctx.translate(0, crumble * h * 0.6); }
    if (spec.mount) {
      const drewBody = paintMount(ctx, spec.mount.cls, mx, my, h, spec.mount.color, { bone, flickerOff, facing, t, mountId: spec.mount.id }) === true;   // V1209_MOUNT_BODY / V1210_RIDER_SEAT
      paintRider(ctx, spec.mount.cls, mx, my, h, '#c9a86a', { bone, flickerOff, facing, seat: drewBody ? h * 0.74 : null });
    } else {
      paintFigure(ctx, mx, my, h * 1.1, '#c9a86a', { bone, flickerOff });
    }
    ctx.restore();
    ctx.save();
    if (crumble > 0) { ctx.globalAlpha = 1 - Math.max(0, crumble - 0.2) / 0.8; ctx.translate(0, Math.max(0, crumble - 0.2) * h * 0.5); }
    const n = spec.retinue.length;
    for (let i = 0; i < n; i++) {
      const c = spec.retinue[i];
      const col = c.color || JOB_INK[c.job] || '#9fb0c0';
      const dx = c.lead ? -facing * h * 1.1 : facing * (h * 1.3 + (i - 1) * h * 0.55);
      const dy = c.lead ? h * 0.05 : -h * 0.1 - (i % 3) * h * 0.08;
      paintFigure(ctx, mx + dx, my + dy, h * (c.lead ? 0.95 : 0.78 - (i % 3) * 0.05), col, { bone: retinueBone, flickerOff: retinueBone && !flickerOn(t + 0.04), job: c.job });
    }
    ctx.restore();
  }
  // the foe of the-accuser: one figure facing the rider, in the Accuser's kind's ink
  if (stage.foe) {
    const ink = spec.kind === 'engineer' ? '#8f7ad9' : spec.kind === 'rival' ? '#d15858' : '#b87700';
    paintFigure(ctx, W * 0.72, my + h * 0.02, h * 1.05, ink, { job: spec.foe || spec.kind || 'accuser' });
  }
  // the-unmaking: the edge sweeps in during stand and REACHES the rider at the flash; the bone glyphs scatter in crumble
  if (un) {
    const reach = 1 - stage.mountX - 0.04;   // the fraction of the width that puts the edge's lip at the rider's flank
    const sweep = un.name === 'stand' ? un.k * reach * 0.8 : un.name === 'flash' ? reach * 0.8 + un.k * reach * 0.2 : un.name === 'bone' ? reach + un.k * 0.08 : reach + 0.08 + un.k * (1 - reach - 0.08);
    paintEdge(ctx, W, H, Math.min(1, sweep), t);
    if (un.name === 'flash') { ctx.fillStyle = `rgba(255,255,255,${1 - un.k})`; ctx.fillRect(0, 0, W, H); }
    if (un.name === 'crumble') {
      ctx.fillStyle = BONE; ctx.font = `${(h * 0.14) | 0}px "Courier New", monospace`; ctx.textAlign = 'center';
      const glyphs = ['o', '/', '\\', '-', '|', '(', ')'];
      for (let i = 0; i < 26 + spec.retinue.length * 5; i++) {
        const gx = mx + ((i * 73) % 200 - 100) * (1 + un.k * 2), gy = my - h * 0.4 + ((i * 131) % 120 - 60) * (1 - un.k) + un.k * h * 0.6;
        ctx.globalAlpha = 1 - un.k * 0.8; ctx.fillText(glyphs[i % glyphs.length], gx, gy);
      }
      ctx.globalAlpha = 1;
    }
  }
  paintText(ctx, spec, W, H, t, un ? 1 : Math.min(1, t * 2 + 0.3));
  ctx.restore();
  return true;
}

/** The retinue's ink by job, when a companion carries no colour. */
export const JOB_INK = {
  Retainer: '#9fb0c0', Guard: '#8fa0b8', Healer: '#8fd694', Lancer: '#e8c268', Thief: '#7f8a96', Magus: '#8f7ad9',
  Bard: '#d9a3c9', Bureau: '#c9b89a', Scout: '#a3c9a3', Smith: '#b87700', Beastward: '#a37a4a', Officer: '#ffd76a',
  Seeker: '#8fe0ff', Bulwark: '#7a8aa3', Loremaster: '#c9c9a3',
};

// ----------------------------------------------------------------------------
// A counting context for the harness and the self check: wraps any 2D context
// (or nothing) and counts every primitive call, so "drew nothing" is a number.
// ----------------------------------------------------------------------------
const PRIMS = ['fillRect', 'strokeRect', 'fill', 'stroke', 'fillText', 'strokeText', 'drawImage', 'clearRect'];
export function countingCtx(inner = null) {
  const counts = { total: 0 };
  const base = inner || {};
  const ctx = new Proxy(base, {
    get(target, k) {
      if (k === '__counts') return counts;
      const v = target[k];
      if (typeof k === 'string' && PRIMS.includes(k)) {
        return (...a) => { counts.total++; counts[k] = (counts[k] | 0) + 1; return typeof v === 'function' ? v.apply(target, a) : undefined; };
      }
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return (...a) => (typeof v === 'function' ? v.apply(target, a) : { addColorStop() {} });
      if (k === 'measureText') return (s) => (typeof v === 'function' ? v.call(target, s) : { width: String(s == null ? '' : s).length * 7 });
      if (typeof v === 'function') return (...a) => v.apply(target, a);
      if (v === undefined && typeof k === 'string') return () => {};
      return v;
    },
    set(target, k, val) { target[k] = val; return true; },
  });
  return ctx;
}

/** A plain Game stand-in for the self check and the harness: n companions, a mount id, a plane id. */
export function stub({ n = 2, mountId = 'courser', planeId = 'material', season = 0, night = false } = {}) {
  const jobs = ['Retainer', 'Healer', 'Magus', 'Scout', 'Bard', 'Bulwark', 'Thief', 'Officer'];
  const party = []; for (let i = 0; i < n; i++) party.push({ id: `c${i}`, name: `Companion ${i + 1}`, job: jobs[i % jobs.length], alive: true });
  const mount = MOUNTS.find((m) => m.id === mountId) || null;
  const planeDef = PLANES.find((p) => p.id === planeId) || PLANES[0];
  return { party, mount, planeDef, march: { x: 1, y: 1, tiles: [[null, null], [null, 'grass']], night }, _season: season, cavalierGiven: 'the rider' };
}

export function selfCheck() {
  const problems = [];
  const audit = classAudit();
  if (audit.count !== 96) problems.push(`MOUNTS is ${audit.count}, the brief binds to every mount; 96 expected after the 2026-11-13 audit`);
  for (const c of CLASSES) if (!audit.by[c].length) problems.push(`no mount falls in class ${c}`);
  if (classOf('pegasus') !== 'winged') problems.push('pegasus is not winged');
  if (classOf('brassdray') !== 'construct') problems.push('brassdray is not a construct');
  // V1209_MOUNT_BODY - every class names a body chain; headless (no WebGL) the body path must step aside without a throw
  for (const c of CLASSES) if (!(MOUNT_BODY[c] && MOUNT_BODY[c].length)) problems.push(`class ${c} has no MOUNT_BODY chain`);
  try { if (paintMountBody(null, 'horse', 0, 0, 10, 1, 0) !== false) problems.push('paintMountBody drew with no ctx'); } catch (e) { problems.push('paintMountBody threw: ' + e.message); }
  if (classOf('unmaking') !== 'eldritch') problems.push('the Unmaking Steed is not eldritch');
  if (classOf('warelephant') !== 'beast') problems.push('the war-elephant is not a beast');
  if (classOf('wardrake') !== 'drake') problems.push('the war-drake is not a drake');
  if (classOf('courser') !== 'horse') problems.push('the courser is not a horse');
  if (classOf('clinkercolt') !== 'horse') problems.push('the Clinker Colt is not a horse');
  if (ACTIONS.length !== 8) problems.push('eight actions');
  for (const a of ACTIONS) if (!TITLES[a] || !STAGE[a]) problems.push(`${a} has no title or stage`);
  // every action × 4 party sizes × 6 classes draws, and draws more than a blank would
  const ids = { horse: 'courser', winged: 'pegasus', drake: 'wardrake', beast: 'warelephant', construct: 'brassdray', eldritch: 'unmaking' };
  for (const a of ACTIONS) for (const n of [0, 1, 3, 6]) for (const c of CLASSES) {
    const g = stub({ n, mountId: ids[c] });
    const spec = compose(g, a, { serial: 1 });
    if (!spec) { problems.push(`${a} did not compose`); continue; }
    if (spec.retinue.length !== n) problems.push(`${a} drew ${spec.retinue.length} companions for a party of ${n}`);
    if (spec.mount.cls !== c) problems.push(`${a} mount ${ids[c]} composed as ${spec.mount.cls}, not ${c}`);
    const ctx = countingCtx();
    try { paint(ctx, spec, 960, 540, a === 'the-unmaking' ? 1.2 : 1.0); } catch (e) { problems.push(`${a}/${n}/${c} threw: ${e && e.message}`); continue; }
    if (ctx.__counts.total < 40) problems.push(`${a}/${n}/${c} drew only ${ctx.__counts.total} primitives`);
  }
  // the dead are absent; a mountless rider still draws
  const g2 = stub({ n: 3 }); g2.party[1].alive = false;
  const s2 = compose(g2, 'the-flight');
  if (s2.retinue.length !== 2) problems.push('a dead companion was drawn');
  const s3 = compose({ party: [], mount: null, planeDef: null }, 'the-choice');
  const c3 = countingCtx(); paint(c3, s3, 640, 360, 0.5);
  if (c3.__counts.total < 30) problems.push('a mountless rider draws nothing');
  // the Unmaking timeline
  if (unmakingPhase(0.1).name !== 'stand' || unmakingPhase(0.9).name !== 'flash' || unmakingPhase(1.2).name !== 'bone' || unmakingPhase(2.0).name !== 'crumble' || unmakingPhase(2.8).name !== 'black' || unmakingPhase(9).name !== 'done') problems.push('the Unmaking phases are out of order');
  if (Math.abs(UNMAKING_SECONDS - 3.15) > 1e-9) problems.push('the Unmaking is not ~3 s');
  if (flickerOn(0) !== true || flickerOn(1 / 24 + 1e-6) !== false) problems.push('the 12 Hz flicker');
  const line = unmakingLine(compose(stub({ n: 2, mountId: 'elk' }), 'the-unmaking'));
  if (!/took the rider and Rime Elk at .* with 2 companions/.test(line)) problems.push(`chronicle line: ${line}`);
  return problems;
}
