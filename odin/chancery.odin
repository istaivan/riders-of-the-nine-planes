package chancery

// =============================================================================
// THE CHANCERY — the office that computes who owes whom.
//
// WHY THIS IS IN ODIN (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.11. The Cartulary records deeds, the Cadastre records ground, the Assay
// Office certifies writs — and none of them can answer the question the Great
// Game actually turns on: given every claim made and every promise entered,
// WHERE DOES THE OBLIGATION SIT? That is a matrix problem with a set problem
// bolted to it, and Odin is the only language in this project that ships both
// as first-class types rather than as a library or a hand-roll.
//
// Every section below names the technique it demonstrates and why THIS game
// wanted it. The rule is: if you cannot name the trick, you cannot write the
// lines. Nothing here is filler; all of it computes something v2.10's covetous
// table now requires somebody to work out.
//
//   `matrix`   — FIRST-CLASS MATRIX TYPES. Standing between houses is an NxN
//                relation, and Odin has `matrix[N,N]` in the LANGUAGE with
//                component-wise operators and real multiplication. Rust had to
//                hand-roll struct-of-arrays for its threat pass; here the
//                obligation graph is spelled the way the mathematics is.
//   `bit_set`  — SET-OF-ENUM AS A PRIMITIVE. Which pretexts a house will
//                stoop to, which tags are live on the rider, which arcana a
//                holding is warded against: all sets over small enums, which
//                Odin stores in a single integer and unions with `+`. In C
//                this is a bitmask you must remember the meaning of; here the
//                compiler knows the members.
//   `#soa`     — STRUCT-OF-ARRAYS AS A LANGUAGE FEATURE. The promise ledger is
//                walked far more often than any single promise is inspected.
//                `#soa[]Promise` gives the cache layout of parallel arrays
//                with the ergonomics of an array of structs — the one thing
//                the Rust module had to build by hand.
//   `distinct` — DISTINCT TYPES OVER THE SAME MACHINE WORD. Turn, Favour,
//                Power and PlaneId are all i32 and must never be confused. A
//                deadline is not a score. The compiler enforces it and costs
//                nothing at runtime.
//   `context`  — EXPLICIT ALLOCATOR DISCIPLINE. Everything hot runs
//                "contextless" with caller-provided storage, so the wasm can
//                be called from JS every frame without an allocator existing
//                at all. Odin makes that a keyword rather than a convention.
//   `or_return`— ERROR PROPAGATION WITHOUT EXCEPTIONS. The ledger validates
//                what it is given and refuses politely, one line per check.
//   `far_ring` — A SECOND COMPILE-TIME LENGTH. `MAX_PLANES` stays 9, the home
//                book. `FAR_RING` is 27 and is not a subscript of that book.
//                A depth from 28 to 54 names a farther slot. The nine leaves
//                do not grow.
//
// DETERMINISM. The JS twin in `live/src/covet.js` and `live/src/greatgame.js`
// must agree with this to the integer. Wasm is an optimisation, never an
// authority (POLYGLOT_ITCH_PLAYBOOK MUST rule 4) — if the two ever disagree,
// the JS is right and this is the bug.
// =============================================================================

import "base:intrinsics"

// -----------------------------------------------------------------------------
// 0. DISTINCT TYPES
//
// TECHNIQUE: distinct — four different meanings sharing one machine word.
// A Turn is a date. A Favour is standing. A Power is force. A PlaneId is a
// place. They are all i32 and mixing them is always a bug, so the compiler is
// told to refuse. This is free: `distinct` has no runtime representation.
// -----------------------------------------------------------------------------

Turn    :: distinct i32
Favour  :: distinct i32
Power   :: distinct i32
PlaneId :: distinct i32
HouseId :: distinct i32

NO_HOUSE :: HouseId(-1)
NO_PLANE :: PlaneId(-1)

// The Nine Planes, and the houses that contest them. Fixed at compile time
// because the board does not grow during a run.
MAX_HOUSES :: 8
MAX_PLANES :: 9
MAX_PROMISES :: 64
// The farther ring, counted. Not an index into the 9×8 cadastre.
FAR_RING :: 27

// -----------------------------------------------------------------------------
// 1. THE ARCANA, AND SETS OVER IT
//
// TECHNIQUE: bit_set — a set of enum members stored in one integer, with the
// member names known to the compiler. The triangle (ember > verdure > rime >
// ember) and the opposed pair (umbra <-> aether) are the same lattice the
// Rust module matches exhaustively over; here we want the SET operations —
// "what is this holding warded against", "which of these does that cover" —
// and a bit_set does them with + - & and `in`.
// -----------------------------------------------------------------------------

Arcana :: enum u8 {
	Ember,
	Verdure,
	Rime,
	Umbra,
	Aether,
}

Wards :: distinct bit_set[Arcana; u8]

ALL_ARCANA :: Wards{.Ember, .Verdure, .Rime, .Umbra, .Aether}
TRIANGLE   :: Wards{.Ember, .Verdure, .Rime}
OPPOSED    :: Wards{.Umbra, .Aether}

// The triangle, as data rather than as branches. Index by the aggressor.
@(rodata)
BEATS := [Arcana]Arcana{
	.Ember   = .Verdure,
	.Verdure = .Rime,
	.Rime    = .Ember,
	.Umbra   = .Aether,
	.Aether  = .Umbra,
}

beats :: proc "contextless" (a, b: Arcana) -> bool {
	return BEATS[a] == b
}

// Is this attack covered by what the holding is warded against?
warded :: proc "contextless" (w: Wards, a: Arcana) -> bool {
	return a in transmute(bit_set[Arcana; u8])w
}

// How much of the lattice does this ward actually cover? Cardinality of a
// bit_set is a popcount, which is one instruction.
ward_breadth :: proc "contextless" (w: Wards) -> i32 {
	return i32(card(transmute(bit_set[Arcana; u8])w))
}

// A ward that covers the whole triangle is worth more than three separate
// wards, because the triangle has no safe corner. Set arithmetic says this
// directly: is TRIANGLE a subset of w?
covers_triangle :: proc "contextless" (w: Wards) -> bool {
	t := transmute(bit_set[Arcana; u8])TRIANGLE
	s := transmute(bit_set[Arcana; u8])w
	return t <= s
}

// The gap: what the triangle demands that this ward does not answer.
ward_gap :: proc "contextless" (w: Wards) -> Wards {
	t := transmute(bit_set[Arcana; u8])ALL_ARCANA
	s := transmute(bit_set[Arcana; u8])w
	return Wards(t - s)
}

// -----------------------------------------------------------------------------
// 2. THE PRETEXT TABLE
//
// The twelve pretexts of v2.10's covetous table, as an enum so a house's
// willingness is a SET rather than twelve booleans. A grandee will stoop to a
// prior claim and a bounty but not to the kind lie; a registrar lives on
// provenance, lien and stricture. That is exactly a bit_set per rank.
// -----------------------------------------------------------------------------

Pretext :: enum u8 {
	Prior,
	Provenance,
	Purchase,
	Heraldry,
	Grave,
	Lien,
	Gift,
	Duel,
	KindLie,
	Stricture,
	Sentiment,
	Bounty,
}

Pretexts :: distinct bit_set[Pretext; u16]

Rank :: enum u8 {
	Grandee,
	Lord,
	Lady,
	Registrar,
	Merchant,
	Champion,
}

// Which pretexts each rank will actually use, in public, with witnesses.
// A merchant does not invoke the Code; a registrar does not bait a duel.
@(rodata)
RANK_PRETEXTS := [Rank]Pretexts{
	.Grandee   = Pretexts{.Prior, .Bounty, .Gift, .Heraldry},
	.Lord      = Pretexts{.Heraldry, .Gift, .Prior},
	.Lady      = Pretexts{.Grave, .Sentiment, .Gift},
	.Registrar = Pretexts{.Provenance, .Lien, .Stricture},
	.Merchant  = Pretexts{.Purchase, .KindLie, .Bounty},
	.Champion  = Pretexts{.Duel, .Prior},
}

// Will this rank stoop to this pretext? One `in` against one integer.
will_stoop :: proc "contextless" (r: Rank, p: Pretext) -> bool {
	return p in transmute(bit_set[Pretext; u16])RANK_PRETEXTS[r]
}

// The pretexts available when a rank meets an item of a given conspicuity.
// Below the floor nobody bothers, which is the guard that keeps the whole
// system a story instead of a tax.
@(rodata)
PRETEXT_FLOOR := [Pretext]i32{
	.Prior      = 28,
	.Provenance = 22,
	.Purchase   = 24,
	.Heraldry   = 18,
	.Grave      = 30,
	.Lien       = 20,
	.Gift       = 16,
	.Duel       = 26,
	.KindLie    = 20,
	.Stricture  = 22,
	.Sentiment  = 14,
	.Bounty     = 34,
}

available_pretexts :: proc "contextless" (r: Rank, conspicuity: i32) -> Pretexts {
	out: bit_set[Pretext; u16]
	src := transmute(bit_set[Pretext; u16])RANK_PRETEXTS[r]
	for p in Pretext {
		if p in src && conspicuity >= PRETEXT_FLOOR[p] {
			out += {p}
		}
	}
	return Pretexts(out)
}

// -----------------------------------------------------------------------------
// 3. THE CONSEQUENCE TAGS
//
// What a resolved claim leaves behind. Also a set, because a rider can carry
// several at once and the interesting queries are "is anything hostile live?"
// and "does any of this expire?".
// -----------------------------------------------------------------------------

Tag :: enum u8 {
	Obliged,
	Posse,
	Lien,
	Record,
	Audit,
	Purse,
	Bounty,
	Retained,
	Feud,
	Oath,
	Grace,
	Duel,
	Wager,
	Shame,
	Fleeced,
	Cool,
}

Tags :: distinct bit_set[Tag; u16]

// Tags that mean somebody is coming for you.
HOSTILE :: Tags{.Posse, .Bounty, .Feud, .Duel, .Audit}
// Tags that mean you are, in some degree, owned.
BOUND   :: Tags{.Obliged, .Retained, .Lien, .Oath}
// Tags that read well at a distance.
KINDLY  :: Tags{.Grace, .Record, .Purse}

is_hostile :: proc "contextless" (t: Tags) -> bool {
	a := transmute(bit_set[Tag; u16])t
	b := transmute(bit_set[Tag; u16])HOSTILE
	return card(a & b) > 0
}

is_bound :: proc "contextless" (t: Tags) -> bool {
	a := transmute(bit_set[Tag; u16])t
	b := transmute(bit_set[Tag; u16])BOUND
	return card(a & b) > 0
}

// How exposed is the rider, on the whole? Hostile tags cost, kindly tags
// offset, and being bound is neutral-but-heavy: it is not danger, it is a leash.
exposure :: proc "contextless" (t: Tags) -> i32 {
	a := transmute(bit_set[Tag; u16])t
	h := i32(card(a & transmute(bit_set[Tag; u16])HOSTILE))
	k := i32(card(a & transmute(bit_set[Tag; u16])KINDLY))
	b := i32(card(a & transmute(bit_set[Tag; u16])BOUND))
	return h * 3 + b - k * 2
}

// -----------------------------------------------------------------------------
// 4. THE STANDING MATRIX
//
// TECHNIQUE: matrix — Odin has matrix types in the LANGUAGE, with real
// multiplication and component-wise operators. Standing between houses is an
// NxN relation and obligation PROPAGATES: if A is owed by B, and B is owed by
// C, then A has a hold on C at one remove. That is matrix multiplication, and
// writing it as `m * m` rather than as a triple loop is the entire argument
// for putting this office in Odin.
// -----------------------------------------------------------------------------

Standing :: distinct matrix[MAX_HOUSES, MAX_HOUSES]f32

// A fresh board: nobody owes anybody, and no house owes itself.
standing_clear :: proc "contextless" () -> Standing {
	m: matrix[MAX_HOUSES, MAX_HOUSES]f32
	return Standing(m)
}

standing_set :: proc "contextless" (s: ^Standing, from, to: HouseId, v: f32) {
	if !house_ok(from) || !house_ok(to) { return }
	m := cast(^matrix[MAX_HOUSES, MAX_HOUSES]f32)s
	m[int(from), int(to)] = v
}

standing_get :: proc "contextless" (s: Standing, from, to: HouseId) -> f32 {
	if !house_ok(from) || !house_ok(to) { return 0 }
	m := transmute(matrix[MAX_HOUSES, MAX_HOUSES]f32)s
	return m[int(from), int(to)]
}

house_ok :: proc "contextless" (h: HouseId) -> bool {
	return h >= 0 && int(h) < MAX_HOUSES
}

/*
	Obligation at one remove. `m * m` composes the relation with itself, which
	is precisely "who has a hold on whom through an intermediary". Damped,
	because influence at a remove is real but weaker — undamped it compounds
	into nonsense within three turns.

	This is the line the whole module exists for. In Go it is a triple loop; in
	Rust it is a hand-rolled SoA multiply; here it is the mathematics.
*/
standing_propagate :: proc "contextless" (s: Standing, damping: f32) -> Standing {
	m := transmute(matrix[MAX_HOUSES, MAX_HOUSES]f32)s
	indirect := m * m
	// Odin's matrix operators cover matrix*matrix and component-wise +/-, but
	// NOT matrix*scalar in this position, so the damping is applied cell-wise.
	// The multiplication above - the part that is actually the mathematics -
	// is still the language's, which is the whole point of the citation.
	out := m
	for i in 0 ..< MAX_HOUSES {
		for j in 0 ..< MAX_HOUSES {
			out[i, j] += indirect[i, j] * damping
		}
	}
	// A house cannot be indebted to itself; the diagonal is always zero, and
	// squaring the matrix is exactly what puts weight there if you let it.
	for i in 0 ..< MAX_HOUSES {
		out[i, i] = 0
	}
	return Standing(out)
}

// The net position of one house: what it is owed, less what it owes.
standing_net :: proc "contextless" (s: Standing, h: HouseId) -> f32 {
	if !house_ok(h) { return 0 }
	m := transmute(matrix[MAX_HOUSES, MAX_HOUSES]f32)s
	owed, owes: f32
	for i in 0 ..< MAX_HOUSES {
		owed += m[int(h), i]
		owes += m[i, int(h)]
	}
	return owed - owes
}

// Who holds the strongest position on the board? Returns NO_HOUSE on an
// empty board rather than lying with house zero.
standing_leader :: proc "contextless" (s: Standing, live: i32) -> HouseId {
	best := NO_HOUSE
	best_v: f32 = -1e30
	n := int(live)
	if n > MAX_HOUSES { n = MAX_HOUSES }
	for i in 0 ..< n {
		v := standing_net(s, HouseId(i))
		if v > best_v {
			best_v = v
			best = HouseId(i)
		}
	}
	return best
}

// The rival echo of v2.10, computed across the whole board at once. When one
// house gains publicly, every other house's position shifts a little — this
// is the component-wise operator earning its place.
standing_echo :: proc "contextless" (s: Standing, actor: HouseId, delta: f32) -> Standing {
	m := transmute(matrix[MAX_HOUSES, MAX_HOUSES]f32)s
	if !house_ok(actor) { return Standing(m) }
	for i in 0 ..< MAX_HOUSES {
		if i == int(actor) { continue }
		// Defying one house is a recommendation to its enemies: the rider's
		// standing with everyone ELSE moves the other way from the actor's.
		m[i, int(actor)] -= delta * 0.25
		m[int(actor), i] += delta * 0.10
	}
	for i in 0 ..< MAX_HOUSES {
		m[i, i] = 0
	}
	return Standing(m)
}

// -----------------------------------------------------------------------------
// 5. THE PROMISE LEDGER
//
// TECHNIQUE: #soa — struct-of-arrays as a language feature. The ledger is
// SWEPT every Great Game turn to find what has come due, and a sweep touches
// only `due` and `state`. An array-of-structs drags the whole 40-byte record
// through cache for a 5-byte question. `#soa` gives the parallel-array layout
// with array-of-structs ergonomics, which is the exact thing the Rust module
// had to build by hand and call it a technique.
// -----------------------------------------------------------------------------

PromiseKind :: enum u8 {
	Return,
	Bear,
	Withhold,
	Prove,
	Recover,
	Deliver,
}

PromiseState :: enum u8 {
	Open,
	Kept,
	Broken,
}

Promise :: struct {
	kind:     PromiseKind,
	state:    PromiseState,
	house:    HouseId,
	plane:    PlaneId,
	taken:    Turn,
	due:      Turn,
	reward_f: Favour,
	reward_p: Power,
	penalty_f: Favour,
	penalty_p: Power,
	item_hash: u32,
}

Ledger :: struct {
	rows:  #soa[MAX_PROMISES]Promise,
	count: i32,
}

Error :: enum u8 {
	None,
	Full,
	BadHouse,
	BadTurn,
	NotFound,
	AlreadyClosed,
}

ledger_clear :: proc "contextless" (l: ^Ledger) {
	l.count = 0
}

/*
	TECHNIQUE: or_return — error propagation without exceptions and without a
	pyramid of ifs. Each precondition is one line, and the happy path stays at
	one level of indentation. A ledger that accepted a promise due before it
	was taken would silently mark it broken on the very next sweep, which is
	the kind of bug that reads as "the game is being unfair".
*/
ledger_enter :: proc "contextless" (l: ^Ledger, p: Promise) -> (idx: i32, err: Error) {
	check_space(l^) or_return
	check_house(p.house) or_return
	check_dates(p.taken, p.due) or_return
	i := l.count
	l.rows[i] = p
	l.rows[i].state = .Open
	l.count += 1
	return i, .None
}

check_space :: proc "contextless" (l: Ledger) -> Error {
	return .Full if l.count >= MAX_PROMISES else .None
}

check_house :: proc "contextless" (h: HouseId) -> Error {
	return .None if house_ok(h) else .BadHouse
}

check_dates :: proc "contextless" (taken, due: Turn) -> Error {
	return .None if due > taken else .BadTurn
}

// The sweep. Touches `due` and `state` only — which under #soa means two
// tight arrays and nothing else pulled through cache.
ledger_sweep :: proc "contextless" (l: ^Ledger, now: Turn) -> (broken: i32) {
	n := int(l.count)
	for i in 0 ..< n {
		if l.rows[i].state != .Open { continue }
		if now > l.rows[i].due {
			l.rows[i].state = .Broken
			broken += 1
		}
	}
	return
}

// Close a promise honourably.
ledger_keep :: proc "contextless" (l: ^Ledger, idx: i32) -> Error {
	if idx < 0 || idx >= l.count { return .NotFound }
	if l.rows[idx].state != .Open { return .AlreadyClosed }
	l.rows[idx].state = .Kept
	return .None
}

// How many are still live against a given house?
ledger_open_against :: proc "contextless" (l: Ledger, h: HouseId) -> i32 {
	out: i32
	n := int(l.count)
	for i in 0 ..< n {
		if l.rows[i].state == .Open && l.rows[i].house == h {
			out += 1
		}
	}
	return out
}

// The nearest deadline still outstanding, or -1 when the slate is clean.
ledger_next_due :: proc "contextless" (l: Ledger, now: Turn) -> Turn {
	best := Turn(-1)
	n := int(l.count)
	for i in 0 ..< n {
		if l.rows[i].state != .Open { continue }
		d := l.rows[i].due
		if d < now { continue }
		if best < 0 || d < best {
			best = d
		}
	}
	return best
}

/*
	The net standing consequence of the ledger as it stands: kept promises pay,
	broken ones cost, and open ones are worth nothing yet — a promise is not
	credit until it is discharged. Returns favour and power separately because
	they are distinct types and adding them would be the exact confusion the
	`distinct` keyword is here to prevent.
*/
ledger_settlement :: proc "contextless" (l: Ledger, h: HouseId) -> (f: Favour, p: Power) {
	n := int(l.count)
	for i in 0 ..< n {
		if l.rows[i].house != h { continue }
		switch l.rows[i].state {
		case .Kept:
			f += l.rows[i].reward_f
			p += l.rows[i].reward_p
		case .Broken:
			f += l.rows[i].penalty_f
			p += l.rows[i].penalty_p
		case .Open:
		// Nothing. An open promise is not yet worth anything to anyone.
		}
	}
	return
}

// A house that has been let down repeatedly stops extending credit. This is
// the number the game uses to decide whether a claimant will even offer the
// bargain branch, or go straight to the posse.
ledger_patience :: proc "contextless" (l: Ledger, h: HouseId) -> i32 {
	kept, broken: i32
	n := int(l.count)
	for i in 0 ..< n {
		if l.rows[i].house != h { continue }
		if l.rows[i].state == .Kept { kept += 1 }
		if l.rows[i].state == .Broken { broken += 1 }
	}
	return 3 + kept - broken * 2
}

// -----------------------------------------------------------------------------
// 6. THE DETERMINISTIC MIXER
//
// The same avalanche the JS twin and the Rust module use. Kept here rather
// than imported so this package can be built standalone for the wasm target,
// and so a reader can check it against `live/src/polyglot.js` by eye.
// -----------------------------------------------------------------------------

mix3 :: proc "contextless" (seed: u32, a, b: i32) -> u32 {
	x := seed ~ u32(a * 374761393) ~ u32(b * 668265263)
	x *= 2246822519
	x ~= x >> 15
	x *= 3266489917
	x ~= x >> 13
	return x
}

pick :: proc "contextless" (seed: u32, salt: i32, n: u32) -> u32 {
	if n == 0 { return 0 }
	return mix3(seed, salt, 0) % n
}

// -----------------------------------------------------------------------------
// 7. CONSPICUITY
//
// The same scoring as `live/src/covet.js`, to the integer. An item that reads
// as 50 there must read as 50 here or the two halves of the game disagree
// about who gets stopped in the road.
// -----------------------------------------------------------------------------

ItemFlags :: enum u8 {
	Relic,
	Unique,
	House,
	Plane,
	Sworn,
	Device,
	Note,
}

ItemMarks :: distinct bit_set[ItemFlags; u8]

@(rodata)
FLAG_WEIGHT := [ItemFlags]i32{
	.Relic  = 34,
	.Unique = 22,
	.House  = 16,
	.Plane  = 8,
	.Sworn  = 12,
	.Device = 24,
	.Note   = 4,
}

conspicuity :: proc "contextless" (bonus_total: i32, marks: ItemMarks) -> i32 {
	n := bonus_total * 4
	m := transmute(bit_set[ItemFlags; u8])marks
	for f in ItemFlags {
		if f in m {
			n += FLAG_WEIGHT[f]
		}
	}
	return clamp(n, 0, 100)
}

// -----------------------------------------------------------------------------
// 8. THE HOLDINGS BOARD
//
// Which house holds which plane, and what each holding is warded against.
// Fixed arrays, because nine planes is nine planes.
// -----------------------------------------------------------------------------

Board :: struct {
	holder: [MAX_PLANES]HouseId,
	wards:  [MAX_PLANES]Wards,
	weight: [MAX_PLANES]i32,
}

board_clear :: proc "contextless" (b: ^Board) {
	for i in 0 ..< MAX_PLANES {
		b.holder[i] = NO_HOUSE
		b.wards[i] = Wards{}
		b.weight[i] = 0
	}
}

plane_ok :: proc "contextless" (p: PlaneId) -> bool {
	return p >= 0 && int(p) < MAX_PLANES
}

board_claim :: proc "contextless" (b: ^Board, p: PlaneId, h: HouseId) -> Error {
	check_house(h) or_return
	if !plane_ok(p) { return .NotFound }
	b.holder[int(p)] = h
	return .None
}

board_holdings :: proc "contextless" (b: Board, h: HouseId) -> i32 {
	out: i32
	for i in 0 ..< MAX_PLANES {
		if b.holder[i] == h { out += 1 }
	}
	return out
}

/*
	How hard is this plane to take, given what the attacker leads with?
	A ward that answers the attacker's arcana is worth far more than a broad
	ward that happens to miss it — which is the set question, not a scalar one.
*/
board_resistance :: proc "contextless" (b: Board, p: PlaneId, lead: Arcana) -> i32 {
	if !plane_ok(p) { return 0 }
	i := int(p)
	base := b.weight[i]
	if warded(b.wards[i], lead) {
		base += 12
	}
	if covers_triangle(b.wards[i]) {
		base += 8
	}
	// A ward that is broad but does not answer the lead is thin comfort.
	base += ward_breadth(b.wards[i]) * 2
	// The triangle: leading with what the holder is weak to cuts through.
	holder := b.holder[i]
	if house_ok(holder) {
		if beats(lead, holding_temper(b, p)) {
			base -= 10
		}
	}
	return base if base > 0 else 0
}

// The temper of a holding is derived from its wards, deterministically: the
// lowest arcana it is warded against, or Aether when it is warded against
// nothing at all (which is its own kind of statement).
holding_temper :: proc "contextless" (b: Board, p: PlaneId) -> Arcana {
	if !plane_ok(p) { return .Aether }
	m := transmute(bit_set[Arcana; u8])b.wards[int(p)]
	for a in Arcana {
		if a in m { return a }
	}
	return .Aether
}

// -----------------------------------------------------------------------------
// 9. THE CHANCERY ITSELF
//
// The whole office in one struct, so the wasm exports can hold exactly one of
// them and JS never has to think about allocation.
// -----------------------------------------------------------------------------

Chancery :: struct {
	standing: Standing,
	ledger:   Ledger,
	board:    Board,
	tags:     Tags,
	turn:     Turn,
	seed:     u32,
	houses:   i32,
}

@(private)
g_chancery: Chancery

chancery_reset :: proc "contextless" (c: ^Chancery, houses: i32, seed: u32) {
	c.standing = standing_clear()
	ledger_clear(&c.ledger)
	board_clear(&c.board)
	c.tags = Tags{}
	c.turn = 0
	c.seed = seed
	c.houses = clamp(houses, 1, MAX_HOUSES)
}

/*
	One turn of the office. Order matters and is the design:

	  1. the clock moves
	  2. promises that have come due are broken BEFORE anything is scored,
	     so a house reacts to the failure on the turn it happens
	  3. obligation propagates through the board
	  4. the settlement is read off

	Doing (3) before (2) would let a house's standing be computed from a
	promise it is about to learn was broken, which reads to the player as the
	game knowing the future.
*/
chancery_step :: proc "contextless" (c: ^Chancery) -> (broken: i32) {
	c.turn += 1
	broken = ledger_sweep(&c.ledger, c.turn)
	c.standing = standing_propagate(c.standing, 0.15)
	return
}

// -----------------------------------------------------------------------------
// 11. WHAT AN OBJECT CAN BE ASKED FOR, AND WHAT IT WILL COST
//
// The JS twin derives a promise's possible kinds from the item's marks
// (`questKindsFor` in covet.js). It must derive the SAME set here, because the
// strategic layer asks this office what a house could plausibly demand before
// it decides whether to send a claimant at all.
//
// TECHNIQUE: bit_set again, but earning it a second time for a different
// reason — the answer is a SET of kinds, the JS returns an array, and a set is
// the honest shape. Membership, union and cardinality are all one instruction,
// and the caller gets a u8 across the ABI instead of a marshalled list.
// -----------------------------------------------------------------------------

PromiseKinds :: distinct bit_set[PromiseKind; u8]

/*
	Which promises could be extracted over this object?

	Mirrors covet.js exactly:
	  RETURN   needs a house, a maker, or relic standing
	  RECOVER  only for things made in pairs (trinkets and blades)
	  PROVE    only for things whose provenance is a question (devices, writs)
	  BEAR     only for sworn goods
	  DELIVER  always available - anything can be carried somewhere
	  WITHHOLD only once the object is conspicuous enough to be worth denying
*/
promise_kinds :: proc "contextless" (
	marks: ItemMarks, is_trinket_or_blade: bool, is_device_or_writ: bool, conspicuity_v: i32,
) -> PromiseKinds {
	out: bit_set[PromiseKind; u8]
	m := transmute(bit_set[ItemFlags; u8])marks
	if .House in m || .Unique in m || .Relic in m {
		out += {.Return}
	}
	if is_trinket_or_blade {
		out += {.Recover}
	}
	if is_device_or_writ {
		out += {.Prove}
	}
	if .Sworn in m {
		out += {.Bear}
	}
	out += {.Deliver}
	if conspicuity_v >= 40 {
		out += {.Withhold}
	}
	return PromiseKinds(out)
}

// How long a house will wait, by what it asked for. A grave-claim is patient;
// a duel is not. Deadlines are the strategic layer's real currency, so they
// are named here rather than scattered through the caller.
@(rodata)
KIND_SPAN := [PromiseKind]i32{
	.Return   = 14,
	.Bear     = 10,
	.Withhold = 16,
	.Prove    = 18,
	.Recover  = 20,
	.Deliver  = 20,
}

promise_span :: proc "contextless" (k: PromiseKind, patience: i32) -> i32 {
	// A house you have kept faith with gives you longer. A house you have let
	// down twice gives you almost nothing, which is how a reputation bites.
	span := KIND_SPAN[k] + clamp(patience, -6, 6)
	return span if span >= 3 else 3
}

/*
	FORECAST. Project the board forward N turns WITHOUT mutating it, so the
	strategic AI can ask "where does this end up if nobody intervenes?" and the
	UI can warn a player that a promise is about to lapse.

	Copies by value - Odin's matrices and fixed arrays are values, not
	references, so the copy is the whole guarantee. Nothing here can touch the
	live board even by accident.
*/
forecast_net :: proc "contextless" (c: Chancery, h: HouseId, turns: i32) -> f32 {
	scratch := c.standing
	n := clamp(turns, 0, 64)
	for _ in 0 ..< n {
		scratch = standing_propagate(scratch, 0.15)
	}
	return standing_net(scratch, h)
}

// How many promises will have lapsed by then, if nothing is done about them?
forecast_broken :: proc "contextless" (c: Chancery, turns: i32) -> i32 {
	horizon := c.turn + Turn(clamp(turns, 0, 512))
	out: i32
	n := int(c.ledger.count)
	for i in 0 ..< n {
		if c.ledger.rows[i].state != .Open { continue }
		if c.ledger.rows[i].due < horizon {
			out += 1
		}
	}
	return out
}

// -----------------------------------------------------------------------------
// 10. THE WASM ABI
//
// Flat, integer-only, no allocation, no strings. Everything is "contextless"
// so the module can be instantiated with no imports at all — which is what
// makes it droppable into the itch build with nothing but a fetch.
// -----------------------------------------------------------------------------

@(export)
ch_in_home_book :: proc "contextless" (plane: i32) -> i32 {
	if plane >= 0 && plane < MAX_PLANES do return 1
	return 0
}

@(export)
ch_farther_slot :: proc "contextless" (depth: i32) -> i32 {
	// Depths 28..54 are the twenty-seven farther planes. Home depths are not a slot.
	if depth < 28 || depth > 28 + FAR_RING - 1 do return -1
	return depth - 28
}

@(export)
ch_reset :: proc "contextless" (houses: i32, seed: u32) {
	chancery_reset(&g_chancery, houses, seed)
}

@(export)
ch_step :: proc "contextless" () -> i32 {
	return chancery_step(&g_chancery)
}

@(export)
ch_turn :: proc "contextless" () -> i32 {
	return i32(g_chancery.turn)
}

@(export)
ch_set_standing :: proc "contextless" (from, to: i32, v: f32) {
	standing_set(&g_chancery.standing, HouseId(from), HouseId(to), v)
}

@(export)
ch_get_standing :: proc "contextless" (from, to: i32) -> f32 {
	return standing_get(g_chancery.standing, HouseId(from), HouseId(to))
}

@(export)
ch_net :: proc "contextless" (h: i32) -> f32 {
	return standing_net(g_chancery.standing, HouseId(h))
}

@(export)
ch_leader :: proc "contextless" () -> i32 {
	return i32(standing_leader(g_chancery.standing, g_chancery.houses))
}

@(export)
ch_echo :: proc "contextless" (actor: i32, delta: f32) {
	g_chancery.standing = standing_echo(g_chancery.standing, HouseId(actor), delta)
}

@(export)
ch_enter :: proc "contextless" (
	kind: i32, house: i32, plane: i32, taken: i32, due: i32,
	rf: i32, rp: i32, pf: i32, pp: i32, item_hash: u32,
) -> i32 {
	p := Promise{
		kind      = PromiseKind(clamp(kind, 0, 5)),
		state     = .Open,
		house     = HouseId(house),
		plane     = PlaneId(plane),
		taken     = Turn(taken),
		due       = Turn(due),
		reward_f  = Favour(rf),
		reward_p  = Power(rp),
		penalty_f = Favour(pf),
		penalty_p = Power(pp),
		item_hash = item_hash,
	}
	idx, err := ledger_enter(&g_chancery.ledger, p)
	// Negative results are errors, negated, so one integer carries both.
	return idx if err == .None else -i32(err)
}

@(export)
ch_keep :: proc "contextless" (idx: i32) -> i32 {
	return i32(ledger_keep(&g_chancery.ledger, idx))
}

@(export)
ch_open_against :: proc "contextless" (h: i32) -> i32 {
	return ledger_open_against(g_chancery.ledger, HouseId(h))
}

@(export)
ch_next_due :: proc "contextless" () -> i32 {
	return i32(ledger_next_due(g_chancery.ledger, g_chancery.turn))
}

@(export)
ch_settle_favour :: proc "contextless" (h: i32) -> i32 {
	f, _ := ledger_settlement(g_chancery.ledger, HouseId(h))
	return i32(f)
}

@(export)
ch_settle_power :: proc "contextless" (h: i32) -> i32 {
	_, p := ledger_settlement(g_chancery.ledger, HouseId(h))
	return i32(p)
}

@(export)
ch_patience :: proc "contextless" (h: i32) -> i32 {
	return ledger_patience(g_chancery.ledger, HouseId(h))
}

@(export)
ch_tags_add :: proc "contextless" (t: i32) {
	if t < 0 || t > 15 { return }
	s := transmute(bit_set[Tag; u16])g_chancery.tags
	s += {Tag(t)}
	g_chancery.tags = Tags(s)
}

@(export)
ch_exposure :: proc "contextless" () -> i32 {
	return exposure(g_chancery.tags)
}

@(export)
ch_hostile :: proc "contextless" () -> i32 {
	return 1 if is_hostile(g_chancery.tags) else 0
}

@(export)
ch_bound :: proc "contextless" () -> i32 {
	return 1 if is_bound(g_chancery.tags) else 0
}

@(export)
ch_claim_plane :: proc "contextless" (p: i32, h: i32) -> i32 {
	return i32(board_claim(&g_chancery.board, PlaneId(p), HouseId(h)))
}

@(export)
ch_set_wards :: proc "contextless" (p: i32, mask: u8, weight: i32) {
	if !plane_ok(PlaneId(p)) { return }
	g_chancery.board.wards[p] = Wards(transmute(bit_set[Arcana; u8])mask)
	g_chancery.board.weight[p] = weight
}

@(export)
ch_resistance :: proc "contextless" (p: i32, lead: i32) -> i32 {
	return board_resistance(g_chancery.board, PlaneId(p), Arcana(u8(lead) % 5))
}

@(export)
ch_holdings :: proc "contextless" (h: i32) -> i32 {
	return board_holdings(g_chancery.board, HouseId(h))
}

@(export)
ch_conspicuity :: proc "contextless" (bonus_total: i32, marks: u8) -> i32 {
	return conspicuity(bonus_total, ItemMarks(transmute(bit_set[ItemFlags; u8])marks))
}

@(export)
ch_pretexts :: proc "contextless" (rank: i32, conspicuity_v: i32) -> u16 {
	r := Rank(u8(clamp(rank, 0, 5)))
	return transmute(u16)available_pretexts(r, conspicuity_v)
}

@(export)
ch_will_stoop :: proc "contextless" (rank: i32, pretext: i32) -> i32 {
	if rank < 0 || rank > 5 || pretext < 0 || pretext > 11 { return 0 }
	return 1 if will_stoop(Rank(u8(rank)), Pretext(u8(pretext))) else 0
}

@(export)
ch_beats :: proc "contextless" (a: i32, b: i32) -> i32 {
	return 1 if beats(Arcana(u8(a) % 5), Arcana(u8(b) % 5)) else 0
}

@(export)
ch_ward_breadth :: proc "contextless" (mask: u8) -> i32 {
	return ward_breadth(Wards(transmute(bit_set[Arcana; u8])mask))
}

@(export)
ch_covers_triangle :: proc "contextless" (mask: u8) -> i32 {
	return 1 if covers_triangle(Wards(transmute(bit_set[Arcana; u8])mask)) else 0
}

@(export)
ch_ward_gap :: proc "contextless" (mask: u8) -> u8 {
	return transmute(u8)ward_gap(Wards(transmute(bit_set[Arcana; u8])mask))
}

@(export)
ch_mix3 :: proc "contextless" (seed: u32, a: i32, b: i32) -> u32 {
	return mix3(seed, a, b)
}

@(export)
ch_promise_kinds :: proc "contextless" (
	marks: u8, trinket_or_blade: i32, device_or_writ: i32, conspicuity_v: i32,
) -> u8 {
	k := promise_kinds(
		ItemMarks(transmute(bit_set[ItemFlags; u8])marks),
		trinket_or_blade != 0,
		device_or_writ != 0,
		conspicuity_v,
	)
	return transmute(u8)k
}

@(export)
ch_promise_span :: proc "contextless" (kind: i32, patience: i32) -> i32 {
	return promise_span(PromiseKind(u8(clamp(kind, 0, 5))), patience)
}

@(export)
ch_forecast_net :: proc "contextless" (h: i32, turns: i32) -> f32 {
	return forecast_net(g_chancery, HouseId(h), turns)
}

@(export)
ch_forecast_broken :: proc "contextless" (turns: i32) -> i32 {
	return forecast_broken(g_chancery, turns)
}
