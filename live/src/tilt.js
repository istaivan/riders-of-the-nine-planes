// ============================================================================
// THE TILT — the Lists as a flapping, mount-to-mount platformer duel.
//
// v7.98 (2026-09-19). Asked for 2026-08-13 ("a cute platformer duel, played
// on floating platforms, where two mounted riders flap for altitude and the
// higher lance wins the pass"), designed in full in ROADMAP §THE LISTS, and
// deferred as "THE LISTS as the full platformer presentation" in the Next
// line of eleven releases. The RULES (duel.js, the Rust typestate's twin)
// have decided every course since v3.90; this is the GROUND they are fought
// on. Take the VERB, never the NOUN: flapping, lance-height, momentum,
// platforms, a hazard for dawdlers — none of the nouns.
//
// TWO AXES. The height of the lance at contact decides who lands the pass.
// The arcana triangle (ember > verdure > rime > ember; umbra ↔ aether) decides
// what the landing is worth:
//
//   higher lance, arcana neutral       a clean blow; a big margin unhorses
//   higher lance, arcana advantage     the blow, and the loser's mount is
//                                      WINDED — a tempo swing; unhorses easier
//   higher lance, arcana disadvantage  a bounce, not a kill — you won the
//                                      height and lost the element (+1)
//   level lances                       both bounce; momentum preserved
//   lower lance                        you are the one who takes it
//
// A PASS is one collision. A COURSE is what duel.js says it is (best of the
// courses it was opened with; an unhorsed rider cannot ride again). The
// crowd will not wait: dawdle and THE GROUND CLOSES (the sand rises), which
// is what stops turtling. Winnable on a bad mount: the only advantage a
// stronger rider has is the AI's reaction time and the wind rule.
//
// Pure. Arena units: 100 wide, 60 tall, y DOWN (0 is the sky, SAND is the
// floor). game.js draws it and owns the keys; duel.js keeps the score.
// ============================================================================

import { beats, ARCANA } from './duel.js';
import {
  listsResolve, listsPassPoints, listsRecoveryBeats,
  heraldMood, heraldReact, heraldCrowdStanding,
} from './polyglot.js';

export const ARENA = { w: 100, h: 60, sand: 54 };
export const GRAVITY = 58;        // units / s²
export const FLAP = -23;          // the impulse a flap gives, units / s
export const DRIVE = 46;          // horizontal acceleration toward the foe
export const MAX_VX = 34;
export const MAX_FALL = 48;
export const CONTACT_X = 4.2;     // how close in x counts as a collision
export const CONTACT_Y = 6.5;     // and in y
export const LEVEL_AT = 1.1;      // |dy| under this is a level pass
export const SETTLE = 1.25;       // seconds shown after a pass
export const READY = 0.9;         // seconds before riders are released
export const DAWDLE = 9.0;        // seconds without a pass before the ground closes
export const CLOSE_RATE = 2.4;    // units / s the sand rises while dawdling
export const RIDER_W = 5, RIDER_H = 5;
export const BEAT = 0.4;          // seconds in one of the Grain engine's recovery beats
export const DAWDLE_BEAT = 3.0;   // seconds of dawdling the crowd counts as one

// ============================================================================
// v8.07 — THE GRAIN ENGINES DECIDE, AND THESE ARE THEIR TWINS.
//
// `grain/lists.gr` §2 is the rules table of a flapped pass — (Height, Element)
// matched to a Pass — and `grain/herald.gr` §2 is the crowd, folded from the
// passes it has watched. Both shipped in v5.48 and were never called: the
// loader never started them (polyitch_glue.js, `_start`). Now `judgePass`
// asks the Lists engine and the pass event asks the Herald; when a module is
// absent (every harness; a browser where the graft is late) these twins
// answer, ported from the `.gr` tables line for line. Fixture 74 holds the
// twins to the tables.
//
// Pass index (lists.gr `passIndex`): 0 Unhorsed · 1 UnhorsedAndWinded ·
// 2 Bounced · 3 BothBounce · 4 YouAreUnhorsed · 5 YouAreRuined.
// ============================================================================
export const PASS_NAMES = ['unhorsed', 'unhorsed and winded', 'bounced', 'both bounce', 'you are unhorsed', 'you are ruined'];

/** lists.gr `resolve(heightOf(mine, theirs), elementOf(mine, theirs))`, as an index. */
export function resolveTwin(myHeight, theirHeight, myArcIdx, theirArcIdx) {
  const a = ARCANA[myArcIdx] || 'aether', b = ARCANA[theirArcIdx] || 'aether';
  const h = myHeight > theirHeight ? 'higher' : myHeight === theirHeight ? 'level' : 'lower';
  const e = beats(a, b) ? 'advantage' : beats(b, a) ? 'disadvantage' : 'neutral';
  if (h === 'level') return 3;
  if (h === 'higher') return e === 'advantage' ? 1 : e === 'neutral' ? 0 : 2;
  return e === 'disadvantage' ? 5 : 4;
}
/** lists.gr `passPoints`. */
export function passPointsTwin(idx) { return [2, 3, 1, 0, -2, -3][idx] | 0; }
/** lists.gr `recoveryBeats` — the tempo swing: how many beats the loser needs to recover. */
export function recoveryBeatsTwin(idx) { return [2, 3, 1, 0, 0, 0][idx] | 0; }

// herald.gr §2 — Mood 0 Restless · 1 Attentive · 2 Roused · 3 Ugly;
// Reaction 0 Nothing · 1 Murmur · 2 Cheer · 3 Jeer · 4 Riot.
export const MOOD_NAMES = ['restless', 'attentive', 'roused', 'ugly'];
export const REACTION_NAMES = ['nothing', 'a murmur', 'a cheer', 'jeers', 'a riot'];
function passExcitement(idx) { return [4, 6, 2, 1, 4, 6][idx] | 0; }
/** herald.gr `moodOf` — three pass indices (−1 for none yet) and the dawdle count. */
export function moodTwin(p1, p2, p3, dawdled) {
  const heat = passExcitement(p1) + passExcitement(p2) + passExcitement(p3);
  const cooled = heat - (dawdled | 0) * 2;
  return cooled < 0 ? 3 : cooled < 4 ? 0 : cooled < 12 ? 1 : 2;
}
/** herald.gr `react` — a match over the pair. */
export function reactTwin(mood, idx) {
  if (mood === 3) return idx === 3 ? 4 : 3;
  if (mood === 0) return idx === 3 ? 3 : 1;
  if (mood === 1) return (idx === 1 || idx === 5) ? 2 : 1;
  return idx === 3 ? 1 : 2;
}
/** herald.gr `crowdStanding` — a riot costs you whether or not you won the pass. */
export function crowdStandingTwin(reaction) { return [0, 0, 3, -2, -8][reaction] | 0; }

/** The crowd's line, for the log. '' when the stands do nothing. */
export function crowdLine(reaction, mood) {
  switch (reaction) {
    case 1: return mood === 0 ? 'The stands murmur. They came a long way for this.' : 'A murmur runs along the rail.';
    case 2: return mood === 2 ? 'The stands are on their feet. A ROAR.' : 'The stands come up. A cheer.';
    case 3: return 'Jeers from the rail. Nobody paid to watch that.';
    case 4: return 'The crowd turns. Something is thrown. The marshal\'s staff comes up, and it is not for the riders.';
    default: return '';
  }
}

/** Pass height as the Grain engine reads it: up is more, in tenths of a unit. */
function heightOf(r) { return Math.round((ARENA.h - lanceY(r)) * 10); }

/** A mount that flies keeps a little lift; a siege-weight mount barely flaps. */
export function flapOf(mount) {
  const tags = `${(mount && mount.locomotion) || ''} ${(mount && mount.move) || ''} ${((mount && mount.tags) || []).join(' ')} ${(mount && mount.id) || ''}`.toLowerCase();
  if (/\bfly|wing|roc|pegasus|griffon|peryton|bat|drake|wyrm|djinn/.test(tags)) return { flap: FLAP * 1.12, glide: 0.55, label: 'wings' };
  if (/colossus|behemoth|elephant|siege|engine|dray|yard/.test(tags)) return { flap: FLAP * 0.78, glide: 1.0, label: 'a siege-weight' };
  if (/hover|float|wisp/.test(tags)) return { flap: FLAP * 0.95, glide: 0.4, label: 'a hoverer' };
  return { flap: FLAP, glide: 1.0, label: 'legs' };
}

function rider(id, side, mount, arcana, name) {
  const f = flapOf(mount);
  return {
    id, side, name: name || id, arcana: arcana || 'aether',
    x: side < 0 ? 14 : 86, y: 34, vx: 0, vy: 0, facing: side < 0 ? 1 : -1,
    flapPower: f.flap, glide: f.glide, gait: f.label,
    onGround: false, flapT: 0, hurt: 0, winded: 0, flaps: 0,
    recover: 0,                       // v8.07 — seconds left before this rider may flap again (the engine's recovery beats)
  };
}

/**
 * Open the tilt. `L` is the duel.js course; `you`/`foe` carry
 * { mount, arcana, name, skill }. `seed` places the platforms.
 */
export function openTilt(L, you, foe, seed) {
  const rng = mulberry(seed >>> 0);
  const platforms = [];
  // three or four ledges at differing heights, never under the start posts
  const n = 3 + (rng() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const w = 12 + Math.floor(rng() * 12);
    const x0 = 22 + Math.floor(rng() * (56 - w));
    const y = 20 + Math.floor(rng() * 26);
    platforms.push({ x0, x1: x0 + w, y });
  }
  return {
    L, platforms, seed: seed >>> 0,
    you: rider('you', -1, you.mount, you.arcana, you.name),
    foe: rider('foe', 1, foe.mount, foe.arcana, foe.name),
    foeSkill: Math.max(0, Math.min(1, ((foe.skill | 0) - 8) / 40)),   // 0 green … 1 a champion
    phase: 'ready', t: 0, since: 0, pass: 0, sand: ARENA.sand,
    last: null, events: [], sparks: [], flashes: 0,
    // v8.07 — THE CROWD (herald.gr): what it has watched, how long it waited, what it thinks
    crowd: { passes: [], dawdled: 0, dawdleT: 0, mood: 1, reaction: 0, standing: 0 },
  };
}

function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The lance tip's height for a rider: the seat, raised a little by a climb. */
export function lanceY(r) {
  return r.y - (r.vy < 0 ? 1.2 : 0);
}

/** A flap. Only while the course is live. */
export function flap(T, who) {
  const r = T[who];
  if (!r || T.phase !== 'flying') return false;
  if (r.recover > 0) return false;      // v8.07 — winded by the last pass; the engine's recovery beats
  r.vy = Math.min(r.vy, 0) + r.flapPower;
  r.onGround = false;
  r.flapT = 0.18;
  r.flaps++;
  return true;
}

/** Lean toward or away from the foe: -1 back, +1 forward. */
export function lean(T, who, dir) {
  const r = T[who];
  if (!r || T.phase !== 'flying') return;
  r.vx += dir * r.facing * 9;
}

function integrate(T, r, dt) {
  // gravity, softened for wings; a flap's lift is already in vy
  r.vy = Math.min(MAX_FALL, r.vy + GRAVITY * r.glide * dt);
  // the drive toward the other rider is what makes a pass happen at all
  const other = r === T.you ? T.foe : T.you;
  const toward = Math.sign(other.x - r.x) || r.facing;
  r.vx += toward * DRIVE * dt;
  r.vx = Math.max(-MAX_VX, Math.min(MAX_VX, r.vx));
  r.facing = toward;
  r.x += r.vx * dt;
  r.y += r.vy * dt;
  // walls bounce
  if (r.x < 3) { r.x = 3; r.vx = Math.abs(r.vx) * 0.6; }
  if (r.x > ARENA.w - 3) { r.x = ARENA.w - 3; r.vx = -Math.abs(r.vx) * 0.6; }
  // platforms: land on one when falling through its top
  r.onGround = false;
  for (const p of T.platforms) {
    if (r.vy >= 0 && r.x >= p.x0 - 1 && r.x <= p.x1 + 1 && r.y >= p.y - 0.6 && r.y <= p.y + 2.2) {
      r.y = p.y; r.vy = 0; r.onGround = true;
    }
  }
  // the sand
  if (r.y >= T.sand) { r.y = T.sand; r.vy = 0; r.onGround = true; }
  if (r.y < 2) { r.y = 2; r.vy = Math.max(0, r.vy); }
  if (r.flapT > 0) r.flapT -= dt;
  if (r.hurt > 0) r.hurt -= dt;
  if (r.recover > 0) r.recover -= dt;
}

/** The foe's mind: stay a little above the player's lance, and close. */
function think(T, dt) {
  const f = T.foe, y = T.you;
  const want = lanceY(y) - 3.2;                  // above, by a lance's width
  const react = 0.35 + T.foeSkill * 0.5;         // flaps per tenth second when needed
  f._clock = (f._clock || 0) + dt;
  if (f._clock >= 0.1) {
    f._clock = 0;
    const below = lanceY(f) > want;
    const falling = f.vy > 6;
    const roll = mulberry((T.seed + T.pass * 977 + Math.floor(T.t * 10)) >>> 0)();
    if ((below && roll < react) || (falling && f.y > T.sand - 8 && roll < 0.8)) flap(T, 'foe');
  }
}

/**
 * Resolve a collision. Returns the outcome duel.js settles:
 * { winner: 'you'|'foe'|'level', margin, edge, aimId }
 */
export function judgePass(T) {
  const dy = lanceY(T.foe) - lanceY(T.you);     // positive: YOU are higher
  const level = Math.abs(dy) < LEVEL_AT;
  const winner = level ? 'level' : dy > 0 ? 'you' : 'foe';
  const w = level ? T.you : T[winner], l = w === T.you ? T.foe : T.you;
  // v8.07 — THE RULES TABLE IS THE GRAIN ENGINE'S (lists.gr §2), asked from
  // the winner's saddle so the element reads from the winner's side, exactly
  // as the aimed course reads it. A level pass is sent as equal heights: the
  // engine's Height is exact, the arena's LEVEL_AT is its tolerance.
  const wi = ARCANA.indexOf(w.arcana), li = ARCANA.indexOf(l.arcana);
  const hw = level ? 0 : heightOf(w), hl = level ? 0 : heightOf(l);
  let idx = listsResolve(hw, hl, wi, li);
  const backend = idx === null ? 'twin' : 'grain';
  if (idx === null || idx < 0 || idx > 5) idx = resolveTwin(hw, hl, wi, li);
  if (level && idx !== 3) idx = 3;
  const edge = idx === 1 ? 'advantage' : idx === 2 ? 'disadvantage' : 'neutral';
  const margin = level ? 0 : Math.min(1, (Math.abs(dy) - LEVEL_AT) / 7);
  const aimId = margin >= 0.6 ? 'helm' : margin >= 0.25 ? 'body' : 'shield';
  let points = listsPassPoints(hw, hl, wi, li); if (points === null) points = passPointsTwin(idx);
  let recovery = listsRecoveryBeats(hw, hl, wi, li); if (recovery === null) recovery = recoveryBeatsTwin(idx);
  // the same pass from YOUR saddle, for the crowd: a foe's clean blow is you
  // unhorsed, a foe's winded blow is you ruined, a foe's skate is a bounce.
  const pass = winner === 'you' ? idx : winner === 'foe' ? [4, 5, 2][idx] : 3;
  return { winner, margin, edge, aimId, pass, points, recovery, backend };
}

/**
 * v8.07 — THE CROWD ANSWERS A PASS (herald.gr §2). Folded from the last three
 * passes it has watched and the beats it spent waiting; never stored and
 * incremented, so it cannot disagree with the passes that produced it.
 * Returns { mood, reaction, standing, line, backend } and books the standing.
 */
export function crowdReact(T, passIdx) {
  const C = T.crowd;
  C.passes.push(passIdx);
  const n = C.passes.length;
  const p1 = n >= 3 ? C.passes[n - 3] : -1, p2 = n >= 2 ? C.passes[n - 2] : -1, p3 = C.passes[n - 1];
  let mood = heraldMood(p1, p2, p3, C.dawdled);
  const backend = mood === null ? 'twin' : 'grain';
  if (mood === null) mood = moodTwin(p1, p2, p3, C.dawdled);
  let reaction = heraldReact(mood, passIdx); if (reaction === null) reaction = reactTwin(mood, passIdx);
  let standing = heraldCrowdStanding(mood, passIdx); if (standing === null) standing = crowdStandingTwin(reaction);
  C.mood = mood; C.reaction = reaction; C.standing += standing;
  return { mood, reaction, standing, line: crowdLine(reaction, mood), backend };
}

/**
 * One frame. Returns the events that happened this frame:
 *   { kind: 'released' | 'pass' | 'closing' | 'over', outcome? }
 */
export function tick(T, dt) {
  const out = [];
  if (!T || T.L.over && T.phase === 'over') return out;
  dt = Math.min(0.05, Math.max(0, dt || 0.016));
  T.t += dt;
  if (T.phase === 'ready') {
    T.since += dt;
    if (T.since >= READY) { T.phase = 'flying'; T.since = 0; out.push({ kind: 'released' }); }
    return out;
  }
  if (T.phase === 'settle') {
    T.since += dt;
    for (const s of T.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 30 * dt; s.t -= dt; }
    T.sparks = T.sparks.filter((s) => s.t > 0);
    if (T.since >= SETTLE) {
      if (T.L.over) { T.phase = 'over'; out.push({ kind: 'over' }); }
      else { resetPosts(T); T.phase = 'ready'; T.since = 0; }
    }
    return out;
  }
  if (T.phase === 'flying') {
    T.since += dt;
    think(T, dt);
    integrate(T, T.you, dt);
    integrate(T, T.foe, dt);
    // the ground closes on dawdlers
    if (T.since > DAWDLE) {
      T.sand = Math.max(16, T.sand - CLOSE_RATE * dt);
      if (!T.closingSaid) { T.closingSaid = true; out.push({ kind: 'closing' }); }
      // v8.07 — the crowd counts the waiting (herald.gr `dawdled`)
      T.crowd.dawdleT += dt;
      while (T.crowd.dawdleT >= DAWDLE_BEAT) { T.crowd.dawdleT -= DAWDLE_BEAT; T.crowd.dawdled++; }
    }
    const dx = Math.abs(T.you.x - T.foe.x), dy = Math.abs(T.you.y - T.foe.y);
    if (dx < CONTACT_X && dy < CONTACT_Y) {
      const o = judgePass(T);
      T.pass++;
      T.last = o;
      // knock-back: the loser is thrown, the winner rides through
      const loser = o.winner === 'you' ? T.foe : o.winner === 'foe' ? T.you : null;
      for (const r of [T.you, T.foe]) {
        const away = Math.sign(r.x - (r === T.you ? T.foe.x : T.you.x)) || -r.facing;
        r.vx = away * (r === loser ? 30 : 12);
        r.vy = r === loser ? -14 : -4;
        if (r === loser) { r.hurt = 0.8; r.recover = (o.recovery | 0) * BEAT; }   // v8.07 — the engine's tempo swing
      }
      o.crowd = crowdReact(T, o.pass);                                             // v8.07 — the herald's crowd
      const cx = (T.you.x + T.foe.x) / 2, cy = (T.you.y + T.foe.y) / 2;
      const n = o.winner === 'level' ? 8 : 18;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        T.sparks.push({ x: cx, y: cy, vx: Math.cos(a) * (10 + (i % 3) * 6), vy: Math.sin(a) * 10 - 8, t: 0.6 + (i % 4) * 0.12 });
      }
      T.phase = 'settle'; T.since = 0; T.closingSaid = false;
      out.push({ kind: 'pass', outcome: o, at: { x: cx, y: cy } });
    }
  }
  return out;
}

function resetPosts(T) {
  const yy = T.you, ff = T.foe;
  yy.x = 14; yy.y = Math.min(T.sand, 34); yy.vx = 0; yy.vy = 0; yy.facing = 1; yy.onGround = false;
  ff.x = 86; ff.y = Math.min(T.sand, 34); ff.vx = 0; ff.vy = 0; ff.facing = -1; ff.onGround = false;
}

/** The one line the log prints for a pass. */
export function passLine(o, youName, foeName) {
  if (!o) return '';
  if (o.winner === 'level') return 'Level lances. Both riders bounce, and neither gives ground.';
  const w = o.winner === 'you' ? 'You' : foeName;
  const l = o.winner === 'you' ? foeName : 'you';
  const where = o.aimId === 'helm' ? 'the helm' : o.aimId === 'body' ? 'the body' : 'the shield';
  if (o.edge === 'disadvantage') return `${w} won the height and lost the element: the lance skates off ${l === 'you' ? 'your' : `${l}'s`} shield.`;
  if (o.edge === 'advantage') return `${w} ${o.winner === 'you' ? 'have' : 'has'} the height AND the element: ${where}, and ${l === 'you' ? 'your' : `${l}'s`} mount is winded.`;
  return `${w} ${o.winner === 'you' ? 'take' : 'takes'} the pass on ${where}.`;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const L = { over: false, courses: 3, run: 0 };
  const T = openTilt(L, { mount: { id: 'courser' }, arcana: 'verdure', name: 'you' }, { mount: { id: 'roc' }, arcana: 'ember', name: 'Foe', skill: 20 }, 42);
  if (T.platforms.length < 3 || T.platforms.length > 4) problems.push('platform count');
  if (flap(T, 'you')) problems.push('flapped before release');
  let ev = [];
  for (let i = 0; i < 80 && !ev.some((e) => e.kind === 'released'); i++) ev = ev.concat(tick(T, 0.016));
  if (!ev.some((e) => e.kind === 'released')) problems.push('never released');
  const vy0 = T.you.vy;
  if (!flap(T, 'you') || T.you.vy >= vy0) problems.push('a flap did not lift');
  // riders driven together collide within a few seconds
  let passed = null;
  for (let i = 0; i < 600 && !passed; i++) {
    const e = tick(T, 0.016);
    passed = e.find((x) => x.kind === 'pass');
    if (i % 12 === 0) flap(T, 'you');
  }
  if (!passed) problems.push('no pass in ten seconds of flying');
  else if (!['you', 'foe', 'level'].includes(passed.outcome.winner)) problems.push('pass winner shape');
  // judgePass: higher wins; arcana edge read from the triangle
  const J = openTilt(L, { mount: {}, arcana: 'ember', name: 'a' }, { mount: {}, arcana: 'verdure', name: 'b' }, 1);
  J.you.y = 20; J.foe.y = 30;
  const j = judgePass(J);
  if (j.winner !== 'you' || j.edge !== 'advantage') problems.push('ember over verdure from above should be an advantage win');
  J.you.y = 30; J.foe.y = 30.5;
  if (judgePass(J).winner !== 'level') problems.push('near-level lances should be level');
  // the sand closes on dawdlers
  const D = openTilt(L, { mount: {}, arcana: 'rime', name: 'a' }, { mount: {}, arcana: 'rime', name: 'b' }, 7);
  D.phase = 'flying'; D.since = DAWDLE + 0.1;
  D.you.x = 10; D.foe.x = 90; D.you.vx = -30; D.foe.vx = 30;   // riding apart, on purpose
  const s0 = D.sand;
  const evs = tick(D, 0.05);
  if (D.sand >= s0 || !evs.some((e) => e.kind === 'closing')) problems.push('the ground did not close on dawdlers');
  const wings = flapOf({ id: 'roc' }), legs = flapOf({ id: 'courser' }), siege = flapOf({ id: 'colossus' });
  if (!(wings.flap < legs.flap && siege.flap > legs.flap)) problems.push('locomotion should shape the flap');
  // v8.07 — the Grain twins against lists.gr §2 and herald.gr §2, row by row
  const E = 0, V = 1, R = 2;   // ember, verdure, rime
  if (resolveTwin(30, 20, E, E) !== 0) problems.push('higher+neutral is Unhorsed');
  if (resolveTwin(30, 20, E, V) !== 1) problems.push('higher+advantage is UnhorsedAndWinded');
  if (resolveTwin(30, 20, V, E) !== 2) problems.push('higher+disadvantage is Bounced');
  if (resolveTwin(20, 20, E, V) !== 3) problems.push('level is BothBounce');
  if (resolveTwin(10, 20, E, V) !== 4 || resolveTwin(10, 20, R, R) !== 4) problems.push('lower is YouAreUnhorsed');
  if (resolveTwin(10, 20, V, E) !== 5) problems.push('lower+disadvantage is YouAreRuined');
  if ([2, 3, 1, 0, -2, -3].some((v, i) => passPointsTwin(i) !== v)) problems.push('passPoints table');
  if ([2, 3, 1, 0, 0, 0].some((v, i) => recoveryBeatsTwin(i) !== v)) problems.push('recoveryBeats table');
  if (moodTwin(3, 3, 3, 0) !== 0) problems.push('three bounces leave a restless crowd');
  if (moodTwin(1, 0, 1, 0) !== 2) problems.push('three unhorsings rouse the crowd');
  if (moodTwin(3, 3, 3, 40) !== 3) problems.push('a long wait makes the crowd ugly');
  if (reactTwin(3, 3) !== 4 || reactTwin(0, 3) !== 3 || reactTwin(1, 1) !== 2 || reactTwin(2, 3) !== 1) problems.push('react table');
  if (crowdStandingTwin(4) !== -8 || crowdStandingTwin(2) !== 3) problems.push('crowdStanding table');
  // a judged pass carries the engine's fields, and the loser is winded for the recovery beats
  const K = openTilt(L, { mount: {}, arcana: 'ember', name: 'a' }, { mount: {}, arcana: 'verdure', name: 'b' }, 3);
  K.you.y = 20; K.foe.y = 30;
  const kj = judgePass(K);
  if (kj.pass !== 1 || kj.points !== 3 || kj.recovery !== 3) problems.push('judgePass should carry the engine\'s pass, points and recovery');
  K.foe.recover = 1; K.phase = 'flying';
  if (flap(K, 'foe')) problems.push('a winded rider must not flap');
  const cr = crowdReact(K, 1);
  if (typeof cr.mood !== 'number' || typeof cr.reaction !== 'number' || K.crowd.passes.length !== 1) problems.push('crowdReact shape');
  return problems;
}
