// ============================================================================
// SIEGEARSENAL - V1226_SIEGE_DIVERSITY (Riders 12.26).
//
// Diversified besieging ordnance beyond the original 17 engines:
//   - Historical Total War medieval & gunpowder-transition siege engines
//   - Exotic planar-physics & magic siege weaponry anchored in the Nine Planes
// Integrates cleanly with siege.js (ENGINES, makeSiege, tick), siegeworks.js
// (extraTrain, paintAllEngines), and fortemplacements.js (priority destruction).
// ============================================================================

export const MARK = 'V1226_SIEGE_DIVERSITY';
// V1227_ARSENAL_TRUE - MEASURED on 12.26: (1) `kill` is a SHARE of a company's first strength (siege.js: kill x men0; the ballista's is
// 0.025), and the organ gun's 22, the bell-wain's 18 and the siphon's 14 were read as 22, 18 and 14 whole companies a hit - one organ
// gun took a level-3 concentric fort in 64 s. They are shares now. (2) `salvo`, `shake` and `bridged` were read by nothing: siege.js
// now looses the salvo and tolls the bell; a spanned course is a FILLED course (fortwater reads seg.filled). (3) PLANE_FIT was keyed
// 'void', 'kiln', 'cog', 'gilded', 'salt', but those planes are void_hush, kiln_yard, cog_engine ...: a plane is fitted by its stem.

const G = {
  culverin: '▬', mortar: 'Θ', ribault: '≡', traction_treb: '╥', greek_siphon: '§',
  gallery: '═', petard: '☼', cauldron_ram: '►', bridge_wain: '╤',
  void_siphon: 'Ω', aether_resonator: '◊', ember_bellows: '♠',
  rime_catapult: '♦', lodestone_rail: '→', soul_bell: '▲', earth_shaker: '╦',
};

/** 16 new diversified engines added beside siege.js (5) and siegeworks.js (12) -> 33 total. */
export const ARSENAL_ENGINES = Object.freeze({
  // ---- Historical medieval / Total War tradition (9) ----
  culverin:      { name: 'a culverin',           cost: 15, reload: 5.5, range: 36, hit: 0.80, dmg: 44, targets: 'wall',    hp: 65,  antiEmplacement: 1.5, glyph: G.culverin },
  mortar:        { name: 'a siege mortar',       cost: 16, reload: 6.5, range: 34, hit: 0.70, dmg: 48, targets: 'wall',    hp: 60,  loft: true, antiEmplacement: 1.4, glyph: G.mortar },
  ribault:       { name: 'an organ gun',         cost: 13, reload: 4.0, range: 26, hit: 0.78, kill: 0.005, targets: 'men',    hp: 55,  salvo: 5, glyph: G.ribault },
  traction_treb: { name: 'a traction trebuchet', cost: 11, reload: 4.8, range: 30, hit: 0.68, dmg: 32, targets: 'wall',    hp: 55,  antiEmplacement: 1.25, glyph: G.traction_treb },
  greek_siphon:  { name: 'a wildfire siphon',    cost: 14, reload: 4.5, range: 20, hit: 0.85, dmg: 22, kill: 0.014, targets: 'wall', hp: 50, fire: 4, antiEmplacement: 1.4, glyph: G.greek_siphon },
  gallery:       { name: 'an assault gallery',   cost: 10, hp: 180, cover: 0.45, glyph: G.gallery, role: 'cover' },
  petard:        { name: 'a petardier team',     cost: 9,  speed: 2.0, rate: 32, burst: 85, range: 3, hp: 40, worker: 'gate', glyph: G.petard },
  cauldron_ram:  { name: 'a capped iron ram',    cost: 14, speed: 1.3, rate: 11, range: 3, hp: 150, worker: 'gate', glyph: G.cauldron_ram },
  bridge_wain:   { name: 'a pontoon bridge wain', cost: 8, speed: 1.5, rate: 9,  range: 3, hp: 90,  worker: 'ditch', glyph: G.bridge_wain },

  // ---- Magic & exotic planar physics of the Nine Planes (7) ----
  void_siphon:      { name: 'a void-siphon mortar',    cost: 20, reload: 7.5, range: 36, hit: 0.76, dmg: 54, targets: 'wall', hp: 70, planar: 'void',    antiEmplacement: 1.8, glyph: G.void_siphon },
  aether_resonator: { name: 'an aether resonator',     cost: 19, reload: 6.0, range: 38, hit: 0.88, dmg: 36, targets: 'wall', hp: 65, planar: 'aether',  antiEmplacement: 2.4, glyph: G.aether_resonator },
  ember_bellows:    { name: 'an ember-bellows engine', cost: 17, reload: 5.5, range: 30, hit: 0.78, dmg: 34, targets: 'wall', hp: 65, planar: 'ember',   fire: 5, antiEmplacement: 1.6, glyph: G.ember_bellows },
  rime_catapult:    { name: 'a rime-shard catapult',   cost: 17, reload: 6.0, range: 32, hit: 0.75, dmg: 38, targets: 'wall', hp: 65, planar: 'rime',    freeze: 6, antiEmplacement: 1.5, glyph: G.rime_catapult },
  lodestone_rail:   { name: 'a lodestone accelerator', cost: 18, reload: 5.0, range: 40, hit: 0.90, dmg: 40, targets: 'wall', hp: 70, planar: 'cog',     antiEmplacement: 1.7, glyph: G.lodestone_rail },
  soul_bell:        { name: 'an anathema bell-wain',   cost: 16, reload: 6.5, range: 30, hit: 0.86, dmg: 18, kill: 0.012, targets: 'men', hp: 80, planar: 'umbra', shake: 0.22, antiEmplacement: 1.5, glyph: G.soul_bell },
  earth_shaker:     { name: 'a telluric stamper',      cost: 15, speed: 1.2, rate: 7.5, range: 3, hp: 140, planar: 'verdant', worker: 'wall', glyph: G.earth_shaker },
});

export const ARSENAL_RANGED = Object.freeze([
  'culverin', 'mortar', 'ribault', 'traction_treb', 'greek_siphon',
  'void_siphon', 'aether_resonator', 'ember_bellows', 'rime_catapult',
  'lodestone_rail', 'soul_bell',
]);

export const ARSENAL_WORKERS = Object.freeze([
  'petard', 'cauldron_ram', 'bridge_wain', 'earth_shaker',
]);

export const ARSENAL_COVER = Object.freeze(['gallery']);

/** Plane id -> which planar engine(s) fit its physics best. */
const PLANE_FIT = Object.freeze({
  nodes:   ['aether_resonator', 'void_siphon'],
  void:    ['void_siphon', 'aether_resonator'],
  fire:    ['ember_bellows', 'greek_siphon'],
  kiln:    ['ember_bellows', 'culverin'],
  frost:   ['rime_catapult', 'culverin'],
  cog:     ['lodestone_rail', 'ribault'],
  bureau:  ['lodestone_rail', 'mortar'],
  shadow:  ['soul_bell', 'void_siphon'],
  seal:    ['soul_bell', 'aether_resonator'],
  verdant: ['earth_shaker', 'traction_treb'],
  caverns: ['earth_shaker', 'petard'],
  gilded:  ['culverin', 'ribault'],
  salt:    ['mortar', 'rime_catapult'],
});

const PLANAR_COLORS = Object.freeze({
  void:    { main: '#3a2254', glow: '#b88cff' },
  aether:  { main: '#5a8ab8', glow: '#d8f4ff' },
  ember:   { main: '#8a3418', glow: '#ff8a2a' },
  rime:    { main: '#588aa8', glow: '#e0f6ff' },
  cog:     { main: '#9a7a30', glow: '#ffe07a' },
  umbra:   { main: '#2a2236', glow: '#b39ddb' },
  verdant: { main: '#4a6a30', glow: '#a4e86a' },
});

/** Diversify an attacking siege train by level, fort traits, plane physics, and means. */
export function extraArsenalTrain({ level = 1, kind = null, attackerIsYou = false, rung = 0, power = 0, planeId = 'material' } = {}) {
  const rank = attackerIsYou ? rung : Math.floor((power | 0) / 22);
  const K = kind || {};
  const want = {};
  const moat = !!(K.moat || K.tidal || (K.detail && K.detail.water));
  const soft = K.stuff === 'timber' || K.stuff === 'earth' || K.stuff === 'thorn' || K.stuff === 'livingwood';
  const unb = !!K.unbreachable;

  // Historical / Total War engines
  if (!K.noRam && (level >= 2 || rank >= 2)) want.petard = 1;
  if (!K.noRam && level >= 3) want.cauldron_ram = 1;
  if (moat || (K.detail && K.detail.ditch)) want.bridge_wain = 1;
  if (rank >= 1 && !unb) want.traction_treb = 1;
  if (level >= 2 || rank >= 2) {
    want.gallery = 1;
    want.ribault = 1;
  }
  if ((level >= 3 || rank >= 3) && !unb) {
    want.culverin = 1;
    want.mortar = 1;
  }
  if (soft || K.stuff === 'ice' || level >= 2) want.greek_siphon = 1;

  // Planar physics & magic siege weaponry
  const fit = PLANE_FIT[planeId] || PLANE_FIT[String(planeId || '').split('_')[0]] || ['aether_resonator', 'lodestone_rail'];
  if (rank >= 2 || level >= 2) want[fit[0]] = 1;
  if (rank >= 3 || level >= 3) want[fit[1] || 'void_siphon'] = 1;
  if (!unb && K.concentric) want.earth_shaker = 1;

  return want;
}

/** Whether id belongs to our diversified arsenal worker set. */
export const isArsenalWorker = (id) => ARSENAL_WORKERS.includes(id);

/** Execute one tick of an arsenal worker engine (petardier blast, capped ram, bridge wain, telluric stamper). */
export function workArsenal(e, ctx) {
  const E = ARSENAL_ENGINES[e.id];
  if (!E || !e || e.done || e.dead) return false;
  const { siege, u, step, strength = 1, L = {}, near = false } = ctx;
  const say = ctx && ctx.say;   // V1226_FIXES6
  const take = (L.wallTake == null ? 1 : L.wallTake) * (siege.planEdge || 1);
  if (e.id === 'petard' || e.id === 'cauldron_ram') {
    if (siege.gate && siege.gate.broken) { e.done = true; return true; }
    const dist = Math.hypot(u.ax - siege.gate.x, u.az - siege.s * (ctx.wallAt ? ctx.wallAt(siege.gate.x) : 8));
    if (dist > 3.6) return false;
    if (e.id === 'petard') {
      siege.gate.hp -= E.burst * take;
      e.done = true;
      if (say) say(null, 'The petard blows inward against the gate timbers with a deafening crack!');
      if (siege.gate.hp <= 0) { siege.gate.broken = true; siege.gate.hp = 0; if (say) say(null, 'The gate is blown off its hinges. THE WAY STANDS OPEN!'); }
      return true;
    }
    const mult = near ? 0.65 : 1.0;
    siege.gate.hp -= E.rate * strength * mult * take * step;
    if (siege.gate.hp <= 0) { siege.gate.broken = true; siege.gate.hp = 0; e.done = true; if (say) say(null, 'The capped iron ram splinters the gate.'); }
    return true;
  }
  if (e.id === 'bridge_wain') {
    const wz = siege.s * (ctx.wallAt ? ctx.wallAt(e.x) : 8);
    if (Math.abs(u.az - wz) > 6) return false;
    e.work = (e.work || 0) + E.rate * strength * step;
    if (e.work >= 28) {
      e.done = true;
      if (siege.moat) siege.moat.bridged = true;
      if (ctx.seg) { ctx.seg.bridged = true; ctx.seg.filled = true; ctx.seg.fillAge = 0; }
      if (say) say(null, 'The pontoon bridge wain spans the ditch. Heavy columns may cross.');
    }
    return true;
  }
  if (e.id === 'earth_shaker') {
    const unb = !!(siege.kind && siege.kind.unbreachable);
    const wz = siege.s * (ctx.wallAt ? ctx.wallAt(u.ax) : 8);
    if (Math.abs(u.az - wz) > 5.5) return false;
    if (!unb && ctx.seg && !ctx.seg.breached && !ctx.seg.gate) {
      ctx.seg.hp -= E.rate * strength * take * step;
      if (ctx.seg.hp <= 0) { ctx.seg.breached = true; ctx.seg.hp = 0; e.done = true; if (say) say(null, 'The telluric stamper shakes a curtain course apart into rubble. A BREACH!'); }
    }
    // Tremors also jar defender emplacements overhead
    for (const em of siege.emplacements || []) {
      if (!em.down && Math.abs(em.x - u.ax) < 8) em.hp = Math.max(0, em.hp - E.rate * 0.45 * step);
      if (!em.down && em.hp <= 0) { em.down = true; if (say) say(null, `The earth-shaker tumbles ${em.name} from the wall.`); }
    }
    return true;
  }
  return false;
}

/** Paint any diversified arsenal engine using the shared world-aligned p3(fwd, up, right) helper. */
export function paintArsenalEngine(ctx, e, S, bf, at, p3, manH = 1.6) {
  const E = ARSENAL_ENGINES[e.id];
  if (!E || !p3) return false;
  const s = S.s || 1;
  const wood = '#7a5228', dark = '#4c3218', brass = '#caa248', iron = '#5c6470', fire = '#ff7a2a';
  const pal = E.planar ? PLANAR_COLORS[E.planar] : null;
  const sc = Math.max(0.9, Math.min(2.1, manH * 0.85));
  const seg = (a, b, ink, lw = 2.2) => {
    if (!a || !b) return;
    ctx.strokeStyle = ink; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  const poly = (pts, fill, stroke = null) => {
    if (pts.some((p) => !p)) return;
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  };

  // Wheels/carriage base helper
  const wheels = () => {
    for (const dx of [-0.65 * sc, 0.65 * sc]) for (const df of [-0.5 * sc, 0.5 * sc]) {
      const p = p3(df, 0.22 * sc, dx);
      if (p) { ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, 2.8 * sc), 0, Math.PI * 2); ctx.fill(); }
    }
    poly([p3(-0.75 * sc, 0.28 * sc, -0.58 * sc), p3(0.75 * sc, 0.28 * sc, -0.58 * sc), p3(0.75 * sc, 0.28 * sc, 0.58 * sc), p3(-0.75 * sc, 0.28 * sc, 0.58 * sc)], wood, dark);
  };

  ctx.save();
  ctx.lineCap = 'round';
  switch (e.id) {
    case 'culverin':
    case 'lodestone_rail': {
      wheels();
      const barrel = e.id === 'lodestone_rail' ? pal.main : brass;
      seg(p3(-0.6 * sc, 0.45 * sc, 0), p3(1.15 * sc, 0.68 * sc, 0), barrel, 4.5 * sc);
      if (e.id === 'lodestone_rail') {
        for (const f of [-0.1, 0.35, 0.8]) seg(p3(f * sc, 0.4 * sc, -0.25 * sc), p3(f * sc, 0.72 * sc, 0.25 * sc), pal.glow, 1.5);
      }
      break;
    }
    case 'mortar':
    case 'void_siphon': {
      poly([p3(-0.7 * sc, 0.12 * sc, -0.6 * sc), p3(0.7 * sc, 0.12 * sc, -0.6 * sc), p3(0.7 * sc, 0.35 * sc, 0.6 * sc), p3(-0.7 * sc, 0.35 * sc, 0.6 * sc)], wood, dark);
      const col = e.id === 'void_siphon' ? pal.main : iron;
      seg(p3(-0.2 * sc, 0.35 * sc, 0), p3(0.45 * sc, 1.05 * sc, 0), col, 5.5 * sc);
      if (e.id === 'void_siphon') {
        const orb = p3(0.48 * sc, 1.12 * sc, 0);
        if (orb) { ctx.fillStyle = pal.glow; ctx.beginPath(); ctx.arc(orb.x, orb.y, 3.2 * sc, 0, Math.PI * 2); ctx.fill(); }
      }
      break;
    }
    case 'ribault': {
      wheels();
      for (let i = -2; i <= 2; i++) seg(p3(-0.3 * sc, 0.48 * sc, i * 0.22 * sc), p3(0.95 * sc, 0.56 * sc, i * 0.22 * sc), iron, 2.0 * sc);
      seg(p3(-0.25 * sc, 0.48 * sc, -0.55 * sc), p3(-0.25 * sc, 0.48 * sc, 0.55 * sc), brass, 2.5);
      break;
    }
    case 'traction_treb':
    case 'rime_catapult': {
      wheels();
      const col = e.id === 'rime_catapult' ? pal.main : wood;
      seg(p3(0, 0.25 * sc, -0.45 * sc), p3(0, 1.45 * sc, 0), col, 2.4 * sc);
      seg(p3(0, 0.25 * sc, 0.45 * sc), p3(0, 1.45 * sc, 0), col, 2.4 * sc);
      seg(p3(-0.75 * sc, 0.9 * sc, 0), p3(0.85 * sc, 1.95 * sc, 0), e.id === 'rime_catapult' ? pal.glow : dark, 2.5 * sc);
      break;
    }
    case 'greek_siphon':
    case 'ember_bellows': {
      wheels();
      const tone = e.id === 'ember_bellows' ? pal.main : '#884a20';
      poly([p3(-0.5 * sc, 0.35 * sc, -0.4 * sc), p3(0.3 * sc, 0.35 * sc, -0.4 * sc), p3(0.3 * sc, 0.95 * sc, 0.4 * sc), p3(-0.5 * sc, 0.95 * sc, 0.4 * sc)], tone, dark);
      seg(p3(0.2 * sc, 0.72 * sc, 0), p3(1.15 * sc, 0.85 * sc, 0), brass, 3.0 * sc);
      const tip = p3(1.22 * sc, 0.87 * sc, 0);
      if (tip) { ctx.fillStyle = fire; ctx.beginPath(); ctx.arc(tip.x, tip.y, 2.6 * sc, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'aether_resonator': {
      wheels();
      seg(p3(0, 0.3 * sc, -0.35 * sc), p3(0.55 * sc, 1.55 * sc, -0.25 * sc), pal.main, 2.5 * sc);
      seg(p3(0, 0.3 * sc, 0.35 * sc), p3(0.55 * sc, 1.55 * sc, 0.25 * sc), pal.main, 2.5 * sc);
      const gem = p3(0.55 * sc, 1.55 * sc, 0);
      if (gem) { ctx.fillStyle = pal.glow; ctx.beginPath(); ctx.arc(gem.x, gem.y, 4 * sc, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'soul_bell': {
      wheels();
      seg(p3(0, 0.25 * sc, -0.5 * sc), p3(0, 1.5 * sc, -0.35 * sc), dark, 2.4 * sc);
      seg(p3(0, 0.25 * sc, 0.5 * sc), p3(0, 1.5 * sc, 0.35 * sc), dark, 2.4 * sc);
      seg(p3(0, 1.5 * sc, -0.4 * sc), p3(0, 1.5 * sc, 0.4 * sc), dark, 2.4 * sc);
      poly([p3(-0.22 * sc, 1.45 * sc, -0.22 * sc), p3(0.22 * sc, 1.45 * sc, 0.22 * sc), p3(0.35 * sc, 0.78 * sc, 0.35 * sc), p3(-0.35 * sc, 0.78 * sc, -0.35 * sc)], pal.main, pal.glow);
      break;
    }
    case 'gallery':
    case 'cauldron_ram': {
      poly([p3(-0.9 * sc, 0.1 * sc, -0.65 * sc), p3(0.9 * sc, 0.1 * sc, -0.65 * sc), p3(0.9 * sc, 0.1 * sc, 0.65 * sc), p3(-0.9 * sc, 0.1 * sc, 0.65 * sc)], dark);
      poly([p3(-0.85 * sc, 0.9 * sc, -0.55 * sc), p3(0.85 * sc, 0.9 * sc, -0.55 * sc), p3(0.85 * sc, 1.15 * sc, 0), p3(-0.85 * sc, 1.15 * sc, 0)], wood, dark);
      if (e.id === 'cauldron_ram') seg(p3(-0.95 * sc, 0.55 * sc, 0), p3(1.25 * sc, 0.55 * sc, 0), iron, 4.2 * sc);
      break;
    }
    case 'petard': {
      const k = p3(0.2 * sc, 0.38 * sc, 0);
      if (k) {
        ctx.fillStyle = dark; ctx.fillRect(k.x - 4 * sc, k.y - 4 * sc, 8 * sc, 7 * sc);
        ctx.fillStyle = fire; ctx.beginPath(); ctx.arc(k.x + 2 * sc, k.y - 5 * sc, 2.2 * sc, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'bridge_wain': {
      wheels();
      poly([p3(-0.95 * sc, 0.52 * sc, -0.55 * sc), p3(1.15 * sc, 0.52 * sc, -0.55 * sc), p3(1.15 * sc, 0.52 * sc, 0.55 * sc), p3(-0.95 * sc, 0.52 * sc, 0.55 * sc)], '#b88a4e', dark);
      break;
    }
    case 'earth_shaker': {
      wheels();
      seg(p3(0, 0.25 * sc, -0.4 * sc), p3(0, 1.6 * sc, 0), pal.main, 2.8 * sc);
      seg(p3(0, 0.25 * sc, 0.4 * sc), p3(0, 1.6 * sc, 0), pal.main, 2.8 * sc);
      const head = p3(0.1 * sc, 0.65 * sc, 0);
      if (head) { ctx.fillStyle = pal.glow; ctx.fillRect(head.x - 4 * sc, head.y - 4 * sc, 8 * sc, 8 * sc); }
      break;
    }
  }
  ctx.restore();
  void bf; void at; void s;
  return true;
}

export function selfCheck() {
  const p = [];
  if (Object.keys(ARSENAL_ENGINES).length !== 16) p.push(`expected 16 arsenal engines, got ${Object.keys(ARSENAL_ENGINES).length}`);
  for (const id of ARSENAL_RANGED) if (!ARSENAL_ENGINES[id]) p.push(`missing ranged ${id}`);
  for (const id of ARSENAL_WORKERS) if (!ARSENAL_ENGINES[id]) p.push(`missing worker ${id}`);
  const t = extraArsenalTrain({ level: 3, attackerIsYou: true, rung: 3, planeId: 'nodes' });
  if (!t.aether_resonator || !t.culverin || !t.mortar) p.push('level 3 nodes train did not include planar and siege ordnance');
  const tv = extraArsenalTrain({ level: 3, attackerIsYou: true, rung: 3, planeId: 'void_hush' });   // V1227_ARSENAL_TRUE
  if (!tv.void_siphon) p.push('a train on void_hush did not bring the void-siphon');
  for (const [id, E] of Object.entries(ARSENAL_ENGINES)) if (E.kill != null && !(E.kill > 0 && E.kill < 0.1)) p.push(`${id}: kill ${E.kill} is not a share of a company`);
  return p;
}
