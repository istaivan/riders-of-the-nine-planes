// ============================================================================
// THE SET-UP — retainers who puff the cavalier's rank to smash them against
// too hard an opponent, the sentient mount that says so, and the rump-state.
//
// v7.80 (2026-09-19). Douglas, 2026-08-28, verbatim: "depending on the mount
// type, a sentient mount will tell the cavalier 'you're being set up!' if a
// retainer or more than one is secretly increasing the cavalier's rank to
// smash them against too hard an opponent later, and the mount will help the
// retainer gallop away or teleport away to where the portion of the
// cavalier's followers who are still loyal are gathered so the cavalier can
// form a rump-state and keep going, wire all that up." Nothing of it was in
// the source. This wires all that up.
//
// THE PLOT      forms among the retainers who have reason (a cold bond, a
//               hall vice — pride, envy, avarice — or a purse they have been
//               skimming into). While it ripens the plotters PUFF the
//               cavalier: word of deeds not done runs ahead of you, renown
//               reads higher than it is, halls warm for no reason. That is
//               the tell, and it feels like winning.
// THE WARNING   a SENTIENT mount (by type: tier and arcana, below) reads the
//               company and says so, once, at half-ripe: "You're being set
//               up." A high mount names a plotter.
// THE TRAP      at full ripeness a CHAMPION arrives to test the rank the
//               halls have heard of — weighted four rungs over yours. Take
//               the course and win and the plotters are exposed; lose and
//               they go over to the champion's house with the ground they
//               held. Or —
// THE WAY OUT   the mount's: a burst-gait or high mount GALLOPS, an aether
//               or umbra mount TELEPORTS, to where the loyal are gathered.
//               The plotters leave, the loyal stay, the holdings the plotters
//               held go with them, and the run goes on as a RUMP-STATE. The
//               ladder is not reset. That is the whole point.
//
// Pure. game.js owns the prompt (pendingSetup), the duel, the map and the log.
// ============================================================================

/** How many seasons from formed to sprung. */
export const RIPE_AT = 4;
/** The warning comes at this ripeness (if the mount can speak). */
export const WARN_AT = 2;
/** Odds a plot forms in a season when there are candidates. */
export const FORM_ODDS = 0.15;
/** How many rungs over the cavalier the champion is weighted. */
export const OVERWEIGHT = 4;

const PLOT_VICES = new Set(['pride', 'envy', 'avarice', 'lightfinger', 'gossip']);

function roll(rng) { return rng == null ? Math.random() : (typeof rng === 'function' ? rng() : rng); }

// ----------------------------------------------------------------------------
// SENTIENCE — by mount type
// ----------------------------------------------------------------------------
/**
 * What this mount can do for you. { speaks, names, mode: 'gallop'|'teleport'|null }
 *   speaks  tier >= 3, or any aether / umbra mount (they are all a little awake)
 *   names   tier >= 6: names a plotter outright
 *   mode    aether / umbra: teleport; burst gait or tier >= 4: gallop; else none
 */
export function sentience(mount) {
  if (!mount) return { speaks: false, names: false, mode: null };
  const tier = mount.tier | 0;
  const arc = mount.arcana || '';
  const awake = tier >= 3 || arc === 'aether' || arc === 'umbra';
  const mode = (arc === 'aether' || arc === 'umbra') ? 'teleport'
    : (mount.gait === 'burst' || tier >= 4) ? 'gallop' : null;
  return { speaks: awake, names: awake && tier >= 6, mode: awake ? mode : null };
}

// ----------------------------------------------------------------------------
// THE PLOT
// ----------------------------------------------------------------------------
/** Who has reason. */
export function plotters(company) {
  return (company || []).filter((c) => c && c.alive && !c.loyalSworn && (
    (c.bond | 0) <= 1 && ((c.hoarded | 0) >= 2 || (c.purse | 0) >= 6 || PLOT_VICES.has(c.vice) || (c.viceSpent | 0) >= 3)
    || (c.vice && PLOT_VICES.has(c.vice) && (c.viceSpent | 0) >= 2)
  ));
}

/**
 * Try to form a plot this season. Needs a rank worth puffing (retained or
 * better), at least two living retainers, and at least one with reason.
 * Returns the plot or null. Idempotent while one is open.
 */
export function formPlot(ascent, company, season, rng) {
  if (!ascent || ascent.plot) return null;
  const living = (company || []).filter((c) => c && c.alive);
  if ((ascent.rung | 0) < 1 || living.length < 2) return null;
  const cands = plotters(living);
  if (!cands.length) return null;
  if (roll(rng) > FORM_ODDS) return null;
  // one plotter, or two when the company is large and the reason is wide
  const n = (cands.length >= 2 && living.length >= 4 && roll(rng) < 0.5) ? 2 : 1;
  const who = cands.slice(0, n).map((c) => c.id || c.name);
  ascent.plot = { who, formed: season | 0, ripe: 0, puff: 0, warned: false, sprung: false };
  return ascent.plot;
}

/** One season of ripening. Returns { ripe, puff, tell } — tell is a log line or null. */
export function ripen(ascent, rng) {
  const p = ascent && ascent.plot;
  if (!p || p.sprung) return { ripe: 0, puff: 0, tell: null };
  p.ripe += 1;
  p.puff += 1;
  const tells = [
    'Word of a deed you did not do reaches the hall before you.',
    'A steward bows lower than your rank asks. Somebody has been talking you up.',
    'The clerks have your renown a rung higher than the roll does.',
    'A hall you have never treated with sends compliments.',
  ];
  return { ripe: p.ripe, puff: p.puff, tell: roll(rng) < 0.6 ? tells[(p.ripe - 1) % tells.length] : null };
}

/** The puff on the cavalier's renown while a plot is open. */
export function puffOf(ascent) {
  const p = ascent && ascent.plot;
  return p && !p.sprung ? (p.puff | 0) * 8 : 0;
}

/**
 * The mount's warning, once, at WARN_AT — or null. `company` is used to name
 * a plotter when the mount is high enough.
 */
export function warning(ascent, mount, company, callHer) {
  const p = ascent && ascent.plot;
  if (!p || p.sprung || p.warned || p.ripe < WARN_AT) return null;
  const s = sentience(mount);
  if (!s.speaks) return null;
  p.warned = true;
  const her = callHer ? callHer(mount) : ((mount && mount.name) || 'your mount');
  let says = `${her} turns her head and says, quite clearly: "You're being set up."`;
  if (s.names) {
    const c = (company || []).find((x) => x && p.who.indexOf(x.id || x.name) >= 0);
    if (c) says += ` "${c.name}. Watch ${c.name}."`;
  } else if (p.who.length > 1) {
    says += ' "More than one of them."';
  }
  return { says, mode: s.mode };
}

/** Whether the trap springs this season. */
export function ripeNow(ascent) {
  const p = ascent && ascent.plot;
  return !!(p && !p.sprung && p.ripe >= RIPE_AT);
}

/**
 * THE TRAP. Builds the champion and the scene. `rider` is { rung, renown }.
 * Returns { foe, plotters, loyal, escape } — escape is the mount's mode or null.
 */
export function spring(ascent, company, mount, rider, houseName) {
  const p = ascent && ascent.plot;
  if (!p) return null;
  p.sprung = true;
  const living = (company || []).filter((c) => c && c.alive);
  const plot = living.filter((c) => p.who.indexOf(c.id || c.name) >= 0);
  const loyal = living.filter((c) => p.who.indexOf(c.id || c.name) < 0);
  const rung = (rider && rider.rung | 0) + OVERWEIGHT;
  const foe = {
    id: `champion:${p.formed}`, kind: 'rival', name: `the Champion of ${houseName || 'the Halls'}`,
    glyph: '♞', color: '#ff7ad9', rung, renown: ((rider && rider.renown) | 0) + 40,
    grudge: 1, impressed: 0, house: (p.formed | 0) % 5, champion: true, met: true,
  };
  return { foe, plotters: plot, loyal, escape: sentience(mount).mode, plot: p };
}

/**
 * THE RUMP. The plotters leave; the loyal stay; the ground the plotters held
 * goes with them. Mutates ascent and returns what was lost.
 *   party   the live party array (mutated: plotters removed)
 */
export function formRump(ascent, party, scene, season) {
  const p = ascent.plot;
  const plotIds = new Set(scene.plotters.map((c) => c.id || c.name));
  const gone = [];
  for (let i = (party || []).length - 1; i >= 0; i--) {
    const c = party[i];
    if (c && plotIds.has(c.id || c.name)) { gone.push(c); party.splice(i, 1); }
  }
  const holdings = ascent.holdings || [];
  const total = holdings.length;
  const share = total ? Math.min(total - (total > 1 ? 1 : 0), Math.max(0, Math.round(total * gone.length / Math.max(1, gone.length + scene.loyal.length)))) : 0;
  const lost = holdings.splice(holdings.length - share, share);
  ascent.rump = {
    since: season | 0, lost: lost.map((h) => (h && (h.name || h.id)) || String(h)),
    loyal: scene.loyal.length, plotters: gone.map((c) => c.name),
    by: scene.escape || 'foot',
  };
  ascent.plot = null;
  for (const c of scene.loyal) c.loyalSworn = true;
  return { gone, lost, share };
}

/** The plotters exposed after a carried course: they leave in disgrace, no ground goes. */
export function expose(ascent, party, scene) {
  const plotIds = new Set(scene.plotters.map((c) => c.id || c.name));
  const gone = [];
  for (let i = (party || []).length - 1; i >= 0; i--) {
    const c = party[i];
    if (c && plotIds.has(c.id || c.name)) { gone.push(c); party.splice(i, 1); }
  }
  ascent.exposed = (ascent.exposed | 0) + gone.length;
  ascent.plot = null;
  for (const c of scene.loyal) c.loyalSworn = true;
  return gone;
}

/** The strip line while a rump-state stands. */
export function rumpLine(ascent) {
  const r = ascent && ascent.rump;
  if (!r) return null;
  return `rump-state · ${r.loyal} loyal · ${r.plotters.length} gone over · ${r.lost.length} parcel${r.lost.length === 1 ? '' : 's'} lost`;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const s1 = sentience({ tier: 0, arcana: 'verdure', gait: 'even' });
  if (s1.speaks || s1.mode) problems.push('a tier-0 courser should not speak');
  const s2 = sentience({ tier: 7, arcana: 'aether', gait: 'burst' });
  if (!s2.speaks || !s2.names || s2.mode !== 'teleport') problems.push('a high aether mount should name and teleport');
  const s3 = sentience({ tier: 4, arcana: 'ember', gait: 'even' });
  if (!s3.speaks || s3.mode !== 'gallop') problems.push('a tier-4 mount should gallop');

  const a = { rung: 2, holdings: [{ id: 'h1' }, { id: 'h2' }, { id: 'h3' }] };
  const party = [
    { id: 'a', name: 'Aud', alive: true, bond: 3 },
    { id: 'b', name: 'Bel', alive: true, bond: 0, vice: 'avarice', viceSpent: 3, purse: 9 },
    { id: 'c', name: 'Cob', alive: true, bond: 2 },
  ];
  if (formPlot(a, party, 1, () => 0.9)) problems.push('a plot formed against the odds');
  const p = formPlot(a, party, 1, () => 0.0);
  if (!p || p.who[0] !== 'b') problems.push('the avaricious retainer should plot');
  if (formPlot(a, party, 2, () => 0.0) !== null) problems.push('a second plot formed while one was open');
  ripen(a, () => 0.9);
  if (warning(a, { tier: 7, arcana: 'aether' }, party, null)) problems.push('warned before half-ripe');
  ripen(a, () => 0.9);
  if (puffOf(a) !== 16) problems.push('puff should be 16 after two seasons');
  const w = warning(a, { tier: 7, arcana: 'aether' }, party, (m) => 'the Mare');
  if (!w || !/set up/.test(w.says) || !/Bel/.test(w.says) || w.mode !== 'teleport') problems.push('the high mount should warn and name');
  if (warning(a, { tier: 7, arcana: 'aether' }, party, null)) problems.push('warned twice');
  ripen(a); ripen(a);
  if (!ripeNow(a)) problems.push('should be ripe at 4');
  const scene = spring(a, party, { tier: 7, arcana: 'aether' }, { rung: 2, renown: 30 }, 'House X');
  if (!scene || scene.foe.rung !== 6 || scene.plotters.length !== 1 || scene.loyal.length !== 2 || scene.escape !== 'teleport') problems.push('spring shape');
  const out = formRump(a, party, scene, 5);
  if (out.gone.length !== 1 || party.length !== 2 || a.holdings.length !== 2 || !a.rump || a.plot) problems.push('rump did not form as expected');
  if (!/rump-state/.test(rumpLine(a))) problems.push('rumpLine');
  // a loyal sworn retainer never plots afterwards
  if (plotters(party).length) problems.push('a sworn retainer plotted');
  // expose leaves the ground
  const b = { rung: 1, holdings: [{ id: 'h1' }] };
  const party2 = [{ id: 'x', name: 'X', alive: true, bond: 0, vice: 'pride', viceSpent: 2 }, { id: 'y', name: 'Y', alive: true, bond: 4 }];
  formPlot(b, party2, 1, () => 0.0);
  const sc2 = spring(b, party2, null, { rung: 1, renown: 10 }, null);
  if (sc2.escape !== null) problems.push('no mount, no escape');
  const gone = expose(b, party2, sc2);
  if (gone.length !== 1 || b.holdings.length !== 1 || b.exposed !== 1) problems.push('expose');
  return problems;
}
