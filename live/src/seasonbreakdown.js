// ============================================================================
// THE SEASON, BROKEN DOWN — the hover card on the bar's stores. v8.73.
//
// Douglas, 2026-10-13: *"in the upper right wouldnt it be cool … if you hover
// on the icon to the left of the number indicating increase or decrease/round
// you can see which towns are supplying from their surround's contributing
// tiles and how much, like a breakdown. please create that hover interface and
// therefore any game mechanics feeding those results if theyre not wired."*
//
// The mechanics are wired as of v8.72 (townworks.js, factor.js, the season's
// projection `seasonFlow`). This module lays one store's season out as lines:
// every parcel, every town — its own trade, and the tiles of its fat cross,
// the centre and the sites that its ground gives, before and after the half
// it keeps — the public works, the upkeep, the factor's sale, and for coin the
// wages asked. The lines ADD UP to the number on the bar; the self-check and
// economy_harness hold that.
//
// Pure. game.js gathers `parts`; this file owns the arithmetic of the card.
// ============================================================================

import { TILE_WORK, CENTRE, SITE_WORK, worksOf } from './townworks.js';
import { townYield, WORKS_SHARE } from './country.js';

const NAME = { grain: 'Grain', iron: 'Iron', salt: 'Salt', remounts: 'Remounts', parchment: 'Parchment', coin: 'Coin' };
const sign = (n) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;

/**
 * What one town gives store `k` this season, and from where.
 * `c` is a client row (setting, arcana, population, ground). Returns
 * { sent, own, groundMade, groundSent, bits: ['plains ×3 6', …] }.
 */
export function townPart(c, k) {
  const y = townYield(c);
  const w = y.works || worksOf(c);
  const made = k === 'coin' ? (w.coin | 0) : (w.stores[k] | 0);
  const share = (y.hall && y.hall.share) || WORKS_SHARE;          // v8.74 — administrators and a governor raise it
  const groundSent = Math.floor(made * share);
  const sent = k === 'coin' ? (y.coin | 0) : (y.stores[k] | 0);
  // v8.74 — the workshop (its pieces, sold) and the hall (artisans' small goods, the administrators' rolls)
  const craft = k === 'coin' ? ((y.artisan ? y.artisan.sent : 0) + Math.floor(((y.hall && y.hall.artisanCoin) | 0) * share)) : 0;
  const rolls = k === 'parchment' ? ((y.hall && y.hall.parchment) | 0) : 0;
  const bits = [];
  const setting = y.setting;
  const centre = (CENTRE[setting] && CENTRE[setting][k]) | 0;
  if (centre) bits.push(`centre ${centre}`);
  for (const [id, n] of w.tiles || []) {
    const per = (TILE_WORK[id] && TILE_WORK[id][k]) | 0;
    if (per) bits.push(`${id} ×${n} ${per * n}`);
  }
  for (const [kind, n] of w.sites || []) {
    const per = (SITE_WORK[kind] && SITE_WORK[kind][k]) | 0;
    if (per) bits.push(`${SITE_WORK[kind].name}${n > 1 ? ` ×${n}` : ''} ${per * n}`);
  }
  const extra = [];
  if (craft) extra.push(y.artisan ? `${y.artisan.craft} sell ${y.artisan.pieces} × ¤${y.artisan.worth}, send ${y.artisan.sent}` : `artisans' goods ${craft}`);
  if (rolls) extra.push(`administrators' rolls ${rolls}`);
  if (y.hall && y.hall.shareBonus > 0.001) extra.push(`its hall raises its share to ${Math.round(share * 100)}%`);   // v8.74 — read "sends 0; sends 55% (hall)" in the shots
  return { sent, own: sent - groundSent - craft - rolls, groundMade: made, groundSent, bits, craft, rolls, extra, focus: w.focus };
}

/**
 * THE CARD. `k` is a store id or 'coin'. `parts`:
 *   { stock, parcels: [{ name, n }], towns: [client rows], works, upkeep,
 *     factorUnits, factorCoin, wagesAsked, wagesAll }
 * Returns { lines, net } — `net` is the sum of every signed line.
 */
export function breakdown(k, parts) {
  const p = parts || {};
  const lines = [];
  let net = 0;
  const title = [];
  const body = [];
  const add = (label, n, detail) => {
    if (!n && !detail) return;
    net += n | 0;
    body.push(`${sign(n | 0).padStart(5)}  ${label}${detail ? ` — ${detail}` : ''}`);
  };
  // the parcels
  for (const h of p.parcels || []) add(h.name, h.n | 0, h.note || '');
  // the towns, each with its ground
  for (const c of p.towns || []) {
    const t = townPart(c, k);
    if (!t.sent && !t.groundMade) continue;
    const ground = t.groundMade
      ? `its ground makes ${t.groundMade} (${t.bits.join(', ')}), sends ${t.groundSent}`
      : 'its ground makes none';
    add(`${c.name} (${c.population | 0} souls${t.focus && t.focus !== 'balanced' ? `, ${t.focus}` : ''})`, t.sent, `${t.own ? `own trade ${t.own}; ` : ''}${ground}${t.extra.length ? `; ${t.extra.join('; ')}` : ''}`);
  }
  if (p.works) add('public works', p.works | 0);
  if (k === 'coin') {
    if (p.factorCoin) add('the factor, for the surplus stores', p.factorCoin | 0);
    if (p.wagesAll) add('wages asked', -(p.wagesAsked | 0), p.wagesAll > p.wagesAsked ? `${p.wagesAll - p.wagesAsked} more forgiven` : '');
  } else {
    if (p.upkeep) add('upkeep (the company eats)', -(p.upkeep | 0));
    if (p.factorUnits) add('the factor sells above the reserve', -(p.factorUnits | 0));
  }
  title.push(`${NAME[k] || k}: ${p.stock | 0} in hand, ${sign(net)} a season`);
  if (!body.length) body.push('· nothing comes in or goes out this season');
  lines.push(...title, ...body, '· hover is the season the purse will book · click opens STORES');
  return { lines, net };
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const town = { name: 'Testwick', setting: 'reach', population: 10, ground: { counts: { road: 3, plains: 6, water: 1 }, sites: { mine: 1 } } };
  // the town's parts add to what townYield sends
  for (const k of ['grain', 'iron', 'salt', 'coin']) {
    const t = townPart(town, k);
    const y = townYield(town);
    const want = k === 'coin' ? y.coin : y.stores[k];
    if (t.sent !== want) problems.push(`${k}: the card says ${t.sent}, townYield sends ${want}`);
    if (t.own + t.groundSent + t.craft + t.rolls !== t.sent) problems.push(`${k}: own trade, ground, craft and rolls do not add up`);
  }
  if (!townPart(town, 'grain').bits.some((b) => /^plains ×6 12$/.test(b))) problems.push(`the tiles are not named: ${townPart(town, 'grain').bits.join(', ')}`);
  if (!townPart(town, 'iron').bits.some((b) => /^a mine 2$/.test(b))) problems.push('the mine is not named');
  // the card adds up
  const B = breakdown('grain', { stock: 40, parcels: [{ name: 'A of the Steppe', n: 12 }], towns: [town], works: 2, upkeep: 7, factorUnits: 5 });
  const want = 12 + townPart(town, 'grain').sent + 2 - 7 - 5;
  if (B.net !== want) problems.push(`the grain card nets ${B.net}, its lines are ${want}`);
  const C = breakdown('coin', { stock: 100, parcels: [{ name: 'A', n: 7 }], towns: [town], factorCoin: 9, wagesAsked: 12, wagesAll: 30 });
  if (C.net !== 7 + townYield(town).coin + 9 - 12) problems.push(`the coin card nets ${C.net}`);
  if (!C.lines.some((l) => /18 more forgiven/.test(l))) problems.push('the coin card does not say what was forgiven');
  if (!/a season/.test(B.lines[0])) problems.push(`title: ${B.lines[0]}`);
  return problems;
}
