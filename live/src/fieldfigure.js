// ============================================================================
// THE FIELD FIGURINE — v12.02 (V1202_MARCH_OUT).
//
// The body the great field already draws for one man of a wing: the coat on
// the flag, the livery tunic, the helm, the shield, and the weapon that wing
// carries. The march-out calls this same function. The field calls it too.
// ============================================================================

import { drawArmsRect, liveryOf } from './heraldry.js';
import { menK } from './unittypes.js';

export const MARK = 'V1202_MARCH_OUT';

function cloth(arms, u, ink, side) {
  let liv = null;
  try { if (arms) liv = liveryOf(arms); } catch (_) { liv = null; }
  const hex = (t) => (t && typeof t === 'object' && t.hex) ? t.hex : (typeof t === 'string' ? t : null);
  const primary = (liv && liv.primary) || hex(arms && arms.field) || u.primary || u.color || ink || '#8a3a2a';
  const secondary = (liv && liv.secondary) || hex(arms && arms.charge) || u.secondary
    || (side === 'left' ? '#ffd76a' : '#b0c4de');
  return { primary, secondary };
}

/**
 * One man, as the field draws him.
 * spec: { x, y, size, side, beat, i, u, unitArms, ink, firing, braced, charging,
 *         waver, hold, song, actColor, showMen }
 * Returns { weapon } so a harness can see which arm the same tests chose.
 */
export function drawFieldFigure(ctx, spec) {
  if (!ctx || !spec || !spec.u) return null;
  const u = spec.u;
  const size = Math.max(8, spec.size | 0 || 16);
  const side = spec.side === 'right' ? 'right' : 'left';
  const p = { x: spec.x, y: spec.y };
  const beat = spec.beat | 0;
  const i = spec.i | 0;
  const unitArms = spec.unitArms || u.arms || null;
  const ink = spec.ink || u.color || '#c9a86a';
  const figDir = side === 'left' ? 1 : -1;
  const firing = !!spec.firing;
  const isBraced = !!spec.braced;
  const isCharge = !!spec.charging;
  const isWaver = !!spec.waver;
  const { primary: livery1, secondary: livery2 } = cloth(unitArms, u, ink, side);
  let weapon = 'blade';

  if (unitArms) {
    ctx.save();
    const fSize = Math.max(9, Math.min(20, Math.round(size * 0.58)));
    const poleX = Math.round(p.x + (side === 'left' ? -size * 0.35 : size * 0.35));
    const poleTop = Math.round(p.y - size * 0.95 - fSize);
    const poleBot = Math.round(p.y - size * 0.1);
    ctx.strokeStyle = '#c8b998';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(poleX, poleBot);
    ctx.lineTo(poleX, poleTop);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(poleX - 1, poleTop - 2, 3, 2);
    const fx = side === 'left' ? poleX + 1 : poleX - fSize - 1;
    try {
      drawArmsRect(ctx, unitArms, fx, poleTop, fSize, fSize);
    } catch (_) {
      ctx.fillStyle = u.color || ink;
      ctx.fillRect(fx, poleTop, fSize, fSize);
    }
    ctx.strokeStyle = 'rgba(10,12,18,0.85)';
    ctx.lineWidth = 1;
    ctx.strokeRect(fx, poleTop, fSize, fSize);
    ctx.restore();
  }

  ctx.save();
  if (isWaver) ctx.globalAlpha = 0.45;
  const legStride = isBraced ? 0.35 : (isCharge ? Math.sin(beat * 2.5) * 0.45 : Math.sin(beat * 1.2 + i * 0.8) * 0.28);
  const groundY = p.y + size * 0.22;
  const hipY = p.y - size * 0.12;

  ctx.strokeStyle = '#2b2a27';
  ctx.lineWidth = Math.max(1, size * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - size * 0.12, hipY);
  ctx.lineTo(p.x - size * 0.12 - legStride * size * 0.4, groundY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x + size * 0.12, hipY);
  ctx.lineTo(p.x + size * 0.12 + legStride * size * 0.4, groundY);
  ctx.stroke();

  ctx.fillStyle = livery1;
  ctx.fillRect(p.x - size * 0.22, p.y - size * 0.48, size * 0.44, size * 0.36);
  ctx.fillStyle = livery2;
  ctx.fillRect(p.x - size * 0.08, p.y - size * 0.48, size * 0.16, size * 0.36);
  ctx.fillStyle = '#3a2718';
  ctx.fillRect(p.x - size * 0.22, hipY - size * 0.04, size * 0.44, Math.max(1, size * 0.05));

  const headR = Math.max(2, size * 0.15);
  const headY = p.y - size * 0.65;
  ctx.fillStyle = '#7a8594';
  ctx.beginPath();
  ctx.arc(p.x, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#32373e';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = '#12151a';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(p.x - headR * 0.4, headY);
  ctx.lineTo(p.x + headR * 0.4, headY);
  ctx.stroke();
  ctx.fillStyle = livery2;
  ctx.beginPath();
  ctx.moveTo(p.x, headY - headR);
  ctx.lineTo(p.x - figDir * headR * 0.8, headY - headR * 1.5);
  ctx.lineTo(p.x + figDir * headR * 0.2, headY - headR * 0.8);
  ctx.closePath();
  ctx.fill();

  const shieldX = p.x - figDir * size * 0.25;
  const shieldY = p.y - size * 0.28;
  const sW = size * 0.26, sH = size * 0.36;
  ctx.fillStyle = livery1;
  ctx.beginPath();
  ctx.moveTo(shieldX - sW * 0.5, shieldY - sH * 0.5);
  ctx.lineTo(shieldX + sW * 0.5, shieldY - sH * 0.5);
  ctx.lineTo(shieldX + sW * 0.5, shieldY + sH * 0.1);
  ctx.lineTo(shieldX, shieldY + sH * 0.5);
  ctx.lineTo(shieldX - sW * 0.5, shieldY + sH * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d5c292';
  ctx.lineWidth = 1;
  ctx.stroke();

  const wpnKind = (u.kind != null ? String(u.kind) : '') + ' ' + (u.job || '') + ' ' + (u.name || '');
  const isRanged = !!(u.ranged || /bow|archer|shot|dart|sling|siege|wand|rod|staff/i.test(wpnKind));
  const isSpear = /spear|pike|lance|halberd/i.test(wpnKind);
  const isMagic = /wand|rod|staff|nova|mage|wizard/i.test(wpnKind);
  const isNaphtha = !!(u.naphtha || /naphtha|siphon|grenado|cheirosiphon/i.test(wpnKind));
  const wpnX = p.x + figDir * size * 0.22;
  const wpnY = p.y - size * 0.3;

  if (isNaphtha) {
    weapon = 'naphtha';
    const isSiphon = /siphon/i.test(wpnKind) || (u.shot && u.shot.kind === 'siphon_fuel');
    if (isSiphon) {
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = Math.max(1.2, size * 0.09);
      ctx.beginPath();
      ctx.moveTo(wpnX, wpnY);
      const sX = wpnX + figDir * size * 0.52;
      const sY = wpnY - size * 0.1;
      ctx.lineTo(sX, sY);
      ctx.stroke();
      ctx.fillStyle = '#b8860b';
      ctx.fillRect(sX - 1, sY - 2, 3, 4);
      ctx.fillStyle = firing ? '#ffffff' : '#ff4500';
      ctx.beginPath();
      ctx.arc(sX + figDir * 3, sY, Math.max(1.5, size * 0.09), 0, Math.PI * 2);
      ctx.fill();
    } else {
      const potR = Math.max(2.5, size * 0.13);
      const potX = wpnX + figDir * size * 0.24;
      const potY = wpnY - size * 0.06;
      ctx.fillStyle = '#b84a28';
      ctx.beginPath();
      ctx.arc(potX, potY, potR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5a2010';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = '#ffcc00';
      ctx.beginPath();
      ctx.arc(potX, potY - potR, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isMagic) {
    weapon = 'wand';
    ctx.strokeStyle = '#634b35';
    ctx.lineWidth = Math.max(1, size * 0.08);
    ctx.beginPath();
    ctx.moveTo(wpnX, wpnY);
    const wTipX = wpnX + figDir * size * 0.45;
    const wTipY = wpnY - size * 0.2;
    ctx.lineTo(wTipX, wTipY);
    ctx.stroke();
    ctx.fillStyle = firing ? '#ffffff' : '#66e0ff';
    ctx.beginPath();
    ctx.arc(wTipX, wTipY, Math.max(2, size * 0.1), 0, Math.PI * 2);
    ctx.fill();
  } else if (isRanged) {
    weapon = 'bow';
    ctx.strokeStyle = '#7c532b';
    ctx.lineWidth = Math.max(1, size * 0.07);
    const bRad = size * 0.25;
    const aAngle = figDir > 0 ? -0.2 : Math.PI + 0.2;
    ctx.beginPath();
    ctx.arc(wpnX + figDir * size * 0.1, wpnY - size * 0.05, bRad, aAngle - 0.7, aAngle + 0.7);
    ctx.stroke();
    ctx.strokeStyle = '#f4ecd8';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(wpnX + figDir * size * 0.1 + Math.cos(aAngle - 0.7) * bRad, wpnY - size * 0.05 + Math.sin(aAngle - 0.7) * bRad);
    ctx.lineTo(wpnX, wpnY - size * 0.05);
    ctx.lineTo(wpnX + figDir * size * 0.1 + Math.cos(aAngle + 0.7) * bRad, wpnY - size * 0.05 + Math.sin(aAngle + 0.7) * bRad);
    ctx.stroke();
  } else if (isSpear) {
    weapon = 'spear';
    const thrust = Math.sin(beat * 2) * size * 0.2;
    ctx.strokeStyle = '#9c8159';
    ctx.lineWidth = Math.max(1, size * 0.08);
    ctx.beginPath();
    ctx.moveTo(wpnX - figDir * size * 0.15 + thrust, wpnY + size * 0.1);
    ctx.lineTo(wpnX + figDir * size * 0.65 + thrust, wpnY - size * 0.08);
    ctx.stroke();
    ctx.fillStyle = '#d2dce8';
    ctx.beginPath();
    const tipX = wpnX + figDir * size * 0.65 + thrust;
    const tipY = wpnY - size * 0.08;
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - figDir * size * 0.15, tipY - size * 0.06);
    ctx.lineTo(tipX - figDir * size * 0.15, tipY + size * 0.06);
    ctx.closePath();
    ctx.fill();
  } else {
    weapon = 'blade';
    const slashA = figDir * (0.3 + Math.sin(beat * 1.8) * 0.65);
    ctx.strokeStyle = '#3a2718';
    ctx.lineWidth = Math.max(1, size * 0.08);
    ctx.beginPath();
    ctx.moveTo(wpnX, wpnY);
    const handX = wpnX + Math.cos(slashA) * size * 0.25;
    const handY = wpnY - Math.sin(slashA) * size * 0.2;
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.strokeStyle = '#e4ecf4';
    ctx.lineWidth = Math.max(1.2, size * 0.09);
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(handX + Math.cos(slashA + 0.4) * size * 0.45, handY - Math.sin(slashA + 0.4) * size * 0.35);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  if (isWaver) ctx.globalAlpha = 0.45;
  ctx.fillStyle = u.color || ink;
  ctx.font = `${size}px "Courier New", monospace`;
  ctx.fillText(u.glyph || '#', p.x, p.y);
  ctx.restore();

  if (u.levyGear && u.levyGear.bling) {
    ctx.fillStyle = '#e8c268';
    ctx.fillText('\u2022', p.x, p.y - size * 0.55);
  }

  const br = u.brandish;
  if (br) {
    const hot = firing || br.hot;
    ctx.save();
    ctx.font = `${Math.max(10, size - 8)}px "Courier New", monospace`;
    ctx.fillStyle = br.color || u.color || '#e8c268';
    ctx.globalAlpha = hot ? 1 : 0.8;
    if (hot) { ctx.shadowColor = br.color || '#66e0ff'; ctx.shadowBlur = 10; }
    const ox = side === 'left' ? size * 0.45 : -size * 0.45;
    ctx.fillText(br.glyph, p.x + ox, p.y - size * 0.35);
    ctx.restore();
  }

  if (spec.hold) {
    ctx.save();
    ctx.strokeStyle = spec.actColor || '#9fd8ff';
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.x - size * 0.45, p.y - size * 0.7, size * 0.9, size);
    ctx.restore();
  }
  if (spec.song) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = `${Math.max(10, size - 8)}px "Courier New", monospace`;
    ctx.fillText('\u266a', p.x, p.y - size * 0.7);
  }
  if (spec.showMen && u.men) {
    ctx.fillStyle = (u.levyGear && u.levyGear.cloth === 'leather') ? '#c9a86a' : '#7f8a96';
    ctx.font = '9px "Courier New", monospace';
    ctx.fillText(menK(u.men | 0), p.x, p.y + size * 0.7);
  }
  if (u.pips && u.pips.length) {
    ctx.font = '9px "Courier New", monospace';
    u.pips.forEach((pip, k) => {
      ctx.fillStyle = u.color || '#c9a86a';
      ctx.fillText(pip.glyph, p.x + (k - (u.pips.length - 1) / 2) * 8, p.y + size * 1.05);
    });
  }
  return { weapon };
}

export function selfCheck() {
  const problems = [];
  const ctx = new Proxy({}, {
    get() { return () => {}; },
    set() { return true; },
  });
  const spear = drawFieldFigure(ctx, {
    x: 20, y: 40, size: 16, side: 'left', beat: 1, i: 0,
    u: { name: 'the line', job: 'your spears', kind: 0, glyph: '/', color: '#c9a86a', men: 400 },
    ink: '#c9a86a', showMen: true,
  });
  if (!spear || spear.weapon !== 'spear') problems.push('a spear file keeps the spear');
  const bow = drawFieldFigure(ctx, {
    x: 40, y: 40, size: 16, side: 'left', beat: 1,
    u: { name: 'the skirmishers', job: 'archers', ranged: true, glyph: '}', color: '#c9a86a' },
    ink: '#c9a86a',
  });
  if (!bow || bow.weapon !== 'bow') problems.push('a bow file keeps the bow');
  const pot = drawFieldFigure(ctx, {
    x: 60, y: 40, size: 16, side: 'left', beat: 0,
    u: { name: 'the naphtha throwers', job: 'naphtha', naphtha: true, glyph: 'o', color: '#ff5522' },
    ink: '#ff5522',
  });
  if (!pot || pot.weapon !== 'naphtha') problems.push('a naphtha file keeps the pot');
  return problems;
}
