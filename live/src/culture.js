// ============================================================================
// THE CUSTOMS OF THE NINE PLANES — v11.45, the feudal-culture pass.
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// The houses of the Great Game fought, married, burned and plotted, and none
// of it was ever LAWFUL or UNLAWFUL: a war was power against power, a town
// burned by wildfire cost its burner one house's favour, an agent's knife was
// the same knife declared or not, and the Seat was a chair with nothing to
// give away. A realm of houses that old has customs, and the customs are what
// make one war honourable and the next a scandal.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// Ten customs, each one rule for every house on the board, the player's
// house included (pass the player's lord like any other):
//
//   1. THE BLOODWRIT     a house war declared before the Assize, with a term.
//                        A war without one costs the striker standing.
//   2. THE ARBITER       the Surveyor's Arbiter witnesses every transfer of
//                        ground and marks the crooked ones (taken in a war
//                        nobody declared).
//   3. THE HIGH BENCH    the five heaviest houses hear each crooked transfer.
//                        A censure costs the taker a weregild; on the board's
//                        own lattice the ground goes back.
//   4. THE STATIONS      what each rank may ride, wear and carry. Riding above
//                        your station is a taste, never a gate: the halls
//                        notice, a little, each season.
//   5. THE OLD ACCORD    burning a town with its folk in it unites the board
//                        against the burner, whoever the burner is.
//   6. THE QUIET WAR     a feud fought by agents alone, declared like a
//                        Bloodwrit; a knife sent without one is a breach.
//   7. WARDEN-IN-ABSENCE whoever holds the Seat appoints a favourite to
//                        steward for it, at a stipend.
//   8. SHARES IN THE WAYS ten shares in the roads and trains, allotted by the
//                        Seat, paying a dividend each season — the same
//                        function prices the Exchequer row and pays the purse.
//   9. THE HOUSEHOLD GUARD the Seat's own riders, who enforce the Accord; the
//                        heavier the Seat, the harder they bite.
//  10. ROYAL MATCHES     a marriage into the reigning house is a royal match:
//                        the Seat favours its in-laws for wardenship and
//                        shares. It never lifts anyone to the throne
//                        (marriage.CEILING stands).
//
// Names and mechanics are this game's own. The idea of a realm whose great
// houses live under formal customs of feud, witness and precedence is old and
// common; nothing here is anybody's text.
//
// PURE. No game object, no board rng: every draw is a hash of its inputs, so
// a seeded harness that never attaches customs runs exactly as before, and a
// board that does attach them is deterministic in its own seed.
// ============================================================================

// ── tuning, each named once ────────────────────────────────────────────────
export const BLOOD_TERM = 12;        // board turns a Bloodwrit stands
export const QUIET_TERM = 16;        // board turns a Quiet War stands
export const WRIT_FEE = 20;          // coin the player pays the Assize to file
export const UNDECLARED_COST = 3;    // power a house pays for a war nobody declared
export const WEREGILD = 6;           // power a censured taker pays its victim
export const WEREGILD_COIN = 30;     // coin besides, to a victim whose ground the lattice cannot hand back (the player's planes)
export const KNIFE_COST = 1;         // power a house pays for a hostile errand with no Quiet War declared
export const BENCH_SIZE = 5;         // the heaviest houses sit
export const QUIET_EDGE = 10;        // mission odds an agent gains under a declared Quiet War
export const HOSTILE_ERRANDS = new Set(['remove', 'sabotage', 'wreck']);
export const ACCORD_BASE = 4;        // the guard's bite with nobody on the Seat
export const ACCORD_SOUR = 2;        // favour every other house withdraws from a burner
export const WARDEN_TERM = 12;       // board turns a warden serves before the Seat chooses again
export const WARDEN_STIPEND = 6;     // coin (or chest) a warden draws a season
export const WAYS_SHARES = 10;       // the shares in the Ways
export const WAYS_PER_SHARE = 3;     // coin a share pays a season, before the roads
export const DOCKET_KEEP = 40;       // the Arbiter's register keeps this many entries
export const BREACH_KEEP = 40;

// ── ONE SCALE FOR EVERY HOUSE ───────────────────────────────────────────────
// A flat price is felt by a house of 40 and is nothing to a house of 1,400
// (measured: sixty seeded board turns put the bench at 1,100–1,400, while
// Douglas's own v11.37 run stood at 47 and under). Each cost is the flat base
// or a share of the PAYER'S power, whichever is more — the same function for
// the rider's house and every board house.
export const UNDECLARED_SHARE = 0.06;
export const WEREGILD_SHARE = 0.08;   // of the censured taker's power
export const ACCORD_SHARE = 0.10;     // of the breaker's power
export const KNIFE_SHARE = 0.02;
export function scaled(base, share, power) { return Math.max(base, Math.round(Math.max(0, power | 0) * share)); }
export const undeclaredCost = (power) => scaled(UNDECLARED_COST, UNDECLARED_SHARE, power);
export const weregildOf = (power) => scaled(WEREGILD, WEREGILD_SHARE, power);
export const knifeCost = (power) => scaled(KNIFE_COST, KNIFE_SHARE, power);
export const accordBite = (guardStrength, power) => scaled(guardStrength | 0, ACCORD_SHARE, power);

// ── the hash every draw comes from ─────────────────────────────────────────
export function hashOf(str) {
  let h = 2166136261 >>> 0;
  for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
const unit = (str) => hashOf(str) / 4294967296;

export function emptyCulture() {
  return { v: 1, seq: 0, writs: [], docket: [], breaches: [], rulings: [], warden: null, shares: {}, royal: null, notes: [] };
}

const idOf = (l) => (l && (l.id != null ? String(l.id) : l.name)) || '';
const nameOf = (l) => (l && (l.isPlayer ? 'your house' : l.name)) || 'a house';
const note = (c, text, touchesPlayer) => {
  c.notes.push({ text, you: !!touchesPlayer });
  if (c.notes.length > 24) c.notes.shift();
};

// ---------------------------------------------------------------------------
// 1 + 6. WRITS — the Bloodwrit and the Quiet War
// ---------------------------------------------------------------------------

/** The open writ between two houses, either way round; `kind` narrows it. */
export function writBetween(c, a, b, kind) {
  if (!c) return null;
  const x = String(a), y = String(b);
  return c.writs.find((w) => !w.closed && (!kind || w.kind === kind)
    && ((w.by === x && w.against === y) || (w.by === y && w.against === x))) || null;
}

/** File a writ. Returns the writ, or null when one of that kind already stands. */
export function fileWrit(c, by, against, kind, turn) {
  if (!c || !by || !against || by === against) return null;
  const k = kind === 'quiet' ? 'quiet' : 'blood';
  if (writBetween(c, idOf(by), idOf(against), k)) return null;
  const w = {
    id: `w${++c.seq}`, kind: k, by: idOf(by), byName: nameOf(by), against: idOf(against), againstName: nameOf(against),
    filed: turn | 0, ends: (turn | 0) + (k === 'quiet' ? QUIET_TERM : BLOOD_TERM), taken: 0, closed: null,
  };
  c.writs.push(w);
  note(c, `${w.byName} files ${k === 'quiet' ? 'a Quiet War' : 'a Bloodwrit'} against ${w.againstName} before the Assize; it stands ${w.ends - w.filed} turns.`,
    !!(by.isPlayer || against.isPlayer));
  return w;
}

/**
 * Does this house file before it strikes? A house's honour, read off its
 * agenda and its record: a war house files a little over half the time, a
 * raider less, everybody else nearly always; a house already in breach this
 * age files less. The player's house is never filed for — the player files.
 */
export function honourOf(c, lord, turn) {
  if (!lord || lord.isPlayer) return 0;
  const agenda = (lord.agenda && (lord.agenda.id || lord.agenda)) || '';
  let h = agenda === 'war' ? 0.55 : agenda === 'Raider' ? 0.4 : 0.8;
  const recent = (c ? c.breaches : []).filter((b) => b.by === idOf(lord) && (turn | 0) - (b.turn | 0) <= 24).length;
  return Math.max(0.1, h - recent * 0.15);
}

function breach(c, kind, by, against, turn, extra) {
  const b = Object.assign({ kind, by: idOf(by), byName: nameOf(by), against: idOf(against), againstName: nameOf(against), turn: turn | 0 }, extra || {});
  c.breaches.push(b);
  if (c.breaches.length > BREACH_KEEP) c.breaches.shift();
  return b;
}

/**
 * A house moves against another. Returns { lawful, how, writ, cost }:
 * under a standing Bloodwrit it is lawful; a house of honour files first and
 * is lawful; otherwise the war is undeclared and the striker pays
 * UNDECLARED_COST of its power, now. The war still happens either way —
 * the custom prices it, it does not forbid it.
 */
export function goToWar(c, attacker, defender, turn) {
  if (!c || !attacker || !defender) return { lawful: true, how: 'no customs', writ: null, cost: 0 };
  let writ = writBetween(c, idOf(attacker), idOf(defender), 'blood');
  if (writ) return { lawful: true, how: 'writ', writ, cost: 0 };
  if (unit(`file:${idOf(attacker)}:${idOf(defender)}:${turn | 0}`) < honourOf(c, attacker, turn)) {
    writ = fileWrit(c, attacker, defender, 'blood', turn);
    return { lawful: true, how: 'filed', writ, cost: 0 };
  }
  const cost = undeclaredCost(attacker.power);
  attacker.power = Math.max(1, (attacker.power | 0) - cost);
  breach(c, 'undeclared', attacker, defender, turn);
  note(c, `${nameOf(attacker)} moves against ${nameOf(defender)} with no writ filed. The Assize enters it as an undeclared war.`,
    !!(attacker.isPlayer || defender.isPlayer));
  return { lawful: false, how: 'undeclared', writ: null, cost };
}

/**
 * The Quiet War's rule for one agent's errand, the same for every sender.
 * Soft missions are always lawful. A hostile one (remove, sabotage, wreck)
 * under a declared Quiet War is lawful and its agent knows the ground
 * (QUIET_EDGE); without one it is a breach the sender answers for.
 */
export function quietErrand(c, sender, target, kind, turn) {
  if (!HOSTILE_ERRANDS.has(kind)) return { lawful: true, edge: 0, breach: false };
  if (!c || !sender || !target) return { lawful: true, edge: 0, breach: false };
  if (writBetween(c, idOf(sender), idOf(target), 'quiet')) return { lawful: true, edge: QUIET_EDGE, breach: false };
  breach(c, 'knife', sender, target, turn, { errand: kind });
  const cost = knifeCost(sender.power);
  sender.power = Math.max(1, (sender.power | 0) - cost);
  return { lawful: false, edge: 0, breach: true, cost };
}

/** Close writs whose term has run or whose quarry holds nothing. Returns the closed. */
export function tickWrits(c, lords, turn) {
  if (!c) return [];
  const byId = new Map((lords || []).map((l) => [idOf(l), l]));
  const closed = [];
  for (const w of c.writs) {
    if (w.closed) continue;
    const quarry = byId.get(w.against);
    const ruined = !quarry || quarry.ruined || (quarry.holdings && quarry.holdings.size === 0 && !quarry.isPlayer);
    if (ruined) w.closed = 'submission';
    else if ((turn | 0) >= w.ends) w.closed = 'term';
    if (!w.closed) continue;
    w.closedAt = turn | 0;
    closed.push(w);
    note(c, w.closed === 'submission'
      ? `The ${w.kind === 'quiet' ? 'Quiet War' : 'Bloodwrit'} of ${w.byName} against ${w.againstName} ends: ${w.againstName} holds nothing more to fight for.`
      : `The ${w.kind === 'quiet' ? 'Quiet War' : 'Bloodwrit'} of ${w.byName} against ${w.againstName} runs out its term${w.taken ? `, ${w.taken} parcel${w.taken === 1 ? '' : 's'} taken under it` : ''}.`,
    w.by === 'you' || w.against === 'you');
  }
  // the register keeps the last dozen closed writs, every open one
  const open = c.writs.filter((w) => !w.closed);
  const done = c.writs.filter((w) => w.closed).slice(-12);
  c.writs = done.concat(open);
  return closed;
}

// ---------------------------------------------------------------------------
// 2. THE SURVEYOR'S ARBITER
// ---------------------------------------------------------------------------

/**
 * Witness one transfer of ground. `how` is the road it came by:
 * 'writ' (under a Bloodwrit), 'field' (carried in the Lists or a course, in
 * front of witnesses), 'claim' (a settled claim, the Surveyor's own), 'dowry',
 * 'coalition', or 'undeclared'. Only 'undeclared' is crooked.
 */
export function witness(c, t) {
  if (!c || !t) return null;
  const e = {
    id: `d${++c.seq}`, from: String(t.from || ''), fromName: t.fromName || 'a house', to: String(t.to || ''), toName: t.toName || 'a house',
    parcel: t.parcel == null ? '' : String(t.parcel), place: t.place || String(t.parcel || ''), turn: t.turn | 0,
    how: t.how || 'claim', crooked: t.how === 'undeclared', heard: t.how !== 'undeclared', verdict: null,
  };
  c.docket.push(e);
  if (c.docket.length > DOCKET_KEEP) c.docket.shift();
  if (e.how === 'writ') {
    const w = writBetween(c, e.to, e.from, 'blood');
    if (w) w.taken = (w.taken | 0) + 1;
  }
  return e;
}

/** How a war's transfer reads to the Arbiter, from goToWar's answer. */
export function howOfWar(law) { return law && law.lawful ? 'writ' : 'undeclared'; }

// ---------------------------------------------------------------------------
// 3. THE HIGH BENCH
// ---------------------------------------------------------------------------

/** The five heaviest houses with ground, the player's house among them on merit. */
export function benchOf(lords) {
  return (lords || []).filter((l) => l && !l.beaten && !l.ruined && (l.isPlayer || (l.holdings && l.holdings.size)))
    .slice().sort((a, b) => ((b.power | 0) - (a.power | 0)) || idOf(a).localeCompare(idOf(b))).slice(0, BENCH_SIZE);
}

/**
 * One member's vote on one crooked transfer. The rule, for every member:
 * the taker acquits itself; the victim censures; kin of the taker acquits;
 * a member with its own undeclared war in the last 12 turns will not cast
 * the first stone and acquits; everybody else censures.
 */
export function voteOf(c, member, entry, relate) {
  const m = idOf(member);
  if (m === entry.to) return 'acquit';
  if (m === entry.from) return 'censure';
  if (typeof relate === 'function' && relate(member, entry.to) === 'kin') return 'acquit';
  const glass = (c.breaches || []).some((b) => b.by === m && b.kind === 'undeclared' && Math.abs((entry.turn | 0) - (b.turn | 0)) <= 12);
  return glass ? 'acquit' : 'censure';
}

/**
 * Hear every crooked transfer not yet heard. A majority censures; an even
 * split goes the way the reigning house voted, and with nobody reigning the
 * taker is acquitted. Returns the rulings; the CALLER applies the remedy,
 * because only the board can move its own ground.
 */
export function hearCases(c, lords, turn, relate, reignHouseId) {
  if (!c) return [];
  const bench = benchOf(lords);
  const out = [];
  for (const e of c.docket) {
    if (e.heard) continue;
    e.heard = true;
    const votes = bench.map((m) => ({ id: idOf(m), name: nameOf(m), you: !!m.isPlayer, vote: voteOf(c, m, e, relate) }));
    const yes = votes.filter((v) => v.vote === 'censure').length;
    const no = votes.length - yes;
    let censured = yes > no;
    if (yes === no && yes > 0) {
      const seat = votes.find((v) => v.id === String(reignHouseId));
      censured = !!(seat && seat.vote === 'censure');
    }
    e.verdict = censured ? 'censured' : 'acquitted';
    const takerLord = (lords || []).find((l) => idOf(l) === e.to);
    const gild = weregildOf(takerLord ? takerLord.power : 0);
    const r = { entry: e, censured, votes, weregild: censured ? gild : 0, turn: turn | 0 };
    c.rulings.push({ id: e.id, place: e.place, from: e.fromName, to: e.toName, censured, yes, no, turn: turn | 0,
      you: votes.some((v) => v.you) || e.to === 'you' || e.from === 'you' });
    if (c.rulings.length > 24) c.rulings.shift();
    note(c, censured
      ? `The High Bench censures ${e.toName} for ${e.place}, taken from ${e.fromName} in an undeclared war (${yes} to ${no}). A weregild of ${gild} is owed.`
      : `The High Bench acquits ${e.toName} over ${e.place} (${yes} to ${no}). The taking stands.`,
    e.to === 'you' || e.from === 'you' || votes.some((v) => v.you));
    out.push(r);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 4. THE STATIONS
// ---------------------------------------------------------------------------

// By ascent rung (ascent.js RUNG): what a house of that standing may ride,
// wear and carry. Mount tier 0..9 is data.js's own scale.
export const STATIONS = [
  { rung: 0, name: 'a cavalier',      mountTier: 3, dress: 'russet and undyed wool', arms: 'a plain shield and an ash lance' },
  { rung: 1, name: 'an esquire',      mountTier: 4, dress: 'one livery colour, no fur', arms: 'a shield with a single charge' },
  { rung: 2, name: 'a baron',         mountTier: 5, dress: 'two colours and a fur trim', arms: 'a banner of the arms, a lance pennon' },
  { rung: 3, name: 'a viscount',      mountTier: 6, dress: 'velvet, the house colours quartered', arms: 'a standard and a household herald' },
  { rung: 4, name: 'a lord of the Assize', mountTier: 8, dress: 'cloth of the bench, ermine at the collar', arms: 'a war banner and a sworn guard' },
  { rung: 5, name: 'the Emperor',     mountTier: 9, dress: 'whatever the Emperor wears is correct', arms: 'the seal, and every banner that answers it' },
];

export function stationOf(rung) {
  const r = Math.max(0, Math.min(STATIONS.length - 1, rung | 0));
  return STATIONS[r];
}

/** How many tiers above station a mount is: 0 when it suits the rank. */
export function aboveStation(rung, mountTier) {
  return Math.max(0, (mountTier | 0) - stationOf(rung).mountTier);
}

// ---------------------------------------------------------------------------
// 5 + 9. THE OLD ACCORD, AND THE GUARD THAT KEEPS IT
// ---------------------------------------------------------------------------

/** The Seat's household guard: how hard it bites, by the reigning house's power. */
export function guardOf(reignLord) {
  if (!reignLord) return { strength: ACCORD_BASE, line: 'With the Seat empty, the Assize itself musters against an Accord-breaker.' };
  const strength = Math.min(12, ACCORD_BASE + Math.floor(Math.max(0, reignLord.power | 0) / 20));
  return { strength, line: `${reignLord.isPlayer ? 'Your' : reignLord.name + "'s"} household guard rides for the Accord at ${strength}.` };
}

/**
 * A town burned with its folk in it. The breaker — any house — loses the
 * guard's bite in power, and every other house withdraws ACCORD_SOUR of the
 * favour it bore. Returns { bite, sour, line } for the caller to say aloud.
 * A town already empty breaks nothing.
 */
export function breakAccord(c, breaker, town, souls, turn, reignLord, lords) {
  if (!c || !breaker || !(souls > 0)) return null;
  const guard = guardOf(reignLord && reignLord !== breaker ? reignLord : null);
  const bite = accordBite(guard.strength, breaker.power);
  breaker.power = Math.max(1, (breaker.power | 0) - bite);
  for (const l of lords || []) {
    if (!l || l === breaker || l.isPlayer) continue;
    // `favour` on a board lord is its regard for the PLAYER; only a player
    // breaker moves it. A board breaker's punishment is the guard's bite and
    // its name in the Accord's register, which the High Bench reads.
    if (breaker.isPlayer) l.favour = (l.favour | 0) - ACCORD_SOUR;
  }
  breach(c, 'accord', breaker, { id: 'town', name: town || 'a town' }, turn, { souls: souls | 0 });
  const line = `${nameOf(breaker) === 'your house' ? 'Your house' : nameOf(breaker)} has burned ${town || 'a town'} with its folk in it. `
    + `The Old Accord is broken; ${guard.line.replace(/\.$/, '')}, and every hall remembers.`;
  note(c, line, !!breaker.isPlayer);
  return { bite, sour: breaker.isPlayer ? ACCORD_SOUR : 0, line };
}

// ---------------------------------------------------------------------------
// 7 + 10. WARDEN-IN-ABSENCE, AND THE ROYAL MATCH
// ---------------------------------------------------------------------------

/**
 * The reigning house names a warden among the other houses with ground.
 * The rule: in-laws by a royal match first; then, for a board Emperor, the
 * heaviest house it is kin to, else the heaviest that is not under a writ
 * with it; a player Emperor names the house that bears it the most favour.
 * Serves WARDEN_TERM turns, then the Seat chooses again (perhaps the same).
 * `you` is the rider's house when it is not (yet) seated among `lords`.
 */
export function appointWarden(c, reignLord, lords, turn, relate, you) {
  if (!c) return null;
  if (!reignLord) { if (c.warden) { note(c, 'With the Seat empty, no warden stewards for it.', c.warden.id === 'you'); c.warden = null; } return null; }
  if (c.warden && c.warden.by === idOf(reignLord) && (turn | 0) < (c.warden.until | 0)) return null;
  const all = you && !(lords || []).includes(you) ? (lords || []).concat([you]) : (lords || []);
  const pool = all.filter((l) => l && l !== reignLord && !l.beaten && !l.ruined && (l.isPlayer || (l.holdings && l.holdings.size)));
  if (!pool.length) return null;
  let pick = null;
  if (c.royal && c.royal.houseId === idOf(reignLord)) pick = pool.find((l) => l.isPlayer) || null;
  if (!pick && reignLord.isPlayer) {
    pick = pool.slice().sort((a, b) => ((b.favour | 0) - (a.favour | 0)) || ((b.power | 0) - (a.power | 0)))[0];
  }
  if (!pick) {
    const byWeight = pool.slice().sort((a, b) => ((b.power | 0) - (a.power | 0)) || idOf(a).localeCompare(idOf(b)));
    pick = (typeof relate === 'function' && byWeight.find((l) => relate(reignLord, l) === 'kin'))
      || byWeight.find((l) => !writBetween(c, idOf(reignLord), idOf(l))) || byWeight[0];
  }
  const was = c.warden && c.warden.id;
  c.warden = { id: idOf(pick), name: nameOf(pick), by: idOf(reignLord), byName: nameOf(reignLord), since: turn | 0, until: (turn | 0) + WARDEN_TERM };
  if (was !== c.warden.id) {
    note(c, `${reignLord.isPlayer ? 'You name' : nameOf(reignLord) + ' names'} ${pick.isPlayer ? 'you' : nameOf(pick)} Warden-in-Absence, to steward for the Seat at ${WARDEN_STIPEND} a season.`,
      !!(pick.isPlayer || reignLord.isPlayer));
  }
  return c.warden;
}

/** A marriage into the reigning house. Recorded; it never touches the throne. */
export function royalMatch(c, houseId, houseName, turn) {
  if (!c) return null;
  c.royal = { houseId: String(houseId), houseName: houseName || 'the imperial house', turn: turn | 0 };
  note(c, `A royal match: your house is joined to ${c.royal.houseName}, which holds the Seat. It is not a road to the Seat; it is a seat at its table.`, true);
  return c.royal;
}

// ---------------------------------------------------------------------------
// 8. SHARES IN THE WAYS
// ---------------------------------------------------------------------------

/**
 * Allot the ten shares at the Seat's pleasure: the reigning house four, its
 * warden two, a royal in-law one more, and one each to the rest of the High
 * Bench in order of weight until the ten are gone. With nobody reigning the
 * shares are held in escrow by the Assize and pay nobody.
 */
export function allotShares(c, reignLord, lords) {
  if (!c) return {};
  const s = {};
  if (!reignLord) { c.shares = s; return s; }
  let left = WAYS_SHARES;
  const give = (id, n) => { const k = String(id); const g = Math.min(n, left); if (g > 0) { s[k] = (s[k] | 0) + g; left -= g; } };
  give(idOf(reignLord), 4);
  if (c.warden && c.warden.by === idOf(reignLord)) give(c.warden.id, 2);
  if (c.royal && c.royal.houseId === idOf(reignLord)) give('you', 1);
  for (const m of benchOf(lords)) { if (left <= 0) break; if (m !== reignLord) give(idOf(m), 1); }
  c.shares = s;
  return s;
}

/** What one house's shares pay a season. `roads` is the count of the board's roads. */
export function dividendOf(c, id, roads) {
  const n = (c && c.shares && c.shares[String(id)]) | 0;
  if (!n) return 0;
  return n * (WAYS_PER_SHARE + Math.min(6, Math.floor(Math.max(0, roads | 0) / 4)));
}

/** The warden's stipend to one house this season (0 unless it is the warden). */
export function stipendOf(c, id) {
  return (c && c.warden && c.warden.id === String(id)) ? WARDEN_STIPEND : 0;
}

/** The Exchequer row for the shares and the stipend: the same functions the season pays with. */
export function waysIncomeRow(c, id, roads) {
  const d = dividendOf(c, id, roads), st = stipendOf(c, id);
  if (!(d + st > 0)) return null;
  const n = (c.shares && c.shares[String(id)]) | 0;
  const lines = [];
  if (d) lines.push(`${n} share${n === 1 ? '' : 's'} in the Ways: ${d} a season.`);
  if (st) lines.push(`Warden-in-Absence for ${c.warden.byName}: ${st} a season.`);
  return {
    kind: 'ways_income', id: 'ways', name: 'The Seat — shares and stipend',
    gross: d + st, wages: 0, remit: d + st, kept: 0, strongbox: 0, tenureWord: 'at the Seat\'s pleasure', lines,
  };
}

// ---------------------------------------------------------------------------
// THE PAGE — every section, as plain lines, so a harness reads what is drawn
// ---------------------------------------------------------------------------

export function customsPage(c, ctx = {}) {
  const S = [];
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);   // 'your house against …' opens a sentence
  const add = (head, rows) => S.push({ head, rows: rows.length ? rows.map(cap) : ['Nothing entered.'] });
  const open = (c && c.writs ? c.writs : []).filter((w) => !w.closed);
  add('THE BLOODWRIT AND THE QUIET WAR', open.map((w) => `${w.byName} against ${w.againstName}: ${w.kind === 'quiet' ? 'a Quiet War' : 'a Bloodwrit'}, filed turn ${w.filed}, stands to turn ${w.ends}${w.taken ? `; ${w.taken} taken` : ''}.`)
    .concat(ctx.target ? [`B files a Bloodwrit, Q a Quiet War, against ${ctx.target} (${WRIT_FEE} coin to the Assize).`] : []));
  add('THE HIGH BENCH', (ctx.bench || []).map((m, i) => `${i + 1}. ${m.isPlayer ? 'Your house' : m.name} — power ${m.power | 0}`)
    .concat((c && c.rulings ? c.rulings : []).slice(-4).reverse().map((r) => `${r.censured ? 'Censured' : 'Acquitted'}: ${r.to} over ${r.place}, from ${r.from} (${r.yes} to ${r.no}).`)));
  if (ctx.landsraad && ctx.landsraad.length) add('THE LANDSRAAD IN SESSION', ctx.landsraad);   // V1197_THE_BENCH — rows from the game: the house's standing, the next sitting
  add("THE SURVEYOR'S ARBITER", (c && c.docket ? c.docket : []).slice(-6).reverse().map((e) => `${e.place}: ${e.fromName} to ${e.toName}, ${e.how === 'undeclared' ? 'in an undeclared war' : e.how === 'writ' ? 'under a Bloodwrit' : e.how === 'field' ? 'carried in front of witnesses' : e.how === 'claim' ? 'by settled claim' : e.how}${e.verdict ? ` — ${e.verdict}` : ''}.`));
  const st = stationOf(ctx.rung | 0);
  const over = aboveStation(ctx.rung | 0, ctx.mountTier | 0);
  add('THE STATIONS', [
    `You stand as ${st.name}: a mount to tier ${st.mountTier}, ${st.dress}, ${st.arms}.`,
    over ? `Your mount is ${over} tier${over === 1 ? '' : 's'} above your station. The halls notice, a little, each season.` : 'Your mount suits your station.',
  ]);
  const accord = (c && c.breaches ? c.breaches : []).filter((b) => b.kind === 'accord').slice(-4).reverse();
  add('THE OLD ACCORD', [ctx.guardLine || guardOf(null).line].concat(accord.map((b) => `${b.byName} burned ${b.againstName} with ${b.souls} souls in it, turn ${b.turn}.`)));
  const w = c && c.warden;
  add('WARDEN-IN-ABSENCE', [w ? `${w.id === 'you' ? 'You steward' : w.name + ' stewards'} for ${w.byName}, to turn ${w.until}, at ${WARDEN_STIPEND} a season.` : 'No warden: the Seat is empty or has named nobody.']);
  const shares = Object.entries((c && c.shares) || {}).sort((a, b) => b[1] - a[1]);
  add('SHARES IN THE WAYS', shares.map(([id, n]) => `${id === 'you' ? 'Your house' : ((ctx.nameOf && ctx.nameOf(id)) || id)}: ${n} share${n === 1 ? '' : 's'}${id === 'you' ? `, ${dividendOf(c, id, ctx.roads)} a season` : ''}.`));
  add('ROYAL MATCHES', [c && c.royal ? `Your house is joined by marriage to ${c.royal.houseName} (turn ${c.royal.turn}). The Seat favours its in-laws; the throne is still won, never wed.` : 'No royal match. A marriage into the reigning house would be one.']);
  const knives = (c && c.breaches ? c.breaches : []).filter((b) => b.kind === 'undeclared' || b.kind === 'knife').slice(-4).reverse();
  add('BREACHES OF CUSTOM', knives.map((b) => `${b.byName} against ${b.againstName}: ${b.kind === 'knife' ? `an undeclared ${b.errand || 'errand'}` : 'an undeclared war'}, turn ${b.turn}${b.tried ? '; tried' : '; untried'}.`));
  return S;
}

// ---------------------------------------------------------------------------
// SAVE
// ---------------------------------------------------------------------------

export function serializeCulture(c) {
  if (!c) return null;
  const { notes, ...kept } = c;   // notes are said aloud once; they do not ride the save
  return JSON.parse(JSON.stringify(kept));
}

export function restoreCulture(raw) {
  const c = emptyCulture();
  if (!raw || typeof raw !== 'object') return c;
  c.seq = raw.seq | 0;
  for (const k of ['writs', 'docket', 'breaches', 'rulings']) if (Array.isArray(raw[k])) c[k] = raw[k].map((x) => Object.assign({}, x));
  c.warden = raw.warden && typeof raw.warden === 'object' ? Object.assign({}, raw.warden) : null;
  c.shares = raw.shares && typeof raw.shares === 'object' ? Object.assign({}, raw.shares) : {};
  c.royal = raw.royal && typeof raw.royal === 'object' ? Object.assign({}, raw.royal) : null;
  return c;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  const L = (id, power, n, extra) => Object.assign({ id, name: `House ${id}`, power, holdings: new Set(Array.from({ length: n }, (_, i) => `${id}${i}`)) }, extra || {});
  const c = emptyCulture();
  const a = L('a', 40, 3, { agenda: { id: 'war' } }), b = L('b', 20, 2), d = L('d', 30, 2), e = L('e', 25, 2), f = L('f', 10, 1);
  const you = { id: 'you', isPlayer: true, power: 35, holdings: new Set(['x']) };
  const lords = [a, b, d, e, f, you];
  // a standing writ is lawful and free
  fileWrit(c, a, b, 'blood', 1);
  const p0 = a.power;
  if (!goToWar(c, a, b, 2).lawful || a.power !== p0) problems.push('a war under a standing Bloodwrit was not lawful and free');
  // the player is never filed for: undeclared costs power
  const yp = you.power;
  const law = goToWar(c, you, f, 3);
  if (law.lawful || you.power !== yp - undeclaredCost(yp)) problems.push('the player\'s undeclared war did not cost the same standing a house pays');
  // the arbiter: only undeclared is crooked
  const lawfulE = witness(c, { from: 'b', to: 'a', parcel: 'b0', turn: 2, how: 'writ' });
  const crook = witness(c, { from: 'f', fromName: 'House f', to: 'you', toName: 'your house', parcel: 'f0', turn: 3, how: 'undeclared' });
  if (lawfulE.crooked || !crook.crooked) problems.push('the Arbiter marked the wrong transfer crooked');
  if ((c.writs[0].taken | 0) !== 1) problems.push('a transfer under a writ was not counted on it');
  // the bench: you acquit yourself, everyone else censures
  const rulings = hearCases(c, lords, 4, null, null);
  if (rulings.length !== 1 || !rulings[0].censured) problems.push('the High Bench did not censure the undeclared taking');
  const youVote = rulings[0] && rulings[0].votes.find((v) => v.you);
  if (youVote && youVote.vote !== 'acquit') problems.push('a taker on the bench did not acquit itself');
  if (benchOf(lords).length !== BENCH_SIZE) problems.push('the bench is not five');
  // kin acquit
  const c2 = emptyCulture();
  witness(c2, { from: 'f', to: 'a', parcel: 'f0', turn: 1, how: 'undeclared' });
  const kin = (m, t) => ((idOf(m) === 'd' || idOf(m) === 'e' || idOf(m) === 'you') && t === 'a' ? 'kin' : null);
  const r2 = hearCases(c2, lords, 2, kin, null);
  if (!r2.length || r2[0].censured) problems.push('a bench of the taker\'s kin censured it');
  // stations
  if (aboveStation(0, 3) !== 0 || aboveStation(0, 6) !== 3 || aboveStation(5, 9) !== 0) problems.push('the stations read the wrong tiers');
  // the accord: same bite for any breaker; empty towns break nothing
  const c3 = emptyCulture();
  const pb = b.power, pyou = you.power;
  breakAccord(c3, b, 'Marl', 30, 5, null, lords);
  breakAccord(c3, you, 'Fenn', 30, 5, null, lords);
  if (pb - b.power !== accordBite(ACCORD_BASE, pb) || pyou - you.power !== accordBite(ACCORD_BASE, pyou)) problems.push('the Accord did not bite each breaker by the one scale');
  if (accordBite(ACCORD_BASE, 1400) !== 140 || undeclaredCost(40) !== UNDECLARED_COST) problems.push('the scale does not reach a heavy house, or moved a light one');
  if (breakAccord(c3, b, 'Ash', 0, 5, null, lords)) problems.push('burning an empty town broke the Accord');
  // the quiet war
  const c4 = emptyCulture();
  if (quietErrand(c4, you, a, 'watch', 1).breach) problems.push('a watcher was a breach');
  if (!quietErrand(c4, a, you, 'remove', 1).breach) problems.push('an undeclared knife was not a breach');
  fileWrit(c4, a, you, 'quiet', 2);
  const q = quietErrand(c4, you, a, 'sabotage', 3);
  if (!q.lawful || q.edge !== QUIET_EDGE) problems.push('a Quiet War does not bind both ways');
  // the warden and the shares
  const c5 = emptyCulture();
  appointWarden(c5, a, lords, 1, null);
  if (!c5.warden || c5.warden.id === 'a') problems.push('the Seat named itself warden');
  royalMatch(c5, 'a', 'House a', 2);
  c5.warden.until = 0;
  appointWarden(c5, a, lords, 3, null);
  if (c5.warden.id !== 'you') problems.push('a royal match did not make the in-law warden');
  const s = allotShares(c5, a, lords);
  const total = Object.values(s).reduce((x, y) => x + y, 0);
  if (total !== WAYS_SHARES || s.a !== 4 || (s.you | 0) < 3) problems.push('the shares were not allotted as the custom says');
  const row = waysIncomeRow(c5, 'you', 8);
  if (!row || row.gross !== dividendOf(c5, 'you', 8) + stipendOf(c5, 'you')) problems.push('the Exchequer row is not what the season pays');
  if (Object.keys(allotShares(emptyCulture(), null, lords)).length) problems.push('an empty Seat allotted shares');
  // writs close
  const c6 = emptyCulture();
  fileWrit(c6, a, f, 'blood', 1);
  f.holdings.clear();
  if (tickWrits(c6, lords, 2)[0].closed !== 'submission') problems.push('a writ against a house with nothing did not close');
  // save
  const back = restoreCulture(JSON.parse(JSON.stringify(serializeCulture(c5))));
  if (!back.royal || back.warden.id !== 'you' || back.shares.a !== 4) problems.push('the customs did not survive a save');
  if (customsPage(c5, { rung: 0, mountTier: 6, bench: benchOf(lords), roads: 8 }).length !== 9) problems.push('the customs page lost a section');   // nine: the Quiet War shares the Bloodwrit's, the guard the Accord's
  return problems;
}

export default { emptyCulture, goToWar, witness, hearCases, breakAccord, quietErrand, appointWarden, allotShares, selfCheck };
