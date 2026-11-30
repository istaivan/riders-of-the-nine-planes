// ============================================================================
// THE BILL & WOLF'S HEAD COMPLETE — V1250_WOLFS_HEAD_COMPLETE (Riders 12.50).
//
// Closes Douglas's ROADMAP_SOON_THE_WOLFS_HEAD.md & outlaw.js (lines 31-35)
// remaining playable & visual items + DEFERRAL_LEDGER.md v11.97 open items:
//   1. THE BILL interactive parchment plate (L on Customs / drawWolfBill):
//      named Accusers (struck-through when dealt with), 16 variant honours,
//      open roads back, Rival Outlaw Roll, and Landsraad Yearly Session Record.
//   2. Playable Wager of Battle ([1..5] in THE BILL) calling OUTLAW.wager:
//      winning deals with the Accuser in the Lists ('lists'), slashes term by
//      25%, strikes their count, and sings the Ballad; losing wounds & raises hue.
//   3. Rob-an-Accuser's-Train -> Endow: spoils taken from a standing Accuser's
//      caravan carry provenance (fromAccuser / fromAccuserName) and yield
//      double Ballad + extra good-deed credit when endowed onto a town.
//   4. Steered-Accuser March Map Mark: pulsing crimson-gold target ring & BILL
//      tag over clientela-steered Accuser columns + exposePrice link tracking.
//   5. Symmetric Rival Outlaws & Neighbour Restitution Escheat: rival houses
//      under ruinous Bills defy the Bench via OUTLAW.rivalOutlaw, tick every
//      season, persist in journey.js, and spark player 'marsh-host' variant.
//   6. March HUD HUE hover tooltip card (matching DAY / TRAVEL / ESSENCE / HP).
//
// Master knob: setWolfPlate(false) restores exact 12.49 behavior.
// ============================================================================

import * as OUTLAW from './outlaw.js';

export const MARK = 'V1250_WOLFS_HEAD_COMPLETE';

let ENABLED = true;
export function setWolfPlate(v) { ENABLED = !!v; return ENABLED; }
export function wolfPlateOn() { return ENABLED; }

/** Human-readable honours & flavour for all 16 Wolf's Head variants in OUTLAW.VARIANT_IDS. */
export const VARIANT_INFO = Object.freeze({
  greenwood:           { title: 'The Greenwood',         blurb: 'Fled clean into the wilds; the countryside keeps your fire.' },
  disinherited:        { title: 'The Disinherited',      blurb: 'Defied ruinous Attainder; every parcel is contested ground.' },
  engineered:          { title: 'The Engineered Field',  blurb: 'A hidden Engineer rigged the Bill; expose them to overturn it.' },
  list:                { title: 'The List',              blurb: 'Three or more signed the Bill, and a comrade was left behind.' },
  fen:                 { title: 'The Fen',               blurb: 'Water-stride refuge where heavy hosts bog down in the mire.' },
  'exiles-sword':      { title: "The Exile's Sword",     blurb: 'Fled off-plane to win renown and return with foreign steel.' },
  lesser:              { title: 'The Lesser Outlawry',   blurb: 'A fixed term abroad; keep the peace and return whole.' },
  'marsh-host':        { title: 'The Marsh Host',        blurb: 'Condemned houses and outlaws gather under a high Ballad.' },
  'desert-power':      { title: 'The Desert Power',      blurb: 'A nest people of high regard adopts the outlawed house.' },
  'returning-king':    { title: 'The Returning King',    blurb: 'Loyal to the absent Seat against its accuser-steward.' },
  mask:                { title: 'The Mask',              blurb: 'Two names: masked on the road while a companion keeps a hall.' },
  'inherited-name':    { title: 'The Inherited Name',    blurb: 'The heir took up both the Ballad and the unfinished Bill.' },
  arena:               { title: 'The Arena',             blurb: 'Taken in a lost flight; wins the crowd in the Lists.' },
  vanished:            { title: 'The Vanished',          blurb: 'Outlasted the whole term unpardoned, uncaptured, legendary.' },
  'loyal-forty-seven': { title: 'The Loyal Forty-Seven', blurb: 'Retainers carried on against the Accusers after their lord fell.' },
  browncoat:           { title: 'The Browncoat',         blurb: 'Outlawed after a lost war; veterans of the cause steer the roads.' },
});

/** Return the active honours list for an ascent (read-only, never fabricates). */
export function honoursFor(ascent) {
  const ids = (ascent && ascent.outlaw && Array.isArray(ascent.outlaw.variantIds))
    ? ascent.outlaw.variantIds : [];
  return ids.map((id) => ({
    id,
    title: (VARIANT_INFO[id] && VARIANT_INFO[id].title) || id,
    blurb: (VARIANT_INFO[id] && VARIANT_INFO[id].blurb) || '',
  }));
}

/**
 * Stamp captured caravan spoils taken from a standing Accuser's train so
 * endowTownSpoils can recognize real Robin Hood rob-and-endow deeds.
 */
export function stampAccuserTrainLoot(game, caravan, item) {
  if (!ENABLED || !game || !caravan || !item) return false;
  if (!OUTLAW.outlawed(game.ascent)) return false;
  const ownerId = caravan.owner != null ? String(caravan.owner) : '';
  if (!ownerId) return false;
  const acc = OUTLAW.accusers(game.ascent).find((r) => r && String(r.houseId) === ownerId);
  if (!acc) return false;
  item.fromAccuser = ownerId;
  item.fromAccuserName = acc.name || caravan.ownerName || 'an Accuser';
  return true;
}

/**
 * Award Robin Hood bonus when endowed spoils include real pieces captured
 * from an Accuser's train: +extra Ballad + extra good deed on future Bills.
 */
export function endowAccuserBonus(game, takenItems, site) {
  if (!ENABLED || !game || !Array.isArray(takenItems) || !takenItems.length) return null;
  const accPieces = takenItems.filter((it) => it && it.fromAccuser);
  if (!accPieces.length) return null;
  const names = [...new Set(accPieces.map((it) => it.fromAccuserName || 'an Accuser'))];
  const bonusBallad = OUTLAW.BALLAD.endowed;   // doubles the base endowment Ballad step
  if (!OUTLAW.folkHero(game.ascent) && OUTLAW.outlawed(game.ascent)) {
    OUTLAW.makeFolkHero(game.ascent, game._season | 0);
  }
  if (OUTLAW.folkHero(game.ascent)) {
    OUTLAW.sing(game.ascent, bonusBallad);
  }
  game.townGiftsGiven = (game.townGiftsGiven | 0) + 1;
  const line = `Robbed the rich! ${accPieces.length} piece${accPieces.length === 1 ? '' : 's'} from ${names.join(', ')}'s train endowed upon ${(site && site.name) || 'the town'} (+${bonusBallad} bonus Ballad, +1 good deed).`;
  if (typeof game.pushLog === 'function') game.pushLog(line, '#ffd76a');
  return { count: accPieces.length, names, bonusBallad, line };
}

/**
 * Playable Wager of Battle against standing Accuser `idx` (0-based into standing list,
 * or 0-based into full Bill list when `byBillIndex: true`).
 * Calls OUTLAW.wager (deterministic on runSeed + houseId, never re-rollable).
 */
export function resolveWagerOfBattle(game, idx, opts = {}) {
  if (!ENABLED || !game || !OUTLAW.outlawed(game.ascent)) return null;
  const list = opts.byBillIndex ? OUTLAW.accusers(game.ascent) : OUTLAW.standing(game.ascent);
  const acc = list[idx | 0];
  if (!acc || acc.state === 'dealt') {
    if (typeof game.pushLog === 'function') game.pushLog('That Accuser is already dealt with or absent from the Bill.', '#9fb0c0');
    return null;
  }
  const w = OUTLAW.wager((game.runSeed | 0) + ((acc.wagerTries | 0) * 131), game.ascent, acc);
  if (!w) return null;
  acc.wagerTries = (acc.wagerTries | 0) + 1;
  if (w.won) {
    const d = OUTLAW.deal(game.ascent, acc.houseId, 'lists');
    if (OUTLAW.folkHero(game.ascent)) OUTLAW.sing(game.ascent, 2);
    const line = `Wager of Battle won (${w.odds}%)! You bested ${acc.name}'s champion in the Lists — their signature on the Bill is struck through.`;
    if (typeof game.pushLog === 'function') game.pushLog(line, '#8fd694');
    if (typeof game.showArcScene === 'function') {
      try {
        game.showArcScene('the-accuser', {
          serial: `wager:${acc.houseId}`, kind: acc.kind, foe: acc.name,
          lines: [line, `Term remaining: ${OUTLAW.termLeft(game.ascent)} season(s).`],
        });
      } catch (_) {}
    }
    return { won: true, accuser: acc, odds: w.odds, dealt: d, line };
  }
  // Defeat in the Lists: bloodied, hue rises by 1, Accuser stands
  const hurt = Math.max(2, Math.round(((game.player && game.player.hpMax) || 24) * 0.22));
  if (game.player) game.player.hp = Math.max(1, (game.player.hp | 0) - hurt);
  const hue = OUTLAW.raiseTrail(game.ascent);
  const line = `Wager of Battle lost (${w.odds}%) against ${acc.name}'s champion (-${hurt} HP, hue ${hue}). Their mark stays on the Bill.`;
  if (typeof game.pushLog === 'function') game.pushLog(line, '#ff7a7a');
  return { won: false, accuser: acc, odds: w.odds, hurt, hue, line };
}

/**
 * Rival houses running the Wolf's Head arc symmetrically:
 * - Called in benchSeason when a rival suffers a ruinous Attainder (bill.net >= 9 && holdings >= 2).
 * - Called seasonally in wolfSeason to advance active rival outlaws and light player's 'marsh-host'.
 */
export function maybeOutlawRival(game, lord, bill, breaches, seasonNow, parcelsBefore = null) {
  if (!ENABLED || !lord || lord.isPlayer || lord.ruined || OUTLAW.outlawed(lord)) return null;
  const parcels = parcelsBefore != null ? (parcelsBefore | 0) : (lord.holdings ? lord.holdings.size : 0);
  if (!OUTLAW.ruinous(bill.net, parcels)) return null;
  const gg = game && game.greatGame;
  const accList = [];
  for (const b of breaches || []) {
    if (b && b.against && String(b.against) !== String(lord.id)) {
      const victim = gg && Array.isArray(gg.lords)
        ? gg.lords.find((l) => l && String(l.id) === String(b.against)) : null;
      accList.push({
        houseId: String(b.against),
        name: (victim && victim.name) || b.againstName || 'a house',
        kind: OUTLAW.KIND.WRONGED,
        why: b.kind || 'breach',
      });
    }
  }
  const pad = (gg && Array.isArray(gg.lords) ? gg.lords : [])
    .filter((l) => l && l.id !== lord.id && !l.ruined)
    .slice(0, 3)
    .map((l) => ({ houseId: String(l.id), name: l.name }));
  const named = OUTLAW.nameAccusers(accList, pad, ((game && game.runSeed) | 0) ^ OUTLAW.hash(String(lord.id)), {});
  const rec = OUTLAW.rivalOutlaw({
    houseId: lord.id, name: lord.name, sentence: 'ruinous',
    season: seasonNow | 0, list: named, lostParcels: Math.max(1, parcels - OUTLAW.remnantFor(parcels, bill.net, false)),
    defied: true,
  });
  lord.outlaw = rec.outlaw;
  lord.accusers = rec.accusers;
  lord.lastAct = 'defied the Landsraad and rode out a wolf\'s head.';
  return lord.outlaw;
}

/** Advance all outlawed rival houses by one season; spark player's 'marsh-host' if eligible. */
export function tickRivalOutlaws(game) {
  if (!ENABLED || !game || !game.greatGame || !Array.isArray(game.greatGame.lords)) return [];
  const seasonNow = game._season | 0;
  const active = [];
  for (const lord of game.greatGame.lords) {
    if (!lord || lord.isPlayer || lord.ruined || !OUTLAW.outlawed(lord)) continue;
    const got = OUTLAW.season(lord, seasonNow);
    if (got.becameHero && typeof game.pushLog === 'function') {
      game.pushLog(`The countryside sings of ${lord.name}, a wolf's head outlaw.`, '#c9a86a');
    }
    if (got.lapsed) {
      lord.lastAct = 'outlasted its term of outlawry and returned to the law.';
      if (typeof game.pushLog === 'function') {
        game.pushLog(`${lord.name} outlasted its outlawry term and stands lawful again.`, '#9fb0c0');
      }
    } else {
      active.push(lord);
    }
  }
  // If the player is outlawed with Ballad >= 8 AND another house is outlawed, light 'marsh-host'
  if (active.length > 0 && OUTLAW.outlawed(game.ascent) && OUTLAW.ballad(game.ascent) >= 8) {
    const ids = game.ascent.outlaw.variantIds || (game.ascent.outlaw.variantIds = []);
    if (!ids.includes('marsh-host')) ids.push('marsh-host');
  }
  return active;
}

/**
 * Find the rightful neighbour lord for an attainted rival's escheated parcel.
 * Restitution goes to a real living lord named as `b.against` in the tried breaches
 * (never fabricates a lord, never touches unrelated houses in isolated bench harnesses).
 */
export function escheatTakerFor(gg, attaintedLord, breaches) {
  if (!ENABLED || !gg || !Array.isArray(gg.lords) || !Array.isArray(breaches)) return null;
  for (const b of breaches) {
    if (!b || !b.against) continue;
    const victim = gg.lords.find((l) => l && !l.ruined && !l.isPlayer && l.id !== attaintedLord.id
      && String(l.id) === String(b.against));
    if (victim && victim.holdings) return victim;
  }
  return null;
}

/** March HUD hover tooltip card for the HUE stat chip (fixes missing card when hovering HUE). */
export function hueHoverCard(game) {
  if (!ENABLED || !game || !OUTLAW.outlawed(game.ascent)) return null;
  const trail = OUTLAW.trailOf(game.ascent);
  const left = OUTLAW.termLeft(game.ascent);
  const standN = OUTLAW.standing(game.ascent).length;
  const fine = OUTLAW.redemptionFine(game.ascent);
  const hero = OUTLAW.folkHero(game.ascent);
  return {
    lines: [
      `HUE ${trail}/${OUTLAW.TRAIL_MAX} — WOLF'S HEAD (${left} season${left === 1 ? '' : 's'} left)`,
      'Two nights on one square or entering a walled town raises the hue.',
      `· ${standN} standing Accuser${standN === 1 ? '' : 's'} on THE BILL · redemption fine ¤${fine}${hero ? ` · Ballad ${OUTLAW.ballad(game.ascent)}` : ''}.`,
      '+ Pause (P) -> E -> TAB twice -> L opens THE BILL & Wager of Battle.',
    ],
  };
}

/** Build the structured view-model for THE BILL plate (pure read of live game state). */
export function billModel(game) {
  const a = (game && game.ascent) || {};
  const isOut = OUTLAW.outlawed(a);
  const ended = !!(a.outlaw && a.outlaw.ended);
  const accs = OUTLAW.accusers(a);
  const standing = accs.filter((r) => r && r.state !== 'dealt');
  const openRoads = isOut && typeof game.wolfRoadFacts === 'function'
    ? OUTLAW.roadsOpen(a, game.wolfRoadFacts()) : [];
  const rivalOutlaws = ((game && game.greatGame && game.greatGame.lords) || [])
    .filter((l) => l && !l.isPlayer && !l.ruined && (OUTLAW.outlawed(l) || OUTLAW.folkHero(l)))
    .map((l) => ({
      id: l.id,
      name: l.name,
      active: OUTLAW.outlawed(l),
      termLeft: OUTLAW.termLeft(l),
      ballad: OUTLAW.ballad(l),
      folkHero: OUTLAW.folkHero(l),
    }));
  return {
    outlawed: isOut,
    ended,
    endedHow: ended ? a.outlaw.ended.how : null,
    sentence: (a.outlaw && a.outlaw.sentence) || null,
    termLeft: OUTLAW.termLeft(a),
    trail: OUTLAW.trailOf(a),
    folkHero: OUTLAW.folkHero(a),
    ballad: OUTLAW.ballad(a),
    fine: isOut ? OUTLAW.redemptionFine(a) : 0,
    honours: honoursFor(a),
    accusers: accs,
    standingCount: standing.length,
    openRoads,
    rivalOutlaws,
    lastSession: (game && game._lastBenchSession) || null,
    lastSessionLine: (game && game._lastSession) || '',
  };
}

/** Paint pulsing crimson-gold target marker + BILL label on a steered Accuser army on the March. */
export function paintSteeredAccuserMark(ctx, c, px, py, cell, t = 0) {
  if (!ENABLED || !ctx || !c || !c.steeredAccuser) return false;
  const pulse = 0.55 + 0.45 * Math.sin(t * 7);
  ctx.save();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2.2;
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(8, cell * 0.68), 0, Math.PI * 2);
  ctx.stroke();
  // Small BILL badge above tile
  ctx.globalAlpha = 0.96;
  const bw = Math.max(30, cell * 1.45), bh = 12;
  const bx = px - bw / 2, by = py - cell * 0.5 - bh - 3;
  ctx.fillStyle = 'rgba(72,10,14,0.92)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BILL', px, by + bh / 2 + 0.5);
  ctx.restore();
  return true;
}

/**
 * Paint THE BILL OF ATTAINDER & ACCUSERS parchment plate (L on Customs page).
 * Registers standard close-X via `game.drawCloseX(px, py, pw)`.
 */
export function paintWolfBill(ctx, game, W, H) {
  if (!ENABLED || !ctx || !game) return false;
  const m = billModel(game);
  ctx.save();
  ctx.fillStyle = 'rgba(8,5,4,0.95)';
  ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 32, 920);
  const px = (W - pw) / 2;
  const py = Math.max(18, H * 0.05);
  const ph = Math.min(H - 36, H * 0.90);

  // Aged parchment sheet + double heraldic border
  ctx.fillStyle = '#ead8ae';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#74201c';
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);
  ctx.strokeStyle = '#8a6b38';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 6, py + 6, pw - 12, ph - 12);

  if (typeof game.drawCloseX === 'function') game.drawCloseX(px, py, pw);

  // Wax seal crest in top-left
  ctx.beginPath();
  ctx.arc(px + 38, py + 38, 16, 0, Math.PI * 2);
  ctx.fillStyle = m.outlawed ? '#991e1e' : '#3a6638';
  ctx.fill();
  ctx.strokeStyle = '#e8c268';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f8e6b4';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(m.outlawed ? 'W' : 'L', px + 38, py + 39);

  // Title & hotkeys subtitle
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#7e1818';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('THE BILL OF ATTAINDER & ACCUSERS', W / 2, py + 34);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = '#533d20';
  ctx.fillText('1-5 Wager of Battle  ·  F Fine  ·  G/O/A/K/J Open Roads  ·  L back to Customs  ·  ESC close', W / 2, py + 53);

  // Status ribbon
  const ribY = py + 66;
  ctx.fillStyle = m.outlawed ? 'rgba(139,28,28,0.12)' : 'rgba(58,102,56,0.12)';
  ctx.fillRect(px + 18, ribY, pw - 36, 36);
  ctx.strokeStyle = '#8a6b38';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 18, ribY, pw - 36, 36);
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = m.outlawed ? '#8b1a1a' : '#285226';
  const statTxt = m.outlawed
    ? `WOLF'S HEAD (${m.sentence === 'death' ? 'Fled Death' : 'Defied Ruinous Attainder'}) · Term ${m.termLeft}s · Hue ${m.trail}/${OUTLAW.TRAIL_MAX} · Fine ¤${m.fine}`
    : m.ended
      ? `OUTLAWRY REVERSED (${m.endedHow || 'cleared'}) · Standing Lawful`
      : 'STANDING LAWFUL · No Bill of Attainder active against your house';
  ctx.fillText(typeof game.ellipsize === 'function' ? game.ellipsize(statTxt, pw - 220) : statTxt, px + 28, ribY + 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6b4714';
  ctx.fillText(m.folkHero ? `FOLK HERO · BALLAD ${m.ballad}` : 'BALLAD 0', px + pw - 28, ribY + 22);

  let y = ribY + 56;
  const maxY = py + ph - 26;
  const drawHead = (title) => {
    if (y > maxY - 16) return false;
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillStyle = '#7e1818';
    ctx.fillText(title, px + 22, y);
    ctx.strokeStyle = 'rgba(126,24,24,0.3)';
    ctx.beginPath();
    ctx.moveTo(px + 22, y + 4);
    ctx.lineTo(px + pw - 22, y + 4);
    ctx.stroke();
    y += 20;
    return true;
  };

  // Section 1: Named Accusers (with crimson strikethrough on dealt rows + [1..5] wager numbers)
  if (drawHead(`THE SIGNATORIES (${m.standingCount} standing of ${m.accusers.length})`)) {
    if (!m.accusers.length) {
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillStyle = '#533d20';
      ctx.fillText('No house has signed a Bill of Attainder against you.', px + 32, y);
      y += 20;
    } else {
      let wagerSlot = 0;
      for (const r of m.accusers) {
        if (y > maxY - 14) break;
        const dealt = r.state === 'dealt';
        const kindWord = r.known
          ? (r.kind === OUTLAW.KIND.WRONGED ? 'Wronged' : r.kind === OUTLAW.KIND.ENGINEER ? 'ENGINEER' : 'Rival')
          : 'Rival?';
        let prefix = '   ';
        let oddsBit = '';
        if (!dealt && m.outlawed) {
          wagerSlot += 1;
          prefix = `[${wagerSlot}] `;
          const w = OUTLAW.wager((game.runSeed | 0) + ((r.wagerTries | 0) * 131), game.ascent, r);
          if (w) oddsBit = ` · Wager ${w.odds}%`;
        }
        const stateBit = dealt
          ? `DEALT WITH (${r.how})`
          : r.reach
            ? `STEERED NEAR by ${r.by}${oddsBit}`
            : `STANDING${oddsBit}`;
        const rowTxt = `${prefix}${r.name} [${kindWord}] — ${r.why || 'signed'} :: ${stateBit}`;
        ctx.font = dealt ? 'italic 13px Georgia, serif' : 'bold 13px Georgia, serif';
        ctx.fillStyle = dealt ? '#6c5a44' : r.reach ? '#8b1a1a' : '#2a1d0e';
        const shown = typeof game.ellipsize === 'function' ? game.ellipsize(rowTxt, pw - 60) : rowTxt;
        ctx.fillText(shown, px + 30, y);
        if (dealt) {
          // Crimson ink strikethrough across the dealt signatory
          const tw = Math.min(pw - 60, ctx.measureText(shown).width);
          ctx.strokeStyle = '#a02020';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px + 28, y - 4);
          ctx.lineTo(px + 32 + tw, y - 4);
          ctx.stroke();
        }
        y += 20;
      }
    }
    y += 6;
  }

  // Section 2: Active Wolf's Head Honours / Variants
  if (drawHead(`THE BALLAD & HONOURS (${m.honours.length} lit)`)) {
    if (!m.honours.length) {
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillStyle = '#533d20';
      ctx.fillText('No outlaw variant lit yet — variants spark from the real facts of your flight and deeds.', px + 32, y);
      y += 20;
    } else {
      for (const h of m.honours.slice(0, 4)) {
        if (y > maxY - 14) break;
        ctx.font = 'bold 13px Georgia, serif';
        ctx.fillStyle = '#5c340b';
        const txt = `★ ${h.title} — ${h.blurb}`;
        ctx.fillText(typeof game.ellipsize === 'function' ? game.ellipsize(txt, pw - 60) : txt, px + 30, y);
        y += 19;
      }
    }
    y += 6;
  }

  // Section 3: Open Roads Back
  if (m.outlawed && drawHead(`ROADS BACK TO THE LAW (${m.openRoads.length + 2} available)`)) {
    const roadLines = [
      `F — Redemption by fine: pay ¤${m.fine} coin (you hold ¤${game.coin | 0}).`,
      'Service — Break an outsider host or warp vanguard on the field for immediate royal pardon.',
    ];
    for (const rd of m.openRoads) {
      const ln = typeof game.wolfRoadLine === 'function' ? game.wolfRoadLine(rd) : rd.how;
      if (ln) roadLines.push(ln);
    }
    for (const ln of roadLines) {
      if (y > maxY - 14) break;
      ctx.font = '13px Georgia, serif';
      ctx.fillStyle = '#244522';
      ctx.fillText(typeof game.ellipsize === 'function' ? game.ellipsize(ln, pw - 60) : ln, px + 30, y);
      y += 18;
    }
    y += 6;
  }

  // Section 4: Rival Outlaw Roll (houses running the Wolf's Head arc symmetrically)
  if (drawHead(`RIVAL OUTLAWS ON THE BOARD (${m.rivalOutlaws.length})`)) {
    if (!m.rivalOutlaws.length) {
      ctx.font = 'italic 12px Georgia, serif';
      ctx.fillStyle = '#533d20';
      ctx.fillText('No rival house is presently outlawed on the Great Game board.', px + 32, y);
      y += 18;
    } else {
      for (const rv of m.rivalOutlaws.slice(0, 4)) {
        if (y > maxY - 14) break;
        const txt = rv.active
          ? `${rv.name}: wolf's head (${rv.termLeft}s left)${rv.folkHero ? ` · Folk Hero (Ballad ${rv.ballad})` : ''}`
          : `${rv.name}: pardoned Folk Hero (Ballad ${rv.ballad})`;
        ctx.font = '13px Georgia, serif';
        ctx.fillStyle = '#4a2210';
        ctx.fillText(typeof game.ellipsize === 'function' ? game.ellipsize(txt, pw - 60) : txt, px + 30, y);
        y += 18;
      }
    }
    y += 6;
  }

  // Section 5: Landsraad Yearly Session Record (DEFERRAL_LEDGER v11.97 session-card)
  if (drawHead('LAST LANDSRAAD YEARLY SESSION')) {
    const sess = m.lastSession;
    const lines = [];
    if (sess && Array.isArray(sess.entries) && sess.entries.length) {
      lines.push(`Season ${sess.season}: ${sess.tried} tried · ${sess.fined} fined · ${sess.attainted} attainted · ${sess.outlawed | 0} turned wolf's head.`);
      for (const e of sess.entries.slice(0, 3)) {
        lines.push(`· ${e.name}: ${e.title} (net ${e.net})${e.takerName ? ` -> parcel restored to ${e.takerName}` : ''}${e.defied ? ' [DEFIED -> WOLF\'S HEAD]' : ''}`);
      }
    } else if (m.lastSessionLine) {
      lines.push(m.lastSessionLine);
    } else {
      lines.push('The Landsraad sits every fourth season on all houses alike. No session recorded yet.');
    }
    for (const ln of lines) {
      if (y > maxY - 10) break;
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = '#332512';
      ctx.fillText(typeof game.ellipsize === 'function' ? game.ellipsize(ln, pw - 60) : ln, px + 30, y);
      y += 17;
    }
  }

  ctx.restore();
  return true;
}

// ============================================================================
// SELF-CHECK
// ============================================================================

export function selfCheck() {
  const problems = [];
  // 1. All 16 OUTLAW.VARIANT_IDS have human titles and blurbs
  for (const id of OUTLAW.VARIANT_IDS) {
    if (!VARIANT_INFO[id] || !VARIANT_INFO[id].title || !VARIANT_INFO[id].blurb) {
      problems.push(`missing VARIANT_INFO for ${id}`);
    }
  }
  // 2. Accuser train stamp & Robin Hood double Ballad bonus
  const g = {
    runSeed: 1250, _season: 4, townGiftsGiven: 0, logs: [],
    pushLog(m) { this.logs.push(m); },
    player: { hp: 30, hpMax: 30 },
    ascent: {},
    greatGame: { lords: [] },
  };
  OUTLAW.begin(g.ascent, {
    season: 2, sentence: 'death', flight: 'clean',
    list: [{ houseId: 'h1', name: 'House Falkirk', kind: OUTLAW.KIND.RIVAL, why: 'signed', state: 'standing', known: false }],
    facts: { sentence: 'death', flight: 'clean', wild: true },
  });
  const loot = { name: 'Silver Spur', slotType: 'feet', worth: 30 };
  if (!stampAccuserTrainLoot(g, { owner: 'h1', ownerName: 'House Falkirk' }, loot) || loot.fromAccuser !== 'h1') {
    problems.push('stampAccuserTrainLoot failed on standing Accuser');
  }
  const bonus = endowAccuserBonus(g, [loot], { name: 'Greenford' });
  if (!bonus || bonus.bonusBallad !== OUTLAW.BALLAD.endowed || g.townGiftsGiven !== 1) {
    problems.push('endowAccuserBonus failed');
  }
  // 3. Wager of Battle resolves deterministically & deals with Accuser on win
  let sawWin = false, sawLoss = false;
  for (let s = 1; s < 40 && !(sawWin && sawLoss); s++) {
    const gt = {
      runSeed: s, _season: 4, player: { hp: 30, hpMax: 30 }, ascent: {},
      pushLog() {},
    };
    OUTLAW.begin(gt.ascent, {
      season: 1, sentence: 'death',
      list: [{ houseId: 'h2', name: 'House Iron', kind: OUTLAW.KIND.RIVAL, why: 'signed', state: 'standing', known: false }],
    });
    const r = resolveWagerOfBattle(gt, 0);
    if (r && r.won && gt.ascent.accusers[0].state === 'dealt') sawWin = true;
    if (r && !r.won && gt.player.hp < 30 && OUTLAW.trailOf(gt.ascent) === 1) sawLoss = true;
  }
  if (!sawWin || !sawLoss) problems.push(`wager of battle did not yield both win & loss (${sawWin}/${sawLoss})`);

  // 4. Rival outlawry + neighbour restitution escheat
  const victim = { id: 'vic', name: 'House Victim', power: 14, holdings: new Set(['p1']) };
  const villain = { id: 'vil', name: 'House Villain', power: 22, holdings: new Set(['p2', 'p3', 'p4']) };
  const gg = { lords: [victim, villain] };
  const taker = escheatTakerFor(gg, villain, [{ against: 'vic', kind: 'undeclared' }]);
  if (!taker || taker.id !== 'vic') problems.push('escheatTakerFor did not pick living injured neighbour');
  const ro = maybeOutlawRival({ runSeed: 7, greatGame: gg }, villain, { net: 10 }, [{ against: 'vic', kind: 'undeclared' }], 4);
  if (!ro || !OUTLAW.outlawed(villain)) problems.push('maybeOutlawRival failed on ruinous rival');

  // 5. HUE hover card works & knob OFF neutralizes
  const hc = hueHoverCard(g);
  if (!hc || !Array.isArray(hc.lines) || hc.lines.length < 3) problems.push('hueHoverCard missing lines');
  setWolfPlate(false);
  if (hueHoverCard(g) !== null) problems.push('knob OFF did not neutralize hueHoverCard');
  setWolfPlate(true);

  return problems;
}
