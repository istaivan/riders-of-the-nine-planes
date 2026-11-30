// tools/greatgame_probe.mjs
// ============================================================================
// THE GREAT GAME, MEASURED (the 20%: v11.55's systems analysis, begun in 11.51).
//
// Runs the board the way the game runs it (the lattice, every house seated on
// one region, the board's own rng) for many seeds and two ages, and reports what
// the rules actually produce rather than what their comments say they produce:
//
//   * the power race by agenda: mean power at the end for expand / hoard / study
//     / war / keep / break, and who leads (does +3 a turn with no spend win?);
//   * when the first house crosses the overreach line (100 power), how often it
//     is bitten, and how long it stays over;
//   * how many houses are ruined by the end and how soon the first falls;
//   * the victor (an age that can seat the Emperor) and when;
//   * the spread: top house over median, turn by turn, so a runaway reads as a
//     curve and not an anecdote.
//
// Read-only. Writes _out/greatgame-probe.json for the analysis doc.
//   node --import ./tools/register_hooks.mjs tools/greatgame_probe.mjs [seeds=30] [turns=240]
// ============================================================================

import { installDom } from './domstub.mjs';
import { writeFileSync } from 'node:fs';
installDom();

const { GreatGame } = await import('../live/src/greatgame.js');
const { generateFactions } = await import('../live/src/heraldry.js');
const { PLANES } = await import('../live/src/data.js');
const { buildReach } = await import('../live/src/reach.js');

const SEEDS = parseInt(process.argv[2] || '30', 10);
const TURNS = parseInt(process.argv[3] || '240', 10);

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function board(seed, era) {
  const rng = seeded(seed * 41);
  const factions = generateFactions(rng, PLANES, { era });
  const map = buildReach(seed * 41, PLANES);
  const g = new GreatGame(rng, factions, { era, map });
  const cells = [...map.regions.values()];
  g.claimed = new Map();
  g.lords.forEach((l, i) => {
    const home = cells[(i * 7) % cells.length];
    l.holdings = new Set([home.id]);
    g.claimed.set(home.id, l.id);
  });
  return g;
}
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const mean = (a) => (a.length ? a.reduce((n, x) => n + x, 0) / a.length : 0);
const alive = (l) => l && !l.ruined && (l.holdings ? l.holdings.size : 0) > 0;

const report = { seeds: SEEDS, turns: TURNS, eras: {} };
for (const era of [0, 3]) {
  const byAgenda = {};           // agenda -> [final power...]
  const leaderAgenda = {};       // agenda -> worlds led at the end
  const firstOver = [], overBites = [], turnsOver = [], ruinedAt = [], ruinedEnd = [], victorAt = [];
  const spread = new Array(TURNS).fill(0);   // top / median, summed over worlds
  const topCurve = new Array(TURNS).fill(0), medCurve = new Array(TURNS).fill(0);
  let worldsWithVictor = 0, coalitionBites = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const g = board(seed, era);
    let over = null, firstRuin = null, bites = 0, tOver = 0, victor = null;
    const notesSeen = new Set();
    for (let t = 0; t < TURNS; t++) {
      const powBefore = new Map(g.lords.map((l) => [l.id, l.power | 0]));
      g.step();
      const live = g.lords.filter(alive).map((l) => l.power | 0);
      const top = Math.max(0, ...live), med = median(live);
      topCurve[t] += top; medCurve[t] += med; spread[t] += med ? top / med : 0;
      const overNow = g.lords.filter((l) => alive(l) && (l.power | 0) >= 100);
      if (overNow.length && over == null) over = t;
      if (overNow.length) tOver++;
      // a coalition bite shows as a note; count it once per note
      // the board's notes live in g.log as { turn, text } (greatgame._note); a bite is counted once per note
      for (const n of (g.log || [])) {
        const key = `${n.turn}:${n.text}`;
        if (notesSeen.has(key)) continue;
        notesSeen.add(key);
        if (/grown past what the age will carry|combine against|coalition|common enemy|everybody else/i.test(n.text)) bites++;
      }
      void powBefore;
      const ruinedNow = g.lords.filter((l) => !alive(l)).length;
      if (ruinedNow && firstRuin == null) firstRuin = t;
      if (g.victor && victor == null) victor = t;
    }
    const live = g.lords.filter(alive);
    for (const l of live) { const a = (l.agenda && l.agenda.id) || '?'; (byAgenda[a] = byAgenda[a] || []).push(l.power | 0); }
    const lead = live.slice().sort((a, b) => (b.power | 0) - (a.power | 0))[0];
    if (lead) { const a = (lead.agenda && lead.agenda.id) || '?'; leaderAgenda[a] = (leaderAgenda[a] | 0) + 1; }
    if (over != null) firstOver.push(over);
    overBites.push(bites); turnsOver.push(tOver);
    if (firstRuin != null) ruinedAt.push(firstRuin);
    ruinedEnd.push(g.lords.filter((l) => !alive(l)).length);
    if (victor != null) { victorAt.push(victor); worldsWithVictor++; }
    coalitionBites += bites;
  }
  const agendaRows = Object.entries(byAgenda).map(([a, v]) => ({ agenda: a, houses: v.length, meanPower: +mean(v).toFixed(1), medianPower: median(v), ledWorlds: leaderAgenda[a] | 0 }))
    .sort((p, q) => q.meanPower - p.meanPower);
  report.eras[era] = {
    agendas: agendaRows,
    overreach: { worldsOver100: firstOver.length, firstOverTurnMedian: median(firstOver), turnsOverMean: +mean(turnsOver).toFixed(1), coalitionBitesTotal: coalitionBites },
    ruin: { worldsWithRuin: ruinedAt.length, firstRuinTurnMedian: median(ruinedAt), ruinedAtEndMean: +mean(ruinedEnd).toFixed(2), housesPerWorld: board(1, era).lords.length },
    victor: { worldsWithVictor, atTurnMedian: median(victorAt) },
    spreadTopOverMedian: [30, 60, 120, 180, TURNS - 1].filter((t) => t < TURNS).map((t) => ({ turn: t + 1, ratio: +(spread[t] / SEEDS).toFixed(2), top: +(topCurve[t] / SEEDS).toFixed(1), median: +(medCurve[t] / SEEDS).toFixed(1) })),
  };
}
writeFileSync('_out/greatgame-probe.json', JSON.stringify(report, null, 1));
for (const [era, r] of Object.entries(report.eras)) {
  console.log(`\nERA ${era} — ${report.seeds} worlds x ${report.turns} turns, ${r.ruin.housesPerWorld} houses each`);
  console.log('  agenda      houses  meanPow  medPow  led');
  for (const a of r.agendas) console.log(`  ${a.agenda.padEnd(10)} ${String(a.houses).padStart(6)} ${String(a.meanPower).padStart(8)} ${String(a.medianPower).padStart(7)} ${String(a.ledWorlds).padStart(4)}`);
  console.log(`  overreach: ${r.overreach.worldsOver100}/${report.seeds} worlds saw a house at 100+; first at turn ${r.overreach.firstOverTurnMedian} (median); ${r.overreach.turnsOverMean} turns over on average; ${r.overreach.coalitionBitesTotal} coalition bites in all`);
  console.log(`  ruin: ${r.ruin.worldsWithRuin}/${report.seeds} worlds ruined a house; first ruin at turn ${r.ruin.firstRuinTurnMedian} (median); ${r.ruin.ruinedAtEndMean} ruined per world at the end`);
  console.log(`  victor: ${r.victor.worldsWithVictor}/${report.seeds} worlds; at turn ${r.victor.atTurnMedian} (median)`);
  console.log('  spread (top / median power): ' + r.spreadTopOverMedian.map((s) => `t${s.turn} ${s.top}/${s.median}=${s.ratio}x`).join(' · '));
}
console.log('\nwritten _out/greatgame-probe.json');
