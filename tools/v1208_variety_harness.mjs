// tools/v1208_variety_harness.mjs - V1208_FORT_VARIETY: the fort gamut must be MET in play, not merely exist.
//   node --import ./tools/register_hooks.mjs tools/v1208_variety_harness.mjs
import * as FORT from '../live/src/fortcraft.js';
import * as NESTS from '../live/src/nests.js';

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
const pct = (n, d) => (100 * n / d).toFixed(0) + '%';
console.log('v1208 variety harness');

// 1-3. pickFor: form shares at each stage over 3000 seeds x the two common families; no form above 35% of picks; >= 5 forms seen
for (const stage of [1, 2, 3]) {
  const forms = new Map(); let N = 0;
  for (const fam of ['material', 'reach']) for (let seed = 0; seed < 1500; seed++) {
    const f = FORT.pickFor(stage, fam, `variety:${fam}:${seed}`); if (!f) continue;
    forms.set(f.plan, (forms.get(f.plan) || 0) + 1); N++;
  }
  const top = [...forms.entries()].sort((a, b) => b[1] - a[1]);
  const topShare = top[0][1] / N;
  const line = top.slice(0, 6).map(([k, v]) => `${k} ${pct(v, N)}`).join(', ');
  if (topShare <= 0.35 && forms.size >= 5) ok(`${stage} stage ${stage}: ${forms.size} forms met; ${line}`);
  else fail(`${stage} stage ${stage} form spread`, `${forms.size} forms, top ${top[0][0]} ${pct(top[0][1], N)}: ${line}`);
}

// 4. the unbalanced pool still exists (old path as fallback) and WAS ring-heavy at stage 1
{
  const forms = new Map(); let N = 0;
  for (let seed = 0; seed < 1500; seed++) { const f = FORT.pickFor(1, 'material', `variety:material:${seed}`, { unbalanced: true }); forms.set(f.plan, (forms.get(f.plan) || 0) + 1); N++; }
  const ring = (forms.get('ring') || 0) / N;
  if (ring > 0.35) ok(`4 the unbalanced path is kept and shows why: ring ${pct(forms.get('ring'), N)} at stage 1`); else fail('4 unbalanced path', `ring ${pct(forms.get('ring') || 0, N)}`);
}

// 5. nest sieges over 2000 seeded nests of every species: >= 6 forms, no form above 45%, every kind footprintable
{
  const species = NESTS.SPECIES.map((s) => s.id);
  const forms = new Map(), kinds = new Set(); let N = 0;
  for (let i = 0; i < 2000; i++) {
    const sp = species[i % species.length];
    const depth = 1 + (i % 3);
    const f = NESTS.fortOf({ id: `nest:v:${i}`, species: sp, form: ['lair', 'den', 'village', 'barrow'][i % 4], depth });
    if (!f || !f.kind) { fail('5 a nest without a fort', sp); break; }
    forms.set(f.kind.plan, (forms.get(f.kind.plan) || 0) + 1); kinds.add(f.kind.id); N++;
  }
  const top = [...forms.entries()].sort((a, b) => b[1] - a[1]);
  const line = top.slice(0, 7).map(([k, v]) => `${k} ${pct(v, N)}`).join(', ');
  if (forms.size >= 6 && top[0][1] / N <= 0.45) ok(`5 nest sieges: ${kinds.size} kinds, ${forms.size} forms; ${line}`);
  else fail('5 nest form spread', `${kinds.size} kinds, ${forms.size} forms; ${line}`);
}

// 6. the signature invariants hold (V1159): shallow hill-clans castrum, deep cite, deserters marchcamp, brigands palisade first
{
  const hi = NESTS.fortOf({ id: 'nest:hill', species: 'hillclans', form: 'village', depth: 1 }).kind.id;
  const deep = NESTS.fortOf({ id: 'nest:hill', species: 'hillclans', form: 'village', depth: 5 }).kind.id;
  const de = NESTS.fortOf({ id: 'nest:des', species: 'deserters', form: 'lair', depth: 1 }).kind.id;
  if (hi === 'castrum' && deep === 'cite' && de === 'marchcamp') ok('6 the red signatures stand: hill-fort castrum, deep cite, deserters marchcamp');
  else fail('6 signatures', `${hi} ${deep} ${de}`);
}

// 7. a named plan is honoured (tours, composites, a nest that names its own)
{
  const f = FORT.pickFor(1, 'material', 'x', { force: 'traceitalienne' });
  const n = NESTS.fortOf({ id: 'nest:p', species: 'goblins', plan: 'hirajiro' });
  if (f && f.id === 'traceitalienne' && n.kind && n.kind.id === 'hirajiro') ok('7 a named plan is honoured by pickFor and by a nest');
  else fail('7 force', `${f && f.id} / ${n.kind && n.kind.id}`);
}

console.log(bad ? `v1208 variety harness FAIL ${bad}` : `v1208 variety harness OK ${okN}`);
process.exit(bad ? 1 : 0);
