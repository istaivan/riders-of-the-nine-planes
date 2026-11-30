// beastsiege.js - V1210_BEAST_SIEGE (Riders 12.10, 12.08 §6b carried). Attacking Edge Beasts damage FORTIFICATIONS like engines.
//
// Each tick siege.js asks `aim(bf, siege, atk, def)`: for every living attacking unit whose monsterstage cast is an Edge Beast
// (cast.edge), standing within beastdamage.WALL[id].range of the wall and with no foe company in its reach, the beast's volley
// becomes a siege FLIGHT of kind 'beast' carrying { beast: id, seg | tower | gate }. siege.js lands it through `land(bf, siege, f)`
// beside the onager branch: beam -> the segment it faces; fire breath -> the segment AND `seg.burning` (the oil idiom reversed);
// frost breath -> ice shrugs it off, stone shatters; arc -> a tower first; the Un-Colossus -> the GATE like a ram (`gate.hp -=`).
// `unbreachable` kinds take 0. A beast with a foe in reach fights men as 12.06 made it (battlefield's volley pass) - the wall waits.
// Ledger: siege.ledger.beast[id] = { wallHp, breaches, towers, gateHp, gatesBroken, volleys } for the card and the breadcrumb.
import * as STAGE from './monsterstage.js';
import * as GESTURE from './gesturecore.js';   // V1217_BEAST_FORT - the body plan decides walker or flyer
import * as RENOWN from './renown.js';   // V1217_BEAST_FORT - the weight: heads x (mass - 1)
import * as SCALE from './scaledoctrine.js';   // V1217_BEAST_FORT
import * as CIVIL from './civilbuildings.js';   // V1212_CIVIL_BUILDINGS - a missed blow lands on a house
import * as BD from './beastdamage.js';
import { ENGINES } from './siege.js';
import * as EMPLACEMENTS from './fortemplacements.js';   // V1226_FORT_EMPLACEMENTS

export const MARK = 'V1210_BEAST_SIEGE';

const alive = (u) => u && u.men > 0 && !u.broken && !u.withdrawn;

/** The Edge Beast id of a field unit, or null. */
export function beastId(u) {
  let c = null;
  try { c = STAGE.cast(u); } catch (_) { c = null; }
  return c && c.edge && BD.WALL[c.id] ? c.id : null;
}

function ledgerOf(siege, id) {
  siege.ledger = siege.ledger || {};
  siege.ledger.beast = siege.ledger.beast || {};
  return siege.ledger.beast[id] || (siege.ledger.beast[id] = { wallHp: 0, breaches: 0, towers: 0, gateHp: 0, gatesBroken: 0, volleys: 0, burning: 0 });
}

/** Pick the beast's mark on the wall by its aim: tower first for 'tower', the gate for 'gate', else the nearest unbroken segment. */
export function markFor(siege, u, W, H = {}) {
  const { wallTarget, wallAt } = H;
  const zOf = (x) => siege.s * (wallAt ? wallAt(siege, x) : 0);
  if (W.aim === 'gate' && siege.gate && !siege.gate.broken) return { x: siege.gate.x, z: zOf(siege.gate.x), gate: siege.gate };
  const em = EMPLACEMENTS.priorityTarget(siege, u.ax, u.az, Infinity, { laneX: u.ax, laneHalf: 8.5, majorOnly: true });
  // V1226_FIXES2_BEAST
  if (em) return em;
  if (W.aim === 'tower') {
    const tw = (siege.towers || []).filter((t) => !t.down).sort((a, b) => Math.abs(a.x - u.ax) - Math.abs(b.x - u.ax))[0];
    if (tw) return { x: tw.x, z: zOf(tw.x), tower: tw };
  }
  return wallTarget ? wallTarget(siege, { x: u.ax, z: u.az }) : null;
}

/**
 * Called from siege.tick (step 4b). `H` = { wallTarget, wallAt, say(key, text), roll() } - siege.js's own private helpers handed in
 * (no cycle at module top; ENGINES is read at call time). Returns the number of beast flights loosed this tick.
 */
export function aim(bf, siege, atk, def, step, H = {}) {
  const { wallTarget, wallAt, say, roll } = H;
  let loosed = 0;
  const contact = (bf.g && bf.g.contact) || 2.4;
  try { CIVIL.tick(bf, step); } catch (_) { /* the fires wait */ }   // V1212_CIVIL_BUILDINGS - a burning house burns on
  for (const u of atk) {
    if (!alive(u)) continue;
    const id = beastId(u);
    if (!id) continue;
    const W = BD.WALL[id];
    // a foe company in reach: the beast fights men (12.06), not stone
    const reach = (STAGE.volleyOf(u) ? STAGE.volleyOf(u).reach : 4) * contact;
    if (def.some((f) => alive(f) && Math.hypot(f.ax - u.ax, f.az - u.az) <= reach)) { u._beastWallMark = null; continue; }
    const wz = siege.s * (wallAt ? wallAt(siege, u.ax) : 0);
    const dWall = Math.abs(u.az - wz);
    if (dWall > W.range * contact) { u._beastWallMark = null; continue; }
    u._beastReload = (u._beastReload == null ? W.reload * 0.5 : u._beastReload) - step;
    if (u._beastReload > 0) continue;
    const atGate = W.aim === 'gate' && siege.gate && !siege.gate.broken && Math.abs(u.ax - siege.gate.x) < 4;
    u._beastReload = atGate ? (W.gateReload || 1) : W.reload;   // the colossus leans on the gate every second, like a ram
    const mark = markFor(siege, u, W, H);
    if (!mark) continue;
    const r = typeof roll === 'function' ? roll() : Math.random();
    const fate = r < W.hit ? 'true' : 'wide';
    // the Pyrelisk, still, keeps burning the same course
    const same = u._beastWallMark && mark.seg && u._beastWallMark === mark.seg;
    u._beastStreak = same ? (u._beastStreak | 0) + 1 : 0;
    u._beastWallMark = mark.seg || mark.tower || mark.gate || null;
    u._wallBlowAt = (bf && bf.tacticalTime) || 0;   // V1212_GESTURE_CORES - the blow at the wall is a gesture (gesturecore.activeGesture reads it)
    siege.flights.push({
      kind: 'beast', beast: id, fate, born: siege.time, life: W.aim === 'gate' ? 0.3 : 0.9,
      x0: u.ax, z0: u.az, x1: mark.x + (fate === 'wide' ? 3 : 0), z1: mark.z,
      peak: W.aim === 'tower' ? 5 : 0.6, friendly: false, style: BD.MEN[id] ? BD.MEN[id].style : 'beam',
      seg: mark.seg || null, tower: mark.tower || null, emplacement: mark.emplacement || null, gate: mark.gate || null, unit: null, streak: u._beastStreak, menTall: (STAGE.cast(u) || {}).menTall || 6,
    });
    ledgerOf(siege, id).volleys++;
    loosed++;
    if (say) say(`beast:first:${id}`, firstLine(id));
  }
  return loosed;
}

function firstLine(id) {
  return {
    oculant: 'The Oculant Tyrant turns its eye on the wall. The stone begins to glow.',
    pyrelisk: 'The Pyrelisk settles, and its gaze rests on one course of the wall and does not move.',
    maulwyrm: 'The Maulwyrm breathes on the wall. Fire runs along the parapet.',
    hoarlevian: 'The Hoar-Leviathan breathes. Frost races across the stone and it begins to crack.',
    graveregal: 'The Grave-Regal hurls a slab of its own barrow at the tower.',
    uncolossus: 'The Un-Colossus puts its shoulder to the gate.',
  }[id] || 'The beast turns on the wall.';
}

// ---- V1217_BEAST_FORT - the LESSER beasts at the wall: walkers that butt it, flyers that tear up the engine placements --------------
export const BATTER = 0.0129;          // hp a second per unit of weight (heads x (mass - 1)): 300 men's weight of ogres (233) ~3 hp/s; a ram 8
export const FLY = 0.0176;             // hp a second per unit of weight at a tower: 300 men's weight of sky-reavers (227) ~4 hp/s, a tower is 80
export const FLY_RANGE = 22;           // field units a winged warband ranges over the wall
export const CREW_REACH = 6, CREW_KILL = 0.004;   // the defenders on a tower's stretch of wall lose this share a second while it is torn at
export const LESSER_MATTER = { timber: 1.0, wood: 1.0, earth: 0.6, brick: 0.15, ice: 0.4, stone: 0, rock: 0, brass: 0, salt: 0.3 };
export const GATE_MATTER = 0.7;        // a gate is iron-bound wood, whatever the wall is
const BLOW_EVERY = 1.2;
const WALKER_PLANS = new Set(['brute', 'colossus']);
const FLYER_PLANS = new Set(['winged']);
/** How a lesser warband goes at a wall: 'walker' | 'flyer' | null, with its weight (heads x (mass - 1)) and its kind. */
export function lesserRole(u) {
  let c = null; try { c = STAGE.cast(u); } catch (_) { c = null; }
  if (!c || c.edge || c.tally !== 'warband') return null;
  const plan = GESTURE.planOf(c);
  const role = WALKER_PLANS.has(plan) ? 'walker' : FLYER_PLANS.has(plan) ? 'flyer' : null;
  if (!role) return null;
  const kind = (SCALE.SPECIES_KIND && SCALE.SPECIES_KIND[c.id]) || c.kind;
  const weight = RENOWN.beastDeed(kind, u.men | 0);
  return weight > 0 ? { role, weight, kind } : null;
}
export function aimLesser(bf, siege, atk, def, step, H = {}) {
  const { wallAt, say } = H;
  if (!siege || !atk) return 0;
  const contact = (bf.g && bf.g.contact) || 2.4;
  const now = bf.tacticalTime || 0;
  const stuff = BD.stuffOf(siege);
  const L = siege.laws || {};
  const take = L.wallTake == null ? 1 : L.wallTake;
  let acted = 0;
  for (const u of atk) {
    if (!alive(u)) continue;
    const R = lesserRole(u);
    if (!R) continue;
    if (def.some((f) => alive(f) && Math.hypot(f.ax - u.ax, f.az - u.az) <= contact * 1.5)) continue;   // the press first
    const led = ledgerOf(siege, R.kind);
    if (R.role === 'walker') {
      const wz = siege.s * (wallAt ? wallAt(siege, u.ax) : 0);
      if (Math.abs(u.az - wz) > contact * 1.6) continue;
      const atGate = siege.gate && !siege.gate.broken && Math.abs(u.ax - siege.gate.x) < 4;
      const unbreachable = !!(siege.kind && siege.kind.unbreachable);
      if (atGate) {
        const dmg = BATTER * R.weight * GATE_MATTER * take * step;
        siege.gate.hp -= dmg; led.gateHp += dmg;
        if (siege.gate.hp <= 0 && !siege.gate.broken) { siege.gate.broken = true; siege.gate.hp = 0; led.gatesBroken++; if (say) say(null, 'The gate gives under the beasts\' shoulders. The way is open.'); }
      } else if (!unbreachable) {
        const seg = (siege.segs || []).filter((g) => !g.gate && !g.breached).sort((a, b) => Math.abs((a.x0 + a.x1) / 2 - u.ax) - Math.abs((b.x0 + b.x1) / 2 - u.ax))[0];
        const matter = LESSER_MATTER[stuff] != null ? LESSER_MATTER[stuff] : 0.3;
        if (seg && matter > 0) {
          const dmg = BATTER * R.weight * matter * take * step;
          seg.hp -= dmg; led.wallHp += dmg;
          if (seg.hp <= 0 && !seg.breached) { seg.breached = true; seg.hp = 0; led.breaches++; if (say) say(null, 'A course comes down under the beasts, beam by beam. A BREACH.'); }
        } else if (seg && say) say(`lesser:stone:${R.kind}`, 'The beasts beat at the stone and the stone does not care.');
      }
    } else {
      const emTarget = EMPLACEMENTS.priorityTarget(siege, u.ax, u.az, FLY_RANGE);
      const dmgFly = FLY * R.weight * take * step;
      if (emTarget && emTarget.emplacement) {
        EMPLACEMENTS.damageEmplacement(bf, siege, emTarget.emplacement, dmgFly * 1.35, { say });
        led.wallHp += dmgFly;
        if (u._wallBlowAt == null || now - u._wallBlowAt >= BLOW_EVERY) u._wallBlowAt = now;
        led.volleys++; acted++; continue;
      }
      const towers = (siege.towers || []).filter((t) => !t.down).map((t) => ({ t, z: siege.s * (wallAt ? wallAt(siege, t.x) : 0) }));
      const engines = (siege.engines || []).filter((e) => !e.dead && e.friendly);
      const near = towers.map((o) => ({ o, d: Math.hypot(o.t.x - u.ax, o.z - u.az) })).sort((a, b) => a.d - b.d)[0];
      const eng = engines.map((e) => ({ e, d: Math.hypot(e.x - u.ax, (e.z || 0) - u.az) })).sort((a, b) => a.d - b.d)[0];
      const dmg = FLY * R.weight * take * step;
      if (near && near.d <= FLY_RANGE) {
        near.o.t.hp -= dmg; led.wallHp += dmg;
        for (const f of def) if (alive(f) && Math.hypot(f.ax - near.o.t.x, f.az - near.o.z) <= CREW_REACH && H.killMarks) H.killMarks(bf, f, Math.max(0, f.men0 * CREW_KILL * step));
        if (near.o.t.hp <= 0 && !near.o.t.down) { near.o.t.down = true; led.towers++; if (say) say(null, 'The flyers tear the tower\'s engines from the wall and its crew with them. It looses no more.'); }
      } else if (eng && eng.d <= FLY_RANGE) {
        eng.e.hp -= dmg; led.wallHp += dmg;
        if (eng.e.hp <= 0 && !eng.e.dead) { eng.e.dead = true; if (say) say(null, `The flyers drop on ${eng.e.name} and wreck it.`); }
      } else continue;
    }
    if (u._wallBlowAt == null || now - u._wallBlowAt >= BLOW_EVERY) u._wallBlowAt = now;   // the gesture: slam, lean, dive
    led.volleys++;
    acted++;
  }
  return acted;
}

/** Land a 'beast' flight. Called from siege.js step 5 for f.kind === 'beast'. Returns what happened for the card/fx. */
export function land(bf, siege, f, say) {
  if (f && f.kind === 'beast' && f.fate === 'wide' && bf && bf.civil) {   // V1212_CIVIL_BUILDINGS - beastdamage.COLLATERAL: over the mark, onto the nearest house
    const Wc = BD.WALL[f.beast], over = (BD.COLLATERAL && BD.COLLATERAL.over) || 2;
    const house = Wc ? CIVIL.collateral(bf, f.x1, f.z1 + (siege.s || 1) * over, Wc.units, { beast: f.beast }) : null;
    if (house && say) say(`civil:${house.id}:${house.razed ? 'razed' : 'hit'}`, house.razed ? `The ${house.id.replace('civil-', '')} comes down.` : (house.burning > 0 ? `The ${house.id.replace('civil-', '')} is burning.` : `The blow goes wide and staves in the ${house.id.replace('civil-', '')}.`));
    return null;
  }
  if (!f || f.kind !== 'beast' || f.fate !== 'true') return null;
  const id = f.beast, W = BD.WALL[id];
  if (!W) return null;
  const L = siege.laws || {}, stuff = BD.stuffOf(siege), led = ledgerOf(siege, id);
  const unbreachable = !!(siege.kind && siege.kind.unbreachable);
  const out = { beast: id, stuff, hp: 0, what: null };
  if (f.gate && siege.gate && !siege.gate.broken) {
    // one second of shoulder: ENGINES.ram.rate (8) x gateRate (1.5) x the laws, as a ram at strength 1.5 for one second
    const dmg = ENGINES.ram.rate * (W.gateRate || 1) * (W.gateReload || 1) * (L.wallTake == null ? 1 : L.wallTake) * (siege.planEdge || 1);
    siege.gate.hp -= dmg; led.gateHp += dmg; out.hp = dmg; out.what = 'gate';
    if (siege.gate.hp <= 0 && !siege.gate.broken) { siege.gate.broken = true; siege.gate.hp = 0; led.gatesBroken++; out.what = 'gate-broken'; if (say) say(null, 'The gate bursts inward under the Un-Colossus. The way is open.'); }
    return out;
  }
  const dmg = unbreachable ? 0 : BD.wallDamage(id, stuff, L, siege.planEdge || 1, f.streak || 0);
  if (f.emplacement && !f.emplacement.down) {
    const emDmg = dmg > 0 ? Math.max(dmg * 1.4, 22) : 14;
    EMPLACEMENTS.damageEmplacement(bf, siege, f.emplacement, emDmg, { fire: W.burn ? 4 : 0, say });
    out.hp = emDmg; out.what = 'emplacement';
    if (dmg > 0) {
      const em = f.emplacement, splash = dmg * 0.85;
      if (em.towerIdx != null && siege.towers && siege.towers[em.towerIdx] && !siege.towers[em.towerIdx].down) {
        const tw = siege.towers[em.towerIdx];
        tw.hp = Math.max(0, tw.hp - splash);
        led.wallHp += splash;
        if (tw.hp <= 0 && !tw.down) { tw.down = true; led.towers++; if (say) say(null, 'A wall tower comes down under the beast.'); }
      } else if (!unbreachable) {
        const seg = f.seg || (siege.segs || []).find((q) => !q.gate && !q.breached && em.x >= q.x0 - 2 && em.x <= q.x1 + 2) || (siege.segs || []).find((q) => !q.gate && !q.breached);
        if (seg && !seg.breached) {
          seg.hp = Math.max(0, seg.hp - splash);
          led.wallHp += splash;
          if (W.burn) {
            const matter = W.matter && W.matter[stuff] != null ? W.matter[stuff] : 1;
            seg.burning = Math.max(seg.burning || 0, W.burnFor);
            seg.burnRate = ENGINES.onager.dmg * W.burn * matter * (L.wallTake == null ? 1 : L.wallTake);
          }
          if (seg.hp <= 0 && !seg.breached) { seg.breached = true; led.breaches++; if (say) say(null, 'A BREACH! The wall opens under the beast.'); }
        }
      }
    }
    led.volleys++;
    return out;
  }
  if (f.tower) {
    f.tower.hp -= dmg * 1.2; led.wallHp += dmg * 1.2; out.hp = dmg * 1.2; out.what = 'tower';
    if (f.tower.hp <= 0 && !f.tower.down) { f.tower.down = true; led.towers++; out.what = 'tower-down'; if (say) say(null, 'A wall tower comes apart under the beast and slides into the ditch.'); }
    return out;
  }
  if (f.seg && !unbreachable) {
    f.seg.hp -= dmg; led.wallHp += dmg; out.hp = dmg; out.what = 'segment';
    if (W.burn && dmg > 0) {
      const matter = W.matter && W.matter[stuff] != null ? W.matter[stuff] : 1;
      f.seg.burning = Math.max(f.seg.burning || 0, W.burnFor);
      f.seg.burnRate = ENGINES.onager.dmg * W.burn * matter * (L.wallTake == null ? 1 : L.wallTake);
      led.burning++; out.what = 'segment-burning';
    }
    if (f.seg.hp <= 0 && !f.seg.breached) { f.seg.breached = true; f.seg.hp = 0; led.breaches++; out.what = 'breach'; if (say) say(null, id === 'maulwyrm' ? 'A BREACH! The wall opens and the rubble is lit from inside.' : 'A BREACH! The beast opens the wall and the rubble makes a ramp.'); }
    return out;
  }
  if (unbreachable) out.what = 'shrugged';
  return out;
}

/** Burning courses lose hp over time (the oil idiom reversed). Called from siege.tick each step. */
export function burn(siege, step, say) {
  let any = 0;
  for (const g of (siege.segs || []).concat(siege.returns || [], siege.innerReturns || [])) {
    if (!g || !(g.burning > 0) || g.breached) continue;
    g.burning -= step;
    g.hp -= (g.burnRate || 0) * step; any++;
    if (g.hp <= 0 && !g.breached) { g.breached = true; g.hp = 0; if (say) say(null, 'The burning course falls in on itself. A BREACH, by fire.'); }
  }
  return any;
}

export function selfCheck() {
  const p = [];
  if (beastId({ men: 10, fig: { name: 'men' } }) !== null) p.push('a company of men is not a beast');
  const S = { s: 1, laws: { dmg: 1, wallTake: 1 }, planEdge: 1, time: 0, flights: [], gate: { x: 0, z: 0, hp: 95, broken: false }, towers: [], segs: [], kind: {} };
  const f = { kind: 'beast', beast: 'uncolossus', fate: 'true', gate: S.gate, streak: 0 };
  let n = 0; while (!S.gate.broken && n++ < 200) land(null, S, f);
  if (!(n <= 9)) p.push(`uncolossus should break a 95-hp gate in <= 9 seconds of shoulder, took ${n}`);
  const seg = { hp: 60, breached: false };
  const S2 = Object.assign({}, S, { segs: [seg], gate: null, walls: { stuff: 'timber' } });
  const r = land(null, S2, { kind: 'beast', beast: 'maulwyrm', fate: 'true', seg, streak: 0 });
  if (!r || r.what !== 'segment-burning' || !(seg.burning > 0)) p.push('fire breath should set a timber course burning');
  for (let i = 0; i < 40 && !seg.breached; i++) burn(S2, 0.5);
  if (!seg.breached) p.push('a burning stockade course should fall within 20 s');
  const ice = { hp: 200, breached: false };
  const S3 = Object.assign({}, S, { segs: [ice], gate: null, walls: { stuff: 'ice' } });
  land(null, S3, { kind: 'beast', beast: 'hoarlevian', fate: 'true', seg: ice, streak: 0 });
  if (ice.hp !== 200) p.push('frost breath should not touch an ice wall');
  // V1217_BEAST_FORT - a walker batters timber, never stone; a flyer silences a tower
  { const ogres = { side: 'left', species: 'ogres', fig: { job: 'wing', name: 'ogres' }, men: 300, men0: 300, ax: 0, az: -1.5, dir: 1 };
    if (!lesserRole(ogres) || lesserRole(ogres).role !== 'walker' || lesserRole({ species: 'goblins', fig: { job: 'wing', name: 'goblins' }, men: 300, men0: 300 }) !== null) p.push('lesserRole');
    const sky = { side: 'left', species: 'skyreavers', fig: { job: 'wing', name: 'skyreavers' }, men: 300, men0: 300, ax: 0, az: -2, dir: 1 };
    if (!lesserRole(sky) || lesserRole(sky).role !== 'flyer') p.push('a sky-reaver warband should fly'); }
  return p;
}
