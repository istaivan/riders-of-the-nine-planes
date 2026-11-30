// V1131_THOROUGHFARES — two optional roads within the roads; never a tenth stanchion.
export const ASSETS = {
  reach: { floor: 'reach-way.tld', wall: 'reach-void.doi', sound: 'reach-air.doa' },
  march: { floor: 'march-road.qoi', wall: 'march-mist.qoi', sound: 'march-wheel.gld' },
};
export const ROOT = 'polyasset/thoroughfares/';
export function definition(kind) {
  const reach = kind === 'reach';
  if (!ASSETS[kind]) return null;
  return {
    id: kind, name: reach ? 'Interplanar Reach · the Surveyor’s Skyway' : 'Interplanar March · the Hollow Mile',
    arcana: reach ? 'aether' : 'umbra', family: kind, home: false,
    floor: reach ? '#519ca3' : '#927357', wall: reach ? '#273957' : '#51416e',
    accent: reach ? '#9ce8ee' : '#efb96c', tint: reach ? '#061623' : '#160f21',
    floorGlyphs: reach ? ['·', '─', '·', '+', '·'] : ['.', ':', ',', '·', '·'],
    wallGlyphs: reach ? [' ', ' ', '·', ' ', ' '] : [' ', '~', ' ', ' ', ' '],
    enemies: reach ? ['nodewisp', 'clerkwraith', 'brigand'] : ['gloamstalker', 'wolf', 'brigand'],
    density: 0.7, floorTile: ROOT + ASSETS[kind].floor.replace(/\.\w+$/, '.png'),
    wallTile: ROOT + ASSETS[kind].wall.replace(/\.\w+$/, '.png'),
    weather: { id: reach ? 'sky-script' : 'road-mist', name: reach ? 'drifting coordinates' : 'lantern mist',
      glyph: reach ? '·' : '~', color: reach ? '#9ce8ee' : '#c09be0', rate: 0.08 },
    feeling: reach ? 'Brass measures the distance between stars. The bridges answer in clear tones.'
      : 'Wheels turn somewhere beyond the lanterns. The road remembers their weight.',
  };
}

// Local RNG: these maps do not perturb the campaign's random stream.
export function generate(kind, seed, w = 128, h = 88) {
  // V1131_FINE_LAYOUT — keyed rooms, loops, courts and irregular side passages.
  let s = seed >>> 0;
  const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const range = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const tiles = Array.from({ length: h }, () => Array(w).fill(1));
  const decor = Array.from({ length: h }, () => Array.from({ length: w }, () => range(0, 4)));
  const carve = (x, y, r = 0) => {
    for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++)
      if (xx > 1 && yy > 1 && xx < w - 2 && yy < h - 2) tiles[yy][xx] = 0;
  };
  const rooms = [], landmarks = [], links = [];
  // Fifteen independently jittered chambers: the coarse graph is a reliable
  // route, but no chamber inherits a fixed footprint from a broad road grid.
  for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
    const x = 13 + col * 25 + range(-4, 4), y = 15 + row * 27 + range(-5, 5);
    const rx = range(4, 9), ry = range(3, 7), form = range(0, 5);
    const room = { x, y, rx, ry, form }; rooms.push(room);
    for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
      const nx = Math.abs(dx) / rx, ny = Math.abs(dy) / ry;
      const inside = form === 0 ? nx * nx + ny * ny <= 1.05       // rotunda
        : form === 1 ? Math.abs(dx) <= 2 || Math.abs(dy) <= 2     // cruciform
        : form === 2 ? nx + ny <= 1.25                          // bevelled hall
        : form === 3 ? !(Math.abs(dx) > rx - 2 && Math.abs(dy) > ry - 2) // cut corners
        : true;                                                // halls and pillared courts
      if (inside) carve(x + dx, y + dy);
    }
    if (form >= 4) for (const dx of [-rx + 2, rx - 2]) for (const dy of [-ry + 2, ry - 2])
      if (Math.abs(dx) > 1 && Math.abs(dy) > 1) tiles[y + dy][x + dx] = 1;
    carve(x, y, 2); // Every room's centre and arrival have riding space.
    landmarks.push({ x, y: y - ry - 2 });
  }
  function passage(a, b, radius = 1) {
    let x = a.x, y = a.y;
    const horizontalFirst = rand() < .5;
    const bend = kind === 'march' ? range(-3, 3) : 0;
    const walk = (tx, ty) => {
      while (x !== tx || y !== ty) {
        if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y);
        carve(x, y, radius);
      }
    };
    carve(x, y, radius);
    if (horizontalFirst) { walk(Math.round((a.x + b.x) / 2), a.y + bend); walk(x, b.y); }
    else { walk(a.x, Math.round((a.y + b.y) / 2)); walk(b.x + bend, y); }
    walk(b.x, b.y);
    if (rooms.includes(b)) links.push([rooms.indexOf(a), rooms.indexOf(b)]); // V1131_LINKS_TRUE: alcoves are not chambers
  }
  // A randomized spanning tree makes every chamber reachable. Extra edges
  // create alternate circuits; wide galleries are a minority among passages.
  const reached = new Set([0]);
  while (reached.size < rooms.length) {
    const edges = [];
    for (const a of reached) for (const b of [a - 5, a + 5, a % 5 ? a - 1 : -1, a % 5 < 4 ? a + 1 : -1])
      if (b >= 0 && b < rooms.length && !reached.has(b)) edges.push([a, b]);
    const [a, b] = edges[range(0, edges.length - 1)];
    passage(rooms[a], rooms[b], rand() < .18 ? 2 : 1); reached.add(b);
  }
  for (let a = 0; a < rooms.length; a++) for (const b of [a + 5, a % 5 < 4 ? a + 1 : -1]) {
    if (b < 0 || b >= rooms.length || rand() > .35 || links.some(e => e.includes(a) && e.includes(b))) continue;
    passage(rooms[a], rooms[b], 1);
  }
  // Small keyed side rooms, doglegs and alcoves reward leaving the main path.
  for (const room of rooms) {
    const side = rand() < .5 ? -1 : 1;
    const alcove = { x: Math.max(5, Math.min(w - 6, room.x + side * range(9, 13))),
      y: Math.max(5, Math.min(h - 6, room.y + range(-10, 10))) };
    carve(alcove.x, alcove.y, range(1, 3));
    passage(room, alcove, rand() < .35 ? 0 : 1);
  }
  const floors = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!tiles[y][x]) floors.push([x, y]);
  return { tiles, decor, floors, w, h, shape: null, vault: null, inscription: null,
    secret: Array.from({ length: h }, () => Array(w).fill(false)),
    secretCells: [], lith: Array.from({ length: h }, () => Array(w).fill(null)), seams: [],
    arrival: [rooms[0].x, rooms[0].y], destination: [rooms[14].x, rooms[14].y],
    landmarks, chambers: rooms, passages: links,
  };
}


// Only sites reached by a normal ground mount qualify. Seeded terrain and BFS
// order give stable positions; old saves receive the two missing entrances once.
export function stampSites(m, passable) {
  if (!m || m.country || !m.objects) return [];
  const seen = new Set([`${m.x},${m.y}`]), q = [[m.x, m.y, 0]], sites = [];
  for (let i = 0; i < q.length; i++) {
    const [x, y, d] = q[i];
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const xx = x + dx, yy = y + dy, key = `${xx},${yy}`;
      if (seen.has(key) || xx < 1 || yy < 1 || xx >= m.w - 1 || yy >= m.h - 1 || !passable(xx, yy)) continue;
      seen.add(key); q.push([xx, yy, d + 1]);
    }
  }
  for (const [kind, target] of [['reachDelve', 8], ['marchDelve', 14]]) {
    if (m.objects.some(o => o.kind === kind)) continue;
    const free = q.filter(([x, y, d]) => d >= 3 && !m.objects.some(o => o.x === x && o.y === y));
    free.sort((a, b) => Math.abs(a[2] - target) - Math.abs(b[2] - target));
    const p = free[0]; if (!p) continue;
    const site = { kind, x: p[0], y: p[1] };
    m.objects.push(site); sites.push(site);
    // The gate is signposted from arrival, not hidden behind unexplored fog.
    if (m.seen && m.seen[site.y]) m.seen[site.y][site.x] = true;
  }
  return sites;
}

const stills = new Map();
export function warm(kind) {
  const a = ASSETS[kind]; if (!a || typeof window === 'undefined') return;
  for (const file of [a.floor, a.wall]) {
    if (stills.has(file)) continue;
    const entry = { canvas: null, twin: null, from: 'pending' }; stills.set(file, entry);
    if (typeof Image !== 'undefined') {
      entry.twin = new Image(); entry.twin.src = ROOT + file.replace(/\.\w+$/, '.png');
    }
    if (window.polyasset && window.polyasset.still) {
      Promise.resolve(window.polyasset.still(ROOT + file)).then(r => {
        if (r && r.ok && r.canvas) { entry.canvas = r.canvas; entry.from = r.from; }
        else entry.from = 'twin';
      }).catch(() => { entry.from = 'twin'; });
    } else entry.from = 'twin';
  }
}
export function assetStatus() {
  return [...stills].map(([file, e]) => ({ file, from: e.from, ready: !!e.canvas || !!(e.twin && e.twin.naturalWidth) }));
}
function picture(file) {
  const e = stills.get(file);
  return e && (e.canvas || (e.twin && e.twin.complete && e.twin.naturalWidth ? e.twin : null));
}
export function drawCell(ctx, kind, world, x, y, px, py, cell, time) {
  const a = ASSETS[kind]; if (!a) return;
  const wall = world.tiles[y][x] === 1, reach = kind === 'reach';
  const img = picture(wall ? a.wall : a.floor);
  ctx.fillStyle = wall ? (reach ? '#050d20' : '#130f22') : (reach ? '#12323e' : '#3a2a26');
  ctx.fillRect(px, py, cell + 1, cell + 1);
  if (img) {
    const n = img.width / 8, drift = wall ? Math.floor(time * (reach ? 0.13 : 0.32)) : 0;
    ctx.globalAlpha = wall ? (reach ? 0.48 : 0.13) : 0.34; // V1131_VISUAL_REVIEW
    ctx.drawImage(img, ((x + drift) % 8) * n, (y % 8) * n, n, n, px, py, cell + 1, cell + 1);
  }
  if (!wall) {
    ctx.strokeStyle = reach ? '#7edbdf' : '#d79e60'; ctx.lineWidth = reach ? 1 : 2;
    ctx.globalAlpha = reach ? 0.50 : 0.32;
    ctx.beginPath();
    if (world.tiles[y - 1]?.[x]) { ctx.moveTo(px, py + 2); ctx.lineTo(px + cell, py + 2); }
    if (world.tiles[y + 1]?.[x]) { ctx.moveTo(px, py + cell - 2); ctx.lineTo(px + cell, py + cell - 2); }
    if (world.tiles[y]?.[x - 1]) { ctx.moveTo(px + 2, py); ctx.lineTo(px + 2, py + cell); }
    if (world.tiles[y]?.[x + 1]) { ctx.moveTo(px + cell - 2, py); ctx.lineTo(px + cell - 2, py + cell); }
    ctx.stroke();
    if (reach && x % 8 === 0 && y % 4 === 0) {
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 1.5 + x);
      ctx.strokeRect(px + cell * .25, py + cell * .25, cell * .5, cell * .5);
    }
  }
  ctx.globalAlpha = 1;
}
export function drawLandmarks(ctx, kind, world, toPx, cell, time) {
  const reach = kind === 'reach';
  ctx.save();
  for (const p of world.landmarks || []) {
    const [x, y] = toPx(p.x, p.y), pulse = 0.6 + 0.2 * Math.sin(time * 1.3 + p.x);
    ctx.strokeStyle = reach ? '#9ce8ee' : '#e8b676'; ctx.fillStyle = reach ? '#b4f7f6' : '#efb96c';
    ctx.globalAlpha = pulse; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + cell); ctx.lineTo(x, y - cell); ctx.stroke();
    if (reach) {
      ctx.beginPath(); ctx.ellipse(x, y - cell, cell * .8, cell * .32, time * .08, 0, Math.PI * 2); ctx.stroke();
      ctx.fillRect(x - 2, y - cell - 2, 4, 4);
    } else {
      ctx.fillRect(x - 4, y - cell, 8, 10);
      ctx.globalAlpha = .10; ctx.beginPath(); ctx.arc(x, y - cell, cell * 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = .65; ctx.beginPath(); ctx.moveTo(x - cell, y + cell); ctx.lineTo(x, y + cell * .35); ctx.lineTo(x + cell, y + cell); ctx.stroke();
    }
  }
  ctx.restore();
}
export function selfCheck() {
  const errors = [];
  for (const kind of ['reach', 'march']) for (const seed of [1, 42, 1131]) {
    const w = generate(kind, seed), q = [w.arrival], seen = new Set([w.arrival.join(',')]);
    for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, y] = [q[i][0] + dx, q[i][1] + dy], k = `${x},${y}`;
      if (w.tiles[y]?.[x] !== 0 || seen.has(k)) continue;
      seen.add(k); q.push([x, y]);
    }
    if (seen.size !== w.floors.length || !seen.has(w.destination.join(','))) errors.push(`${kind}: disconnected road ${seed}`);
    if (w.tiles[0].includes(0) || w.tiles[w.h - 1].includes(0)) errors.push(`${kind}: unsealed border`);
  }
  return errors;
}
