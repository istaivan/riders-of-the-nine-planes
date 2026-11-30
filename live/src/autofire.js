// ---------------------------------------------------------------------------
// AUTOFIRE — the rider's offence wands, rods and staves, loosed for you (v10.90).
//
// Douglas, 2026-10-17: "add a toggle for autofire available offense-related
// wands/rods/staves and give it a slider similar to the music/sfx volume
// sliders" — "so what that means is it will reasonably fire the wand/rod/stave
// and pick a sensible target".
//
// Pure. Given the rider, the foes, the ground and the pack, it answers ONE
// device and ONE heading, or nothing. The game then fires it through the same
// fireDevice a keypress uses, so an autofired bolt is the bolt you would have
// aimed: same damage, same flight, same charge spent.
//
// Offence is a BOLT (aimed down a line), a NOVA and the ANNIHILATION (around
// you). A mend, a blink, a polymorph or a teleport is a decision, not a
// reflex, and is never autofired.
//
// The sensible target: a bolt only down one of the eight lines, over open
// floor, at a seen foe within range — the foe it should kill first, then the
// one that hits hardest, then the nearest (a piercing bolt counts every foe in
// the line); a burst only when it catches two or more (one, when eager).
//
// The slider, 0..100, is EAGERNESS: at most one shot every everyTurns(eager)
// turns (5 .. 1), and a charged wand or staff keeps reserveFor(eager) charges
// back (2 .. 0). A rod has no charges, only its cooling.
// ---------------------------------------------------------------------------

export const OFFENCE = ['bolt', 'nova', 'annihilate'];
export const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Turns between shots at an eagerness 0..100: 5 when cautious, 1 when eager. */
export function everyTurns(eager) {
  const e = Math.max(0, Math.min(100, Number(eager) || 0));
  return Math.max(1, Math.min(5, 1 + Math.round((100 - e) / 25)));
}

/** Charges a wand or staff keeps back at an eagerness 0..100. */
export function reserveFor(eager) {
  const e = Math.max(0, Math.min(100, Number(eager) || 0));
  return e >= 75 ? 0 : e >= 40 ? 1 : 2;
}

/** A device autofire may use now, under the reserve. */
export function usable(it, eager) {
  if (!it || !it.device || !it.effect || OFFENCE.indexOf(it.effect.kind) < 0) return false;
  if (it.device === 'rod') return (it.cold | 0) <= 0;
  return (it.charges | 0) > reserveFor(eager);
}

function avgOf(r) {
  if (Array.isArray(r)) return (r[0] + r[1]) / 2;
  return Number(r) || 0;
}

/**
 * The shot to take, or null.
 *   rider {x, y, spellPow} · foes [{x, y, hp, atk, benign, _slain}]
 *   floor (x, y) => a bolt can travel there · seen (x, y) => the rider sees it
 *   pack  the rider's pack · eager 0..100
 */
export function chooseShot(rider, foes, floor, seen, pack, eager) {
  if (!rider) return null;
  const live = (foes || []).filter((f) => f && !f._slain && (f.hp | 0) > 0 && !f.benign
    && (typeof seen !== 'function' || seen(f.x, f.y)));
  if (!live.length) return null;
  const pow = Math.floor((rider.spellPow | 0) / 2);
  let best = null;
  for (let idx = 0; idx < (pack || []).length; idx++) {
    const it = pack[idx];
    if (!usable(it, eager)) continue;
    const e = it.effect;
    const dmg = avgOf(e.dmg) + pow;
    if (e.kind === 'bolt') {
      const range = (e.range | 0) || 6;
      for (const [dx, dy] of DIRS8) {
        let x = rider.x, y = rider.y;
        const caught = [];
        for (let i = 0; i < range; i++) {
          x += dx; y += dy;
          if (typeof floor === 'function' && !floor(x, y)) break;
          const f = live.find((q) => q.x === x && q.y === y);
          if (f) { caught.push(f); if (!e.pierce) break; }
        }
        if (!caught.length) continue;
        const first = caught[0];
        const kills = caught.filter((f) => (f.hp | 0) <= dmg).length;
        const score = kills * 100 + caught.length * 20 + (first.atk | 0) * 2
          - Math.max(Math.abs(first.x - rider.x), Math.abs(first.y - rider.y));
        if (!best || score > best.score) best = { idx, it, dx, dy, target: first, caught: caught.length, kills, score, kind: 'bolt' };
      }
    } else {
      const r = e.kind === 'annihilate' ? 3 : ((e.radius | 0) || 2);
      const caught = live.filter((f) => Math.max(Math.abs(f.x - rider.x), Math.abs(f.y - rider.y)) <= r);
      const need = (Number(eager) || 0) >= 70 ? 1 : 2;
      if (caught.length < need) continue;
      const kills = caught.filter((f) => (f.hp | 0) <= dmg).length;
      const score = kills * 100 + caught.length * 30;
      if (!best || score > best.score) best = { idx, it, dx: 0, dy: 0, target: caught[0], caught: caught.length, kills, score, kind: e.kind };
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// BATTLEFIELD MAGIC — what a casting wing does on the great field.
//
// Douglas: "make sure they do it in total war battles too ... develop
// inspirations noninfringingly from like warhammer total war's magic on the
// battlefield or similar games". The broad grammar such games share — a caster
// in the line, a reserve of power that refills, a few spell SHAPES (a line, a
// burst at a point, a slow ring, a drifting cloud) each with its own look —
// carried in this world's own five arcana. Nothing named, drawn or worded from
// any other game.
// ---------------------------------------------------------------------------

/** The five arcana's battlefield spells: one shape each, its look, its bite. */
export const FIELD_SPELLS = {
  aether:  { name: 'a lance of light',     shape: 'line',  ink: '#bfe9ff', glyph: '|', frac: 0.022, reach: 9,  cost: 4 },
  ember:   { name: 'a fire burst',         shape: 'burst', ink: '#ff7a2a', glyph: '*', frac: 0.026, reach: 8,  cost: 5 },
  rime:    { name: 'a ring of frost',      shape: 'ring',  ink: '#9fd8ff', glyph: '*', frac: 0.014, reach: 7,  cost: 4, slows: 2.5 },
  umbra:   { name: 'a curtain of shadow',  shape: 'cloud', ink: '#a97bd8', glyph: '~', frac: 0.018, reach: 8,  cost: 4 },
  verdure: { name: 'a snare of thorns',    shape: 'ring',  ink: '#7ee787', glyph: '%', frac: 0.012, reach: 7,  cost: 3, slows: 3.5 },
};

/** A wing's power: refills with time, spent by its casts. */
export const POWER_MAX = 12;
export const POWER_RATE = 1.4;   // per second of the field

/** Does this wing cast? Its figure is brainy, carries a device, or wears the magus's mark. */
export function isCasterFig(fig) {
  if (!fig) return false;
  return !!(fig.brainy || fig.device || (fig.brandish && fig.brandish.device) || /mag|witch|wizard|seer|chirurg|hedge|priest|bard/i.test(String(fig.job || fig.name || '')));
}

/** The arcana a casting wing works in: its own, its device's, else the field's. */
export function arcanaOf(fig, fieldArcana) {
  const a = (fig && (fig.arcana || (fig.device && fig.device.arcana) || (fig.shot && fig.shot.arcana))) || fieldArcana || 'aether';
  return FIELD_SPELLS[a] ? a : 'aether';
}

export function selfCheck() {
  const problems = [];
  const floor = () => true;
  const wand = { name: 'wand', device: 'wand', charges: 5, effect: { kind: 'bolt', dmg: [6, 8], range: 6 } };
  const staff = { name: 'staff', device: 'staff', charges: 5, effect: { kind: 'nova', dmg: [5, 7], radius: 2 } };
  const mend = { name: 'mend', device: 'wand', charges: 5, effect: { kind: 'mend', heal: [5, 9] } };
  const rider = { x: 10, y: 10, spellPow: 0 };
  if (chooseShot(rider, [{ x: 12, y: 13, hp: 9, atk: 2 }], floor, null, [wand], 100)) problems.push('a bolt fired at a foe off every line');
  const s = chooseShot(rider, [{ x: 13, y: 10, hp: 9, atk: 2 }], floor, null, [wand], 100);
  if (!s || s.dx !== 1 || s.dy !== 0) problems.push('a bolt missed a foe straight east');
  if (chooseShot(rider, [{ x: 13, y: 10, hp: 9 }], (x) => x < 12, null, [wand], 100)) problems.push('a bolt fired through a wall');
  const k = chooseShot(rider, [{ x: 13, y: 10, hp: 30, atk: 5 }, { x: 10, y: 13, hp: 4, atk: 1 }], floor, null, [wand], 100);
  if (!k || k.target.hp !== 4) problems.push('the bolt did not prefer the foe it would kill');
  if (chooseShot(rider, [{ x: 11, y: 11, hp: 9 }], floor, null, [staff], 30)) problems.push('a cautious burst fired at one foe');
  if (!chooseShot(rider, [{ x: 11, y: 11, hp: 9 }, { x: 9, y: 10, hp: 9 }], floor, null, [staff], 30)) problems.push('a burst did not fire at two foes in reach');
  if (chooseShot(rider, [{ x: 13, y: 10, hp: 9 }], floor, null, [mend], 100)) problems.push('autofire used a mend');
  if (chooseShot(rider, [{ x: 13, y: 10, hp: 9, benign: true }], floor, null, [wand], 100)) problems.push('autofire shot a benign thing');
  if (chooseShot(rider, [{ x: 13, y: 10, hp: 9 }], floor, () => false, [wand], 100)) problems.push('autofire shot a foe it could not see');
  const low = { ...wand, charges: 1 };
  if (chooseShot(rider, [{ x: 13, y: 10, hp: 9 }], floor, null, [low], 10)) problems.push('a cautious rider spent the last charge');
  if (!chooseShot(rider, [{ x: 13, y: 10, hp: 9 }], floor, null, [low], 100)) problems.push('an eager rider kept the last charge');
  if (!(everyTurns(0) === 5 && everyTurns(100) === 1)) problems.push('the cadence is not 5 .. 1');
  const rod = { name: 'rod', device: 'rod', cold: 0, cool: 4, effect: { kind: 'bolt', dmg: [8, 10], range: 8 } };
  if (!chooseShot(rider, [{ x: 13, y: 10, hp: 9 }], floor, null, [rod], 0)) problems.push('a ready rod was held back by a reserve it does not have');
  if (chooseShot(rider, [{ x: 13, y: 10, hp: 9 }], floor, null, [{ ...rod, cold: 2 }], 100)) problems.push('a cold rod fired');
  for (const [a, sp] of Object.entries(FIELD_SPELLS)) {
    if (!sp.shape || !sp.ink || !(sp.frac > 0) || !(sp.cost > 0)) problems.push(`the ${a} field spell is incomplete`);
  }
  if (!isCasterFig({ job: 'Magus' }) || isCasterFig({ job: 'foot' })) problems.push('the caster test is wrong');
  if (arcanaOf({}, 'ember') !== 'ember' || arcanaOf({ arcana: 'rime' }, 'ember') !== 'rime' || arcanaOf({}, 'nonsense') !== 'aether') problems.push('the arcana pick is wrong');
  return problems;
}
