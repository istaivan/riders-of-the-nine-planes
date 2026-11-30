// ============================================================================
// THE CUTAWAY — a fight you can watch, turned and turned again.
//
// v6.48. The game resolves fights in a log line; a fight with a column in it,
// or a house-on-house on the Great Game board, is bigger than a log line and
// deserves the Umoria/Hydlide treatment — an ASCII set-piece, top-down, no
// isometric, where you can SEE it progress round by round. This file builds
// the SCENE (who is on which side, in what glyphs) and projects each round.
// It is PURE: nothing here rolls, mutates the world, or decides an outcome.
// The fight that CAN be decided is decided elsewhere; this is the telling.
//
// Two shapes, one machine:
//
//   columnScene  your riding column (rider + party + the muster) vs the foe
//                host — the fight the player wants to watch when it is larger
//                than one-on-one, "the way Umoria looks".
//
//   fieldScene   two HOUSE ARMIES in ranks, wing against wing, closer to how
//                Destiny of an Emperor staged a great battle — the house-on-
//                house fight, leaner and larger.
// ============================================================================

import { presentOf } from './column.js';
import { isBrainy, pickFollowerDevice, deviceMark } from './companions.js';
import { WING, FORM, WINGS } from './battle.js';
import { WING_GLYPH, COMPANY } from './field.js';
// v7.08 — the fight is FOUGHT now, by two generals, and the pictures read the
// battle they actually had rather than a rhythm of beats.
import { plan as generalPlan, frameOf as generalFrame, lineOf as generalLine } from './generalship.js';
import { mapInk, liveryOf } from './heraldry.js';
import { markScale } from './unittypes.js';
import * as BEASTFORMS from './beastforms.js';   // V1243_EVERY_BEAST - a plane's monsters come onto the field as themselves

// v6.88 — THE SAME SCREEN, FOUR MAGNITUDES.
// A glyph is a man, a company, a host, or a house, and the grammar of the
// fight (charge, square, volley, reserve) is the same at every scale.
export const SCALE = { man: 'man', company: 'company', host: 'host', war: 'war' };
export const SCALE_LINE = {
  man: 'each mark is a man',
  company: 'each mark is a company of a hundred and twenty',
  host: 'each mark is a host \u2014 a thousand men or more',
  war: 'each mark is a house in the field',
};
/** Men behind one strength-point at host scale. Company is 120. */
export const HOST = 1000;

/** The last men who can still be drawn before the side is a crowd. */
const SIDE_MAX = 10;

/** A profession's fighting glyph, so the column reads as what it is. */
function jobGlyph(manOrCompanion) {
  const job = (manOrCompanion && manOrCompanion.job) || '';
  const b = (manOrCompanion && manOrCompanion.behavior) || '';
  if (b === 'mage' || /Magus/.test(job)) return 'w';
  if (b === 'healer' || /Healer|White Mage/.test(job)) return 'h';
  if (b === 'bard' || /Bard/.test(job)) return 'b';
  if (/Bureau|Clerk/.test(job)) return 'k';
  if (/Lore|Chronic/.test(job)) return 'C';
  if (/Seek/.test(job)) return 'l';
  if (/rch|Bow|Sl/.test(job)) return 't';      // archer / slinger, loose at range
  if (/herge|Officer|Serjeant/.test(job)) return 'o';  // leaders
  if (/ast|lack|Mar/.test(job)) return 'm';      // mages, blackguards
  if (/seast|ark/.test(job)) return 'b';          // wardens, beasts
  return '#';                                     // the rank and file
}

/** What a brainy job draws if the kit did not travel with the figure. */
function defaultBrainyShot(job) {
  if (/Healer|White Mage/.test(job || '')) {
    return { glyph: '_', color: '#7ee787', kind: 'mend', verb: 'uses',
      name: 'a staff of the second wind', device: 'staff' };
  }
  if (/Bureau/.test(job || '')) {
    return { glyph: '/', color: '#8ce8d8', kind: 'bolt', verb: 'zaps',
      name: 'a rod of the aether lance', device: 'rod' };
  }
  if (/Lore|Chronic/.test(job || '')) {
    return { glyph: '-', color: '#bfe9ff', kind: 'bolt', verb: 'aims',
      name: 'a wand of the rime-lance', device: 'wand' };
  }
  if (/Seek/.test(job || '')) {
    return { glyph: '-', color: '#8ce8d8', kind: 'bolt', verb: 'aims',
      name: 'a wand of the aether needle', device: 'wand' };
  }
  if (/Bard/.test(job || '')) {
    return { glyph: '-', color: '#8fd694', kind: 'bolt', verb: 'aims',
      name: 'a wand of the green lash', device: 'wand' };
  }
  return { glyph: '-', color: '#ff8a3c', kind: 'bolt', verb: 'aims',
    name: 'a wand of cinders', device: 'wand' };
}

/** Melee and defence the bookish jobs do not cover. */
function meleeAct(who) {
  if (!who) return { kind: 'press', glyph: '-', color: '#e8c268', verb: 'presses', name: 'home' };
  const j = who.job || '';
  const b = who.behavior || '';
  if (b === 'lancer' || /Lancer/.test(j)) {
    return { kind: 'vault', glyph: '^', color: '#c39bff', verb: 'vaults', name: 'lance-first' };
  }
  if (b === 'guard' || /Guard|Bulwark|Pike/.test(j)) {
    return { kind: 'brace', glyph: '#', color: '#9fd8ff', verb: 'sets', name: 'the pike' };
  }
  if (b === 'thief' || /Thief/.test(j)) {
    return { kind: 'larceny', glyph: '*', color: '#c9a86a', verb: 'takes', name: 'from the press' };
  }
  if (b === 'bard' || /Bard/.test(j)) {
    return { kind: 'song', glyph: '\u266a', color: '#ffd76a', verb: 'sings', name: 'the line steady' };
  }
  if (who.mount) {
    return { kind: 'charge', glyph: '\u00bb', color: '#e8c268', verb: 'charges', name: 'from the saddle' };
  }
  return { kind: 'press', glyph: '-', color: who.color || '#e8c268', verb: 'presses', name: 'home' };
}

function hasCharge(units) {
  return (units || []).some((u) => u && u.act && u.act.kind === 'charge');
}
function hasSquare(units) {
  return (units || []).some((u) => u && (
    (u.act && (u.act.kind === 'hold' || u.act.kind === 'brace'))
    || (u.form | 0) === FORM.square));
}
// v7.00 — exported for the outsider monster fields: a monster host draws
// its pitched battle with the same machinery the houses use, and the
// reader never sees a lesser spectacle for the tier.
export function beatsFor(left, right, lo, hi) {
  let n = Math.max(lo, Math.min(hi, Math.max(left.length, right.length) + (lo > 3 ? 2 : 0)));
  if (hasCharge(left) || hasCharge(right) || hasSquare(left) || hasSquare(right)) n = Math.max(n, 5);
  if ([...(left || []), ...(right || [])].some((u) => u && u.reserve)) n = Math.max(n, 6);
  return n;
}

/**
 * One figure on a line: glyph, and if they shoot or zap, the mark they
 * brandish and the shot that will cross the gap.
 */
function figureOf(who, fallbackGlyph, fallbackColor) {
  const job = (who && who.job) || '';
  const figArms = (who && (who.arms || who.coat || (who.faction && who.faction.arms))) || null;
  const figColor = (who && who.color) || fallbackColor || '#c9a86a';
  const fig = {
    glyph: (who && who.glyph) || fallbackGlyph || jobGlyph(who) || '#',
    color: figColor,
    name: (who && (who.name || who.job)) || '',
    job,
    brainy: isBrainy(who),
    ranged: false,
    brandish: null,
    shot: null,
    arms: figArms,
    livery: liveryFor(figArms, figColor),
  };
  if (!who) return fig;
  const hold = who.kit && who.kit.worn && who.kit.worn.hold;
  if (hold && hold.launcher) {
    fig.ranged = true;
    const isNaphtha = !!(hold.naphtha || /quick_naphtha|siphon_fuel|vitriol_grenado|sun_naphtha|void_naphtha/i.test(hold.launcher || ''));
    if (isNaphtha) {
      fig.naphtha = hold.naphtha || true;
      const nKind = hold.launcher;
      const isSiphon = nKind === 'siphon_fuel' || hold.kind === 'cheirosiphon';
      const col = hold.color || (nKind === 'vitriol_grenado' ? '#2ecc71' : nKind === 'sun_naphtha' ? '#fff59d' : nKind === 'void_naphtha' ? '#b58fff' : '#ff5522');
      const gl = nKind === 'vitriol_grenado' ? 'ò' : nKind === 'siphon_fuel' ? '≈' : nKind === 'sun_naphtha' ? '☼' : nKind === 'void_naphtha' ? '·' : 'ô';
      fig.brandish = { glyph: gl, color: col, hot: true };
      fig.shot = {
        glyph: gl, color: col,
        kind: nKind, style: isSiphon ? 'beam' : 'arc',
        verb: isSiphon ? 'sprays' : 'hurls',
        name: hold.name || 'naphtha pot',
        device: null, fire: true, naphtha: hold.naphtha || true,
        aoe: nKind === 'sun_naphtha' || nKind === 'void_naphtha' ? 3 : 2,
      };
    } else {
      const isFire = /ember/i.test(hold.kind || '') || /ember|fire|flame/i.test(hold.name || '');
      const isDart = hold.launcher === 'dart';
      const isShot = hold.launcher === 'shot';
      const isBolt = hold.launcher === 'bolt';
      fig.brandish = { glyph: hold.glyph || '}', color: isFire ? '#ff6a2a' : (hold.color || fig.color) };
      const g = isShot ? '*' : isDart ? '-' : isBolt ? '=' : (isFire ? '*' : '\u2500');
      const kind = isFire ? 'fire_arrow' : (isDart ? 'dart' : (isShot ? 'shot' : (isBolt ? 'bolt' : 'arrow')));
      fig.shot = {
        glyph: g, color: isFire ? '#ff6a2a' : (fig.brandish.color || '#c9a86a'),
        kind, style: (isBolt || isDart) ? 'beam' : 'arc',
        verb: isFire ? 'looses burning' : (isDart ? 'blows' : (isShot ? 'slings' : 'looses')),
        name: hold.name || (isFire ? 'fire arrows' : (isDart ? 'the blowgun' : (isShot ? 'the sling' : 'the bow'))),
        device: null,
        fire: isFire,
      };
    }
  }
  const drawn = pickFollowerDevice(who);
  if (drawn && drawn.it) {
    const it = drawn.it;
    fig.ranged = true;
    fig.brainy = true;
    fig.brandish = { glyph: deviceMark(it), color: it.color || '#66e0ff', hot: true };
    const verb = it.device === 'staff' ? 'channels' : it.device === 'rod' ? 'zaps' : 'aims';
    const kind = drawn.kind || (it.device === 'rod' ? 'rod' : (it.device === 'staff' ? 'staff' : (it.device === 'wand' ? 'wand' : 'bolt')));
    fig.shot = {
      glyph: it.glyph || (drawn.kind === 'nova' ? '\u2726' : deviceMark(it)),
      color: it.color || '#66e0ff',
      kind, style: (kind === 'wand' || kind === 'rod' || kind === 'staff' || kind === 'bolt') ? 'beam' : 'arc',
      verb, name: it.name, device: it.device,
    };
  } else if (fig.brainy && !fig.shot) {
    fig.ranged = true;
    fig.shot = defaultBrainyShot(job);
    fig.brandish = { glyph: fig.shot.glyph, color: fig.shot.color, hot: true };
  } else if (!fig.shot && /Naphtha|Siphon|Grenado|Cheirosiphon/i.test(job)) {
    fig.ranged = true;
    fig.naphtha = true;
    const isSiphon = /Siphon/i.test(job);
    fig.brandish = { glyph: isSiphon ? '≈' : 'ô', color: '#ff5522', hot: true };
    fig.shot = {
      glyph: isSiphon ? '≈' : 'ô', color: '#ff5522',
      kind: isSiphon ? 'siphon_fuel' : 'quick_naphtha',
      style: isSiphon ? 'beam' : 'arc',
      verb: isSiphon ? 'sprays' : 'hurls',
      name: isSiphon ? 'liquid fire' : 'quick-naphtha pots',
      device: null, fire: true, naphtha: true, aoe: 2,
    };
  } else if (!fig.shot && /Arch|Bow|Sl|Dart|Blow|Javel|Spear/i.test(job)) {
    fig.ranged = true;
    const isFire = /ember|fire|flame/i.test(job);
    const sling = /Sl/i.test(job);
    const dart = /Dart|Blow/i.test(job);
    const javelin = /Javel|Spear/i.test(job);
    const kind = isFire ? 'fire_arrow' : (dart ? 'dart' : (sling ? 'shot' : (javelin ? 'javelin' : 'arrow')));
    fig.shot = {
      glyph: isFire ? '*' : dart ? '-' : sling ? '*' : javelin ? '/' : '\u2500',
      color: isFire ? '#ff6a2a' : '#c9a86a',
      kind, style: (dart) ? 'beam' : 'arc',
      verb: isFire ? 'looses burning' : dart ? 'blows' : sling ? 'slings' : javelin ? 'hurls' : 'looses',
      name: isFire ? 'fire arrows' : dart ? 'darts' : sling ? 'sling shot' : javelin ? 'javelins' : 'arrows',
      device: null, fire: isFire,
    };
    fig.brandish = { glyph: dart ? '-' : sling ? '*' : javelin ? '/' : '}', color: fig.shot.color };
  }
  fig.act = meleeAct(who);
  return fig;
}

/**
 * YOUR SIDE: the rider first, then the party, then as much of the riding
 * column as will fit. Melee stands at the front of the line (closest to
 * the host); brainy and ranged hang back, because that is how they fight.
 */
export function yourRank(party, muster, mount, o = {}) {
  const front = [];
  const rear = [];
  const put = (fig) => {
    if (!fig) return;
    if (fig.brainy || fig.ranged) rear.push(fig);
    else front.push(fig);
  };
  const riderArms = (o && o.armsA) || null;
  const riderRegalia = {
    banner: true,
    crest: '☼',
    livery: liveryFor(riderArms, '#e8c268'),
    aura: 0.10,
    isCommander: true,
  };
  if (mount) {
    put({
      glyph: mount.glyph || (mount.arcana ? 'ϩ' : 'h'),
      color: mount.color || '#e8c268',
      name: mount.name || 'the mount', job: '', brainy: false, ranged: false,
      brandish: null, shot: null,
      arms: riderArms,
      livery: liveryFor(riderArms, mount.color || '#e8c268'),
      regalia: Object.assign({}, riderRegalia, { livery: liveryFor(riderArms, mount.color || '#e8c268') }),
      isCommander: true,
      act: { kind: 'charge', glyph: '\u00bb', color: mount.color || '#e8c268',
        verb: 'charges', name: 'the horse' },
    });
  } else {
    put({ glyph: '@', color: '#e8c268', name: '', job: '',
      brainy: false, ranged: false, brandish: null, shot: null,
      arms: riderArms,
      livery: liveryFor(riderArms, '#e8c268'),
      regalia: riderRegalia,
      isCommander: true,
      act: { kind: 'press', glyph: '-', color: '#e8c268', verb: 'presses', name: 'home' } });
  }
  const squadSet = new Set();
  for (const c of party || []) {
    if (!c || c.alive === false) continue;
    const cArms = c.arms || (o && o.armsByName && o.armsByName[c.name]) || null;
    const fig = figureOf(Object.assign({}, c, { arms: cArms }), c.glyph || jobGlyph(c), c.color || '#c9a86a');
    const myMen = (muster || []).filter((m) => m && m.alive !== false && (m.squadOf === c.id || m.squadOf === c.name));
    for (const sm of myMen) squadSet.add(sm.id || sm);
    fig.men = Math.max(1 + myMen.length, (c.men | 0) || 1);
    fig.id = c.id;
    put(fig);
  }
  for (const m of muster || []) {
    if (!m || m.alive === false || !m.promoted || m.detachedTo || m.governs) continue;
    if ((party || []).some((p) => p && p.id === m.id)) continue;
    const mArms = m.arms || (o && o.armsByName && o.armsByName[m.name]) || null;
    const fig = figureOf(Object.assign({}, m, { arms: mArms }), m.glyph || jobGlyph(m), m.color || '#e8a86a');
    const myMen = (muster || []).filter((s) => s && s.alive !== false && (s.squadOf === m.id || s.squadOf === m.name));
    for (const sm of myMen) squadSet.add(sm.id || sm);
    fig.men = Math.max(1 + myMen.length, (m.men | 0) || 1);
    fig.id = m.id;
    put(fig);
  }
  const loose = [];
  for (const m of presentOf(party, muster)) {
    if (squadSet.has(m.id || m)) continue;
    loose.push(m);
  }
  const groups = new Map();
  for (const m of loose) {
    const k = m.job || m.name || 'Levy';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(m);
  }
  for (const [k, list] of groups.entries()) {
    const rep = list[0];
    const mArms = rep.arms || (o && o.armsByName && o.armsByName[rep.name]) || null;
    const fig = figureOf(Object.assign({}, rep, { arms: mArms, name: list.length > 1 ? `${k} company` : rep.name }), jobGlyph(rep), '#a8c88a');
    fig.men = list.reduce((acc, m) => acc + Math.max(1, (m.men | 0) || 1), 0);
    fig.id = `muster_co_${k.replace(/\s+/g, '_').toLowerCase()}`;
    put(fig);
  }
  const out = front.concat(rear);
  if (!out.length) out.push({ glyph: '@', color: '#e8c268', arms: riderArms });
  return out.slice(0, SIDE_MAX);
}

/** The foe side: the monsters that are actually in this fight. */
export function foeRank(foes, o = {}) {
  const out = [];
  for (const e of foes || []) {
    if (!e || e.hp <= 0 || e.benign) continue;
    if (out.length >= SIDE_MAX) break;
    const eArms = e.arms || (o && o.armsByName && o.armsByName[e.name]) || (o && o.armsB) || null;
    const count = Math.max(1, (e.men | 0) || (e.strength ? Math.round(e.strength * 4) : (e.raider ? 4 : (e.hp ? Math.max(1, Math.round(e.hp / 3)) : 1))));
    if (e.kit) {
      const fig = figureOf(Object.assign({}, e, { arms: eArms }), e.glyph || e.type || 'k', e.color || '#ff5566');
      fig.men = count;
      out.push(fig);
    } else {
      const beast = BEASTFORMS.everyBeastOn() && !BEASTFORMS.isHumanFoe(e);   // V1243_EVERY_BEAST - the foe's identity rides on its figure
      out.push({
        glyph: e.glyph || e.type || 'k', color: e.color || '#ff5566',
        name: e.name || '', job: '', brainy: false, ranged: false,
        brandish: null, shot: null,
        arms: eArms,
        men: count,
        livery: liveryFor(eArms, e.color || '#ff5566'),
        type: e.type || null, arcana: e.arcana || null,
        dragonKind: e.dragonKind || null,   // V1246_FLYING_DRAGONS
        beast, heads: beast ? count : 0,
      });
    }
  }
  if (!out.length) out.push({ glyph: 'k', color: '#ff5566', men: 1 });
  return out;
}

/**
 * A column-vs-host scene: your column closing on the foe host over a handful
 * of rounds. The OFFICIALLY decided fight is untouched; this is the viewing.
 */
export function columnScene(party, muster, foes, mount, o = {}) {
  const left = yourRank(party, muster, mount, o);
  const right = foeRank(foes, o);
  const beats = beatsFor(left, right, 3, 6);
  const armsA = o.armsA || (o.armsByName && o.armsByName['your column']) || null;
  const armsB = o.armsB || (o.armsByName && o.armsByName['the host']) || null;
  return {
    kind: 'column', scale: SCALE.man,
    nameA: 'your column', nameB: 'the host',
    left, right, beats,
    ink: '#e8c268', foeInk: '#ff5566',
    armsA, armsB, armsByName: o.armsByName || null, // v10.76 — columnScene heraldic arms propagation
    scaleLine: SCALE_LINE.man,
  };
}

/**
 * A house-on-house field, Destiny-of-an-Emperor style: two lines of WING
 * glyphs facing each other, reserves behind, driving a few beats of a great
 * battle. Built from the same `layOut` field the plane already draws.
 */
export function fieldScene(field, a, b, o = {}) {
  const atk = (field.tiles || []).filter((t) => t.side === 'attacker' && !t.broken);
  const def = (field.tiles || []).filter((t) => t.side === 'defender' && !t.broken);
  // v7.08 — THE COAT IS THE UNIFORM. A wing wears its house's field tincture,
  // not a generic orange, so a player looking at the field can tell whose men
  // those are the way anybody on that field could.
  const inkA = houseInk(o.armsA, '#ff8a3c');
  const inkB = houseInk(o.armsB, '#8a9fc0');
  const left = atk.map((t) => wingFigure(t, inkA, COMPANY, t.arms || (o.armsByName && (o.armsByName[t.name] || o.armsByName[t.leader])) || o.armsA || null));
  const right = def.map((t) => wingFigure(t, inkB, COMPANY, t.arms || (o.armsByName && (o.armsByName[t.name] || o.armsByName[t.leader])) || o.armsB || null));
  const beats = beatsFor(left, right, 4, 7);
  const sc = {
    kind: 'field', scale: SCALE.company,
    nameA: a || 'the assailant', nameB: b || 'the defender',
    left, right, beats,
    ink: inkA, foeInk: inkB,
    armsA: o.armsA || null, armsB: o.armsB || null, armsByName: o.armsByName || null,
    scaleLine: SCALE_LINE.company,
  };
  return generalled(sc, atk, def, COMPANY, o);
}

/** A house's field tincture, lifted to something readable on a dark field. */
function houseInk(arms, fallback) {
  if (!arms) return fallback;
  try {
    const ink = mapInk(arms);
    return (ink && ink.hex) || fallback;
  } catch (_) { return fallback; }
}

/** v9.28 — a figure's livery: the coat's two tinctures, or one plain ink. */
function liveryFor(arms, fallback) {
  if (!arms) return { primary: fallback, secondary: fallback, pattern: 'plain', charge: null };
  try { return liveryOf(arms); } catch (_) {
    return { primary: fallback, secondary: fallback, pattern: 'plain', charge: null };
  }
}

/** v11.20 — War Regalia & Standards descriptor for a unit or wing figure. */
export function regaliaOf(who) {
  if (!who) return null;
  if (who.regalia) return who.regalia;
  const isCommander = !!(who.commander || who.isCommander || (who.kind != null && (who.kind | 0) === WING.retinue) || (who.name && /retinue|commander|general/i.test(who.name)));
  const isFlank = !isCommander && !!(who.flank || who.isFlank || (who.form != null && (who.form === FORM.loose || who.form === 'flank')));
  return {
    banner: true,
    crest: isCommander ? '☼' : (isFlank ? '▲' : '♦'),
    livery: who.livery || { primary: who.color || '#ff8a3c', secondary: who.color || '#ff8a3c', pattern: 'plain' },
    aura: isCommander ? 0.10 : (isFlank ? 0.05 : 0),
    isCommander,
    isFlank,
  };
}

/**
 * v7.08 — HAND THE SCENE TO THE GENERALS.
 *
 * The beats used to be a rhythm: charge early, press in the middle, waver at
 * the end, the same shape every time because nobody was deciding anything.
 * When the caller supplies the ground (and, on a plane, the gates near it and
 * whoever might come through them), `generalship.js` FIGHTS the battle and the
 * scene carries the result. Both pictures then read the same plan, so the flat
 * cutaway and the great field never tell two different stories.
 *
 * Fail-soft, deliberately: no ground, or anything thrown, and the scene keeps
 * the old beat rhythm. A battle that will not plan is still a battle to watch.
 */
function generalled(sc, atk, def, perPoint, o) {
  if (!o || !o.ground) return sc;
  try {
    const p = generalPlan(atk, def, {
      ground: o.ground, seed: o.seed | 0, perPoint,
      nameA: sc.nameA, nameB: sc.nameB,
      portals: o.portals | 0, relief: o.relief || [],
    });
    if (!p || !p.rounds.length) return sc;
    sc.plan = p;
    sc.beats = p.beats;
    // Relief arrives DURING the battle, so the line the pictures draw has to
    // be the line the battle ended with, not the one it started with.
    sc.left = p.left.map((u, i) => dressed(sc.left[i], u, sc.ink, sc.armsByName));
    sc.right = p.right.map((u, i) => dressed(sc.right[i], u, sc.foeInk, sc.armsByName));
  } catch (_) { /* the rhythm still tells a story */ }
  return sc;
}

/** A planned unit, wearing the figure the scene already had for it. */
function dressed(fig, u, ink, armsByName) {
  const ownArms = (fig && fig.arms) || u.arms || (armsByName && (armsByName[u.name] || armsByName[u.reliefName])) || null;
  const base = fig || {
    glyph: WING_GLYPH[u.kind | 0] || '#', color: ink,
    name: u.name, job: u.name, brainy: false, ranged: false,
    brandish: null, shot: null, act: null, kind: u.kind, form: u.form,
  };
  const regalia = u.regalia || (fig && fig.regalia) || regaliaOf(u) || (fig && regaliaOf(fig));
  return Object.assign({}, base, {
    men: u.men0, kind: u.kind, form: u.form, reserve: !!u.reserve,
    color: base.color || ink, arms: ownArms,
    // v9.28 — relief wears its OWN house's livery when its coat is known,
    // never the host's by default. Allies are not retainers in borrowed cloth.
    livery: (base.arms === ownArms && base.livery) || liveryFor(ownArms, base.color || ink),
    relief: u.relief || null, reliefName: u.reliefName || null,
    regalia,
    isCommander: regalia ? regalia.isCommander : false,
    isFlank: regalia ? regalia.isFlank : false,
  });
}

/**
 * A company on the great-battle line. Siege, flyers and a loose skirmish
 * are the ranged equivalents at this scale: they volley across the gap
 * the same way a magus zaps from the column.
 */
function wingFigure(t, color, menEach = COMPANY, arms = null) {
  const kind = t.kind | 0;
  const form = t.form | 0;
  const wingName = t.name || (WINGS[kind] && WINGS[kind].name) || 'foot';
  const figColor = t.friend ? '#8fd694' : color;
  const liv = liveryFor(arms || t.arms || null, figColor);
  const isCommander = !!(t.commander || t.isCommander || kind === WING.retinue || (wingName && /retinue|commander|general/i.test(wingName)));
  const isFlank = !isCommander && !!(t.flank || t.isFlank || form === FORM.loose);
  const regalia = t.regalia || {
    banner: true,
    crest: isCommander ? '☼' : (isFlank ? '▲' : '♦'),
    livery: liv,
    aura: isCommander ? 0.10 : (isFlank ? 0.05 : 0),
    isCommander,
    isFlank,
  };
  const fig = {
    glyph: t.glyph || WING_GLYPH[kind] || '#', color: figColor,
    name: wingName, job: wingName, brainy: false, ranged: !!t.ranged,
    brandish: null, shot: null, act: null,
    kind: (t.kind != null ? t.kind : kind), form,
    reserve: form === FORM.reserve || !!t.reserve,
    men: t.men || (Math.max(1, t.strength | 0) * menEach),
    strength: t.strength | 0,
    arms: arms || t.arms || null,
    school: t.school || null, schoolName: t.schoolName || null,   // V1156_FIELD_SCHOOLS — the wing's tradition rides onto the field
    species: t.species || null,   // V1192_NEST_FIGURES — the wing's people ride with it
    company: !!t.company, levyGear: t.company ? null : (t.levyGear || null),   // V1165_LEVY_BLING
    livery: liv,
    regalia,
    isCommander,
    isFlank,
  };
  if (kind === WING.siege) {
    fig.ranged = true;
    fig.shot = { glyph: 'O', color: '#d8c9a8', kind: 'siege', style: 'arc', verb: 'hurls',
      name: 'catapult boulders', device: null };
    fig.brandish = { glyph: '/', color: '#c9a86a' };
    fig.name = 'the siege';
    fig.act = { kind: 'press', glyph: '/', color: '#c9a86a', verb: 'breaks', name: 'the line' };
  } else if (kind === WING.flyers) {
    fig.ranged = true;
    fig.shot = { glyph: '*', color: '#9fd8ff', kind: 'javelin', style: 'arc', verb: 'hurls',
      name: 'javelins from above', device: null };
    fig.brandish = { glyph: '*', color: '#9fd8ff' };
    fig.name = 'the flyers';
    fig.act = { kind: 'stoop', glyph: 'V', color: '#9fd8ff', verb: 'stoop', name: 'from above' };
  } else if (/naphtha|siphon|grenado|cheirosiphon|greek fire/i.test(wingName)) {
    fig.ranged = true;
    fig.naphtha = true;
    const isSiphon = /siphon/i.test(wingName);
    const nKind = isSiphon ? 'siphon_fuel' : 'quick_naphtha';
    const nGlyph = isSiphon ? '≈' : 'ô';
    fig.shot = {
      glyph: nGlyph, color: '#ff5522', kind: nKind,
      style: isSiphon ? 'beam' : 'arc',
      verb: isSiphon ? 'sprays liquid fire' : 'hurls burning naphtha',
      name: isSiphon ? 'pressurized fire stream' : 'naphtha pots',
      device: null, fire: true, naphtha: true, aoe: 2,
    };
    fig.brandish = { glyph: nGlyph, color: '#ff5522', hot: true };
    fig.name = isSiphon ? 'the cheirosiphons' : 'the naphtha throwers';
    fig.act = { kind: 'skirmish', glyph: nGlyph, color: '#ff5522', verb: isSiphon ? 'sprays' : 'hurls', name: 'liquid fire' };
  } else if (form === FORM.loose || t.ranged || /arch|bow|arrow/i.test(wingName)) {
    fig.ranged = true;
    const isFire = /ember|fire|flame/i.test(fig.name || '');
    fig.shot = {
      glyph: isFire ? '*' : '\u2500',
      color: isFire ? '#ff6a2a' : '#c9a86a',
      kind: isFire ? 'fire_arrow' : 'arrow',
      style: 'arc', verb: isFire ? 'rains burning' : 'skirmishes',
      name: isFire ? 'fire arrows' : 'a rain of shot',
      device: null, fire: isFire,
    };
    fig.brandish = { glyph: '}', color: fig.shot.color };
    fig.name = isFire ? 'the fire archers' : 'the skirmishers';
    fig.act = { kind: 'skirmish', glyph: '}', color: fig.shot.color, verb: 'skirmish', name: 'in loose order' };
  } else if (fig.reserve) {
    fig.act = { kind: 'commit', glyph: '+', color, verb: 'commits', name: 'the reserve' };
    fig.name = 'the reserve';
  } else if (kind === WING.horse || form === FORM.wedge) {
    fig.act = { kind: 'charge', glyph: '\u00bb', color: '#e8c268', verb: 'charges', name: 'the wedge' };
    fig.name = kind === WING.horse ? 'the horse' : (fig.name || 'the wedge');
  } else if (form === FORM.square) {
    fig.act = { kind: 'hold', glyph: '\u25a1', color: '#9fd8ff', verb: 'holds', name: 'the square' };
    fig.name = 'the square';
  } else if (form === FORM.column) {
    fig.act = { kind: 'breakthrough', glyph: '>', color, verb: 'breaks through', name: 'the column' };
    fig.name = 'the column';
  } else if (kind === WING.levy) {
    fig.act = { kind: 'waver', glyph: '?', color: '#c9a86a', verb: 'wavers', name: fig.levyGear ? 'the peasant levy' : 'the levy' };
    fig.name = fig.levyGear ? 'the peasant levy' : 'the levy';
  } else if (kind === WING.retinue) {
    fig.act = { kind: 'press', glyph: '&', color: '#ffd76a', verb: 'falls on them', name: "the lord's own" };
    fig.name = "the lord's own";
  } else {
    fig.act = { kind: 'hold', glyph: '_', color, verb: 'holds ground', name: 'the line' };
    fig.name = fig.name || 'the line';
  }
  return fig;
}

/**
 * A HOST. One magnitude up from a company: each glyph is a thousand men
 * or more, the wings of a house army facing each other with the reserve
 * behind. Same grammar as the column — charge, square, volley, commit.
 */
export function hostScene(attacker, defender, a, b, o = {}) {
  const inkA = houseInk(o.armsA, '#ff8a3c');
  const inkB = houseInk(o.armsB, '#8a9fc0');
  const left = (attacker || []).map((w) => wingFigure(w, inkA, HOST, w.arms || (o.armsByName && (o.armsByName[w.name] || o.armsByName[w.leader])) || o.armsA || null));
  const right = (defender || []).map((w) => wingFigure(w, inkB, HOST, w.arms || (o.armsByName && (o.armsByName[w.name] || o.armsByName[w.leader])) || o.armsB || null));
  const menA = left.reduce((n, u) => n + (u.men | 0), 0);
  const menB = right.reduce((n, u) => n + (u.men | 0), 0);
  const beats = beatsFor(left, right, 5, 8);
  const sc = {
    kind: 'host', scale: SCALE.host,
    nameA: a || 'the host', nameB: b || 'the field',
    left, right, beats,
    ink: inkA, foeInk: inkB,
    armsA: o.armsA || null, armsB: o.armsB || null, armsByName: o.armsByName || null,
    menA, menB,
    scaleLine: `${SCALE_LINE.host}. ${menA.toLocaleString()} against ${menB.toLocaleString()}.`,
  };
  // v11.09 — the header counts the field as it was fought: the plan brings the
  // relief on, so the two sides are recounted after it (they were counted before)
  const out = generalled(sc, attacker || [], defender || [], HOST, o);
  const sumMen = (arr) => (arr || []).reduce((n, u) => n + ((u && u.men) | 0), 0);
  out.menA = sumMen(out.left); out.menB = sumMen(out.right);
  // v11.11 — the mark scale follows the headcount on the field (unittypes.markScale),
  // so a 45-man relief fight never claims "each mark is a host — a thousand men or more".
  const ms = markScale(Math.max(out.menA, out.menB));
  const captionScale = SCALE[ms.scale] || SCALE.host;
  out.scale = captionScale === SCALE.man ? SCALE.company : captionScale;
  out.scaleLine = `${SCALE_LINE[captionScale] || SCALE_LINE.host}. ${out.menA.toLocaleString()} against ${out.menB.toLocaleString()}.`;
  return out;
}

/**
 * A WAR. One magnitude up from a host: each glyph is a HOUSE, tens of
 * thousands in the fold. Under the banner a pip for each wing so the
 * shape of the army is still readable. The banner does the dominant act.
 */
export function warScene(sideA, sideB, a, b, o = {}) {
  const inkA = houseInk(o.armsA, '#ffd76a');
  const inkB = houseInk(o.armsB, '#8a9fc0');
  const left = (sideA || []).map((h) => houseFigure(h, inkA));
  const right = (sideB || []).map((h) => houseFigure(h, inkB));
  const menA = left.reduce((n, u) => n + (u.men | 0), 0);
  const menB = right.reduce((n, u) => n + (u.men | 0), 0);
  return {
    kind: 'war', scale: SCALE.war,
    nameA: a || 'the alliance', nameB: b || 'the field',
    left, right,
    beats: Math.max(6, Math.min(8, Math.max(left.length, right.length) + 5)),
    ink: inkA, foeInk: inkB,
    armsA: o.armsA || null, armsB: o.armsB || null, armsByName: o.armsByName || null,
    menA, menB,
    scaleLine: `${SCALE_LINE.war}. ${menA.toLocaleString()} against ${menB.toLocaleString()}.`,
  };
}

function houseFigure(h, color) {
  const army = (h && h.army) || [];
  // v11.06 — the house's own men (armyOf stamps them, unittypes.js); the old
  // strength × HOST stays only for a wing that carries no count
  const men = army.reduce((n, w) => n + ((w.men | 0) > 0 ? (w.men | 0) : Math.max(1, w.strength | 0) * HOST), 0)
    || (h.men | 0) || HOST * 4;
  const pips = army.slice(0, 6).map((w) => ({
    glyph: WING_GLYPH[w.kind | 0] || '#',
    kind: w.kind | 0, form: w.form | 0,
  }));
  const liv = liveryFor(h && h.arms, (h && h.color) || color);
  const proto = army[0] ? wingFigure(army[0], liv.primary, HOST, (h && h.arms) || null) : null;
  const fig = {
    glyph: (h && h.glyph) || '&',
    color: liv.primary, arms: (h && h.arms) || null, livery: liv,
    name: (h && h.name) || 'a house',
    job: 'house', brainy: false, ranged: !!(proto && proto.ranged),
    brandish: proto && proto.brandish, shot: proto && proto.shot,
    act: proto && proto.act,
    men, pips, army,
  };
  // Dominant act: horse/wedge beats square beats siege beats the rest.
  for (const w of army) {
    if ((w.kind | 0) === WING.horse || (w.form | 0) === FORM.wedge) {
      fig.act = { kind: 'charge', glyph: '\u00bb', color: '#e8c268', verb: 'charges', name: 'the horse' };
    }
  }
  for (const w of army) {
    if ((w.form | 0) === FORM.square) {
      fig.act = fig.act && fig.act.kind === 'charge' ? fig.act
        : { kind: 'hold', glyph: '\u25a1', color: '#9fd8ff', verb: 'holds', name: 'the square' };
    }
  }
  return fig;
}

/**
 * Which kinds of act fire on this beat. Pure. The opening is the fielding;
 * then the rear rank looses; then the charge meets the square; then the
 * reserve commits; then somebody holds or wavers.
 */
function beatKinds(scene, beat) {
  const n = Math.max(1, (scene && scene.beats) | 0);
  const b = beat | 0;
  if (b <= 0) return new Set();
  if (b === 1) {
    return new Set(['volley', 'zap', 'loose', 'stoop', 'skirmish', 'song', 'mend', 'nova', 'bolt']);
  }
  if (b === 2) {
    return new Set(['charge', 'vault', 'brace', 'pike', 'hold', 'break']);
  }
  if (b >= n - 1) return new Set(['hold', 'waver', 'press']);
  const hasReserve = [...(scene.left || []), ...(scene.right || [])]
    .some((u) => u && (u.reserve || (u.act && u.act.kind === 'commit')));
  if (hasReserve && b === Math.max(3, n - 2)) {
    return new Set(['commit', 'press', 'breakthrough']);
  }
  return new Set(['press', 'larceny', 'breakthrough', 'volley', 'bolt', 'loose']);
}

/**
 * Who is shooting this beat. Pure: derived from the figures already on
 * the scene. Opening beat they take the field; after that the brainy
 * and the ranged fire every round, and the other line answers on the
 * off-beat if it has anything that reaches.
 */
export function volleysOf(scene, beat) {
  if (!scene || scene.kind === 'parcel') return [];
  const b = beat | 0;
  if (b < 1) return [];
  const shots = [];
  const take = (units, side, force) => {
    for (let i = 0; i < (units || []).length; i++) {
      const u = units[i];
      if (!u || !u.shot) continue;
      if (!force && !(u.brainy || u.ranged)) continue;
      const isFire = !!(u.shot.fire || u.shot.kind === 'fire_arrow' || /fire|flame|ember/i.test(u.shot.name || ''));
      shots.push({
        side, i,
        glyph: u.shot.glyph,
        color: isFire ? '#ff5522' : (u.shot.color || u.color),
        kind: isFire ? 'fire_arrow' : (u.shot.kind || 'arrow'),
        style: u.shot.style || ((u.shot.kind === 'bolt' || u.shot.kind === 'dart' || u.shot.device) ? 'beam' : 'arc'),
        verb: u.shot.verb || 'aims',
        name: u.shot.name || '',
        device: u.shot.device || null,
        fire: isFire,
        who: u.name || u.job || (side === 'left' ? 'the column' : 'the host'),
      });
    }
  };
  take(scene.left, 'left', true);
  if ((b % 2) === 1) take(scene.right, 'right', true);
  return shots;
}

function volleyLine(shots) {
  if (!shots || !shots.length) return '';
  const rank = (s) => s.kind === 'bolt' && s.device ? 4
    : s.kind === 'nova' ? 3
      : s.kind === 'mend' ? 2
        : 1;
  let best = shots[0];
  for (const s of shots) if (rank(s) > rank(best)) best = s;
  const who = best.who || 'a retainer';
  if (best.kind === 'mend') return `${who} ${best.verb} ${best.name}. The line holds.`;
  if (best.kind === 'nova') return `${who} ${best.verb} ${best.name}. The field empties outward.`;
  if (best.device) return `${who} ${best.verb} ${best.name}.`;
  if (shots.length > 1) return `${who} ${best.verb} ${best.name}, and the rear rank joins in.`;
  return `${who} ${best.verb} ${best.name}.`;
}

/**
 * The melee and defence of this beat: charge, square, vault, reserve, the
 * rest. Pure. Horse into a square is the classic, and it is said here.
 */
export function actsOf(scene, beat) {
  if (!scene || scene.kind === 'parcel') return [];
  const b = beat | 0;
  const kinds = beatKinds(scene, b);
  if (!kinds.size) return [];
  const out = [];
  const take = (units, side) => {
    for (let i = 0; i < (units || []).length; i++) {
      const u = units[i];
      if (!u || !u.act) continue;
      const k = u.act.kind;
      if (!kinds.has(k)) continue;
      out.push({
        side, i, kind: k,
        glyph: u.act.glyph, color: u.act.color || u.color,
        verb: u.act.verb, name: u.act.name,
        who: u.name || u.job || (side === 'left' ? scene.nameA : scene.nameB),
      });
    }
  };
  take(scene.left, 'left');
  take(scene.right, 'right');
  // THE CLASSIC. Horse breaks on a square — the rule the Odin opens with.
  if (kinds.has('charge') || kinds.has('hold') || kinds.has('break')) {
    if (hasCharge(scene.left) && hasSquare(scene.right)) {
      const hi = (scene.left || []).findIndex((u) => u && u.act && u.act.kind === 'charge');
      const si = (scene.right || []).findIndex((u) => u && (
        (u.act && (u.act.kind === 'hold' || u.act.kind === 'brace'))
        || (u.form | 0) === FORM.square));
      out.push({
        side: 'left', i: hi < 0 ? 0 : hi, kind: 'break',
        against: si < 0 ? 0 : si,
        glyph: '\u00d7', color: '#ff5566',
        verb: 'breaks on', name: 'the square',
        who: 'the horse',
      });
    }
    if (hasCharge(scene.right) && hasSquare(scene.left)) {
      const hi = (scene.right || []).findIndex((u) => u && u.act && u.act.kind === 'charge');
      const si = (scene.left || []).findIndex((u) => u && (
        (u.act && (u.act.kind === 'hold' || u.act.kind === 'brace'))
        || (u.form | 0) === FORM.square));
      out.push({
        side: 'right', i: hi < 0 ? 0 : hi, kind: 'break',
        against: si < 0 ? 0 : si,
        glyph: '\u00d7', color: '#ff5566',
        verb: 'breaks on', name: 'the square',
        who: 'the horse',
      });
    }
  }
  return out;
}

function actLine(acts) {
  if (!acts || !acts.length) return '';
  const rank = (a) => a.kind === 'break' ? 6
    : a.kind === 'charge' || a.kind === 'vault' ? 5
      : a.kind === 'hold' || a.kind === 'brace' ? 4
        : a.kind === 'commit' ? 3
          : a.kind === 'stoop' || a.kind === 'breakthrough' ? 2
            : 1;
  let best = acts[0];
  for (const a of acts) if (rank(a) > rank(best)) best = a;
  const who = best.who || 'a wing';
  if (best.kind === 'break') return `Horse breaks on the square.`;
  if (best.kind === 'charge') return `${who} ${best.verb}. ${best.name}.`;
  if (best.kind === 'hold' || best.kind === 'brace') {
    return `${who} ${best.verb} ${best.name}.`;
  }
  if (best.kind === 'commit') return `${who} commits. The reserve is in it now.`;
  if (best.kind === 'vault') return `${who} vaults clean over the field.`;
  if (best.kind === 'waver') return `${who} wavers. The levy is going.`;
  return `${who} ${best.verb} ${best.name}.`;
}

/**
 * PROJECT A BEAT. `beat` is the round index (0-based). Pure — returns what a
 * given round looks like and says, so the caller only has to draw it.
 */
export function step(scene, beat) {
  if (!scene) return { done: true, msg: '', shots: [], acts: [] };
  // v7.08 — WHERE A BATTLE WAS ACTUALLY FOUGHT, TELL THAT ONE. The plan
  // carries every round's orders, positions, casualties and nerve; the beat
  // rhythm below is what a scene falls back to when nobody generalled it.
  if (scene.plan) {
    const f = generalFrame(scene.plan, beat);
    if (f) {
      f.msg = generalLine(scene.plan, f.beat, scene.nameA, scene.nameB)
        || `${scene.nameA} and ${scene.nameB} close.`;
      if (f.beat === 0 && scene.scaleLine && scene.scale !== SCALE.man) {
        f.msg = `${scene.nameA} take the field. ${scene.scaleLine}`;
      }
      f.scene = scene;
      return f;
    }
  }
  const b = Math.max(0, Math.min(scene.beats - 1, beat | 0));
  const closing = Math.min(1, (b + 1) / Math.max(1, scene.beats));  // 0..1 toward contact
  const strike = (b % 2 === 0);
  const shots = volleysOf(scene, b);
  const acts = actsOf(scene, b);
  let msg;
  if (scene.kind === 'parcel' && scene.lines && scene.lines.length) {
    // A parcel ceremony speaks its own beats: the Surveyor's sheet, the
    // plate, the promise, the taking. `lines` is the script.
    msg = scene.lines[Math.min(b, scene.lines.length - 1)];
  } else if (b === 0) {
    msg = scene.scaleLine && scene.scale !== SCALE.man
      ? `${scene.nameA} take the field. ${scene.scaleLine}`
      : `${scene.nameA} take the field.`;
  } else if (b >= scene.beats - 1) {
    const said = actLine(acts.filter((a) => a.kind === 'hold' || a.kind === 'waver'));
    msg = said || (strike
      ? `${scene.nameB} give ground.` : `${scene.nameA} hold the field.`);
  } else {
    msg = actLine(acts) || volleyLine(shots) || (strike
      ? `${scene.nameA} press a blow home.` : `${scene.nameB} answer in kind.`);
  }
  return { beat: b, closing, strike, msg, shots, acts, done: b >= scene.beats - 1, scene };
}

/**
 * A PARCEL CEREMONY — the ascent made watchable. v6.65.
 *
 * The same machine as the column and the field, turned to a different event:
 * ground changing hands. A promise sworn, a sitting entered, a conquest
 * carried, a parcel lost. `kind` is the event and `o` names the players:
 *
 *   promised   a lord's word — they will speak for you
 *   granted    the Surveyor enters a parcel (a claim, a purchase, a dowry)
 *   conquered  the Lists take ground off a beaten house
 *   lost       the board came for you, and a parcel is gone
 *   folded     new ground folded into a parcel you already hold
 */
export function parcelScene(kind, o = {}) {
  const holder = o.holder || 'the Surveyor';
  const plane = o.plane || 'a parcel';
  const by = o.by || '';
  const mine = [{ glyph: '@', color: '#e8c268' }, { glyph: 'h', color: '#c9a86a' }];
  switch (kind) {
    case 'promised': {
      const lord = o.lord || 'a lord';
      return {
        kind: 'parcel', parcelKind: 'promised',
        nameA: `${lord} give their word`, nameB: 'you',
        left: [{ glyph: '&', color: '#ffd76a' }],
        right: [{ glyph: '@', color: '#e8c268' }],
        beats: 3, ink: '#ffd76a', foeInk: '#e8c268',
        lines: [
          `${lord} give their word, in front of witnesses.`,
          `\u201cThe Surveyor will hear you, and I will say it.\u201d`,
          `The next sitting you claim carries their name.`,
        ],
      };
    }
    case 'granted': {
      return {
        kind: 'parcel', parcelKind: 'granted',
        nameA: `${holder} enter the parcel`, nameB: 'you',
        left: [{ glyph: 'S', color: '#c9a86a' }, { glyph: '\u2302', color: '#8fd6c8' }],
        right: mine,
        beats: 4, ink: '#c9a86a', foeInk: '#e8c268',
        lines: [
          `${holder} opens the sheet.`,
          `${plane} is entered${by ? ` ${by}` : ''}.`,
          `The plate is cut with your name beside it.`,
          `You hold ground.`,
        ],
      };
    }
    case 'conquered': {
      const foe = o.foe || 'the beaten house';
      return {
        kind: 'parcel', parcelKind: 'conquered',
        nameA: `you take the ground`, nameB: foe,
        left: mine,
        right: [{ glyph: '&', color: '#ff5566' }, { glyph: '\u2302', color: '#8a6a4a' }],
        beats: 4, ink: '#e8c268', foeInk: '#ff5566',
        lines: [
          `${foe} yield in front of the field.`,
          `${plane} is yours${by ? `, ${by}` : ''}.`,
          `The Surveyor re-cuts the plate.`,
          `It is conquest, and the board reads it as one.`,
        ],
      };
    }
    case 'lost': {
      const taker = o.taker || 'a rival house';
      return {
        kind: 'parcel', parcelKind: 'lost',
        nameA: `${taker} come for the parcel`, nameB: 'you',
        left: [{ glyph: '&', color: '#ff8a8a' }, { glyph: '\u2302', color: '#8a6a4a' }],
        right: mine,
        beats: 3, ink: '#ff8a8a', foeInk: '#e8c268',
        lines: [
          `${taker} have come for ${plane}.`,
          `It was yours, and it is not now.`,
          `The plate is re-cut without you.`,
        ],
      };
    }
    case 'folded': {
      return {
        kind: 'parcel', parcelKind: 'folded',
        nameA: `the new ground is joined`, nameB: 'your parcel',
        left: [{ glyph: '\u2302', color: '#8fd6c8' }, { glyph: '+', color: '#c9a86a' }],
        right: mine,
        beats: 3, ink: '#8fd6c8', foeInk: '#e8c268',
        lines: [
          `The ground you took is joined to the parcel you hold there.`,
          `${plane} is stronger for it.`,
          `One sheet, one plate, one name.`,
        ],
      };
    }
    // v6.67 — THE PLANE ITSELF. Two ceremonies for the middle of the game:
    // a parcel folded out to all nine of its plane (STANCHIAR — the
    // stanchion answers to one hall) and a rider holding across planes
    // (MARCHER). Both are House Major; both are watched.
    case 'stanchiar': {
      const lord = o.lord || 'the Surveyor';
      return {
        kind: 'parcel', parcelKind: 'stanchiar',
        nameA: `the plane is closed`, nameB: 'the stanchion',
        left: [{ glyph: '\u2302', color: '#ffd76a' }, { glyph: '\u2020', color: '#8fd6c8' }],
        right: [{ glyph: 'S', color: '#c9a86a' }, { glyph: '\u2302', color: '#8a6a4a' }],
        beats: 4, ink: '#ffd76a', foeInk: '#8a6a4a',
        lines: [
          `The last parcel of ${plane} is folded in.`,
          `${lord} turns the sheet to the ninth and last entry.`,
          `The stanchion of ${plane} answers to one hall now.`,
          `It answers to you. A Stanchiar is made.`,
        ],
      };
    }
    case 'marcher': {
      return {
        kind: 'parcel', parcelKind: 'marcher',
        nameA: `you hold across`, nameB: 'the marches',
        left: [{ glyph: '@', color: '#e8c268' }, { glyph: '\u2020', color: '#8fd6c8' }],
        right: [{ glyph: '\u2302', color: '#8a6a4a' }, { glyph: '\u2020', color: '#8a6a4a' }],
        beats: 4, ink: '#e8c268', foeInk: '#8a6a4a',
        lines: [
          `A third of a second plane, and the ground holds.`,
          `The marches answer to you on both sides of the gate.`,
          `The Surveyor files the style: a Marcher.`,
          `You hold across the planes, and the board has to read it.`,
        ],
      };
    }
    // v10.83 — the house and the Assize are watched. Hearing is not the Seat.
    case 'housed': {
      return {
        kind: 'parcel', parcelKind: 'housed',
        nameA: 'a house is filed', nameB: 'you',
        left: [{ glyph: 'S', color: '#c9a86a' }, { glyph: '\u2302', color: '#ffd76a' }],
        right: mine,
        beats: 4, ink: '#ffd76a', foeInk: '#e8c268',
        lines: [
          'The Surveyor closes the book on the parcels you hold.',
          'A house is a name the halls have to answer.',
          'Your arms are entered, and the bar grows a page for them.',
          'You are a house. The towns can hear you now.',
        ],
      };
    }
    case 'assize': {
      return {
        kind: 'parcel', parcelKind: 'assize',
        nameA: 'the Assize will hear you', nameB: 'the Seat',
        left: mine,
        right: [{ glyph: '\u2696', color: '#e8c268' }, { glyph: 'S', color: '#c9a86a' }],
        beats: 4, ink: '#e8c268', foeInk: '#c9a86a',
        lines: [
          'The count of your ground has reached what the Assize named.',
          'The Assize will hear a claim. Hearing is not the Seat.',
          'The four roads are on the table. Walk one before you press.',
          'You stand of the Assize. The Seat is still a contest.',
        ],
      };
    }
    default:
      return { kind: 'parcel', parcelKind: 'granted', nameA: holder, nameB: 'you',
        left: [{ glyph: '\u2302', color: '#8fd6c8' }], right: mine,
        beats: 3, ink: '#8fd6c8', foeInk: '#e8c268',
        lines: [`${plane} is entered.`, `You hold ground.`] };
  }
}

// v10.85 — a ceremony says it is a ceremony. What each parcel ceremony is
// called on its page, and what it changed, in plain words.
export const PARCEL_TITLE = {
  promised: 'A PROMISE OF LAND',
  granted: 'LAND GRANTED',
  conquered: 'LAND CONQUERED',
  lost: 'LAND LOST',
  folded: 'LAND JOINED',
  stanchiar: 'A PLANE CLOSED',
  marcher: 'A MARCHER IS MADE',
  housed: 'A HOUSE IS FILED',
  assize: 'THE ASSIZE WILL HEAR YOU',
};

export const PARCEL_MEANS = {
  promised: 'A lord will speak for you. Your next land claim carries their name.',
  granted: 'You now hold this parcel of land. It counts toward your rank.',
  conquered: 'You took this land from a beaten house. It is yours now, and the houses count it as conquest.',
  lost: 'A rival house took this parcel from you. It no longer counts as yours.',
  folded: 'New ground was joined to a parcel you already hold there.',
  stanchiar: 'You hold every parcel of this plane. Its stanchion answers to you.',
  marcher: 'You hold ground on more than one plane. You are styled a Marcher.',
  housed: 'Your land makes you a House. Towns will hear your claims now.',
  assize: 'You hold enough land for the Assize to hear a claim to the Seat. Being heard is not winning it.',
};

/** The page's title and plain meaning for a parcel ceremony, or null for a fight. */
export function ceremonyOf(scene) {
  if (!scene || scene.kind !== 'parcel') return null;
  const k = scene.parcelKind;
  return {
    title: PARCEL_TITLE[k] || 'LAND CHANGES HANDS',
    means: PARCEL_MEANS[k] || 'Land has changed hands. This only shows it.',
  };
}

/** The count of the side, so the HUD can name it. */
export function sideCounts(scene) {
  return { a: (scene && scene.left ? scene.left.length : 0),
           b: (scene && scene.right ? scene.right.length : 0) };
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  // v10.85 — a ceremony says it is a ceremony: every parcel kind has its title and meaning.
  for (const k of ['promised', 'granted', 'conquered', 'lost', 'folded', 'stanchiar', 'marcher', 'housed', 'assize']) {
    const cer = ceremonyOf(parcelScene(k, { plane: 'a parcel' }));
    if (!cer || cer.title !== PARCEL_TITLE[k] || !PARCEL_MEANS[k]) problems.push(`the ${k} ceremony has no plain title or meaning`);
  }
  if (ceremonyOf({ kind: 'column' })) problems.push('a fight was read as a ceremony');
  const mount = { glyph: 'h', color: '#e8c268' };
  const party = [{ id: 'o', job: 'Serjeant', glyph: 'o', color: '#c9a86a', alive: true }];
  const muster = [
    { id: 'm1', job: 'Spear', alive: true, atk: 3 },
    { id: 'm2', job: 'Archer', alive: true, atk: 3 },
    { id: 'm3', job: 'Slinger', alive: true, atk: 3 },
  ];

  // A column scene has both sides, enough beats, and starts with a look.
  const s = columnScene(party, muster, [{ glyph: 'k', color: '#f55', hp: 5 }], mount);
  if (!s.left.length || !s.right.length) problems.push('a column scene lost a side');
  if (s.beats < 3) problems.push('too few beats to call it a fight');
  const st = step(s, 0);
  if (st.done) problems.push('the first beat is already done');
  if (!st.msg) problems.push('the first beat says nothing');
  if (!/field/.test(st.msg)) problems.push('the opening does not say they take the field');

  // Pure: same beat, same read, twice.
  const a = step(s, 2);
  const b = step(s, 2);
  if (JSON.stringify(a) !== JSON.stringify(b)) problems.push('step is not pure');

  // The last beat finishes.
  if (!step(s, s.beats + 5).done) problems.push('the cutaway never ends');

  // A field scene reads as two house armies, wing against wing.
  const field = {
    tiles: [
      { side: 'attacker', glyph: '#', broken: false }, { side: 'attacker', glyph: 'V', broken: false },
      { side: 'defender', glyph: '%', broken: false }, { side: 'defender', glyph: 'T', broken: false },
    ],
  };
  const fs = fieldScene(field, 'A', 'B');
  if (fs.kind !== 'field' || fs.nameA !== 'A' || fs.nameB !== 'B') problems.push('field scene lost its houses');
  if (fs.left.length !== 2 || fs.right.length !== 2) problems.push('field scene miscounted the wings');

  // v6.87 — A MAGUS BRINGS THE WAND TO THE CUTAWAY, and the beat shows it.
  {
    const mage = {
      id: 'w', job: 'Magus', glyph: 'w', color: '#66e0ff', alive: true, behavior: 'mage',
      kit: {
        worn: { hold: { launcher: 'shot', glyph: '}', name: 'a scholar\u2019s sling' } },
        pack: [{ device: 'wand', glyph: '-', color: '#ff8a3c', name: 'a wand of cinders',
          effect: { kind: 'bolt' }, charges: 4 }],
      },
    };
    const col = columnScene([mage], [], [{ glyph: 'k', color: '#f55', hp: 5 }], mount);
    const fig = (col.left || []).find((u) => u.brainy || u.job === 'Magus');
    if (!fig) problems.push('a magus is not on the cutaway line');
    else if (!fig.shot || fig.shot.kind !== 'bolt') problems.push('a magus does not bring his wand to the cutaway');
    else if (!fig.brandish) problems.push('a magus does not brandish on the cutaway');
    const fire = step(col, 1);
    if (!(fire.shots || []).some((s) => s.kind === 'bolt')) {
      problems.push('the magus does not zap across the cutaway');
    }
    if (!/wand|aims|cinders/.test(fire.msg || '')) {
      problems.push('the beat does not say the wand was drawn');
    }
    const fire2 = step(col, 1);
    if (JSON.stringify(fire) !== JSON.stringify(fire2)) problems.push('volley step is not pure');
    if ((step(col, 0).shots || []).length) problems.push('they zap before they take the field');
    const healer = { id: 'h', job: 'Healer', glyph: 'h', color: '#8fd694', alive: true, behavior: 'healer' };
    const hcol = columnScene([healer], [], [{ glyph: 'k', hp: 5 }], mount);
    const hfig = (hcol.left || []).find((u) => u.job === 'Healer');
    if (!hfig || !hfig.shot || hfig.shot.kind !== 'mend') {
      problems.push('a chirurgeon does not bring the staff to the cutaway');
    }
    const siegeField = { tiles: [
      { side: 'attacker', glyph: 'T', kind: 3, form: 0, broken: false },
      { side: 'defender', glyph: '#', kind: 0, form: 0, broken: false },
    ] };
    const siege = fieldScene(siegeField, 'A', 'B');
    if (!(siege.left[0] && siege.left[0].ranged && siege.left[0].shot)) {
      problems.push('siege does not volley on the pitched field');
    }
    if (!(step(siege, 1).shots || []).length) problems.push('the pitched field fires no shot');
    if ((step(parcelScene('granted'), 1).shots || []).length) {
      problems.push('a parcel ceremony loosed a volley');
    }

    // v6.88 — CHARGE, SQUARE, HOST, WAR.
    const horse = [{ kind: WING.horse, form: FORM.wedge, strength: 8 }];
    const square = [{ kind: WING.foot, form: FORM.square, strength: 10 }];
    const hs = hostScene(horse, square, 'A', 'B');
    if (hs.scale !== SCALE.host) problems.push('a host is not a host');
    if (!(hs.left[0] && hs.left[0].act && hs.left[0].act.kind === 'charge')) {
      problems.push('horse does not charge on the host line');
    }
    if (!(hs.right[0] && hs.right[0].act && hs.right[0].act.kind === 'hold')) {
      problems.push('the square does not hold on the host line');
    }
    const clash = step(hs, 2);
    if (!(clash.acts || []).some((a) => a.kind === 'break')) {
      problems.push('horse did not break on the square');
    }
    if (!/square|breaks/.test(clash.msg || '')) {
      problems.push('the clash does not say the charge broke: ' + clash.msg);
    }
    if ((hs.menA | 0) < HOST) problems.push('a host wing is smaller than a host');
    const smallHs = hostScene(
      [{ kind: WING.horse, form: FORM.wedge, strength: 2, men: 18 }],
      [{ kind: WING.foot, form: FORM.line, strength: 3, men: 32 }],
      'SmallA', 'SmallB');
    if (!/is a man/.test(smallHs.scaleLine) || /thousand men/.test(smallHs.scaleLine)) {
      problems.push(`a 32-man relief fight read as ${smallHs.scale}: ${smallHs.scaleLine}`);
    }
    const war = warScene(
      [{ name: 'Flint', army: horse.concat(square) }],
      [{ name: 'Ash', army: [{ kind: WING.foot, form: FORM.line, strength: 6 }] }],
      'Flint', 'Ash');
    if (war.scale !== SCALE.war) problems.push('a war is not a war');
    if (!war.left[0] || !war.left[0].pips || war.left[0].pips.length < 2) {
      problems.push('a house banner does not show its wings');
    }
    const lancer = { id: 'L', job: 'Lancer', glyph: 'L', color: '#c39bff',
      alive: true, behavior: 'lancer' };
    const lcol = columnScene([lancer], [], [{ glyph: 'k', hp: 5 }], mount);
    const lfig = (lcol.left || []).find((u) => u.job === 'Lancer');
    if (!lfig || !lfig.act || lfig.act.kind !== 'vault') {
      problems.push('a leaper does not vault on the cutaway');
    }
    const vaulted = step(lcol, 2);
    if (!(vaulted.acts || []).some((a) => a.kind === 'vault')) {
      problems.push('the leaper does not vault on the charge beat');
    }
    if ((step(hs, 2).acts || []).length && JSON.stringify(step(hs, 2)) !== JSON.stringify(step(hs, 2))) {
      problems.push('host step is not pure');
    }
  }

  // v9.28 — LIVERY AND STYLED SHOTS REACH THE SCENE.
  {
    const arms = {
      field: { hex: '#a92b32', name: 'Gules', metal: false }, field2: null,
      partition: { id: 'perpale' },
      ordinaryTincture: { hex: '#e8c268', name: 'Or', metal: true },
      chargeName: 'lion',
      chargeTincture: { hex: '#e6e9ee', name: 'Argent', metal: true },
    };
    const lhs = hostScene(
      [{ kind: WING.siege, form: FORM.line, strength: 5 }],
      [{ kind: WING.foot, form: FORM.line, strength: 5 }], 'A', 'B', { armsA: arms });
    if (!lhs.left[0].livery
      || lhs.left[0].livery.primary === lhs.left[0].livery.secondary) {
      problems.push('a host wing does not wear its house livery');
    }
    if (!(step(lhs, 1).shots || []).some((x) => x.style === 'arc')) {
      problems.push('a siege volley has no lobbed style');
    }
    const mage2 = {
      id: 'w2', job: 'Magus', glyph: 'w', alive: true, behavior: 'mage',
      kit: { worn: {}, pack: [{ device: 'wand', glyph: '-', name: 'a wand of cinders', effect: { kind: 'bolt' }, charges: 2 }] },
    };
    const mcol = columnScene([mage2], [], [{ glyph: 'k', hp: 5 }], mount);
    if (!(step(mcol, 1).shots || []).some((x) => x.style === 'beam')) {
      problems.push('a wand shot has no beam style');
    }
  }

  // Broken wings stand back — they are not on the line any more.
  const bfield = { tiles: [
    { side: 'attacker', glyph: '#', broken: true }, { side: 'attacker', glyph: 'V', broken: false },
    { side: 'defender', glyph: '%', broken: false },
  ] };
  if (fieldScene(bfield, 'A', 'B').left.length !== 1) problems.push('a broken wing stayed on the line');

  // A parcel ceremony is a scene with a script, and every kind has one.
  for (const kind of ['promised', 'granted', 'conquered', 'lost', 'folded', 'stanchiar', 'marcher', 'housed', 'assize']) {
    const p = parcelScene(kind, { plane: 'Parcel IX of Verdure', lord: 'Lord X', taker: 'House Y', foe: 'House Z' });
    if (!p.left.length || !p.right.length) problems.push(kind + ' scene lost a side');
    if (p.beats < 3) problems.push(kind + ' scene has too few beats');
    const first = step(p, 0);
    if (first.done) problems.push(kind + ' scene ends before it starts');
    if (!first.msg) problems.push(kind + ' scene says nothing');
    if (p.lines && p.lines.length !== p.beats) problems.push(kind + ' script and beats disagree');
    if (!step(p, p.beats + 5).done) problems.push(kind + ' scene never ends');
  }
  // v6.67 — the Stanchiar and Marcher scenes say what they are, somewhere in
  // their own script (the stanchion line lands on beat 2, not beat 1).
  const scriptWords = (kind) => (parcelScene(kind).lines || []).join(' ');
  if (!/stanchion/.test(scriptWords('stanchiar'))) {
    problems.push('a stanchiar scene does not mention the stanchion');
  }
  if (!/marches/.test(scriptWords('marcher'))) {
    problems.push('a marcher scene does not mention the marches');
  }
  if (!/house/i.test(scriptWords('housed'))) problems.push('a housed scene does not say house');
  if (!/Assize/.test(scriptWords('assize'))) problems.push('an assize scene does not name the Assize');
  if (/Seat is still a contest/.test(scriptWords('housed'))) problems.push('a house was told it had the Seat');
  // The script wins over the generic fight wording: beat 0 opens with the
  // Surveyor's sheet, not a battle cry.
  if (!/Surveyor|yield|re-cut|word/.test(step(parcelScene('granted'), 0).msg)) {
    problems.push('a parcel scene did not speak its own script');
  }

  return problems;
}

export default {
  columnScene, fieldScene, hostScene, warScene, parcelScene,
  step, volleysOf, actsOf, yourRank, foeRank, sideCounts,
  SCALE, SCALE_LINE, HOST, selfCheck,
};

