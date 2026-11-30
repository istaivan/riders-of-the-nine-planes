// ============================================================================
// CASTER TACTICS — V1250_CASTER_TACTICS (Riders 12.50, Gemini 4 Neon).
//
// Closes DEFERRAL_LEDGER.md v11.77–v11.82 open item:
//   "ordinary caster wings still aim their own casts at the nearest foe
//    (only the essence surge has a tactician); tactician thresholds 55/30"
//
// One function and one scale for both sides: ordinary battlefield caster wings
// read the same Destiny-of-an-Emperor tactician tiers (55+ whole-field, 30+
// greatest clump, <30 nearest-foe by eye) alongside SLOPES.blastFactor so
// smart battle magi:
//   - never waste blasts behind a shadowing ridge
//   - target clustered multi-company midpoints (burst/ring/cloud) or piercing
//     multi-company rays (line) at skill 55+
//   - prioritize massive beasts / Edge Beasts, active siege engine crews, and
//     hostile ranged/caster counter-battery
//   - avoid dropping slowing cloud/ring zones onto engaged friendly melee
//
// Master knob: setCasterTactics(false) restores exact 12.49 nearest-foe aim.
// Pure module: zero RNG, zero DOM, deterministic tie-breaks.
// ============================================================================

import * as SLOPES from './slopes.js';

export const MARK = 'V1250_CASTER_TACTICS';

let ENABLED = true;
export function setCasterTactics(v) { ENABLED = !!v; return ENABLED; }
export function casterTacticsOn() { return ENABLED; }

export const SKILL_CLUMP = 30;
export const SKILL_WHOLE = 55;

const posOf = (u) => ({
  x: u && u.vx != null ? u.vx : (u && u.ax) || 0,
  z: u && u.vz != null ? u.vz : (u && u.az) || 0,
});

function distToSeg(px, pz, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
  if (l2 < 1e-6) return Math.hypot(px - x0, pz - z0);
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / l2));
  return Math.hypot(px - (x0 + t * dx), pz - (z0 + t * dz));
}

/** Spell radius matching battlefield.js casterTick exactly. */
export function spellRadiusOf(shape) {
  if (shape === 'line') return 1.6;
  if (shape === 'burst') return 3.2;
  if (shape === 'ring') return 3.8;
  return 4.4;
}

/**
 * Compute effective caster-aim skill (0..100) for unit `u` on `bf`, combining
 * the side's Acting Tactician skill (when supplied) with the caster unit's own
 * battle experience (casts made this battle + officer/commander standing).
 */
export function casterSkill(bf, u, advice = null) {
  if (!u) return 0;
  let skill = advice && Number.isFinite(advice.skill) ? advice.skill : 0;
  if (!advice) {
    let casts = 0;
    for (const c of (bf && bf.casts) || []) {
      if (c && c.side === u.side && c.i === u.i) casts += 1;
    }
    const fig = u.fig || {};
    let own = 40 + Math.min(15, casts * 3);
    if (u.isCommander) own += 10;
    if ((fig.rung | 0) >= 3 || (u.level | 0) >= 4 || fig.promoted) own += 8;
    if (bf && bf.sideTactics && Number.isFinite(bf.sideTactics[u.side])) {
      own = Math.max(own, bf.sideTactics[u.side]);
    }
    skill = own;
  } else {
    const fig = u.fig || {};
    if ((fig.rung | 0) >= 3 || fig.promoted) skill += 6;
  }
  return Math.max(0, Math.min(100, Math.round(skill)));
}

/** Priority weight of an enemy company: beasts, active siege engines, ranged/casters. */
export function targetPriority(bf, f) {
  if (!f) return { mult: 1, tag: 'rank' };
  const fig = f.fig || {};
  const job = String(fig.job || fig.name || '').toLowerCase();
  if (f.species || f.beast || f.isEdgeBeast || /dragon|wyrm|drake|ogre|colossus|titan|manticore|hydra|leviathan|griffon|roc/.test(job)) {
    return { mult: 1.45, tag: 'beast' };
  }
  // Active siege engine crews or units right beside an intact attacking siege engine
  if (bf && bf.siege && Array.isArray(bf.siege.engines)) {
    const fp = posOf(f);
    const nearEng = bf.siege.engines.some((e) => e && !e.dead && !e.done && e.hp > 0
      && (e.crew === f || Math.hypot((e.x || 0) - fp.x, (e.z || 0) - fp.z) <= 3.5));
    if (nearEng) return { mult: 1.40, tag: 'engine' };
  }
  if (fig.ranged || /magi|mage|magus|wizard|caster|arch|bow|arbalest|sling/.test(job)) {
    return { mult: 1.20, tag: 'ranged' };
  }
  return { mult: 1.0, tag: 'rank' };
}

/**
 * Nearest-foe baseline (12.49 parity & skill < 30 eye tier).
 */
function aimNearest(ux, uz, reach, foes) {
  let target = null, best = Infinity;
  for (const f of foes) {
    const fp = posOf(f);
    const d = Math.hypot(fp.x - ux, fp.z - uz);
    if (d < best) { best = d; target = f; }
  }
  if (!target || best > reach) return null;
  const tp = posOf(target);
  return {
    x: tp.x, z: tp.z, target, dist: best, caught: Math.max(1, Math.round(target.men * 0.1)),
    companies: 1, tactical: false, tier: 'eye', reason: 'nearest', skill: 0,
  };
}

/**
 * Evaluate a candidate aim point (ax, az) with the exact geometry & SLOPES.blastFactor
 * used by battlefield.casterTick.
 */
function scoreCandidate(bf, u, sp, radius, ax, az, ux, uz, foes, allies) {
  let score = 0, caught = 0, companies = 0;
  let primary = null, primaryVal = -1, topTag = 'rank';
  const blastFn = (SLOPES && typeof SLOPES.blastFactor === 'function')
    ? SLOPES.blastFactor : () => 1;
  const maskedFn = (SLOPES && typeof SLOPES.maskedUnits === 'function')
    ? SLOPES.maskedUnits : () => false;
  const losMult = maskedFn(bf, { ax: ux, az: uz }, { ax, az })
    ? (SLOPES.BLAST_SHADOW || 0.4) : 1.0;

  for (const f of foes) {
    const fp = posOf(f);
    const d = sp.shape === 'line'
      ? distToSeg(fp.x, fp.z, ux, uz, ax, az)
      : Math.hypot(fp.x - ax, fp.z - az);
    if (d > radius) continue;
    const bfMult = blastFn(bf, ax, az, fp.x, fp.z) * losMult;
    const kills = Math.max(1, Math.round((f.men || 0) * (sp.frac || 0.12) * bfMult));
    const pri = targetPriority(bf, f);
    const val = kills * pri.mult;
    caught += kills;
    companies += 1;
    score += val;
    if (val > primaryVal) {
      primaryVal = val;
      primary = f;
      topTag = pri.tag;
    }
  }
  if (!companies || !primary) return null;
  // Multi-company cluster bonus (reward catching 2+ formations in one cast)
  if (companies >= 2) score *= (1 + 0.18 * (companies - 1));
  // Friendly-fire discipline for slowing ring/cloud spells: avoid overlapping engaged friendlies
  if (sp.slows && allies && allies.length) {
    let overlapFriends = 0;
    for (const al of allies) {
      if (!al || al === u || al.men <= 0 || al.broken || al.withdrawn) continue;
      const ap = posOf(al);
      if (Math.hypot(ap.x - ax, ap.z - az) <= radius * 0.85) overlapFriends += 1;
    }
    if (overlapFriends > 0) score *= Math.max(0.25, 1 - 0.35 * overlapFriends);
  }
  const dist = Math.hypot(ax - ux, az - uz);
  const reason = companies >= 2 ? 'cluster' : topTag !== 'rank' ? topTag : 'clump';
  return { x: ax, z: az, target: primary, dist, caught, companies, score, reason };
}

/**
 * Choose where an ordinary battlefield caster wing aims its spell.
 * Deterministic: higher score -> more companies -> nearer caster -> earlier candidate.
 */
export function aimCasterSpell(bf, u, sp, reach, foes, opts = {}) {
  if (!u || !sp || !Array.isArray(foes) || !foes.length) return null;
  const up = posOf(u);
  const ux = up.x, uz = up.z;
  const inReach = [];
  for (const f of foes) {
    if (!f || f.men <= 0 || f.broken || f.withdrawn) continue;
    const fp = posOf(f);
    const d = Math.hypot(fp.x - ux, fp.z - uz);
    if (d <= reach) inReach.push({ f, x: fp.x, z: fp.z, d });
  }
  if (!inReach.length) return null;

  if (!ENABLED) {
    return aimNearest(ux, uz, reach, inReach.map((e) => e.f));
  }

  const skill = opts.skill != null ? opts.skill : casterSkill(bf, u, opts.advice || null);
  const tier = skill >= SKILL_WHOLE ? 'whole' : skill >= SKILL_CLUMP ? 'clump' : 'eye';
  if (tier === 'eye') {
    const res = aimNearest(ux, uz, reach, inReach.map((e) => e.f));
    if (res) res.skill = skill;
    return res;
  }

  const radius = spellRadiusOf(sp.shape);
  const allies = u.side === 'left' ? (bf && bf.left) : (bf && bf.right);
  const cands = [];
  for (const e of inReach) {
    cands.push({ x: e.x, z: e.z });
  }
  // At skill 55+ ('whole'), also consider pairwise midpoints of close clusters (for AoE)
  // and extended rays through aligned companies (for line spells)
  if (tier === 'whole' && inReach.length >= 2) {
    const maxPair = Math.min(inReach.length, 10);
    for (let i = 0; i < maxPair; i++) {
      for (let j = i + 1; j < maxPair; j++) {
        const a = inReach[i], b = inReach[j];
        if (sp.shape === 'line') {
          // Aim at the farther of the two if the nearer sits close to the ray
          const far = a.d >= b.d ? a : b;
          const near = a.d >= b.d ? b : a;
          if (distToSeg(near.x, near.z, ux, uz, far.x, far.z) <= radius) {
            cands.push({ x: far.x, z: far.z });
          }
        } else {
          const gap = Math.hypot(a.x - b.x, a.z - b.z);
          if (gap <= radius * 2.05) {
            const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
            if (Math.hypot(mx - ux, mz - uz) <= reach) {
              cands.push({ x: mx, z: mz });
            }
          }
        }
      }
    }
  }

  let best = null;
  for (const c of cands) {
    const ev = scoreCandidate(bf, u, sp, radius, c.x, c.z, ux, uz, foes, allies);
    if (!ev) continue;
    if (
      !best
      || ev.score > best.score + 1e-6
      || (Math.abs(ev.score - best.score) <= 1e-6 && ev.companies > best.companies)
      || (Math.abs(ev.score - best.score) <= 1e-6 && ev.companies === best.companies && ev.dist < best.dist - 1e-6)
    ) {
      best = ev;
    }
  }
  if (!best) return aimNearest(ux, uz, reach, inReach.map((e) => e.f));
  best.tactical = true;
  best.tier = tier;
  best.skill = skill;
  return best;
}

/** Record telemetry onto bf.casterAimStats (read-only audit / inspect; never alters RNG). */
export function recordAimStat(bf, aim) {
  if (!bf || !aim) return;
  const st = bf.casterAimStats || (bf.casterAimStats = {
    total: 0, tactical: 0, multiCompany: 0, antiBeast: 0, antiEngine: 0,
  });
  st.total += 1;
  if (aim.tactical) st.tactical += 1;
  if ((aim.companies | 0) >= 2) st.multiCompany += 1;
  if (aim.reason === 'beast') st.antiBeast += 1;
  if (aim.reason === 'engine') st.antiEngine += 1;
}

/**
 * Paint a pre-impact tactical arcana targeting reticle (dashed ring + focus crosshair
 * for burst/ring/cloud, or focused beam corridor for line) while a tactically aimed
 * spell mark is in flight (tacticalTime < sm.land).
 */
export function paintTacticalReticle(bf, sm, ground, g, cam, w, h, project, plot, fade) {
  if (!ENABLED || !sm || !sm.tacticalAim || !project || !plot) return 0;
  const now = (bf && bf.tacticalTime) || 0;
  if (now < sm.born || now >= sm.land) return 0;
  const frac = Math.max(0, Math.min(1, (now - sm.born) / Math.max(0.05, sm.land - sm.born)));
  const ink = sm.ink || '#ffd76a';
  const relief = (g && g.relief) || 1;
  const atH = (x, z) => (ground && typeof ground.at === 'function' ? (ground.at(x, z).h || 0) * relief : 0);
  let plotted = 0;

  if (sm.shape === 'line') {
    for (let k = 1; k <= 10; k++) {
      const t = k / 10;
      const px = sm.x0 + (sm.x - sm.x0) * t;
      const pz = sm.z0 + (sm.z - sm.z0) * t;
      const pp = project(px, atH(px, pz) + 0.18, pz, cam, w, h);
      if (!pp) continue;
      plot(pp.sx, pp.sy, Math.max(0.05, pp.depth - 1.4), (k === 10 ? '+' : ':'), fade ? fade(ink, pp.depth) : ink);
      plotted += 1;
    }
    return plotted;
  }

  // Shrinking focus ring tightening onto the target impact zone
  const r = Math.max(0.8, (sm.radius || 3.2) * (1.15 - 0.25 * frac));
  const steps = 12;
  for (let k = 0; k < steps; k++) {
    const a = (k / steps) * Math.PI * 2 + frac * 1.4;
    const px = sm.x + Math.cos(a) * r;
    const pz = sm.z + Math.sin(a) * r;
    const pp = project(px, atH(px, pz) + 0.16, pz, cam, w, h);
    if (!pp) continue;
    plot(pp.sx, pp.sy, Math.max(0.05, pp.depth - 1.4), (k % 3 === 0 ? 'o' : '.'), fade ? fade(ink, pp.depth) : ink);
    plotted += 1;
  }
  const cp = project(sm.x, atH(sm.x, sm.z) + 0.22, sm.z, cam, w, h);
  if (cp) {
    plot(cp.sx, cp.sy, Math.max(0.05, cp.depth - 1.5), (sm.caughtCompanies >= 2 ? 'X' : '+'), fade ? fade('#fff3c4', cp.depth) : '#fff3c4');
    plotted += 1;
  }
  return plotted;
}

/**
 * Paint luminous 2D-canvas tactical lock-on reticles & beam corridors over the 3D
 * battlefield while tactically aimed caster spells are in flight (now < sm.land).
 */
export function paintCanvasReticles(ctx, bf, cam, projectFn, cols, rows, cellW, cellH, top = 0) {
  if (!ENABLED || !ctx || !bf || !Array.isArray(bf.spellMarks) || !projectFn) return 0;
  const now = bf.tacticalTime || 0;
  const g = bf.g || { relief: 1 };
  const ground = bf.ground;
  const atH = (x, z) => (ground && typeof ground.at === 'function' ? (ground.at(x, z).h || 0) * (g.relief || 1) : 0);
  const toScreen = (x, y, z) => {
    const p = projectFn(x, y, z, cam, cols, rows);
    if (!p || p.depth <= 0.3) return null;
    return { x: p.sx * cellW, y: top + p.sy * cellH, depth: p.depth };
  };
  let drawn = 0;
  ctx.save();
  for (const sm of bf.spellMarks) {
    if (!sm || !sm.tacticalAim || now < sm.born || now >= sm.land) continue;
    const frac = Math.max(0, Math.min(1, (now - sm.born) / Math.max(0.05, sm.land - sm.born)));
    const ink = sm.ink || '#ffd76a';
    const center = toScreen(sm.x, atH(sm.x, sm.z) + 0.22, sm.z);
    if (!center) continue;
    const pulse = 0.65 + 0.35 * Math.sin(now * 14);
    if (sm.shape === 'line') {
      const origin = toScreen(sm.x0, atH(sm.x0, sm.z0) + 0.28, sm.z0);
      if (origin) {
        ctx.strokeStyle = ink;
        ctx.globalAlpha = 0.32 * pulse;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(center.x, center.y);
        ctx.stroke();
        ctx.globalAlpha = 0.88;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(center.x, center.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    // Projected ground ring (exact 3D perspective polygon around (sm.x, sm.z))
    const r = Math.max(1.0, (sm.radius || 3.2) * (1.12 - 0.20 * frac));
    const ringPts = [];
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2 + frac * 0.9;
      const sp = toScreen(sm.x + Math.cos(a) * r, atH(sm.x + Math.cos(a) * r, sm.z + Math.sin(a) * r) + 0.16, sm.z + Math.sin(a) * r);
      if (sp) ringPts.push(sp);
    }
    if (ringPts.length >= 6) {
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.13 * pulse;
      ctx.beginPath();
      ctx.moveTo(ringPts[0].x, ringPts[0].y);
      for (let k = 1; k < ringPts.length; k++) ctx.lineTo(ringPts[k].x, ringPts[k].y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Crisp crosshair & tactical reason tag
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(center.x - 8, center.y); ctx.lineTo(center.x + 8, center.y);
    ctx.moveTo(center.x, center.y - 6); ctx.lineTo(center.x, center.y + 6);
    ctx.stroke();

    const tag = sm.aimReason === 'beast' ? 'ANTI-BEAST'
      : sm.aimReason === 'engine' ? 'ANTI-SIEGE'
        : (sm.caughtCompanies | 0) >= 2 ? `CLUSTER x${sm.caughtCompanies}`
          : 'TACTICAL LOCK';
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = Math.max(58, ctx.measureText(tag).width + 12);
    ctx.fillStyle = 'rgba(8,10,16,0.82)';
    ctx.fillRect(center.x - tw / 2, center.y - 24, tw, 14);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(center.x - tw / 2, center.y - 24, tw, 14);
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(tag, center.x, center.y - 17);
    drawn += 1;
  }
  ctx.restore();
  return drawn;
}

// ============================================================================
// SELF-CHECK
// ============================================================================

export function selfCheck() {
  const problems = [];
  const flatGround = { at: () => ({ h: 0 }) };
  const ridgeGround = { at: (_x, z) => ({ h: Math.abs(z - 4) < 1.2 ? 5.0 : 0 }) };
  const caster = { i: 1, side: 'left', ax: 0, az: 0, men: 60, men0: 60, fig: { job: 'magi', name: 'Battle Magi' } };
  const spBurst = { name: 'Cinder Volley', shape: 'burst', frac: 0.18, reach: 16, ink: '#ff7a2a' };
  const spLine = { name: 'Aether Lance', shape: 'line', frac: 0.18, reach: 18, ink: '#66e0ff' };

  // 1. Novice (<30) & knob OFF both pick nearest lone skirmisher
  const foes1 = [
    { i: 10, side: 'right', ax: 0, az: 4, men: 18, fig: { job: 'foot' } },
    { i: 11, side: 'right', ax: 1.5, az: 10, men: 180, fig: { job: 'foot' } },
    { i: 12, side: 'right', ax: -1.5, az: 10, men: 180, fig: { job: 'foot' } },
  ];
  const bfFlat = { ground: flatGround, g: { relief: 1 }, left: [caster], right: foes1 };
  const eyeAim = aimCasterSpell(bfFlat, caster, spBurst, 16, foes1, { skill: 20 });
  if (!eyeAim || eyeAim.target.i !== 10 || eyeAim.tactical) problems.push('novice <30 did not aim at nearest foe');

  setCasterTactics(false);
  const offAim = aimCasterSpell(bfFlat, caster, spBurst, 16, foes1, { skill: 80 });
  setCasterTactics(true);
  if (!offAim || offAim.target.i !== 10 || offAim.tactical) problems.push('knob OFF did not restore nearest-foe parity');

  // 2. Skill 55+ picks midpoint of the two 180-man companies over the closer 18-man skirmisher
  const wholeAim = aimCasterSpell(bfFlat, caster, spBurst, 16, foes1, { skill: 65 });
  if (!wholeAim || !wholeAim.tactical || wholeAim.companies !== 2 || Math.abs(wholeAim.x) > 0.2) {
    problems.push(`whole-tier midpoint failed: ${JSON.stringify(wholeAim && { x: wholeAim.x, c: wholeAim.companies })}`);
  }

  // 3. Ridge shadow avoidance: prefers unmasked target over shadowed equal target
  const foesRidge = [
    { i: 20, side: 'right', ax: 0, az: 8, men: 120, fig: { job: 'foot' } },   // behind ridge at z=4
    { i: 21, side: 'right', ax: 8, az: 1, men: 120, fig: { job: 'foot' } },   // clear sightline
  ];
  const bfRidge = { ground: ridgeGround, g: { relief: 1 }, left: [caster], right: foesRidge };
  const rAim = aimCasterSpell(bfRidge, caster, spBurst, 16, foesRidge, { skill: 45 });
  if (!rAim || rAim.target.i !== 21) problems.push('caster failed to prefer clear target over ridge-shadowed target');

  // 4. Line spell pierces two aligned companies over single closer off-axis company
  const foesLine = [
    { i: 30, side: 'right', ax: -6, az: 3, men: 70, fig: { job: 'foot' } },
    { i: 31, side: 'right', ax: 0, az: 6, men: 90, fig: { job: 'foot' } },
    { i: 32, side: 'right', ax: 0, az: 12, men: 90, fig: { job: 'foot' } },
  ];
  const lAim = aimCasterSpell(bfFlat, caster, spLine, 18, foesLine, { skill: 65 });
  if (!lAim || lAim.companies < 2 || lAim.z < 11) {
    problems.push(`line piercing aim failed: ${JSON.stringify(lAim && { x: lAim.x, z: lAim.z, c: lAim.companies })}`);
  }

  // 5. Giant beast priority over equal ordinary infantry
  const foesBeast = [
    { i: 40, side: 'right', ax: -6, az: 6, men: 100, fig: { job: 'foot' } },
    { i: 41, side: 'right', ax: 6, az: 6, men: 100, species: 'ogres', fig: { job: 'ogres' } },
  ];
  const bAim = aimCasterSpell(bfFlat, caster, spBurst, 16, foesBeast, { skill: 45 });
  if (!bAim || bAim.target.i !== 41 || bAim.reason !== 'beast') {
    problems.push('caster did not prioritize giant beast over equal infantry');
  }

  return problems;
}
