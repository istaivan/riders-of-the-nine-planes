// ============================================================================
// MOUNT YANK & SADDLE-BOND SEVERANCE — V1249_MOUNT_YANK
//
// Douglas (2026-11-19):
//   - When a cavalier must be yanked off a wrongly held mount, play a planned
//     visual cutscene showing them surrounded and separated from the beast.
//   - Show and explain in text:
//       1. INFERIOR MOUNT -> psychic injury as the saddle-bond clashes with a
//          lesser beast (mechanical psychic shock debuff until cured).
//       2. UNBONDED -> brutally left unconnected to any mount, bleeding out
//          life-force to fatal severance.
//       3. CHIVALROUS MERCY -> if the cavalier is generally well respected
//          highly, even enemies refuse to leave them bleeding life-force and
//          leave a harmless courtesy mount instead.
//       4. ALLIED EXCESS MOUNT -> if the cavalier's own side has an excess
//          mount, company chirurgeons medically re-attach the cavalier to it
//          and the cavalier feels better (clears psychic trauma, heals HP).
//
// Additive, headless-safe (2D canvas only, zero DOM deps), zero fabrication
// (respect, claimant house, mount, retinue, and excess remounts come strictly
// from live Game state). Master knob: setMountYank(false) -> 12.48 parity.
// ============================================================================

import * as ARC from './arcscenes.js';
import { MOUNTS, PLANES } from './data.js';

export const MARK = 'V1249_MOUNT_YANK';

let ENABLED = true;
export function setMountYank(v) { ENABLED = !!v; return ENABLED; }
export function mountYankOn() { return ENABLED; }

export const OUTCOMES = Object.freeze(['reattached', 'chivalrous', 'inferior', 'unbonded']);

/** Timeline in seconds: Beat 1 surround, Beat 2 yank/snap, Beat 3 aftermath & explanation. */
export const TIMELINE = Object.freeze({
  surround: 2.0,
  yank: 2.0,
  aftermath: 3.4,
});
export const TOTAL_SECONDS = TIMELINE.surround + TIMELINE.yank + TIMELINE.aftermath;

// Replacement mount templates for the three surviving branches.
export const INFERIOR_MOUNT = Object.freeze({
  id: 'spavined-nag',
  name: 'Spavined Toll-Jade',
  glyph: 'h',
  color: '#8f7d69',
  hp: 16,
  momMax: 2,
  gait: 3,
  seat: 2,
  spellPow: 0,
  arcana: 'iron',
  inferior: true,
  note: 'A broken-winded inferior jade forced under the cavalier; its dull gait grates violently against a Planar Rider’s saddle-nerve.',
});

export const HARMLESS_MOUNT = Object.freeze({
  id: 'courtesy-cob',
  name: 'Abbey Palfrey (Harmless)',
  glyph: 'p',
  color: '#d9e0e8',
  hp: 24,
  momMax: 3,
  gait: 4,
  seat: 4,
  spellPow: 0,
  arcana: 'verdure',
  harmless: true,
  note: 'A docile, unarmed courtesy palfrey left by enemies who honour your name — slow for war, yet enough to seal the bond and stop life-force bleed.',
});

export const EXCESS_REMOUNT = Object.freeze({
  id: 'train-remount',
  name: 'Company Remount',
  glyph: 'H',
  color: '#c8b07e',
  hp: 32,
  momMax: 4,
  gait: 6,
  seat: 6,
  spellPow: 2,
  arcana: 'verdure',
  reattached: true,
  note: 'An excess mount from the company baggage train, medically spliced to the cavalier’s saddle-bond by the company chirurgeon.',
});

// ----------------------------------------------------------------------------
// REAL RESPECT & EXCESS-MOUNT ASSESSMENT (zero fabrication).
// ----------------------------------------------------------------------------

/** Measure general Great Game respect directly from real Game fields. */
export function assessRespect(g, claimant = null) {
  const renown = g && typeof g.renown === 'function' ? (g.renown() | 0) : ((g && g.renownScore) | 0);
  const lords = (g && g.greatGame && Array.isArray(g.greatGame.lords)) ? g.greatGame.lords : [];
  let sumFav = 0, friendly = 0, hostile = 0;
  for (const l of lords) {
    if (!l) continue;
    const fav = l.favour | 0;
    sumFav += fav;
    if (fav >= 10 || l.pact) friendly++;
    if (fav <= -15 || l.blamesPlayer) hostile++;
  }
  const avgFavour = lords.length ? sumFav / lords.length : 0;
  const virtue = ((g && g.generousYields) | 0) * 6
    + ((g && g.returnedKit) | 0) * 4
    + ((g && g.townGiftsGiven) | 0) * 3;
  const outlawed = !!(g && g.ascent && g.ascent.outlawed);
  const stain = ((g && g.gearRefusals) | 0) * 7
    + ((g && g.rashTownPresses) | 0) * 6
    + ((g && g.bounty) | 0) * 8
    + (outlawed ? 18 : 0);
  const claimantFav = claimant ? (claimant.favour | 0) : 0;
  const score = Math.round(renown * 0.65 + avgFavour * 1.1 + friendly * 5 + virtue - stain - hostile * 4 + (claimantFav >= 0 ? 4 : Math.max(-12, claimantFav * 0.35)));
  const respected = score >= 36;
  const reviled = score < 14;
  return {
    score,
    renown,
    avgFavour: Math.round(avgFavour),
    friendly,
    hostile,
    virtue,
    stain,
    respected,
    reviled,
    band: respected ? 'HIGHLY RESPECTED' : reviled ? 'UNRESPECTED / REVILED' : 'CONTESTED STANDING',
  };
}

/** Count excess mounts available on the cavalier's own side (train remounts). */
export function excessMountCount(g) {
  if (!g) return 0;
  const train = (g.stores && (g.stores.remounts | 0)) || 0;
  return Math.max(0, train);
}

/** Pick the authentic outcome from real state (unless explicitly forced for a medical cure / test). */
export function chooseOutcome(g, opts = {}) {
  if (opts.forceOutcome && OUTCOMES.includes(opts.forceOutcome)) return opts.forceOutcome;
  const excess = opts.excessMounts != null ? (opts.excessMounts | 0) : excessMountCount(g);
  if (excess >= 1) return 'reattached';
  const rep = assessRespect(g, opts.claimant || null);
  if (rep.respected) return 'chivalrous';
  if (opts.forced && rep.reviled) return 'unbonded';
  return 'inferior';
}

// ----------------------------------------------------------------------------
// EXPLANATORY TEXT COMPOSER (Douglas: "explanations for all this in text")
// ----------------------------------------------------------------------------

function buildNarrative(outcome, ctx) {
  const rider = ctx.riderName || 'the Cavalier';
  const oldName = (ctx.oldMount && ctx.oldMount.name) || 'the disputed steed';
  const claimant = ctx.claimantName || 'the claiming House';
  const rep = ctx.respect;
  const prov = ctx.reason || 'a disputed claim of ownership';

  switch (outcome) {
    case 'reattached':
      return {
        title: 'SEPARATED — AND MEDICALLY RE-ATTACHED',
        badge: 'EXCESS MOUNT · MEDICAL RE-ATTACHMENT',
        badgeColor: '#5ee8a2',
        beats: {
          surround: `${claimant}'s lancers close a tight ring around ${rider} and ${oldName} (${prov}).`,
          yank: `Gauntleted hands haul ${rider} from the saddle; the bright tether snaps with a blinding crack as ${oldName} is led away.`,
          aftermath: `Your own baggage train rushes an excess remount forward. The company chirurgeon splices the severed saddle-nerve — ${rider} breathes deep and feels markedly better.`,
        },
        explanation: [
          `WHY THIS HAPPENED: ${claimant} enforced their claim on ${oldName}, surrounding and separating ${rider} from the saddle. A Planar Cavalier's life-force runs through the mount-bond; tearing it open causes acute psychic shock and vital bleed.`,
          `ALLIED RECOVERY: Because your own side held ${ctx.excessCount} excess mount${ctx.excessCount === 1 ? '' : 's'} in the train, your retainers led a fresh Company Remount into the breach and medically re-attached the saddle-nerve before severance set in.`,
          `EFFECT: 1 train remount expended · Psychic Shock cleared · Vitality restored (+30% HP) — ${rider} is stable, mounted, and feels better.`,
        ],
      };

    case 'chivalrous':
      return {
        title: 'UNSEATED — SPARED BY CHIVALROUS RESPECT',
        badge: `HIGH RESPECT (${rep.score}) · HARMLESS COURTESY MOUNT`,
        badgeColor: '#76d4ff',
        beats: {
          surround: `${claimant}'s riders encircle ${rider} and ${oldName} (${prov}), lances levelled to prevent flight.`,
          yank: `${rider} is dragged clear of ${oldName}. The saddle-bond shears open, venting crimson threads of raw life-force into the air.`,
          aftermath: `Their captain halts the troopers in reluctant salute: "${rider}'s name is honoured across the March." They leave a harmless Abbey Palfrey so the life-force bleed seals shut.`,
        },
        explanation: [
          `WHY THIS HAPPENED: ${claimant} reclaimed ${oldName}, separating ${rider} from the wrongly held beast. With no spare mount in your own train, an unbonded cavalier would ordinarily bleed out their life-force.`,
          `ENEMY COURTESY: Because ${rider} is generally well respected (Standing score ${rep.score}, Renown ${rep.renown}, ${rep.friendly} favourable House${rep.friendly === 1 ? '' : 's'}), even your enemies refused to leave you brutally dying. They left behind a gentle, unarmed courtesy palfrey.`,
          `EFFECT: Life-force bleed halted · No fatal severance & no Psychic Shock · Now riding Abbey Palfrey (Harmless — slow & unarmed, but keeps you alive until you claim a war-steed).`,
        ],
      };

    case 'inferior':
      return {
        title: 'YANKED OFF — PSYCHIC INJURY ON AN INFERIOR MOUNT',
        badge: 'PSYCHIC SHOCK · INFERIOR MOUNT FORCED',
        badgeColor: '#ff7096',
        beats: {
          surround: `${claimant}'s posse hems in ${rider} and ${oldName} (${prov}); there is no room to spur clear.`,
          yank: `They yank ${rider} out of the stirrups and break the bridle free. The severed saddle-nerve screams across both minds.`,
          aftermath: `With no allied spare mount and insufficient standing (${rep.score}) for chivalrous mercy, captors heave ${rider} onto a spavined inferior jade — jolting the mind with discordant psychic waves.`,
        },
        explanation: [
          `WHY THIS HAPPENED: ${claimant} surrounded and stripped ${oldName} away. A Planar Cavalier cannot safely ride a broken, lesser beast whose spirit refuses the astral saddle-nerve.`,
          `PSYCHIC INJURY: Forced onto the Spavined Toll-Jade, the mismatched bond floods ${rider}'s mind with violent static — bruising resolve, fogging spellcraft, and shattering cadence.`,
          `EFFECT: Psychic Shock inflicted (-25% Max HP, -2 Spell Power, capped Momentum, -20% current HP). Cure by medically re-attaching to an excess remount or a proper bonded steed.`,
        ],
      };

    case 'unbonded':
    default:
      return {
        title: 'SEVERED & LEFT UNBONDED — LIFE-FORCE BLEEDING OUT',
        badge: `NO MERCY (RESPECT ${rep.score}) · FATAL SEVERANCE`,
        badgeColor: '#ff3b5c',
        beats: {
          surround: `${claimant}'s lancers surround ${rider} and ${oldName} (${prov}) with cold, pitiless discipline.`,
          yank: `Hooks tear ${rider} down onto the stones while riders seize ${oldName}'s reins. The saddle-bond snaps like over-tightened glass wire.`,
          aftermath: `No excess mount is at hand, and your enemies hold no respect for you (${rep.score}). They ride away with the beast, leaving ${rider} unbonded to bleed out life-force on the ground.`,
        },
        explanation: [
          `WHY THIS HAPPENED: A Planar Cavalier's vitality is anchored to a mount. Once forcibly separated and left completely unconnected to any steed, life-force hemorrhages uncontrollably from the open saddle-nerve.`,
          `NO SPARE, NO MERCY: Your train held no excess mount for medical re-attachment, and your standing across the Great Game (${rep.score}) gave your enemies no chivalrous pause to leave even a harmless nag.`,
          `EFFECT: Fatal unbonded severance — ${rider} perishes on the stones as the last threads of life-force disperse.`,
        ],
      };
  }
}

// ----------------------------------------------------------------------------
// SCENE COMPOSER (plain headless spec; zero DOM).
// ----------------------------------------------------------------------------

export function composeYankScene(g, opts = {}) {
  const claimant = opts.claimant || null;
  const respect = assessRespect(g, claimant);
  const excessCount = opts.excessMounts != null ? (opts.excessMounts | 0) : excessMountCount(g);
  const outcome = chooseOutcome(g, opts);

  const m = opts.oldMount || (g && g.mount) || null;
  const oldMount = {
    id: (m && m.id) || 'courser',
    name: (m && m.name) || 'the claimed steed',
    cls: ARC.classOf(m || 'courser'),
    color: (m && m.color) || '#d9c9a3',
  };

  const newMountObj = outcome === 'reattached' ? EXCESS_REMOUNT
    : outcome === 'chivalrous' ? HARMLESS_MOUNT
      : outcome === 'inferior' ? INFERIOR_MOUNT
        : null;
  const newMount = newMountObj ? {
    id: newMountObj.id,
    name: newMountObj.name,
    cls: 'horse',
    color: newMountObj.color,
    template: newMountObj,
  } : null;

  const pd = (g && g.planeDef) || PLANES[0] || { id: 'material', name: 'the Material', floor: '#2a4630', tint: '#0a1410', accent: '#8fd694' };
  const party = ((g && g.party) || []).filter((c) => c && c.alive !== false).slice(0, 4).map((c) => ({
    name: c.name || 'Retainer',
    job: c.job || 'guard',
    color: c.color || '#8fb8d8',
  }));
  const riderName = (g && g.cavalierGiven) || 'the Cavalier';
  const claimantName = (claimant && claimant.name) || opts.claimantName || 'the Claiming House';
  const claimantColor = (claimant && claimant.color) || opts.claimantColor || '#c85a5a';
  const reason = opts.reason || (g && g.origin && g.origin.provenance && g.origin.provenance.name) || 'a wrongly held mount';

  const narrative = buildNarrative(outcome, {
    riderName, oldMount, claimantName, respect, excessCount, reason,
  });

  return {
    mark: MARK,
    outcome,
    forced: !!opts.forced,
    riderName,
    claimantId: claimant ? claimant.id : null,
    claimantName,
    claimantColor,
    reason,
    respect,
    excessCount,
    oldMount,
    newMount,
    party,
    env: {
      plane: pd.id || 'material',
      planeName: pd.name || 'the March',
      tint: pd.tint || '#0c131d',
      floor: pd.floor || '#2b4032',
      accent: pd.accent || '#8fd694',
    },
    narrative,
    applied: false,
  };
}

/** Return { beat: 'surround'|'yank'|'aftermath', k: 0..1, t } for elapsed seconds t. */
export function phaseAt(t) {
  const s = Math.max(0, Number(t) || 0);
  if (s < TIMELINE.surround) return { beat: 'surround', k: s / TIMELINE.surround, t: s };
  if (s < TIMELINE.surround + TIMELINE.yank) {
    return { beat: 'yank', k: (s - TIMELINE.surround) / TIMELINE.yank, t: s };
  }
  const rem = s - TIMELINE.surround - TIMELINE.yank;
  return { beat: 'aftermath', k: Math.min(1, rem / TIMELINE.aftermath), t: s };
}

// ----------------------------------------------------------------------------
// MECHANICAL APPLICATION ON GAME (idempotent, additive).
// ----------------------------------------------------------------------------

/** Apply psychic-shock stat modifiers inside Game.applyKit() cleanly. */
export function applyPsychicModifiers(g) {
  if (!ENABLED || !g || !g.player || !g.player.psychicShock) return false;
  const sev = Math.max(1, Math.min(3, (g.player.psychicShock.severity | 0) || 2));
  const hpCut = Math.max(2, Math.floor((g.player.hpMax | 0) * (0.12 * sev)));
  g.player.hpMax = Math.max(8, (g.player.hpMax | 0) - hpCut);
  g.player.hp = Math.min(g.player.hp, g.player.hpMax);
  g.player.spellPow = Math.max(0, (g.player.spellPow | 0) - sev);
  if (g.mount) g.mount.momMax = Math.max(2, Math.min(g.mount.momMax || 2, 2));
  return true;
}

/** Execute the outcome on Game (returns { outcome, survived, note }). */
export function applyYankOutcome(g, spec) {
  if (!g || !spec || spec.applied) return { outcome: spec && spec.outcome, survived: true, note: 'already applied' };
  spec.applied = true;
  const log = (msg, col) => { if (typeof g.pushLog === 'function') g.pushLog(msg, col); };
  const stamp = (msg) => { if (g.chronicle && typeof g.chronicle.stamp === 'function') g.chronicle.stamp('party', msg); };

  // Strip the wrongly held mount first if still astride it (preserving _lostMount homing!).
  const hadWrongMount = g.mount && !g.mount.onFoot && g.mount.id === spec.oldMount.id;
  if (hadWrongMount && typeof g.loseMount === 'function') {
    g.loseMount(`Reclaimed by ${spec.claimantName} (${spec.reason}).`);
  }

  for (const line of spec.narrative.explanation) {
    log(line, spec.narrative.badgeColor);
  }

  if (spec.outcome === 'reattached') {
    if (g.stores && (g.stores.remounts | 0) > 0) {
      g.stores.remounts = (g.stores.remounts | 0) - 1;
    }
    g.mount = { ...EXCESS_REMOUNT, arcana: (g.planeDef && g.planeDef.arcana) || 'verdure' };
    if (g.player) {
      g.player.psychicShock = null;
      g.player.glyph = g.mount.glyph || '@';
      if (typeof g.applyKit === 'function') g.applyKit();
      const heal = Math.max(4, Math.round((g.player.hpMax || 24) * 0.30));
      g.player.hp = Math.min(g.player.hpMax || 24, (g.player.hp | 0) + heal);
    }
    stamp(`Yanked from ${spec.oldMount.name} by ${spec.claimantName}; medically re-attached to an excess Company Remount.`);
    return { outcome: 'reattached', survived: true, note: 'medically re-attached to excess mount' };
  }

  if (spec.outcome === 'chivalrous') {
    g.mount = { ...HARMLESS_MOUNT };
    if (g.player) {
      g.player.psychicShock = null;
      g.player.glyph = g.mount.glyph || '@';
      if (typeof g.applyKit === 'function') g.applyKit();
      const bruise = Math.max(1, Math.floor((g.player.hpMax || 24) * 0.08));
      g.player.hp = Math.max(1, (g.player.hp | 0) - bruise);
    }
    stamp(`Unseated by ${spec.claimantName}; spared out of high respect (${spec.respect.score}) with a harmless Abbey Palfrey.`);
    return { outcome: 'chivalrous', survived: true, note: 'spared with harmless courtesy mount' };
  }

  if (spec.outcome === 'inferior') {
    g.mount = { ...INFERIOR_MOUNT };
    if (g.player) {
      g.player.psychicShock = {
        severity: 2,
        turns: 24,
        source: spec.claimantName,
        mountName: INFERIOR_MOUNT.name,
        note: 'Psychic injury from being forced onto an inferior mount.',
      };
      g.player.glyph = g.mount.glyph || '@';
      if (typeof g.applyKit === 'function') g.applyKit();
      const hurt = Math.max(2, Math.floor((g.player.hpMax || 24) * 0.20));
      g.player.hp = Math.max(1, (g.player.hp | 0) - hurt);
    }
    stamp(`Yanked from ${spec.oldMount.name} by ${spec.claimantName} and forced onto an inferior jade (Psychic Shock).`);
    return { outcome: 'inferior', survived: true, note: 'psychic injury on inferior mount' };
  }

  // 'unbonded' — fatal severance from the saddle!
  stamp(`Left unbonded by ${spec.claimantName} (Respect ${spec.respect.score}); bled out life-force on the stones.`);
  if (g.player) {
    g.player.hp = 0;
    g.player.psychicShock = { severity: 3, turns: 0, source: spec.claimantName, note: 'Fatal unbonded severance' };
  }
  if (typeof g.die === 'function') {
    g.die(`left unbonded by ${spec.claimantName} — bled of life-force after severance from the mount`);
  }
  return { outcome: 'unbonded', survived: false, note: 'fatal unbonded severance' };
}

// ----------------------------------------------------------------------------
// VISUAL CUTSCENE PAINTER (headless-safe 2D canvas, rich multi-beat choreography)
// ----------------------------------------------------------------------------

function hexRgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || '#7c8899'));
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [124, 136, 153];
}
function shade(hex, k, a = 1) {
  const [r, g, b] = hexRgb(hex).map((c) => Math.max(0, Math.min(255, Math.round(c * k))));
  return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
}
function lerp(a, b, k) { return a + (b - a) * Math.max(0, Math.min(1, k)); }
function easeOut(k) { const u = Math.max(0, Math.min(1, k)); return 1 - (1 - u) * (1 - u); }

function wrapLines(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const out = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    const width = ctx.measureText ? ctx.measureText(test).width : test.length * 7.2;
    if (width > maxW && line) { out.push(line); line = w; }
    else line = test;
  }
  if (line) out.push(line);
  return out;
}

/** Paint glowing energy / tether strands between (x1,y1) and (x2,y2). */
function paintTether(ctx, x1, y1, x2, y2, opts = {}) {
  const { color = '#ffd978', glow = '#ff98ff', strands = 4, t = 0, snap = 0, jagged = false, alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  for (let i = 0; i < strands; i++) {
    const off = (i - (strands - 1) / 2) * 7;
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5 + off * 1.6 + Math.sin(t * 7 + i * 1.9) * (jagged ? 14 : 6);
    ctx.strokeStyle = i % 2 === 0 ? color : glow;
    ctx.lineWidth = i === 0 ? 3 : 1.7;
    ctx.beginPath();
    if (snap > 0.05) {
      // Snapped halves recoiling away from center
      const gap = snap * 0.42;
      const lx = lerp(x1, x2, 0.5 - gap), ly = lerp(y1, y2, 0.5 - gap) + off * (1 + snap * 2);
      const rx = lerp(x1, x2, 0.5 + gap), ry = lerp(y1, y2, 0.5 + gap) - off * (1 + snap * 2);
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + lx) * 0.5, (y1 + ly) * 0.5 + Math.sin(t * 18 + i) * 9, lx, ly);
      ctx.moveTo(x2, y2);
      ctx.quadraticCurveTo((x2 + rx) * 0.5, (y2 + ry) * 0.5 - Math.cos(t * 18 + i) * 9, rx, ry);
    } else if (jagged) {
      ctx.moveTo(x1, y1);
      const segs = 6;
      for (let s = 1; s < segs; s++) {
        const u = s / segs;
        const jx = lerp(x1, x2, u) + Math.sin(t * 28 + s * 4.1 + i) * 7;
        const jy = lerp(y1, y2, u) + Math.cos(t * 24 + s * 5.3 + i * 2) * 11 + off * 0.6;
        ctx.lineTo(jx, jy);
      }
      ctx.lineTo(x2, y2);
    } else {
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Paint an encircling house lancer (horse + rider + angled lance + pennant). */
function paintLancer(ctx, x, y, h, col, facing, t, raised = false) {
  ctx.save();
  ARC.paintMount(ctx, 'horse', x, y, h * 0.88, shade(col, 0.65), { facing, body: false, t });
  ARC.paintFigure(ctx, x - facing * h * 0.03, y - h * 0.56 + h * 0.30, h * 0.78, col);
  // Lance + house pennant
  const sx = x + facing * h * 0.06;
  const sy = y - h * 0.86;
  const tipX = sx + facing * (raised ? h * 0.24 : h * 1.15);
  const tipY = sy + (raised ? -h * 0.95 : -h * 0.14);
  ctx.strokeStyle = '#d8dee8';
  ctx.lineWidth = Math.max(1.5, h * 0.032);
  ctx.beginPath();
  ctx.moveTo(sx - facing * h * 0.25, sy + h * 0.10);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  // Pennant fluttering
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(tipX - facing * h * 0.12, tipY + (raised ? h * 0.12 : h * 0.02));
  ctx.lineTo(tipX - facing * h * 0.36, tipY + (raised ? h * 0.24 : h * 0.14) + Math.sin(t * 8 + x) * 3);
  ctx.lineTo(tipX - facing * h * 0.24, tipY + (raised ? h * 0.32 : h * 0.06));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Paint psychic fracture rings & lightning around a stricken cavalier. */
function paintPsychicFracture(ctx, cx, cy, r, t) {
  ctx.save();
  for (let ring = 0; ring < 3; ring++) {
    const rr = r * (0.55 + ring * 0.34 + Math.sin(t * 9 + ring) * 0.05);
    ctx.strokeStyle = ring % 2 === 0 ? 'rgba(255,72,140,0.78)' : 'rgba(182,84,255,0.68)';
    ctx.lineWidth = 2.4 - ring * 0.5;
    ctx.beginPath();
    const pts = 18;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2 + t * (ring % 2 ? -2.2 : 1.8);
      const jag = ((i & 1) ? 1.18 : 0.86) + Math.sin(t * 19 + i * 2.7 + ring) * 0.09;
      const px = cx + Math.cos(a) * rr * jag;
      const py = cy + Math.sin(a) * rr * 0.72 * jag;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  // Sharp radiating bolts
  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2 + t * 1.4;
    ctx.strokeStyle = b % 2 ? '#ff64a8' : '#d28aff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.3, cy + Math.sin(a) * r * 0.24);
    ctx.lineTo(cx + Math.cos(a + 0.14) * r * 0.72, cy + Math.sin(a + 0.14) * r * 0.58);
    ctx.lineTo(cx + Math.cos(a - 0.08) * r * 1.15, cy + Math.sin(a - 0.08) * r * 0.92);
    ctx.stroke();
  }
  ctx.restore();
}

/** Paint fatal unbonded life-force threads bleeding upward into the sky. */
function paintLifeForceBleed(ctx, cx, cy, h, k, t) {
  ctx.save();
  // Dark pool of spent essence around fallen rider
  const pool = ctx.createRadialGradient(cx, cy + 4, 2, cx, cy + 4, h * 1.35);
  if (pool && pool.addColorStop) {
    pool.addColorStop(0, `rgba(255,48,96,${0.48 * (1 - k * 0.35)})`);
    pool.addColorStop(0.6, `rgba(140,24,78,${0.25 * (1 - k * 0.3)})`);
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, h * 1.35, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rising luminous bleeding ribbons & motes
  for (let i = 0; i < 12; i++) {
    const phase = ((t * 0.65 + i * 0.19) % 1);
    const rx = cx + (i - 5.5) * (h * 0.14) + Math.sin(t * 4 + i * 2.1) * 12;
    const ry = cy - h * 0.32 - phase * h * 2.1;
    const a = Math.sin(phase * Math.PI) * 0.85;
    ctx.strokeStyle = i % 2 === 0 ? `rgba(255,78,118,${a})` : `rgba(178,96,255,${a})`;
    ctx.lineWidth = 2.0 - phase * 1.1;
    ctx.beginPath();
    ctx.moveTo(rx, ry + 26);
    ctx.quadraticCurveTo(rx + Math.sin(t * 7 + i) * 10, ry + 10, rx, ry);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,190,210,${a})`;
    ctx.beginPath();
    ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Paint calming emerald-gold medical re-attachment aura & healing rings. */
function paintMedicalHalo(ctx, cx, cy, r, t) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.5);
  if (g && g.addColorStop) {
    g.addColorStop(0, 'rgba(104,255,186,0.42)');
    g.addColorStop(0.55, 'rgba(244,218,120,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 10; i++) {
    const p = (t * 0.55 + i * 0.1) % 1;
    const px = cx + Math.cos(i * 1.7 + t * 1.4) * r * (0.4 + p * 0.8);
    const py = cy + r * 0.4 - p * r * 1.7;
    ctx.fillStyle = i % 2 ? `rgba(116,255,196,${Math.sin(p * Math.PI)})` : `rgba(255,228,132,${Math.sin(p * Math.PI)})`;
    ctx.beginPath();
    ctx.arc(px, py, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Full-canvas painter for V1249_MOUNT_YANK.
 * Draws the 3-beat dramatic visual cutscene PLUS the clear explanatory text card.
 */
export function paintYankScene(ctx, spec, W, H, t = 0) {
  if (!ctx || !spec) return false;
  const ph = phaseAt(t);
  const horizon = Math.round(H * 0.48);
  const groundY = Math.round(H * 0.56);
  const stageH = Math.max(58, Math.min(96, Math.round(H * 0.125)));

  ctx.save();

  // Slight dramatic camera shake right when the tether snaps in Beat 2
  if (ph.beat === 'yank' && ph.k > 0.35 && ph.k < 0.85) {
    const amp = (1 - Math.abs(ph.k - 0.55) * 3.0) * 6;
    if (amp > 0) ctx.translate(Math.sin(t * 58) * amp, Math.cos(t * 49) * amp * 0.6);
  }

  // 1. Sky & Plane Ground
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
  const skyTop = spec.outcome === 'unbonded' && ph.beat === 'aftermath' ? '#12050c'
    : spec.outcome === 'reattached' && ph.beat === 'aftermath' ? '#0b1e1c'
      : shade(spec.env.tint, 1.5);
  const skyLow = spec.outcome === 'unbonded' && ph.beat === 'aftermath' ? '#3b0e20'
    : spec.outcome === 'chivalrous' && ph.beat === 'aftermath' ? '#1c324a'
      : shade(spec.env.accent, 0.42);
  if (skyGrad && skyGrad.addColorStop) {
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(1, skyLow);
    ctx.fillStyle = skyGrad;
  } else {
    ctx.fillStyle = skyTop;
  }
  ctx.fillRect(0, 0, W, horizon);

  const groundGrad = ctx.createLinearGradient(0, horizon, 0, H);
  if (groundGrad && groundGrad.addColorStop) {
    groundGrad.addColorStop(0, shade(spec.env.floor, 0.85));
    groundGrad.addColorStop(0.55, shade(spec.env.floor, 0.45));
    groundGrad.addColorStop(1, '#07090f');
    ctx.fillStyle = groundGrad;
  } else {
    ctx.fillStyle = shade(spec.env.floor, 0.6);
  }
  ctx.fillRect(0, horizon, W, H - horizon);

  // Subtle horizon line & dust/ground perspective bands
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(W, horizon); ctx.stroke();

  // 2. Stage choreography by beat
  const cx = W * 0.5;
  const claimantCol = spec.claimantColor || '#c85a5a';

  if (ph.beat === 'surround') {
    const k = easeOut(ph.k);
    // Old wrongly held mount + cavalier at center with glowing active saddle-bond
    ARC.paintMount(ctx, spec.oldMount.cls, cx, groundY, stageH, spec.oldMount.color, { facing: 1, t, mountId: spec.oldMount.id });
    ARC.paintFigure(ctx, cx - stageH * 0.04, groundY - stageH * 0.62 + stageH * 0.34, stageH * 0.88, '#e8eef5');
    paintTether(ctx, cx, groundY - stageH * 0.78, cx + stageH * 0.14, groundY - stageH * 0.56, {
      color: '#ffe38a', glow: '#98e2ff', strands: 3, t, alpha: 0.78,
    });
    // Encircling lancers ride inward from both flanks!
    const ringOffsets = [
      { side: -1, x0: 0.04, x1: 0.22, dy: -16, s: 0.86 },
      { side: -1, x0: 0.08, x1: 0.31, dy: 12, s: 0.96 },
      { side: -1, x0: 0.02, x1: 0.16, dy: 24, s: 1.02 },
      { side: 1, x0: 0.96, x1: 0.78, dy: -16, s: 0.86 },
      { side: 1, x0: 0.92, x1: 0.69, dy: 12, s: 0.96 },
      { side: 1, x0: 0.98, x1: 0.84, dy: 24, s: 1.02 },
    ];
    for (const r of ringOffsets) {
      const lx = W * lerp(r.x0, r.x1, k);
      paintLancer(ctx, lx, groundY + r.dy, stageH * r.s, claimantCol, -r.side, t, false);
    }
  } else if (ph.beat === 'yank') {
    const k = easeOut(ph.k);
    // Mount pulled right while cavalier is hauled left/down off the saddle
    const mountX = lerp(cx, W * 0.67, k);
    const riderX = lerp(cx, W * 0.34, k);
    const riderY = lerp(groundY - stageH * 0.28, groundY + 14, k);

    // Encircling lancers press in tight
    paintLancer(ctx, W * 0.17, groundY - 10, stageH * 0.88, claimantCol, 1, t, false);
    paintLancer(ctx, W * 0.24, groundY + 22, stageH * 0.96, claimantCol, 1, t, false);
    paintLancer(ctx, W * 0.83, groundY - 10, stageH * 0.88, claimantCol, -1, t, false);
    paintLancer(ctx, W * 0.77, groundY + 20, stageH * 0.96, claimantCol, -1, t, false);

    // Old mount rearing / led right
    ARC.paintMount(ctx, spec.oldMount.cls, mountX, groundY - Math.sin(k * Math.PI) * 14, stageH, spec.oldMount.color, { facing: 1, t, mountId: spec.oldMount.id });
    // Cavalier hauled off
    ARC.paintFigure(ctx, riderX, riderY, stageH * 0.86, '#e8eef5');

    // Snapping saddle-bond tether between rider and wrongly held mount!
    const snapAmt = Math.max(0, (ph.k - 0.42) / 0.58);
    paintTether(ctx, riderX + 8, riderY - stageH * 0.52, mountX - stageH * 0.18, groundY - stageH * 0.62, {
      color: snapAmt > 0 ? '#ff6ea8' : '#ffe38a',
      glow: '#d484ff',
      strands: 5,
      t,
      snap: snapAmt,
      jagged: true,
      alpha: Math.max(0.15, 1 - snapAmt * 0.6),
    });

    // Flash burst right at snap point
    if (ph.k > 0.38 && ph.k < 0.72) {
      const fk = 1 - Math.abs(ph.k - 0.52) / 0.2;
      const sx = (riderX + mountX) * 0.5;
      const sy = groundY - stageH * 0.56;
      const rg = ctx.createRadialGradient(sx, sy, 2, sx, sy, stageH * 0.95);
      if (rg && rg.addColorStop) {
        rg.addColorStop(0, `rgba(255,240,255,${0.85 * fk})`);
        rg.addColorStop(0.45, `rgba(255,96,178,${0.55 * fk})`);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(sx, sy, stageH * 0.95, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    // BEAT 3: AFTERMATH — four visually unmistakable branches!
    const k = easeOut(ph.k);
    // Claimant column departing with the wrongly held mount far right
    const departX = lerp(W * 0.72, W * 0.89, k);
    ARC.paintMount(ctx, spec.oldMount.cls, departX, groundY - 12, stageH * 0.78, spec.oldMount.color, { facing: 1, t, mountId: spec.oldMount.id });
    paintLancer(ctx, departX + stageH * 0.85, groundY - 6, stageH * 0.76, claimantCol, 1, t, spec.outcome === 'chivalrous');

    if (spec.outcome === 'inferior') {
      // Forced onto a smaller, spavined inferior mount + crimson-violet psychic fracture arcs!
      const nx = W * 0.40;
      ARC.paintMount(ctx, 'horse', nx, groundY + 12, stageH * 0.80, INFERIOR_MOUNT.color, { facing: 1, body: false, t });
      ARC.paintFigure(ctx, nx - 4, groundY + 12 - stageH * 0.50 + stageH * 0.30, stageH * 0.86, '#d6b8c4');
      paintTether(ctx, nx, groundY - stageH * 0.56, nx + 14, groundY - stageH * 0.34, {
        color: '#ff4f7a', glow: '#b658ff', strands: 4, t, jagged: true, alpha: 0.92,
      });
      paintPsychicFracture(ctx, nx - 2, groundY - stageH * 0.78, stageH * 0.56, t);
      paintLancer(ctx, W * 0.20, groundY + 16, stageH * 0.86, claimantCol, 1, t, false);
    } else if (spec.outcome === 'unbonded') {
      // Cavalier collapsed & unconnected on the dark stones, life-force bleeding skyward!
      const rx = W * 0.42;
      const ry = groundY + 18;
      paintLifeForceBleed(ctx, rx, ry, stageH, k, t);
      ctx.save();
      ctx.translate(rx, ry - 8);
      ctx.rotate(lerp(0.25, 1.32, k)); // slumping down onto the stones
      ARC.paintFigure(ctx, 0, 12, stageH * 0.84, shade('#c8ccd8', 1 - k * 0.35));
      ctx.restore();
      // Stark crimson edge vignette
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.18, W * 0.5, H * 0.45, W * 0.65);
      if (vig && vig.addColorStop) {
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, `rgba(110,8,28,${0.48 * k})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }
    } else if (spec.outcome === 'chivalrous') {
      // Enemy captain raises lance in salute and leaves a gentle harmless Abbey Palfrey!
      const px = W * 0.42;
      paintLancer(ctx, lerp(W * 0.62, W * 0.67, k), groundY + 6, stageH * 0.90, claimantCol, -1, t, true);
      ARC.paintMount(ctx, 'horse', px, groundY + 10, stageH * 0.90, HARMLESS_MOUNT.color, { facing: 1, body: false, t });
      ARC.paintFigure(ctx, px - 4, groundY + 10 - stageH * 0.56 + stageH * 0.30, stageH * 0.88, '#e8f1fa');
      // Soft blue-gold stabilizing bond — life-force bleed sealed!
      const halo = ctx.createRadialGradient(px, groundY - stageH * 0.55, 4, px, groundY - stageH * 0.55, stageH * 1.1);
      if (halo && halo.addColorStop) {
        halo.addColorStop(0, 'rgba(118,212,255,0.36)');
        halo.addColorStop(0.6, 'rgba(255,220,130,0.14)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(px, groundY - stageH * 0.55, stageH * 1.1, 0, Math.PI * 2); ctx.fill();
      }
      paintTether(ctx, px, groundY - stageH * 0.66, px + 14, groundY - stageH * 0.44, {
        color: '#86dcff', glow: '#ffe49e', strands: 3, t, alpha: 0.88,
      });
    } else {
      // 'reattached' — Allied retainers & chirurgeon lead forward an excess Company Remount & splice the bond!
      const rx = W * 0.44;
      const allyX = lerp(W * 0.14, W * 0.25, k);
      paintMedicalHalo(ctx, rx, groundY - stageH * 0.56, stageH * 0.85, t);
      ARC.paintMount(ctx, 'horse', rx, groundY + 8, stageH * 0.96, EXCESS_REMOUNT.color, { facing: 1, t, mountId: 'courser' });
      ARC.paintFigure(ctx, rx - 4, groundY + 8 - stageH * 0.60 + stageH * 0.32, stageH * 0.88, '#eefaf4');
      // Company chirurgeon with glowing green suture-lantern
      ARC.paintFigure(ctx, allyX, groundY + 14, stageH * 0.84, '#58c996', { job: 'chirurgeon' });
      ctx.fillStyle = '#90ffca';
      ctx.beginPath(); ctx.arc(allyX + 18, groundY - stageH * 0.42, 6 + Math.sin(t * 9) * 1.5, 0, Math.PI * 2); ctx.fill();
      // Medical emerald-gold suture tether from chirurgeon through cavalier to fresh remount!
      paintTether(ctx, allyX + 18, groundY - stageH * 0.42, rx, groundY - stageH * 0.64, {
        color: '#6affb8', glow: '#ffe68c', strands: 4, t, alpha: 0.95,
      });
      paintTether(ctx, rx, groundY - stageH * 0.64, rx + 18, groundY - stageH * 0.44, {
        color: '#7cffc4', glow: '#ffe68c', strands: 3, t, alpha: 0.95,
      });
      // Additional real party retainers standing watch on the left flank
      for (let i = 0; i < Math.min(2, spec.party.length); i++) {
        const ret = spec.party[i];
        ARC.paintFigure(ctx, allyX - 42 - i * 32, groundY + 16 + i * 6, stageH * 0.78, ret.color || '#8fb8d8', { job: ret.job });
      }
    }
  }

  // 3. Top Theatrical Header + Outcome Badge
  ctx.fillStyle = 'rgba(6,8,14,0.82)';
  ctx.fillRect(0, 0, W, 62);
  ctx.strokeStyle = spec.narrative.badgeColor;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(W, 62); ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const titleFs = W < 700 ? 15 : 19;
  ctx.font = `bold ${titleFs}px "Courier New", monospace`;
  ctx.fillStyle = '#f2ead8';
  ctx.fillText(spec.narrative.title, W * 0.5, 28, W - 24);

  const beatStep = ph.beat === 'surround' ? 'BEAT 1/3 · SURROUNDED'
    : ph.beat === 'yank' ? 'BEAT 2/3 · SEPARATED FROM MOUNT'
      : `BEAT 3/3 · ${spec.narrative.badge}`;
  const subFs = W < 700 ? 10 : 12;
  ctx.font = `bold ${subFs}px "Courier New", monospace`;
  ctx.fillStyle = spec.narrative.badgeColor;
  ctx.fillText(`${beatStep} · ${spec.claimantName} · Respect: ${spec.respect.score}`, W * 0.5, 50, W - 24);

  // 4. Lower Explanatory Text Card (always crisp, readable, full lore + mechanical breakdown!)
  const cardW = Math.min(W - 40, 880);
  const cardX = Math.round((W - cardW) * 0.5);
  const cardY = Math.round(H * 0.635);
  const cardH = Math.max(150, H - cardY - 18);

  ctx.fillStyle = 'rgba(7,10,17,0.92)';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = spec.narrative.badgeColor;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1);

  ctx.textAlign = 'left';
  let ty = cardY + 22;
  const pad = 18;
  const maxTextW = cardW - pad * 2;

  // Live beat narration line
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.fillStyle = '#ffe59c';
  for (const ln of wrapLines(ctx, spec.narrative.beats[ph.beat], maxTextW)) {
    ctx.fillText(ln, cardX + pad, ty);
    ty += 17;
  }
  ty += 5;

  // Full explanatory paragraphs (why this happened, bond biology, standing/remount factor, mechanical effect)
  ctx.font = '12px "Courier New", monospace';
  for (let i = 0; i < spec.narrative.explanation.length; i++) {
    ctx.fillStyle = i === spec.narrative.explanation.length - 1 ? spec.narrative.badgeColor : '#cdd8e4';
    for (const ln of wrapLines(ctx, spec.narrative.explanation[i], maxTextW)) {
      if (ty > cardY + cardH - 22) break;
      ctx.fillText(ln, cardX + pad, ty);
      ty += 16;
    }
    ty += 4;
  }

  // Footer prompt
  ctx.textAlign = 'right';
  ctx.font = '11px "Courier New", monospace';
  ctx.fillStyle = '#8b99a8';
  const prompt = ph.beat === 'aftermath' ? '[SPACE / ENTER] continue' : '[SPACE / ENTER] skip ahead';
  ctx.fillText(prompt, cardX + cardW - pad, cardY + cardH - 10);

  ctx.restore();
  return true;
}

// ----------------------------------------------------------------------------
// ORDINARY BATTLE MISCHANCE — LUCKY MOUNT-KILL & EMERGENCY QUICK-REMOUNT
//
// Douglas (2026-11-19):
//   "ordinary mischance during battle killing a mount and yet not its rider,
//    of either the player or the enemy, and that although the situation is
//    critical the rider might quickly get on another mount if available
//    (independent of the recently discussed situation, just in the course
//    of ordinary battles where maybe rather mundane forces just get lucky
//    and kill his/her mount)"
//
// Symmetric for BOTH player and enemy mounted captains/riders!
// ----------------------------------------------------------------------------

/** Honest rare probability that a heavy blow kills the mount without killing the rider. */
export function mischanceProb({ dmg = 0, hpMax = 30, weaponKind = 'melee', bardingAc = 0 } = {}) {
  if (!ENABLED || hpMax <= 0 || dmg <= 0) return 0;
  const frac = dmg / hpMax;
  if (frac < 0.18) return 0; // glancing scratches never fell a warhorse
  let p = 0.032 + Math.min(0.055, (frac - 0.18) * 0.14);
  if (weaponKind === 'pike' || weaponKind === 'polearm' || weaponKind === 'volley' || weaponKind === 'arrow') {
    p *= 1.45; // pikes and arrow volleys notoriously take horses out from under riders
  }
  // Barding armour genuinely protects the mount against lucky strokes
  const acMit = Math.max(0.35, 1 - Math.max(0, bardingAc | 0) * 0.06);
  return Math.max(0, Math.min(0.12, p * acMit));
}

function unitMen(u) {
  if (!u) return 0;
  return u.men != null ? (u.men | 0) : (u.count | 0);
}
function setUnitMen(u, v) {
  if (!u) return;
  const n = Math.max(0, v | 0);
  if (u.men != null) u.men = n;
  if (u.count != null) u.count = n;
}
function unitPos(u) {
  return {
    x: u.vx != null ? u.vx : (u.x != null ? u.x : (u.ax || 0)),
    z: u.vz != null ? u.vz : (u.z != null ? u.z : (u.az || 0)),
  };
}
function isMountedUnit(u) {
  if (!u || unitMen(u) <= 0) return false;
  if (u.mounted || u.cavalry || u.isGeneral || u.isCaptain || u.isCommander || u.mount) return true;
  const fig = u.fig || {};
  if (fig.mount || fig.mountId || fig.mounted || fig.commander || fig.isCommander) return true;
  const id = String(u.type || u.kind || u.name || fig.name || fig.job || '').toLowerCase();
  return /cav|horse|knight|lancer|rider|outrider|charger|captain|general|lord|paladin|cavalier|horseman/.test(id);
}

function detRand(bf) {
  bf._myRng = (((bf._myRng != null ? bf._myRng : ((bf.seed | 0) ^ 0x51a7c3)) * 1664525 + 1013904223) >>> 0);
  return bf._myRng / 4294967296;
}

// ----------------------------------------------------------------------------
// ON-THE-FLY RETINUE SPARE-MOUNT ODDS & QUALITY-MATCHED RANDOM 3D MOUNT PICKER
//
// Douglas (2026-11-19):
//   No artificial per-faction Spare Mount inventory required — roll on the fly
//   based on how much retinue is physically nearby in that battle, pick a real
//   mount from MOUNTS whose quality tracks the median/average quality of the
//   nearby retinue, and swap the unit's 3D mount model immediately!
// ----------------------------------------------------------------------------

/** Probability that nearby retinue can immediately furnish a spare mount on the fly. */
export function retinueSpareOdds(nearbyCount = 0, hasTrainRemount = false) {
  if (hasTrainRemount) return 1.0;
  const n = Math.max(0, nearbyCount | 0);
  if (n <= 0) return 0.08;
  // Plenty of retinue nearby -> very good odds (1->0.40, 2->0.62, 3->0.76, 4->0.85, 6+->0.92..0.94)
  return Math.min(0.94, 1 - 0.60 * Math.pow(0.62, n - 1));
}

function qualityOfRetainer(r) {
  if (!r) return 0.35;
  const fig = r.fig || r;
  let q = 0.25;
  if (fig.promoted) q += 0.22;
  if (fig.great || fig.isCommander || r.isCommander || r.isCaptain || r.isGeneral) q += 0.20;
  if (fig.rung != null) q += Math.min(0.32, (fig.rung | 0) * 0.08);
  if (fig.tier != null) q += Math.min(0.30, (fig.tier | 0) * 0.10);
  if (fig.level != null) q += Math.min(0.25, ((fig.level | 0) - 1) * 0.05);
  if (fig.bond != null) q += Math.min(0.15, (fig.bond | 0) * 0.015);
  if (fig.mount || r.mount) q += 0.12;
  const nm = String(fig.name || fig.job || r.name || '').toLowerCase();
  if (/knight|paladin|champion|marshal|guard|elite|cataphract|lancer|captain/.test(nm)) q += 0.22;
  else if (/levy|peasant|militia|rabble|serf|conscript/.test(nm)) q -= 0.16;
  return Math.max(0.05, Math.min(0.98, q));
}

/** Compute median quality (0..1) of the nearby retinue / allied forces. */
export function medianRetinueQuality(retinue = [], fallback = 0.42) {
  if (!Array.isArray(retinue) || !retinue.length) return Math.max(0.05, Math.min(0.95, fallback));
  const scores = retinue.map(qualityOfRetainer).sort((a, b) => a - b);
  const mid = scores.length >> 1;
  const med = (scores.length & 1) ? scores[mid] : (scores[mid - 1] + scores[mid]) * 0.5;
  const avg = scores.reduce((s, v) => s + v, 0) / scores.length;
  // Blend median (65%) & average (35%) so retinue quality feels organic and fair
  return Math.max(0.05, Math.min(0.96, med * 0.65 + avg * 0.35));
}

function mountQualityScore(m) {
  if (!m) return 0;
  return (m.hp || 20) + (m.momMax || 3) * 5 + (m.spellPow || 0) * 4 + (m.gait || 4) * 2 + (m.seat || 4) * 1.5;
}

const SORTED_MOUNTS = (Array.isArray(MOUNTS) && MOUNTS.length ? MOUNTS.slice() : [EXCESS_REMOUNT])
  .filter((m) => m && m.id && !m.onFoot)
  .sort((a, b) => mountQualityScore(a) - mountQualityScore(b));

/**
 * Randomly pick a real mount from MOUNTS on the fly, centered on the nearby
 * retinue's median/average quality (so elite retinues tend to hand over fine
 * mounts while modest retinues usually supply a ho-hum steed, with natural
 * bell-curve variance in both directions).
 */
export function pickRetinueQualityMount(retinue = [], rand = Math.random, opts = {}) {
  const pool = SORTED_MOUNTS.filter((m) => m.id !== opts.excludeId);
  const list = pool.length ? pool : SORTED_MOUNTS;
  const q = opts.quality != null ? opts.quality : medianRetinueQuality(retinue, opts.fallbackQuality != null ? opts.fallbackQuality : 0.42);
  // Triangular/bell jitter around q: +-0.26 so ho-hum or lucky fine mounts both happen organically
  const jitter = ((rand() + rand()) * 0.5 - 0.5) * 0.52;
  const target = Math.max(0, Math.min(0.999, q + jitter));
  const idx = Math.max(0, Math.min(list.length - 1, Math.floor(target * list.length)));
  const picked = list[idx];
  return {
    mount: { ...picked, onFoot: false },
    quality: q,
    tierLabel: target >= 0.72 ? 'fine' : target >= 0.38 ? 'serviceable' : 'ho-hum',
  };
}

/** Immediately swap a battlefield unit (and player Game if command wing) onto the new mount's 3D model! */
export function applyMountSwapToUnit(bf, u, pickedMount, opts = {}) {
  if (!u || !pickedMount) return false;
  u.mount = pickedMount.id;
  u.mountName = pickedMount.name || pickedMount.id;
  if (u.fig) {
    u.fig.mount = pickedMount.id;
    u.fig.mountId = pickedMount.id;
  }
  // Clear any cached 3D body alias so monstermodels/mount3d uses the new 3D model right away!
  delete u._mountBody;
  delete u._bodyId;
  delete u._mountModel;
  u.mounted = true;
  u.unhorsed = false;
  u.bleedLeft = 0;

  // If this is the player's own command wing, also update g.mount & refresh 3D own-wing binding immediately!
  const isPlayerCmd = u.side === 'left' && (u.isCommander || u.i === 0 || opts.isPlayer);
  if (isPlayerCmd && opts.game) {
    const g = opts.game;
    g.mount = { ...pickedMount, onFoot: false };
    if (g.player) {
      g.player.glyph = g.mount.glyph || '@';
      g.player.momentum = 0;
      g.player.unbondedTurns = 0;
      g.player.psychicShock = null;
    }
    if (typeof g.applyKit === 'function') g.applyKit();
    if (typeof opts.onPlayerMountSwap === 'function') opts.onPlayerMountSwap(g.mount, bf, u);
  }
  return true;
}

/**
 * Resolve an ordinary-battle mount-kill on a battlefield unit (player OR enemy side!).
 * Checks nearby retinue / loose mounts / train remounts and rolls on the fly to add
 * a random quality-matched real mount from MOUNTS whose 3D model is used right away!
 * If the roll fails and no mount is at hand, enters critical unbonded bleed (11s).
 */
export function handleBattleMountLoss(bf, u, opts = {}) {
  if (!ENABLED || !bf || !u || unitMen(u) <= 0) return null;
  if (!Array.isArray(bf.looseMounts)) bf.looseMounts = [];
  if (!Array.isArray(bf.mountEvents)) bf.mountEvents = [];
  const side = u.side || 'left';
  const isPlayerSide = side === 'left';
  const pos = unitPos(u);
  const who = u.name || (u.fig && u.fig.name) || (isPlayerSide ? 'Your commander' : 'Enemy captain');
  const oldMountId = u.mount || (u.fig && u.fig.mount) || null;
  const rand = opts.rand || (() => detRand(bf));

  // Gather physically nearby allied retinue units on the same side (within 20 paces)
  const nearbyUnits = (bf.units || []).filter((o) => {
    if (!o || o === u || o.side !== side || unitMen(o) <= 0 || o.broken || o.withdrawn) return false;
    const op = unitPos(o);
    return Math.hypot(op.x - pos.x, op.z - pos.z) <= 20;
  });
  const partyNearby = (isPlayerSide && opts.game && Array.isArray(opts.game.party))
    ? opts.game.party.filter((c) => c && c.alive !== false)
    : [];
  const retinuePool = nearbyUnits.concat(partyNearby);
  const nearbyCount = nearbyUnits.length + Math.min(3, partyNearby.length);

  // 1. Loose riderless battlefield mount within 14 paces
  let source = null;
  const looseIdx = bf.looseMounts.findIndex((lm) => lm && lm.ttl > 0 && Math.hypot(lm.x - pos.x, lm.z - pos.z) <= 14);
  if (looseIdx >= 0) {
    bf.looseMounts.splice(looseIdx, 1);
    source = 'a loose battlefield mount';
  }
  // 2. Player train remount reserve (guaranteed if available)
  let usedTrain = false;
  if (!source && isPlayerSide && opts.consumePlayerRemount && opts.consumePlayerRemount()) {
    source = 'a spare train remount';
    usedTrain = true;
  }
  // 3. On-the-fly retinue spare-mount roll! Plenty of nearby retinue -> high odds, no inventory holder needed!
  const odds = retinueSpareOdds(nearbyCount, usedTrain);
  if (!source) {
    const roll = opts.spareRoll != null ? opts.spareRoll : rand();
    if (roll < odds) {
      source = nearbyCount > 0 ? `a spare mount from nearby retinue (${nearbyCount} close at hand)` : 'a stray baggage horse';
    }
  }

  if (source) {
    const picked = pickRetinueQualityMount(retinuePool, rand, { excludeId: oldMountId });
    applyMountSwapToUnit(bf, u, picked.mount, opts);
    u.remountedCount = (u.remountedCount | 0) + 1;
    if (Number.isFinite(u.morale)) u.morale = Math.max(0.2, u.morale > 2 ? u.morale - 8 : u.morale - 0.08);
    const text = `MISCHANCE! ${who}'s mount is slain — vaults immediately onto a ${picked.tierLabel} ${picked.mount.name} (${source})!`;
    bf.mountEvents.push({
      kind: 'quick-remount', side, x: pos.x, z: pos.z, t: 0, ttl: 4.8, text,
      mountId: picked.mount.id, mountName: picked.mount.name,
      color: isPlayerSide ? '#78f0b8' : '#ffd27a',
    });
    if (opts.onLog) opts.onLog(text, isPlayerSide ? '#78f0b8' : '#ffd27a');
    return { kind: 'quick-remount', side, unit: u, source, mount: picked.mount, tierLabel: picked.tierLabel, odds, text };
  }

  // No spare mount immediately available -> CRITICAL UNHORSED BLEED WINDOW!
  u.unhorsed = true;
  u.bleedMax = 11.0;
  u.bleedLeft = 11.0;
  if (Number.isFinite(u.morale)) u.morale = Math.max(0.1, u.morale > 2 ? u.morale - 18 : u.morale - 0.18);
  const text = `CRITICAL MISCHANCE! ${who}'s mount is slain! No spare horse within reach — unbonded bleed (11s to reach a mount)!`;
  bf.mountEvents.push({
    kind: 'critical-unhorsed', side, x: pos.x, z: pos.z, t: 0, ttl: 5.5, text,
    color: '#ff5278',
  });
  if (opts.onLog) opts.onLog(text, '#ff5278');
  return { kind: 'critical-unhorsed', side, unit: u, source: null, odds, text };
}

/**
 * Per-frame Total War battlefield mischance & loose-mount ticker (BOTH sides!).
 * Call inside live tactical ticks; safe headless.
 */
export function tickBattleMischance(bf, dt, opts = {}) {
  if (!ENABLED || !bf || !Array.isArray(bf.units) || dt <= 0) return [];
  if (bf.mischanceOn === false) return [];
  if (!Array.isArray(bf.looseMounts)) bf.looseMounts = [];
  if (!Array.isArray(bf.mountEvents)) bf.mountEvents = [];

  const events = [];
  const elapsed = bf.tacticalTime != null ? bf.tacticalTime : (bf.t || 0);

  // Age visual events & loose riderless horses
  for (const ev of bf.mountEvents) ev.t += dt;
  bf.mountEvents = bf.mountEvents.filter((ev) => ev.t < ev.ttl);
  for (const lm of bf.looseMounts) {
    lm.ttl -= dt;
    lm.x += (lm.vx || 0) * dt;
    lm.z += (lm.vz || 0) * dt;
  }
  bf.looseMounts = bf.looseMounts.filter((lm) => lm.ttl > 0);

  for (const u of bf.units) {
    const men = unitMen(u);
    if (!u || men <= 0 || u.withdrawn) continue;
    const prev = u._prevCountForMischance != null ? u._prevCountForMischance : men;
    const lost = Math.max(0, prev - men);
    u._prevCountForMischance = men;
    const pos = unitPos(u);

    // Cavalry losses occasionally leave a riderless loose mount trotting on the field!
    if (lost >= 2 && isMountedUnit(u) && bf.looseMounts.length < 4 && detRand(bf) < 0.20) {
      bf.looseMounts.push({
        x: pos.x + (detRand(bf) - 0.5) * 4,
        z: pos.z + (detRand(bf) - 0.5) * 4,
        vx: (detRand(bf) - 0.5) * 0.9,
        vz: (detRand(bf) - 0.5) * 0.9,
        ttl: 24,
        color: u.color || '#d8c298',
      });
    }

    // Active unhorsed bleed countdown — can still be saved by reaching a loose mount or friendly cavalry!
    if (u.unhorsed) {
      const li = bf.looseMounts.findIndex((lm) => lm && lm.ttl > 0 && Math.hypot(lm.x - pos.x, lm.z - pos.z) <= 7.5);
      const nearAlly = li < 0 ? bf.units.find((o) => {
        if (!o || o === u || o.side !== u.side || unitMen(o) <= 2 || !isMountedUnit(o) || o.unhorsed) return false;
        const op = unitPos(o);
        return Math.hypot(op.x - pos.x, op.z - pos.z) <= 6.5;
      }) : null;
      if (li >= 0 || nearAlly) {
        if (li >= 0) bf.looseMounts.splice(li, 1);
        const picked = pickRetinueQualityMount(nearAlly ? [nearAlly] : [], () => detRand(bf), { excludeId: u.mount });
        applyMountSwapToUnit(bf, u, picked.mount, opts);
        const who = u.name || (u.fig && u.fig.name) || 'Unhorsed rider';
        const msg = `${who} catches ${li >= 0 ? 'a riderless mount' : 'an allied spare'} (${picked.mount.name}) and vaults back into the saddle!`;
        bf.mountEvents.push({ kind: 'quick-remount', side: u.side, x: pos.x, z: pos.z, t: 0, ttl: 4.0, text: msg, mountId: picked.mount.id, color: '#78f0b8' });
        if (opts.onLog) opts.onLog(msg, '#78f0b8');
        events.push({ kind: 'rescue-remount', unit: u, mount: picked.mount });
        continue;
      }

      u.bleedLeft = Math.max(0, (u.bleedLeft || 0) - dt);
      if (u.bleedLeft <= 0) {
        u.unhorsed = false;
        u._unhorsedFell = true;
        const drop = Math.max(1, Math.ceil(men * 0.25));
        setUnitMen(u, men - drop);
        if (Number.isFinite(u.morale)) u.morale = Math.max(0, u.morale > 2 ? u.morale - 28 : u.morale - 0.28);
        const who = u.name || (u.fig && u.fig.name) || 'Unhorsed commander';
        const msg = `${who} found no mount in time and collapsed from unbonded severance!`;
        bf.mountEvents.push({ kind: 'severance-fall', side: u.side, x: pos.x, z: pos.z, t: 0, ttl: 5.0, text: msg, color: '#ff3458' });
        if (opts.onLog) opts.onLog(msg, '#ff3458');
        events.push({ kind: 'severance-fall', unit: u });
      }
      continue;
    }

    // Check rare ordinary-battle mischance when a mounted captain/cavalry company takes heavy losses
    if (elapsed >= 4.0 && lost >= 1 && isMountedUnit(u) && !u._mischanceRolled) {
      const denom = Math.max(4, u.men0 || u.startCount || prev || 10);
      const frac = lost / denom;
      const p = mischanceProb({
        dmg: frac * 30,
        hpMax: 30,
        weaponKind: u.underFire ? 'volley' : 'pike',
        bardingAc: u.armour || u.ac || 0,
      });
      if (p > 0 && detRand(bf) < p) {
        u._mischanceRolled = true;
        const res = handleBattleMountLoss(bf, u, opts);
        if (res) events.push(res);
      }
    }
  }
  return events;
}

/**
 * Ordinary skirmish/dungeon mischance check when the player takes a heavy hit while mounted.
 * Rare, scaled by hit severity & barding AC; rolls on the fly based on nearby retinue
 * (or guaranteed if train remounts >= 1) to immediately mount a quality-matched random real
 * mount from MOUNTS (using its 3D model right away!), else starts a critical 6-turn unbonded
 * bleed countdown so the rider can scramble onto another mount!
 */
export function skirmishMountMischance(g, dmg, opts = {}) {
  if (!ENABLED || !g || !g.player || !g.mount || g.mount.onFoot) return null;
  if ((g.depth | 0) < 2 && !opts.forceRoll) return null;
  const bardingAc = (g.kitBonus && g.kitBonus.ac) || 0;
  const p = mischanceProb({
    dmg,
    hpMax: g.player.hpMax || 30,
    weaponKind: opts.weaponKind || 'melee',
    bardingAc,
  });
  const roll = opts.roll != null ? opts.roll : Math.random();
  if (!opts.forceRoll && (p <= 0 || roll >= p)) return null;

  const oldName = g.mount.name || 'your mount';
  const oldId = g.mount.id;
  const remounts = excessMountCount(g);
  const aliveParty = (g.party || []).filter((c) => c && c.alive !== false);
  const rand = opts.rand || Math.random;
  const odds = retinueSpareOdds(aliveParty.length, remounts >= 1);
  const spareRoll = opts.spareRoll != null ? opts.spareRoll : rand();

  if (remounts >= 1 || spareRoll < odds) {
    if (typeof g.loseMount === 'function') g.loseMount(`Felled by a lucky battle blow (${opts.culprit || 'ordinary enemy'}).`);
    if (remounts >= 1 && g.stores) g.stores.remounts = Math.max(0, (g.stores.remounts | 0) - 1);
    const picked = pickRetinueQualityMount(aliveParty, rand, { excludeId: oldId });
    g.mount = { ...picked.mount, onFoot: false };
    g.player.momentum = 0;
    g.player.unbondedTurns = 0;
    g.player.glyph = g.mount.glyph || '@';
    if (typeof g.applyKit === 'function') g.applyKit();
    const via = remounts >= 1 ? 'from your train remounts' : `from your retinue (${aliveParty.length} nearby)`;
    const msg = `BATTLE MISCHANCE! ${oldName} is slain beneath you — you vault immediately onto a ${picked.tierLabel} ${g.mount.name} (${via})!`;
    if (typeof g.pushLog === 'function') g.pushLog(msg, '#78f0b8');
    return { kind: 'quick-remount', survived: true, mount: g.mount, tierLabel: picked.tierLabel, odds, msg };
  }

  // No spare mount immediately on hand -> critical unbonded bleed (persists post-battle until ostler/mount!)
  if (typeof g.loseMount === 'function') g.loseMount(`Felled beneath you by a lucky blow (${opts.culprit || 'ordinary enemy'}).`);
  startUnbondedBleed(g, `mount slain by ${opts.culprit || 'ordinary enemy'}`);
  const msg = `CRITICAL MISCHANCE! ${oldName} is killed under you! No spare mount at hand — your saddle-bond is bleeding life-force! Reach an ostler, stable, or mount-seller before you bleed dry!`;
  if (typeof g.pushLog === 'function') g.pushLog(msg, '#ff4f76');
  return { kind: 'critical-unhorsed', survived: true, bleeding: true, odds, msg };
}

// ----------------------------------------------------------------------------
// POST-BATTLE CONTINUOUS UNBONDED BLEED (COUNTRYSIDE MARCH & ROGUELIKE LEVEL)
//
// Douglas (2026-11-19):
//   "proper handling for the cavalier continuing to bleed post-battle as they
//    walk around the countryside or the roguelike level until they get to an
//    ostler or other mount-seller needs handling"
// ----------------------------------------------------------------------------

/** Activate continuous post-battle / unmounted life-force bleed until a new mount is acquired. */
export function startUnbondedBleed(g, reason = 'mount lost in battle') {
  if (!ENABLED || !g || !g.player) return false;
  g.player.unbondedBleed = {
    active: true,
    reason: String(reason || 'mount lost'),
    steps: 0,
    startedAt: (g.turns | 0),
  };
  g.player.unbondedTurns = Math.max(6, (g.player.unbondedTurns | 0));
  return true;
}

/** Seal the saddle-bond when the cavalier mounts up at an ostler, mount-seller, stable, or remount! */
export function sealBondOnMount(g, source = 'a fresh mount') {
  if (!g || !g.player || !g.mount || g.mount.onFoot) return false;
  const wasBleeding = !!(g.player.unbondedBleed && g.player.unbondedBleed.active);
  const wasShocked = !!g.player.psychicShock && !g.mount.inferior;
  if (!wasBleeding && !wasShocked) return false;
  g.player.unbondedBleed = null;
  g.player.unbondedTurns = 0;
  if (!g.mount.inferior) g.player.psychicShock = null;
  const heal = Math.max(2, Math.round((g.player.hpMax || 24) * 0.15));
  g.player.hp = Math.min(g.player.hpMax || 24, (g.player.hp | 0) + heal);
  const mName = g.mount.name || 'the new steed';
  const msg = wasBleeding
    ? `SADDLE-BOND SEALED on ${mName} (${source})! Your life-force stops bleeding (+${heal} HP).`
    : `SADDLE-BOND RESTORED on ${mName} (${source})! Psychic Shock fades and you feel better (+${heal} HP).`;
  if (typeof g.pushLog === 'function') g.pushLog(msg, '#6ef2b4');
  if (typeof g.setMarchMsg === 'function' && g.state === 'march') g.setMarchMsg(msg, '#6ef2b4');
  return true;
}

/**
 * Compute the per-step probability that either:
 *   (a) the cavalier's OWN faction communications (towns, territory, power, feudal rank), OR
 *   (b) FRIENDLY OTHER-FACTIONS in the Great Game (real houses with high favour / pact / sworn)
 * dispatch an aid-unit with a fresh mount while the cavalier walks unbonded overland or in a roguelike level!
 */
export function factionAidMountOdds(g, mode = 'march') {
  if (!ENABLED || !g) return { prob: 0, ownProb: 0, allyProb: 0, towns: 0, territory: 0, power: 0, rank: 0, friendlyAllies: [], fromName: null };
  const asc = g.ascent || {};
  const gg = g.greatGame || {};
  const pLord = gg.playerLord || null;
  const clients = Array.isArray(asc.clients) ? asc.clients.filter(Boolean) : [];
  const marchTowns = (g.march && Array.isArray(g.march.objects))
    ? g.march.objects.filter((o) => o && (o.kind === 'city' || o.kind === 'town') && o.liege === 'you')
    : [];
  const towns = Math.max(clients.length, marchTowns.length) + (clients.length && marchTowns.length ? Math.min(clients.length, marchTowns.length) * 0.5 : 0);
  const holdings = (Array.isArray(asc.holdings) ? asc.holdings.length : 0)
    + (pLord && pLord.holdings ? (pLord.holdings.size || pLord.holdings.length || 0) : 0);
  const power = Math.max(asc.power | 0, (pLord && pLord.power) | 0);
  const rank = (asc.rung | 0) + (asc.emperor ? 3 : 0);

  // Own faction relay probability
  let ownProb = 0;
  let fromName = null;
  if (towns > 0 || holdings > 0 || rank >= 2) {
    ownProb = towns * 0.038 + holdings * 0.032 + Math.min(0.14, power * 0.0022) + rank * 0.032;
    if (g.march && marchTowns.length) {
      let bestD = Infinity;
      for (const t of marchTowns) {
        const d = Math.hypot((t.x | 0) - (g.march.x | 0), (t.y | 0) - (g.march.y | 0));
        if (d < bestD) { bestD = d; fromName = t.name || 'your town'; }
      }
      if (bestD <= 5) ownProb += 0.16;
      else if (bestD <= 10) ownProb += 0.07;
    } else if (clients.length) {
      fromName = clients[0].name || 'your town';
    } else if (Array.isArray(asc.holdings) && asc.holdings.length) {
      fromName = asc.holdings[0].designation || asc.holdings[0].planeName || 'your holdings';
    } else {
      fromName = asc.houseName || 'your sworn retainers';
    }
  }

  // Friendly other-factions in the Great Game!
  const swornSet = new Set(Array.isArray(asc.swornLords) ? asc.swornLords : []);
  const friendlyAllies = (Array.isArray(gg.lords) ? gg.lords : []).filter((l) => l && !l.isPlayer && !l.blamesPlayer
    && ((l.favour | 0) >= 12 || l.pact || swornSet.has(l.id)));
  let allyProb = 0;
  for (const al of friendlyAllies) {
    const favBoost = Math.min(0.05, Math.max(0, ((al.favour | 0) - 8) * 0.0018));
    const pactBoost = (al.pact || swornSet.has(al.id)) ? 0.035 : 0;
    const pwrBoost = Math.min(0.03, ((al.power | 0) || 10) * 0.0005);
    allyProb += 0.025 + favBoost + pactBoost + pwrBoost;
  }
  allyProb = Math.min(0.38, allyProb);

  const modeScale = mode === 'play' ? 0.55 : 1.0; // deeper roguelike levels take longer for couriers to reach
  ownProb = Math.max(0, Math.min(0.50, ownProb * modeScale));
  allyProb = Math.max(0, Math.min(0.36, allyProb * modeScale));
  const prob = Math.max(0, Math.min(0.62, 1 - (1 - ownProb) * (1 - allyProb)));

  return { prob, ownProb, allyProb, towns: Math.round(towns), territory: holdings, power, rank, friendlyAllies, fromName };
}

/**
 * Roll whether an own-faction OR friendly other-faction aid-unit reaches the
 * unbonded cavalier with a fresh mount (works both overland and in roguelike levels!).
 */
export function tryFactionAidMount(g, mode = 'march', opts = {}) {
  if (!ENABLED || !g || !g.player || !g.mount || !g.mount.onFoot) return null;
  const info = factionAidMountOdds(g, mode);
  if (info.prob <= 0) return null;
  const rand = opts.rand || Math.random;
  const roll = opts.roll != null ? opts.roll : rand();
  if (roll >= info.prob) return null;

  // Choose whether own faction or a friendly other-faction supplied the aid-unit
  const totalW = info.ownProb + info.allyProb;
  const pickAlly = info.allyProb > 0 && (info.ownProb <= 0 || opts.preferAlly || (rand() * totalW) >= info.ownProb);

  if (pickAlly && info.friendlyAllies.length) {
    const ally = info.friendlyAllies[Math.floor(rand() * info.friendlyAllies.length) % info.friendlyAllies.length];
    const allyPower = (ally.power | 0) || 15;
    const q = Math.max(0.32, Math.min(0.94, 0.34 + Math.min(0.34, allyPower * 0.005) + Math.min(0.18, ((ally.favour | 0) || 12) * 0.004)));
    const picked = pickRetinueQualityMount([], rand, { quality: q });
    g.mount = { ...picked.mount, onFoot: false };
    g.player.glyph = g.mount.glyph || '@';
    g.player.momentum = 0;
    if (typeof g.applyKit === 'function') g.applyKit();
    sealBondOnMount(g, `allied aid-unit from ${ally.name}`);

    const rel = ally.pact ? 'sworn pact' : `favour +${ally.favour | 0}`;
    const msg = `ALLIED FACTION AID-UNIT! Riders of ${ally.name} (${rel}, ${info.friendlyAllies.length} friendly house${info.friendlyAllies.length === 1 ? '' : 's'}) bring a ${picked.tierLabel} ${g.mount.name} to save you from unbonded bleed!`;
    if (typeof g.pushLog === 'function') g.pushLog(msg, '#86dcff');
    if (typeof g.setMarchMsg === 'function' && mode === 'march') g.setMarchMsg(msg, '#86dcff');
    if (g.chronicle && typeof g.chronicle.stamp === 'function') {
      g.chronicle.stamp('party', `Allied aid-unit from ${ally.name} delivered ${g.mount.name} to halt unbonded bleed.`);
    }
    return { kind: 'allied-faction-aid', allyId: ally.id, allyName: ally.name, mount: g.mount, tierLabel: picked.tierLabel, info, msg };
  }

  // Own faction dispatch aid-unit — mount quality scales with feudal/social rank & faction power!
  const q = Math.max(0.28, Math.min(0.95, 0.30 + info.rank * 0.085 + Math.min(0.25, info.power * 0.003)));
  const picked = pickRetinueQualityMount([], rand, { quality: q });
  g.mount = { ...picked.mount, onFoot: false };
  g.player.glyph = g.mount.glyph || '@';
  g.player.momentum = 0;
  if (typeof g.applyKit === 'function') g.applyKit();
  sealBondOnMount(g, `faction aid-unit from ${info.fromName}`);

  const msg = `FACTION AID-UNIT! Dispatch riders from ${info.fromName} (territory ${info.territory}, ${info.towns} towns, rank ${info.rank}) thunder up with a ${picked.tierLabel} ${g.mount.name}!`;
  if (typeof g.pushLog === 'function') g.pushLog(msg, '#78f0c8');
  if (typeof g.setMarchMsg === 'function' && mode === 'march') g.setMarchMsg(msg, '#78f0c8');
  if (g.chronicle && typeof g.chronicle.stamp === 'function') {
    g.chronicle.stamp('party', `Faction aid-unit from ${info.fromName} delivered ${g.mount.name} to halt unbonded bleed.`);
  }
  return { kind: 'faction-aid', mount: g.mount, tierLabel: picked.tierLabel, info, msg };
}

/**
 * Tick unbonded life-force bleed on every overland countryside step ('march')
 * or roguelike dungeon/plane turn ('play').
 * Checks faction dispatch aid-unit arrival first, and stops automatically the
 * instant the cavalier acquires a mount at an ostler/mount-seller!
 */
export function tickUnbondedBleed(g, mode = 'play', opts = {}) {
  if (!ENABLED || !g || !g.player) return null;
  const bl = g.player.unbondedBleed;
  if (!bl || !bl.active) return null;
  // Auto-seal if the player mounted up via any ostler, stable, seller, or homing return!
  if (g.mount && !g.mount.onFoot) {
    sealBondOnMount(g, 'mount acquired');
    return { kind: 'sealed' };
  }
  // Check whether high-territory / high-rank faction communications rush an aid-unit mount in!
  const aid = tryFactionAidMount(g, mode, opts);
  if (aid) return aid;

  bl.steps = (bl.steps | 0) + 1;
  // In the roguelike level ('play'), drain every 2nd step so the player has real tactical room to reach an ostler/exit;
  // on the overland countryside ('march'), each league takes a tangible drain (8% max HP, min 2).
  if (mode === 'play' && (bl.steps % 2) === 1) {
    return { kind: 'tick-wait', steps: bl.steps };
  }
  const hpMax = Math.max(10, g.player.hpMax | 0);
  const drain = mode === 'march'
    ? Math.max(2, Math.ceil(hpMax * 0.08))
    : Math.max(1, Math.ceil(hpMax * 0.05));
  g.player.hp = Math.max(0, (g.player.hp | 0) - drain);
  if (typeof g.spawnFloat === 'function' && mode === 'play') {
    g.spawnFloat(g.player.x, g.player.y, `-${drain} BLEED`, '#ff4872');
  }
  const warn = `UNBONDED BLEED (-${drain} HP, ${g.player.hp}/${hpMax}): no mount — reach an ostler, road stable, or mount-seller!`;
  if (mode === 'march') {
    if (typeof g.setMarchMsg === 'function') g.setMarchMsg(warn, '#ff5278');
    if (typeof g.pushLog === 'function') g.pushLog(warn, '#ff5278');
  } else if (bl.steps <= 4 || (bl.steps % 4) === 0) {
    if (typeof g.pushLog === 'function') g.pushLog(warn, '#ff5278');
  }
  if (g.player.hp <= 0) {
    bl.active = false;
    const cause = 'bled out life-force afoot without reaching an ostler or mount-seller';
    if (g.chronicle && typeof g.chronicle.stamp === 'function') {
      g.chronicle.stamp('party', `Died unbonded: ${cause}.`);
    }
    if (typeof g.die === 'function') g.die(cause);
    return { kind: 'fatal', drain };
  }
  return { kind: 'bleed', drain, hp: g.player.hp, steps: bl.steps };
}

/** Paint a pulsing HUD warning pill when unbonded bleed OR psychic shock is active. */
export function paintStatusPill(ctx, g, W, y = 44) {
  if (!ENABLED || !ctx || !g || !g.player) return false;
  const bleeding = !!(g.player.unbondedBleed && g.player.unbondedBleed.active && g.mount && g.mount.onFoot);
  const shocked = !bleeding && !!g.player.psychicShock;
  if (!bleeding && !shocked) return false;
  const label = bleeding
    ? `CRITICAL: UNBONDED LIFE-FORCE BLEED (${g.player.hp}/${g.player.hpMax} HP) — FIND AN OSTLER OR MOUNT-SELLER!`
    : `PSYCHIC SHOCK (INFERIOR MOUNT) — RE-ATTACH TO A PROPER MOUNT OR OSTLER STEED`;
  const bg = bleeding ? 'rgba(90,10,28,0.92)' : 'rgba(66,18,74,0.90)';
  const edge = bleeding ? '#ff4672' : '#d67eff';
  ctx.save();
  ctx.font = 'bold 11px "Courier New", monospace';
  const tw = ctx.measureText ? ctx.measureText(label).width : label.length * 6.8;
  const pw = Math.min(W - 24, tw + 26);
  const px = Math.round((W - pw) * 0.5);
  ctx.fillStyle = bg;
  ctx.fillRect(px, y, pw, 19);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(px + 0.5, y + 0.5, pw - 1, 18);
  ctx.fillStyle = '#ffe9f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, px + pw * 0.5, y + 10);
  ctx.restore();
  return true;
}

/** Paint battlefield loose mounts, unhorsed bleed rings, and quick-remount flashes in 3D field space. */
export function paintBattleMountEvents(ctx, bf, projectFn, cam, W, H, t = 0) {
  if (!ENABLED || !ctx || !bf || typeof projectFn !== 'function') return 0;
  let drawn = 0;
  ctx.save();

  // 1. Loose riderless mounts available to jump onto!
  for (const lm of (bf.looseMounts || [])) {
    const p = projectFn(lm.x, 0.5, lm.z, cam, W, H);
    if (!p || !p.inFront) continue;
    const r = Math.max(5, Math.min(18, (p.scale || 1) * 14));
    ctx.strokeStyle = 'rgba(255,224,132,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.2, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffe594';
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOOSE MOUNT', p.x, p.y - r - 4);
    drawn++;
  }

  // 2. Active unhorsed bleed countdown rings on affected units
  for (const u of (bf.units || [])) {
    if (!u || !u.unhorsed || unitMen(u) <= 0) continue;
    const pos = unitPos(u);
    const p = projectFn(pos.x, 1.0, pos.z, cam, W, H);
    if (!p || !p.inFront) continue;
    const r = Math.max(10, Math.min(28, (p.scale || 1) * 24));
    const pulse = 0.65 + 0.35 * Math.sin(t * 10);
    ctx.strokeStyle = `rgba(255,64,104,${pulse})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ff6b8d';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`UNHORSED ${Math.ceil(u.bleedLeft || 0)}s!`, p.x, p.y - r - 5);
    drawn++;
  }

  // 3. Expanding rings for recent quick-remounts / severance falls
  for (const ev of (bf.mountEvents || [])) {
    const p = projectFn(ev.x, 0.6, ev.z, cam, W, H);
    if (!p || !p.inFront) continue;
    const k = Math.min(1, ev.t / ev.ttl);
    const r = (12 + k * 42) * Math.max(0.5, Math.min(2, p.scale || 1));
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.strokeStyle = ev.color || '#ffd97a';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    if (ev.mountName && k < 0.75) {
      ctx.fillStyle = ev.color || '#ffd97a';
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`REMOUNTED: ${ev.mountName}`, p.x, p.y - r * 0.55 - 8);
    }
    drawn++;
  }

  ctx.restore();
  return drawn;
}

// ----------------------------------------------------------------------------
// SELF-CHECK
// ----------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  const baseGame = {
    cavalierGiven: 'Ser Aldric',
    mount: { id: 'courser', name: 'Ashwind Courser', color: '#c8a878', momMax: 5 },
    planeDef: { id: 'material', name: 'the Material', floor: '#2a4630', tint: '#0a1410', accent: '#8fd694' },
    party: [{ name: 'Bram', job: 'chirurgeon', alive: true, color: '#58c996' }],
    stores: { remounts: 1 },
    greatGame: { lords: [{ id: 'h1', name: 'House Veyne', favour: 20, power: 14 }, { id: 'h2', name: 'House Corin', favour: 18, power: 12 }] },
    renown: () => 50,
    generousYields: 2,
    returnedKit: 1,
    townGiftsGiven: 1,
    gearRefusals: 0,
    rashTownPresses: 0,
    bounty: 0,
  };

  // 1. Excess mount -> reattached
  if (chooseOutcome(baseGame, { forced: true }) !== 'reattached') problems.push('excess mount should pick reattached');
  // 2. No excess mount + high respect -> chivalrous harmless mount
  const respectedG = { ...baseGame, stores: { remounts: 0 } };
  if (chooseOutcome(respectedG, { forced: true }) !== 'chivalrous') problems.push('high respect should pick chivalrous');
  // 3. No excess mount + moderate standing -> inferior mount (psychic injury)
  const midG = {
    ...respectedG,
    renown: () => 24,
    generousYields: 0, returnedKit: 0, townGiftsGiven: 0,
    greatGame: { lords: [{ id: 'h1', name: 'House Veyne', favour: 2, power: 10 }] },
  };
  if (chooseOutcome(midG, { forced: true }) !== 'inferior') problems.push('moderate respect should pick inferior');
  // 4. No excess mount + low/reviled standing + forced -> unbonded fatal severance
  const lowG = {
    ...midG,
    renown: () => 4,
    gearRefusals: 3,
    bounty: 2,
    greatGame: { lords: [{ id: 'h1', name: 'House Veyne', favour: -24, blamesPlayer: true, power: 14 }] },
  };
  if (chooseOutcome(lowG, { forced: true }) !== 'unbonded') problems.push('reviled forced yank should pick unbonded');

  // 5. Ordinary battle mischance: retinue spare odds, median quality mount picker & immediate 3D mount swap
  if (mischanceProb({ dmg: 2, hpMax: 30 }) !== 0) problems.push('glancing hit should have 0 mischance');
  if (mischanceProb({ dmg: 12, hpMax: 30, weaponKind: 'pike', bardingAc: 0 }) <= mischanceProb({ dmg: 12, hpMax: 30, weaponKind: 'pike', bardingAc: 8 })) {
    problems.push('barding AC should reduce mischance probability');
  }
  if (retinueSpareOdds(5, false) <= retinueSpareOdds(0, false) || retinueSpareOdds(5, false) < 0.85) {
    problems.push('plenty of nearby retinue should give high spare-mount odds');
  }
  const eliteQ = medianRetinueQuality([{ promoted: true, rung: 4, name: 'Paladin Knight', mount: 'charger' }]);
  const levyQ = medianRetinueQuality([{ name: 'Peasant Levy', rung: 0 }]);
  if (eliteQ <= levyQ + 0.3) problems.push('elite retinue quality should exceed levy retinue quality');

  const mockBf = {
    seed: 1249, tacticalTime: 10, looseMounts: [], mountEvents: [],
    units: [
      { name: 'Enemy Captain', side: 'right', vx: 0, vz: 4, men: 10, men0: 10, morale: 0.85, isCommander: true, mount: 'courser', fig: { name: 'Enemy Captain', mount: 'courser' } },
      { name: 'Enemy Escort 1', side: 'right', vx: 3, vz: 5, men: 20, men0: 20, morale: 0.85, fig: { name: 'Knight Escort', promoted: true, rung: 3 } },
      { name: 'Enemy Escort 2', side: 'right', vx: -3, vz: 6, men: 20, men0: 20, morale: 0.85, fig: { name: 'Lancer Escort', promoted: true, rung: 3 } },
      { name: 'Player Vanguard', side: 'left', vx: -20, vz: -4, men: 10, men0: 10, morale: 0.85, isCommander: true, mount: 'courser', fig: { name: 'Player Vanguard', mount: 'courser' } },
    ],
  };
  const foeRes = handleBattleMountLoss(mockBf, mockBf.units[0], { spareRoll: 0.1 });
  if (!foeRes || foeRes.kind !== 'quick-remount' || !foeRes.mount || mockBf.units[0].mount !== foeRes.mount.id || mockBf.units[0].mount === 'courser') {
    problems.push('enemy captain with nearby retinue should quick-remount onto a new 3D mount immediately');
  }
  const plyRes = handleBattleMountLoss(mockBf, mockBf.units[3], { spareRoll: 0.99 });
  if (!plyRes || plyRes.kind !== 'critical-unhorsed' || !mockBf.units[3].unhorsed) {
    problems.push('isolated rider failing spare roll should enter critical unhorsed bleed');
  }
  // Drop a loose mount next to player -> next tick rescues them & updates 3D mount id!
  mockBf.looseMounts.push({ x: -19, z: -4, ttl: 12, color: '#d8c298' });
  tickBattleMischance(mockBf, 0.5);
  if (mockBf.units[3].unhorsed || !mockBf.units[3].mount) problems.push('loose mount within reach should rescue unhorsed rider onto new mount');

  // 6. All 4 scenes compose with non-empty explanations & paint without throwing on mock 2D ctx
  const noop = () => {};
  const mockCtx = {
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, rect: noop, roundRect: noop, fill: noop, stroke: noop,
    fillRect: noop, strokeRect: noop, fillText: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    measureText: (s) => ({ width: String(s || '').length * 7 }),
  };
  for (const out of OUTCOMES) {
    const sc = composeYankScene(baseGame, { forceOutcome: out, claimant: { id: 'h1', name: 'House Veyne', color: '#c85a5a' } });
    if (!sc || !sc.narrative || sc.narrative.explanation.length < 3) problems.push(`incomplete explanation for ${out}`);
    for (const t of [0.5, 2.8, 5.5]) {
      if (!paintYankScene(mockCtx, sc, 960, 640, t)) problems.push(`paint failed for ${out} @ ${t}`);
    }
  }
  return { ok: problems.length === 0, problems, outcomes: OUTCOMES.length };
}
