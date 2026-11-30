// ============================================================================
// LOOK — directional gaze, look-around, and search.
//
// Descriptions are in-fiction. Fog of war (unseen March tiles, blocked line
// of sight, out of range) gives a truncated line. Detection buffs (keen,
// seeking, farsight) and relics (nightowl, divining, hawkeye) lift that fog.
// ============================================================================

import { pronOf } from './gender.js';   // v11.03 — pronOf: the one sex fact speaks
import { describe as describeWorks } from './wrights.js';   // V1147_WRIGHTS
import { census } from './trickle.js';
import { SPRING_BY_ID, describeEffects } from './victuals.js';   // V1192
import { LITHOLOGY } from './world.js';
import { ENEMIES, ARCANA } from './data.js';
import * as INPLAY from './inplay.js';   // V1191_THE_REST_KEPT - the Bestiary, recalled
import { OBJECTS, waterNameAt, overlayStack, planeOverlayStack } from './overworld.js';
import { resourceSentence } from './richness.js';   // v11.1 — the grade is what the tile says

import { fedTownFor, SUPPLY_SITE_KINDS } from './towncraft.js';   // v9.38 — what a resource feeds
import { dietOf, foodName, mountRecipe, tripeTasteLine, appetiteOf } from './fodder.js';
import { TILE as TOWN_TILE, SERVICES as TOWN_SERVICES } from './town.js';
import { PG, lore } from './polyglot.js';
import { peerStyle, describeFolk } from './folk.js';   // V1192 — the whole description, at last
import { reasonForArms, principalCoat } from './heraldry.js';
// v6.63 — the rival riders: a tile may carry a rider of a house, read or not.
import { rivalsAt, rivalsRead } from './rivals.js';
import { countsInLine } from './coinage.js';
import { knowledgeLevel, lordById, KNOW, KNOW_NAME, FOG, shapeOf, lineFor } from './housebook.js';
import { guardianAccount, guardianRiderFrom } from './regard.js';

export const LOOK_DIRS = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1], k: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1], j: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], h: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0], l: [1, 0],
};

/** V1155_SIGHT — five squares more for every rider, and the SIGHT the gear and the company lend; as far as the map at most. */
export const SIGHT_BASE = 5;
export function sightBonus(g) {
  const kit = (g && g.kitBonus && g.kitBonus.sight) | 0;
  const company = (g && typeof g.companySight === 'function') ? (g.companySight() | 0) : 0;
  return Math.max(0, kit) + Math.max(0, company);
}
export function mapSpan(g) {
  if (!g) return 999;
  if (g.state === 'march' && g.march) return Math.max(g.march.w | 0, g.march.h | 0);
  if (g.state === 'town' && g.town) return Math.max(g.town.w | 0, g.town.h | 0);
  if (g.world) return Math.max(g.world.w | 0, g.world.h | 0);
  return 999;
}
export function lookRange(g) {
  const b = (g.player && g.player.buffs) || {};
  const r = (g.player && g.player.relics) || {};
  const kernel = PG.lookRange(
    b.farsight > 0 ? 1 : 0,
    b.keen > 0 ? 1 : 0,
    r.hawkeye ? 1 : 0,
    r.nightowl ? 1 : 0,
    (g.kitBonus && g.kitBonus.look) || 0,
    (g.kitBonus && g.kitBonus.light) ? 1 : 0,
  ) | 0;
  return Math.min(mapSpan(g), kernel + SIGHT_BASE + sightBonus(g));   // V1155_SIGHT
}

export function canIdentify(g, dist) {
  const b = (g.player && g.player.buffs) || {};
  const r = (g.player && g.player.relics) || {};
  if (dist <= 1) return true;
  if (b.keen > 0 || r.hawkeye) return true;
  return dist <= Math.max(2, Math.floor(lookRange(g) / 2));
}

export function canSenseSecret(g, x, y) {
  const px = g.player.x, py = g.player.y;
  const d = Math.max(Math.abs(x - px), Math.abs(y - py));
  const b = (g.player && g.player.buffs) || {};
  if (b.seeking > 0 && d <= 3) return true;
  const r = (g.player && g.player.relics) || {};
  if (r.divining) return true;
  if (r.hawkeye && d <= 4) return true;
  return d <= g.secretSenseRange();
}

function inBoundsPlay(g, x, y) {
  const W = g.world;
  return W && x >= 0 && y >= 0 && x < W.w && y < W.h;
}

function losClear(g, x0, y0, x1, y1) {
  const W = g.world;
  if (!W) return true;
  let x = x0, y = y0;
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
  while (x !== x1 || y !== y1) {
    if (x !== x1) x += dx;
    if (y !== y1) y += dy;
    if (x === x1 && y === y1) return true;
    if (!inBoundsPlay(g, x, y)) return false;
    if (W.tiles[y][x] === 1) return false;
  }
  return true;
}

function fogSeed(g, x, y) {
  return ((g && g.runSeed ? g.runSeed : 1) ^ (((x | 0) * 31 + (y | 0) * 17) >>> 0)) >>> 0;
}

function fogLine(kind, seed) {
  if (kind === 'wall') return 'Stone. That is all you can say of it.';
  if (kind === 'floor') return 'Open ground, too far to read.';
  if (kind === 'move') return 'Something moves.';
  if (kind === 'glow') return 'A light, or a gate. Too far to name.';
  return lore((seed >>> 0) || 1, 6);
}

/**
 * v6.51 — THE STACK. Umoria and Angband LIST a square: a kobold, a gold
 * piece and a lantern are three lines, not whichever comes first. This is
 * the same reading for this game's floor: whatever is ALIVE here and the
 * things under it are both reported, the living thing leading.
 * `alive` is whether the primary entity is a creature — then the under-things
 * are listed, and vice versa.
 */
function localFolk(g) {
  if (!g) return [];
  if (g.state === 'march') return g.marchFolk || [];
  if (g.state === 'town') return g.townFolk || [];
  return g.folk || [];
}

function houseForFolk(g, f) {
  if (!g || !f) return null;
  if (typeof g.houseBehind === 'function') {
    const direct = g.houseBehind(f);
    if (direct) return direct;
  }
  const ids = [f.lordId, f.houseId, f.ofHouse];
  if (f.escortOf) ids.push(String(f.escortOf).replace(/^roaming_/, ''));
  for (const id of ids) {
    if (!id) continue;
    const lord = lordById(g, id) || lordById(g, String(id).replace(/^roaming_/, ''));
    if (lord) return lord;
  }
  return null;
}

function folkKnowledge(g, f) {
  const lord = houseForFolk(g, f);
  if (!lord) return null;
  return { lord, know: knowledgeLevel(g, lord) };
}

function folkKnowledgeLine(g, f) {
  const info = folkKnowledge(g, f);
  if (!info) return '';
  const { lord, know } = info;
  if (know.level >= KNOW.TREE) return ` ${KNOW_NAME[know.level]}: ${lineFor(lord, know.level)}`;
  if (know.level >= KNOW.DEALINGS) {
    const shape = shapeOf(g, lord);
    return ` ${FOG} dealings: ${lineFor(lord, know.level)} `
      + `(${shape.captains} captains, ${shape.lances} lances; their men stay fog).`;
  }
  if (know.level >= KNOW.RUMOUR) {
    const shape = shapeOf(g, lord);
    return ` ${FOG} rumour: ${lord.name || 'the house'} holds ${shape.holdings} region${shape.holdings === 1 ? '' : 's'}, `
      + `${shape.captains} captain${shape.captains === 1 ? '' : 's'} and ${shape.lances} lances.`;
  }
  return ` ${FOG} no reliable word of their house.`;
}

function folkReading(g, f) {
  const local = describeFolkLine(f);
  // V1192 — describeFolk's clauses the local clone dropped (covetous, a
  // grudge kept, retained/impressed standing) join the detail whole.
  const rich = describeFolk(f);
  const extra = /eye for|not forgotten|in your service|looking for a lord|impressed|faithless|covet/i.test(rich) ? ` ${rich}` : '';
  const detail = `${folkDetail(f)}${extra}${folkKnowledgeLine(g, f)}`;
  return { brief: local, detail };
}

function alsoHere(g, x, y, alive, groundOnly) {
  const bits = []; 
  if (alive) {
    const sack = (g.sacks || []).find((s) => s.x === x && s.y === y);
    if (sack) bits.push(`a sack of ${foodName(sack.id)}`);
    const loot = (g.loot || []).find((L) => L.x === x && L.y === y);
    if (loot && loot.item) bits.push(loot.item.name);
    const corpse = (g.corpses || []).find((c) => c.x === x && c.y === y);
    if (corpse) bits.push(`the carcass of ${corpse.name}`);
    const spring = (g.springs || []).find((s) => s.x === x && s.y === y);
    if (spring) bits.push('standing water');
  } else if (!groundOnly) {
    const f = localFolk(g).find((q) => q.x === x && q.y === y);
    if (f) bits.push(`${spoken(f.name, 'somebody')}, ${f.kind === 'lord' ? 'a lord' : 'a traveller'}`);
    const c = (g.party || []).find((q) => q.alive && q.x === x && q.y === y);
    if (c) bits.push(spoken(c.given, '') ? `${spoken(c.given, '')}, ${spoken(c.name, spoken(c.job, 'a follower'))}` : spoken(c.name, spoken(c.job, 'a follower')));
    const e = (g.enemies || []).find((q) => q.x === x && q.y === y && q.hp > 0);
    if (e) bits.push(e.name || 'a foe');
    // v6.63 — a rival the player can already read rides alongside.
    if (g.state === 'march') {
      const ri = rivalsAt(x, y);
      if (ri >= 0) {
        const r = rivalsRead(ri, g);
        if (r && r.seen) bits.push(r.house ? `${r.name}, ${r.house}` : r.name);
      }
    }
  }
  return bits.length ? ` Also here: ${bits.join('; ')}.` : '';
}

export function describePlayTile(g, x, y, opts) {
  const groundOnly = !!(opts && opts.groundOnly);
  const W = g.world;
  if (!W || !inBoundsPlay(g, x, y)) {
    return { brief: fogLine('dark', fogSeed(g, x, y)), detail: '', kind: 'void', identified: false };
  }
  const px = g.player.x, py = g.player.y;
  const dist = Math.abs(x - px) + Math.abs(y - py);
  const range = lookRange(g);
  const seen = dist <= range && losClear(g, px, py, x, y);
  const ided = seen && canIdentify(g, dist);

  if (!seen) {
    return { brief: fogLine('dark', fogSeed(g, x, y)), detail: '', kind: 'fog', identified: false };
  }

  // v2.21 — FOLK AND SPRINGS WERE INVISIBLE TO LOOK.
  //
  // The defect report was that (l) and (L) disregard "a whole host of
  // entities". They did: describePlayTile only ever knew about the arrays that
  // existed when it was written, so anything added later — the people, the
  // waters — was simply not consulted. Checked here, before the older kinds,
  // because a person standing on a sack is a person.
  const who = groundOnly ? null : localFolk(g).find((f) => f.x === x && f.y === y);
  if (who && !(x === px && y === py)) {
    if (!ided) return { brief: fogLine('move'), detail: '', kind: 'folk', identified: false };
    const reading = folkReading(g, who);
    return {
      brief: reading.brief,
      detail: `${reading.detail} ${purseLine(who)}${alsoHere(g, x, y, true, groundOnly)}`,
      kind: 'folk', identified: true,
    };
  }
  const spring = (g.springs || []).find((s) => s.x === x && s.y === y);
  if (spring) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'spring', identified: false };
    const d = SPRING_BY_ID[spring.id];
    return {
      brief: d ? d.name.charAt(0).toUpperCase() + d.name.slice(1) + '.' : 'Standing water.',
      detail: (d ? `${d.note} ${(spring.draws | 0) > 0
        ? `${spring.draws} draw(s) left. Q to drink — you or the mount.`
        : 'Dry.'}` : '') + alsoHere(g, x, y, false, groundOnly),
      kind: 'spring', identified: true,
    };
  }

  const sack = (g.sacks || []).find((s) => s.x === x && s.y === y);
  const corpse = (g.corpses || []).find((c) => c.x === x && c.y === y);
  const loot = (g.loot || []).find((L) => L.x === x && L.y === y);
  if (sack && !(x === px && y === py)) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'sack', identified: false };
    return {
      brief: `A sack: ${foodName(sack.id)}.`,
      detail: 'g or , to take it up. E feeds the mount.' + alsoHere(g, x, y, false, groundOnly),
      kind: 'sack', identified: true,
    };
  }
  if (loot && !(x === px && y === py)) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'loot', identified: false };
    return {
      brief: loot.item ? loot.item.name : 'A piece of kit.',
      detail: ((loot.item && loot.item.lore)
        ? `${loot.item.lore} g or , to take it.`
        : 'g or , to take it into the pack. I to fasten it.')
        + ((loot.item && describeEffects(loot.item)) ? ` It does: ${describeEffects(loot.item)}.` : '')   // V1192
        + alsoHere(g, x, y, false, groundOnly),
      kind: 'loot', identified: true,
    };
  }

  if (x === px && y === py && !groundOnly) {
    const m = g.mount;
    const diet = dietOf(m);
    const errand = mountRecipe(m);
    const app = appetiteOf(m);
    const under = [
      sack ? `A sack of ${foodName(sack.id)} under you.` : '',
      loot && loot.item ? `${loot.item.name} under you. g to take it.` : '',
      corpse ? `A carcass under you. E to dress it.` : '',
    ].filter(Boolean).join(' ');
    return {
      brief: `You, on ${m.glyph} ${m.name}.`,
      detail: `Speed ${g.player.momentum}/${m.momMax}. HP ${g.player.hp}/${g.player.hpMax}. Favours ${foodName(diet.love)}.${app.line ? ' ' + app.line : ''}${tripeTasteLine(m) ? ' ' + tripeTasteLine(m) : ''}${errand ? ` Career: ${errand.hint}` : ''}${(() => {
        const n = (g.player.buffs && g.player.buffs.enthusiasm) || 0;
        const omni = (g.omniClasses && g.omniClasses.length) || 0;
        const pomp = PG.feedPomp(n, omni) | 0;
        if (!pomp) return '';
        if (pomp >= 3) return ' Topped off — it looks bigger, and the next charge will mean it.';
        if (pomp >= 2) return ' Quality feed — it leans in, gold in the gallop.';
        return ' Enthused — it will lean into the fight.';
      })()}${(() => {
        const worn = g.bardingByMount && g.bardingByMount[m.id] && g.bardingByMount[m.id].worn;
        if (!worn) return ' Unbarded.';
        const names = Object.values(worn).filter(Boolean).map((it) => it.name);
        return names.length ? ` Barding: ${names.join(', ')}.` : ' Unbarded.';
      })()}${under ? ' ' + under : ''}`,
      kind: 'self', identified: true,
    };
  }

  const living = groundOnly ? [] : (g.party || []).filter((c) => c.alive);
  for (const c of living) {
    if (c.x === x && c.y === y) {
      if (!ided) return { brief: fogLine('move'), detail: '', kind: 'party', identified: false };
      // v5.10 — AND WHAT HE HAS BEHIND HIM.
      //
      // The muster is a roster, not a thing on the map: rank-and-file have no
      // x or y and are never drawn, which is why Look was right not to scan
      // them. But an OFFICER is standing here, and the men are his — so the
      // place to report them is on the man who commands them, which is also
      // the only place a player would think to look.
      //
      // `census` already counts a squad and names its professions for the
      // party pane; this is the same reading in a sentence. It lands in BOTH
      // looks at once, because `(l)` and `(L)` both come through here.
      const called = spoken(c.name, spoken(c.job, 'a follower'));
      const given = spoken(c.given, '');
      const name = given ? `${given}, ${called}` : `${called}, ${spoken(c.job, 'follower')}`;
      const sq = census(c, g.muster);
      const behind = sq.size
        ? ` ${sq.size === 1 ? 'One man' : `${sq.size} men`} at ${pronOf(c).his} back — ${sq.line}.`
        : '';
      return {
        brief: `${spoken(c.glyph, 'c')} ${name}.${behind}`,
        detail: `HP ${c.hp}/${c.hpMax}. They ride at your left.${alsoHere(g, x, y, true, groundOnly)}`,
        kind: 'party', identified: true,
      };
    }
  }

  for (const e of (groundOnly ? [] : (g.enemies || []))) {
    if (e.x !== x || e.y !== y || e.hp <= 0) continue;
    if (!ided) return { brief: fogLine('move'), detail: '', kind: 'foe', identified: false };
    const proto = ENEMIES[e.type] || {};
    const name = e.name || proto.name || 'a foe';
    if (e.benign || proto.benign) {
      return {
        brief: `A ${name}. Harmless — it will run.`,
        detail: 'It does not hold the portal. Kill it only if you want the carcass.',
        kind: 'fauna', identified: true,
      };
    }
    const arc = ARCANA[e.arcana || proto.arcana];
    const bits = [];
    if (e.warden) bits.push(e.phase === 'wrath' ? 'in wrath' : e.phase === 'breach' ? 'breached' : 'braced');
    if (e.unique) bits.push('named');
    if (arc) bits.push(arc.name);
    bits.push(`HP ${e.hp}`);
    bits.push(...INPLAY.recallBits(g, e, proto));   // V1191_THE_REST_KEPT
    if (e.writless) bits.push('coin and kit');
    return {
      brief: e.warden
        ? `The warden ${name}.`
        : (e.unique ? `${name}.` : (e.writless ? `A ${name}. Coin and kit.` : `A ${name}.`)),
      detail: bits.join(' · ') + '.' + (e.writless ? ' Charge it. That is the whole of it.' : '')
        + alsoHere(g, x, y, true, groundOnly),
      kind: e.warden ? 'warden' : 'foe',
      identified: true,
    };
  }

  if (corpse && !(x === px && y === py)) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'corpse', identified: false };
    return {
      brief: `The carcass of ${corpse.name}.`,
      detail: 'Stand on it and press E to dress it. Hunters like the raw meat. Tripe wants a tinning kit.'
        + alsoHere(g, x, y, false, groundOnly),
      kind: 'corpse', identified: true,
    };
  }

  if (g.trainer && !g.trainer.used && g.trainer.x === x && g.trainer.y === y) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'trainer', identified: false };
    const m = g.trainer.offer;
    return {
      brief: `A trainer Ψ. Offers ${m ? m.name : 'a mount'}.`,
      detail: 'Ride up beside them and press T.',
      kind: 'trainer', identified: true,
    };
  }

  if (g.portal && g.portal.x === x && g.portal.y === y) {
    const open = g.portal.open || (g.mission && g.mission.type === 'reach');
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'portal', identified: false };
    return {
      brief: open ? 'The descent Ω. Open.' : 'The descent Ω. Sealed until the plane is finished.',
      detail: 'Stand on it to ride down, or press >.',
      kind: 'portal', identified: true,
    };
  }
  if (g.stairsUp && g.stairsUp.x === x && g.stairsUp.y === y) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'stairs', identified: false };
    return {
      brief: 'Stairs up, back to the March.',
      detail: 'Stand on them to climb, or press <.',
      kind: 'stairs', identified: true,
    };
  }
  if (g.moongate && g.moongate.x === x && g.moongate.y === y) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'moon', identified: false };
    return {
      brief: 'A moongate. It answers the two moons, not you.',
      detail: 'Ride onto it when the phases are right.',
      kind: 'moon', identified: true,
    };
  }
  if (g.leyRift && g.leyRift.x === x && g.leyRift.y === y) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'ley', identified: false };
    return {
      brief: 'A ley-rift. Unsanctioned. Unstable.',
      detail: 'The Guild denies it. It will still throw you.',
      kind: 'ley', identified: true,
    };
  }
  // V1194_DELVE_LOOK — look describes the far stair and connector passage
  if (g.wayOut && g.wayOut.x === x && g.wayOut.y === y) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'stairs', identified: false };
    return {
      brief: 'The far stair ⇧. Climbs out across the border.',
      detail: 'Stand on it to climb, or press <.',
      kind: 'stairs', identified: true,
    };
  }
  if (g.connector && g.connector.x === x && g.connector.y === y) {
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: 'stairs', identified: false };
    return {
      brief: 'A passage deeper ⇣. Leads to a connector delve.',
      detail: 'Stand on it to descend, or press >.',
      kind: 'stairs', identified: true,
    };
  }

  for (const tk of g.tricks || []) {
    if (tk.x !== x || tk.y !== y || tk.sprung) continue;
    if (!ided) return { brief: 'The floor is not quite honest.', detail: '', kind: 'trick', identified: false };
    return {
      brief: tk.seen ? `A sprung ${tk.def && tk.def.name ? tk.def.name : 'trick'}.` : (tk.def && tk.def.name ? `A ${tk.def.name}.` : 'A trick in the floor.'),
      detail: (tk.def && (tk.def.hint || tk.def.sprung)) || 'The dungeon has opinions.',
      kind: 'trick', identified: true,
    };
  }

  const isWall = W.tiles[y][x] === 1;
  if (isWall) {
    const secret = W.secret && W.secret[y] && W.secret[y][x];
    const sensed = secret && (secret === 'seen' || canSenseSecret(g, x, y));
    if (sensed) {
      return {
        brief: 'A hollow wall. It would yield to a charge.',
        detail: 'Shatter it at speed.',
        kind: 'secret', identified: true,
      };
    }
    // v2.25 — SEAM WALLS WERE INVISIBLE TO LOOK, and this is the reported bug.
    //
    // game.js draws a seam ALWAYS, in its own lithology's colour and glyph,
    // deliberately: "a secret is meant to be hunted; a seam is meant to be
    // READ". But look.js had no seam case, so it fell through to the generic
    // wall line — the player could plainly see a difference and the game told
    // them there wasn't one.
    //
    // The rule this establishes: IF IT RENDERS DIFFERENTLY, THE GAME MUST BE
    // ABLE TO SAY WHY.
    const lith = W.lith && W.lith[y] && W.lith[y][x];
    if (lith && LITHOLOGY && LITHOLOGY[lith]) {
      const L = LITHOLOGY[lith];
      return {
        brief: `A seam of ${L.name || lith}.`,
        detail: (L.note ? L.note + ' ' : '')
          + 'A seam is the way through — it is meant to be read, not hunted.',
        kind: 'seam', identified: true,
      };
    }
    if (!ided) return { brief: fogLine('wall'), detail: '', kind: 'wall', identified: false };
    return {
      brief: `A wall of ${g.planeDef ? g.planeDef.name : 'this plane'}.`,
      detail: '',
      kind: 'wall', identified: true,
    };
  }

  if (W.vault && W.vault.cells) {
    const inV = W.vault.cells.some((c) => c[0] === x && c[1] === y);
    if (inV) {
      if (!ided) return { brief: fogLine('floor'), detail: '', kind: 'vault', identified: false };
      return {
        brief: 'A greater room. Stamped into the plane.',
        detail: (W.inscription ? `The lintel reads: ${W.inscription}` : 'The stone has been worked.')
          + (W.vault.permille != null
            ? ` A room like this stands on about ${(W.vault.permille / 10).toFixed(1)} planes in a hundred at this depth.`
            : ''),
        kind: 'vault', identified: true,
      };
    }
  }

  if (!ided) return { brief: fogLine('floor'), detail: '', kind: 'floor', identified: false };
  const grav = g.traits && g.traits.gravity ? g.traits.gravity.name : 'ordinary ground';
  let floorBrief = `Open floor. ${grav}.`;
  let floorDetail = '';
  try {
    const stack = planeOverlayStack(W, x, y, (g.planeDef || {}).arcana);
    const layer = (stack || []).find((l) => l && (l.layer === 'rare' || l.layer === 'resource'));
    if (layer) {
      floorBrief = `${layer.titled || layer.name} on the floor. ${grav}.`;
      floorDetail = resourceSentence(layer, '').trim();
    }
  } catch (_) { /* a floor with no book says it is a floor */ }
  return {
    brief: floorBrief,
    detail: floorDetail,
    kind: 'floor', identified: true,
  };
}

export function describeMarchTile(g, x, y, opts) {
  const groundOnly = !!(opts && opts.groundOnly);
  const m = g.march;
  if (!m) return { brief: fogLine('dark', fogSeed(g, x, y)), detail: '', kind: 'void', identified: false };
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) {
    return { brief: fogLine('dark', fogSeed(g, x, y)), detail: '', kind: 'void', identified: false };
  }
  const seen = m.seen && m.seen[y] && m.seen[y][x];
  if (!seen) {
    return {
      brief: 'Unscouted country. The March has not given you that tile.',
      detail: '',
      kind: 'fog', identified: false,
    };
  }
  const px = m.x, py = m.y;
  const dist = Math.abs(x - px) + Math.abs(y - py);
  const ided = canIdentify(g, dist);
  // v9.68 — a caravan or a reprisal column on this tile (look and hover alike)
  const cv = !groundOnly && typeof g.caravanAt === 'function' ? g.caravanAt(x, y) : null;
  if (cv && typeof g.describeCaravan === 'function') return g.describeCaravan(cv);

  if (x === px && y === py && !groundOnly) {
    return {
      brief: `You, on ${g.mount.name}, on the March.`,
      detail: `Day ${m.day}. Travel ${m.move}/${m.moveMax}.`,
      kind: 'self', identified: true,
    };
  }

  const roadFolk = groundOnly ? null : (g.marchFolk || []).find((f) => f.x === x && f.y === y);
  if (roadFolk) {
    if (!ided) return { brief: fogLine('move'), detail: '', kind: 'folk', identified: false };
    const reading = folkReading(g, roadFolk);
    return {
      brief: reading.brief,
      detail: `${reading.detail} ${purseLine(roadFolk)}${alsoHere(g, x, y, true, groundOnly)}`,
      kind: 'folk', identified: true,
    };
  }

  // v6.63 — A RIVAL ON THE TILE. Fog-honest: unread arms give a rider and
  // nothing else; a read rider gives name, house, standing and chronicle.
  if (!groundOnly) {
    const ri = rivalsAt(x, y);
    if (ri >= 0) {
      if (!ided) return { brief: fogLine('move'), detail: '', kind: 'rival', identified: false };
      const r = rivalsRead(ri, g);
      if (!r || !r.seen) {
        return {
          brief: 'A rider on the road, arms unreadable.',
          detail: `${r ? r.loco.name : 'mounted'}.`, kind: 'rival', identified: true,
        };
      }
      const house = r.house ? ` of ${r.house}` : '';
      let blazon = '';
      if (r.arms) {
        const coat = principalCoat(r.arms);
        if (coat && coat.chargeName) blazon = ` They bear ${coat.chargeName}.`;
      }
      const faith = r.faith !== 0 ? `; faith ${r.faith > 0 ? '+' : ''}${r.faith}` : '';
      return {
        brief: `${r.name}${house} — a rival rider.`,
        detail: `${r.loco.name}; standing ${r.standing}; `
          + `chronicle ${r.chronicle > 0 ? '+' : ''}${r.chronicle}${faith}.${blazon}`,
        kind: 'rival', identified: true,
      };
    }
  }

  // v10.86 — nests on the March: a war-band on the tile, then the nest itself
  const band = !groundOnly && typeof g.raidersAt === 'function' ? g.raidersAt(x, y) : null;
  if (band && typeof g.describeBand === 'function') return g.describeBand(band);
  const here = (m.objects || []).find((o) => !o.gone && o.x === x && o.y === y);
  if (here) {
    const def = OBJECTS[here.kind];
    if (!ided) return { brief: fogLine('glow'), detail: '', kind: here.kind, identified: false };
    if (here.kind === 'nest' && typeof g.describeNest === 'function') return g.describeNest(here);
    // v10.87 — the town's errand, and paid work, each say what they are
    if (here.kind === 'commission' && typeof g.describeCommission === 'function') return g.describeCommission(here);
    const who = here.name || (here.faction && here.faction.name) || (def && def.name) || 'A site';
    const house = here.faction ? ` ${here.faction.name} holds it.` : '';
    let arms = '';
    if (here.faction && here.faction.arms) {
      const coat = principalCoat(here.faction.arms);
      const charge = coat && coat.chargeName;
      arms = charge ? ` They bear ${charge}.` : '';
      const why = reasonForArms(here.faction);
      if (why) arms += ` ${why}`;
    }
    if (here.kind === 'guardian') {
      // v10.84 / V1248_WARDEN_POSTS — the hover says what the toll-warden does. Same account as the fight.
      const post = typeof g.guardianPostNow === 'function' ? g.guardianPostNow(m, here) : null;
      const acct = guardianAccount(m, here, guardianRiderFrom(g.mount, g.player && g.player.spellPow, g.essence), post ? { post } : null);
      return {
        brief: acct.brief,
        detail: acct.detail,
        lines: acct.lines,
        kind: 'guardian',
        identified: true,
      };
    }
    let objDetail = ((def && def.blurb) || '') + house + arms;
    // v6.51 — a harbour says what it is FOR: F ferries across when the tide
    // is in, which is the thing a rider at a ferry-less shore wants to know.
    if (here.kind === 'harbor' && here.ferry) {
      objDetail += ' F ferries across when the tide is in.';
    }
    // v9.38 — a worked site says which town it feeds, look and hover alike
    // (one describe function under both, as everywhere in this file).
    if (SUPPLY_SITE_KINDS[here.kind]) {
      const fed = fedTownFor(m, x, y);
      if (fed && fed.dist <= 3) objDetail += ` It feeds ${fed.name}.`;
      else if (fed) objDetail += ` No town works it; ${fed.name} is nearest.`;
    }
    return {
      brief: `${def ? def.glyph + ' ' : ''}${who}${here.used ? ' (spent)' : ''}.`,
      detail: objDetail,
      kind: here.kind, identified: true,
    };
  }

  const terrain = g.marchTerrainAt ? g.marchTerrainAt(x, y) : null;
  if (!ided) {
    return { brief: 'Country. Too far to name the ground.', detail: '', kind: 'terrain', identified: false };
  }
  let writ = '';
  if (m.realm && m.realm[y] && m.realm[y][x]) {
    const site = (m.objects || []).find((o) => o.faction && o.faction.id === m.realm[y][x]);
    if (site && site.faction) writ = ` ${site.faction.name}'s country.`;
  }
  // v6.51 — NAME THE WATER. A lake or river the player can see should not
  // read as undifferentiated "water" when every body on the March has a
  // name and a label point.
  let water = '';
  if (terrain && terrain.water) {
    const wname = waterNameAt ? waterNameAt(m, x, y) : '';
    if (wname) water = ` ${wname}.`;
    else if (terrain.name) water = ` ${terrain.name}.`;
  }
  // v9.38 — THE RESOURCE ON THE SQUARE, NAMED. What the overlay paints,
  // look and hover now say: the common showing or the rare vein, and the
  // town it feeds — worked from its ground, or lying beyond it.
  let resource = '';
  try {
    const stack = overlayStack(m, x, y);
    const rl = stack.find((l) => l.layer === 'rare');
    const cl = stack.find((l) => l.layer === 'resource');
    if (rl || cl) {
      const fed = fedTownFor(m, x, y);
      const feeds = fed ? ` Feeds ${fed.name}${fed.worked ? ' (worked from its ground)' : ' (beyond its worked ground)'}.` : '';
      resource = resourceSentence(rl || cl, feeds);
    }
  } catch (_) { /* a look that throws names nothing at all */ }
  return {
    brief: terrain ? `${terrain.name}.` : 'Open March.',
    // V1147_WRIGHTS — what the wrights have made of the square, and the way's step
    detail: ((terrain && terrain.cost != null) ? `Travel cost ${(m.works && m.works[`${x},${y}`] && (m.works[`${x},${y}`].road | 0) > 0) ? 1 : terrain.cost}.` : '') + water + writ + resource
      + (() => { const d = describeWorks(m, x, y); return d ? ` Worked: ${d}.` : ''; })(),
    kind: 'terrain', identified: true,
  };
}

// v2.21 — folk descriptions live here so both look and the log read the same.
// V1204_MAP_WORD — a missing name is not the word the canvas prints.
function spoken(s, fallback) {
  if (s == null || s === '' || /^undefined$/i.test(String(s)) || /^null$/i.test(String(s))) return fallback;
  return s;
}

function describeFolkLine(f) {
  const RUNGS = ['drover', 'runner', 'spearman', 'serjeant', 'armiger', 'household', 'knight', 'baron'];
  const HOUSES = ['Ninth Gate', 'Ember Chair', 'Green Assize', 'Rime Court',
    'Umbral Bench', 'Aether Hall', 'Iron Warrant', 'Long Tally'];
  switch (f.kind) {
    case 'lord':
      return peerStyle(f) || `A lord of the ${HOUSES[f.house] || 'unhoused'}.`;
    case 'rival':
      return `${spoken(f.name, 'somebody')}, a ${spoken(f.calling, 'rider')} of the ${HOUSES[f.house] || 'unhoused'}.`;
    case 'lesser':
      return `${spoken(f.name, 'somebody')}, a ${RUNGS[f.rung] || 'follower'}.`;
    default:
      return `${spoken(f.name, 'somebody')}, a ${spoken(f.calling, 'traveller')}.`;
  }
}

function folkDetail(f) {
  switch (f.kind) {
    case 'lord':
      return f.covetous
        ? 'An escort, and an eye for other people\u2019s things. Ride into them to be noticed.'
        : 'Travelling in state. Ride into them to be received.';
    case 'rival':
      return f.grudge >= 3
        ? 'This one has not forgotten you. There will be no greeting.'
        : 'Doing exactly what you are doing. Ride into them to speak.';
    case 'lesser':
      return f.retained ? 'Yours.' : 'Without a lord, and looking for one.';
    default:
      return f.errand ? `On an errand: ${f.errand}` : 'About their own business.';
  }
}

/**
 * WHAT THIS PERSON COUNTS IN. v3.34.
 *
 * Appended to every folk description, because the two-currency doctrine is
 * useless if the player cannot tell which language they are about to speak.
 * A hall counts in essence, a countryside counts in coin, and a rider has to
 * be able to read that off somebody before deciding what to offer them.
 */
function purseLine(f) {
  return countsInLine(f);
}

// ---------------------------------------------------------------------------
// THE TOWN — (l) and (L) work inside a town now, because a town is a level
// and a level answers its doors. v6.51. Umoria looked at towns; so does this.
// ---------------------------------------------------------------------------

function townServiceOf(g, x, y) {
  const plan = g.town;
  if (!plan) return null;
  const b = plan.buildings.find((bb) => x >= bb.x && x < bb.x + bb.w
                                    && y >= bb.y && y < bb.y + bb.h) || null;
  return b;
}

export function describeTownTile(g, x, y, opts) {
  const plan = g.town;
  if (!plan || x < 0 || y < 0 || x >= plan.w || y >= plan.h) {
    return { brief: 'Beyond the wall. Open country, waiting.', detail: '', kind: 'outside', identified: true };
  }
  const px = g.townPos, py = g.townPos;
  const t = plan.tiles && plan.tiles[y] ? plan.tiles[y][x] : TOWN_TILE.outside;
  const groundOnly = !!(opts && opts.groundOnly);

  if (x === px.x && y === px.y && !groundOnly) {
    return {
      brief: `You, in ${plan.name || 'this town'}.`,
      detail: `Day ${g.march ? g.march.day : ''} ${plan.size || ''}. x looks about you here.`,
      kind: 'self', identified: true,
    };
  }

  // A person standing here beats the ground, like everywhere else.
  const folk = (g.townFolk || []).find((f) => f.x === x && f.y === y);
  if (folk && !groundOnly) {
    const reading = folkReading(g, folk);
    return {
      brief: reading.brief,
      detail: `${reading.detail} Ride into them to speak.`,
      kind: 'folk', identified: true,
    };
  }

  const b = townServiceOf(g, x, y);
  const door = plan.buildings.find((bb) => bb.door.x === x && bb.door.y === y) || null;
  const gate = plan.gates.find((gg) => gg.x === x && gg.y === y) || null;

  if (t === TOWN_TILE.gate) {
    return {
      brief: gate ? `The ${gate.label || 'south'} gate.` : 'A gate out of the town.',
      detail: 'Ride onto it to leave, or press x here. The world is still out there.',
      kind: 'gate', identified: true,
    };
  }
  if (t === TOWN_TILE.door) {
    const behind = door || b;
    const svc = behind && (TOWN_SERVICES.find((s) => s.name === behind.name) || null);
    return {
      brief: `The door of ${behind ? behind.name : 'a building'}.`,
      detail: (svc ? `${svc.sign || ''} ` : '') + 'Stand on it and it opens — x enters.',
      kind: 'door', identified: true,
    };
  }
  if (t === TOWN_TILE.inside && b) {
    return {
      brief: `Inside ${b.name}.`,
      detail: (b.sign || 'The room is busy with its own business.') + ' x to be served.',
      kind: 'inside', identified: true,
    };
  }
  if (t === TOWN_TILE.water) {
    const water = (g.march && g.march.flavor && g.march.flavor.name) || 'water';
    return {
      brief: `${water} — in the town itself.`,
      detail: 'Not rideable. A bridge carries the street over it.',
      kind: 'water', identified: true,
    };
  }
  if (t === TOWN_TILE.bridge) {
    return {
      brief: 'A bridge over the town water.',
      detail: 'It creaks under the hooves. It holds.',
      kind: 'bridge', identified: true,
    };
  }
  if (t === TOWN_TILE.wall) {
    return { brief: 'The town wall.', detail: 'Solid. The gate is the only way through.', kind: 'wall', identified: true };
  }
  if (t === TOWN_TILE.garden) {
    return { brief: 'A garden plot.', detail: 'Walkable, green, decorative. The town keeps it.', kind: 'garden', identified: true };
  }
  if (t === TOWN_TILE.plaza) {
    return { brief: 'The plaza.', detail: 'Where the town gathers. Doors face it.', kind: 'plaza', identified: true };
  }
  return { brief: 'The street.', detail: 'Ride it. The doors open on x.', kind: 'street', identified: true };
}

/**
 * WHAT IS ON THIS TILE.
 *
 * `opts.groundOnly` skips everything ALIVE and reports what they are standing
 * on. v5.25, for the sub-cell hover: the glyph is drawn in the MIDDLE of a
 * cell, so the middle is where you can see the creature and the margin is
 * where the ground shows through. Pointing at the centre of a `k` and being
 * told about flagstones would be pointing at the kobold and being answered
 * about the floor.
 *
 * It is one function with a flag rather than two functions, for the reason
 * the tooltip already exists: a second copy of the descriptions would drift,
 * and a game that describes the same tile two different ways is worse than
 * one that describes it once.
 */
export function describeTile(g, x, y, opts) {
  if (g.state === 'town') return describeTownTile(g, x, y, opts);
  if (g.state === 'march') return describeMarchTile(g, x, y, opts);
  return describePlayTile(g, x, y, opts);
}

export function lookRay(g, dx, dy) {
  const origin = g.state === 'march'
    ? { x: g.march.x, y: g.march.y, w: g.march.w, h: g.march.h }
    : g.state === 'town'
      ? { x: g.townPos.x, y: g.townPos.y, w: g.town.w, h: g.town.h }
      : { x: g.player.x, y: g.player.y, w: g.world.w, h: g.world.h };
  const max = lookRange(g);
  const hits = [];
  for (let i = 1; i <= max; i++) {
    const x = origin.x + dx * i, y = origin.y + dy * i;
    if (x < 0 || y < 0 || x >= origin.w || y >= origin.h) {
      hits.push({ x, y, ...describeTile(g, x, y) });
      break;
    }
    const d = describeTile(g, x, y);
    if (d.kind === 'floor' || d.kind === 'terrain' || d.kind === 'fog' || d.kind === 'vault') {
      if (d.kind === 'vault' || (i === max)) hits.push({ x, y, ...d });
      if (d.kind === 'fog') { hits.push({ x, y, ...d }); break; }
      continue;
    }
    hits.push({ x, y, ...d });
    if (d.kind === 'wall' || d.kind === 'secret' || d.kind === 'void') break;
  }
  if (!hits.length) {
    hits.push({
      x: origin.x + dx, y: origin.y + dy,
      brief: 'Open ground, as far as the eye will take you.',
      detail: '', kind: 'floor', identified: true,
    });
  }
  return hits;
}

/**
 * WHAT LOOK DELIBERATELY DOES NOT MENTION.
 *
 * v5.10 — and this is a DENY-list on purpose, where it used to be an
 * allow-list of sixteen kinds spelled out by hand.
 *
 * That allow-list was the wrong shape and it had already gone wrong: `trick`
 * and `vault` were never added to it, so a trap you had spotted and a greater
 * room you were standing beside **did not appear in Look at all** — the two
 * things on a plane most worth being told about. Nothing said so, because an
 * allow-list fails silently by construction: add a new kind of thing to the
 * world and Look simply does not see it, and there is no error to notice.
 *
 * Inverted, the failure mode inverts with it. A kind nobody has thought about
 * is now REPORTED rather than hidden, and the worst case is a line too many
 * instead of a thing you never learn is there.
 *
 * `lookRay` — the directional (l) — has always been written this way, which is
 * why it saw tricks and vaults the whole time and `L` did not. The two agree
 * now.
 */
export const LOOK_SCENERY = new Set([
  'floor', 'wall', 'void', 'fog', 'self', 'terrain',
]);

export function lookAround(g) {
  const lines = [];
  const origin = g.state === 'march'
    ? { x: g.march.x, y: g.march.y }
    : g.state === 'town'
      ? { x: g.townPos.x, y: g.townPos.y }
      : { x: g.player.x, y: g.player.y };
  const r = lookRange(g);
  const counts = {};
  const named = [];
  let seenVault = false;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (!dx && !dy) continue;
      if (Math.abs(dx) + Math.abs(dy) > r) continue;
      const d = describeTile(g, origin.x + dx, origin.y + dy);
      if (!d.identified) continue;
      if (LOOK_SCENERY.has(d.kind)) continue;
      if (d.kind === 'foe' || d.kind === 'fauna') {
        counts[d.brief] = (counts[d.brief] || 0) + 1;
      } else if (d.kind === 'vault') {
        // A vault is a ROOM: every one of its cells describes itself, and
        // listing forty of them is not a report, it is a wall of text. Named
        // once, like a place rather than a thing.
        if (!seenVault) { seenVault = true; named.push(d.brief); }
      } else {
        named.push(d.brief);
      }
    }
  }
  for (const [k, n] of Object.entries(counts)) {
    lines.push(n > 1 ? `${n}× ${k}` : k);
  }
  for (const n of named) lines.push(n);
  if (!lines.length) lines.push('Naught of note in sight.');
  return lines;
}

export function selfCheck() {
  const problems = [];
  const w = 12, h = 8;
  const seen = Array.from({ length: h }, () => Array.from({ length: w }, () => true));
  const march = {
    w, h, x: 0, y: 0, day: 1, move: 4, moveMax: 6, seen,
    objects: [
      { kind: 'city', name: 'Hesk Ford', x: 4, y: 4, faction: { id: 'h', name: 'House Hesk' } },
      { kind: 'guardian', x: 1, y: 0, toll: 7, threshold: 4, used: false, gone: false },
      { kind: 'guardian', x: 0, y: 1, toll: 11, threshold: 6, used: false, gone: false },
    ],
  };
  const game = {
    state: 'march', essence: 2, march, marchFolk: [],
    player: { spellPow: 1, buffs: {}, relics: {} },
    mount: { name: 'a cob', momMax: 3 },
  };
  const a = describeMarchTile(game, 1, 0, null);
  const b = describeMarchTile(game, 0, 1, null);
  const text = `${a.brief} ${a.detail}`;
  if (a.kind !== 'guardian' || !a.lines || a.lines.length < 4) problems.push('hovering a red warden did not tell its story');
  if (/undefined/i.test(text)) problems.push('the warden hover has a hole');
  if (!text.includes('Hesk Ford') || !text.includes('7') || !/set to/i.test(text)) {
    problems.push('the hover omits the town, the toll, or the set-to');
  }
  if (!b.detail || b.detail === a.detail || !String(b.detail).includes('11')) {
    problems.push('two wardens shared one hover');
  }
  return problems;
}

export function searchAdjacent(g) {
  if (g.state !== 'play' || !g.world) {
    return { found: 0, lines: ['There is nothing to search on the March but the road.'] };
  }
  const b = (g.player.buffs || {});
  const r = (b.seeking > 0) ? 2 : 1;
  let found = 0;
  const lines = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = g.player.x + dx, y = g.player.y + dy;
      if (!inBoundsPlay(g, x, y)) continue;
      const sec = g.world.secret && g.world.secret[y] && g.world.secret[y][x];
      if (sec && sec !== 'seen') {
        g.world.secret[y][x] = 'seen';
        found++;
        // v2.33 — NAME THE NUMBER. "A charge would open it" told the rider
        // the verb and withheld the price, so a player who rode it at speed 1
        // simply bounced with no idea what was missing.
        lines.push('The wall here is hollow. A charge at speed 2 or better opens it.');
      }
    }
  }
  if (!found) lines.push('You search the stone. It is only stone.');
  return { found, lines };
}
