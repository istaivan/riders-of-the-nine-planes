// ============================================================================
// THE MONSTER STAGE — v12.06 (V1206_MONSTER_STAGE). Total War only.
//
// Non-humanoid monsters get their own bodies on the great field. The men
// stay the articulated soldiers. A human people of a nest (brigands, reavers,
// hill-clans, deserters, cinderfolk, rimefolk) stays on that mesh.
//
// EXPANSION PLAN. Every id in plan() is owed one authored model from Aura
// AI's Fable 5.2. model is null until that file is in the tree. This ship
// does not invent the client, the prompt, or the file. When a cast's model
// is a real path, prefersModel is true and a later ship draws that file
// first. Until then paint() is the body: a lit volume, finer than the men,
// which is the joke the field keeps.
//
// HEADS. A monster unit is the beasts that are there, not a human regiment.
// An Edge Beast is one. Kin of one type are one squad, and heads is how
// many came. The unit card says that count. A nest warband already counted
// its own people (unittypes.menOfNest); the card says that number, and the
// ground shows a squad of them, never a second mass of men.
// The Edge Beasts are the massive, powerful end. Their height and their
// blow read the hp and atk they already have.
// ============================================================================

import * as BESTIARY from './bestiary.js';

// The six, and what they loose, copied from the roster the field already has.
// tools/v1206_harness.mjs refuses the ship if hp, atk, or the loose drifts
// from data.js ENEMIES and outsiders.js outsiderShot. This file does not
// import those modules: battlefield imports this one.
const EDGE = {
  oculant:    { name: 'the Oculant Tyrant', glyph: 'Θ', color: '#b07ae0', hp: 88, atk: 9 },
  maulwyrm:   { name: 'the Maulwyrm',       glyph: 'Ѧ', color: '#ff8a3c', hp: 96, atk: 10 },
  hoarlevian: { name: 'the Hoar-Leviathan', glyph: 'Ҥ', color: '#bfe9ff', hp: 96, atk: 10 },
  pyrelisk:   { name: 'the Pyrelisk',       glyph: 'Ψ', color: '#ffd76a', hp: 84, atk: 9 },
  graveregal: { name: 'the Grave-Regal',    glyph: '₲', color: '#a8e05f', hp: 88, atk: 9 },
  uncolossus: { name: 'the Un-Colossus',    glyph: 'Ʊ', color: '#c0c0d8', hp: 110, atk: 11 },
};
const LOOSE = {
  oculant:    { style: 'beam', reach: 8, glyph: '✶', still: false, breath: false },
  maulwyrm:   { style: 'beam', reach: 6, glyph: '≈', still: false, breath: true },
  hoarlevian: { style: 'beam', reach: 7, glyph: '*', still: false, breath: true },
  pyrelisk:   { style: 'beam', reach: 5, glyph: 'Ψ', still: true,  breath: false },
  graveregal: { style: 'arc',  reach: 6, glyph: '·', still: false, breath: false },
  uncolossus: { style: 'arc',  reach: 5, glyph: '●', still: false, breath: false },
};
const HUMAN = new Set(['brigands', 'reavers', 'hillclans', 'deserters', 'cinderfolk', 'rimefolk']);
const NEST_CLASS = {
  kobolds: 'small', goblins: 'small', boggarts: 'small', gloamkin: 'small',
  gnolls: 'hunched', bugbears: 'hunched', beastmen: 'hunched', hobgoblins: 'hunched',
  ogres: 'tall', lizardfolk: 'tailed', troglodytes: 'tailed', skyreavers: 'winged',
};

import * as MODELS from './monstermodels.js';   // V1207_MODELS - the bodies Fable wrote
import * as SCALE from './scaledoctrine.js';    // V1208_SCALE - every height in men, against the wall
import * as BEASTFORMS from './beastforms.js';  // V1243_EVERY_BEAST - the body each plane monster wears, and its colours
export const MARK = 'V1206_MONSTER_STAGE';
export const MARK_MODELS = 'V1207_MODELS';
/** The model file for a stage id, from the manifest, or null: 12.06's `model: null` filled where the body exists. */
export function modelOf(id) { const e = MODELS.entryFor(id); return e ? MODELS.MODELS_DIR + e.file : null; }
export const DUE = 'Aura AI Fable 5.2';
/** A squad, not a regiment. The ground never draws more bodies than this. */
export const DRAW_MAX = 12;
export const SQUAD_MAX = 12;

const EDGE_IDS = ['oculant', 'maulwyrm', 'hoarlevian', 'pyrelisk', 'graveregal', 'uncolossus'];
const BY_GLYPH = { 'Θ': 'oculant', 'Ѧ': 'maulwyrm', 'Ҥ': 'hoarlevian', 'Ψ': 'pyrelisk', '₲': 'graveregal', 'Ʊ': 'uncolossus' };

const NEST_IDS = [
  'kobolds', 'goblins', 'boggarts', 'gloamkin', 'gnolls', 'bugbears', 'beastmen',
  'hobgoblins', 'ogres', 'lizardfolk', 'troglodytes', 'skyreavers',
];
const NEST_TALL = { small: 1.05, hunched: 1.45, tall: 2.8, tailed: 1.45, winged: 1.6 };

/** One attack per kind the bestiary already names. Melee stays in the press. A volley uses the field's own loose. */
const KIND_ATTACK = {
  hobgoblin: { mode: 'volley', style: 'arc', reach: 4, glyph: '/', frac: 0.018, reload: 2.6, name: 'the spear' },
  gnoll: { mode: 'melee', power: 1.3, name: 'the bite' },
  boggart: { mode: 'volley', style: 'beam', reach: 4, glyph: '✶', frac: 0.02, reload: 3.0, name: 'the hex' },
  ogre: { mode: 'melee', power: 1.5, name: 'the club' },
  lizard: { mode: 'volley', style: 'beam', reach: 3, glyph: '~', frac: 0.02, reload: 2.4, name: 'the spit' },
  bugbear: { mode: 'melee', power: 1.35, name: 'the grab' },
  troglodyte: { mode: 'melee', power: 1.15, name: 'the stench' },
  beastman: { mode: 'melee', power: 1.25, name: 'the gore' },
  cinder: { mode: 'volley', style: 'arc', reach: 4, glyph: '°', frac: 0.03, reload: 3.0, name: 'the cinder', breath: true },
  rime: { mode: 'volley', style: 'beam', reach: 4, glyph: '*', frac: 0.025, reload: 3.0, name: 'the rime', breath: true },
  gloam: { mode: 'volley', style: 'beam', reach: 5, glyph: '·', frac: 0.02, reload: 2.8, name: 'the gloom' },
  sky: { mode: 'volley', style: 'arc', reach: 5, glyph: '·', frac: 0.02, reload: 2.4, name: 'the stone' },
  wolf: { mode: 'melee', power: 1.2, name: 'the bite' },
  wraith: { mode: 'volley', style: 'beam', reach: 5, glyph: '✶', frac: 0.025, reload: 2.8, name: 'the chill' },
  goblin: { mode: 'volley', style: 'arc', reach: 3, glyph: '·', frac: 0.015, reload: 2.2, name: 'the dart' },
  construct: { mode: 'volley', style: 'arc', reach: 5, glyph: '●', frac: 0.022, reload: 3.4, name: 'the bolt' },
  vine: { mode: 'melee', power: 1.15, name: 'the lash' },
  wisp: { mode: 'volley', style: 'beam', reach: 4, glyph: '✧', frac: 0.016, reload: 2.2, name: 'the spark' },
  clerk: { mode: 'volley', style: 'arc', reach: 4, glyph: '▤', frac: 0.012, reload: 2.6, name: 'the paper' },
  jelly: { mode: 'volley', style: 'arc', reach: 3, glyph: '●', frac: 0.02, reload: 2.8, name: 'the splash' },
  beast: { mode: 'melee', power: 1.15, name: 'the rush' },
};

function edgeIdOf(fig) {
  if (!fig) return null;
  const id = fig.id || fig.type || fig.outsider || null;
  if (id && EDGE_IDS.indexOf(id) >= 0) return id;
  // V1238_CAST_BY_IDENTITY - by glyph ONLY for a fig that is a beast by construction (an outsider wing, a glyphOnly
  // plane enemy). Mount glyphs collide with Edge glyphs (Cloud Pegasus Ψ, Rime Elk Ѧ): a named mount or company fig
  // carrying its mount's glyph cast as that Edge Beast - measured, probe_identity.mjs.
  if ((fig.job === 'outsider' || fig.glyphOnly || fig.outside) && BY_GLYPH[fig.glyph]) return BY_GLYPH[fig.glyph];
  const n = String(fig.name || '').toLowerCase();
  if (n.indexOf('oculant') >= 0) return 'oculant';
  if (n.indexOf('maulwyrm') >= 0) return 'maulwyrm';
  if (n.indexOf('leviathan') >= 0) return 'hoarlevian';
  if (n.indexOf('pyrelisk') >= 0) return 'pyrelisk';
  if (n.indexOf('grave-regal') >= 0 || n.indexOf('grave regal') >= 0) return 'graveregal';
  if (n.indexOf('un-colossus') >= 0 || n.indexOf('uncolossus') >= 0) return 'uncolossus';
  return null;
}

function peopleClass(id) {
  if (!id) return '';
  if (HUMAN.has(id)) return 'human';
  return NEST_CLASS[id] || '';
}

function looseAttack(id) {
  const shot = LOOSE[id];
  if (!shot) return { mode: 'melee', power: 2.2, name: 'the bulk' };
  return {
    mode: 'volley', style: shot.style, reach: shot.reach | 0, glyph: shot.glyph,
    frac: shot.breath ? 0.055 : 0.045, reload: shot.breath ? 3.2 : 2.8,
    still: !!shot.still, breath: !!shot.breath,
    name: shot.breath ? 'the breath' : (shot.style === 'beam' ? 'the ray' : 'the hurl'),
  };
}

function clampHeads(n, fallback) {
  const h = (n | 0) > 0 ? (n | 0) : (fallback | 0);
  if (!(h > 0)) return 1;
  return Math.max(1, Math.min(SQUAD_MAX, h));
}

/** The ids Aura AI's Fable 5.2 will write. model is null on every row. */
export function plan() {
  const rows = [];
  for (const id of EDGE_IDS) rows.push({ id, kind: 'edge', model: modelOf(id), due: DUE });
  for (const id of NEST_IDS) rows.push({ id, kind: 'nest', model: modelOf(id), due: DUE });
  for (const id of Object.keys(KIND_ATTACK)) rows.push({ id, kind: 'creature', model: modelOf(id), due: DUE });
  return rows;
}

export function prefersModel(cast) {
  return !!(cast && cast.model);
}

/**
 * The stage record for a field unit, or null when the men stay men.
 * model is always null in this ship.
 */
export function cast(u) {
  if (!u) return null;
  const fig = u.fig || u;
  const species = u.species || fig.species || '';
  if (species && peopleClass(species) === 'human') return null;
  const edge = edgeIdOf(fig);
  const monster = BESTIARY.isMonster(fig);
  const creature = BESTIARY.isCreature(fig);
  const nest = !!(species && peopleClass(species) && peopleClass(species) !== 'human');
  const beast = !!(fig.beast && BEASTFORMS.everyBeastOn());   // V1243_EVERY_BEAST - cutaway.foeRank marks every plane monster
  if (!edge && !monster && !creature && !nest && !beast) return null;

  if (edge || monster) {
    const id = edge || 'outsider';
    const proto = edge ? EDGE[id] : null;
    const heads = clampHeads((fig.heads | 0) || (u.heads | 0), 1);
    const hp = proto ? (proto.hp | 0) : 84;
    const atk = proto ? (proto.atk | 0) : 9;
    return {
      id, edge: true, tally: heads > 1 ? 'squad' : 'one', kind: 'edge', shape: id,
      name: (proto && proto.name) || fig.name || 'the beast',
      heads, model: modelOf(id), due: DUE,
      menTall: SCALE.tallOf(id, { edge: true, hp }),   // V1208_SCALE - the largest thing on the field, modestly (12.06: max(12, hp/5))
      power: Math.max(2.2, atk / 3),
      color: (proto && proto.color) || fig.color || '#c9a86a',
      glyph: (proto && proto.glyph) || fig.glyph || 'Ω',
      attack: edge ? looseAttack(id) : { mode: 'melee', power: 2.2, name: 'the bulk' },
    };
  }

  if (nest) {
    const cls = peopleClass(species);
    const kind = BESTIARY.creatureKind({ name: species });
    const attack = KIND_ATTACK[kind] || KIND_ATTACK.beast;
    return {
      id: species, edge: false, tally: 'warband', kind, shape: cls === 'tall' ? 'ogre' : cls,
      name: species, plural: species,
      heads: Math.max(1, (u.men0 | 0) || (fig.men | 0) || (u.men | 0) || 1),
      model: modelOf(species) || modelOf(kind), due: DUE,
      menTall: (SCALE.statureOf ? SCALE.statureOf(species, kind) : 0) || SCALE.KIND_TALL[kind] || NEST_TALL[cls] || 1.4,   // V1208_SCALE; V1212_LORE_STATURE - the warband's own stature, by species
      power: attack.mode === 'melee' ? attack.power : 1,
      color: fig.color || '#c9a86a', glyph: fig.glyph || '?',
      attack,
    };
  }

  if (beast) {   // V1243_EVERY_BEAST - its own body (Aura's where Aura made the shape, else a finished house form), its own colours
    const body = BEASTFORMS.bodyOf(fig);
    const kindB = BESTIARY.creatureKind(fig);
    const attackB = KIND_ATTACK[kindB] || KIND_ATTACK[body] || KIND_ATTACK.beast;
    const headsB = clampHeads((fig.heads | 0) || (u.heads | 0), 1);
    return {
      id: body, edge: false, tally: headsB > 1 ? 'squad' : 'one', kind: kindB, shape: kindB, plan: BEASTFORMS.planOfBody(body), body,
      name: fig.name || kindB, heads: headsB, model: modelOf(body), due: DUE,
      menTall: BEASTFORMS.talls(body),
      power: attackB.mode === 'melee' ? attackB.power : 1,
      color: fig.color || '#c9a86a', glyph: fig.glyph || '?',
      attack: attackB, ramp: BEASTFORMS.rampOf(fig.color),
    };
  }
  const kind = BESTIARY.creatureKind(fig);
  const attack = KIND_ATTACK[kind] || KIND_ATTACK.beast;
  const heads = clampHeads((fig.heads | 0) || (u.heads | 0), 1);
  return {
    id: kind, edge: false, tally: heads > 1 ? 'squad' : 'one', kind, shape: kind,
    name: fig.name || kind, heads, model: modelOf(kind), due: DUE,
    menTall: SCALE.tallOf(kind),   // V1208_SCALE (12.06: ogre 2.8, wolf 1.15, else 1.7)
    power: attack.mode === 'melee' ? attack.power : 1,
    color: fig.color || '#c9a86a', glyph: fig.glyph || '?',
    attack,
  };
}


// ---- V1212_SQUAD_FIT - a squad's bodies fit its own front (Douglas, 2026-11-13: "tone it down" when a unit of biggish individuals
// overfills the field). Drawing only: the heads, the frontage and the fight are untouched. The bodies stand as many abreast as the
// unit's frontW holds at their own breadth (scaledoctrine.girthOf), FIT_RANKS deep, never past DRAW_MAX.
export const FIT_RANKS = 3;
export const FIT_OVERLAP = 0.85;     // neighbours may overlap by 15 % of a body's breadth - a press, not a parade
/** { perRow, rows, cap, spacing, rankStep, girth } for a staged squad on a field, or null (a lone Edge Beast, or no field yet). */
export function fitOf(u) {
  if (!u || !(u.frontW > 0) || !u.g) return null;
  const key = `${u.frontW}|${u.men | 0}`;
  if (u._fit && u._fit.key === key) return u._fit.v;
  const c = cast(u);
  let v = null;
  if (c && !(c.edge && c.heads <= 1)) {
    const g = u.g, file = g.file || 0.9, manW = g.manW || file;
    const girth = SCALE.girthOf ? SCALE.girthOf(c.id, c.kind) : 1;
    const spacing = Math.max(file * 0.6, manW * girth * FIT_OVERLAP);
    const perRow = Math.max(1, Math.min(DRAW_MAX, Math.floor((u.frontW * visualFootprintOf(u)) / spacing)));   // V1213_DEPLOY_KNOB - the drawn block narrows, the slot does not
    const cap = Math.max(1, Math.min(DRAW_MAX, perRow * FIT_RANKS));
    v = { perRow, rows: Math.ceil(cap / perRow), cap, spacing, rankStep: Math.max(g.rank || 0.8, manW * girth * 0.9), girth };
  }
  u._fit = { key, v };
  return v;
}
/** Where staged body k stands relative to the unit's anchor (the painter asks; null hands it to battlefield.markOffset). */
export function layoutAt(u, k) {
  const f = fitOf(u);
  if (!f) return null;
  const col = k % f.perRow, row = Math.floor(k / f.perRow);
  const jitter = (((k * 2654435761) >>> 0) % 1000 / 1000 - 0.5) * f.spacing * 0.18;   // a press is not a parade ground
  return { ox: (col - (f.perRow - 1) / 2) * f.spacing + jitter, oz: -(u.dir || 1) * row * f.rankStep };
}

// ---- V1213_FOOTPRINT - heads are a VIEW of the warband's weight: men / mass (scaledoctrine.massOf). The fight reads men. -----------
/** The beasts a warband's `men` (man-equivalents) stand for: men / mass, whole, at least 1 while any weight stands. */
export function headsOfMen(men, c) {
  const n = men | 0;
  if (n <= 0) return 0;
  if (!c || c.tally !== 'warband' || !SCALE.FOOTPRINT_ON || !SCALE.massOf) return n;
  return Math.max(1, Math.round(n / SCALE.massOf(c.id, c.kind)));
}
/** A unit's deploy width per man-equivalent (battlefield.makeField): girth / mass for a big-bodied warband, 1 for everything else. */
export function footprintOf(u) {
  const c = cast(u);
  if (!c || c.tally !== 'warband' || !SCALE.footprintOf || !SCALE.FOOTPRINT_DEPLOY) return 1;   // V1213_DEPLOY_KNOB - mechanical width only when asked
  return SCALE.footprintOf(c.id, c.kind);
}
/** V1213_DEPLOY_KNOB - the DRAWN block's share of the unit's slot: girth / mass for a big-bodied warband (fewer, wider bodies), 1 otherwise. */
export function visualFootprintOf(u) {
  const c = cast(u);
  if (!c || c.tally !== 'warband' || !SCALE.footprintOf || SCALE.FOOTPRINT_DEPLOY) return 1;
  return SCALE.footprintOf(c.id, c.kind);
}
/** How many bodies the field sets down. The card may name more; the ground stops at a squad. */
export function shown(u) {
  const n = alive(u);
  const fit = fitOf(u);   // V1212_SQUAD_FIT - no more bodies than the squad's own front holds
  return n > 0 ? Math.min(n, DRAW_MAX, fit ? fit.cap : DRAW_MAX) : 0;
}

/** How many of this unit are still standing. One beast stays one until it falls. */
export function alive(u) {
  const c = cast(u);
  if (!c || (u.men | 0) <= 0) return 0;
  if (c.tally === 'warband') return headsOfMen(u.men, c);   // V1213_FOOTPRINT - the beasts standing, not the weight
  if (c.heads <= 1) return 1;
  const men0 = u.men0 | 0;
  if (!(men0 > 0)) return c.heads;
  return Math.max(1, Math.min(c.heads, Math.round(c.heads * ((u.men | 0) / men0))));
}

function bare(name) {
  return String(name || 'beasts').replace(/^(a|an|the)\s+/i, '');
}

/** The card line, or null so a wing of men keeps its own line. The number is the beasts. */
export function cardOf(u) {
  const c = cast(u);
  if (!c) return null;
  if (c.tally === 'warband') {
    const men = headsOfMen(u.men, c), men0 = headsOfMen(u.men0, c);   // V1213_FOOTPRINT - the card counts the beasts
    return `${c.plural || c.name} · ${men}` + (men0 > men ? `/${men0}` : '');
  }
  const n = alive(u);
  const word = c.heads > 1 ? bare(c.name) : c.name;
  return `${word} · ${n}` + (c.heads > n ? `/${c.heads}` : '');
}

/** 1 for a man. An Edge Beast multiplies the press by the atk it already has. */
export function powerOf(u) {
  const c = cast(u);
  if (!c) return 1;
  return c.power || 1;
}

/** A loose the field can fire, or null when this body only fights in the press. */
export function volleyOf(u) {
  const c = cast(u);
  const a = c && c.attack;
  if (!a || a.mode !== 'volley') return null;
  return {
    style: a.style === 'beam' ? 'beam' : 'arc',
    glyph: a.glyph || '·',
    ink: c.color || '#ff5566',
    kind: a.breath ? 'breath' : (a.style === 'beam' ? 'beam' : 'round'),
    naphtha: false,
    wildfire: !!a.breath,
    name: a.name || '',
    variant: null,
    reach: a.reach | 0,
    frac: a.frac,
    reload: a.reload,
    still: !!a.still,
  };
}

function shade(hex, k) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || '#aaaaaa'));
  if (!m) return hex || '#aaaaaa';
  const c = (i) => Math.max(0, Math.min(255, Math.round(parseInt(m[i], 16) * k)));
  return `rgb(${c(1)},${c(2)},${c(3)})`;
}

/**
 * The stand-in body. Higher realism than the men: a shadow, a lit mass, a
 * rim, a specular. Returns false only when there is nothing to draw.
 * A real Fable file is not drawn here; prefersModel says when one exists.
 */
export function paint(ctx, cast, x, y, h, t, hurt, phase) {
  if (!ctx || !cast || !(h > 0)) return false;
  // V1207_MODELS - the model is drawn first by monstermodels.paint; this body stands in whenever it cannot
  const tall = cast.menTall || 1.6;
  const cap = cast.edge ? 520 : h * 3.4;
  const H = Math.max(4, Math.min(h * tall, cap));
  const sag = Math.max(0, Math.min(1, hurt || 0));
  const sway = Math.sin((phase || 0) + (t || 0)) * H * 0.03;
  const col = cast.color || '#c9a86a';
  const dark = shade(col, 0.45 + sag * 0.2);
  const lit = shade(col, 1.25);
  ctx.save();
  ctx.translate(x, y + sag * H * 0.08);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, H * 0.42, H * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(1, H * 0.035);
  ctx.lineJoin = 'round';
  bodyOf(ctx, cast, H, sway, lit, dark);
  ctx.restore();
  return true;
}

function bodyOf(ctx, cast, H, sway, lit, dark) {
  const id = cast.shape || cast.id;
  if (id === 'oculant') {
    ctx.beginPath(); ctx.ellipse(sway, -H * 0.42, H * 0.22, H * 0.38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = lit; ctx.beginPath(); ctx.ellipse(sway, -H * 0.72, H * 0.16, H * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101018'; ctx.beginPath(); ctx.arc(sway, -H * 0.72, H * 0.05, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (id === 'maulwyrm') {
    ctx.beginPath(); ctx.ellipse(-H * 0.05, -H * 0.28, H * 0.55, H * 0.16, sway * 0.02, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(H * 0.42, -H * 0.4, H * 0.16, H * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a0a08'; ctx.beginPath(); ctx.ellipse(H * 0.5, -H * 0.4, H * 0.06, H * 0.04, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (id === 'hoarlevian') {
    ctx.fillStyle = lit; ctx.beginPath(); ctx.ellipse(0, -H * 0.32, H * 0.5, H * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.moveTo(-H * 0.2, -H * 0.4); ctx.lineTo(-H * 0.05, -H * 0.7); ctx.lineTo(H * 0.05, -H * 0.4); ctx.fill();
    return;
  }
  if (id === 'pyrelisk') {
    ctx.beginPath(); ctx.ellipse(0, -H * 0.3, H * 0.18, H * 0.34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = lit; ctx.beginPath(); ctx.moveTo(-H * 0.12, -H * 0.55); ctx.lineTo(0, -H * 0.85); ctx.lineTo(H * 0.14, -H * 0.5); ctx.fill();
    return;
  }
  if (id === 'graveregal') {
    ctx.beginPath(); ctx.ellipse(0, -H * 0.28, H * 0.28, H * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = lit; ctx.fillRect(-H * 0.1, -H * 0.62, H * 0.2, H * 0.08);
    ctx.beginPath(); ctx.moveTo(-H * 0.16, -H * 0.62); ctx.lineTo(0, -H * 0.82); ctx.lineTo(H * 0.16, -H * 0.62); ctx.fill();
    return;
  }
  if (id === 'uncolossus') {
    ctx.beginPath(); ctx.moveTo(-H * 0.28, 0); ctx.lineTo(-H * 0.22, -H * 0.55); ctx.lineTo(0, -H * 0.95); ctx.lineTo(H * 0.22, -H * 0.55); ctx.lineTo(H * 0.28, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(0, -H * 0.48, H * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = lit; ctx.beginPath(); ctx.arc(0, -H * 0.48, H * 0.08, 0, Math.PI * 2); ctx.stroke();
    return;
  }
  if (id === 'small' || id === 'goblin' || id === 'hobgoblin') {
    const hh = H * 0.85;
    ctx.beginPath(); ctx.ellipse(sway * 0.2, -hh * 0.4, hh * 0.22, hh * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(sway * 0.2, -hh * 0.78, hh * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lit; ctx.beginPath(); ctx.arc(sway * 0.2 - hh * 0.1, -hh * 0.86, hh * 0.04, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (id === 'ogre' || id === 'tall') {
    ctx.beginPath(); ctx.ellipse(0, -H * 0.4, H * 0.28, H * 0.32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -H * 0.78, H * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark; ctx.fillRect(H * 0.2, -H * 0.7, H * 0.08, H * 0.45);
    return;
  }
  if (id === 'wolf') {
    ctx.beginPath(); ctx.ellipse(0, -H * 0.28, H * 0.46, H * 0.16, sway * 0.01, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(H * 0.4, -H * 0.36, H * 0.14, H * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (id === 'winged' || id === 'sky') {
    ctx.fillStyle = dark; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(0, -H * 0.5); ctx.lineTo(-H * 0.7, -H * 0.7); ctx.lineTo(-H * 0.15, -H * 0.35); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -H * 0.5); ctx.lineTo(H * 0.7, -H * 0.7); ctx.lineTo(H * 0.15, -H * 0.35); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = cast.color || '#c9a86a';
    ctx.beginPath(); ctx.ellipse(0, -H * 0.4, H * 0.12, H * 0.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    return;
  }
  if (id === 'jelly') {
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.ellipse(0, -H * 0.22, H * 0.36, H * 0.24, 0, Math.PI, 0); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = lit;
    ctx.beginPath(); ctx.arc(-H * 0.08, -H * 0.28, H * 0.03, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (id === 'wraith' || id === 'gloam') {
    ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.moveTo(-H * 0.2, -H * 0.7); ctx.quadraticCurveTo(0, -H * 1.0, H * 0.2, -H * 0.7); ctx.lineTo(H * 0.1, 0); ctx.lineTo(-H * 0.1, 0); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = lit; ctx.fillRect(-H * 0.06, -H * 0.72, H * 0.04, H * 0.04);
    return;
  }
  ctx.beginPath(); ctx.ellipse(sway, -H * 0.38, H * 0.32, H * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = lit; ctx.beginPath(); ctx.arc(sway + H * 0.08, -H * 0.5, H * 0.05, 0, Math.PI * 2); ctx.fill();
  if (cast.glyph) {
    ctx.fillStyle = '#101018';
    ctx.font = `bold ${Math.max(8, Math.floor(H * 0.22))}px "Courier New", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(cast.glyph, sway, -H * 0.36);
  }
}

export function selfCheck() {
  const problems = [];
  const due = plan();
  if (due.length < 30) problems.push('the plan does not name the monsters');
  for (const row of due) {
    if (row.model !== null) problems.push(row.id + ' already claims a file');
    if (row.due !== DUE) problems.push(row.id + ' is not owed to Aura AI Fable 5.2');
  }
  if (cast({ fig: { job: 'wing', kind: 0, name: 'the spears' } })) problems.push('a wing of men was staged');
  if (cast({ species: 'cinderfolk', fig: { job: 'wing', kind: 0, name: 'cinderfolk' } })) problems.push('cinderfolk left the human mesh');
  if (cast({ species: 'reavers', fig: { name: 'reaver' } })) problems.push('a reaver was staged');
  const gnoll = cast({ species: 'gnolls', fig: { job: 'wing', kind: 0, name: 'gnolls' }, men: 48, men0: 48 });
  if (!gnoll || gnoll.model !== null || gnoll.due !== DUE) problems.push('a gnoll squad has no stage');
  { const wb = { species: 'gnolls', fig: { job: 'wing', name: 'gnolls' }, men: 48, men0: 48 };   // V1213_FOOTPRINT - the card counts the beasts: 48 men's weight of gnolls
    if (cardOf(wb) !== 'gnolls · ' + headsOfMen(48, cast(wb))) problems.push('the warband card is not the warband'); }
  for (const id of EDGE_IDS) {
    const c = cast({ fig: { job: 'outsider', glyph: BY_GLYPH_OF(id), name: EDGE[id].name, heads: 1 }, men: 9999, men0: 9999 });
    if (!c || !c.edge) problems.push(id + ' is not on the stage');
    if (!c || c.model !== null || c.due !== DUE) problems.push(id + ' claims a file');
    if (!c || c.menTall < SCALE.EDGE_MIN_MEN) problems.push(id + ' is not massive');   // V1208_SCALE
    if (!c || c.power < 2.2) problems.push(id + ' is not powerful');
    if (!c || c.heads !== 1) problems.push(id + ' was counted as a mass');
    const line = cardOf({ fig: { job: 'outsider', glyph: BY_GLYPH_OF(id), name: EDGE[id].name, heads: 1 }, men: 9999, men0: 9999 });
    if (!line || line.indexOf('· 1') < 0 || line.indexOf('9999') >= 0) problems.push(id + ' card is the regiment');
    const shot = LOOSE[id];
    const loose = volleyOf({ fig: { job: 'outsider', glyph: BY_GLYPH_OF(id), heads: 1 } });
    if (!loose || loose.style !== shot.style || loose.reach !== shot.reach) problems.push(id + ' does not loose its own shot');
  }
  const colossus = cast({ fig: { job: 'outsider', glyph: 'Ʊ', heads: 1 } });
  const tyrant = cast({ fig: { job: 'outsider', glyph: 'Θ', heads: 1 } });
  if (!(colossus && tyrant && colossus.menTall > tyrant.menTall)) problems.push('the colossus is not the largest');
  const squad = { fig: { job: 'adjunct', name: 'an unshard', heads: 4, glyph: 'ʊ' }, men: 400, men0: 800 };
  if (alive(squad) !== 2) problems.push('a squad did not fall by the men it has lost');
  if (cardOf(squad) !== 'unshard · 2/4') problems.push('the squad card is not the number still standing');
  if (alive({ fig: { job: 'outsider', glyph: 'Θ', heads: 1 }, men: 0, men0: 100 }) !== 0) problems.push('a dead beast still stood');
  if (powerOf({ fig: { kind: 0, name: 'men' } }) !== 1) problems.push('a man hit as a beast');
  if (!(powerOf({ fig: { job: 'outsider', glyph: 'Ʊ', heads: 1 } }) > powerOf({ fig: { job: 'outsider', glyph: 'Θ', heads: 1 } }))) problems.push('the colossus does not hit harder');
  const wolf = volleyOf({ fig: { job: 'adjunct', name: 'a wolf', glyph: 'w' } });
  if (wolf) problems.push('a wolf loosed a volley');
  const dart = volleyOf({ fig: { job: 'adjunct', name: 'goblin', glyph: 'g' } });
  if (!dart || dart.style !== 'arc') problems.push('a goblin has no dart');
  const calls = [];
  const rec = new Proxy({}, { get: () => (...a) => { calls.push(a.length); return 0; }, set: () => true });
  if (!paint(rec, tyrant, 0, 0, 20, 0, 0, 0)) problems.push('the tyrant drew nothing');
  if (!paint(rec, gnoll, 0, 0, 20, 0, 0, 0)) problems.push('the gnoll drew nothing');
  if (prefersModel(tyrant)) problems.push('a null file was preferred');
  return problems;
}

function BY_GLYPH_OF(id) {
  for (const g of Object.keys(BY_GLYPH)) if (BY_GLYPH[g] === id) return g;
  return 'Ω';
}
