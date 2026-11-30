package chancery

// =============================================================================
// THE CADASTRE — the register of who holds what, and how it changes.
//
// WHY THIS IS IN ODIN (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. `battle.odin` next door ends by saying a holding changes hands and
// that it will be "visible on the Cadastre the next turn". There was no
// Cadastre. This is it — and writing it turned up the thing the battle module
// could not see on its own: TAKING ground and KEEPING it are different
// problems, and only the second one is interesting.
//
// A cadastre is a land register: which house holds which parcel, what rights
// run with it, and who it borders. That last word is the whole reason this is
// Odin. Borders are an ADJACENCY MATRIX, and every question worth asking about
// a map is that matrix raised to a power:
//
//   `matrix`     — `adj` is who borders whom. `adj * adj` is who is two
//                  marches away, which is exactly "who can reinforce here next
//                  turn" and exactly "whose supply I can cut". Reachability,
//                  encirclement and supply are all one operation on one
//                  object rather than three graph walks.
//   `soa`        — the parcel register. A turn sweep touches holder and unrest
//                  for every parcel and nothing else.
//   `bitset`     — the RIGHTS that run with a parcel (toll, levy, warren,
//                  mint, sanctuary, wardship). A parcel is not a colour on a
//                  map; it is a bundle of rights, and a bundle of small flags
//                  is what a bit_set is.
//   `distinct`   — Parcel, Ground and Turn are all integers and mixing them is
//                  always a bug.
//   `contextless`— no allocator, so the strategic layer can be stepped from JS
//                  between frames.
//   `#partial switch` — every enum switch here is deliberately total or
//                  deliberately partial, and says which.
//
// THE RULE THIS ENFORCES, which the Great Game needed and did not have:
//
//     YOU CANNOT HOLD WHAT YOU CANNOT REACH.
//
// A parcel with no path home to its holder's seat is CUT OFF: it pays nothing,
// its unrest climbs every turn, and eventually it revolts to whoever surrounds
// it — without a shot being fired. That single rule is what turns a map from
// scenery into a game, because it means a battle can be won in the wrong place.
// =============================================================================

// -----------------------------------------------------------------------------
// 0. MEASURES AND SIZES
// -----------------------------------------------------------------------------

Parcel :: distinct i32
Unrest :: distinct i32
Yield  :: distinct i32

// Eight parcels per plane, for the same reason battle.odin fields eight wings:
// Odin caps matrix types at 64 elements, and the adjacency matrix is
// PARCELS x PARCELS. The limit is documented at MAX_WINGS; it binds here too,
// and the assert below makes sure a future widening fails loudly.
MAX_PARCELS :: 8

// One board per plane. MAX_PLANES is declared in chancery.odin and reused here
// rather than restated — nine planes, eight parcels each is seventy-two
// holdings in the Great Game, enough to be a map and small enough to reason
// about. Two constants of the same name that could drift apart is precisely
// the bug that sharing a package exists to prevent.

// -----------------------------------------------------------------------------
// 1. RIGHTS
//
// TECHNIQUE: bit_set. What runs with a parcel, as one byte.
// -----------------------------------------------------------------------------

Right :: enum u8 {
	Toll,       // the roads pay
	Levy,       // men may be raised here
	Warren,     // the hunt, and the food that comes with it
	Mint,       // coin may be struck — rare, and worth a war
	Sanctuary,  // no violence here without a reckoning
	Wardship,   // the holder speaks for minors and their lands
}

RIGHT_COUNT :: 6

Rights :: distinct bit_set[Right; u8]

// What each right is worth per turn, in yield.
RIGHT_YIELD :: [Right]i32{
	.Toll = 4, .Levy = 2, .Warren = 3, .Mint = 9, .Sanctuary = 1, .Wardship = 2,
}

@(rodata)
right_yield := RIGHT_YIELD

// A right that cannot be exercised under unrest. A furious parcel does not
// hand over its tolls, and it certainly does not raise you troops.
RIGHT_UNREST_FLOOR :: [Right]i32{
	.Toll = 60, .Levy = 40, .Warren = 75, .Mint = 50, .Sanctuary = 100, .Wardship = 65,
}

@(rodata)
right_unrest_floor := RIGHT_UNREST_FLOOR

/// Sanctuary is the only right that survives any amount of unrest — that is
/// what makes it sanctuary, and it is why a cornered lord runs for one.
right_survives :: proc "contextless" (r: Right, u: Unrest) -> bool {
	return i32(u) < right_unrest_floor[r]
}

// -----------------------------------------------------------------------------
// 2. THE REGISTER
//
// TECHNIQUE: soa. A turn sweep reads holder and unrest across every parcel.
// -----------------------------------------------------------------------------

Holding :: struct {
	holder:  HouseId,
	rights:  Rights,
	unrest:  Unrest,
	ground:  Ground,
	seat:    bool,     // the holder's own seat: cannot be cut off from itself
	garrison: Strength,
}

Cadastre :: struct {
	parcels: #soa[MAX_PARCELS]Holding,
	count:   i32,
	plane:   PlaneId,
	turn:    Turn,
}

/// How much a quiet, connected parcel recovers each turn. Four is chosen so
/// that a single failed assault (+20) takes five peaceful turns to forgive,
/// which is long enough to matter and short enough that a lord can wait it out.
PEACE_HEALS :: Unrest(4)

CadastreError :: enum u8 {
	None,
	NoSuchParcel,
	NoSuchPlane,
	Full,
	NotHeld,
	NoSeat,
	AlreadyHeld,
}

@(private)
g_cadastre: [MAX_PLANES]Cadastre

@(private)
g_adj: [MAX_PLANES]matrix[MAX_PARCELS, MAX_PARCELS]f32

cadastre_clear :: proc "contextless" (b: ^Cadastre, plane: PlaneId) {
	b.count = 0
	b.plane = plane
	b.turn = 0
	for i in 0 ..< MAX_PARCELS {
		b.parcels[i].holder = 0
		b.parcels[i].rights = {}
		b.parcels[i].unrest = 0
		b.parcels[i].ground = 0
		b.parcels[i].seat = false
		b.parcels[i].garrison = 0
	}
}

cadastre_add :: proc "contextless" (
	b: ^Cadastre, holder: HouseId, rights: Rights, ground: Ground, seat: bool,
) -> (p: Parcel, err: CadastreError) {
	if b.count >= MAX_PARCELS { return -1, .Full }
	i := b.count
	b.parcels[i].holder = holder
	b.parcels[i].rights = rights
	b.parcels[i].unrest = 0
	b.parcels[i].ground = ground
	b.parcels[i].seat = seat
	b.parcels[i].garrison = 0
	b.count += 1
	return Parcel(i), .None
}

cadastre_valid :: proc "contextless" (b: Cadastre, p: Parcel) -> bool {
	return p >= 0 && i32(p) < b.count
}

// -----------------------------------------------------------------------------
// 3. THE ADJACENCY MATRIX
//
// TECHNIQUE: matrix. Borders as a relation, and every map question as a power
// of that relation.
// -----------------------------------------------------------------------------

adj_clear :: proc "contextless" (plane: i32) {
	if plane < 0 || plane >= MAX_PLANES { return }
	m: matrix[MAX_PARCELS, MAX_PARCELS]f32
	g_adj[plane] = m
}

/// Borders are SYMMETRIC. If A borders B then B borders A, and a map where
/// that is not true is a bug rather than a design — so this sets both cells
/// and there is no way to set only one.
adj_border :: proc "contextless" (plane: i32, a, b: Parcel) {
	if plane < 0 || plane >= MAX_PLANES { return }
	if a < 0 || b < 0 || i32(a) >= MAX_PARCELS || i32(b) >= MAX_PARCELS { return }
	if a == b { return }
	g_adj[plane][int(a), int(b)] = 1
	g_adj[plane][int(b), int(a)] = 1
}

adj_borders :: proc "contextless" (plane: i32, a, b: Parcel) -> bool {
	if plane < 0 || plane >= MAX_PLANES { return false }
	if a < 0 || b < 0 || i32(a) >= MAX_PARCELS || i32(b) >= MAX_PARCELS { return false }
	return g_adj[plane][int(a), int(b)] > 0
}

/*
	REACHABILITY, as a matrix power.

	`adj` says who borders whom in one march. `adj * adj` says who is reachable
	in two, and so on. Raising it MAX_PARCELS times and taking every nonzero
	cell gives the transitive closure — everyone reachable at all — because no
	path in an eight-node graph needs more than eight steps.

	This is the same object answering three different questions, which is the
	argument for a matrix over a hand-rolled graph walk: one march out is
	"who can be reinforced", two is "who can be reinforced NEXT turn", and the
	closure is "who is connected at all". A breadth-first search would answer
	each of those separately and they could disagree.

	`restrict_to` masks the map to a single house's parcels first, because
	reachability that runs THROUGH an enemy's land is not reachability.
*/
adj_reach :: proc "contextless" (
	plane: i32, restrict_to: HouseId, use_restrict: bool,
) -> matrix[MAX_PARCELS, MAX_PARCELS]f32 {
	out: matrix[MAX_PARCELS, MAX_PARCELS]f32
	if plane < 0 || plane >= MAX_PLANES { return out }
	b := &g_cadastre[plane]

	// Mask the adjacency down to passable parcels.
	step := g_adj[plane]
	if use_restrict {
		for i in 0 ..< MAX_PARCELS {
			for j in 0 ..< MAX_PARCELS {
				pass_i := i32(i) < b.count && b.parcels[i].holder == restrict_to
				pass_j := i32(j) < b.count && b.parcels[j].holder == restrict_to
				if !pass_i || !pass_j {
					step[i, j] = 0
				}
			}
		}
	}

	// Accumulate powers. Clamping to 1 each round keeps the numbers from
	// exploding — this is a reachability question, not a path-count question,
	// and an f32 counting paths through eight nodes overflows into nonsense
	// surprisingly fast.
	acc := step
	power := step
	for _ in 0 ..< MAX_PARCELS {
		power = power * step
		for i in 0 ..< MAX_PARCELS {
			for j in 0 ..< MAX_PARCELS {
				if power[i, j] > 0 { power[i, j] = 1 }
				if power[i, j] > 0 { acc[i, j] = 1 }
			}
		}
	}
	for i in 0 ..< MAX_PARCELS {
		for j in 0 ..< MAX_PARCELS {
			if acc[i, j] > 0 { out[i, j] = 1 }
		}
		// A parcel always reaches itself.
		out[i, i] = 1
	}
	return out
}

/// Reinforcement range: everyone one march away who is yours.
adj_neighbours_held_by :: proc "contextless" (
	plane: i32, p: Parcel, house: HouseId,
) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, p) { return 0 }
	n: i32
	for j in 0 ..< int(b.count) {
		if Parcel(j) == p { continue }
		if !adj_borders(plane, p, Parcel(j)) { continue }
		if b.parcels[j].holder == house { n += 1 }
	}
	return n
}

/// How many hostile parcels press on this one. Six of eight neighbours hostile
/// is a parcel that is about to be somebody else's.
adj_pressure :: proc "contextless" (plane: i32, p: Parcel) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, p) { return 0 }
	mine := b.parcels[int(p)].holder
	n: i32
	for j in 0 ..< int(b.count) {
		if Parcel(j) == p { continue }
		if !adj_borders(plane, p, Parcel(j)) { continue }
		if b.parcels[j].holder != mine { n += 1 }
	}
	return n
}

// -----------------------------------------------------------------------------
// 4. THE RULE: YOU CANNOT HOLD WHAT YOU CANNOT REACH
// -----------------------------------------------------------------------------

/// Find a house's seat on this plane. A house with no seat here holds
/// everything by force alone and is cut off everywhere — which is exactly
/// right for an invader who has not yet built anything.
cadastre_seat_of :: proc "contextless" (b: Cadastre, house: HouseId) -> (Parcel, bool) {
	for i in 0 ..< int(b.count) {
		if b.parcels[i].seat && b.parcels[i].holder == house {
			return Parcel(i), true
		}
	}
	return -1, false
}

/*
	Is this parcel cut off from its holder's seat?

	A seat is never cut off from itself. Everything else must have a path home
	THROUGH FRIENDLY GROUND — a corridor of one's own parcels. An enemy sitting
	between a lord and their mine does not need to besiege it; the mine simply
	stops paying.
*/
parcel_cut_off :: proc "contextless" (plane: i32, p: Parcel) -> bool {
	if plane < 0 || plane >= MAX_PLANES { return false }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, p) { return false }
	if b.parcels[int(p)].seat { return false }
	house := b.parcels[int(p)].holder
	seat, has := cadastre_seat_of(b^, house)
	if !has { return true }
	reach := adj_reach(plane, house, true)
	return reach[int(seat), int(p)] <= 0
}

/*
	What a parcel actually pays this turn.

	Three ways to earn nothing, and all three should be legible to a player
	looking at the map:
	  - it is cut off (no corridor home)
	  - unrest has risen past the floor for that particular right
	  - it has no rights worth exercising in the first place
*/
parcel_yield :: proc "contextless" (plane: i32, p: Parcel) -> Yield {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, p) { return 0 }
	if parcel_cut_off(plane, p) { return 0 }
	u := b.parcels[int(p)].unrest
	total: Yield
	set := transmute(bit_set[Right; u8])b.parcels[int(p)].rights
	for r in Right {
		if r not_in set { continue }
		if !right_survives(r, u) { continue }
		total += Yield(right_yield[r])
	}
	return total
}

house_yield :: proc "contextless" (plane: i32, house: HouseId) -> Yield {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	total: Yield
	for i in 0 ..< int(b.count) {
		if b.parcels[i].holder == house {
			total += parcel_yield(plane, Parcel(i))
		}
	}
	return total
}

house_parcels :: proc "contextless" (plane: i32, house: HouseId) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	n: i32
	for i in 0 ..< int(b.count) {
		if b.parcels[i].holder == house { n += 1 }
	}
	return n
}

house_ground :: proc "contextless" (plane: i32, house: HouseId) -> Ground {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	g: Ground
	for i in 0 ..< int(b.count) {
		if b.parcels[i].holder == house { g += b.parcels[i].ground }
	}
	return g
}

// -----------------------------------------------------------------------------
// 5. THE TURN
// -----------------------------------------------------------------------------

/*
	One turn on one plane.

	Unrest moves for reasons a player can see and act on:
	  + being cut off, which is the harshest and is meant to be
	  + being surrounded by strangers
	  - having friends next door
	  - a garrison sitting on it
	  - sanctuary, which calms a place whatever else is true of it

	And then a parcel that has been furious for long enough REVOLTS to whoever
	presses on it hardest. Land changes hands without a battle, which is the
	point: the strategic layer must be able to move on its own, or it is just a
	scoreboard for the tactical one.
*/
cadastre_advance :: proc "contextless" (plane: i32) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	b.turn += 1
	revolts: i32

	// Who entered this turn already at boiling point. Captured BEFORE any
	// healing is applied, because adding PEACE_HEALS made revolts flatly
	// impossible: a parcel pinned at 100 was knocked to 96 by the first line
	// of the sweep and the revolt test below — which quite reasonably asks for
	// 100 — could then never fire. A parcel that spent an entire turn as
	// furious as a parcel can be has revolted, and this turn's grievances are
	// not the point.
	boiling: [MAX_PARCELS]bool
	for i in 0 ..< int(b.count) {
		boiling[i] = b.parcels[i].unrest >= 100
	}

	for i in 0 ..< int(b.count) {
		p := Parcel(i)

		// PEACE HEALS, and it has to, because nothing else here ever undoes
		// the +20 a failed assault leaves behind. Without this the strategic
		// layer death-spirals: constant warfare pins every parcel near 100
		// unrest, unrest zeroes every yield, zero yield means nobody can
		// afford an army, and the map locks solid with everyone furious and
		// broke. Sixty turns produced 180 battles and NOT ONE parcel changing
		// hands. A grievance that can only accumulate is not a grievance, it
		// is a ratchet.
		delta: Unrest = -PEACE_HEALS

		if parcel_cut_off(plane, p) {
			delta += 12
		}
		delta += Unrest(adj_pressure(plane, p) * 3)
		delta -= Unrest(adj_neighbours_held_by(plane, p, b.parcels[i].holder) * 4)
		if b.parcels[i].garrison > 0 {
			delta -= Unrest(min(i32(b.parcels[i].garrison) / 50, 8))
		}
		set := transmute(bit_set[Right; u8])b.parcels[i].rights
		if .Sanctuary in set { delta -= 5 }
		if b.parcels[i].seat { delta -= 6 }

		b.parcels[i].unrest += delta
		if b.parcels[i].unrest < 0 { b.parcels[i].unrest = 0 }
		if b.parcels[i].unrest > 100 { b.parcels[i].unrest = 100 }
	}

	// Revolts are resolved AFTER every parcel has moved, so that the order
	// parcels were registered in cannot change the outcome. A turn that
	// depends on declaration order is a turn that will differ between the wasm
	// and the JS twin for no visible reason.
	for i in 0 ..< int(b.count) {
		if !boiling[i] { continue }
		if b.parcels[i].seat { continue }         // a seat does not revolt
		set := transmute(bit_set[Right; u8])b.parcels[i].rights
		if .Sanctuary in set { continue }         // nor does a sanctuary
		claimant, found := strongest_neighbour(plane, Parcel(i))
		if !found { continue }
		b.parcels[i].holder = claimant
		b.parcels[i].unrest = 55                  // relief, not contentment
		b.parcels[i].garrison = 0
		revolts += 1
	}
	return revolts
}

/// Who takes a revolting parcel: the house with the most bordering parcels,
/// ties going to nobody, because a parcel that two houses want equally stays
/// in revolt rather than flipping on an array index.
strongest_neighbour :: proc "contextless" (plane: i32, p: Parcel) -> (HouseId, bool) {
	if plane < 0 || plane >= MAX_PLANES { return 0, false }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, p) { return 0, false }
	mine := b.parcels[int(p)].holder

	counts: [MAX_HOUSES]i32
	for j in 0 ..< int(b.count) {
		if Parcel(j) == p { continue }
		if !adj_borders(plane, p, Parcel(j)) { continue }
		h := b.parcels[j].holder
		if h == mine { continue }
		if i32(h) < 0 || i32(h) >= MAX_HOUSES { continue }
		counts[int(h)] += 1
	}

	best: HouseId = 0
	best_n: i32 = 0
	tied := false
	for h in 0 ..< MAX_HOUSES {
		if counts[h] > best_n {
			best_n = counts[h]
			best = HouseId(h)
			tied = false
		} else if counts[h] == best_n && best_n > 0 {
			tied = true
		}
	}
	if best_n == 0 || tied { return 0, false }
	return best, true
}

// -----------------------------------------------------------------------------
// 6. SETTLEMENT — where a battle lands on the map
//
// This is the join the roadmap asked for: a pitched battle must MOVE THE MAP.
// -----------------------------------------------------------------------------

/*
	Settle a decided battle onto a parcel.

	The interesting rule, and the one the battle module could not see on its
	own: winning does NOT automatically transfer the parcel. A victor whose
	surviving wings cannot hold ground — flyers, siege trains — takes the field
	and rides away, and the parcel merely becomes furious. That is why wing
	kinds exist, and it means an army has to be built for what you intend to do
	with it rather than for winning fights.
*/
cadastre_settle :: proc "contextless" (
	plane: i32, p: Parcel, victor: HouseId, took: bool, ground: Ground,
) -> CadastreError {
	if plane < 0 || plane >= MAX_PLANES { return .NoSuchPlane }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, p) { return .NoSuchParcel }

	if !took {
		// The field was fought over and nobody could stay. Everyone nearby
		// noticed.
		b.parcels[int(p)].unrest += 20
		if b.parcels[int(p)].unrest > 100 { b.parcels[int(p)].unrest = 100 }
		return .None
	}

	if b.parcels[int(p)].holder == victor { return .AlreadyHeld }

	b.parcels[int(p)].holder = victor
	b.parcels[int(p)].garrison = Strength(i32(ground) * 5)
	// A conquered parcel starts angry. Taking land is easy; the unrest is the
	// bill, and it arrives every turn afterwards.
	b.parcels[int(p)].unrest = 70
	// A seat that changes hands stops being a seat — the loser's court is
	// gone, and the winner's is somewhere else.
	b.parcels[int(p)].seat = false
	return .None
}

/// How much a house's position is worth all told: yield, ground and the
/// parcels it can actually reach. The Great Game's score for a plane.
house_standing :: proc "contextless" (plane: i32, house: HouseId) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	score := i32(house_yield(plane, house)) * 3
	score += i32(house_ground(plane, house))
	cut: i32
	for i in 0 ..< int(b.count) {
		if b.parcels[i].holder != house { continue }
		if parcel_cut_off(plane, Parcel(i)) { cut += 1 }
	}
	// Every cut-off parcel is a liability, not an asset — it is land you are
	// paying for and not being paid by.
	score -= cut * 6
	return score
}

// -----------------------------------------------------------------------------
// 7. THE WASM ABI
// -----------------------------------------------------------------------------

@(export)
cd_reset :: proc "contextless" (plane: i32) {
	if plane < 0 || plane >= MAX_PLANES { return }
	cadastre_clear(&g_cadastre[plane], PlaneId(plane))
	adj_clear(plane)
}

@(export)
cd_add :: proc "contextless" (
	plane: i32, holder: i32, rights: i32, ground: i32, seat: i32,
) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return -1 }
	p, err := cadastre_add(
		&g_cadastre[plane], HouseId(holder),
		transmute(Rights)u8(rights & 0x3f), Ground(ground), seat != 0,
	)
	return i32(p) if err == .None else -i32(err)
}

@(export)
cd_border :: proc "contextless" (plane: i32, a: i32, b: i32) {
	adj_border(plane, Parcel(a), Parcel(b))
}

@(export)
cd_borders :: proc "contextless" (plane: i32, a: i32, b: i32) -> i32 {
	return 1 if adj_borders(plane, Parcel(a), Parcel(b)) else 0
}

@(export)
cd_count :: proc "contextless" (plane: i32) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	return g_cadastre[plane].count
}

@(export)
cd_holder :: proc "contextless" (plane: i32, p: i32) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return -1 }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, Parcel(p)) { return -1 }
	return i32(b.parcels[p].holder)
}

@(export)
cd_unrest :: proc "contextless" (plane: i32, p: i32) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return -1 }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, Parcel(p)) { return -1 }
	return i32(b.parcels[p].unrest)
}

@(export)
cd_set_unrest :: proc "contextless" (plane: i32, p: i32, u: i32) {
	if plane < 0 || plane >= MAX_PLANES { return }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, Parcel(p)) { return }
	v := u
	if v < 0 { v = 0 }
	if v > 100 { v = 100 }
	b.parcels[p].unrest = Unrest(v)
}

@(export)
cd_set_garrison :: proc "contextless" (plane: i32, p: i32, s: i32) {
	if plane < 0 || plane >= MAX_PLANES { return }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, Parcel(p)) { return }
	b.parcels[p].garrison = Strength(s)
}

@(export)
cd_cut_off :: proc "contextless" (plane: i32, p: i32) -> i32 {
	return 1 if parcel_cut_off(plane, Parcel(p)) else 0
}

@(export)
cd_parcel_yield :: proc "contextless" (plane: i32, p: i32) -> i32 {
	return i32(parcel_yield(plane, Parcel(p)))
}

@(export)
cd_house_yield :: proc "contextless" (plane: i32, house: i32) -> i32 {
	return i32(house_yield(plane, HouseId(house)))
}

@(export)
cd_house_parcels :: proc "contextless" (plane: i32, house: i32) -> i32 {
	return house_parcels(plane, HouseId(house))
}

@(export)
cd_house_ground :: proc "contextless" (plane: i32, house: i32) -> i32 {
	return i32(house_ground(plane, HouseId(house)))
}

@(export)
cd_house_standing :: proc "contextless" (plane: i32, house: i32) -> i32 {
	return house_standing(plane, HouseId(house))
}

@(export)
cd_pressure :: proc "contextless" (plane: i32, p: i32) -> i32 {
	return adj_pressure(plane, Parcel(p))
}

@(export)
cd_friends :: proc "contextless" (plane: i32, p: i32) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, Parcel(p)) { return 0 }
	return adj_neighbours_held_by(plane, Parcel(p), b.parcels[p].holder)
}

@(export)
cd_turn :: proc "contextless" (plane: i32) -> i32 { return cadastre_advance(plane) }

@(export)
cd_turn_number :: proc "contextless" (plane: i32) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	return i32(g_cadastre[plane].turn)
}

@(export)
cd_settle :: proc "contextless" (
	plane: i32, p: i32, victor: i32, took: i32, ground: i32,
) -> i32 {
	return i32(cadastre_settle(plane, Parcel(p), HouseId(victor), took != 0, Ground(ground)))
}

/// The join: settle whatever the battle module currently holds onto a parcel.
/// One call, so JS cannot get the two halves out of step.
@(export)
cd_settle_battle :: proc "contextless" (plane: i32, p: i32, victor: i32) -> i32 {
	took := battle_takes_holding(g_battle)
	g := battle_ground_taken(g_battle)
	return i32(cadastre_settle(plane, Parcel(p), HouseId(victor), took, g))
}

@(export)
cd_reach :: proc "contextless" (plane: i32, from: i32, to: i32, own_only: i32) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	if from < 0 || from >= MAX_PARCELS || to < 0 || to >= MAX_PARCELS { return 0 }
	house := g_cadastre[plane].parcels[from].holder
	r := adj_reach(plane, house, own_only != 0)
	return 1 if r[from, to] > 0 else 0
}

@(export)
cd_max_parcels :: proc "contextless" () -> i32 { return MAX_PARCELS }

@(export)
cd_max_planes :: proc "contextless" () -> i32 { return MAX_PLANES }

@(export)
cd_right_yield :: proc "contextless" (r: i32) -> i32 {
	if r < 0 || r >= RIGHT_COUNT { return 0 }
	return right_yield[Right(u8(r))]
}

@(export)
cd_right_survives :: proc "contextless" (r: i32, u: i32) -> i32 {
	if r < 0 || r >= RIGHT_COUNT { return 0 }
	return 1 if right_survives(Right(u8(r)), Unrest(u)) else 0
}

// -----------------------------------------------------------------------------
// 8. COMPILE-TIME PROOFS
// -----------------------------------------------------------------------------

when true {
	// The matrix ceiling binds here exactly as it does in battle.odin. If
	// somebody widens the map, this is where they find out.
	#assert(MAX_PARCELS * MAX_PARCELS <= 64)
	#assert(MAX_PLANES == 9)
	#assert(RIGHT_COUNT == 6)
	// A mint must be the richest right, or there is no reason to fight for one.
	#assert(RIGHT_YIELD[.Mint] > RIGHT_YIELD[.Toll])
	#assert(RIGHT_YIELD[.Mint] > RIGHT_YIELD[.Warren])
	// Sanctuary must survive ANY unrest — that is what makes it sanctuary.
	#assert(RIGHT_UNREST_FLOOR[.Sanctuary] >= 100)
	// The levy must be the first thing to fail. An angry parcel stops giving
	// you men long before it stops giving you money, which is the pressure
	// that makes unrest matter.
	#assert(RIGHT_UNREST_FLOOR[.Levy] < RIGHT_UNREST_FLOOR[.Toll])
	#assert(RIGHT_UNREST_FLOOR[.Levy] < RIGHT_UNREST_FLOOR[.Mint])
	#assert(RIGHT_UNREST_FLOOR[.Levy] < RIGHT_UNREST_FLOOR[.Warren])
}

// -----------------------------------------------------------------------------
// 9. RUNTIME CHECKS
// -----------------------------------------------------------------------------

/// Borders must be symmetric no matter how they were set.
@(export)
cd_check_borders_symmetric :: proc "contextless" () -> i32 {
	cd_reset(0)
	cd_add(0, 1, 0, 10, 1)
	cd_add(0, 1, 0, 10, 0)
	cd_add(0, 2, 0, 10, 1)
	cd_border(0, 0, 1)
	cd_border(0, 1, 2)
	for a in 0 ..< 3 {
		for b in 0 ..< 3 {
			if cd_borders(0, i32(a), i32(b)) != cd_borders(0, i32(b), i32(a)) { return 0 }
		}
	}
	// And a parcel never borders itself.
	if cd_borders(0, 1, 1) != 0 { return 0 }
	return 1
}

/// THE CENTRAL RULE. A parcel with no corridor home is cut off and pays
/// nothing, however rich it is.
@(export)
cd_check_cut_off_pays_nothing :: proc "contextless" () -> i32 {
	cd_reset(1)
	// 0 = our seat, 1 = an enemy wedge, 2 = our rich mine beyond it.
	cd_add(1, 1, 0, 10, 1)
	cd_add(1, 2, 0, 10, 0)
	cd_add(1, 1, 1 << 3, 10, 0)   // Mint
	cd_border(1, 0, 1)
	cd_border(1, 1, 2)
	// The mine is rich and unreachable.
	if cd_cut_off(1, 2) != 1 { return 0 }
	if cd_parcel_yield(1, 2) != 0 { return 0 }
	// Now take the wedge. The corridor opens and the mine pays.
	cd_settle(1, 1, 1, 1, 4)
	if cd_cut_off(1, 2) != 0 { return 0 }
	if cd_parcel_yield(1, 2) <= 0 { return 0 }
	return 1
}

/// A seat is never cut off from itself.
@(export)
cd_check_seat_never_cut_off :: proc "contextless" () -> i32 {
	cd_reset(2)
	cd_add(2, 1, 0x3f, 10, 1)
	cd_add(2, 2, 0, 10, 0)
	cd_border(2, 0, 1)
	if cd_cut_off(2, 0) != 0 { return 0 }
	if cd_parcel_yield(2, 0) <= 0 { return 0 }
	return 1
}

/// A house with no seat on the plane holds everything by force and is cut off
/// everywhere — the invader's position, and it should feel like one.
@(export)
cd_check_seatless_is_cut_off :: proc "contextless" () -> i32 {
	cd_reset(3)
	cd_add(3, 4, 0x3f, 10, 0)   // house 4, no seat anywhere
	cd_add(3, 4, 0x3f, 10, 0)
	cd_border(3, 0, 1)
	if cd_cut_off(3, 0) != 1 { return 0 }
	if cd_house_yield(3, 4) != 0 { return 0 }
	return 1
}

/// Unrest silences rights in the right ORDER: the levy first, sanctuary never.
@(export)
cd_check_unrest_order :: proc "contextless" () -> i32 {
	// At unrest 45 the levy is gone and the toll is not.
	if cd_right_survives(1, 45) != 0 { return 0 }   // Levy
	if cd_right_survives(0, 45) != 1 { return 0 }   // Toll
	// At 99, only sanctuary is left.
	for r in 0 ..< RIGHT_COUNT {
		expect: i32 = 1 if r == 4 else 0
		if cd_right_survives(i32(r), 99) != expect { return 0 }
	}
	return 1
}

/// Taking ground makes a parcel angry, and it stays angry.
@(export)
cd_check_conquest_costs :: proc "contextless" () -> i32 {
	cd_reset(4)
	cd_add(4, 1, 0x3f, 10, 1)
	cd_add(4, 2, 0x3f, 10, 0)
	cd_border(4, 0, 1)
	before := cd_unrest(4, 1)
	cd_settle(4, 1, 1, 1, 6)
	if cd_holder(4, 1) != 1 { return 0 }
	if cd_unrest(4, 1) <= before { return 0 }
	if cd_unrest(4, 1) < 50 { return 0 }
	return 1
}

/// A victor who cannot hold ground takes NOTHING — the wing-kind system's
/// whole reason for existing, checked across the module boundary.
@(export)
cd_check_flyers_change_no_map :: proc "contextless" () -> i32 {
	cd_reset(5)
	cd_add(5, 1, 0x3f, 10, 1)
	cd_add(5, 2, 0x3f, 10, 0)
	cd_border(5, 0, 1)

	// House 1 attacks with flyers only and wins the field.
	bt_reset(1, 2)
	bt_add_attacker(2, 4, 0, 400)
	bt_add_attacker(2, 4, 0, 400)
	bt_add_defender(4, 0, 1, 40)
	if bt_open(5, 3) != 0 { return 0 }
	if bt_run(12) != 1 { return 0 }

	cd_settle_battle(5, 1, 1)
	// Won the battle, took no land.
	if cd_holder(5, 1) != 2 { return 0 }
	// But everyone noticed.
	if cd_unrest(5, 1) <= 0 { return 0 }
	return 1
}

/// The same battle fought with FOOT does change the map.
@(export)
cd_check_foot_changes_the_map :: proc "contextless" () -> i32 {
	cd_reset(6)
	cd_add(6, 1, 0x3f, 10, 1)
	cd_add(6, 2, 0x3f, 10, 0)
	cd_border(6, 0, 1)

	bt_reset(1, 2)
	bt_add_attacker(0, 0, 0, 400)
	bt_add_attacker(0, 0, 0, 400)
	bt_add_defender(4, 0, 1, 30)
	if bt_open(6, 3) != 0 { return 0 }
	if bt_run(12) != 1 { return 0 }

	cd_settle_battle(6, 1, 1)
	return 1 if cd_holder(6, 1) == 1 else 0
}

/// A parcel at maximum unrest revolts to whoever presses hardest — and a tie
/// flips nothing, so the outcome cannot depend on registration order.
@(export)
cd_check_revolt :: proc "contextless" () -> i32 {
	cd_reset(7)
	cd_add(7, 1, 0, 10, 1)      // 0: house 1 seat
	cd_add(7, 1, 0, 10, 0)      // 1: house 1, about to revolt
	cd_add(7, 2, 0, 10, 0)      // 2: house 2
	cd_add(7, 2, 0, 10, 0)      // 3: house 2
	cd_border(7, 0, 1)
	cd_border(7, 1, 2)
	cd_border(7, 1, 3)
	cd_set_unrest(7, 1, 100)
	cd_turn(7)
	// Two house-2 neighbours against one house-1: it goes to house 2.
	if cd_holder(7, 1) != 2 { return 0 }
	// And it is relieved, not content.
	if cd_unrest(7, 1) == 0 { return 0 }
	return 1
}

/// A tied revolt flips nothing.
@(export)
cd_check_tied_revolt_holds :: proc "contextless" () -> i32 {
	cd_reset(8)
	cd_add(8, 1, 0, 10, 1)
	cd_add(8, 1, 0, 10, 0)
	cd_add(8, 2, 0, 10, 0)
	cd_add(8, 3, 0, 10, 0)
	cd_border(8, 1, 2)
	cd_border(8, 1, 3)
	cd_set_unrest(8, 1, 100)
	cd_turn(8)
	return 1 if cd_holder(8, 1) == 1 else 0
}

/// A garrison and friendly neighbours calm a parcel; isolation inflames it.
@(export)
cd_check_unrest_moves_both_ways :: proc "contextless" () -> i32 {
	cd_reset(0)
	cd_add(0, 1, 0, 10, 1)
	cd_add(0, 1, 0, 10, 0)
	cd_border(0, 0, 1)
	cd_set_unrest(0, 1, 50)
	cd_set_garrison(0, 1, 400)
	cd_turn(0)
	calmed := cd_unrest(0, 1) < 50

	cd_reset(1)
	cd_add(1, 1, 0, 10, 1)
	cd_add(1, 1, 0, 10, 0)
	cd_add(1, 2, 0, 10, 0)
	cd_add(1, 3, 0, 10, 0)
	cd_border(1, 1, 2)
	cd_border(1, 1, 3)
	cd_set_unrest(1, 1, 10)
	cd_turn(1)
	// Cut off from its seat and pressed on both sides.
	inflamed := cd_unrest(1, 1) > 10

	return 1 if calmed && inflamed else 0
}

/// Reachability must be reflexive and symmetric on an undirected map.
@(export)
cd_check_reach_consistent :: proc "contextless" () -> i32 {
	cd_reset(2)
	for _ in 0 ..< 5 { cd_add(2, 1, 0, 10, 0) }
	cd_border(2, 0, 1)
	cd_border(2, 1, 2)
	cd_border(2, 3, 4)
	for a in 0 ..< 5 {
		if cd_reach(2, i32(a), i32(a), 1) != 1 { return 0 }
		for b in 0 ..< 5 {
			if cd_reach(2, i32(a), i32(b), 1) != cd_reach(2, i32(b), i32(a), 1) { return 0 }
		}
	}
	// 0 reaches 2 through 1, and reaches 3 not at all.
	if cd_reach(2, 0, 2, 1) != 1 { return 0 }
	if cd_reach(2, 0, 3, 1) != 0 { return 0 }
	return 1
}

/// Cut-off land is a LIABILITY. A house holding more but reaching less must
/// score worse — otherwise there is no reason ever to consolidate.
@(export)
cd_check_cut_off_land_is_a_liability :: proc "contextless" () -> i32 {
	// Compact: two connected parcels.
	cd_reset(3)
	cd_add(3, 1, 1, 10, 1)
	cd_add(3, 1, 1, 10, 0)
	cd_border(3, 0, 1)
	compact := cd_house_standing(3, 1)

	// Sprawling: three parcels, two of them stranded behind an enemy.
	cd_reset(4)
	cd_add(4, 1, 1, 10, 1)
	cd_add(4, 2, 1, 10, 0)
	cd_add(4, 1, 1, 10, 0)
	cd_add(4, 1, 1, 10, 0)
	cd_border(4, 0, 1)
	cd_border(4, 1, 2)
	cd_border(4, 2, 3)
	sprawl := cd_house_standing(4, 1)

	// More land, less standing.
	if cd_house_parcels(4, 1) <= cd_house_parcels(3, 1) { return 0 }
	return 1 if sprawl < compact else 0
}

@(export)
cd_check_all :: proc "contextless" () -> i32 {
	return cd_check_borders_symmetric() +
		cd_check_cut_off_pays_nothing() +
		cd_check_seat_never_cut_off() +
		cd_check_seatless_is_cut_off() +
		cd_check_unrest_order() +
		cd_check_conquest_costs() +
		cd_check_flyers_change_no_map() +
		cd_check_foot_changes_the_map() +
		cd_check_revolt() +
		cd_check_tied_revolt_holds() +
		cd_check_unrest_moves_both_ways() +
		cd_check_reach_consistent() +
		cd_check_cut_off_land_is_a_liability()
}

@(export)
cd_check_count :: proc "contextless" () -> i32 { return 13 }
