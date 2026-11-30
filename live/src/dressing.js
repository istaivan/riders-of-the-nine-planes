// ============================================================================
// DRESSING — the furniture of a plane.
//
// v3.38. The roadmap has carried "18 props, 18 VFX, 16 items and 9 liquid
// tiles are generated but not yet placed" since v0.80, and it undersold the
// backlog: there are THIRTY-SIX generated props in `assets/gen/`, named with
// real care and matched to the planes by hand — `prop-kiln-mouth`,
// `prop-counting-desk`, `prop-drowned-mast`, `prop-null-stone` — and not one
// of them had ever been drawn. The planes were floor, wall, foe and portal.
//
// ── WHAT THIS IS NOT ──────────────────────────────────────────────────────
// Dressing is PURELY VISUAL. It does not block, it is not an entity, it has no
// hitpoints and it never appears in `entityAt`. A rider at speed four must be
// able to charge through a mushroom ring without the game inventing a reason
// not to. The moment a prop can stop a charge it stops being scenery and
// becomes a mechanic, and this game already has enough of those.
//
// ── WHY IT IS A POLYASSET SWEEP ───────────────────────────────────────────
// Every path here is `assets/gen/...`, and `Game.getImg` routes that prefix
// through the polyasset **Sprite Ledger** (`polyasset/gen/sprites.sld`) before
// it touches a loose PNG. So the moment the ledger lands, the entire look of
// the world is being decoded out of an .sld — which is the difference between
// polyasset carrying a splash-page thumbnail and polyasset carrying the game's
// appearance. If the ledger is late, `getImg` falls back to the PNG and the
// planes look identical; if the art is missing entirely, nothing draws and
// nothing throws.
//
// ── THE ONE RULE OF PLACEMENT ─────────────────────────────────────────────
// Never near the arrival point. The first thing a player sees on a new plane
// should be the plane, not a pile of furniture — and a prop under the portal
// or the rider is a prop that reads as interactive when it is not.
// ============================================================================

/**
 * What stands about on each family of plane.
 *
 * Read off the generated art rather than invented: these are the names the art
 * pipeline already produced, which is why they fit so exactly. `common` is the
 * neutral furniture that suits anywhere.
 */
export const DRESSING = {
  common: ['prop-cairn', 'prop-waystone', 'prop-standing-stone',
           'prop-hitching-post', 'prop-broken-lance', 'prop-watchfire'],
  material: ['prop-feed-trough', 'prop-waystone', 'prop-toll-gate'],
  fire: ['prop-lava-vent', 'prop-slag-heap', 'prop-ash-cairn', 'prop-watchfire',
         'prop-brazier'],
  frost: ['prop-ice-spire', 'prop-salt-pillar', 'prop-cairn'],
  shadow: ['prop-gibbet', 'prop-bone-pile', 'prop-null-stone', 'prop-dead-tree'],
  verdant: ['prop-mushroom-ring', 'prop-spore-bloom', 'prop-crawler-nest',
            'prop-dead-tree'],
  caverns: ['prop-crawler-nest', 'prop-bone-pile', 'prop-standing-stone',
            'prop-crystal-cluster'],
  bureau: ['prop-counting-desk', 'prop-filing-stack', 'prop-ledger-stack'],
  nodes: ['prop-node-obelisk', 'prop-null-stone', 'prop-crystal-cluster',
          'prop-rune-shrine'],
  seal: ['prop-seal-stanchion', 'prop-chain-anchor', 'prop-standing-stone',
         'prop-rune-shrine'],
  gilded: ['prop-gilded-arch', 'prop-toll-gate', 'prop-counting-desk',
           'prop-brazier'],
  salt: ['prop-drowned-mast', 'prop-coral-snag', 'prop-tide-marker', 'prop-salt-pillar'],
  cog: ['prop-flywheel', 'prop-pipe-stack', 'prop-boiler', 'prop-governor-arm'],
  kiln: ['prop-kiln-mouth', 'prop-cooling-rack', 'prop-slag-heap', 'prop-boiler'],
  void: ['prop-null-stone', 'prop-node-obelisk', 'prop-rune-shrine'],
  under: ['prop-chain-anchor', 'prop-chain-anchor2', 'prop-gibbet', 'prop-bone-pile'],
};

/** A handful of props read as LANDMARKS: bigger, and worth walking to. */
const LANDMARKS = new Set([
  'prop-seal-stanchion', 'prop-gilded-arch', 'prop-kiln-mouth',
  'prop-node-obelisk', 'prop-drowned-mast', 'prop-boiler', 'prop-toll-gate',
  // v6.52 — the four portrait-webp props (brazier, crystal-cluster, dead-tree,
  // rune-shrine) sat in assets/ since the polyasset pass and were never placed.
  // They are the biggest art in the dressing layer; they stand as landmarks.
  'prop-brazier', 'prop-crystal-cluster', 'prop-dead-tree', 'prop-rune-shrine',
]);

/**
 * v6.52 — THE PORTRAIT PROPS. Four generated props shipped as large RGBA
 * webps in assets/ (the polyasset pass made them as ILLUSTRATIONS, not 80px
 * tiles), and `dressPlane` never knew their names, so they sat unreferenced
 * while every plane wore only the 80px PNG set. Now they resolve here — the
 * same getImg/drawContain path the portal art uses — and stand on the planes
 * they were named for.
 */
export const PORTRAIT_PROPS = new Set([
  'prop-brazier', 'prop-crystal-cluster', 'prop-dead-tree', 'prop-rune-shrine',
]);

/** Which list a plane draws from. Family first, then id, then the common set. */
export function paletteFor(planeDef) {
  if (!planeDef) return DRESSING.common;
  const byFamily = DRESSING[planeDef.family];
  const byId = DRESSING[planeDef.id];
  const own = byFamily || byId || [];
  // Always leaven with the common furniture so no plane is all one note.
  return own.length ? own.concat(DRESSING.common.slice(0, 3)) : DRESSING.common;
}

export function artPath(name) {
  if (PORTRAIT_PROPS.has(name)) return `assets/${name}.webp`;
  return `assets/gen/${name}.png`;
}

/**
 * Scatter furniture across a plane.
 *
 * @param {() => number} rng    seeded uniform
 * @param {object} planeDef
 * @param {Array} floors        [x, y] pairs the generator says are open
 * @param {Array} avoid         the arrival point
 * @param {number} depth
 * @param {(x, y) => boolean} clear  optional: is this cell free of everything else
 */
export function dressPlane(rng, planeDef, floors, avoid, depth, clear) {
  const out = [];
  if (!floors || !floors.length) return out;
  const palette = paletteFor(planeDef);
  if (!palette.length) return out;

  // Enough to furnish, never enough to clutter. A plane is 128x88 and this is
  // a dozen things: the eye should find them, not wade through them.
  const n = 8 + Math.floor(rng() * 7) + Math.min(4, depth | 0);
  const taken = new Set();

  for (let i = 0; i < n; i++) {
    let spot = null;
    for (let t = 0; t < 24; t++) {
      const c = floors[Math.floor(rng() * floors.length)];
      if (!c) continue;
      const key = `${c[0]},${c[1]}`;
      if (taken.has(key)) continue;
      // Never near the arrival. See the header: the first thing a player sees
      // on a plane should be the plane.
      if (avoid && Math.abs(c[0] - avoid[0]) + Math.abs(c[1] - avoid[1]) < 10) continue;
      if (typeof clear === 'function' && !clear(c[0], c[1])) continue;
      spot = c;
      taken.add(key);
      break;
    }
    if (!spot) continue;

    const name = palette[Math.floor(rng() * palette.length)];
    const landmark = LANDMARKS.has(name);
    out.push({
      x: spot[0],
      y: spot[1],
      name,
      art: artPath(name),
      // Landmarks stand a head above the rest; everything else varies a little
      // so a row of cairns does not read as a row of stamps.
      scale: landmark ? 1.7 + rng() * 0.3 : 1.0 + rng() * 0.35,
      alpha: landmark ? 0.92 : 0.62 + rng() * 0.2,
      // A slow individual sway, so the layer is not a static decal.
      phase: rng() * 6.283,
      landmark,
    });
  }
  return out;
}

/** Every art path the dressing layer can ever ask for — for a warm-up pass. */
export function allDressingArt() {
  const seen = new Set();
  for (const list of Object.values(DRESSING)) {
    for (const n of list) seen.add(artPath(n));
  }
  return Array.from(seen);
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const floors = [];
  for (let x = 0; x < 40; x++) for (let y = 0; y < 40; y++) floors.push([x, y]);
  let seed = 7;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const plane = { id: 'kiln_fires', family: 'kiln', arcana: 'umbra' };
  const props = dressPlane(rng, plane, floors, [0, 0], 3, null);
  if (!props.length) problems.push('a plane was left completely undressed');
  if (props.length > 30) problems.push(`${props.length} props is clutter, not furniture`);

  // Nothing may stand on the arrival point, or near it.
  for (const p of props) {
    if (Math.abs(p.x - 0) + Math.abs(p.y - 0) < 10) {
      problems.push('a prop was placed on the rider\'s doorstep');
      break;
    }
  }
  // No two props share a cell.
  const cells = new Set(props.map((p) => `${p.x},${p.y}`));
  if (cells.size !== props.length) problems.push('two props were stacked in one cell');

  // A kiln plane must be furnished as a kiln, not generically.
  const names = new Set(props.map((p) => p.name));
  const kiln = DRESSING.kiln.some((n) => names.has(n));
  if (!kiln) problems.push('a kiln plane drew nothing from the kiln palette');

  // Every name in every palette must resolve to a real asset path — the
  // 80px PNG set through the sprite ledger, the four portrait webps direct.
  for (const [family, list] of Object.entries(DRESSING)) {
    for (const n of list) {
      if (!/^prop-[a-z0-9-]+$/.test(n)) problems.push(`${family}: "${n}" is not a prop name`);
      const p = artPath(n);
      if (PORTRAIT_PROPS.has(n)) {
        if (!p.startsWith('assets/') || !p.endsWith('.webp')) {
          problems.push(`${family}: "${n}" does not resolve to its portrait webp`);
        }
      } else if (!p.startsWith('assets/gen/')) {
        problems.push(`${family}: "${n}" does not route through the sprite ledger`);
      }
    }
  }
  // The portrait props are all actually placed somewhere, or they are dead.
  const allNames = new Set(Object.values(DRESSING).flat());
  for (const n of PORTRAIT_PROPS) {
    if (!allNames.has(n)) problems.push(`portrait prop ${n} is in no palette`);
  }

  // The `clear` veto must be honoured, or props will sit under the furniture
  // that actually matters.
  const vetoed = dressPlane(rng, plane, floors, [0, 0], 3, () => false);
  if (vetoed.length) problems.push('the clear() veto was ignored');

  // An unknown plane still gets dressed, from the common set.
  const odd = dressPlane(rng, { id: 'nowhere' }, floors, [0, 0], 1, null);
  if (!odd.length) problems.push('an unfamiliar plane was left bare');

  if (!allDressingArt().length) problems.push('the warm-up list is empty');
  return problems;
}
