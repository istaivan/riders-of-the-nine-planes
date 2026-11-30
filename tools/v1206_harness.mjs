// v12.06 — the monster stage. The file is still owed. The count is real.
import assert from 'node:assert/strict';
import { ENEMIES } from '../live/src/data.js';
import { outsiderShot, monsterScene } from '../live/src/outsiders.js';
import { SPECIES_CLASS } from '../live/src/nestfigures.js';
import * as STAGE from '../live/src/monsterstage.js';
import * as SCALE from '../live/src/scaledoctrine.js';   // V1226_FIXES8
import { makeField, unitCards, rangedTick } from '../live/src/battlefield.js';
import { meleeFactor } from '../live/src/fieldcraft.js';

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };

const TALL = { small: 1.05, hunched: 1.45, tall: 2.8, tailed: 1.45, winged: 1.6 };
const EDGE = ['oculant', 'maulwyrm', 'hoarlevian', 'pyrelisk', 'graveregal', 'uncolossus'];

const problems = STAGE.selfCheck();
ok(problems.length === 0, 'selfCheck clean' + (problems.length ? ': ' + problems.join('; ') : ''));

const due = STAGE.plan();
ok(due.length >= 30 && due.every((r) => r.model === null && r.due === 'Aura AI Fable 5.2'), 'every id is owed a Fable 5.2 file and none exists yet');

for (const [id, cls] of Object.entries(SPECIES_CLASS)) {
  const u = { species: id, fig: { job: 'wing', kind: 0, name: id }, men: 20, men0: 20 };
  const c = STAGE.cast(u);
  if (cls === 'human') ok(c === null, id + ' stays with the men');
  else {
    ok(!!c && (c.model === null ? c.due === STAGE.DUE : true) && c.menTall > 0.3 && c.menTall < 8, id + ' is a squad at its own height, a body or a body owed');   // V1223_KNOWN_SIX - 12.07 gave kobolds a body, 12.12 their lore stature
    ok(STAGE.cardOf(u) === `${id} · ${STAGE.headsOfMen(20, c)}`, id + ' card counts the warband');   // V1226_FIXES6
    ok(STAGE.shown(u) === Math.min(12, STAGE.headsOfMen(20, c)), id + ' ground is a squad, not the whole mass');   // V1226_FIXES7
  }
}

for (const id of EDGE) {
  const e = ENEMIES[id];
  const men = (e.hp | 0) * 12;
  const u = { fig: { job: 'outsider', glyph: e.glyph, name: e.name, heads: 1 }, men, men0: men };
  const c = STAGE.cast(u);
  ok(c && c.edge && c.model === null && c.due === 'Aura AI Fable 5.2', id + ' file is still owed');
  ok(c.menTall === SCALE.tallOf(id, { edge: true, hp: e.hp }), id + ' is tall from its own hp');
  ok(Math.abs(c.power - Math.max(2.2, e.atk / 3)) < 1e-9, id + ' hits from its own atk');
  const shot = outsiderShot(id);
  const loose = STAGE.volleyOf(u);
  ok(loose && loose.style === shot.style && loose.reach === shot.reach && loose.glyph === shot.glyph && loose.still === !!shot.still, id + ' looses the shot it already has');
  const line = STAGE.cardOf(u);
  ok(line.endsWith('· 1') && line.indexOf(String(men)) < 0, id + ' card is one, not the regiment');
  ok(STAGE.shown(u) === 1, id + ' one body');
}

const scene = monsterScene('uncolossus', ['unshard', 'unshard', 'unshard'],
  [{ glyph: 'W', color: '#8a9fc0', name: 'the wing', men: 480, strength: 2 }], 'Embermarch');
ok(scene.left.length === 2 && scene.left[0].heads === 1 && scene.left[1].heads === 3, 'three kin are one squad beside one beast');
const bf = makeField(scene, 9);
const cards = unitCards(bf);
ok(cards.left[0].text.endsWith('· 1'), 'the field card says one colossus: ' + cards.left[0].text);
ok(/unshard · 3$/.test(cards.left[1].text), 'the field card counts the squad: ' + cards.left[1].text);
ok(!/1,320|1320/.test(cards.left[0].text), 'the colossus card is not its regiment weight');

const tyrant = bf.left[0];
const wing = bf.right[0];
tyrant.ax = 0; tyrant.az = 0; tyrant.reload = 0;
wing.ax = 0; wing.az = 10;
const before = wing.men;
rangedTick(bf, 0.05);
ok(bf.volleys && bf.volleys.length === 1 && bf.volleys[0].style === 'arc' && bf.volleys[0].kill > 0, 'the colossus hurls one round');
bf.volleys[0].born = -0.95;
rangedTick(bf, 0.05);
ok(wing.men < before, 'the round lands');

const gaze = {
  kind: 'field', scale: 'company', nameA: 'A', nameB: 'B', beats: 5,
  left: [{ glyph: 'Ψ', color: '#ffd76a', name: 'the Pyrelisk', job: 'outsider', men: 1008, heads: 1, strength: 12 }],
  right: [{ glyph: 'W', color: '#8a9fc0', name: 'the wing', job: 'wing', kind: 0, men: 200, strength: 2 }],
};
const bf2 = makeField(gaze, 3);
bf2.left[0].ax = 0; bf2.left[0].az = 0; bf2.left[0].reload = 0;
bf2.right[0].ax = 0; bf2.right[0].az = 8;
rangedTick(bf2, 0.05);
ok(bf2.volleys[0] && bf2.volleys[0].still && bf2.volleys[0].style === 'beam', 'the gaze is a beam that stills');
bf2.volleys[0].born = -0.95;
rangedTick(bf2, 0.05);
ok((bf2.right[0]._stageStillUntil || 0) > (bf2.tacticalTime || 0), 'the company is held');

const plain = { tacticalTime: 5, ground: null, g: { relief: 1 }, formation: {} };
const man = { side: 'left', i: 1, fig: { kind: 0, name: 'the spears' }, men: 100, men0: 100, ax: 0, az: 0, dir: 1, heading: 0 };
const beast = { side: 'left', i: 2, fig: { job: 'outsider', glyph: 'Ʊ', name: 'the Un-Colossus', heads: 1 }, men: 100, men0: 100, ax: 0, az: 0, dir: 1, heading: 0 };
const foe = { side: 'right', i: 3, fig: { kind: 0, name: 'the foe' }, men: 100, men0: 100, ax: 0, az: 3, dir: -1, heading: Math.PI };
const manHit = meleeFactor(plain, man, foe);
const beastHit = meleeFactor(plain, beast, foe);
ok(beastHit > manHit * 2, 'an Edge Beast hits harder than the men');

const half = { fig: { job: 'adjunct', name: 'an unshard', heads: 4, glyph: 'ʊ' }, men: 400, men0: 800 };
ok(STAGE.alive(half) === 2 && STAGE.shown(half) === 2 && STAGE.cardOf(half) === 'unshard · 2/4', 'a squad falls one by one and the card says so');

console.log('v1206 monster stage OK ' + passed);
