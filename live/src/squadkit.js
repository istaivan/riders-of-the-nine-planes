// ---------------------------------------------------------------------------
// SQUADKIT — how well a squad is kitted, at a glance (v10.89).
//
// Douglas, 2026-10-17: hovering "the for example 'INF28' with the green health
// bar above it we can get a breakdown of those 28 people ... with
// qualitatively how well equipped those troops are in some kind of rebus or
// icon-based sense of do they have a shield or a weapon or magic items".
//
// The party pane's chip is `N+ Inf 28`: N men under the commander, their
// troop type, and the COMMANDER'S OWN fighting power (followerFightingPower:
// his attack and kit). The card says that, then counts the men under him by
// what they actually wear: one row per kind of kit, as pips — one pip a man,
// lit if he has it. The worth reading is the artificers' (specialty.worthOf),
// the scale the nests' booty and the artificers' issue already use.
// ---------------------------------------------------------------------------

import { worthOf } from './specialty.js';
import { heldLauncher } from './kit.js';

/** The rows of the rebus, in the order the card draws them. */
export const KIT_ROWS = [
  { id: 'weapon', icon: 'weapon', word: 'a weapon' },
  { id: 'shield', icon: 'shield', word: 'a shield' },
  { id: 'helm', icon: 'helm', word: 'a helm' },
  { id: 'body', icon: 'body', word: 'body armour' },
  { id: 'magic', icon: 'magic', word: 'something magic' },
  { id: 'ranged', icon: 'ranged', word: 'a bow or a launcher' },
  { id: 'mounted', icon: 'mounted', word: 'a horse' },
];

function wornOf(man) {
  const worn = (man && man.kit && man.kit.worn) || {};
  return Object.values(worn).filter(Boolean);
}

/** True when an item is magic: a spell bonus, essence, a device, a relic, or a named piece. */
export function isMagic(it) {
  if (!it) return false;
  const b = it.bonuses || {};
  return !!((b.pow | 0) || (b.essence | 0) || it.device || it.relic || it.unique || it.named || it.artifactId);
}

/** One man: which kinds of kit he has, and what his worn kit is worth. */
export function manKit(man) {
  const worn = wornOf(man);
  const has = (slot) => worn.some((it) => it.slotType === slot);
  const kit = {
    weapon: has('wield') || !!heldLauncher(man && man.kit),
    shield: has('shield'),
    helm: has('head'),
    body: has('body'),
    magic: worn.some(isMagic) || !!(man && man.brainy),
    ranged: !!heldLauncher(man && man.kit),
    mounted: !!(man && man.mount),
  };
  kit.worth = worn.reduce((n, it) => n + worthOf(it), 0);
  return kit;
}

/** The quality word for a squad, by the average worth of what each man wears. */
export function kitWord(avgWorth) {
  const w = Number(avgWorth) || 0;
  if (w <= 0) return 'bare';
  if (w < 12) return 'poorly kitted';
  if (w < 30) return 'fairly kitted';
  if (w < 60) return 'well kitted';
  return 'finely kitted';
}

/** The whole squad: per row, how many of n have it; per man, his kit; and the word. */
export function squadKit(men) {
  const list = (men || []).filter((m) => m && m.alive !== false);
  const per = list.map(manKit);
  const counts = {};
  for (const r of KIT_ROWS) counts[r.id] = per.filter((k) => k[r.id]).length;
  const avg = per.length ? per.reduce((n, k) => n + k.worth, 0) / per.length : 0;
  return { n: list.length, counts, per, avgWorth: Math.round(avg), word: kitWord(avg) };
}

export function selfCheck() {
  const problems = [];
  const helm = { name: 'cap', slotType: 'head', bonuses: { ac: 1 } };
  const blade = { name: 'blade', slotType: 'wield', bonuses: { dmg: 2 } };
  const wand = { name: 'wand', slotType: 'hold', bonuses: { pow: 2 } };
  const shield = { name: 'buckler', slotType: 'shield', bonuses: { ac: 1 } };
  const men = [
    { name: 'a', alive: true, kit: { worn: { head: helm, wield: blade } } },
    { name: 'b', alive: true, kit: { worn: { wield: blade, shield, hold: wand } }, mount: { id: 'cob' } },
    { name: 'c', alive: true },
    { name: 'd', alive: false, kit: { worn: { wield: blade } } },
  ];
  const s = squadKit(men);
  if (s.n !== 3) problems.push(`the dead man was counted (${s.n})`);
  if (s.counts.weapon !== 2 || s.counts.shield !== 1 || s.counts.helm !== 1 || s.counts.magic !== 1 || s.counts.mounted !== 1) {
    problems.push(`the counts are wrong: ${JSON.stringify(s.counts)}`);
  }
  if (s.per[2].worth !== 0 || kitWord(0) !== 'bare') problems.push('a bare man is not bare');
  if (!(kitWord(5) === 'poorly kitted' && kitWord(80) === 'finely kitted')) problems.push('the quality words are out of order');
  if (squadKit([]).n !== 0 || squadKit([]).word !== 'bare') problems.push('an empty squad does not read bare');
  return problems;
}
