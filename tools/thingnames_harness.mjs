// ============================================================================
// THING NAMES — v10.98. Beasts, gear, and procedural relics use the forge.
// A called-name is not a bonus. An authored relic keeps its name.
//
//   node --import ./tools/register_hooks.mjs tools/thingnames_harness.mjs
// ============================================================================
import { installDom } from './domstub.mjs';

installDom();

const NAMES = await import('../live/src/thingnames.js');
const VAULTS = await import('../live/src/vaults.js');
const KIT = await import('../live/src/kit.js');
const { hashKey } = await import('../live/src/proof.js');
const { mix, lore, PG } = await import('../live/src/polyglot.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('thingnames harness');

const sc = NAMES.selfCheck();
if (sc.length) fail('0 self-check', sc.join('; '));
else ok('0 thingnames self-check');

const oldUnique = VAULTS.PREFIXES.length * VAULTS.SUFFIXES.length;
const oldRelic = VAULTS.AFFIXES.length;
if (oldUnique !== NAMES.OLD_SPACES.uniqueTitle) fail('1 lists', 'prefixes x suffixes is ' + oldUnique + ', the forge still says ' + NAMES.OLD_SPACES.uniqueTitle);
else if (oldRelic !== NAMES.OLD_SPACES.relicAffix) fail('1 lists', 'affixes are ' + oldRelic);
else ok('1 the closed lists are ' + oldUnique + ' titles and ' + oldRelic + ' affixes');

const S = NAMES.spaces();
if (S.uniqueTitle < oldUnique * 16) fail('2 space', 'titles ' + S.uniqueTitle);
else if (S.gearCalled < NAMES.OLD_SPACES.gearEpithet * 16) fail('2 space', 'called ' + S.gearCalled);
else if (S.artifactName < oldRelic * 16) fail('2 space', 'relics ' + S.artifactName);
else ok('2 spaces ' + S.uniqueTitle + ' / ' + S.gearCalled + ' / ' + S.artifactName);

function expectUnique(seed, plane, kind) {
  const p = VAULTS.PREFIXES[(PG.uniquePrefix(seed, plane) | 0) % VAULTS.PREFIXES.length];
  const s = VAULTS.SUFFIXES[(PG.uniqueSuffix(seed, plane) | 0) % VAULTS.SUFFIXES.length];
  const epithet = lore(seed >>> 0, 1);
  const h = mix(seed >>> 0, plane | 0, 0x1098);
  const title = NAMES.uniqueTitle(h, p + ' ' + s);
  return title + ', ' + epithet + ' — ' + kind;
}

let oldTitles = 0;
let mismatched = 0;
for (let i = 0; i < 400; i++) {
  const seed = (0xB0A00000 + i * 997) >>> 0;
  const got = VAULTS.uniqueName(seed, 4, 'goblin');
  const want = expectUnique(seed, 4, 'goblin');
  if (got !== want) mismatched++;
  if (got !== VAULTS.uniqueName(seed, 4, 'goblin')) mismatched++;
  if (!got.endsWith(' — goblin')) mismatched++;
  const title = got.split(',')[0];
  const parts = title.split(' ');
  if (parts.length === 2 && VAULTS.PREFIXES.includes(parts[0]) && VAULTS.SUFFIXES.includes(parts[1])) oldTitles++;
}
if (mismatched) fail('3 unique', mismatched + ' names disagreed');
else if (oldTitles < 60 || oldTitles > 140) fail('3 unique', 'the old title came up ' + oldTitles + ' in 400');
else ok('3 four hundred uniques, ' + oldTitles + ' still the old title, each one a goblin');

const foes = [{ type: 'goblin', name: 'goblin', hp: 8, hpMax: 8, atk: 3, xp: 4, essence: 1, glyph: 'g' }];
const u = VAULTS.rollUnique(0x1098, 3, {}, foes);
const relic = VAULTS.namedArtifact(0x1098, 3);
if (!u) fail('4 roll', 'no unique');
else if (u.hp !== Math.round(8 * 1.85) + 8) fail('4 roll', 'hp ' + u.hp);
else if (u.atk !== Math.round(3 * 1.35) + 1) fail('4 roll', 'atk ' + u.atk);
else if (u.essence !== 5) fail('4 roll', 'essence ' + u.essence);
else if (u.relicName !== relic.name) fail('4 roll', u.relicName + ' vs ' + relic.name);
else if (!String(u.name).includes('goblin')) fail('4 roll', u.name);
else ok('4 ' + u.name + ' carries ' + u.relicName + ' and the old vigor');

const steel = { name: 'a longsword', bonuses: { dmg: 2, hp: 4 }, artifactId: null };
const before = JSON.stringify(steel.bonuses);
VAULTS.nameUniqueTrophy(steel, u);
if (JSON.stringify(steel.bonuses) !== before) fail('5 trophy', 'the steel changed');
else if (!steel.name.includes(u.relicName)) fail('5 trophy', steel.name);
else if (!steel.name.startsWith('a longsword')) fail('5 trophy', steel.name);
else ok('5 the sword keeps its edge and is called ' + u.relicName);

const authored = { name: 'the Grass-Lamp of the Steppe', bonuses: { light: 3 }, artifactId: 'grasslamp' };
VAULTS.nameUniqueTrophy(authored, u);
if (authored.name !== 'the Grass-Lamp of the Steppe') fail('6 authored', authored.name);
else ok('6 an authored relic keeps its name');

let bare = 0;
let called = 0;
let bonusDrift = 0;
for (let i = 0; i < 200; i++) {
  const it = { uid: 'kit-probe-' + i, kind: 'sword', slotType: 'wield', name: 'a longsword ' + i, bonuses: { dmg: 1 + (i % 5) } };
  const snap = JSON.stringify(it.bonuses);
  const bareName = it.name;
  const h = hashKey([it.name, it.kind, it.slotType, 3, JSON.stringify(it.bonuses)].join('|'));
  KIT.bestowCall(it, 3);
  if (JSON.stringify(it.bonuses) !== snap) bonusDrift++;
  if (it.name === bareName) bare++;
  else if (it.name === bareName + ', called ' + NAMES.gearCalled(h)) called++;
  else bonusDrift++;
}
const again = { kind: 'sword', slotType: 'wield', name: 'a longsword 3', bonuses: { dmg: 4 } };
const once = KIT.bestowCall(Object.assign({}, again), 3).name;
const twice = KIT.bestowCall(Object.assign({}, again), 3).name;
if (once !== twice) bonusDrift++;
if (bonusDrift) fail('7 gear', bonusDrift + ' pieces drifted');
else if (bare < 30 || bare > 70) fail('7 gear', 'the bare name came up ' + bare + ' in 200');
else if (called + bare !== 200) fail('7 gear', 'called ' + called + ' bare ' + bare);
else ok('7 two hundred swords, ' + bare + ' keep the list name, none gain a bonus');

const wand = (KIT.WANDS && KIT.WANDS[0]) || null;
if (wand && String(wand.name).includes(', called ')) fail('8 catalog', wand.name);
else ok('8 the wand list itself is not renamed');

let relicOld = 0;
for (let i = 0; i < 200; i++) {
  const a = VAULTS.namedArtifact(0xA000 + i * 17, 6);
  const b = VAULTS.namedArtifact(0xA000 + i * 17, 6);
  if (a.name !== b.name || a.power !== b.power || a.id !== b.id) {
    fail('9 relic', 'a relic moved');
    break;
  }
  if (String(a.note).indexOf('+' + a.power) !== 0) {
    fail('9 relic', a.note);
    break;
  }
  if (a.name.startsWith('Relic ')) relicOld++;
}
if (!problems.some((p) => p.startsWith('9'))) {
  if (relicOld < 30 || relicOld > 70) fail('9 relic', 'Relic came up ' + relicOld + ' in 200');
  else ok('9 two hundred procedural relics, ' + relicOld + ' still say Relic, the grade stays on the relic');
}

console.log(problems.length ? ('THINGNAMES HARNESS: ' + problems.length + ' FAIL') : 'THINGNAMES HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
