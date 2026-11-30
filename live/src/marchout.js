// ============================================================================
// THE MARCH-OUT — v12.02 (V1202_MARCH_OUT).
//
// A decided field stays on the map it opened on. The column changes maps only
// by walking through a door the ride already has, and only for a reason the
// picture itself shows. One function, both directions. The men are the field's
// own figurines (fieldfigure.js).
//
//   mouth      — they won, the foe is gone, and the door they stood on is empty.
//                The column walks through it. Nothing runs ahead of them.
//   pursuit    — they won, and the foe still has men. Those men are ahead of
//                the van, breaking for the door. The files follow.
//   withdrawal — they lost, and the door leads back the way they came. Their
//                files go through. A standard stays on the ground they gave up.
//                A draw is not a loss, and a loss with no road back stays.
//   shelter    — they won, the foe is gone, they are outlawed, and a steading
//                stands on the field. That house is on the far side of the door,
//                and the column makes for it. The trail falls a step on arrival.
//                The ride is not skipped. If the foe is still running, the
//                pursuit is the picture, and the house waits.
//
// play + a stair  → the March.   march + the way down (Ω) → the plane.
// A door that does not change maps is not this film.
// ============================================================================

import { drawFieldFigure } from './fieldfigure.js';

export const MARK = 'V1202_MARCH_OUT';

export const CAUSE = {
  MOUTH: 'mouth',
  PURSUIT: 'pursuit',
  WITHDRAWAL: 'withdrawal',
  SHELTER: 'shelter',
};

const GROUND_INK = { play: '#141018', march: '#1a2614' };
const GROUND_LIP = { play: '#3a3048', march: '#6a8a48' };

function wingOf(w) {
  const men = w.men | 0;
  if (men <= 0) return null;
  return {
    name: String(w.name || w.job || 'the file'),
    job: String(w.job || w.name || ''),
    kind: w.kind | 0,
    men,
    glyph: w.glyph || '#',
    color: w.color || w.field || '#8a3a2a',
    field: w.field || '#8a3a2a',
    charge: w.charge || '#e8c268',
    ranged: !!(w.ranged || w.weapon === 'bow'),
    naphtha: !!(w.naphtha || w.weapon === 'naphtha'),
    shot: w.shot || null,
    brandish: w.brandish || null,
    arms: w.arms || null,
    levyGear: w.levyGear || null,
  };
}

function say(cause, door, facts) {
  const name = (door && door.name) || 'the door';
  if (cause === CAUSE.PURSUIT) return `They break for ${name}. Your files follow them through.`;
  if (cause === CAUSE.WITHDRAWAL) return `Your files fall back through ${name}, the way they came.`;
  if (cause === CAUSE.SHELTER) {
    const house = (facts.steading && facts.steading.name) || 'a steading';
    return `The column makes for ${house}, and takes ${name} to reach it.`;
  }
  return `The ${name.replace(/^the /, '')} is yours. The column goes through it.`;
}

/**
 * facts: { origin, won, lost, door, foeMen, outlawed, steading, cameFrom, wings, rider }
 * Returns the frozen film, or null when the ride stays.
 */
export function decide(facts) {
  const f = facts || {};
  const origin = f.origin === 'march' ? 'march' : (f.origin === 'play' ? 'play' : null);
  const door = f.door;
  if (!origin || !door || (door.to !== 'play' && door.to !== 'march') || door.to === origin) return null;
  const wings = (Array.isArray(f.wings) ? f.wings : []).map(wingOf).filter(Boolean);
  if (!wings.length) return null;
  const dest = door.to;
  const foeMen = f.foeMen | 0;
  let cause = null;
  if (f.lost && f.cameFrom === dest) cause = CAUSE.WITHDRAWAL;
  else if (f.won && foeMen > 0) cause = CAUSE.PURSUIT;
  else if (f.won && f.outlawed && f.steading && f.steading.name) cause = CAUSE.SHELTER;
  else if (f.won) cause = CAUSE.MOUTH;
  if (!cause) return null;
  const rider = f.rider && (f.rider.glyph || f.rider.name) ? {
    name: String(f.rider.name || 'you'),
    glyph: f.rider.glyph || '@',
    mount: f.rider.mount || null,
    arms: f.rider.arms || null,
    color: f.rider.color || '#e8c268',
    job: 'you',
  } : null;
  return {
    cause,
    origin,
    dest,
    door: { to: dest, name: String(door.name || 'the door'), id: door.id || null },
    steading: cause === CAUSE.SHELTER ? { name: String(f.steading.name), id: f.steading.id || null } : null,
    foeMen: cause === CAUSE.PURSUIT ? foeMen : 0,
    wings,
    rider,
    line: say(cause, door, f),
    t: 0,
  };
}

/** How many marks a wing draws. The larger file stays the larger file. */
export function fileCount(men, maxMen) {
  return Math.max(1, Math.min(8, Math.round(8 * (men | 0) / Math.max(1, maxMen | 0))));
}

/** Where each file stands at time t in 0..1. The van is index 0. */
export function frameAt(film, t) {
  const u = Math.max(0, Math.min(1, Number(t) || 0));
  const list = (film && film.wings) || [];
  const n = list.length;
  const span = 0.34;
  const wings = list.map((w, i) => {
    const rank = n <= 1 ? 0 : i / (n - 1);
    const x = Math.max(0.02, Math.min(0.98, 0.06 + u * 0.88 - rank * span));
    return Object.assign({}, w, { x, ground: x > 0.48 ? film.dest : film.origin });
  });
  let foe = null;
  if (film && film.cause === CAUSE.PURSUIT && (film.foeMen | 0) > 0 && wings.length) {
    const x = Math.max(0.02, Math.min(0.98, wings[0].x + 0.10));
    foe = { men: film.foeMen | 0, x, ground: x > 0.48 ? film.dest : film.origin, ahead: x > wings[0].x };
  }
  const van = wings[0] || null;
  const rider = film && film.rider && van ? Object.assign({}, film.rider, { x: van.x, ground: van.ground }) : null;
  const held = film && film.cause === CAUSE.WITHDRAWAL
    ? { x: 0.08, ground: film.origin }
    : null;
  const house = film && film.cause === CAUSE.SHELTER && film.steading
    ? { x: 0.78, ground: film.dest, name: film.steading.name }
    : null;
  const onOrigin = wings.some((w) => w.ground === film.origin);
  const onDest = wings.some((w) => w.ground === film.dest);
  return {
    t: u,
    cause: film.cause,
    origin: film.origin,
    dest: film.dest,
    door: film.door && film.door.name,
    line: film.line,
    wings,
    foe,
    rider,
    held,
    house,
    both: onOrigin && onDest,
    arrived: u >= 1 && wings.length > 0 && wings.every((w) => w.ground === film.dest),
  };
}

function unitOf(w, name) {
  return {
    name: name || w.name,
    job: w.job || w.name || '',
    kind: w.kind,
    men: w.men | 0,
    glyph: w.glyph || '#',
    color: w.color || w.field || '#8a3a2a',
    primary: w.field,
    secondary: w.charge,
    ranged: !!w.ranged,
    naphtha: !!w.naphtha,
    shot: w.shot || null,
    brandish: w.brandish || null,
    arms: w.arms || null,
    levyGear: w.levyGear || null,
  };
}

/**
 * Both grounds, the door, and the files. The tally is what a harness asserts:
 * which files were drawn, whether the foe is ahead, whether a standard stays,
 * whether a house stands on the far side.
 */
export function paint(ctx, frame, w, h) {
  const tally = { figures: 0, byName: {}, weapons: [], foe: false, held: false, house: null, rider: false, door: null };
  if (!ctx || !frame) return tally;
  const W = Math.max(32, w | 0), H = Math.max(32, h | 0);
  const seam = Math.round(W * 0.48);
  const size = 16;
  ctx.fillStyle = GROUND_INK[frame.origin] || '#141018';
  ctx.fillRect(0, 0, seam, H);
  ctx.fillStyle = GROUND_INK[frame.dest] || '#1a2614';
  ctx.fillRect(seam, 0, W - seam, H);
  // The ground reads as itself: gallery posts in a cavern, a horizon in the open.
  ctx.fillStyle = frame.origin === 'play' ? '#2a2438' : '#3d5a32';
  if (frame.origin === 'play') {
    for (let i = 0; i < 4; i++) ctx.fillRect(18 + i * 28, H * 0.22, 4, H * 0.46);
  } else {
    ctx.fillRect(8, H * 0.62, seam - 16, 2);
  }
  ctx.fillStyle = frame.dest === 'play' ? '#2a2438' : '#3d5a32';
  if (frame.dest === 'play') {
    for (let i = 0; i < 4; i++) ctx.fillRect(seam + 24 + i * 28, H * 0.22, 4, H * 0.46);
  } else {
    ctx.fillRect(seam + 8, H * 0.62, W - seam - 16, 2);
  }
  // The door, shared by both maps. A gap, two posts, a lintel.
  ctx.fillStyle = GROUND_LIP[frame.origin] || '#3a3048';
  ctx.fillRect(seam - 10, 0, 10, H * 0.28);
  ctx.fillRect(seam - 10, H * 0.72, 10, H * 0.28);
  ctx.fillStyle = GROUND_LIP[frame.dest] || '#6a8a48';
  ctx.fillRect(seam, 0, 10, H * 0.28);
  ctx.fillRect(seam, H * 0.72, 10, H * 0.28);
  ctx.fillStyle = '#c8b998';
  ctx.fillRect(seam - 12, H * 0.26, 24, 4);
  if (frame.door) {
    ctx.fillStyle = '#e8e0cc';
    ctx.font = '10px "Courier New", monospace';
    ctx.fillText(frame.door, seam - 28, H * 0.24);
    tally.door = frame.door;
  }

  const pxOf = (x) => Math.round(x * (W - 24)) + 12;
  const drawMan = (man, x, y, opts) => {
    const drawn = drawFieldFigure(ctx, {
      x, y, size, side: 'left', beat: Math.round((frame.t || 0) * 12) + (opts.i | 0), i: opts.i | 0,
      u: man, unitArms: man.arms, ink: man.color, waver: !!opts.waver, showMen: !!opts.showMen,
    });
    tally.figures += 1;
    if (drawn && drawn.weapon) tally.weapons.push(drawn.weapon);
    return drawn;
  };

  if (frame.held) {
    const hx = pxOf(frame.held.x);
    drawMan(unitOf({ name: 'holds', job: 'the field', glyph: '#', color: '#6a3030', field: '#6a3030', charge: '#c4b4a4', men: 1 }, 'holds'), hx, H * 0.48, { i: 0 });
    ctx.fillStyle = '#c4b4a4';
    ctx.font = '10px "Courier New", monospace';
    ctx.fillText('holds', hx - 12, H * 0.70);
    tally.held = frame.held.ground === frame.origin;
  }
  if (frame.house) {
    const hx = pxOf(frame.house.x);
    const hy = H * 0.40;
    ctx.fillStyle = '#a08860';
    ctx.fillRect(hx - 14, hy, 28, 18);
    ctx.fillStyle = '#6a5030';
    ctx.beginPath();
    ctx.moveTo(hx - 18, hy);
    ctx.lineTo(hx, hy - 12);
    ctx.lineTo(hx + 18, hy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8e0cc';
    ctx.font = '10px "Courier New", monospace';
    ctx.fillText(frame.house.name, hx - 16, hy + 32);
    tally.house = frame.house.ground === frame.dest ? frame.house.name : null;
  }

  const maxMen = frame.wings.reduce((n, man) => Math.max(n, man.men | 0), 1);
  for (let wi = frame.wings.length - 1; wi >= 0; wi--) {
    const man = frame.wings[wi];
    const n = fileCount(man.men, maxMen);
    tally.byName[man.name] = n;
    const cx = pxOf(man.x);
    for (let i = 0; i < n; i++) {
      const y = H * 0.50 - (i - (n - 1) / 2) * (size * 0.42);
      drawMan(unitOf(man), cx, y, { i, showMen: i === 0 });
    }
    ctx.fillStyle = '#e8e0cc';
    ctx.font = '10px "Courier New", monospace';
    ctx.fillText(man.name, cx - 16, H * 0.78);
  }

  if (frame.foe) {
    const fx = pxOf(frame.foe.x);
    const foeMan = unitOf({
      name: 'the broken foe', job: 'the foe', glyph: '#', color: '#6a3030',
      field: '#6a3030', charge: '#c4b4a4', men: frame.foe.men,
    }, 'the broken foe');
    drawMan(foeMan, fx, H * 0.42, { i: 0, waver: true });
    ctx.fillStyle = '#e8c0c0';
    ctx.font = '10px "Courier New", monospace';
    ctx.fillText('the broken foe', fx - 16, H * 0.34);
    tally.foe = !!frame.foe.ahead;
  }

  if (frame.rider) {
    const rx = pxOf(frame.rider.x);
    const ry = H * 0.36;
    if (frame.rider.mount) {
      ctx.fillStyle = '#6a4a32';
      ctx.fillRect(rx - size * 0.55, ry + size * 0.05, size * 1.1, size * 0.28);
      ctx.fillStyle = '#4a3428';
      ctx.fillRect(rx + size * 0.35, ry - size * 0.05, size * 0.16, size * 0.22);
    }
    drawMan(unitOf({
      name: frame.rider.name, job: 'you', glyph: frame.rider.glyph || '@',
      color: frame.rider.color || '#e8c268', field: '#e8c268', charge: '#8a3a2a',
      arms: frame.rider.arms, men: 1,
    }, frame.rider.name), rx, ry - (frame.rider.mount ? size * 0.2 : 0), { i: 0 });
    tally.rider = true;
  }

  ctx.fillStyle = frame.cause === CAUSE.WITHDRAWAL ? '#ffb070' : '#e8c268';
  ctx.font = '12px "Courier New", monospace';
  ctx.fillText(frame.line, 12, H - 16);
  return tally;
}

export function selfCheck() {
  const problems = [];
  const spears = { name: 'your spears', job: 'your spears', kind: 0, men: 400, glyph: '/', field: '#8a3a2a', charge: '#e8c268' };
  const horse = { name: 'your horse', job: 'your horse', kind: 1, men: 80, glyph: 'H', field: '#1a3a6a', charge: '#e8c268' };
  const doorUp = { to: 'march', name: 'the stair up', id: 'stairs-up' };
  const doorDown = { to: 'play', name: 'the way down', id: 'descent' };
  const rider = { name: 'you', glyph: '@', mount: 'the bay' };
  const up = decide({ origin: 'play', won: true, door: doorUp, foeMen: 40, wings: [spears, horse], rider });
  if (!up || up.cause !== CAUSE.PURSUIT || up.dest !== 'march' || !up.rider) problems.push('a won stair with a living foe is a pursuit onto the March, and the rider is in it');
  const chaseBeatsHouse = decide({
    origin: 'play', won: true, door: doorUp, foeMen: 10, outlawed: true,
    steading: { name: 'a watermill' }, wings: [spears],
  });
  if (!chaseBeatsHouse || chaseBeatsHouse.cause !== CAUSE.PURSUIT) problems.push('a living foe is the reason, and the house waits');
  const mouth = decide({ origin: 'play', won: true, door: doorUp, foeMen: 0, wings: [spears] });
  if (!mouth || mouth.cause !== CAUSE.MOUTH || mouth.dest !== 'march') problems.push('a won stair with no foe left is the door itself');
  const back = decide({ origin: 'march', lost: true, door: doorDown, cameFrom: 'play', foeMen: 80, wings: [spears, horse] });
  if (!back || back.cause !== CAUSE.WITHDRAWAL || back.dest !== 'play' || back.foeMen) problems.push('a loss on the March falls back down the way they came');
  const drawStay = decide({ origin: 'march', won: false, lost: false, door: doorDown, cameFrom: 'play', wings: [spears] });
  if (drawStay) problems.push('a draw stays');
  const stayLoss = decide({ origin: 'march', lost: true, door: doorDown, cameFrom: 'march', wings: [spears] });
  if (stayLoss) problems.push('a loss with no road back stays');
  const shed = decide({ origin: 'play', won: true, door: doorUp, foeMen: 0, outlawed: true, steading: { name: 'a watermill' }, wings: [spears] });
  if (!shed || shed.cause !== CAUSE.SHELTER || !/watermill/.test(shed.line)) problems.push('an outlaw at a quiet steading makes for the steading');
  const down = decide({ origin: 'march', won: true, door: doorDown, foeMen: 12, wings: [horse, spears] });
  if (!down || down.dest !== 'play' || down.cause !== CAUSE.PURSUIT) problems.push('a won way down is a pursuit into the plane');
  const same = decide({ origin: 'march', won: true, door: doorUp, foeMen: 4, wings: [spears] });
  if (same) problems.push('a door that stays on the March is not a film');
  const none = decide({ origin: 'play', won: true, door: null, wings: [spears] });
  if (none) problems.push('a victory with no door stays');
  if (fileCount(400, 400) <= fileCount(80, 400)) problems.push('the spears stay the larger file');
  if (!up) return problems;
  const a = frameAt(up, 0), m = frameAt(up, 0.5), z = frameAt(up, 1);
  if (a.wings.some((w) => w.ground !== 'play') || (a.rider && a.rider.ground !== 'play')) problems.push('the start puts every file, and the rider, on the plane');
  if (!m.both) problems.push('the middle has files on both grounds');
  if (!m.foe || !m.foe.ahead) problems.push('a pursuit keeps the foe ahead');
  if (!m.rider || m.rider.x !== m.wings[0].x) problems.push('the rider stays with the van');
  if (!z.arrived || z.wings.some((w) => w.ground !== 'march')) problems.push('the end puts every file on the March');
  const names = (fr) => fr.wings.map((w) => w.name).join(',');
  if (names(a) !== names(m) || names(m) !== names(z)) problems.push('the same files cross');
  const wb = frameAt(back, 0.5);
  if (!wb.held || wb.held.ground !== 'march' || wb.foe) problems.push('a withdrawal leaves a standard on the March and no foe in the van');
  if (frameAt(back, 0).wings.some((w) => w.ground !== 'march')) problems.push('a withdrawal starts on the March');
  if (!frameAt(back, 1).arrived) problems.push('a withdrawal arrives on the plane');
  const hs = frameAt(shed, 0.5);
  if (!hs.house || hs.house.ground !== 'march' || hs.foe) problems.push('a shelter shows the house on the March and nobody running ahead');
  const calls = [];
  const ctx = new Proxy({}, {
    get(_t, k) { return k === 'fillText' ? (s) => { calls.push(String(s)); } : () => {}; },
    set() { return true; },
  });
  const tally = paint(ctx, m, 320, 180);
  if (!calls.includes(m.line) || !calls.includes('your spears') || !calls.includes('the broken foe')) problems.push('the painter draws the files, the foe, and the reason');
  if (!tally.foe || !tally.rider) problems.push('the pursuit tally keeps the foe and the rider');
  if ((tally.byName['your spears'] | 0) <= (tally.byName['your horse'] | 0)) problems.push('the painter gives the spears more marks than the horse');
  if (!tally.weapons.includes('spear')) problems.push('the spears are drawn with the spear');
  const shedTally = paint(ctx, hs, 320, 180);
  if (shedTally.house !== 'a watermill' || shedTally.foe) problems.push('the shelter painter puts the watermill on the far side');
  const backTally = paint(ctx, wb, 320, 180);
  if (!backTally.held || backTally.foe) problems.push('the withdrawal painter keeps the standard and leaves the foe off the road');
  const mouthTally = paint(ctx, frameAt(mouth, 0.5), 320, 180);
  if (mouthTally.foe || mouthTally.held || mouthTally.house) problems.push('the open door has no foe, no standard, and no house');
  return problems;
}
