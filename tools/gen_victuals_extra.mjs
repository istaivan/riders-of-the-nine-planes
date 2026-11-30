#!/usr/bin/env node
// ============================================================================
// gen_victuals_extra.mjs — the TENTH-FOLD for the table (v6.40)
//
// Emits live/src/victuals_extra.js: CONSUMABLES_EXTRA and SPRINGS_EXTRA,
// appended into the live tables at victuals.js load.
//
// The rule is the same as the kit's: STATS ARE CLONED, NOT INVENTED. Each
// variant keeps its parent's form, arcana, tier, coin and effects — a tenth
// of the table is a tenth of the same table — and only the NAME and NOTE
// are new, from curated banks in the house voice. Ids are minted from the
// parent id plus a counter, so BY_ID stays collision-free.
//
// Run:  node tools/gen_victuals_extra.mjs
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const OUT = path.join(ROOT, 'live', 'src', 'victuals_extra.js');
const { CONSUMABLES, SPRINGS } = await import(pathToFileURL(path.join(ROOT, 'live', 'src', 'victuals.js')).href);

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}
function fmtEffects(effects) {
  if (!effects || !effects.length) return '[]';
  return '[[' + effects.map((e) => e.map((x) => (typeof x === 'number' ? x : `'${esc(x)}'`)).join(', ')).join('], [') + ']]';
}

// ---------------------------------------------------------------------------
// Name banks — keyed by parent id. ~10 regional variants per entry, on-voice.
// ---------------------------------------------------------------------------
const NAMES = {
  field_ration: ['a march ration', 'a garrison ration', 'a hire ration', 'a post ration', 'a long-way ration', 'a road-grey ration', 'a cord ration', 'a billeting ration', 'a remount ration', 'a dry ration'],
  water_skin: ['a skin of well water', 'a skin of spring water', 'a skin of rain', 'a flask of the ford', 'a canteen of the ditch', 'a bottle of the brook', 'a skin of the cistern', 'a flask of the gully', 'a skin of melted snow', 'a canteen of the trough'],
  hard_tack: ['ship biscuit', 'army bread', 'camp cake', 'a heel of journey bread', 'the baker\'s regret', 'a square of the commissary', 'a slate of way-bread', 'a slab of the salt-house', 'a brick of the granary', 'a tile of oat-bread'],
  road_wine: ['a flask of inn wine', 'a flask of way-wine', 'a skin of hedge wine', 'a flask of the signpost', 'a bottle of the mile-house', 'a flask of the toll road', 'a skin of bridge wine', 'a flask of the posting house', 'a bottle of the last inn', 'a skin of the fare-road'],
  marrow_broth: ['knuckle broth', 'bone broth', 'barrow broth', 'the pot-man\'s broth', 'a bowl of the long kettle', 'joint broth', 'a mess of the common pot', 'the farrier\'s broth', 'a bowl of the yard kettle', 'a mess of shin broth'],
  tripe_dressed: ['dressed chitterlings', 'the butcher\'s cut', 'a plate of the abattoir', 'dressed lights', 'a mess of the slaughter row', 'the tripe-wife\'s plate', 'a dish of the knacker', 'dressed maw', 'the gut-man\'s cut', 'a plate of the shambles'],
  ember_cordial: ['a vent-field cordial', 'a forge cordial', 'a coal cordial', 'a kiln cordial', 'a bellows cordial', 'a slag cordial', 'an anvil cordial', 'a crucible cordial', 'a flue cordial', 'a hearth cordial'],
  cinder_loaf: ['a vent loaf', 'a forge loaf', 'a coal loaf', 'a kiln loaf', 'a bellows loaf', 'a slag loaf', 'an anvil loaf', 'a crucible loaf', 'a flue loaf', 'a hearth loaf'],
  quench_draught: ['a quencher\'s flask', 'a fire-walker\'s draught', 'a warder\'s drink', 'a glass of the fire-house', 'a quencher\'s cup', 'the grate-man\'s draught', 'a flask of the cinder chapel', 'a warder\'s cordial', 'a glass of the burn-room', 'the stoker\'s cup'],
  ash_biscuit: ['ash cakes', 'soot biscuits', 'the chimney square', 'a tray of cinder cakes', 'grate biscuits', 'the flue-man\'s tray', 'a plate of ember cakes', 'the furnace square', 'a stack of soot cakes', 'the hearth tray'],
  green_tonic: ['a hedgerow tonic', 'a meadow tonic', 'a field-green tonic', 'a glade tonic', 'a pasture tonic', 'a water-mead tonic', 'a brake tonic', 'a lea tonic', 'a copse tonic', 'a sward tonic'],
  seedcake: ['a thresher\'s cake', 'a binder\'s cake', 'a sower\'s cake', 'a reaper\'s cake', 'a winnower\'s cake', 'a gleaner\'s cake', 'a harrow cake', 'a furrow cake', 'a ploughman\'s cake', 'a bailiff\'s cake'],
  root_mash: ['turnip mash', 'parsnip mash', 'a mash of the root cellar', 'crop mash', 'the kitchen-garden mash', 'a mash of stored roots', 'the groundskeeper\'s mash', 'a mash of the field store', 'the larder mash', 'a mash of winter roots'],
  sap_wine: ['a flask of birch wine', 'a skin of maple wine', 'a bottle of the sap run', 'a flask of the tapping', 'a skin of the sugarbush', 'a flask of spring sap', 'a bottle of the grove', 'a skin of sweetwood wine', 'a flask of the bole', 'a bottle of the syrup run'],
  rime_cordial: ['a hoar cordial', 'a frost cordial', 'an ice cordial', 'a snow cordial', 'a glacier cordial', 'a sleet cordial', 'a hail cordial', 'a rime-field cordial', 'a cold-spring cordial', 'a wintry cordial'],
  frost_ration: ['a hoar ration', 'a frost ration', 'an ice ration', 'a snow ration', 'a glacier ration', 'a sleet ration', 'a hail ration', 'a cold-field ration', 'a winter ration', 'a drift ration'],
  clear_ice: ['clear frost', 'a glass of the rime-spring', 'clear cold', 'a flask of the glacier melt', 'clear hoar', 'a draught of the ice-hole', 'clear rime', 'a flask of the cold well', 'clear sleet', 'a draught of the snow-melt'],
  hoar_curd: ['frost curd', 'ice curd', 'snow curd', 'a pot of the cold dairy', 'glacier curd', 'the winter cheese', 'a crock of rime-curd', 'a pot of the ice-house', 'a round of cold cheese', 'a crock of the hoar dairy'],
  umbral_draught: ['a dusk draught', 'a shade draught', 'a gloam draught', 'a night draught', 'a wight draught', 'a dark draught', 'a shadow draught', 'a twilight draught', 'a moonless draught', 'a deep draught'],
  black_bread: ['dusk bread', 'shade bread', 'a loaf of the dark oven', 'night bread', 'gloam bread', 'the baker of the bell tower\'s loaf', 'a loaf of the shuttered ovens', 'shadow bread', 'a loaf of the candle-lit bakehouse', 'a dark loaf'],
  nightsalt: ['dusk salt', 'shade salt', 'a pot of night salt', 'gloam salt', 'the warden\'s salt', 'a crock of shadow salt', 'a jar of the dark pantry', 'a pot of bell-tower salt', 'a jar of moonless salt', 'the night-watch salt'],
  shadow_wine: ['a flask of dusk wine', 'a bottle of shade wine', 'a skin of gloam wine', 'a flask of night wine', 'a bottle of the dark cellar', 'a flask of twilight wine', 'a skin of moonless wine', 'a bottle of the wight\'s vintage', 'a flask of the deep vault', 'a skin of the shrouded press'],
  aether_phial: ['a phial of the ledger', 'a phial of the seal', 'a phial of the node', 'a phial of the register', 'a phial of the writ', 'a phial of the index', 'a phial of the margin', 'a phial of the folio', 'a phial of the archive', 'a phial of the cipher'],
  thin_wafer: ['a wafer of the archive', 'a leaf of the register', 'a wafer of the ledger', 'a sheet of the record', 'a wafer of the index', 'a leaf of the folio', 'a wafer of the margin', 'a sheet of the writ', 'a wafer of the seal', 'a leaf of the cipher'],
  ley_syrup: ['seal syrup', 'node syrup', 'vault syrup', 'register syrup', 'writ syrup', 'index syrup', 'folio syrup', 'cipher syrup', 'margin syrup', 'archive syrup'],
  star_curd: ['seal curd', 'node curd', 'vault curd', 'a pot of the sky-dairy', 'writ curd', 'a crock of star set', 'index curd', 'a pot of the night-milk', 'a round of pale curd', 'a crock of the high dairy'],
  menders_paste: ['the mender\'s paste', 'the farrier\'s paste', 'the tack-wife\'s paste', 'the saddler\'s paste', 'the smith\'s paste', 'a pot of the repair bench', 'the harness-maker\'s paste', 'a pot of the mending row', 'the wheelwright\'s paste', 'a jar of the stitch-house'],
  heralds_wine: ['the herald\'s wine', 'the pursuivant\'s wine', 'a bottle of the heraldry', 'the crier\'s wine', 'a flask of the tabard-house', 'the marshal\'s wine', 'a bottle of the banner room', 'the officer-of-arms\' wine', 'a flask of the chantry', 'the trumpeter\'s wine'],
  stirrup_cup: ['a cup for the stirrup', 'a cup for the mounting block', 'a cup for the yard', 'a cup for the first post', 'a cup for the hour before', 'a cup for the gate', 'a cup for the muster', 'a cup for the ride out', 'a cup for the relay', 'a cup for the long start'],
};

// Springs — regional names per spring id.
const SPRING_NAMES = {
  wayside_well: ['a wayside spring', 'a traveller\'s well', 'a boundary well', 'a mile well', 'a signpost well', 'a resting well', 'a crossing well', 'a halting well', 'a gate well', 'a ford well'],
  ostlers_trough: ['a hostler\'s trough', 'a stable trough', 'a yard trough', 'a relay trough', 'a posting trough', 'a coaching trough', 'a remount trough', 'a livery trough', 'a farrier\'s trough', 'a mews trough'],
  long_draught: ['the Long Well', 'the Deep Draught', 'the Unfailing Draught', 'the Old Draught', 'the First Well', 'the Standing Draught', 'the Unchanging Well', 'the Elder Draught', 'the Root Well', 'the Mother Draught'],
  ember_seep: ['a forge seep', 'a cinder seep', 'a coal seep', 'a kiln seep', 'a bellows seep', 'a slag seep', 'an anvil seep', 'a flue seep', 'a hearth seep', 'a vent seep'],
  greenwater: ['hedgerow water', 'meadow water', 'a glade spring', 'pasture water', 'a brake spring', 'lea water', 'a copse spring', 'sward water', 'a field spring', 'a dell spring'],
  rime_melt: ['a hoar melt', 'a frost melt', 'an ice melt', 'a snow melt', 'a glacier melt', 'a sleet melt', 'a hail melt', 'a cold-spring melt', 'a winter melt', 'a drift melt'],
  still_pool: ['a dusk pool', 'a shade pool', 'a gloam pool', 'a night pool', 'a wight pool', 'a dark pool', 'a shadow pool', 'a twilight pool', 'a moonless pool', 'a deep pool'],
  thin_spring: ['a ledger spring', 'a seal spring', 'a node spring', 'a register spring', 'a writ spring', 'an index spring', 'a folio spring', 'a cipher spring', 'a margin spring', 'an archive spring'],
};

// ---------------------------------------------------------------------------
// Notes — a shared bank of on-voice lines, rotated so variants read fresh.
// ---------------------------------------------------------------------------
const NOTES = [
  'Made the same way it has always been made, which is the point.',
  'Somebody packed this carefully, and it shows.',
  'Tastes of the road it was made for.',
  'The recipe is written down nowhere, and never will be.',
  'Keeps for a long time. That is not an accident.',
  'Plain fare for a plain need, and honest about both.',
  'The innkeeper swears by it, and the innkeeper is not wrong often.',
  'There is a story attached. Nobody tells it the same way twice.',
  'Cheap to make, dear to carry, worth every ounce at the right hour.',
  'It does not look like much. It never needed to.',
  'Made by someone who understood what the road takes out of a rider.',
  'The house that made this has a good name, and guards it.',
  'A little goes a long way. The makers knew it.',
  'Familiar, the way a good tool is familiar.',
  'Best eaten in company, as most things are.',
  'The old hands reach for this before the fancy things.',
  'It has survived worse journeys than yours.',
  'Unremarkable, and therefore reliable.',
  'There is no pretence in it, and no need for any.',
  'The first bite settles something in the chest.',
  'Kept in every chapter-house along this road.',
  'A veteran\'s choice, for a veteran\'s reasons.',
  'It smells of a specific place. The place is proud of that.',
  'Made in a hurry, by people who knew what they were doing.',
  'The label is honest. The contents are more so.',
  'Some things do not improve with ceremony. This is one.',
  'The cook who invented this is long gone. The recipe stayed.',
  'It is what it is, and what it is, is good.',
  'A small mercy in a leather bag.',
  'Worth its weight in the wrong hour.',
  'The mount will look at you, and you will both understand.',
  'Set aside for the road, by people who know the road.',
  'There is nothing wasted in the making of it.',
  'It travels better than most riders do.',
  'The taste is the memory of a place you have not been.',
  'Gone in a moment, remembered longer.',
  'A fair price for a fair thing.',
  'It does not spoil, which is its quiet virtue.',
  'The older it gets, the better it claims to be. It is right.',
  'Carried by everyone who knows to carry it.',
  'There is a reason this is still made.',
  'It is plain, and plain things keep their promises.',
  'Somebody thought of you when they made this.',
  'The road has a taste. This is close to it.',
  'A working thing for working people.',
  'Not the best of its kind. Not the worst. The best value.',
  'It settles the stomach and the temper.',
  'You will not remember the name. You will remember the effect.',
];

// ---------------------------------------------------------------------------
// Build.
// ---------------------------------------------------------------------------
function variantsFor(entry, idBank, nameBank) {
  const names = (nameBank && nameBank[entry.id]) || [];
  const out = [];
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    if (name === entry.name) continue;
    out.push({
      id: `${entry.id}__v${i + 1}`,
      form: entry.form,
      arcana: entry.arcana === undefined ? null : entry.arcana,
      tier: entry.tier,
      coin: entry.coin,
      name,
      glyph: entry.glyph,
      color: entry.color,
      effects: entry.effects,
      note: NOTES[(idBank * 13 + i * 7) % NOTES.length],
    });
  }
  return out;
}

const consumablesExtra = [];
for (let k = 0; k < CONSUMABLES.length; k++) {
  consumablesExtra.push(...variantsFor(CONSUMABLES[k], k, NAMES));
}

const springsExtra = [];
for (let k = 0; k < SPRINGS.length; k++) {
  const s = SPRINGS[k];
  const names = (SPRING_NAMES[s.id] || []).filter((n) => n !== s.name);
  for (let i = 0; i < names.length; i++) {
    springsExtra.push({
      id: `${s.id}__v${i + 1}`,
      arcana: s.arcana === undefined ? null : s.arcana,
      tier: s.tier,
      draws: s.draws,
      name: names[i],
      glyph: s.glyph,
      color: s.color,
      rider: s.rider,
      mount: s.mount,
      note: NOTES[(k * 17 + i * 11) % NOTES.length],
    });
  }
}

function fmtConsumable(c) {
  return `  { id: '${esc(c.id)}', form: '${esc(c.form)}', arcana: ${c.arcana === null ? 'null' : `'${esc(c.arcana)}'`}, tier: ${c.tier}, coin: ${c.coin},\n    name: '${esc(c.name)}', glyph: '${esc(c.glyph)}', color: '${esc(c.color)}',\n    effects: ${fmtEffects(c.effects)},\n    note: '${esc(c.note)}' },`;
}
function fmtSpring(s) {
  return `  { id: '${esc(s.id)}', arcana: ${s.arcana === null ? 'null' : `'${esc(s.arcana)}'`}, tier: ${s.tier}, draws: ${s.draws},\n    name: '${esc(s.name)}', glyph: '${esc(s.glyph)}', color: '${esc(s.color)}',\n    rider: ${fmtEffects(s.rider)},\n    mount: ${fmtEffects(s.mount)},\n    note: '${esc(s.note)}' },`;
}

const lines = [];
lines.push('// GENERATED by tools/gen_victuals_extra.mjs — the v6.40 TENTH-FOLD.');
lines.push('// Do not edit by hand. Re-run the generator to rebuild.');
lines.push('// Every variant clones its parent\'s form, arcana, tier, coin and effects;');
lines.push('// only the name and note are new. Ids are minted from the parent id.');
lines.push('');
lines.push('export const CONSUMABLES_EXTRA = [');
for (const c of consumablesExtra) lines.push(fmtConsumable(c));
lines.push('];');
lines.push('');
lines.push('export const SPRINGS_EXTRA = [');
for (const s of springsExtra) lines.push(fmtSpring(s));
lines.push('];');
lines.push('');
lines.push(`export const VICTUALS_EXTRA_COUNTS = { consumables: ${consumablesExtra.length}, springs: ${springsExtra.length} };`);

fs.writeFileSync(OUT, lines.join('\n') + '\n');
console.log(`victuals_extra.js written: +${consumablesExtra.length} consumables, +${springsExtra.length} springs`);
