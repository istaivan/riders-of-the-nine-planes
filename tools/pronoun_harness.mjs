// ============================================================================
// PRONOUN HARNESS — v11.03. A line that names a person speaks of them by the
// one sex fact (gender.js pronOf). Douglas, 2026-10-17: "CAdota
// Ashnothsdaughter should be a female yet the hovertip says no men under HIM
// yet. lets fully get female ranks and such everywhere in the game
// consistently".
//
//   1. pronOf settles an unsettled person once, the same answer every time,
//      and a lord's neutral office is not settled (it reads "they").
//   2. the face drawn later agrees with the pronoun said first.
//   3. real lines, from the real functions, for a woman: a vice's night
//      (vices.flaskFork) and a gift (Game.finishGive).
//   4. the sweep holds: no swept file still names a person in a template
//      and then calls them He, outside the lines left as written by reading.
//
//   node --import ./tools/register_hooks.mjs tools/pronoun_harness.mjs
// ============================================================================
import { readFileSync } from 'node:fs';
import { installDom, pressKey } from './domstub.mjs';

installDom();

const GENDER = await import('../live/src/gender.js');
const VICES = await import('../live/src/vices.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('pronoun harness');

// ---- 1. settling --------------------------------------------------------------
{
  const people = Array.from({ length: 200 }, (_, i) => ({ id: `p${i}`, name: `Person ${i}` }));
  const said = people.map((p) => GENDER.pronOf(p).He);
  const again = people.map((p) => GENDER.pronOf(p).He);
  const they = said.filter((w) => w === 'They').length;
  const f = people.filter((p) => p.sex === 'f').length;
  if (they) fail('1 they', `${they} settled people were called they`);
  else if (said.join() !== again.join()) fail('1 stable', 'a second asking changed a pronoun');
  else if (f < 60 || f > 140) fail('1 split', `${f} of 200 settled as women`);
  else ok(`1 two hundred people settle once and keep it (${f} she, ${200 - f} he), none "they"`);
  const office = { name: 'the Council of Ash', ruler: { set: 'n' } };
  const w = GENDER.pronOf(office);
  if (office.sex || w.He !== 'They') fail('1 office', `a neutral office was settled (${office.sex}) or called ${w.He}`);
  else ok('1 a neutral office is left unsettled and reads they');
  const daughter = { name: 'Cadota Ashnothsdaughter', given: 'Cadota' };
  if (GENDER.pronOf(daughter).he !== 'she') fail('1 name', 'a name that says daughter was not heard');
  else ok('1 a name that says daughter is she');
}

// ---- 2. the face drawn after agrees with the pronoun said first ----------------
const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11031;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null;
{
  let bad = 0, n = 0;
  for (let i = 0; i < 40; i++) {
    const c = { id: `hire${i}`, name: `Hire ${i}`, job: 'Retainer', alive: true };
    const first = GENDER.pronOf(c).he;
    g.ensurePerson(c, 100 + i);
    n++;
    const face = c.look && c.look.sex;
    if ((first === 'she' && c.sex !== 'f') || (first === 'he' && c.sex !== 'm') || (face && face !== 'n' && face !== c.sex)) bad++;
  }
  if (bad) fail('2 face', `${bad} of ${n} people were named one sex and drawn another`);
  else ok(`2 ${n} people: the face drawn later agrees with the pronoun said first`);
}

// ---- 3. real lines for a woman -------------------------------------------------
{
  const her = { id: 'w1', name: 'Morwen', sex: 'f', alive: true, vice: 'drink', hp: 40, hpMax: 40 };
  const r1 = VICES.flaskFork(her, [{ name: 'a phial of tonic', form: 'draught' }], [0, 0.1]);
  const her2 = { id: 'w2', name: 'Petra', sex: 'f', alive: true, vice: 'drink', hp: 40, hpMax: 40 };
  const r2 = VICES.flaskFork(her2, [{ name: 'a phial of tonic', form: 'draught' }], [0, 0.9, 0.1]);
  const lines = [r1 && r1.says, r2 && r2.says].filter(Boolean);
  if (lines.length !== 2) fail('3 vice', `the vice fork did not speak twice: ${JSON.stringify(lines)}`);
  else if (lines.some((l) => /\bHe\b|\bhe\b|\bhim\b/.test(l)) || !lines.every((l) => /\bShe\b/.test(l))) fail('3 vice', `a woman's vice was told as a man's: ${lines.join(' | ')}`);
  else ok(`3 a woman's vice: "${lines[0].slice(0, 70)}…"`);
  const woman = (g.party || []).find((c) => c && c.alive) || null;
  if (!woman) fail('3 give', 'no follower to give to');
  else {
    woman.sex = 'f';
    g.kit.pack.push({ name: 'a sheaf of broadheads', ammo: true, kind: 'arrow', qty: 12 });
    const n0 = g.log.length;
    g.finishGive(g.kit.pack.length - 1, woman, false);
    const said = g.log.slice(n0).join(' | ');
    if (/\bHe\b|\bhe\b/.test(said) || !/\bShe\b/.test(said)) fail('3 give', `a gift to a woman said: "${said}"`);
    else ok(`3 a gift to a woman: "${said.slice(0, 90)}"`);
  }
}

// ---- 4. the sweep holds -----------------------------------------------------------
{
  const SWEPT = ['game.js', 'elevation.js', 'vices.js', 'parley.js', 'retinuemagic.js', 'nests.js', 'look.js', 'motive.js'];
  // left as written, by reading (breadcrumb v11.03): a self-check message, the
  // hired troop type, the unnamed ostler (her = the mare), the Blind Doge
  const KEEP = [/the cob did not take him/, /went to pay for him/, /to put her right for his own stable/];
  const PAT = /`[^`]*\$\{[^}]*\}[^`]*\b(He|he|him|his|himself)\b/;
  const left = [];
  for (const f of SWEPT) {
    const lines = readFileSync(new URL('../live/src/' + f, import.meta.url), 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (/^\s*\/\/|^\s*\*/.test(l)) return;
      if (/pronOf\(|GENDER\.pron|pron\(|p\.(he|him|his|He)/.test(l)) return;
      if (KEEP.some((r) => r.test(l))) return;
      const tmpl = l.match(PAT);
      if (tmpl) left.push(`${f}:${i + 1} ${l.trim().slice(0, 80)}`);
    });
  }
  if (left.length > 0) fail('4 sweep', `${left.length} lines still name a person and say he:\n    ${left.slice(0, 12).join('\n    ')}`);
  else ok('4 the sweep holds: no swept line names a person and then says he, outside the lines left as written by reading');
  if (left.length) for (const l of left) console.log('          ' + l);
}

console.log(problems.length ? `pronouns: ${problems.length} problem(s)` : 'pronouns: all ok');
process.exit(problems.length ? 1 : 0);
