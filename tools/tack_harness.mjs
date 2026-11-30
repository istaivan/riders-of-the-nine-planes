// ============================================================================
// TACK HARNESS — does your saddle come home when you change horses?
//
//   node --import ./tools/register_hooks.mjs tools/tack_harness.mjs
//
// v5.52. Every fitted piece on a mount used to leave the yard on the animal
// when you traded her. It was DISCLOSED — the trade pane said "four fitted
// pieces stay with her" before you agreed — so this was never a bug in the
// sense of a thing behaving unlike its description. It was a rule, and the
// rule was simply harsh: the Nine Points of the Saddle are a project a player
// assembles across whole planes, and forfeiting all of it for changing mounts
// made the trade a punishment for having done the work.
//
// A saddle is not part of a horse.
//
// ── THE RULE THIS FILE ADDS ───────────────────────────────────────────────
// A possession that survives one route out of a situation must survive every
// route out of it. There are two ways to stop riding a horse in this game —
// TRADE her, or LOSE her — and they must differ in exactly one respect and no
// others: a lost mare keeps her tack because she may come home wearing it,
// and a traded one does not because she is not coming back.
//
// And the exception has to hold. Sworn and cursed tack comes off at a Guild
// Seat and nowhere else; that predates this change by many versions, and a
// trade does not suspend it.
// ============================================================================
import { installDom } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { tackWarning } = await import('../live/src/trade.js');
const { MOUNT_SLOTS, PACK_MAX, bardingCount, tackAtTier } = await import('../live/src/kit.js');
const { WARM_AT, SWORN_AT } = await import('../live/src/yardgift.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

console.log('tack harness — does your saddle come home?');
console.log('');

function boot(seed = 31) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });   // v9.20 — pinned, not the clock
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  return g;
}

/**
 * Fit exactly `count` plain pieces to the mount the rider is on.
 *
 * IT CLEARS FIRST, and it has to. `startingBarding()` puts two pieces on the
 * starting mount, so the first draft of this file fitted five more and then
 * asserted that five came back — and was told seven had, which is the correct
 * answer to a question it had not meant to ask. A harness that does not
 * control its own premise measures the premise.
 */
function fitTack(g, count, opts = {}) {
  const barding = g.currentBarding();
  for (const slot of MOUNT_SLOTS) barding.worn[slot.id] = null;
  const names = [];
  // `opts.slots` names them; otherwise take the first `count` in order. The
  // named form exists because the redundancy check below needs a SADDLE and
  // STIRRUPS specifically, and those are the last two of the nine — asking for
  // "two pieces" gets a chanfron and a crinet, which left the rider genuinely
  // saddleless and made a correct mercy look like a bug.
  const chosen = opts.slots
    ? opts.slots.map((id) => MOUNT_SLOTS.find((s) => s.id === id)).filter(Boolean)
    : MOUNT_SLOTS.slice(0, count);
  for (let i = 0; i < chosen.length; i++) {
    const slot = chosen[i];
    const it = {
      id: `probe-${slot.id}`, name: `a plain ${slot.id}`, slotType: slot.type, worth: 6,
    };
    if (opts.sworn) it.sworn = true;
    barding.worn[slot.id] = it;
    names.push(it.name);
  }
  return names;
}

const OTHER = MOUNTS.find((m) => m.id !== MOUNTS[0].id) || MOUNTS[1];

// ---------------------------------------------------------------------------
// 1. THE TACK COMES BACK.
// ---------------------------------------------------------------------------
{
  const g = boot();
  const fitted = fitTack(g, 5);
  const before = g.kit.pack.length;
  g.swapMount(OTHER);
  const gained = g.kit.pack.length - before;
  if (gained !== fitted.length) {
    fail(`${fitted.length} pieces were fitted and ${gained} came back to the pack `
      + '— tack is being lost on a trade');
  } else {
    ok(`all ${fitted.length} fitted pieces came off and into the pack`);
  }
  // AND THEY ARE THE SAME PIECES, not replacements. An item that is rebuilt
  // rather than moved loses whatever a player did to it.
  const back = g.kit.pack.slice(before).map((it) => it.name);
  const missing = fitted.filter((nm) => !back.includes(nm));
  if (missing.length) fail(`${missing.join(', ')} did not arrive in the pack`);
  else ok('and they are the same pieces, by name');

  // AND THE OLD MOUNT IS NOT STILL WEARING THEM. A copy left behind is the
  // duplication half of this bug, and it would be worse than the loss.
  const left = bardingCount(g.bardingByMount[MOUNTS[0].id]);
  if (left) fail(`the traded mare is still wearing ${left} piece(s) — they were `
    + 'copied rather than moved');
  else ok('and the traded mare is bare, so nothing was duplicated');
}

// ---------------------------------------------------------------------------
// 2. SWORN TACK STILL WILL NOT COME OFF ON THE ROAD.
//
// The exception, which predates this change. If a trade quietly unfastened
// sworn gear it would be a way out of the Reckoning's threads that costs an
// afternoon at a road stable.
// ---------------------------------------------------------------------------
{
  const g = boot(77);
  const fitted = fitTack(g, 3, { sworn: true });
  g.state = 'play';                   // not at a Guild Seat
  const before = g.kit.pack.length;
  g.swapMount(OTHER);
  if (g.kit.pack.length > before) {
    fail('sworn tack came off at a trade — that is a way out of a sworn piece '
      + 'that costs an afternoon at a road stable');
  } else {
    ok(`all ${fitted.length} sworn pieces stayed fast, as they do everywhere else`);
  }
  const still = bardingCount(g.bardingByMount[MOUNTS[0].id]);
  if (still !== fitted.length) {
    fail(`${fitted.length} sworn pieces went in and ${still} are still on her`);
  } else {
    ok('and they rode out of the yard on her, which is where they were sworn');
  }
}

// ---------------------------------------------------------------------------
// 3. A FULL PACK GOES TO THE BAGGAGE TRAIN RATHER THAN NOWHERE.
// ---------------------------------------------------------------------------
{
  const g = boot(404);
  const fitted = fitTack(g, 6);
  while (g.kit.pack.length < PACK_MAX) {
    g.kit.pack.push({ id: `filler${g.kit.pack.length}`, name: 'a stone', worth: 1 });
  }
  const bearer = (g.party || []).find((c) => c && c.alive);
  const trainBefore = bearer
    ? ((bearer.kit && bearer.kit.pack ? bearer.kit.pack.length : 0)
       + (bearer.baggage ? bearer.baggage.length : 0)) : 0;
  g.swapMount(OTHER);
  const trainAfter = bearer
    ? ((bearer.kit && bearer.kit.pack ? bearer.kit.pack.length : 0)
       + (bearer.baggage ? bearer.baggage.length : 0)) : 0;
  const carried = trainAfter - trainBefore;
  if (carried !== fitted.length) {
    fail(`the pack was full and ${carried} of ${fitted.length} pieces reached the `
      + 'train — the rest went nowhere');
  } else {
    ok(`with a full pack, all ${fitted.length} pieces went onto the baggage train`);
  }
  const left = bardingCount(g.bardingByMount[MOUNTS[0].id]);
  if (left) fail(`${left} piece(s) are still on the traded mare as well`);
  else ok('and none of them are also still on the mare');
}

// ---------------------------------------------------------------------------
// 4. A LOST MARE KEEPS HER TACK.
//
// The one respect in which the two routes must differ. `answering.js` can
// bring a named mare home, and she comes home wearing her own barding — a
// homing that returned a stripped horse would quietly punish the player for
// the fix above.
// ---------------------------------------------------------------------------
{
  const g = boot(9001);
  const fitted = fitTack(g, 4);
  const before = g.kit.pack.length;
  g.loseMount('probe');
  if (g.kit.pack.length !== before) {
    fail('a LOST mare was stripped — she may come home, and she should come '
      + 'home wearing her own tack');
  } else {
    ok('a lost mare keeps her tack, because she may yet come back with it');
  }
  const kept = bardingCount(g.bardingByMount[MOUNTS[0].id]);
  if (kept !== fitted.length) fail(`the lost mare kept ${kept} of ${fitted.length}`);
  else ok(`and all ${fitted.length} pieces are still hers`);
}

// ---------------------------------------------------------------------------
// 5. AND THE PANE SAYS SO BEFORE YOU AGREE.
//
// The trade pane's whole reason for existing since v2.31 is that the trade
// stopped being instantaneous and started disclosing its costs. A pane that
// still promised the old behaviour would be worse than no pane.
// ---------------------------------------------------------------------------
{
  const g = boot(5);
  fitTack(g, 4);
  const w = tackWarning(g, OTHER);
  if (!w) { fail('the pane says nothing about four fitted pieces'); }
  else {
    if (/stay with her/.test(w.line)) {
      fail(`the pane still promises the old rule: "${w.line}"`);
    } else {
      ok(`the pane discloses the new rule: "${w.line}"`);
    }
    if (w.recovered !== 4) fail(`the pane counts ${w.recovered} recovered, not 4`);
    else ok('and it counts the pieces correctly');
  }

  // And when a piece is sworn, the pane NAMES it rather than surprising you.
  const g2 = boot(6);
  fitTack(g2, 2, { sworn: true });
  g2.state = 'play';
  const w2 = tackWarning(g2, OTHER);
  if (!w2 || !w2.stuck.length) {
    fail('the pane does not warn that sworn tack will ride out on her');
  } else {
    ok(`sworn pieces are named in the pane before you agree: "${w2.line}"`);
  }
}

// ---------------------------------------------------------------------------
// 6. A HORSE YOU CANNOT SADDLE IS NOT A HORSE.
//
// v5.53a, closing a gap v5.53 opened. The sworn rule means a rider whose
// SADDLE was sworn watches it leave on the animal he just sold — so he owns a
// horse he cannot ride properly, with nothing in the pack and nothing to buy
// one with.
//
// BOTH HALVES ARE CHECKED, and the second is the harder one. A mercy that
// fires when it is not needed is not generosity, it is clutter, and it tells
// the player something untrue about their situation.
// ---------------------------------------------------------------------------
{
  // (a) SWORN SADDLE — the destitute case. He must end up able to ride.
  const g = boot(1234);
  const barding = g.currentBarding();
  for (const id of Object.keys(barding.worn)) {
    if (barding.worn[id]) barding.worn[id].sworn = true;
  }
  g.state = 'play';
  g.essence = 0;
  g.swapMount(OTHER);
  const nowWorn = (g.currentBarding() || {}).worn || {};
  const hasSaddle = !!nowWorn.saddle
    || (g.kit.pack || []).some((it) => it && it.slotType === 'saddle');
  if (!hasSaddle) {
    fail('his saddle was sworn and rode out on the mare he sold, his pack is '
      + 'empty and he holds nothing — he owns a horse he cannot saddle and has '
      + 'no route to a fix');
  } else {
    ok('a rider whose sworn saddle left with the traded mare is given a plain one');
  }

  // (b) AND NOT WHEN IT IS REDUNDANT. An ordinary trade returns his own tack
  // to the pack, so handing him a chapter saddle on top is clutter.
  const g2 = boot(1234);
  fitTack(g2, 0, { slots: ['saddle', 'stirrups'] });   // his own, recoverable
  const beforePack = g2.kit.pack.length;
  g2.swapMount(OTHER);
  const chapter = (g2.kit.pack || []).filter((it) => it
    && /chapter (saddle|irons)/.test(it.name || '')).length;
  const nowWorn2 = (g2.currentBarding() || {}).worn || {};
  const chapterWorn = Object.values(nowWorn2).filter((it) => it
    && /chapter (saddle|irons)/.test(it.name || '')).length;
  if (chapter || chapterWorn) {
    fail(`an ordinary trade handed him ${chapter + chapterWorn} gratis piece(s) `
      + 'he did not need — his own tack was already coming back');
  } else {
    ok('an ordinary trade grants nothing, because his own tack is coming back');
  }
  if (g2.kit.pack.length !== beforePack + 2) {
    fail(`the ordinary trade left ${g2.kit.pack.length - beforePack} pieces in the `
      + 'pack rather than the 2 he fitted');
  } else {
    ok('and exactly his own two pieces are in the pack, nothing added');
  }

  // (c) AND THE BAGGAGE TRAIN COUNTS AS HAVING ONE. A saddle on a retainer's
  // back is still yours, and is not poverty.
  const g3 = boot(1234);
  fitTack(g3, 0);                       // strip her bare
  const bearer = (g3.party || []).find((c) => c && c.alive);
  if (bearer) {
    bearer.baggage = bearer.baggage || [];
    bearer.baggage.push({ id: 'train-saddle', name: 'a war-saddle',
      slotType: 'saddle', worth: 40 });
    g3.swapMount(OTHER);
    const gotSaddle = (g3.kit.pack || []).some((it) => it && it.slotType === 'saddle')
      || !!((g3.currentBarding() || {}).worn || {}).saddle;
    if (gotSaddle) {
      fail('he has a war-saddle on the baggage train and was handed a chapter '
        + 'saddle anyway — owning one and carrying one are not different things');
    } else {
      ok('a saddle on the baggage train counts as having one, and nothing is given');
    }
  }
}

// ---------------------------------------------------------------------------
// 7. THE YARD'S GIFT SCALES WITH THE HOUSE, AND NEVER HANDS OUT ARCANA.
//
// v5.53a, the two faults that stopped the first draft. `lordAngle.forgives`
// is a 0–55 PERCENTAGE, not favour points — adding it raw shoved a house at
// favour 4 past the top band. And a tier index is not comparable across
// slots: saddle[2] is a war-saddle, caparison[2] is an ember caparison.
// ---------------------------------------------------------------------------
{
  const ARCANA = /\b(ember|verdure|rime|gloam|ley|bark)\b/i;

  // (a) THE CLAMP. Asking for "tier 2" of a two-plain-rung slot must not
  // walk off the plain table.
  const cap = tackAtTier('caparison', 2);
  if (!cap) {
    fail('tackAtTier(caparison, 2) returned nothing');
  } else if (ARCANA.test(cap.name)) {
    fail(`caparison at tier 2 is ${cap.name} — a yard cannot give arcana`);
  } else {
    ok(`caparison at tier 2 clamps to the last plain rung (${cap.name})`);
  }
  const sad = tackAtTier('saddle', 2);
  if (!sad) fail('tackAtTier(saddle, 2) returned nothing');
  else if (ARCANA.test(sad.name)) fail(`saddle at tier 2 is ${sad.name}`);
  else ok(`saddle at tier 2 is the war-saddle (${sad.name}), still plain`);

  // (b) FORGIVES IS A NUDGE, NOT A LANDSLIDE. A house at the warm threshold
  // plus its angle must not skip to sworn.
  const gFav = boot(42);
  const lord = ((gFav.greatGame && gFav.greatGame.lords) || [])
    .find((l) => l && l.id && !l.isPlayer);
  if (!lord) {
    fail('boot produced no house to test favour against');
  } else {
    lord.favour = WARM_AT;
    const n = gFav.favourWithHouse(lord.id);
    if (n >= SWORN_AT + 20) {
      fail(`favourWithHouse returned ${n} at favour ${WARM_AT} — forgives was `
        + 'added as points instead of scaled to one band');
    } else if (n > WARM_AT + WARM_AT) {
      fail(`favourWithHouse returned ${n}: the angle nudge exceeded one band`);
    } else {
      ok(`a house at ${WARM_AT} favour scores ${n} with its angle — one band, not a landslide`);
    }
  }

  // (c) A SWORN HOUSE PUTS YOU IN THEIR COLOURS, STILL PLAIN.
  const gGift = boot(99);
  const house = ((gGift.greatGame && gGift.greatGame.lords) || [])
    .find((l) => l && l.id && !l.isPlayer);
  if (!house) {
    fail('boot produced no house to gift from');
  } else {
    const barding = gGift.currentBarding();
    for (const slot of MOUNT_SLOTS) barding.worn[slot.id] = null;
    gGift.kit.pack = [];
    house.favour = SWORN_AT;
    const r = gGift.grantGratisTack({ houseId: house.id });
    if (r.names.some((nm) => ARCANA.test(nm))) {
      fail(`a sworn house handed out arcana: ${r.names.join(', ')}`);
    } else {
      ok('a sworn house still gives only plain tack');
    }
    if (r.names.length < 3) {
      fail(`a sworn house gave ${r.names.length} piece(s) — expected at least 3`);
    } else {
      ok(`a sworn house fitted ${r.names.length}: ${r.names.join(', ')}`);
    }
    if (!r.names.some((nm) => /caparison/i.test(nm))) {
      fail('a sworn house did not put their colours on her');
    } else {
      ok('and the caparison is among them — the gift that says whose yard this is');
    }
  }

  // (d) A HOUSELESS TRAINER IS A STRANGER'S YARD even if the player is sworn
  // to every house on the board.
  const gFree = boot(7);
  const b2 = gFree.currentBarding();
  for (const slot of MOUNT_SLOTS) b2.worn[slot.id] = null;
  gFree.kit.pack = [];
  const free = gFree.grantGratisTack({});
  if (free.names.length !== 2) {
    fail(`a houseless trainer gave ${free.names.length}, not the two plain pieces`);
  } else if (free.names.some((nm) => ARCANA.test(nm))) {
    fail(`a houseless trainer gave flavoured tack: ${free.names.join(', ')}`);
  } else {
    ok(`a houseless trainer gives the two plain pieces: ${free.names.join(', ')}`);
  }

  // (e) MOST YARDS WEAR A BADGE, SOME DO NOT. About one in four is beholden
  // to nobody; a rate of 0 or 1 would mean the roll is stuck.
  let seen = 0, none = 0;
  for (let s = 0; s < 80 && seen < 48; s++) {
    const g = boot((s * 97 + 13) >>> 0);
    if (!g.trainer) continue;
    seen += 1;
    if (!g.trainer.houseId) none += 1;
  }
  const rate = seen ? none / seen : 0;
  if (seen < 20) {
    fail(`only ${seen} trainers spawned — cannot measure the houseless rate`);
  } else if (rate < 0.08 || rate > 0.50) {
    fail(`houseless rate is ${(rate * 100).toFixed(0)}% over ${seen} yards `
      + '(expected ~26%) — the roll is stuck or inverted');
  } else {
    ok(`${none}/${seen} yards beholden to nobody (${(rate * 100).toFixed(0)}%)`);
  }
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} problem(s): the tack is not going where it should`);
  process.exit(1);
}
console.log('tack harness: the horse was the trade, and the saddle came home.');
process.exit(0);
