// ============================================================================
// PASS DOWN — a mass (G)ive. v10.85.
//
// G still hands one piece to one person and asks. The green D beside the
// party pane walks the whole pack through the same door: each piece goes to
// the living person it helps most. The retinue wins a tie. What nobody in
// the retinue can use, a soldier can. Goods go by need — a draught to the
// man who is hurt, fodder to the horse that is hungry — and the rider keeps
// one draught, one ration, one feed, and the rounds for the bow in hand.
// ============================================================================

import { isNamedArms } from './companions.js';
import { kindOf } from './commons.js';

/**
 * Indices the rider does not pass down.
 * `launcherKind` is the ammo id of the bow he is holding, or null.
 */
export function riderKeeps(pack, launcherKind) {
  const keep = new Set();
  const seen = { heal: false, food: false, fodder: false };
  (pack || []).forEach((it, i) => {
    if (!it) { keep.add(i); return; }
    if (it.sworn || it.errand || it.cursed) { keep.add(i); return; }
    if ((it.unique || it.relic) && !isNamedArms(it)) { keep.add(i); return; }
    if (it.kind === 'writ') { keep.add(i); return; }
    if (launcherKind && it.ammo && it.ammo === launcherKind) { keep.add(i); return; }
    const k = kindOf(it);
    const id = k && k.id;
    if ((id === 'heal' || id === 'food' || id === 'fodder') && !seen[id]) {
      seen[id] = true;
      keep.add(i);
    }
  });
  return keep;
}

/**
 * How well `who` (tier 0 retinue, tier 1 soldiers) should receive `it`.
 *
 * `judge` answers facts about the person. Scores are one scale: a thing he
 * can put on outranks a wand, a wand outranks a draught, a draught outranks
 * surplus. The +1 on tier 0 is only a tiebreak.
 *
 * Returns `{ how, score }` or null. `how` is wear | ammo | device | goods | surplus.
 */
export function fitGift(it, who, tier, judge) {
  if (!it || !who || !judge) return null;
  if (it.sworn || it.errand || it.cursed) return null;
  if ((it.unique || it.relic) && !judge.namedArms(it)) return null;
  if (it.kind === 'writ') return null;
  const up = tier === 0 ? 1 : 0;
  // A shirt named for mending is still a shirt. Only a loose good is a good.
  const kind = (it.slotType || it.device || it.ammo) ? null : judge.kind(it);

  if (it.consumable || kind) {
    if (kind === 'heal') {
      const hurt = +judge.hurt(who) || 0;
      if (judge.hasKind(who, 'heal') && hurt < 0.15) return null;
      return { how: 'goods', score: 400 + Math.round(hurt * 200) + up };
    }
    if (kind === 'fodder') {
      const h = judge.mountHurt(who);
      if (h == null) return null;
      return { how: 'goods', score: 300 + Math.round((+h || 0) * 100) + up };
    }
    if (kind === 'food') {
      const have = judge.hasKind(who, 'food') ? 50 : 0;
      return { how: 'goods', score: 220 - have + up };
    }
    if (it.consumable) return null;
  }

  if (it.ammo) {
    if (judge.launcher(who) === it.ammo) return { how: 'ammo', score: 800 + up };
  } else if (it.device) {
    if (judge.brainy(who)) {
      const fresh = judge.hasDevice(who) ? 0 : 40;
      return { how: 'device', score: 700 + fresh + up };
    }
  } else if (it.slotType && judge.canFasten(it, who)) {
    const delta = judge.delta(it, who) | 0;
    if (judge.empty(it, who) || delta > 0) {
      return { how: 'wear', score: 1000 + Math.max(0, delta) + up };
    }
  }

  if (it.consumable) return null;
  if (!it.slotType && !it.device && !it.ammo) return null;
  return { how: 'surplus', score: 40 + (judge.room(who) | 0) + up * 2 };
}

/**
 * The single best (index, person) in this pack, or null.
 * `tiers` is `[retinue, soldiers]`. `keep` is the index set from `riderKeeps`.
 */
export function bestGift(pack, keep, tiers, judge) {
  let best = null;
  const list = pack || [];
  for (let i = 0; i < list.length; i++) {
    if (keep && keep.has(i)) continue;
    const it = list[i];
    for (let t = 0; t < (tiers || []).length; t++) {
      for (const who of tiers[t] || []) {
        const f = fitGift(it, who, t, judge);
        if (!f || !(f.score > 0)) continue;
        if (!best || f.score > best.score) best = { idx: i, who, how: f.how, score: f.score };
      }
    }
  }
  return best;
}

/**
 * v11.11 — Indices of pack items eligible to endow a town's armoury and hearths:
 * war gear, devices, or spare ammo not kept by `riderKeeps` and not sworn,
 * cursed, errand-bound, writ, consumable, or a non-armoury unique/relic.
 */
export function endowableSpoils(pack, keep) {
  const out = [];
  const list = pack || [];
  for (let i = 0; i < list.length; i++) {
    if (keep && keep.has(i)) continue;
    const it = list[i];
    if (!it || it.consumable || it.sworn || it.errand || it.cursed) continue;
    if (it.kind === 'writ') continue;
    if ((it.unique || it.relic) && !isNamedArms(it)) continue;
    if (!it.slotType && !it.device && !it.ammo) continue;
    out.push(i);
  }
  return out;
}

export function selfCheck() {
  const problems = [];
  const sir = { id: 'sir' }, pik = { id: 'pik' }, ann = { id: 'ann' }, tom = { id: 'tom' };
  const base = {
    sir: { hurt: 0, mountHurt: null, brainy: false, launcher: null, fasten: true, empty: false, delta: 2, room: 2, has: {} },
    pik: { hurt: 0.8, mountHurt: null, brainy: false, launcher: null, fasten: true, empty: true, delta: 22, room: 4, has: {} },
    ann: { hurt: 0.1, mountHurt: 0.9, brainy: true, launcher: null, fasten: false, empty: true, delta: 0, room: 3, has: {} },
    tom: { hurt: 0, mountHurt: null, brainy: false, launcher: 'shaft', fasten: true, empty: true, delta: 0, room: 1, has: {} },
  };
  const judgeFor = (facts) => ({
    namedArms: (it) => isNamedArms(it),
    kind: (it) => { const k = kindOf(it); return k && k.id; },
    hurt: (who) => facts[who.id].hurt,
    mountHurt: (who) => facts[who.id].mountHurt,
    hasKind: (who, id) => !!(facts[who.id].has && facts[who.id].has[id]),
    brainy: (who) => !!facts[who.id].brainy,
    hasDevice: (who) => !!facts[who.id].hasDevice,
    launcher: (who) => facts[who.id].launcher || null,
    canFasten: (it, who) => !!facts[who.id].fasten,
    empty: (it, who) => !!facts[who.id].empty,
    delta: (it, who) => facts[who.id].delta | 0,
    room: (who) => facts[who.id].room | 0,
  });
  const tiers = [[sir, ann, tom], [pik]];
  const shirt = { name: 'a mail shirt', slotType: 'body', bonuses: { ac: 4 } };

  {
    const pick = bestGift([shirt], new Set(), tiers, judgeFor(base));
    if (!pick || pick.who !== pik || pick.how !== 'wear') problems.push('the shirt did not go to the man it helps most');
  }
  {
    const facts = JSON.parse(JSON.stringify(base));
    facts.pik.fasten = false;
    facts.pik.empty = false;
    facts.pik.delta = 0;
    const pick = bestGift([shirt], new Set(), tiers, judgeFor(facts));
    if (!pick || pick.who !== sir || pick.how !== 'wear') problems.push('a shirt nobody else can wear did not stay with the retainer');
  }
  {
    const facts = JSON.parse(JSON.stringify(base));
    facts.sir.delta = 10;
    facts.sir.empty = false;
    facts.pik.delta = 10;
    facts.pik.empty = false;
    const pick = bestGift([shirt], new Set(), tiers, judgeFor(facts));
    if (!pick || pick.who !== sir) problems.push('a tie did not prefer the retinue');
  }
  {
    const wand = { name: 'an ash wand', device: true };
    const pick = bestGift([wand], new Set(), tiers, judgeFor(base));
    if (!pick || pick.who !== ann || pick.how !== 'device') problems.push('the wand did not go to the magus');
  }
  {
    const arrows = { name: 'a sheaf of shafts', ammo: 'shaft' };
    const pick = bestGift([arrows], new Set(), tiers, judgeFor(base));
    if (!pick || pick.who !== tom || pick.how !== 'ammo') problems.push('the shafts did not go to the bow');
  }
  {
    const heal = { name: 'Healing Draught', consumable: true };
    const pack = [heal, heal];
    const keep = riderKeeps(pack, null);
    if (!keep.has(0) || keep.has(1)) problems.push('the rider did not keep one draught');
    const pick = bestGift(pack, keep, tiers, judgeFor(base));
    if (!pick || pick.who !== pik || pick.how !== 'goods') problems.push('the spare draught did not go to the hurt man');
  }
  {
    const oats = { name: 'oats', consumable: true };
    const pick = bestGift([oats], new Set(), tiers, judgeFor(base));
    if (!pick || pick.who !== ann || pick.how !== 'goods') problems.push('the oats did not go to the hungry horse');
  }
  {
    const oath = { name: 'an oath blade', slotType: 'wield', sworn: true };
    if (bestGift([oath], riderKeeps([oath], null), tiers, judgeFor(base))) problems.push('a sworn blade was given away');
  }
  {
    const ring = { name: 'a signet', slotType: 'ring', unique: true };
    const keep = riderKeeps([ring], null);
    if (!keep.has(0)) problems.push('a named ring that is not arms left the rider');
    if (bestGift([ring], keep, tiers, judgeFor(base))) problems.push('that ring was given away');
  }
  {
    const blade = { name: 'a named sword', slotType: 'wield', unique: true };
    if (riderKeeps([blade], null).has(0)) problems.push('a named sword was held back');
    const facts = JSON.parse(JSON.stringify(base));
    facts.sir.empty = true;
    facts.sir.delta = 15;
    facts.pik.fasten = false;
    const pick = bestGift([blade], new Set(), tiers, judgeFor(facts));
    if (!pick || pick.who !== sir || pick.how !== 'wear') problems.push('a named sword did not go on');
  }
  {
    const mend = { name: 'helm of mending', slotType: 'head' };
    const facts = JSON.parse(JSON.stringify(base));
    facts.sir.empty = true;
    facts.sir.delta = 8;
    facts.pik.fasten = false;
    const pick = bestGift([mend], new Set(), tiers, judgeFor(facts));
    if (!pick || pick.how !== 'wear' || pick.who !== sir) problems.push('a mending helm was treated as a draught');
  }
  {
    const junk = { name: 'a bent nail', slotType: 'charm' };
    const facts = JSON.parse(JSON.stringify(base));
    for (const id of Object.keys(facts)) { facts[id].fasten = false; facts[id].room = 4; }
    facts.pik.room = 4;
    const pick = bestGift([junk], new Set(), tiers, judgeFor(facts));
    if (!pick || pick.how !== 'surplus' || pick.who === pik) problems.push('surplus of equal room did not stay with the retinue');
  }
  {
    const pack = [
      { name: 'Healing Draught', consumable: true },
      { name: 'a signet', slotType: 'ring', unique: true },
      { name: 'a dented helm', slotType: 'head', bonuses: { ac: 2 } },
      { name: 'an ash wand', device: true },
    ];
    const keep = riderKeeps(pack, null);
    const idxs = endowableSpoils(pack, keep);
    if (idxs.length !== 2 || idxs[0] !== 2 || idxs[1] !== 3) problems.push('endowableSpoils did not filter to spare war gear and devices');
  }
  return problems;
}
