// ============================================================================
// SKYWORDS - V1229_SKY_WORDS (Riders 12.29, Claude Opus 5.5). What the flyers' OWN WORDS carry that 12.28 did not build.
//
// Douglas, 2026-11-15: "come up therefore with logical extrapolations for all the flying mounts in the game based on our own lore, what
// they should do ... get it accurate". 12.28's doctrine (docs/SKY_DOCTRINE_v12_28.md) wrote these down as ROADMAP V1228_SOON_SKY_WORDS;
// each is built here from its mount's blurb in data.js and nothing else, at the field's own scale (a share of a company's FIRST strength,
// as every sky blow is; morale only ever falls, to the sky's floor of 0.05, never raised - V1228_MORALE_ONLY_FALLS):
//
//   EVADE     Cavern Dusk-Bat  "Paper-boned and impossible to catch."  Massed bows strike it at half: the one flyer the bow does not pin
//             (mounttraits.flyerCounterMultiplier reads evasionOf; every other flyer takes the bows' x1.18).
//   DOWNDRAFT Tempest Roc      "Wings that make their own weather. The sky gets out of the way."  Every company of the foe under its wing
//             is knocked about by the wind of it: a flinch (the field's own slow, half pace) and a little nerve. Not the Null Roc ("wings
//             that displace nothing") and not the Bonded Roc (its words say only that it flies).
//   OVERRUN   Tidal Hippocampus "Slow to start, unstoppable once it runs."  After a run-up at the charge's pace it goes THROUGH a company:
//             the press does not hold it (skyfight.overflies), braced points do not catch it (flyerCounterMultiplier), and it tramples
//             the company it passes.
//   REFUSE    Cinder Djinn     "Not ridden so much as negotiated with."  One order in five it considers first: half pace for a while, said.
//   BLINK     Between-Beast    "Occupies the space between two places."  On a long move it is suddenly further along it.
//   LINE      Standing Wave    "Not travelling so much as already everywhere along its own length."  In the fight it strikes every
//             company of the foe along its length at once.
//   HERALD    Griffon Of The Tourney "Still expects a herald, and waits for one."  Its first stoop waits for the cry (skyfight's grab asks).
//
// THE FLINCH (a 12.28 fault, MEASURED: nothing in the game read `_flinchUntil`, so 12.28's "the company flinches" did nothing): a sky
// flinch now goes through the field's own `slowUntil` (battlefield: half pace while it lasts). Knob: setSkyWords(false) = 12.28.
// ============================================================================
import { isFlyingUnit, mountEntryOf } from './mounttraits.js';

export const MARK = 'V1229_SKY_WORDS';
let ON = true;
export function setSkyWords(v) { ON = !!v; return ON; }
export function skyWordsOn() { return ON; }

export const WORDS = Object.freeze({
  giantbat:     Object.freeze({ does: 'evade', words: 'Paper-boned and impossible to catch.' }),
  roc:          Object.freeze({ does: 'downdraft', words: 'Wings that make their own weather. The sky gets out of the way.' }),
  hippocampus:  Object.freeze({ does: 'overrun', words: 'Slow to start, unstoppable once it runs.' }),
  djinn:        Object.freeze({ does: 'refuse', words: 'Not ridden so much as negotiated with.' }),
  betweenbeast: Object.freeze({ does: 'blink', words: 'Occupies the space between two places.' }),
  chordling_m:  Object.freeze({ does: 'line', words: 'Not travelling so much as already everywhere along its own length.' }),
  tourney:      Object.freeze({ does: 'herald', words: 'Still expects a herald, and waits for one.' }),
});
export const EVADE = 0.5;   // the share of the bows' blow that finds the Dusk-Bat
export const DOWNDRAFT = Object.freeze({ reach: 4.0, every: 3.0, morale: 0.015, flinch: 1.0 });
export const OVERRUN = Object.freeze({ runUp: 2.5, pace: 3.6, reach: 3.4, share: 0.006, morale: 0.02, keep: 1.5 });   // pace: field units a second (a charge
// is 4.8); reach 3.4 = the MEASURED melee distance (probe_pace.mjs: a Hippocampus wing run up 2.85 s is caught 3.2 from the pikes' centre)
export const REFUSE = Object.freeze({ oneIn: 5, mull: 3.0 });
// V1230_DJINN_BOTH - Douglas: "Both sides alike". An AI-led Djinn considers its general's orders too; an AI order is its kind and its
// target company. V1230_DJINN_MEASURED (probe_terror.mjs): an AI Djinn changed its orders twice in 46 s by either signature and was
// considered 0 times - the cost to the AI is small. Knob off = 12.29 (the player's orders only).
let DJINN_BOTH = true;
export function setDjinnBoth(v) { DJINN_BOTH = !!v; return DJINN_BOTH; }
export const BLINK = Object.freeze({ every: 7, far: 6, hop: 3.5 });
export const LINE = Object.freeze({ every: 4, length: 9, half: 1.4, share: 0.004, morale: 0.015 });
export const HERALD_WAIT = 1.5;
const FLOOR = 0.05;

const LINES = Object.freeze({
  downdraft: "The Tempest Roc's wings make their own weather; the men beneath are knocked flat and the line staggers.",
  overrun: 'The Tidal Hippocampus has its run up now, and nothing stops it: it goes through the company and out the other side.',
  refuse: 'The Cinder Djinn considers the request before it does anything about it.',
  blink: 'The Between-Beast is no longer where it was, and is somewhat further along.',
  line: 'The Standing Wave strikes the whole of the line at once, all along its own length.',
  herald: 'A herald cries the Griffon of the Tourney onto the field. It waits for the cry, then stoops.',
});

const idOf = (u) => { const m = mountEntryOf(u); return m ? m.id : null; };
const alive = (u) => !!(u && u.men > 0 && !u.broken && !u.withdrawn && !u.routed);
const hash = (a, b) => { let h = (Math.imul((a | 0) + 0x9e37, 0x85ebca6b) ^ Math.imul((b | 0) + 0x1b87, 0xc2b2ae35)) >>> 0; h ^= h >>> 15; return h >>> 0; };

/** The share of a ranged blow that finds this flyer (1 for all but the Dusk-Bat, by its words). */
export function evasionOf(u) { return ON && idOf(u) === 'giantbat' ? EVADE : 1; }
/** Is this flyer overrunning (braced points do not catch it)? */
export function overrunning(u) { return ON && !!(u && u._overrunUntil != null && u._overrunUntil > (u._skyNow || 0)); }

/** Skyfight's grab asks: does the Griffon of the Tourney still wait for its herald? (true = no grab yet) */
export function heraldWaits(u, mountId, now, say) {
  if (!ON || mountId !== 'tourney' || !u) return false;
  if (u._heraldAt == null) { u._heraldAt = now; if (typeof say === 'function') say('sky:herald', LINES.herald); return true; }
  return now - u._heraldAt < HERALD_WAIT;
}

/** THE FLINCH, read: the field's own slow while it lasts. */
export function flinch(u, until) {
  if (!u || !(until > 0)) return;
  u._flinchUntil = Math.max(u._flinchUntil || 0, until);
  if (ON) u.slowUntil = Math.max(u.slowUntil || 0, until);
}

function foes(bf, u) {
  const list = u.side === 'left' ? bf.right : u.side === 'right' ? bf.left : null;
  return (Array.isArray(list) ? list : (bf.units || []).filter((f) => f && f.side !== u.side)).filter((f) => alive(f) && !isFlyingUnit(f));
}
function nerve(f, hit) { if (f.morale != null && f.morale > FLOOR) f.morale = Math.max(FLOOR, f.morale - hit); }
function carry(u, x) { u._wordsCarry = (u._wordsCarry || 0) + Math.max(0, x); const n = Math.floor(u._wordsCarry); u._wordsCarry -= n; return n; }
function ledger(bf) { if (!bf.skyWords) bf.skyWords = { downdraft: 0, overrun: 0, overrunMen: 0, refused: 0, blinks: 0, line: 0, lineMen: 0, heralds: 0 }; return bf.skyWords; }
function goal(u) {
  if (u.targetUnit && Number.isFinite(u.targetUnit.ax)) return { x: u.targetUnit.ax, z: u.targetUnit.az };
  if (Number.isFinite(u.targetX) && Number.isFinite(u.targetZ)) return { x: u.targetX, z: u.targetZ };
  return null;
}

/** One step, after skyfight's (H: { kill(u, n), say(key, line) }). Returns what acted. */
export function tick(bf, step, H = {}) {
  if (!ON || !bf || bf.resolved || !bf.units || !(step > 0)) return 0;
  const now = bf.tacticalTime || 0;
  const say = typeof H.say === 'function' ? H.say : () => {};
  const kill = typeof H.kill === 'function' ? H.kill : () => {};
  const led = ledger(bf);
  let acted = 0;
  for (const u of bf.units) {
    if (!alive(u) || !isFlyingUnit(u)) continue;
    const id = idOf(u);
    const W = id && WORDS[id];
    // the pace it actually made since the last step (this runs before the field moves it, so it is the last step's move)
    const pace = u._wordsX != null ? Math.hypot(u.ax - u._wordsX, u.az - u._wordsZ) / step : 0;
    u._wordsX = u.ax; u._wordsZ = u.az; u._skyNow = now;
    if (!W) continue;
    if (W.does === 'downdraft' && (u.order === 'move' || u.order === 'attack')) {
      if (u._draftAt == null || now - u._draftAt >= DOWNDRAFT.every) {
        let hit = 0;
        for (const f of foes(bf, u)) {
          if (Math.hypot(f.ax - u.ax, f.az - u.az) > DOWNDRAFT.reach) continue;
          flinch(f, now + DOWNDRAFT.flinch); nerve(f, DOWNDRAFT.morale); hit++;
        }
        if (hit) { u._draftAt = now; led.downdraft += hit; acted++; say('sky:downdraft', LINES.downdraft); }
      }
    } else if (W.does === 'overrun') {
      u._runUp = pace >= OVERRUN.pace ? (u._runUp || 0) + step : 0;
      const was = overrunning(u);
      if (u._runUp >= OVERRUN.runUp) u._overrunUntil = now + OVERRUN.keep;
      if (!was && overrunning(u)) { led.overrun++; say('sky:overrun', LINES.overrun); }   // one run, counted once
      if (overrunning(u)) {
        for (const f of foes(bf, u)) {
          if (Math.hypot(f.ax - u.ax, f.az - u.az) > OVERRUN.reach) continue;
          const first = f.men0 > 0 ? f.men0 : (f.men | 0);
          const n = Math.min(f.men | 0, carry(f, OVERRUN.share * first * step));
          if (n > 0) { kill(f, n); led.overrunMen += n; }
          nerve(f, OVERRUN.morale * step);
          acted++;
        }
      }
    } else if (W.does === 'herald') {
      if (u._heraldAt != null && !u._heraldCounted) { u._heraldCounted = true; led.heralds++; }
    } else if (W.does === 'refuse' && (u._playerOrder || DJINN_BOTH)) {   // V1230_DJINN_BOTH
      const sig = u._playerOrder ? `${u.order}|${u.targetUnit ? u.targetUnit.i : ''}|${Math.round(u.targetX || 0)}|${Math.round(u.targetZ || 0)}`
        : `${u.order}|${u.targetUnit ? u.targetUnit.i : ''}`;
      if (sig !== u._orderSig) {
        u._orderSig = sig; u._orders = (u._orders | 0) + 1;
        if (u._orders > 1 && hash(u.i, u._orders) % REFUSE.oneIn === 0) {
          u.slowUntil = Math.max(u.slowUntil || 0, now + REFUSE.mull); u._mullUntil = now + REFUSE.mull;
          led.refused++; acted++; say('sky:refuse', LINES.refuse);
        }
      }
    } else if (W.does === 'blink' && (u.order === 'move' || u.order === 'attack')) {
      const G = goal(u);
      const d = G ? Math.hypot(G.x - u.ax, G.z - u.az) : 0;
      if (G && d >= BLINK.far && (u._blinkAt == null || now - u._blinkAt >= BLINK.every)) {
        const k = BLINK.hop / d;
        u._blinkFrom = { x: u.ax, z: u.az, at: now };
        let x = u.ax + (G.x - u.ax) * k, z = u.az + (G.z - u.az) * k;
        const g = bf.g;
        if (g && g.extentX > 0) x = Math.max(-g.extentX, Math.min(g.extentX, x));
        if (g && g.extentZ > 0) z = Math.max(-g.extentZ, Math.min(g.extentZ, z));
        u.ax = x; u.az = z; u.vx = x; u.vz = z; u._wordsX = x; u._wordsZ = z;   // the picture jumps with it: a blink does not glide
        u._blinkAt = now; led.blinks++; acted++; say('sky:blink', LINES.blink);
      }
    } else if (W.does === 'line' && (u.inCombat || u.order === 'attack')) {
      if (u._lineAt == null || now - u._lineAt >= LINE.every) {
        const G = goal(u);
        let hx = G ? G.x - u.ax : 0, hz = G ? G.z - u.az : (u.side === 'left' ? 1 : -1);
        const L = Math.hypot(hx, hz) || 1; hx /= L; hz /= L;
        let struck = 0;
        for (const f of foes(bf, u)) {
          const dx = f.ax - u.ax, dz = f.az - u.az;
          const along = dx * hx + dz * hz, across = Math.abs(dx * hz - dz * hx);
          if (along < -LINE.half || along > LINE.length || across > LINE.half) continue;
          const first = f.men0 > 0 ? f.men0 : (f.men | 0);
          const n = Math.min(f.men | 0, Math.max(1, Math.round(LINE.share * first)));
          kill(f, n); nerve(f, LINE.morale); led.lineMen += n; struck++;
        }
        if (struck) { u._lineAt = now; led.line++; acted++; say('sky:line', LINES.line); }
      }
    }
  }
  return acted;
}

export function selfCheck() {
  const p = [];
  for (const [id, w] of Object.entries(WORDS)) if (!w.words || !w.does) p.push(`${id}: no words or no deed`);
  if (evasionOf({ mountId: 'giantbat' }) !== EVADE || evasionOf({ mountId: 'roc' }) !== 1) p.push('only the Dusk-Bat evades the bows');
  // the herald: the first ask waits and is said once; after HERALD_WAIT it does not
  const said = []; const u = { i: 1 };
  if (!heraldWaits(u, 'tourney', 10, (k) => said.push(k)) || !heraldWaits(u, 'tourney', 11, (k) => said.push(k)) || heraldWaits(u, 'tourney', 11.6) || said.length !== 1) p.push('the herald does not wait once, said once');
  if (heraldWaits({ i: 2 }, 'griffon', 1)) p.push('a crag griffon waits for a herald');
  // a downdraft on a field: a roc wing moving over a company knocks it about; morale falls, never rises; the flinch is the field's slow
  const foe = { i: 9, side: 'right', men: 100, men0: 100, ax: 0, az: 1, morale: 0.6 };
  const roc = { i: 1, side: 'left', men: 50, men0: 50, ax: 0, az: 0, mountId: 'roc', order: 'move' };
  const bf = { units: [roc, foe], left: [roc], right: [foe], tacticalTime: 5 };
  tick(bf, 0.05, {});
  if (!(foe.slowUntil > 5) || !(foe.morale < 0.6) || bf.skyWords.downdraft !== 1) p.push('the Tempest Roc downdraft does not knock the company under it');
  const broken = { i: 8, side: 'right', men: 100, men0: 100, ax: 0, az: 1, morale: -0.3 };
  const bf2 = { units: [Object.assign({}, roc, { _draftAt: null }), broken], left: [], right: [broken], tacticalTime: 1 };
  bf2.left = [bf2.units[0]]; tick(bf2, 0.05, {});
  if (broken.morale !== -0.3) p.push('a sky word raised a broken company (V1228_MORALE_ONLY_FALLS)');
  const nul = { i: 3, side: 'left', men: 50, men0: 50, ax: 0, az: 0, mountId: 'nullroc', order: 'move' };
  const foe3 = { i: 7, side: 'right', men: 100, men0: 100, ax: 0, az: 1, morale: 0.6 };
  tick({ units: [nul, foe3], left: [nul], right: [foe3], tacticalTime: 5 }, 0.05, {});
  if (foe3.morale !== 0.6 || foe3.slowUntil) p.push('the Null Roc made wind');
  setSkyWords(false); const off = evasionOf({ mountId: 'giantbat' }); setSkyWords(true);
  if (off !== 1) p.push('the knob does not restore 12.28');
  return p;
}
