// v1243_harness.mjs - Riders 12.43 (Claude Opus 5.5). V1243_NO_ESCAPE and V1243_EVERY_BEAST.
//
//  1. the corner X on a JOINED, undecided field is the Z key: the field is decided, the rider stays on it (the summary is drawn),
//     the line says so; the second X leaves, and the report charges the field's own count (with its pursuit). 12.42 left at once.
//  2. the same on an UNJOINED field; and the knob off (setNoEscape(false)) leaves at once, as 12.42 did
//  3. the bestiary: every ENEMIES type but the roster's humans comes onto the field as its own body (12.42: 3,265 of 3,271 as men);
//     the knob off is 12.42
//  4. the colours: a beast wears its own card colour (a ramp darkest first, its hue kept; a red monster's ramp is red), and the
//     ramp is part of its sprite's key (the rest and the posed body in one colour)
//  5. the livery: a house's beast stands on a ring of its livery and its lead body carries the house's standard; a wild plane
//     monster carries nothing
//  6. the wings' runs (a griffon wing, skill 70, against foot that squares): more clean grabs than 12.42, none refused by braced
//     points, more prey worked
//  7. a winged commander in a large battle rides to its most shaken company and lifts it (gate 6: the foe sees the grabs)
//  8. a throwing squad (an ogre warband) throws several men at once, from several bodies, never more than its bodies, about its
//     share of the men it kills; the drawn budget scales with the number of tossing units
//
// Run: node --import ./tools/register_hooks.mjs tools/v1243_harness.mjs
import { installDom, pressKey } from './domstub.mjs';
installDom();
const OC = await import('../live/src/onecount.js');
const BF = await import('../live/src/battlefield.js');
const HOSTS = await import('../live/src/hosts.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { ENEMIES } = await import('../live/src/data.js');
const { foeRank } = await import('../live/src/cutaway.js');
const STAGE = await import('../live/src/monsterstage.js');
const BEASTFORMS = await import('../live/src/beastforms.js');
const SR = await import('../live/src/skyruns.js');
const BFX = await import('../live/src/beastfx.js');
const { readFileSync } = await import('node:fs');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1243 harness');

function boot(seed) {
  const dom = globalThis.__riderDom; dom.resetListeners();
  const g = new Game(dom.canvas); g.loop = () => {}; g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.debugElevate(); g.cutscene = null; g.heraldOffice = null;
  const proto = (g.muster && g.muster[0]) || { name: 'a spearman', hp: 10, hpMax: 10 };
  while ((g.muster || []).length < 30) (g.muster = g.muster || []).push({ ...proto, id: `pm${g.muster.length}`, hp: 10, hpMax: 10 });
  if (g.ascent && (g.ascent.power | 0) < 30) g.ascent.power = 30;
  if (g.greatGame && g.greatGame.syncPlayer) g.greatGame.syncPlayer(g.ascent);
  for (const rg of regionsOf(g.reach, 'reach')) { g.regionId = rg.id; g.march = null; g.enterMarch(true); if (g.march) break; }
  g.state = 'march';
  if (g.player) g.player.hp = g.player.hpMax;
  const said = []; const push0 = g.pushLog.bind(g); g.pushLog = (m, ...rest) => { said.push(String(m)); return push0(m, ...rest); };
  g._said = said;
  return g;
}
function hostField(g, men) {
  const foe = (g.greatGame.lords || []).find((l) => l && !l.isPlayer && !l.ruined);
  g.openHostField({ id: 'h' + men, kind: 'house', owner: foe.id, ownerName: foe.name, men, tier: HOSTS.tierOf(men).id }, foe);
  return g.cut3d;
}
/** Draw a frame, find the corner X (registered as the menu key Escape), and press its middle with a real pointer event. */
function clickX(g) {
  try { g.render(); } catch (_) { /* a headless frame may stop short; the X is drawn last */ }
  const hit = [...(g._menuHits || [])].reverse().find((r) => r.key === 'Escape');
  if (!hit) return false;
  g.onPointerDown({ pointerId: 1, clientX: hit.x + hit.w / 2, clientY: hit.y + hit.h / 2, preventDefault() {}, button: 0 });
  if (g._pointers) g._pointers.clear();
  return true;
}
const sufferN = (said) => { const l = said.find((s) => /^Your forces suffer \d+ field casualties/.test(s)); return l ? +/suffer (\d+)/.exec(l)[1] : null; };

// ---- 1 ----
{
  const g = boot(9001);
  const c3 = hostField(g, 12000);
  g.beginGreatField(); c3.bf.autoAdvance = true;
  for (let i = 0; i < 80 && !c3.bf.resolved; i++) BF.advanceTactical(c3.bf, 0.05);
  const wasOpen = !c3.bf.resolved;
  const x1 = clickX(g);
  const stayed = g.state === 'combat-view' && !!c3.bf.resolved;
  const said1 = g._said.some((s) => /Battle autoresolved by the field commanders/.test(s)) && g._said.some((s) => /not left undecided/.test(s));
  const booked0 = sufferN(g._said);
  const x2 = clickX(g);
  const left = g.state !== 'combat-view';
  const count = BF.fieldCount(c3.bf);
  const booked = sufferN(g._said);
  if (wasOpen && x1 && stayed && said1 && booked0 == null && x2 && left && booked === count.lossA && c3.bf.pursuit)
    ok(`1 a joined field, the corner X: decided (${c3.bf.resolved}) and the summary held, nothing booked yet; the second X leaves, booked ${booked} = the field's count (pursuit ${c3.bf.pursuit.cut})`);
  else fail('1 joined X', JSON.stringify({ wasOpen, x1, stayed, said1, booked0, x2, left, booked, countA: count.lossA }));
}

// ---- 2 ----
{
  const g = boot(4242);
  const c3 = hostField(g, 6000);
  const x1 = clickX(g);
  const stayed = g.state === 'combat-view' && !!c3.bf.resolved && !c3.started;
  clickX(g);
  const left = g.state !== 'combat-view';
  const booked = sufferN(g._said);
  OC.setNoEscape(false);
  let old = null;
  try {
    const h = boot(4242); const d3 = hostField(h, 6000); clickX(h);
    old = { left: h.state !== 'combat-view', resolvedOnLeave: !!d3.bf.resolved, told: h._said.some((s) => /^You leave the field before it is joined/.test(s)) };
  } finally { OC.setNoEscape(true); }
  if (x1 && stayed && left && booked === BF.fieldCount(c3.bf).lossA && old && old.left && old.told)
    ok(`2 an unjoined field: the first X decides it (${c3.bf.resolved}) and shows the summary, the second leaves (booked ${booked}); knob off = 12.42 (left at once, fought out on the way)`);
  else fail('2 unjoined X', JSON.stringify({ x1, stayed, left, booked, old }));
}

// ---- 3 ----
{
  const men = [], bodies = new Set();
  for (const [type, p] of Object.entries(ENEMIES)) {
    const fig = foeRank([{ x: 0, y: 0, type, glyph: p.glyph, color: p.color, name: p.name, hp: p.hp, arcana: p.arcana }])[0];
    const c = STAGE.cast({ fig, men: fig.men, men0: fig.men });
    if (!c) men.push(type); else bodies.add(c.id);
  }
  const allHuman = men.every((t) => BEASTFORMS.isHumanFoe({ type: t }));
  BEASTFORMS.setEveryBeast(false);
  const w = ENEMIES.wolf, wf = foeRank([{ type: 'wolf', glyph: w.glyph, color: w.color, name: w.name, hp: w.hp }])[0];
  const off = STAGE.cast({ fig: wf, men: 3, men0: 3 }) === null;
  BEASTFORMS.setEveryBeast(true);
  const total = Object.keys(ENEMIES).length;
  if (allHuman && men.length <= 3 && bodies.size >= 30 && off && !BEASTFORMS.selfCheck().length)
    ok(`3 the bestiary: ${total - men.length} of ${total} plane enemies come onto the field as their own bodies (${bodies.size} bodies); as men only ${men.join(', ')}; knob off = 12.42 (a dire wolf is men)`);
  else fail('3 bestiary', JSON.stringify({ men: men.slice(0, 12), n: men.length, bodies: bodies.size, off, sc: BEASTFORMS.selfCheck() }));
}

// ---- 4 ----
{
  const cast = (type) => { const p = ENEMIES[type]; const fig = foeRank([{ type, glyph: p.glyph, color: p.color, name: p.name, hp: p.hp, arcana: p.arcana }])[0]; return STAGE.cast({ fig, men: 3, men0: 3 }); };
  const hot = cast('magmahound'), cold = cast('frostwolf');
  const mid = (c) => c && c.ramp && c.ramp.rgb[4];
  const dark = (c) => c && c.ramp && c.ramp.rgb[0];
  const src = readFileSync(new URL('../live/src/monstermodels.js', import.meta.url), 'utf8');
  const bothKeyed = (src.match(/cast\.ramp \|\| null/g) || []).length >= 2 && src.includes("(ramp ? '|R' + ramp.key : '')");
  const lum = (c) => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
  if (hot && cold && mid(hot)[0] > mid(hot)[2] + 60 && mid(cold)[2] >= mid(cold)[0] && lum(dark(hot)) < lum(mid(hot)) && bothKeyed && hot.id === 'wolf')
    ok(`4 the colours: a magma hound wears Aura's wolf in its own ember (card ${JSON.stringify(mid(hot))}), a frost wolf in its ice (${JSON.stringify(mid(cold))}); the ramp keys the rest and the posed sprite alike`);
  else fail('4 colours', JSON.stringify({ hot: hot && { id: hot.id, ramp: hot.ramp }, cold: cold && cold.ramp, bothKeyed }));
}

// ---- 5 ----
{
  const calls = { ellipse: 0, drawImage: 0, fillRect: 0, lineTo: 0 };
  const ctx = new Proxy({}, { get(t, k) { if (k in calls) return () => { calls[k]++; }; return () => {}; }, set() { return true; } });
  const g = boot(4242);
  const arms = (g.greatGame.lords.find((l) => l && l.arms) || {}).arms || g.ascent.arms;
  const cast = { id: 'ogres', menTall: 2.6 };
  const lead = BEASTFORMS.paintLivery(ctx, { dir: 1 }, 0, cast, 100, 100, 30, '#a01818', '#ffd700', arms);
  const next = BEASTFORMS.paintLivery(ctx, { dir: 1 }, 3, cast, 120, 100, 30, '#a01818', '#ffd700', arms);
  const wild = BEASTFORMS.paintLivery(ctx, { dir: 1 }, 0, cast, 100, 100, 30, '#a01818', '#ffd700', null);
  const src = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const wired = src.includes('BEASTFORMS.paintLivery(ctx, u, m.k, stageCast') && src.includes('(u.fig && u.fig.beast) ? null');
  if (arms && lead === 2 && next === 1 && wild === 0 && calls.ellipse >= 2 && (calls.drawImage + calls.fillRect) >= 1 && wired)
    ok(`5 the livery: a house's beasts stand on its livery ring (${calls.ellipse} rings) and the lead body carries its standard (${calls.drawImage ? 'the coat' : 'the field colour'}); a wild plane monster carries nothing`);
  else fail('5 livery', JSON.stringify({ arms: !!arms, lead, next, wild, calls, wired }));
}

// ---- 6 ----
const wingField = (runs, men, opts = {}) => {
  SR.setSkyRuns(runs);
  const g = boot(opts.seed || 4242);
  const foe = g.greatGame.lords.find((l) => l && !l.isPlayer && !l.ruined);
  g.openHostField({ id: 'h', kind: 'house', owner: foe.id, ownerName: foe.name, men, tier: HOSTS.tierOf(men).id }, foe);
  const bf = g.cut3d.bf; bf.tacticsA = opts.skill || 70; bf.autoAdvance = true; g.cut3d.started = true;
  const pick = bf.left.filter((u) => u && u.men > 0).slice(0, opts.wings || 2);
  for (const u of pick) { u.mount = 'griffon'; u.vigour = undefined; }
  if (pick[0]) { for (const u of bf.left) u.isCommander = false; pick[0].isCommander = true; }
  if (opts.prep) opts.prep(bf, pick);
  const pairs = new Set();
  for (let i = 0; i < (opts.steps || 800) && !bf.resolved; i++) {
    BF.advanceTactical(bf, 0.05);
    for (const w of pick) if (w._grabOn) pairs.add(w.i + ':' + w._grabOn.i);
  }
  SR.setSkyRuns(true);
  return { bf, pick, L: bf.skyLedger || {}, R: bf._skyRuns || {}, pairs: pairs.size };
};
{
  const a = wingField(false, 9000), b = wingField(true, 9000);
  const seen = (b.R.aweShake | 0) + (b.R.aweLift | 0);   // V1243_TOSS_AWE - the field saw the grabs (the lift of a struggling friend: skyruns.selfCheck)
  if ((b.L.grabs | 0) > (a.L.grabs | 0) && (b.L.denied | 0) < (a.L.denied | 0) && (b.L.grabbed | 0) > (a.L.grabbed | 0) && (b.R.runs | 0) > 0 && seen >= 1)
    ok(`6 the wings' runs (griffons, skill 70, 40 s): clean grabs ${a.L.grabs | 0} -> ${b.L.grabs | 0}, refused by braced points ${a.L.denied | 0} -> ${b.L.denied | 0}, men taken ${a.L.grabbed | 0} -> ${b.L.grabbed | 0}; ${b.R.runs | 0} passes, ${b.R.retargets | 0} pointless targets dropped, ${b.R.standoffs | 0} standoffs over hedges; the foe's other companies shaken by what they saw ${b.R.aweShake | 0} times`);
  else fail('6 runs', JSON.stringify({ off: a.L, on: b.L, R: b.R }));
}

// ---- 7 ----
{
  let weak = null;
  const r = wingField(true, 25000, { steps: 500, prep: (bf, pick) => {
    weak = bf.left.find((u) => !pick.includes(u) && u.men > 0) || null;
    if (weak) weak.morale = 0.3;
  } });
  const all = r.bf.left.length + r.bf.right.length;
  const large = all >= SR.RUN.large;
  if (large && (r.R.rallies | 0) >= 1 && (r.R.lifted | 0) >= 1)
    ok(`7 a large battle (${all} companies, large from ${SR.RUN.large}): the winged commander rode to its shaken company ${r.R.rallies} time(s) and lifted ${r.R.lifted} companies`);
  else fail('7 rally', JSON.stringify({ all, large, R: r.R, weak: weak && weak.morale }));
}

// ---- 8 ----
{
  const g = boot(9001);
  const foe = g.greatGame.lords.find((l) => l && !l.isPlayer && !l.ruined);
  g.openHostField({ id: 'h', kind: 'house', owner: foe.id, ownerName: foe.name, men: 9000, tier: HOSTS.tierOf(9000).id }, foe);
  const bf = g.cut3d.bf; bf.autoAdvance = true; g.cut3d.started = true;
  const ogres = bf.right.find((u) => u.men > 0); ogres.species = 'ogres';
  const cast = STAGE.cast(ogres);
  SR.setTossBudget(null);
  let maxUp = 0, thrown = 0, killed = 0; const lags = new Set();
  for (let i = 0; i < 700 && !bf.resolved; i++) {
    const pre = bf.left.reduce((s, u) => s + (u.men | 0), 0);
    BF.advanceTactical(bf, 0.05);
    const post = bf.left.reduce((s, u) => s + (u.men | 0), 0);
    const mine = (bf.tossed || []).filter((p) => p.beast === ogres.i);
    for (const p of mine) if (!p._seen) { p._seen = 1; thrown++; lags.add(Math.round((p.born - (bf.tacticalTime || 0)) * 100)); }
    if (ogres.inCombat) killed += Math.max(0, pre - post);
    maxUp = Math.max(maxUp, mine.filter((p) => !p.landed).length);
  }
  SR.setTossBudget({ notional: 0.5, perUnit: 6 });
  const heads = Math.max(1, Math.min(12, (cast && cast.heads) | 0));
  const budgetScales = SR.shownFor(null, 12, 0) === 6 && SR.shownFor(null, 4, 0) === 2;
  if (BFX.tosserOf(ogres) && thrown > 1 && maxUp > 1 && maxUp <= heads && lags.size > 1 && budgetScales)
    ok(`8 an ogre warband (${heads} bodies) throws ${thrown} men, up to ${maxUp} in the air at once (never more than its bodies), its throws staggered over ${lags.size} moments (share ${BEASTFORMS.tossShareOf(cast)} of the men it kills; its side lost ${killed} in its fights); drawn: half the real number, at most ${SR.tossBudget().perUnit} per tossing unit`);
  else fail('8 squad toss', JSON.stringify({ tosser: !!BFX.tosserOf(ogres), cast: cast && { id: cast.id, kind: cast.kind, heads: cast.heads }, thrown, maxUp, heads, lags: lags.size, killed, budgetScales }));
}


console.log(bad ? `v1243 FAILED ${bad} / OK ${okN}` : `v1243 OK ${okN}`);
process.exit(bad ? 1 : 0);
