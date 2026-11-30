// tools/v1189_harness.mjs
// V1189_DOORWAYS — recalled machinery: complete engines that had no player
// door, honours no event could fire, sounds played into silence.
//   1. tryFold(toId) — the space-fold. The atlas had an aim (atlasAim) and
//      a road readout, but no key ever folded. F in the atlas folds to the
//      aim; the aim line says so.
//   2. doSearch/searchAdjacent — both help plates promise "S Search", but
//      in play S only opened the plane market in sell mode. Now S sells at
//      a plane counter and searches everywhere else, as the plates say.
//   3. Steam honours A_PARCEL_HELD / A_WORD_AT_THE_HALL read extra.parcel /
//      extra.audience, which no caller ever supplied. adoptHolding (the one
//      door) and openAudience now note them. UNTOUCHED could only fire when
//      a mount feat also unlocked; the considerSteam call is hoisted above
//      the feat gate.
//   4. Twelve sound names were played literally with no synth case (silent),
//      plus the arrow-hit/blade-clash ternary. synth() now aliases them to
//      existing cases; the ternary names the real cases. 'unmaking' sounds
//      when the Unmaking actually closes over you.
//
//   node --import ./tools/register_hooks.mjs tools/v1189_harness.mjs
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const rd = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const gs = rd('../live/src/game.js');
const au = rd('../live/src/audio.js');
const scr = rd('../live/src/screens.js');
const SCR = await import('../live/src/screens.js');
const LOOK = await import('../live/src/look.js');
const STEAM = await import('../live/src/steamach.js');

const [maj, min] = String(SCR.VERSION).split('.').map(Number);
check(maj > 11 || (maj === 11 && min >= 89), '0 the version is 11.89 or later');

// ---- 1. the fold has a door ---------------------------------------------------
check(/tryFold\(toId\)\s*\{/.test(gs), '1a tryFold body intact (region id, gated, essence by distance)');
check(/V1189_DOORWAYS[\s\S]{0,420}tryFold\(this\.atlasAim\)/.test(gs), '1b F in the atlas folds to the aim');
check(/F folds there/.test(gs), '1c the atlas aim line advertises the fold');

// ---- 2. S searches, as both plates promise ------------------------------------
check((scr.match(/\['S', 'Search adjacent stone/g) || []).length >= 2, '2a both help plates still promise S = Search');
check(/if \(k === 'S'\) \{ e\.preventDefault\(\); if \(this\.planeShopAt\(\)\) this\.openPlaneMarket\(true\); else this\.doSearch\(\); return; \} \/\* V1189_DOORWAYS/.test(gs),
  '2b in play, S sells at a plane counter and searches elsewhere');
{
  const g = {
    state: 'play',
    world: { w: 3, h: 3, secret: [[null, null, null], [null, null, 'hollow'], [null, null, null]] },
    player: { x: 1, y: 1, buffs: {} },
  };
  const r = LOOK.searchAdjacent(g);
  check(r.found === 1 && g.world.secret[1][2] === 'seen' && /hollow/.test(r.lines.join(' ')),
    '2c searchAdjacent finds and marks the hollow wall');
  const r2 = LOOK.searchAdjacent(g);
  check(r2.found === 0 && /only stone/.test(r2.lines.join(' ')), '2d a second search honestly finds nothing new');
}

// ---- 3. the honours have events -----------------------------------------------
check(/adoptHolding\(h, how = \{\}\) \{[\s\S]{0,400}noteHonour\('parcel'\)/.test(gs), '3a adoptHolding notes the parcel honour');
check(/openAudience\(f\) \{[\s\S]{0,300}noteHonour\('audience'\)/.test(gs), '3b openAudience notes the hall honour');
check(Array.from(STEAM.considerSteam({}, { parcel: true })).includes('A_PARCEL_HELD'), '3c extra.parcel fires A_PARCEL_HELD');
check(Array.from(STEAM.considerSteam({}, { audience: true })).includes('A_WORD_AT_THE_HALL'), '3d extra.audience fires A_WORD_AT_THE_HALL');
{
  const i = gs.indexOf('checkAchievement(event, extra)');
  const body = gs.slice(i, i + 1600);
  check(body.indexOf('considerSteam(this.register') >= 0
    && body.indexOf('considerSteam(this.register') < body.indexOf('if (!def) return'),
  '3e UNTOUCHED is considered before the mount-feat gate');
}

// ---- 4. no sound plays into silence --------------------------------------------
{
  const cases = new Set([...au.matchAll(/case '([a-z0-9-]+)':/g)].map((m) => m[1]));
  const aliasM = au.match(/V1189_DOORWAYS[\s\S]{0,220}const ALIAS = \{([^}]*)\}/);
  check(!!aliasM, '4a synth() carries the alias table');
  const pairs = aliasM ? [...aliasM[1].matchAll(/'([a-z0-9-]+)': '([a-z0-9-]+)'/g)] : [];
  check(pairs.length >= 12, `4b the alias table covers the silent dozen (got ${pairs.length})`);
  check(pairs.every(([, , to]) => cases.has(to)), '4c every alias lands on a real synth case');
  check(!/'arrow-hit'|'blade-clash'/.test(gs), '4d the combat ternary names real cases (arrow-thud/blade-hit)');
  check(/audio\.synth\('unmaking'\)/.test(gs), "4e 'unmaking' sounds when the Unmaking closes over you");
}

console.log(problems.length ? `\nv1189_harness: ${problems.length} FAIL` : '\nv1189_harness: ALL OK');
process.exitCode = problems.length ? 1 : 0;
