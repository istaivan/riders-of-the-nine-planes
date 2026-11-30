// ============================================================================
// VAULTS, UNIQUES, ARTIFACTS, PLANE FEELING.
//
// Additive stamps on a generated plane. The numbers come from the polyglot
// bridge (Zig / Rust / C) with JS twins. Nothing here replaces world.js.
// ============================================================================

import { ENEMIES } from './data.js';
import { PG, lore, mix, artifactTier } from './polyglot.js';
import { uniqueTitle, artifactTitle } from './thingnames.js';

export const PREFIXES = [
  'Hollow', 'Ashen', 'Gilded', 'Salt', 'Kiln', 'Hushed', 'Provincial',
  'Outer', 'Nail', 'Brass', 'Verdant', 'Umbral', 'Rime', 'Aetheric',
  'Unridden', 'Ninth', 'Sitting', 'Late', 'Stair', 'Filed',
];
export const SUFFIXES = [
  'Warden', 'Clerk', 'Toll', 'Maw', 'Hound', 'Wright', 'Shade',
  'Mourner', 'Cob', 'Thing', 'Crawler', 'Governor', 'Auditor',
  'Betweener', 'Stanchion', 'Ostler', 'Summons', 'Tithe', 'Drawer',
];
export const AFFIXES = [
  'of the First Charge', 'Called Career', 'the Provincial',
  'of Salt-Provenance', 'Who Loosens Wards', 'of the Outer Writ',
  'the Kiln-Tempered', 'of the Singing Dark', 'Who Keeps Heading',
  'of the Nine\'s Own', 'the Unridden', 'of the Head of the Nail',
  'of the Long Stair', 'Who Files for Company', 'of the Late Stamp',
  'of the Second Drawer',
];

export function feelingOf(seed, depth) {
  return PG.feeling(seed >>> 0, depth | 0) | 0;
}

export function feelingLine(n) {
  if (n >= 80) return 'This plane feels crowded with purpose.';
  if (n >= 55) return 'A vault, or a named thing, is not far.';
  if (n >= 30) return 'The ground is ordinary. That is a kind of omen.';
  return 'Quiet. Too quiet for the Outer Works.';
}

/** Carve a rectangular vault into an existing tile grid. Returns metadata. */
export function stampVault(tiles, floors, seed, depth) {
  const s = seed >>> 0;
  const d = depth | 0;
  if (!PG.hasVault(s, d)) {
    return { vault: null, inscription: null };
  }
  // v5.15 — AND THE ODDS ARE RECORDED WHERE THE ROOM IS MADE.
  //
  // `vault_permille` is the chance-in-a-thousand that a plane at this depth
  // holds a greater room, and it is what `hasVault` is a coin-flip OF. It had
  // never been called from anywhere: the game asked the yes/no and no part of
  // it could say how likely the yes had been. Stamped on the room, so the
  // Atlas and the making-of glass can report an actual number rather than a
  // shrug, and so a depth curve that goes wrong is visible instead of felt.
  const permille = PG.vaultPermille(s, d);
  const h = tiles.length;
  const w = tiles[0] ? tiles[0].length : 0;
  if (w < 16 || h < 12) return { vault: null, inscription: null };

  const vw = Math.max(5, Math.min(PG.vaultW(s, d) | 0, 14));
  const vh = Math.max(4, Math.min(PG.vaultH(s, d) | 0, 12));
  const ox = 3 + mix(s, d, 31) % Math.max(1, w - vw - 6);
  const oy = 3 + mix(s, d, 37) % Math.max(1, h - vh - 6);

  const vaultCells = [];
  for (let y = oy; y < oy + vh && y < h - 1; y++) {
    for (let x = ox; x < ox + vw && x < w - 1; x++) {
      tiles[y][x] = 0;
      floors.push([x, y]);
      vaultCells.push([x, y]);
    }
  }
  // Keep a stone lintel on the rim except one door.
  const door = PG.vaultDoor(s, d) | 0;
  const midX = ox + (vw >> 1);
  const midY = oy + (vh >> 1);
  const doorPos = door === 0 ? [midX, oy]
    : door === 1 ? [midX, oy + vh - 1]
    : door === 2 ? [ox, midY]
    : [ox + vw - 1, midY];
  if (tiles[doorPos[1]]) tiles[doorPos[1]][doorPos[0]] = 0;

  return {
    vault: { x: ox, y: oy, w: vw, h: vh, door: doorPos, cells: vaultCells,
             permille },
    inscription: lore(s, 4),
  };
}

export function uniqueName(seed, plane, baseName) {
  // v10.98 — the forge names the beast and the relic. The old title one time in four.
  const p = PREFIXES[(PG.uniquePrefix(seed, plane) | 0) % PREFIXES.length];
  const s = SUFFIXES[(PG.uniqueSuffix(seed, plane) | 0) % SUFFIXES.length];
  const epithet = lore(seed >>> 0, 1);
  const h = mix(seed >>> 0, plane | 0, 0x1098);
  const title = uniqueTitle(h, `${p} ${s}`);
  const kind = baseName ? ` — ${baseName}` : '';
  return `${title}, ${epithet}${kind}`;
}

export function rollUnique(seed, depth, planeDef, enemies) {
  if (!enemies || !enemies.length) return null;
  const slot = (PG.uniqueSlot(seed >>> 0, depth | 0) | 0) % enemies.length;
  let e = enemies[slot];
  if (!e || e.warden || e.benign) {
    const hostiles = enemies.filter((x) => x && !x.warden && !x.benign);
    if (!hostiles.length) return null;
    e = hostiles[slot % hostiles.length];
  }
  const proto = ENEMIES[e.type] || e;
  e.unique = true;
  e.name = uniqueName(seed, depth, proto.name);
  e.relicName = namedArtifact(seed, depth).name;
  e.hp = Math.round(e.hp * 1.85) + 8;
  e.hpMax = e.hp;
  e.atk = Math.round(e.atk * 1.35) + 1;
  e.xp = Math.round((e.xp || 8) * 2.2);
  e.essence = (e.essence || 2) + 4;
  e.glyph = e.glyph || proto.glyph;
  e.deathLine = lore(seed >>> 0, 2);
  return e;
}

export function namedArtifact(seed, depth) {
  const affix = AFFIXES[(PG.artifactAffix(seed, depth) | 0) % AFFIXES.length];
  const pow = PG.artifactPower(seed, depth) | 0;
  const id = PG.artifactId(seed >>> 0, depth | 0, PG.artifactAffix(seed, depth) | 0);
  // v5.45: the kernel's own tier, with the depth band as the twin. The two
  // are DIFFERENT rules on purpose - the C rolls it from the seed so two
  // relics at the same depth need not be the same grade, while the twin bands
  // it flatly - and the twin is the floor rather than the intended answer.
  // v10.98 — the tier is the polyglot function, not a field of PG.
  const tier = artifactTier(seed >>> 0, depth | 0,
    () => 1 + ((depth | 0) > 12 ? 2 : (depth | 0) > 5 ? 1 : 0));
  const h = mix(seed >>> 0, depth | 0, 0x1099);
  return {
    id: `art-${id}`,
    name: artifactTitle(h, `Relic ${affix}`),
    note: `+${pow} to a charge that already had enough`,
    power: pow,
    tier,
  };
}

/** The unique's loot wears the relic's name. The steel's bonuses stay the steel's. */
export function nameUniqueTrophy(item, enemy) {
  if (!item || !enemy || !enemy.unique || !enemy.relicName || item.artifactId) return item;
  if (String(item.name || '').includes(enemy.relicName)) return item;
  item.name = `${item.name}, ${enemy.relicName}`;
  return item;
}

export const FEELING = { of: feelingOf, line: feelingLine };
