// tools/v1228_harness.mjs - V1228 (12.28) gates: THE TALON GRAB. Run: node --import ./tools/register_hooks.mjs tools/v1228_harness.mjs
// Douglas, 2026-11-15: "the appropriate talon grab stuff for hurling troops", "logical extrapolations for all the flying mounts in the game
// based on our own lore". Measured in _out/claude-v1228/probe_grab.mjs (logs/probe_grab3.txt) before these gates were written.
import { installDom } from './domstub.mjs';
installDom();
const BF = await import('../live/src/battlefield.js');
const SKY = await import('../live/src/skyfight.js');
const { MOUNTS } = await import('../live/src/data.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1228 harness');
const FLAT = { source: 'test', label: 'flat', at: () => ({ h: 0.4, water: false, wood: false, road: false }) };
const men = (L) => L.reduce((s, u) => s + Math.max(0, u.men | 0), 0);
function fight(mount, grab, foeFig) {
  SKY.setGrab(grab);
  try {
    const left = [{ men: 120, name: mount + ' wing', job: mount, kind: 5, mount, mountId: mount }];
    const right = [Object.assign({ men: 300, name: 'foot', job: 'foot' }, foeFig || {}), { men: 300, name: 'foot', job: 'foot' }];
    const bf = BF.makeField({ kind: 'host', scale: 'company', left, right }, 9001, FLAT);
    bf.autoAdvance = true; bf.g.attrition = true;
    const r0 = men(bf.right), l0 = men(bf.left);
    let t = 0, flown = 0;
    while (t < 90 && !bf.resolved) {
      BF.advanceTactical(bf, 0.05); t += 0.05;
      flown = Math.max(flown, (bf.tossed || []).filter((p) => p && p.flyer != null).length);
    }
    const L = bf.skyLedger || {};
    return { t, lost: r0 - men(bf.right), wingLost: l0 - men(bf.left), grabbed: L.grabbed | 0, grabs: L.grabs | 0, denied: L.denied | 0, flown };
  } finally { SKY.setGrab(true); }
}

// 0. the module's own checks (roc flings honestly, the paper-boned bat lifts no one, points deny, the peryton gores, the knob)
{ const p = SKY.selfCheck(); if (p.length) fail('0 skyfight.selfCheck', p.join('; ')); else ok('0 skyfight.selfCheck clean'); }

// 1. THE LORE: every grabbing mount is in the stable, has talons, and its reason quotes its own blurb; the bat and the winged horses do not grab
{
  const probs = [];
  for (const [id, D] of Object.entries(SKY.TALON_GRAB)) {
    const m = MOUNTS.find((x) => x.id === id);
    if (!m) { probs.push(`${id} not in the stable`); continue; }
    if (!SKY.armsOf(id).talons) probs.push(`${id} grabs without talons`);
    const q = (D.why.match(/"([^"]+)"/) || [])[1];
    if (q && !(m.blurb || '').includes(q.split('.')[0].replace(/^a /, 'A ').slice(0, 18)) && !(m.blurb || '').toLowerCase().includes(q.split('.')[0].toLowerCase().slice(0, 18))) probs.push(`${id}'s reason does not quote its blurb`);
  }
  for (const id of ['giantbat', 'pegasus', 'aurelsown', 'lastcavalier', 'hippocampus', 'djinn', 'shallowscob']) if (SKY.TALON_GRAB[id]) probs.push(`${id} grabs against its own words`);
  if (probs.length) fail('1 lore', probs.join('; ')); else ok(`1 the lore: ${Object.keys(SKY.TALON_GRAB).length} mounts grab (${Object.keys(SKY.TALON_GRAB).join(', ')}), each by its own words; the paper-boned bat and the winged horses do not`);
}

// 2. A REAL FIELD: a roc wing against foot seizes men and flings them; the numbers are honest; it is not a massacre
{
  const on = fight('roc', true), off = fight('roc', false);
  if (on.grabs >= 3 && on.grabbed > 0 && on.lost >= on.grabbed && on.flown > 0 && off.grabs === 0 && on.t >= 15)
    ok(`2 a roc wing against foot: ${on.grabbed} men seized in ${on.grabs} grabs (${on.flown} on THE TOSS's arc), the line broken at ${on.t.toFixed(0)} s (without the grab ${off.t.toFixed(0)} s); the foe lost ${on.lost}, never fewer than the seized`);
  else fail('2 roc', JSON.stringify({ on, off }));
}

// 3. THE COUNTER: braced points deny the grab and bloody the flyer
{
  const sq = fight('roc', true, { square: true, name: 'pikes', job: 'pike' }), plain = fight('roc', true);
  if (sq.denied > 0 && sq.wingLost > plain.wingLost) ok(`3 a square of pikes denied ${sq.denied} grabs; the roc wing lost ${sq.wingLost} against it (${plain.wingLost} against plain foot)`);
  else fail('3 square', JSON.stringify({ sq, plain }));
}

// 4. BY THE WORDS: the Dusk-Bat and the Cloud Pegasus fight exactly as with the grab off
{
  const b1 = fight('giantbat', true), b0 = fight('giantbat', false), p1 = fight('pegasus', true), p0 = fight('pegasus', false);
  if (!b1.grabs && !p1.grabs && b1.lost === b0.lost && p1.lost === p0.lost) ok(`4 the paper-boned Dusk-Bat and the Cloud Pegasus lift no one: their fights are unchanged (${b1.lost} and ${p1.lost} lost either way)`);
  else fail('4 words', JSON.stringify({ b1, b0, p1, p0 }));
}

// 5. MORALE ONLY FALLS: a sky blow never lifts a broken company (the field's morale runs below zero)
{
  const a = { i: 1, side: 'left', mount: 'roc', fig: { kind: 5, name: 'roc' }, men: 24, men0: 24, ax: 0, az: 0, order: 'attack', morale: 1 };
  const f = { i: 2, side: 'right', fig: { kind: 0, name: 'foot' }, men: 300, men0: 300, ax: 0, az: 1, order: 'hold', morale: -0.3 };
  const fb = { units: [a, f], left: [a], right: [f], tacticalTime: 1 };
  SKY.tick(fb, 0.05, { kill: (u, n) => { u.men -= n; } });
  if (f.morale === -0.3 && (fb.skyLedger || {}).grabs === 1) ok('5 a broken company (morale -0.3) seized from stays at -0.3: a sky blow only lowers morale');
  else fail('5 morale', `morale ${f.morale}, grabs ${(fb.skyLedger || {}).grabs}`);
}

console.log(bad ? `v1228 FAILED ${bad} / OK ${okN}` : `v1228 OK ${okN}`);
process.exit(bad ? 1 : 0);
