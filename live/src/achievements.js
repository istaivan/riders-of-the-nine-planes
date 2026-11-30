// ============================================================================
// MOUNT ACHIEVEMENTS — one unique, skill-based badge per saddle.
//
// A feat is earned WHILE YOU RIDE that mount. It persists between journeys.
// The splash is a roll of honor: known saddles named, unknown ones fogged.
// The founding six keep their original titles. Every later saddle has one.
// ============================================================================

import { MOUNTS } from './data.js';
import { persistGet, persistSet, persistRemove } from './persist.js';

function hashId(s) {
  let h = 0;
  for (let i = 0; i < String(s).length; i++) h = (h * 33 + String(s).charCodeAt(i)) | 0;
  return Math.abs(h);
}

// Authored feats — the founding six, plus saddles whose trick is specific.
const AUTHORED = {
  courser: {
    title: 'Steadfast Steppe-Rider',
    desc: 'Clear a plane on the Courser without ever being caught stationary.',
    hint: 'Keep SPEED ≥ 1 every turn, then clear the plane.',
    test: (c) => c.event === 'clear' && c.stalledThisPlane === 0,
  },
  pegasus: {
    title: 'Sky-Comet',
    desc: 'Cast three spells at MAX momentum in a single plane on the Pegasus.',
    hint: 'Fill the SPEED bar to max, then cast — three times per plane.',
    test: (c) => c.maxMomCastsThisPlane >= 3,
  },
  nightmare: {
    title: 'Living Conflagration',
    desc: 'Fell 4+ foes with a single spell cast on the Nightmare.',
    hint: 'Line foes up, build speed, and detonate one Cinder Burst on the pack.',
    test: (c) => c.event === 'cast' && c.killsThisCast >= 4,
  },
  elk: {
    title: 'Unbreakable Antlers',
    desc: 'Clear a plane on the Elk without taking any damage.',
    hint: 'Finish every foe (or reach the portal) untouched — no damage at all.',
    test: (c) => c.event === 'clear' && c.hitsTakenThisPlane === 0,
  },
  peryton: {
    title: 'Shadow-Grazer',
    desc: 'Score three clean-graze kills in one plane on the Peryton.',
    hint: 'Barely miss foes, then let residual charge finish them — thrice.',
    test: (c) => c.grazeKillsThisPlane >= 3,
  },
  dread: {
    title: 'Master-Cavalier',
    desc: 'On the Dread, descend a fully-cleared plane after shattering a secret.',
    hint: 'Clear all foes, break a ◊ secret wall, then ride the portal down.',
    test: (c) => c.event === 'clear' && c.killsThisPlane > 0
      && c.secretsThisPlane > 0 && c.enemiesLeft === 0,
  },
  unicorn: {
    title: 'Horn-Paid',
    desc: 'Clear a plane on the Unicorn while it is still enthused.',
    hint: 'Feed the favourite. Then clear before the lean fades.',
    test: (c) => c.event === 'clear' && c.enthused,
  },
  quivering: {
    title: 'Every Course',
    desc: 'On the Quivering Mount, stack three kinds of course, then clear.',
    hint: 'Feed it three different kinds. Then take the portal.',
    test: (c) => c.event === 'clear' && c.omniN >= 3,
  },
  rustmuzzle: {
    title: 'Ate the Wall',
    desc: 'Shatter a hidden wall while riding the Rust-Muzzle Mule.',
    hint: 'Charge a ◊. It will eat the ordinance.',
    test: (c) => c.secretsThisPlane >= 1,
  },
  direwolf: {
    title: 'Pack of One',
    desc: 'Fell five foes at career speed on the Direwolf.',
    hint: 'Hold SPEED 4+ and run the pack down.',
    test: (c) => c.highMomKills >= 5,
  },
  warboar: {
    title: 'Arrived',
    desc: 'Clear a plane on the War-Boar without ever being caught stationary.',
    hint: 'It does not charge so much as arrive. Do not stop.',
    test: (c) => c.event === 'clear' && c.stalledThisPlane === 0,
  },
  sabertooth: {
    title: 'First Stride',
    desc: 'Clear a plane on the Sabertooth, finishing at max SPEED.',
    hint: 'The first stride is already full. End the plane that way.',
    test: (c) => c.event === 'clear' && c.momentum >= c.momMax,
  },
  giantbat: {
    title: 'Paper Ceiling',
    desc: 'Cast four spells at MAX momentum in one plane on the Dusk-Bat.',
    hint: 'Highest ceiling in the stable. Use all of it.',
    test: (c) => c.maxMomCastsThisPlane >= 4,
  },
  giantspider: {
    title: 'Never Breaks Stride',
    desc: 'Clear a plane on the Loom Spider without stalling once.',
    hint: 'Eight legs. Turns do not cost you the gallop.',
    test: (c) => c.event === 'clear' && c.stalledThisPlane === 0,
  },
  stagbeetle: {
    title: 'Last One Standing',
    desc: 'Clear a plane on the Stag-Beetle without taking a hit.',
    hint: 'Slowest mount alive. Also the last one standing.',
    test: (c) => c.event === 'clear' && c.hitsTakenThisPlane === 0,
  },
  griffon: {
    title: 'The Stoop',
    desc: 'Clear a plane on the Griffon at full SPEED.',
    hint: 'Momentum keeps climbing while it dives. Arrive at the portal full.',
    test: (c) => c.event === 'clear' && c.momentum >= c.momMax,
  },
  hippocampus: {
    title: 'Through Solid Air',
    desc: 'Clear a plane on the Hippocampus without a single cast.',
    hint: 'Slow to start. Then do not spend it. Ride the portal down.',
    test: (c) => c.event === 'clear' && c.castsThisPlane === 0,
  },
  wardrake: {
    title: 'Everything Comes Out Fire',
    desc: 'Fell 4+ foes with one cast on the War-Drake.',
    hint: 'Every cast is fire. Make one count.',
    test: (c) => c.event === 'cast' && c.killsThisCast >= 4,
  },
  warelephant: {
    title: 'Moving Fortress',
    desc: 'Clear a plane on the War-Elephant untouched.',
    hint: 'Trample what you do not ignore. Take nothing back.',
    test: (c) => c.event === 'clear' && c.hitsTakenThisPlane === 0,
  },
  salamander: {
    title: 'Burning Wake',
    desc: 'Clear a plane on the Salamander after shattering a secret.',
    hint: 'Leave a wake. Open a wall. Then descend.',
    test: (c) => c.event === 'clear' && c.secretsThisPlane > 0,
  },
  naga: {
    title: 'Coil, Then Cold',
    desc: 'Cast three max-SPEED spells in one plane on the Naga.',
    hint: 'It casts twice as cold from a standing start. Fill the bar anyway.',
    test: (c) => c.maxMomCastsThisPlane >= 3,
  },
  aurochs: {
    title: 'Refuses to Be Stopped',
    desc: 'Clear a plane on the Aurochs without stalling.',
    hint: 'Bred for the plough. Kept for the charge.',
    test: (c) => c.event === 'clear' && c.stalledThisPlane === 0,
  },
  roc: {
    title: 'The Sky Gets Out of the Way',
    desc: 'Cast four max-SPEED spells in one plane on the Roc.',
    hint: 'Wings that make their own weather. Spend the weather.',
    test: (c) => c.maxMomCastsThisPlane >= 4,
  },
  colossus: {
    title: 'In Triplicate',
    desc: 'Clear a plane on the Brass Colossus without a cast.',
    hint: 'It never tires. Do not spend what it will not miss.',
    test: (c) => c.event === 'clear' && c.castsThisPlane === 0,
  },
  djinn: {
    title: 'Negotiated',
    desc: 'Fell 5+ foes with one cast on the Cinder Djinn.',
    hint: 'Not ridden so much as negotiated with. Ask for a crowd.',
    test: (c) => c.event === 'cast' && c.killsThisCast >= 5,
  },
  behemoth: {
    title: 'It Remembers',
    desc: 'Clear a plane on the Void Behemoth after opening a secret.',
    hint: 'It was at the bottom when the Seal was set. Show it a wall.',
    test: (c) => c.event === 'clear' && c.secretsThisPlane > 0 && c.enemiesLeft === 0,
  },
  yondercat: {
    title: 'Never Quite Where It Is',
    desc: 'Score three graze-kills in one plane on the Yonder-Cat.',
    hint: 'Neither, while riding it, are you.',
    test: (c) => c.grazeKillsThisPlane >= 3,
  },
  tuftbeak: {
    title: 'Furious Throughout',
    desc: 'Clear a plane on the Tuftbeak Bruin untouched.',
    hint: 'Bear before, bird behind. Take no blow.',
    test: (c) => c.event === 'clear' && c.hitsTakenThisPlane === 0,
  },
  delveshark: {
    title: 'Surfaces Beneath',
    desc: 'Clear a plane on the Delve-Shark at full SPEED.',
    hint: 'It swims the ground. Arrive from underneath, fast.',
    test: (c) => c.event === 'clear' && c.momentum >= c.momMax,
  },
  cockatricecob: {
    title: 'Do Not Dismount Barefoot',
    desc: 'Clear a plane on the Cockatrice Cob without taking a hit.',
    hint: 'The Guild is very firm about this.',
    test: (c) => c.event === 'clear' && c.hitsTakenThisPlane === 0,
  },
  firstridden: {
    title: 'Before There Were Saddles',
    desc: 'Clear a plane on the Thing That Was Ridden First, fully emptied.',
    hint: 'Somebody got on. Finish what they started — every foe, a secret.',
    test: (c) => c.event === 'clear' && c.enemiesLeft === 0 && c.secretsThisPlane > 0,
  },
  firstsaddle: {
    title: 'The Ordinance Itself',
    desc: 'Clear a plane on the First Saddle while it is enthused.',
    hint: 'Not a mount. The saddle. Feed it anyway.',
    test: (c) => c.event === 'clear' && c.enthused,
  },
  ninthstanchion: {
    title: 'You Pulled It Out',
    desc: 'Clear a plane riding the Ninth Stanchion Itself, untouched.',
    hint: 'It seems only fair. Do not let it take a blow.',
    test: (c) => c.event === 'clear' && c.hitsTakenThisPlane === 0,
  },
  steppeking: {
    title: 'Just a Plains Horse',
    desc: 'Clear a plane on the Steppe-King without stalling.',
    hint: 'The best one there has ever been. Ride it like the Courser, harder.',
    test: (c) => c.event === 'clear' && c.stalledThisPlane === 0,
  },
  homeward: {
    title: 'Knows the Way',
    desc: 'Clear a plane on Homeward at full SPEED.',
    hint: 'It knows the way back. Arrive at the portal already going.',
    test: (c) => c.event === 'clear' && c.momentum >= c.momMax,
  },
  thelongway: {
    title: 'Twenty-Seven Out and Back',
    desc: 'Look four times, then clear a plane on the Long Way Home.',
    hint: 'It knows the road. Confirm the road. Then take it.',
    test: (c) => c.event === 'clear' && c.looksThisPlane >= 4,
  },
};

const FAMILIES = [
  {
    id: 'noshall',
    pick: (m) => m.gait === 'even' || m.gait === 'grind',
    title: (m) => `Unbroken ${shortName(m)}`,
    desc: (m) => `Clear a plane on ${m.name} without ever being caught stationary.`,
    hint: () => 'Keep SPEED ≥ 1 every turn, then clear.',
    test: (c) => c.event === 'clear' && c.stalledThisPlane === 0,
  },
  {
    id: 'untouched',
    pick: (m) => m.gait === 'grind' || (m.hp | 0) >= 60,
    title: (m) => `Untouched ${shortName(m)}`,
    desc: (m) => `Clear a plane on ${m.name} without taking any damage.`,
    hint: () => 'Reach the portal without a scratch.',
    test: (c) => c.event === 'clear' && c.hitsTakenThisPlane === 0,
  },
  {
    id: 'comet',
    pick: (m) => m.gait === 'burst' || m.gait === 'surge' || (m.momMax | 0) >= 7,
    title: (m) => `${shortName(m)} at Full`,
    desc: (m) => `Cast ${cometNeed(m)} spells at MAX SPEED in one plane on ${m.name}.`,
    hint: (m) => `Fill the bar, cast — ${cometNeed(m)} times this plane.`,
    test: (c, m) => c.maxMomCastsThisPlane >= cometNeed(m),
  },
  {
    id: 'pyre',
    pick: (m) => (m.spellPow | 0) >= 6 || m.arcana === 'ember',
    title: (m) => `One Cast, ${shortName(m)}`,
    desc: (m) => `Fell ${pyreNeed(m)}+ foes with a single spell on ${m.name}.`,
    hint: (m) => `Line them up. One cast. ${pyreNeed(m)} or more.`,
    test: (c, m) => c.event === 'cast' && c.killsThisCast >= pyreNeed(m),
  },
  {
    id: 'graze',
    pick: (m) => m.gait === 'burst' || m.arcana === 'umbra' || m.arcana === 'aether',
    title: (m) => `Graze of ${shortName(m)}`,
    desc: (m) => `Score ${grazeNeed(m)} clean-graze kills in one plane on ${m.name}.`,
    hint: (m) => `Barely miss, then let the wake finish them — ${grazeNeed(m)} times.`,
    test: (c, m) => c.grazeKillsThisPlane >= grazeNeed(m),
  },
  {
    id: 'dominion',
    pick: (m) => (m.tier | 0) >= 4,
    title: (m) => `Dominion of ${shortName(m)}`,
    desc: (m) => `On ${m.name}, descend a fully-cleared plane after shattering a secret.`,
    hint: () => 'Clear the foes, break a ◊, ride Ω down.',
    test: (c) => c.event === 'clear' && c.killsThisPlane > 0
      && c.secretsThisPlane > 0 && c.enemiesLeft === 0,
  },
  {
    id: 'career',
    pick: (m) => m.gait === 'surge' || m.gait === 'burst',
    title: (m) => `Career of ${shortName(m)}`,
    desc: (m) => `Clear a plane on ${m.name} at full SPEED.`,
    hint: () => 'Arrive at the portal already at the ceiling.',
    test: (c) => c.event === 'clear' && c.momentum >= c.momMax && c.momMax > 0,
  },
  {
    id: 'silent',
    pick: (m) => m.gait === 'grind' || m.home === 'void' || m.home === 'under',
    title: (m) => `Silent ${shortName(m)}`,
    desc: (m) => `Clear a plane on ${m.name} without casting.`,
    hint: () => 'Do not spend the speed. Ride it down.',
    test: (c) => c.event === 'clear' && c.castsThisPlane === 0,
  },
  {
    id: 'career_kills',
    pick: (m) => true,
    title: (m) => `The ${shortName(m)} Run`,
    desc: (m) => `Fell ${runNeed(m)} foes at career SPEED on ${m.name}.`,
    hint: (m) => `Hold SPEED 4+ and drop ${runNeed(m)}.`,
    test: (c, m) => c.highMomKills >= runNeed(m),
  },
  {
    id: 'fed',
    pick: (m) => true,
    title: (m) => `Fed ${shortName(m)}`,
    desc: (m) => `Clear a plane on ${m.name} while it is still enthused.`,
    hint: () => 'Feed the favourite. Then take the portal.',
    test: (c) => c.event === 'clear' && c.enthused,
  },
  {
    id: 'survey',
    pick: (m) => m.home === 'material' || m.home === 'gilded' || m.arcana === 'aether',
    title: (m) => `Survey of ${shortName(m)}`,
    desc: (m) => `Look four times, then clear a plane on ${m.name}.`,
    hint: () => 'l along a heading. Four looks. Then Ω.',
    test: (c) => c.event === 'clear' && c.looksThisPlane >= 4,
  },
];

function shortName(m) {
  const n = String(m.name || m.id);
  return n.replace(/^The\s+/i, '').split(/\s+/).slice(-2).join(' ');
}
function cometNeed(m) { return 2 + ((m.momMax | 0) >= 8 ? 1 : 0) + ((m.tier | 0) >= 8 ? 1 : 0); }
function pyreNeed(m) { return 3 + ((m.spellPow | 0) >= 8 ? 1 : 0); }
function grazeNeed(m) { return 2 + (m.gait === 'burst' ? 1 : 0); }
function runNeed(m) { return 4 + Math.min(4, m.tier | 0); }

function familyFor(m) {
  const pool = FAMILIES.filter((f) => f.pick(m));
  const use = pool.length ? pool : FAMILIES;
  return use[hashId(m.id) % use.length];
}

function featFrom(m) {
  const a = AUTHORED[m.id];
  if (a) {
    return {
      id: m.id, mount: m.name, icon: m.glyph || '★', color: m.color || '#e8c268',
      title: a.title, desc: a.desc, hint: a.hint, test: a.test, authored: true,
    };
  }
  const f = familyFor(m);
  return {
    id: m.id, mount: m.name, icon: m.glyph || '★', color: m.color || '#c39bff',
    title: f.title(m), desc: f.desc(m), hint: f.hint(m),
    test: (c) => f.test(c, m), authored: false,
  };
}

export const ACHIEVEMENTS = MOUNTS.map(featFrom);
export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export function featOf(id) { return ACH_BY_ID[id] || null; }

export function chapterOf(m) {
  const t = m && m.tier | 0;
  if (t <= 1) return 'The Founding';
  if (t === 2) return 'The Beast Stables';
  if (t === 3) return 'The Fantastic Roster';
  if (t === 4) return 'The Prized';
  if (t <= 8) return 'The Register';
  if (t <= 14) return 'The Outer Stables';
  return "The Nine's Own";
}

export function masteryKnown(mount, reg, unlocked) {
  if (!mount) return false;
  if (unlocked && unlocked.has(mount.id)) return true;
  if (!mount.unlock) return true;
  if (reg && (reg.unlocked || []).includes(mount.id)) return true;
  if (reg && (reg.mountsRidden || []).includes(mount.id)) return true;
  return false;
}

const ACH_KEY = 'ridernineplanes_achievements_v1';

export function loadAchievements() {
  try {
    const raw = persistGet(ACH_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr);
    }
  } catch (_) { /* storage unavailable */ }
  return new Set();
}

export function saveAchievements(set) {
  try { persistSet(ACH_KEY, JSON.stringify([...set])); }
  catch (_) { /* ignore persistence failure */ }
}

/**
 * Wipe Mount Masteries back to none. Removes the key so a later
 * ACHIEVEMENTS change is not shadowed. The Hall, Journeys, and World stay.
 * Twin of the ]]A then FORGET sequence — not printed on the ? plates.
 */
export function resetAchievements() {
  try { persistRemove(ACH_KEY); } catch (_) { /* storage unavailable */ }
  return new Set();
}

export class AchievementTracker {
  constructor(unlocked) {
    this.unlocked = unlocked || new Set();
    this.resetRun();
  }

  resetRun() { this.resetPlane(); }

  resetPlane() {
    this.stalledThisPlane = 0;
    this.hitsTakenThisPlane = 0;
    this.killsThisPlane = 0;
    this.grazeKillsThisPlane = 0;
    this.maxMomCastsThisPlane = 0;
    this.secretsThisPlane = 0;
    this.castsThisPlane = 0;
    this.highMomKills = 0;
    this.looksThisPlane = 0;
    this.fedThisPlane = 0;
  }

  noteStalled() { this.stalledThisPlane++; }
  noteHitTaken() { this.hitsTakenThisPlane++; }
  noteKill() { this.killsThisPlane++; }
  noteGrazeKill() { this.grazeKillsThisPlane++; }
  noteMaxMomCast() { this.maxMomCastsThisPlane++; }
  noteSecret() { this.secretsThisPlane++; }
  noteCast() { this.castsThisPlane++; }
  noteHighMomKill() { this.highMomKills++; }
  noteLook() { this.looksThisPlane++; }
  noteFeed() { this.fedThisPlane++; }

  isUnlocked(id) { return this.unlocked.has(id); }

  snapshot(event, extra) {
    extra = extra || {};
    return {
      event,
      stalledThisPlane: this.stalledThisPlane,
      hitsTakenThisPlane: this.hitsTakenThisPlane,
      killsThisPlane: this.killsThisPlane,
      grazeKillsThisPlane: this.grazeKillsThisPlane,
      maxMomCastsThisPlane: this.maxMomCastsThisPlane,
      secretsThisPlane: this.secretsThisPlane,
      castsThisPlane: this.castsThisPlane,
      highMomKills: this.highMomKills,
      looksThisPlane: this.looksThisPlane,
      fedThisPlane: this.fedThisPlane,
      killsThisCast: extra.killsThisCast || 0,
      enemiesLeft: extra.enemiesLeft || 0,
      enthused: !!extra.enthused,
      momentum: extra.momentum | 0,
      momMax: extra.momMax | 0,
      omniN: extra.omniN | 0,
      depth: extra.depth | 0,
      hpRatio: extra.hpRatio || 0,
    };
  }

  evaluate(mountId, event, extra) {
    const def = ACH_BY_ID[mountId];
    if (!def || this.unlocked.has(def.id)) return null;
    const ctx = this.snapshot(event, extra);
    if (def.test(ctx)) {
      this.unlocked.add(def.id);
      saveAchievements(this.unlocked);
      return def;
    }
    return null;
  }
}
