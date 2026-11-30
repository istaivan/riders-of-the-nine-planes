// ============================================================================
// THE BESTIARY ON THE FIELD — v11.55. The Great Field drew every unit as ranks
// of men; a monster host (outsiders.js monsterScene) was 1,000 infantry with
// an Ω over them. Douglas (2026-10-21): "the more oddball units really [need]
// a distinct appearance … if the opposing total war battles are fighting a
// large monster including things that drop edge pieces, the edge piece
// monsters really would be big dragon-size things."
//
//   drawMonster(ctx, fig, x, y, h, t, hurt)   ONE body for a `job: 'outsider'`
//        wing, four men tall at the unit's centre: the Oculant Tyrant Θ (a
//        lidless eye on a stalk-mass), the Maulwyrm Ѧ (a wyrm, coils and
//        maw), the Hoar-Leviathan Ҥ (a ridged bulk under ice), the Pyrelisk Ψ
//        (a cockerel-serpent in flame), the Grave-Regal ₲ (a crowned
//        corpse-king on a bier of bone), the Un-Colossus Ʊ (a man-shape of
//        nothing with a hole where the chest was). `hurt` 0..1 darkens and
//        sags the body as the wing's men fall.
//   drawCreature(ctx, fig, x, y, h, phase)    a creature body per mark for a
//        `job: 'adjunct'` kin wing and for plane enemies: wolves and hounds,
//        wraiths and shades, goblins and imps, constructs, vines and snarls,
//        wisps, clerks of the Bureau; anything else a hunched beast with the
//        figure's own glyph on its flank.
//   isMonster(fig), isCreature(fig)           the two gates the field asks.
//
// Everything is canvas path work in the figure's own colour, projected by the
// caller: h is the man-height in pixels at that depth. No images; no RNG.
// ============================================================================

const OUTSIDER_GLYPHS = new Set(['Θ', 'Ѧ', 'Ҥ', 'Ψ', '₲', 'Ʊ']);

export function isMonster(fig) { return !!fig && (fig.job === 'outsider' || (fig.glyphOnly && OUTSIDER_GLYPHS.has(fig.glyph))); }
export function isCreature(fig) { return !!fig && !isMonster(fig) && (fig.job === 'adjunct' || !!fig.glyphOnly); }

const KINDS = [
  // V1162_FIELD_PICTURE — hobgoblin before goblin, or the shorter word swallows it.
  // Human red (hill-clansman, reaver, deserter, brigand) matches none of these.
  ['hobgoblin', /hobgoblin/i], ['gnoll', /gnoll/i], ['boggart', /boggart/i],
  ['ogre', /ogre/i], ['lizard', /lizardman|lizardfolk|lizard/i], ['bugbear', /bugbear/i],
  ['troglodyte', /troglodyte/i], ['beastman', /beastman/i], ['cinder', /cinder-man|cinderfolk/i],
  ['rime', /rime-raider|rimefolk/i], ['gloam', /gloamkin/i], ['sky', /sky-reaver|skyreaver/i],
  ['wolf', /wolf|hound|cur|dog|jackal/i], ['wraith', /wraith|shade|ghost|spectre|specter|haunt|revenant/i],
  ['goblin', /goblin|imp|kobold|gremlin|sprite/i], ['construct', /construct|golem|automaton|engine|clockwork|gear/i],
  ['vine', /vine|snarl|bramble|root|thorn|tree|treant/i], ['wisp', /wisp|light|lantern|mote|spark/i],
  ['clerk', /clerk|registrar|auditor|notary|scrivener|bureau|form/i], ['jelly', /jelly|ooze|slime|spill/i],
];
export function creatureKind(fig) {
  const s = `${(fig && fig.name) || ''} ${(fig && fig.job) || ''}`;
  for (const [k, re] of KINDS) if (re.test(s)) return k;
  return 'beast';
}

function shade(hex, k) {   // darken (k<1) or lighten (k>1) a #rrggbb
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || '#aaaaaa'));
  if (!m) return hex || '#aaaaaa';
  const c = (i) => Math.max(0, Math.min(255, Math.round(parseInt(m[i], 16) * k)));
  return `rgb(${c(1)},${c(2)},${c(3)})`;
}

/** One dragon-size body at (x, y) — y is the ground line, h the man-height at that depth; the body stands ~4h. */
export function drawMonster(ctx, fig, x, y, h, t, hurt) {
  if (!ctx || !(h > 0)) return false;
  const H = h * 4, W = H * 0.9;
  const col = (fig && fig.color) || '#ff5566';
  const dark = shade(col, 0.55), lit = shade(col, 1.35);
  const sag = Math.max(0, Math.min(1, hurt || 0));
  const breathe = Math.sin((t || 0) * 0.9) * 0.03;
  ctx.save();
  ctx.globalAlpha = 1 - sag * 0.35;
  ctx.translate(x, y);
  ctx.scale(1, 1 - sag * 0.25 + breathe);
  // the shadow under it
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, W * 0.55, H * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(1, h * 0.08); ctx.lineJoin = 'round'; ctx.strokeStyle = dark;
  const g = (fig && fig.glyph) || 'Ω';
  if (g === 'Θ') {   // THE OCULANT TYRANT — a lidless eye on a mass of stalks
    ctx.fillStyle = dark;
    for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.15 + 0.7 * i / 6); ctx.beginPath(); ctx.moveTo(0, -H * 0.3); ctx.quadraticCurveTo(Math.cos(a) * W * 0.5, -H * 0.5 + Math.sin(a) * H * 0.2, Math.cos(a) * W * 0.6, -H * 0.1 + Math.sin(a) * H * 0.3); ctx.lineWidth = h * 0.12; ctx.stroke(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -H * 0.5, W * 0.42, H * 0.34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4f7ff'; ctx.beginPath(); ctx.ellipse(0, -H * 0.5, W * 0.26, H * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101018'; ctx.beginPath(); ctx.ellipse(Math.sin((t || 0) * 0.7) * W * 0.06, -H * 0.5, W * 0.1, H * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  } else if (g === 'Ѧ') {   // THE MAULWYRM — coils, and a maw
    ctx.fillStyle = col;
    for (let i = 0; i < 4; i++) { const cx = (i - 1.5) * W * 0.28, r = H * (0.18 + 0.04 * (i % 2)); ctx.beginPath(); ctx.ellipse(cx, -r, W * 0.2, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(W * 0.1, -H * 0.3); ctx.quadraticCurveTo(W * 0.3, -H * 1.0, W * 0.05, -H * 0.95); ctx.lineTo(W * 0.5, -H * 0.8); ctx.lineTo(W * 0.1, -H * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe8a0'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(W * (0.18 + i * 0.08), -H * 0.8); ctx.lineTo(W * (0.21 + i * 0.08), -H * 0.68); ctx.lineTo(W * (0.24 + i * 0.08), -H * 0.8); ctx.fill(); }
    ctx.fillStyle = lit; ctx.beginPath(); ctx.arc(W * 0.3, -H * 0.9, h * 0.12, 0, Math.PI * 2); ctx.fill();
  } else if (g === 'Ҥ') {   // THE HOAR-LEVIATHAN — a ridged bulk, ice on its back
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -H * 0.32, W * 0.6, H * 0.32, 0, Math.PI, 0); ctx.lineTo(W * 0.6, 0); ctx.lineTo(-W * 0.6, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8f6ff'; for (let i = 0; i < 6; i++) { const cx = (i - 2.5) * W * 0.2; ctx.beginPath(); ctx.moveTo(cx - W * 0.07, -H * 0.5); ctx.lineTo(cx, -H * (0.75 + 0.1 * (i % 2))); ctx.lineTo(cx + W * 0.07, -H * 0.5); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#101018'; ctx.beginPath(); ctx.arc(W * 0.45, -H * 0.4, h * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (g === 'Ψ') {   // THE PYRELISK — a cockerel-serpent, in flame
    ctx.fillStyle = `rgba(255,${120 + Math.floor(40 * Math.sin((t || 0) * 3))},40,0.35)`; ctx.beginPath(); ctx.ellipse(0, -H * 0.45, W * 0.55, H * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-W * 0.5, 0); ctx.quadraticCurveTo(-W * 0.2, -H * 0.3, 0, -H * 0.25); ctx.quadraticCurveTo(W * 0.3, -H * 0.2, W * 0.2, -H * 0.6); ctx.lineTo(W * 0.1, -H * 0.95); ctx.lineTo(W * 0.3, -H * 0.85); ctx.lineTo(W * 0.15, -H * 0.55); ctx.quadraticCurveTo(W * 0.4, -H * 0.1, -W * 0.5, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd76a'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(W * (0.08 + i * 0.06), -H * 0.95); ctx.lineTo(W * (0.1 + i * 0.06), -H * (1.05 + 0.05 * i)); ctx.lineTo(W * (0.13 + i * 0.06), -H * 0.95); ctx.fill(); }
  } else if (g === '₲') {   // THE GRAVE-REGAL — a crowned corpse-king on a bier of bone
    ctx.fillStyle = '#d8d4c4'; ctx.fillRect(-W * 0.55, -H * 0.18, W * 1.1, H * 0.12); for (let i = -3; i <= 3; i++) { ctx.fillRect(i * W * 0.16 - W * 0.02, -H * 0.18, W * 0.04, H * 0.18); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-W * 0.3, -H * 0.18); ctx.lineTo(-W * 0.25, -H * 0.7); ctx.lineTo(W * 0.25, -H * 0.7); ctx.lineTo(W * 0.3, -H * 0.18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#efe9d8'; ctx.beginPath(); ctx.arc(0, -H * 0.82, h * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#101018'; ctx.fillRect(-h * 0.2, -H * 0.86, h * 0.12, h * 0.12); ctx.fillRect(h * 0.08, -H * 0.86, h * 0.12, h * 0.12);
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); for (let i = 0; i <= 6; i++) { const px = -h * 0.45 + i * h * 0.15; ctx.lineTo(px, -H * 0.98 - (i % 2 ? h * 0.3 : 0)); } ctx.lineTo(h * 0.45, -H * 0.9); ctx.lineTo(-h * 0.45, -H * 0.9); ctx.closePath(); ctx.fill();
  } else if (g === 'Ʊ') {   // THE UN-COLOSSUS — a man-shape of nothing, a hole where the chest was
    ctx.fillStyle = '#0a0a12'; ctx.strokeStyle = col;
    ctx.beginPath(); ctx.moveTo(-W * 0.35, 0); ctx.lineTo(-W * 0.25, -H * 0.55); ctx.lineTo(-W * 0.45, -H * 0.8); ctx.lineTo(-W * 0.15, -H * 0.85); ctx.lineTo(0, -H); ctx.lineTo(W * 0.15, -H * 0.85); ctx.lineTo(W * 0.45, -H * 0.8); ctx.lineTo(W * 0.25, -H * 0.55); ctx.lineTo(W * 0.35, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(0, -H * 0.6, W * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = lit; ctx.beginPath(); ctx.arc(0, -H * 0.6, W * 0.14, 0, Math.PI * 2); ctx.stroke();
  } else {   // an outsider the bestiary has no page for: a bulk with its glyph
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -H * 0.4, W * 0.5, H * 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#101018'; ctx.font = `bold ${Math.floor(H * 0.4)}px "Courier New", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(g, 0, -H * 0.4);
  }
  ctx.restore();
  return true;
}

/** A nest people's body. False when this kind is not one of them, so the hunched beast still draws. */
function drawNest(ctx, kind, h, s) {
  if (kind === 'hobgoblin') {   // taller than a goblin, a shield, a spear, small ears
    const hh = h * 0.95;
    ctx.beginPath(); ctx.ellipse(0, -hh * 0.5, hh * 0.22, hh * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -hh * 0.95, hh * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(hh * 0.2, -hh * 0.7, hh * 0.16, hh * 0.28);
    ctx.beginPath(); ctx.moveTo(hh * 0.28, 0); ctx.lineTo(hh * 0.4, -hh * 1.35); ctx.stroke();
    return true;
  }
  if (kind === 'gnoll') {   // a hyena's muzzle and a mane, taller than a wolf
    ctx.beginPath(); ctx.ellipse(0, -h * 0.45, h * 0.4, h * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(h * 0.3, -h * 0.55); ctx.lineTo(h * 0.75, -h * 0.42); ctx.lineTo(h * 0.35, -h * 0.28); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-h * 0.1, -h * 0.6); ctx.lineTo(0, -h * 0.85); ctx.lineTo(h * 0.15, -h * 0.58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-h * 0.15, -h * 0.3); ctx.lineTo(-h * 0.15 + s * h * 0.2, 0); ctx.moveTo(h * 0.15, -h * 0.3); ctx.lineTo(h * 0.15 - s * h * 0.2, 0); ctx.stroke();
    return true;
  }
  if (kind === 'boggart') {   // squat, wide, a lump on the shoulder
    ctx.beginPath(); ctx.ellipse(0, -h * 0.28, h * 0.38, h * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-h * 0.22, -h * 0.48, h * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(h * 0.2, -h * 0.42, h * 0.16, 0, Math.PI * 2); ctx.fill();
    return true;
  }
  if (kind === 'ogre') {   // a belly, a small head, a club
    ctx.beginPath(); ctx.ellipse(0, -h * 0.55, h * 0.42, h * 0.48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -h * 1.15, h * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(h * 0.3, -h * 0.7); ctx.lineTo(h * 0.7, -h * 0.2); ctx.lineTo(h * 0.85, -h * 0.35); ctx.stroke();
    return true;
  }
  if (kind === 'lizard') {   // low, a snout, a tail
    ctx.beginPath(); ctx.ellipse(0, -h * 0.22, h * 0.46, h * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(h * 0.4, -h * 0.22); ctx.lineTo(h * 0.7, -h * 0.18); ctx.lineTo(h * 0.42, -h * 0.1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-h * 0.4, -h * 0.2); ctx.quadraticCurveTo(-h * 0.7, -h * 0.45, -h * 0.85, -h * 0.15); ctx.stroke();
    return true;
  }
  if (kind === 'bugbear') {   // shaggy, arms to the ground
    ctx.beginPath(); ctx.ellipse(0, -h * 0.5, h * 0.32, h * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -h * 0.95, h * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-h * 0.28, -h * 0.6); ctx.lineTo(-h * 0.55, 0); ctx.moveTo(h * 0.28, -h * 0.6); ctx.lineTo(h * 0.55, 0); ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * h * 0.1, -h * 0.7); ctx.lineTo(i * h * 0.12, -h * 0.95); ctx.stroke(); }
    return true;
  }
  if (kind === 'troglodyte') {   // a crouch and a wide mouth
    ctx.beginPath(); ctx.ellipse(0, -h * 0.25, h * 0.36, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(h * 0.28, -h * 0.32, h * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(h * 0.18, -h * 0.3, h * 0.16, h * 0.04);
    return true;
  }
  if (kind === 'beastman') {   // a horned head on a hunched trunk
    ctx.beginPath(); ctx.ellipse(0, -h * 0.4, h * 0.24, h * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -h * 0.82, h * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-h * 0.08, -h * 0.94); ctx.lineTo(-h * 0.2, -h * 1.15); ctx.moveTo(h * 0.08, -h * 0.94); ctx.lineTo(h * 0.2, -h * 1.15); ctx.stroke();
    return true;
  }
  if (kind === 'cinder') {   // a body with a few flames
    ctx.beginPath(); ctx.ellipse(0, -h * 0.4, h * 0.22, h * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-h * 0.1, -h * 0.7); ctx.lineTo(0, -h * 1.05); ctx.lineTo(h * 0.12, -h * 0.7); ctx.stroke();
    return true;
  }
  if (kind === 'rime') {   // a pale bulk and two spikes of ice
    ctx.beginPath(); ctx.ellipse(0, -h * 0.4, h * 0.3, h * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-h * 0.1, -h * 0.7); ctx.lineTo(-h * 0.05, -h * 1.1); ctx.lineTo(h * 0.05, -h * 0.7); ctx.moveTo(h * 0.12, -h * 0.65); ctx.lineTo(h * 0.2, -h * 0.95); ctx.lineTo(h * 0.22, -h * 0.62); ctx.fill();
    return true;
  }
  if (kind === 'gloam') {   // a short hood, two eyes, no feet
    ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.moveTo(-h * 0.18, -h * 0.7); ctx.quadraticCurveTo(0, -h * 1.05, h * 0.18, -h * 0.7); ctx.lineTo(h * 0.12, 0); ctx.lineTo(-h * 0.12, 0); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = '#101018';
    ctx.fillRect(-h * 0.08, -h * 0.78, h * 0.04, h * 0.04); ctx.fillRect(h * 0.04, -h * 0.78, h * 0.04, h * 0.04);
    return true;
  }
  if (kind === 'sky') {   // a small body and two wings
    ctx.beginPath(); ctx.ellipse(0, -h * 0.4, h * 0.12, h * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-h * 0.1, -h * 0.5); ctx.quadraticCurveTo(-h * 0.6, -h * 0.8, -h * 0.5, -h * 0.2); ctx.moveTo(h * 0.1, -h * 0.5); ctx.quadraticCurveTo(h * 0.6, -h * 0.8, h * 0.5, -h * 0.2); ctx.stroke();
    return true;
  }
  return false;
}

/** A creature body per mark at (x, y): the ground line and the man-height at that depth. */
export function drawCreature(ctx, fig, x, y, h, phase) {
  if (!ctx || !(h > 0)) return false;
  const kind = creatureKind(fig);
  const col = (fig && fig.color) || '#c9a86a';
  const dark = shade(col, 0.55);
  const s = Math.sin(phase || 0), c = Math.cos(phase || 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = Math.max(1, h * 0.07); ctx.lineJoin = 'round'; ctx.strokeStyle = dark; ctx.fillStyle = col;
  if (kind === 'wolf') {   // low, long, a head forward; legs stride
    ctx.beginPath(); ctx.ellipse(0, -h * 0.3, h * 0.42, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(h * 0.35, -h * 0.38); ctx.lineTo(h * 0.62, -h * 0.32); ctx.lineTo(h * 0.4, -h * 0.22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-h * 0.25, -h * 0.25); ctx.lineTo(-h * 0.25 + s * h * 0.18, 0); ctx.moveTo(h * 0.2, -h * 0.25); ctx.lineTo(h * 0.2 - s * h * 0.18, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-h * 0.4, -h * 0.32); ctx.quadraticCurveTo(-h * 0.6, -h * 0.5, -h * 0.55, -h * 0.25); ctx.stroke();
  } else if (kind === 'wraith') {   // a tall taper, no feet, a hood
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.moveTo(-h * 0.22, -h * 0.65); ctx.quadraticCurveTo(0, -h * 1.05, h * 0.22, -h * 0.65); ctx.quadraticCurveTo(h * 0.3, -h * 0.2, h * (0.1 + 0.05 * s), 0); ctx.quadraticCurveTo(0, -h * 0.15, -h * (0.1 - 0.05 * s), 0); ctx.quadraticCurveTo(-h * 0.3, -h * 0.2, -h * 0.22, -h * 0.65); ctx.fill();
    ctx.fillStyle = '#0a0a12'; ctx.beginPath(); ctx.ellipse(0, -h * 0.75, h * 0.12, h * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'goblin') {   // small, bandy, big ears, a spear
    const hh = h * 0.62;
    ctx.beginPath(); ctx.ellipse(0, -hh * 0.45, hh * 0.22, hh * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -hh * 0.85, hh * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-hh * 0.18, -hh * 0.9); ctx.lineTo(-hh * 0.42, -hh * 1.05); ctx.lineTo(-hh * 0.14, -hh * 0.78); ctx.moveTo(hh * 0.18, -hh * 0.9); ctx.lineTo(hh * 0.42, -hh * 1.05); ctx.lineTo(hh * 0.14, -hh * 0.78); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-hh * 0.12, -hh * 0.2); ctx.lineTo(-hh * 0.2 + s * hh * 0.15, 0); ctx.moveTo(hh * 0.12, -hh * 0.2); ctx.lineTo(hh * 0.2 - s * hh * 0.15, 0); ctx.stroke();
    ctx.strokeStyle = '#8a7a5a'; ctx.beginPath(); ctx.moveTo(hh * 0.3, 0); ctx.lineTo(hh * 0.45, -hh * 1.3); ctx.stroke();
  } else if (kind === 'construct') {   // a block on two pistons, a slot of light
    ctx.fillRect(-h * 0.28, -h * 0.85, h * 0.56, h * 0.55); ctx.strokeRect(-h * 0.28, -h * 0.85, h * 0.56, h * 0.55);
    ctx.fillStyle = dark; ctx.fillRect(-h * 0.22, -h * 0.3 + c * h * 0.04, h * 0.14, h * 0.3 - c * h * 0.04); ctx.fillRect(h * 0.08, -h * 0.3 - c * h * 0.04, h * 0.14, h * 0.3 + c * h * 0.04);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(-h * 0.18, -h * 0.72, h * 0.36, h * 0.06);
  } else if (kind === 'vine') {   // a knot of tendrils, swaying
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.45 + s * 0.15; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(a) * h * 0.5, -h * 0.5, Math.cos(a) * h * 0.4, Math.sin(a) * h * 0.9); ctx.lineWidth = Math.max(1, h * 0.09); ctx.strokeStyle = col; ctx.stroke(); }
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(0, -h * 0.12, h * 0.3, h * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'wisp') {   // a mote with a halo, off the ground
    ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(0, -h * (0.6 + 0.08 * s), h * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -h * (0.6 + 0.08 * s), h * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'clerk') {   // a thin figure under a tall hat, a ledger held out
    ctx.fillStyle = '#2a2a3a'; ctx.fillRect(-h * 0.1, -h * 0.7, h * 0.2, h * 0.7);
    ctx.fillStyle = '#efe9d8'; ctx.beginPath(); ctx.arc(0, -h * 0.78, h * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101018'; ctx.fillRect(-h * 0.12, -h * 1.05, h * 0.24, h * 0.2); ctx.fillRect(-h * 0.18, -h * 0.87, h * 0.36, h * 0.03);
    ctx.fillStyle = col; ctx.fillRect(h * 0.1, -h * 0.5 + s * h * 0.02, h * 0.22, h * 0.16);
  } else if (kind === 'jelly') {   // a translucent dome, quivering
    ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(0, -h * 0.2, h * 0.4 + s * h * 0.03, h * 0.28 - s * h * 0.03, 0, Math.PI, 0); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = dark; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * h * 0.15, -h * 0.22, h * 0.04, 0, Math.PI * 2); ctx.fill(); }
  } else if (drawNest(ctx, kind, h, s)) {   // V1162_FIELD_PICTURE — a nest people, not the glyph beast
  } else {   // a hunched beast with the figure's glyph on its flank
    ctx.beginPath(); ctx.ellipse(0, -h * 0.35, h * 0.4, h * 0.25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(h * 0.38, -h * 0.5, h * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-h * 0.2, -h * 0.2); ctx.lineTo(-h * 0.2 + s * h * 0.15, 0); ctx.moveTo(h * 0.2, -h * 0.2); ctx.lineTo(h * 0.2 - s * h * 0.15, 0); ctx.stroke();
    ctx.fillStyle = '#101018'; ctx.font = `bold ${Math.max(6, Math.floor(h * 0.3))}px "Courier New", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((fig && fig.glyph) || '?', 0, -h * 0.35);
  }
  ctx.restore();
  return true;
}

export function selfCheck() {
  const problems = [];
  if (!isMonster({ job: 'outsider', glyph: 'Θ' })) problems.push('an outsider wing is not a monster');
  if (!isCreature({ job: 'adjunct', glyph: 'x' })) problems.push('a kin wing is not a creature');
  if (isCreature({ job: 'outsider', glyph: 'Ʊ' })) problems.push('an outsider counted as a creature');
  if (isMonster({ job: 'wing', glyph: 'W' }) || isCreature({ job: 'wing', glyph: 'W' })) problems.push('a wing of men counted as the bestiary');
  if (creatureKind({ name: 'the Door-Jelly' }) !== 'jelly' || creatureKind({ name: 'a Rime-Wolf' }) !== 'wolf' || creatureKind({ name: 'the Registrar' }) !== 'clerk' || creatureKind({ name: 'a thing' }) !== 'beast') problems.push('the kinds are misread');
  if (creatureKind({ name: 'hobgoblin' }) !== 'hobgoblin' || creatureKind({ name: 'kobold' }) !== 'goblin') problems.push('a hobgoblin was read as a goblin, or a kobold left the small body');
  if (creatureKind({ name: 'gnoll' }) !== 'gnoll' || creatureKind({ name: 'boggart' }) !== 'boggart' || creatureKind({ name: 'ogre' }) !== 'ogre' || creatureKind({ name: 'lizardman' }) !== 'lizard' || creatureKind({ name: 'bugbear' }) !== 'bugbear') problems.push('a nest people fell through to the glyph beast');
  for (const n of ['hill-clansman', 'reaver', 'deserter', 'brigand']) if (creatureKind({ name: n }) !== 'beast') problems.push(n + ' was read as a nest people');
  // draws on a recording context without throwing, for every outsider glyph and every kind
  const calls = []; const rec = new Proxy({}, { get: (_, k) => (k === 'canvas' ? null : (...a) => { calls.push(String(k)); return 0; }), set: () => true });
  for (const g of [...OUTSIDER_GLYPHS, 'Ω']) if (!drawMonster(rec, { glyph: g, color: '#ff5566' }, 0, 0, 12, 1, 0.3)) problems.push(`monster ${g} did not draw`);
  for (const n of ['wolf', 'wraith', 'goblin', 'hobgoblin', 'gnoll', 'boggart', 'ogre', 'lizardman', 'bugbear', 'troglodyte', 'beastman', 'cinder-man', 'rime-raider', 'gloamkin', 'sky-reaver', 'construct', 'vine', 'wisp', 'clerk', 'jelly', 'thing']) if (!drawCreature(rec, { name: n, color: '#c9a86a', glyph: 'x' }, 0, 0, 12, 0.4)) problems.push(`creature ${n} did not draw`);
  if (!calls.includes('fill') || !calls.includes('restore')) problems.push('the bodies are not path work');
  return problems;
}
