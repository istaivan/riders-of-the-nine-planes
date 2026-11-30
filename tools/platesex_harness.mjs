// ============================================================================
// PLATE SEX HARNESS — v11.02. A portrait shows the person it stands for.
//
// Every plate the game can hand to a person carries a tag set by LOOKING at
// it (visage.js PLATE_SEX). This proves, over a real world: no person is
// handed a plate of the other sex; no plate tagged 'x' (not a face) is ever
// handed out; every handed-out plate has been looked at; and every tagged
// file exists. Re-run whenever art is added (playbook rule).
//
//   node --import ./tools/register_hooks.mjs tools/platesex_harness.mjs
// ============================================================================
import { existsSync } from 'node:fs';
import { installDom, pressKey } from './domstub.mjs';

installDom();

const VIS = await import('../live/src/visage.js');
const GENDER = await import('../live/src/gender.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('plate sex harness');

// ---- 1. the module's own rule -------------------------------------------------
{
  const s = VIS.selfCheck();
  if (s.length) fail('1 visage', s.join('; ')); else ok('1 visage.js self-check, with the sex gates');
}

// ---- 2. every tagged plate is a real file ------------------------------------------
{
  const missing = Object.keys(VIS.PLATE_SEX).filter((f) => !existsSync(new URL('../live/' + f, import.meta.url)));
  if (missing.length) fail('2 files', missing.join(', '));
  else ok(`2 all ${Object.keys(VIS.PLATE_SEX).length} tagged plates exist on disk`);
}

// ---- 3. a real world: folk and lords get only plates that show them -------------
const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11023;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null;

const tagOf = (file) => VIS.PLATE_SEX[file];
const judge = (label, who, file, tally) => {
  if (!file) { tally.none++; return; }
  const tag = tagOf(file);
  const sex = GENDER.sexOf(who);
  if (!tag) { fail(label, `${who.name || who.id} was handed ${file}, which nobody has looked at`); return; }
  if (tag === 'x') { fail(label, `${who.name || who.id} was handed ${file}, which is not a face`); return; }
  if (sex && tag !== 'n' && tag !== sex) { fail(label, `${who.name || who.id} (${sex}) was handed ${file} (${tag})`); return; }
  tally.fit++;
};

{
  const tally = { fit: 0, none: 0 };
  const lords = (g.greatGame && g.greatGame.lords) || [];
  let f = 0, m = 0;
  for (const l of lords) {
    if (!l) continue;
    const sex = GENDER.sexOf(l);
    if (sex === 'f') f++; else if (sex === 'm') m++;
    const arms = l.arms || (l.faction && l.faction.arms);
    judge('3 lords', l, VIS.tinctureFace(arms, l), tally);
    const v = VIS.visageFor({ id: l.id, name: l.name, ruler: (l.faction && l.faction.ruler) || l.ruler || { set: sex } }, { arms });
    if (v.kind === 'drawn' && sex && v.index != null) {
      const set = Math.floor(v.index / (VIS.STATIONS * VIS.FACES));
      if ((sex === 'm' && set !== 0) || (sex === 'f' && set !== 1)) fail('3 drawn', `${l.name} (${sex}) drew panel ${v.index} from set ${set}`);
    }
  }
  ok(`3 ${lords.length} lords (${f} women, ${m} men): ${tally.fit} wear a plate that shows them, ${tally.none} draw their own panel`);
}

{
  const tally = { fit: 0, none: 0 };
  const jobs = Object.keys(VIS.JOB_FACE);
  // every school, both sexes: a plate only when it shows them
  for (const job of jobs) for (const sex of ['m', 'f']) judge('4 schools', { name: `${job}/${sex}`, job, sex }, VIS.schoolFace({ job, sex }), tally);
  ok(`4 ${jobs.length} schools × both sexes: ${tally.fit} plates fit, ${tally.none} fall back to the drawn panel`);
}

{
  const tally = { fit: 0, none: 0 };
  let n = 0;
  for (const p of (g.party || [])) {
    if (!p) continue;
    g.ensurePerson(p, n++);
    judge('5 party', p, VIS.schoolFace(p), tally);
  }
  for (const fk of (g.folk || [])) judge('5 folk', fk, VIS.schoolFace(fk) || VIS.tinctureFace(fk.arms, fk), tally);
  ok(`5 the party and the folk: ${tally.fit} plates fit, ${tally.none} draw their own`);
}

console.log(problems.length ? `plate sex: ${problems.length} problem(s)` : 'plate sex: all ok');
process.exit(problems.length ? 1 : 0);
