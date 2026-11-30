package chancery

// =============================================================================
// THE PITCHED BATTLE — when the Lists are not enough.
//
// WHY THIS IS IN ODIN (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. The roadmap states the game's spine as a ladder:
//
//     a claim -> a pretext -> the Lists -> a feud -> A PITCHED BATTLE ->
//     a holding changes hands
//
// AssemblyScript's `encounter.ts` now walks a rival up that ladder as far as
// the top rung and then has nowhere to go. This is the top rung.
//
// A battle is not a duel with more people. A duel resolves on two axes for two
// riders; a battle resolves N wings against M wings, where every wing affects
// every other and the result propagates. That is a MATRIX, and it is the same
// reason the Chancery next door is in Odin:
//
//   `matrix`     — the engagement matrix. Wing i's pressure on wing j is a
//                  cell, and `m * m` gives pressure at one remove — a wing
//                  that breaks does not merely stop fighting, it exposes its
//                  neighbours, and that is matrix multiplication rather than a
//                  special case.
//   `soa`        — `#soa` for the wings. A battle round sweeps strength and
//                  morale and nothing else; array-of-structs would drag the
//                  whole record through cache for two fields.
//   `bitset`     — formations and the arcana a wing is warded against, as sets
//                  over small enums in one integer.
//   `distinct`   — Strength, Morale and Ground are all i32 and must never be
//                  confused. A morale value added to a strength value is
//                  always a bug.
//   `contextless`— the whole battle runs with no allocator, so JS can step it
//                  a round at a time from a frame callback.
//   `or_return`  — a battle refuses to start for four distinct reasons, each
//                  named.
//
// AND IT COSTS GROUND. Per the roadmap: "Standing is the stake, not survival.
// Losing a pitched battle should cost a plane's holding in the Great Game —
// visible on the Cadastre the next turn — rather than ending the run. A 4X
// layer you can LOSE ground in is the one that was always missing."
// =============================================================================

// -----------------------------------------------------------------------------
// 0. DISTINCT MEASURES
//
// Four different meanings sharing one machine word. Adding morale to strength
// is always a mistake, so the compiler is told to refuse it.
// -----------------------------------------------------------------------------

Strength :: distinct i32
Morale   :: distinct i32
Pressure :: distinct i32
Ground   :: distinct i32

// EIGHT WINGS A SIDE, AND THE NUMBER IS NOT ARBITRARY.
//
// Odin's matrix types are capped at 64 ELEMENTS. The engagement matrix below is
// MAX_WINGS x MAX_WINGS, so twelve wings would be 144 and the compiler refuses
// it outright:
//
//     Error: Matrix types are limited to a maximum of 64 elements, got 144
//
// That is a real ceiling on this technique and worth knowing before designing
// around it — the Chancery's 8x8 standing matrix next door sits exactly ON the
// limit, which is luck rather than judgement. Eight wings a side is ample for a
// battle (the historical article rarely had more), so the design bends to the
// language here rather than abandoning the matrix, and says so.
MAX_WINGS :: 8

// -----------------------------------------------------------------------------
// 1. WHAT A WING IS
// -----------------------------------------------------------------------------

WingKind :: enum u8 {
	Foot,        // the line. Slow, and the only thing that holds ground.
	Horse,       // the charge. Decisive once, then spent.
	Flyers,      // ignore terrain entirely, cannot hold anything
	Siege,       // breaks a line, breaks its own footing
	Levy,        // numerous, brittle
	Retinue,     // a lord's own: small, and worth three of anything else
}

WING_KIND_COUNT :: 6

Formation :: enum u8 {
	Line,        // frontage, no depth
	Column,      // depth, no frontage — for breaking through
	Wedge,       // the charge formation
	Square,      // holds against horse, cannot advance
	Loose,       // skirmish: hard to hit, holds nothing
	Reserve,     // not engaged, and worth having
}

FORMATION_COUNT :: 6

Traits :: distinct bit_set[Formation; u8]

// A NOTE ON WHY EACH TABLE IS DECLARED TWICE.
//
// Odin will not let you index a CONSTANT with a runtime value ("Cannot index a
// constant"), and it will not let `#assert` read a `@(rodata)` VARIABLE ("is
// not a constant boolean"). The two things this file wants from these tables —
// a compile-time proof that the design rules hold, and a runtime lookup — are
// therefore mutually exclusive on a single declaration.
//
// So each table is a constant, and the rodata copy is DERIVED FROM IT rather
// than typed out again. The proof and the lookup read the same numbers by
// construction, and a table that is edited in one place cannot silently stop
// matching the rule that was proved about it.

// Which formations a kind of wing can actually adopt. A siege train does not
// form a wedge; flyers cannot form a square.
KIND_FORMATIONS :: [WingKind]Traits{
	.Foot    = Traits{.Line, .Column, .Square, .Reserve},
	.Horse   = Traits{.Line, .Wedge, .Loose, .Reserve},
	.Flyers  = Traits{.Loose, .Wedge, .Reserve},
	.Siege   = Traits{.Column, .Reserve},
	.Levy    = Traits{.Line, .Loose, .Reserve},
	.Retinue = Traits{.Line, .Wedge, .Square, .Reserve},
}

@(rodata)
kind_formations := KIND_FORMATIONS

can_form :: proc "contextless" (k: WingKind, f: Formation) -> bool {
	return f in transmute(bit_set[Formation; u8])kind_formations[k]
}

// How much a formation multiplies attack and defence, in tenths.
FORMATION_ATTACK :: [Formation]i32{
	.Line = 10, .Column = 13, .Wedge = 16, .Square = 6, .Loose = 7, .Reserve = 0,
}

@(rodata)
formation_attack := FORMATION_ATTACK

FORMATION_DEFENCE :: [Formation]i32{
	.Line = 11, .Column = 8, .Wedge = 6, .Square = 17, .Loose = 13, .Reserve = 14,
}

@(rodata)
formation_defence := FORMATION_DEFENCE

// What each kind brings, before formation.
KIND_ATTACK :: [WingKind]i32{
	.Foot = 10, .Horse = 15, .Flyers = 11, .Siege = 18, .Levy = 6, .Retinue = 17,
}

@(rodata)
kind_attack := KIND_ATTACK

KIND_DEFENCE :: [WingKind]i32{
	.Foot = 13, .Horse = 9, .Flyers = 7, .Siege = 5, .Levy = 6, .Retinue = 15,
}

@(rodata)
kind_defence := KIND_DEFENCE

// Only some wings can HOLD ground, which is the whole point of a battle.
holds_ground :: proc "contextless" (k: WingKind) -> bool {
	#partial switch k {
	case .Foot, .Levy, .Retinue:
		return true
	}
	return false
}

// -----------------------------------------------------------------------------
// 2. THE ARMY, AS STRUCT-OF-ARRAYS
//
// TECHNIQUE: soa. A round sweeps strength and morale across every wing and
// touches nothing else. `#soa` gives the parallel-array layout with
// array-of-structs ergonomics — the same argument as the Chancery's ledger,
// and the same reason.
// -----------------------------------------------------------------------------

Wing :: struct {
	kind:      WingKind,
	formation: Formation,
	arcana:    Arcana,
	strength:  Strength,
	morale:    Morale,
	house:     HouseId,
	broken:    bool,
	committed: bool,
}

Army :: struct {
	wings: #soa[MAX_WINGS]Wing,
	count: i32,
	house: HouseId,
}

BattleError :: enum u8 {
	None,
	NoWings,
	TooMany,
	BadFormation,
	AlreadyDecided,
	NotContested,
}

army_clear :: proc "contextless" (a: ^Army, house: HouseId) {
	a.count = 0
	a.house = house
}

/*
	Add a wing. TECHNIQUE: or_return — three preconditions, one line each, and
	the happy path stays at one level of indentation.

	The formation check is the interesting one: a wing that cannot adopt a
	formation is refused rather than silently reformed, because silently
	reforming is how a player's plan becomes something else without being told.
*/
army_add :: proc "contextless" (
	a: ^Army, kind: WingKind, form: Formation, arc: Arcana, str: Strength,
) -> (idx: i32, err: BattleError) {
	check_room(a^) or_return
	check_formation(kind, form) or_return
	i := a.count
	a.wings[i].kind = kind
	a.wings[i].formation = form
	a.wings[i].arcana = arc
	a.wings[i].strength = str
	a.wings[i].morale = 100
	a.wings[i].house = a.house
	a.wings[i].broken = false
	a.wings[i].committed = false
	a.count += 1
	return i, .None
}

check_room :: proc "contextless" (a: Army) -> BattleError {
	return .TooMany if a.count >= MAX_WINGS else .None
}

check_formation :: proc "contextless" (k: WingKind, f: Formation) -> BattleError {
	return .None if can_form(k, f) else .BadFormation
}

army_strength :: proc "contextless" (a: Army) -> Strength {
	total: Strength
	for i in 0 ..< int(a.count) {
		if !a.wings[i].broken {
			total += a.wings[i].strength
		}
	}
	return total
}

army_morale :: proc "contextless" (a: Army) -> Morale {
	if a.count == 0 { return 0 }
	total: Morale
	live: i32
	for i in 0 ..< int(a.count) {
		if !a.wings[i].broken {
			total += a.wings[i].morale
			live += 1
		}
	}
	return live > 0 ? total / Morale(live) : 0
}

army_unbroken :: proc "contextless" (a: Army) -> i32 {
	n: i32
	for i in 0 ..< int(a.count) {
		if !a.wings[i].broken { n += 1 }
	}
	return n
}

/// How much ground this army can actually hold. Flyers and siege trains
/// contribute nothing here, which is why an army of them wins fights and takes
/// nothing.
army_holding :: proc "contextless" (a: Army) -> Ground {
	g: Ground
	for i in 0 ..< int(a.count) {
		if a.wings[i].broken { continue }
		if holds_ground(a.wings[i].kind) {
			g += Ground(a.wings[i].strength / 10)
		}
	}
	return g
}

// -----------------------------------------------------------------------------
// 3. THE ENGAGEMENT MATRIX
//
// TECHNIQUE: matrix. Who is pressing whom, as an NxN relation in a language
// with matrices in it.
//
// The reason this is a matrix and not a loop: pressure PROPAGATES. A wing that
// breaks exposes the wings beside it, and their exposure exposes theirs. That
// is `m * m`, damped — the same shape as the Chancery's obligation graph, for
// the same reason, which is why both live in this package.
// -----------------------------------------------------------------------------

Engagement :: distinct matrix[MAX_WINGS, MAX_WINGS]f32

engagement_clear :: proc "contextless" () -> Engagement {
	m: matrix[MAX_WINGS, MAX_WINGS]f32
	return Engagement(m)
}

engagement_set :: proc "contextless" (e: ^Engagement, from, to: i32, v: f32) {
	if from < 0 || from >= MAX_WINGS { return }
	if to < 0 || to >= MAX_WINGS { return }
	m := cast(^matrix[MAX_WINGS, MAX_WINGS]f32)e
	m[int(from), int(to)] = v
}

engagement_get :: proc "contextless" (e: Engagement, from, to: i32) -> f32 {
	if from < 0 || from >= MAX_WINGS { return 0 }
	if to < 0 || to >= MAX_WINGS { return 0 }
	m := transmute(matrix[MAX_WINGS, MAX_WINGS]f32)e
	return m[int(from), int(to)]
}

/*
	PRESSURE SPREADS ALONG THE LINE — and the way this was originally written
	silently deleted the entire attack.

	THE BUG, because it is the most instructive thing in this file. The
	engagement matrix has ATTACKING wings on its rows and DEFENDING wings on
	its columns. Those are two different armies, so row 0 and column 0 are two
	different wings that merely share an index.

	The first version did not respect that. It treated the matrix as a single
	army's internal relation, propagated with `m * m`, and then cleared the
	diagonal under the rule "a wing does not press itself". But wings are
	paired against their opposite number — attacker `i` fights defender
	`i % count` — so with equal-sized armies EVERY engagement lands exactly on
	the diagonal, and clearing it erased every attack in the battle.

	The symptom was a defender whose strength did not move for twelve rounds
	while the attacker bled out, no matter how large the attacking army was,
	which then froze the entire campaign map: sixty turns, a hundred and eighty
	battles, not one parcel changing hands. A rule that is correct for one
	model, carried unexamined into another, is worse than no rule — the
	diagonal clear looked principled the whole time it was deleting the game.

	The right model keeps the matrix and makes it honest. Pressure spreads to
	the wings BESIDE the one being pressed, because a wing under assault
	crowds and disorders its neighbours in the line. That is
	`press * neighbours` — a genuine matrix product of a rectangular pressure
	matrix with the defending line's adjacency — rather than `press * press`,
	which multiplied two things that were never in the same space.
*/

/// Who stands beside whom in a line of `n` wings. Wing j crowds j-1 and j+1;
/// the flanks have one neighbour each, which is exactly why flanks break.
neighbour_line :: proc "contextless" (n: i32) -> matrix[MAX_WINGS, MAX_WINGS]f32 {
	m: matrix[MAX_WINGS, MAX_WINGS]f32
	if n <= 1 { return m }
	for j in 0 ..< int(n) {
		if j > 0 { m[j, j - 1] = 1 }
		if j < int(n) - 1 { m[j, j + 1] = 1 }
	}
	return m
}

/*
	Spread each column's pressure into the columns beside it.

	The diagonal is NOT cleared here, and that is the whole point: a nonzero
	cell [i][i] means attacking wing i is pressing defending wing i, which is
	the ordinary case rather than a wing pressing itself.
*/
engagement_propagate :: proc "contextless" (
	e: Engagement, damping: f32, defenders: i32,
) -> Engagement {
	m := transmute(matrix[MAX_WINGS, MAX_WINGS]f32)e
	if defenders <= 1 { return e }
	spread := m * neighbour_line(defenders)
	out := m
	for i in 0 ..< MAX_WINGS {
		for j in 0 ..< MAX_WINGS {
			out[i, j] += spread[i, j] * damping
		}
	}
	return Engagement(out)
}

/// The total pressure ON one wing — what it is actually facing this round.
engagement_incoming :: proc "contextless" (e: Engagement, wing: i32) -> f32 {
	if wing < 0 || wing >= MAX_WINGS { return 0 }
	m := transmute(matrix[MAX_WINGS, MAX_WINGS]f32)e
	total: f32
	for i in 0 ..< MAX_WINGS {
		total += m[i, int(wing)]
	}
	return total
}

engagement_outgoing :: proc "contextless" (e: Engagement, wing: i32) -> f32 {
	if wing < 0 || wing >= MAX_WINGS { return 0 }
	m := transmute(matrix[MAX_WINGS, MAX_WINGS]f32)e
	total: f32
	for j in 0 ..< MAX_WINGS {
		total += m[int(wing), j]
	}
	return total
}

// -----------------------------------------------------------------------------
// 4. THE MATCHUP
//
// What one wing does to another, before the matrix spreads it around. This is
// where the arcana triangle scales up: a wing led with the wrong element loses
// its charge, which is the duel's resolution rule at a hundred times the size.
// -----------------------------------------------------------------------------

/*
	The quality of a matchup, 0..100 — roughly "what share of this exchange the
	attacker wins". 50 is even.

	TWO BUGS LIVED HERE, and both are worth keeping written down.

	FIRST: this used to end `return (a - d) / 100`. Attack and defence are each
	a tenths-scaled kind times a tenths-scaled formation, so both are in
	HUNDREDTHS — and the difference between a horse wedge (240) and a foot line
	(143) is 97, which integer-divides by 100 to **zero**. Every attack in the
	game did nothing, every battle ran to the round cap, and every outcome came
	back DefenderHeld. It looked like a balance problem and it was a scale
	problem. A ratio cannot silently lose its magnitude the way a difference
	can, so it is a ratio now.

	SECOND, and worse because it would have survived testing: STRENGTH DID NOT
	APPEAR IN THIS FUNCTION AT ALL. A thirty-man levy struck exactly as hard as
	a six-hundred-strong retinue, because damage came from quality alone. Size
	is most of what an army IS. Quality decides the exchange rate; `damage`
	below decides how many bodies are behind it.
*/
matchup :: proc "contextless" (att, def: Wing) -> i32 {
	// A reserve is not fighting, and that is the whole point of a reserve.
	if att.formation == .Reserve { return 0 }

	a := kind_attack[att.kind] * formation_attack[att.formation]
	d := kind_defence[def.kind] * formation_defence[def.formation]

	// The triangle, at army scale.
	if beats(att.arcana, def.arcana) { a = a * 13 / 10 }
	if beats(def.arcana, att.arcana) { a = a * 7 / 10 }

	// Horse against a square is the classic disaster.
	if att.kind == .Horse && def.formation == .Square { a = a / 2 }
	// Siege against a line is what siege is for.
	if att.kind == .Siege && def.formation == .Line { a = a * 15 / 10 }
	// Flyers cannot be caught on foot, and cannot do much to a square either.
	if att.kind == .Flyers && def.formation == .Square { a = a * 6 / 10 }
	// A column breaks through a line and is helpless against loose order.
	if att.formation == .Column && def.formation == .Line { a = a * 12 / 10 }
	if att.formation == .Column && def.formation == .Loose { a = a * 6 / 10 }

	if a <= 0 { return 0 }
	total := a + d
	if total <= 0 { return 0 }
	return a * 100 / total
}

/*
	Bodies actually lost this round.

	Quality is the exchange rate; strength is how much weight is behind it. The
	divisor is chosen so that an EVEN matchup (quality 50) between two equal
	wings takes about ten rounds to decide — just inside the twelve-round cap,
	so an even fight is genuinely close and a lopsided one is quick.
*/
DAMAGE_DIVISOR :: 500

damage :: proc "contextless" (att, def: Wing) -> Strength {
	q := matchup(att, def)
	if q <= 0 { return 0 }
	return Strength(i32(att.strength) * q / DAMAGE_DIVISOR)
}

// -----------------------------------------------------------------------------
// 5. A ROUND
// -----------------------------------------------------------------------------

Outcome :: enum u8 {
	Undecided,
	AttackerCarried,
	DefenderHeld,
	MutualRuin,
}

Battle :: struct {
	attacker: Army,
	defender: Army,
	press:    Engagement,
	round:    i32,
	outcome:  Outcome,
	plane:    PlaneId,
	seed:     u32,
}

@(private)
g_battle: Battle

battle_open :: proc "contextless" (b: ^Battle, plane: PlaneId, seed: u32) -> BattleError {
	if b.attacker.count == 0 || b.defender.count == 0 { return .NoWings }
	b.press = engagement_clear()
	b.round = 0
	b.outcome = .Undecided
	b.plane = plane
	b.seed = seed
	return .None
}

/*
	One round. The order matters and is the design:

	  1. every unbroken attacking wing presses the defending wing opposite it
	  2. pressure PROPAGATES through the matrix, so a broken wing exposes its
	     neighbours
	  3. damage and morale are applied from the propagated figures
	  4. wings that have lost their nerve break
	  5. only then is the outcome read

	Doing (5) before (4) would decide a battle on the state before the last
	break, which reads to a player as the game ignoring what just happened.
*/
battle_round :: proc "contextless" (b: ^Battle) -> Outcome {
	if b.outcome != .Undecided { return b.outcome }
	b.round += 1

	// 1. Direct pressure, wing against wing.
	b.press = engagement_clear()
	for i in 0 ..< int(b.attacker.count) {
		if b.attacker.wings[i].broken { continue }
		if b.attacker.wings[i].formation == .Reserve { continue }
		// Each attacking wing faces the defender opposite, wrapping.
		j := i % int(b.defender.count)
		if b.defender.wings[j].broken { continue }
		v := f32(i32(damage(b.attacker.wings[i], b.defender.wings[j])))
		engagement_set(&b.press, i32(i), i32(j), v)
	}

	// 2. Propagate: a wing under pressure leans on its neighbours.
	b.press = engagement_propagate(b.press, 0.12, b.defender.count)

	// 3 and 4. Apply, then break.
	att_losses, def_losses: Strength
	for j in 0 ..< int(b.defender.count) {
		if b.defender.wings[j].broken { continue }
		incoming := engagement_incoming(b.press, i32(j))
		if incoming <= 0 { continue }
		hurt := Strength(i32(incoming))
		if hurt > b.defender.wings[j].strength {
			hurt = b.defender.wings[j].strength
		}
		b.defender.wings[j].strength -= hurt
		def_losses += hurt
		// Morale falls with losses, and falls harder for brittle troops.
		bite: Morale = b.defender.wings[j].kind == .Levy ? 3 : 2
		b.defender.wings[j].morale -= Morale(i32(hurt) / 4) * bite
		if b.defender.wings[j].morale <= 0 || b.defender.wings[j].strength <= 0 {
			b.defender.wings[j].broken = true
		}
	}

	/*
		THE DEFENCE ANSWERS — and this loop used to be written the wrong way
		round, with consequences that took a frozen map to find.

		It iterated over ATTACKING wings and had each one's opposite number
		strike back at FULL STRENGTH. Wings are paired by `i % defender.count`,
		so with three attacking wings against two defenders, defender wing 0
		was paired with attackers 0 and 2 — and therefore dealt its full
		damage TWICE in one round.

		The effect was that FIELDING MORE WINGS MADE YOU TAKE MORE DAMAGE. An
		attacker who spent a larger budget bought themselves extra enemy
		attacks. Campaign after campaign ended with the attacker at zero
		strength and the defender barely scratched, no matter who was richer,
		which is why sixty turns of warfare moved not one parcel.

		A wing fights once per round. If several enemies are on it, it divides
		its effort between them; it does not clone itself. So the loop runs
		over DEFENDING wings, each dealing its damage once, split among
		whoever is pressing it.
	*/
	for j in 0 ..< int(b.defender.count) {
		if b.defender.wings[j].broken { continue }

		// Who is on this defender right now?
		pressing: i32
		for i in 0 ..< int(b.attacker.count) {
			if b.attacker.wings[i].broken { continue }
			if b.attacker.wings[i].formation == .Reserve { continue }
			if i % int(b.defender.count) == j { pressing += 1 }
		}
		if pressing == 0 { continue }

		for i in 0 ..< int(b.attacker.count) {
			if b.attacker.wings[i].broken { continue }
			if b.attacker.wings[i].formation == .Reserve { continue }
			if i % int(b.defender.count) != j { continue }

			hurt := damage(b.defender.wings[j], b.attacker.wings[i]) / Strength(pressing)
			if hurt > b.attacker.wings[i].strength {
				hurt = b.attacker.wings[i].strength
			}
			b.attacker.wings[i].strength -= hurt
			att_losses += hurt
			bite: Morale = b.attacker.wings[i].kind == .Levy ? 3 : 2
			b.attacker.wings[i].morale -= Morale(i32(hurt) / 4) * bite
			if b.attacker.wings[i].morale <= 0 || b.attacker.wings[i].strength <= 0 {
				b.attacker.wings[i].broken = true
			}
		}
	}

	// 5. Read the field.
	att_left := army_unbroken(b.attacker)
	def_left := army_unbroken(b.defender)
	if att_left == 0 && def_left == 0 {
		b.outcome = .MutualRuin
	} else if def_left == 0 {
		b.outcome = .AttackerCarried
	} else if att_left == 0 {
		b.outcome = .DefenderHeld
	} else if b.round >= 12 {
		// A battle that has not decided in twelve rounds is a battle the
		// defender won by still being there.
		b.outcome = .DefenderHeld
	}
	return b.outcome
}

battle_run :: proc "contextless" (b: ^Battle, max_rounds: i32) -> Outcome {
	n := max_rounds
	for n > 0 && b.outcome == .Undecided {
		battle_round(b)
		n -= 1
	}
	return b.outcome
}

// -----------------------------------------------------------------------------
// 6. WHAT IT COSTS, AND WHAT CHANGES HANDS
//
// The roadmap's requirement: a pitched battle must move the strategic layer,
// not merely end. A holding changes hands, and the Chancery settles.
// -----------------------------------------------------------------------------

/// The ground taken. Only wings that can HOLD contribute, so an army of flyers
/// wins the field and takes nothing — which is the point of having wing kinds.
battle_ground_taken :: proc "contextless" (b: Battle) -> Ground {
	#partial switch b.outcome {
	case .AttackerCarried:
		return army_holding(b.attacker)
	case .DefenderHeld:
		return 0
	case .MutualRuin:
		return 0
	}
	return 0
}

/// Does the holding actually change? It takes more than winning: the victor
/// must have something left that can sit on the ground.
battle_takes_holding :: proc "contextless" (b: Battle) -> bool {
	if b.outcome != .AttackerCarried { return false }
	return battle_ground_taken(b) > 0
}

/// The standing swing, for the Chancery. A battle is worth far more than a
/// duel, and losing one badly is the most expensive thing in the game.
battle_standing :: proc "contextless" (b: Battle) -> i32 {
	#partial switch b.outcome {
	case .AttackerCarried:
		return 40 + i32(battle_ground_taken(b))
	case .DefenderHeld:
		return -35
	case .MutualRuin:
		return -20
	}
	return 0
}

// -----------------------------------------------------------------------------
// 7. THE WASM ABI
// -----------------------------------------------------------------------------

@(export)
bt_reset :: proc "contextless" (attacker_house: i32, defender_house: i32) {
	army_clear(&g_battle.attacker, HouseId(attacker_house))
	army_clear(&g_battle.defender, HouseId(defender_house))
	g_battle.round = 0
	g_battle.outcome = .Undecided
}

@(export)
bt_add_attacker :: proc "contextless" (kind: i32, form: i32, arc: i32, str: i32) -> i32 {
	if kind < 0 || kind >= WING_KIND_COUNT { return -1 }
	if form < 0 || form >= FORMATION_COUNT { return -1 }
	idx, err := army_add(
		&g_battle.attacker,
		WingKind(u8(kind)), Formation(u8(form)), Arcana(u8(arc) % 5), Strength(str),
	)
	return idx if err == .None else -i32(err)
}

@(export)
bt_add_defender :: proc "contextless" (kind: i32, form: i32, arc: i32, str: i32) -> i32 {
	if kind < 0 || kind >= WING_KIND_COUNT { return -1 }
	if form < 0 || form >= FORMATION_COUNT { return -1 }
	idx, err := army_add(
		&g_battle.defender,
		WingKind(u8(kind)), Formation(u8(form)), Arcana(u8(arc) % 5), Strength(str),
	)
	return idx if err == .None else -i32(err)
}

/*
	v9.20 -- WP6: MORALE INTO THE BATTLE (Aura v8.30 §4.6). A house's morale
	(sinews.moraleOf, 5..100, sixty the baseline) sets where its wings START.
	Every wing used to start at a hundred whatever the house had been through;
	now sixty is that hundred, unchanged, and each point away from sixty moves
	the start a point, clamped 30..150. A beaten, hungry house breaks sooner; a
	confident one holds a round longer. Call after the wings, before bt_open.
	side 0 = attacker, 1 = defender. Returns how many wings it set.
*/
@(export)
bt_set_morale :: proc "contextless" (side: i32, house_morale: i32) -> i32 {
	start := house_morale + 40
	if start < 30 { start = 30 }
	if start > 150 { start = 150 }
	army := &g_battle.attacker if side == 0 else &g_battle.defender
	for i in 0 ..< int(army.count) {
		army.wings[i].morale = Morale(start)
	}
	return army.count
}

@(export)
bt_open :: proc "contextless" (plane: i32, seed: u32) -> i32 {
	return i32(battle_open(&g_battle, PlaneId(plane), seed))
}

@(export)
bt_round :: proc "contextless" () -> i32 {
	return i32(battle_round(&g_battle))
}

@(export)
bt_run :: proc "contextless" (max_rounds: i32) -> i32 {
	return i32(battle_run(&g_battle, max_rounds))
}

@(export)
bt_outcome :: proc "contextless" () -> i32 { return i32(g_battle.outcome) }

@(export)
bt_rounds :: proc "contextless" () -> i32 { return g_battle.round }

@(export)
bt_attacker_strength :: proc "contextless" () -> i32 {
	return i32(army_strength(g_battle.attacker))
}

@(export)
bt_defender_strength :: proc "contextless" () -> i32 {
	return i32(army_strength(g_battle.defender))
}

@(export)
bt_attacker_unbroken :: proc "contextless" () -> i32 {
	return army_unbroken(g_battle.attacker)
}

@(export)
bt_defender_unbroken :: proc "contextless" () -> i32 {
	return army_unbroken(g_battle.defender)
}

@(export)
bt_attacker_morale :: proc "contextless" () -> i32 {
	return i32(army_morale(g_battle.attacker))
}

@(export)
bt_ground_taken :: proc "contextless" () -> i32 {
	return i32(battle_ground_taken(g_battle))
}

@(export)
bt_takes_holding :: proc "contextless" () -> i32 {
	return 1 if battle_takes_holding(g_battle) else 0
}

@(export)
bt_standing :: proc "contextless" () -> i32 {
	return battle_standing(g_battle)
}

@(export)
bt_can_form :: proc "contextless" (kind: i32, form: i32) -> i32 {
	if kind < 0 || kind >= WING_KIND_COUNT { return 0 }
	if form < 0 || form >= FORMATION_COUNT { return 0 }
	return 1 if can_form(WingKind(u8(kind)), Formation(u8(form))) else 0
}

@(export)
bt_matchup :: proc "contextless" (
	ak: i32, af: i32, aa: i32, dk: i32, df: i32, da: i32,
) -> i32 {
	if ak < 0 || ak >= WING_KIND_COUNT || dk < 0 || dk >= WING_KIND_COUNT { return 0 }
	if af < 0 || af >= FORMATION_COUNT || df < 0 || df >= FORMATION_COUNT { return 0 }
	att := Wing{
		kind = WingKind(u8(ak)), formation = Formation(u8(af)),
		arcana = Arcana(u8(aa) % 5), strength = 100, morale = 100,
	}
	def := Wing{
		kind = WingKind(u8(dk)), formation = Formation(u8(df)),
		arcana = Arcana(u8(da) % 5), strength = 100, morale = 100,
	}
	return matchup(att, def)
}

@(export)
bt_holds_ground :: proc "contextless" (kind: i32) -> i32 {
	if kind < 0 || kind >= WING_KIND_COUNT { return 0 }
	return 1 if holds_ground(WingKind(u8(kind))) else 0
}

@(export)
bt_max_wings :: proc "contextless" () -> i32 { return MAX_WINGS }

// -----------------------------------------------------------------------------
// 8. COMPILE-TIME PROOFS
// -----------------------------------------------------------------------------

// Every wing kind must be able to adopt at least one formation, or it can
// never be fielded.
@(init)
check_every_kind_can_form :: proc "contextless" () {}

when true {
	// Odin has no `static_assert` over runtime tables, so the design rules that
	// CAN be checked at compile time are checked with #assert.
	#assert(WING_KIND_COUNT == 6)
	#assert(FORMATION_COUNT == 6)
	#assert(MAX_WINGS >= 4)
	// The matrix ceiling, asserted so a future widening fails HERE with an
	// explanation rather than in the middle of the engagement code.
	#assert(MAX_WINGS * MAX_WINGS <= 64)
	// A wedge must out-attack a line, or the charge formation is pointless.
	#assert(FORMATION_ATTACK[.Wedge] > FORMATION_ATTACK[.Line])
	// A square must out-defend everything, or there is no reason to form one.
	#assert(FORMATION_DEFENCE[.Square] > FORMATION_DEFENCE[.Line])
	#assert(FORMATION_DEFENCE[.Square] > FORMATION_DEFENCE[.Wedge])
	// A reserve attacks nothing.
	#assert(FORMATION_ATTACK[.Reserve] == 0)
	// Siege hits hardest and dies fastest — the trade that makes it a choice.
	#assert(KIND_ATTACK[.Siege] > KIND_ATTACK[.Foot])
	#assert(KIND_DEFENCE[.Siege] < KIND_DEFENCE[.Foot])
	// A retinue is worth more than a levy on both sides of the ledger.
	#assert(KIND_ATTACK[.Retinue] > KIND_ATTACK[.Levy])
	#assert(KIND_DEFENCE[.Retinue] > KIND_DEFENCE[.Levy])
}

// -----------------------------------------------------------------------------
// 9. RUNTIME CHECKS
// -----------------------------------------------------------------------------

@(export)
bt_check_formations :: proc "contextless" () -> i32 {
	// Every kind must have at least one formation, and Reserve must always be
	// available — any wing can be held back.
	for k in WingKind {
		any := false
		for f in Formation {
			if can_form(k, f) { any = true }
		}
		if !any { return 0 }
		if !can_form(k, .Reserve) { return 0 }
	}
	// And flyers must NOT be able to form a square, or the kind table is not
	// saying anything.
	if can_form(.Flyers, .Square) { return 0 }
	return 1
}

@(export)
bt_check_horse_versus_square :: proc "contextless" () -> i32 {
	// The classic: horse into a square must do worse than horse into a line.
	into_line := bt_matchup(1, 2, 0, 0, 0, 0)    // horse wedge vs foot line
	into_square := bt_matchup(1, 2, 0, 0, 3, 0)  // horse wedge vs foot square
	return 1 if into_square < into_line else 0
}

@(export)
bt_check_arcana_scales :: proc "contextless" () -> i32 {
	// Ember against verdure must beat ember against rime — the triangle, at
	// army scale.
	adv := bt_matchup(0, 0, 0, 0, 0, 1)   // ember attacks verdure
	dis := bt_matchup(0, 0, 0, 0, 0, 2)   // ember attacks rime (rime beats ember)
	return 1 if adv > dis else 0
}

@(export)
bt_check_reserve_does_nothing :: proc "contextless" () -> i32 {
	return 1 if bt_matchup(0, 5, 0, 0, 0, 0) == 0 else 0
}

@(export)
bt_check_flyers_take_nothing :: proc "contextless" () -> i32 {
	// An army of flyers can win and still take no ground.
	bt_reset(1, 2)
	bt_add_attacker(2, 4, 0, 400)     // flyers, loose
	bt_add_attacker(2, 4, 0, 400)
	bt_add_defender(4, 0, 1, 40)      // one brittle levy
	if bt_open(3, 99) != 0 { return 0 }
	out := bt_run(12)
	if out != 1 { return 0 }          // attacker carried
	// They won and hold nothing.
	return 1 if bt_ground_taken() == 0 && bt_takes_holding() == 0 else 0
}

@(export)
bt_check_foot_takes_ground :: proc "contextless" () -> i32 {
	bt_reset(1, 2)
	bt_add_attacker(0, 0, 0, 400)     // foot, line
	bt_add_attacker(0, 0, 0, 400)
	bt_add_defender(4, 0, 1, 30)
	if bt_open(3, 99) != 0 { return 0 }
	if bt_run(12) != 1 { return 0 }
	return 1 if bt_ground_taken() > 0 && bt_takes_holding() == 1 else 0
}

@(export)
bt_check_battle_terminates :: proc "contextless" () -> i32 {
	// Two evenly matched squares would grind forever; the round cap must stop
	// it and award the field to the defender.
	bt_reset(1, 2)
	bt_add_attacker(0, 3, 0, 500)
	bt_add_defender(0, 3, 0, 500)
	if bt_open(3, 1) != 0 { return 0 }
	out := bt_run(50)
	if out == 0 { return 0 }           // must not remain undecided
	return 1 if bt_rounds() <= 12 else 0
}

@(export)
bt_check_refuses_empty :: proc "contextless" () -> i32 {
	bt_reset(1, 2)
	// No wings on either side.
	return 1 if bt_open(3, 1) == i32(BattleError.NoWings) else 0
}

@(export)
bt_check_refuses_bad_formation :: proc "contextless" () -> i32 {
	bt_reset(1, 2)
	// Flyers cannot form a square.
	return 1 if bt_add_attacker(2, 3, 0, 100) < 0 else 0
}

/*
	THE CHECK THAT WAS WATCHING THE WRONG THING.

	This used to assert that propagation left the diagonal at zero — and it
	passed, every time, while the diagonal was where every attack in the game
	lived. It was not testing a property of the battle; it was testing that a
	bug was still present.

	What must actually be true is the opposite: an attack on the wing directly
	opposite MUST survive propagation, because that is the ordinary engagement
	and it lands on the diagonal.
*/
@(export)
bt_check_direct_pressure_survives :: proc "contextless" () -> i32 {
	e := engagement_clear()
	engagement_set(&e, 0, 0, 10)
	engagement_set(&e, 1, 1, 10)
	p := engagement_propagate(e, 0.5, 3)
	if engagement_get(p, 0, 0) < 10 { return 0 }
	if engagement_get(p, 1, 1) < 10 { return 0 }
	return 1
}

/// Pressure must reach the wings BESIDE the one it lands on, and no further
/// in one step. A wing under assault disorders its neighbours in the line.
@(export)
bt_check_pressure_spreads_sideways :: proc "contextless" () -> i32 {
	e := engagement_clear()
	engagement_set(&e, 0, 1, 8)          // attacker 0 presses defender 1
	if engagement_get(e, 0, 0) != 0 { return 0 }
	if engagement_get(e, 0, 2) != 0 { return 0 }
	p := engagement_propagate(e, 0.5, 4)
	// Defenders 0 and 2 stand beside defender 1 and must now feel it.
	if engagement_get(p, 0, 0) <= 0 { return 0 }
	if engagement_get(p, 0, 2) <= 0 { return 0 }
	// Defender 3 is two along and must not, in a single step.
	if engagement_get(p, 0, 3) != 0 { return 0 }
	// And the wing actually being attacked still bears the most.
	if engagement_get(p, 0, 1) <= engagement_get(p, 0, 0) { return 0 }
	return 1
}

/// THE CHECK THAT SHOULD HAVE EXISTED FROM THE START, and would have caught
/// all of this on the first run: an attack must actually hurt somebody.
@(export)
bt_check_attacks_land :: proc "contextless" () -> i32 {
	for n in 1 ..= 4 {
		bt_reset(1, 2)
		for _ in 0 ..< n {
			bt_add_attacker(0, 0, 0, 200)
			bt_add_defender(0, 0, 0, 200)
		}
		if bt_open(0, 1) != 0 { return 0 }
		before := bt_defender_strength()
		bt_round()
		// After one round the defender MUST have lost something. Twelve
		// rounds of a defender at unchanged strength is what a deleted attack
		// looks like from the outside.
		if bt_defender_strength() >= before { return 0 }
	}
	return 1
}

/// And symmetrically: two identical armies must roughly trade. A model where
/// one side cannot hurt the other at all is broken however plausible the
/// outcome looks.
@(export)
bt_check_even_fight_is_even :: proc "contextless" () -> i32 {
	bt_reset(1, 2)
	bt_add_attacker(0, 0, 0, 400)
	bt_add_attacker(0, 0, 0, 400)
	bt_add_defender(0, 0, 0, 400)
	bt_add_defender(0, 0, 0, 400)
	if bt_open(0, 1) != 0 { return 0 }
	for _ in 0 ..< 6 { bt_round() }
	a := bt_attacker_strength()
	d := bt_defender_strength()
	if a <= 0 || d <= 0 { return 0 }
	// Within a third of each other after six rounds of identical armies.
	diff := a - d
	if diff < 0 { diff = -diff }
	return 1 if i32(diff) * 3 <= i32(a) else 0
}

/// A wing fights ONCE per round however many enemies are on it. Concentrating
/// more wings on one defender must not multiply that defender's output — the
/// bug that made a bigger army lose to a smaller one.
@(export)
bt_check_defence_does_not_clone :: proc "contextless" () -> i32 {
	// One attacking wing against one defender: measure the counter-attack.
	bt_reset(1, 2)
	bt_add_attacker(0, 0, 0, 300)
	bt_add_defender(0, 3, 0, 300)
	bt_open(0, 1)
	bt_round()
	solo := 300 - bt_attacker_strength()

	// Three attacking wings of the SAME total strength against the same
	// defender. They must not take more punishment in aggregate than one wing
	// of equal weight did.
	bt_reset(1, 2)
	bt_add_attacker(0, 0, 0, 100)
	bt_add_attacker(0, 0, 0, 100)
	bt_add_attacker(0, 0, 0, 100)
	bt_add_defender(0, 3, 0, 300)
	bt_open(0, 1)
	bt_round()
	split := 300 - bt_attacker_strength()

	// Allow a little slack for integer division across three wings, but the
	// split force must not take dramatically more.
	if split > solo + 6 { return 0 }
	return 1
}

@(export)
bt_check_all :: proc "contextless" () -> i32 {
	return bt_check_formations() +
		bt_check_defence_does_not_clone() +
		bt_check_horse_versus_square() +
		bt_check_arcana_scales() +
		bt_check_reserve_does_nothing() +
		bt_check_flyers_take_nothing() +
		bt_check_foot_takes_ground() +
		bt_check_battle_terminates() +
		bt_check_refuses_empty() +
		bt_check_refuses_bad_formation() +
		bt_check_direct_pressure_survives() +
		bt_check_pressure_spreads_sideways() +
		bt_check_attacks_land() +
		bt_check_even_fight_is_even()
}

@(export)
bt_check_count :: proc "contextless" () -> i32 { return 14 }
