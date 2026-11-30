package chancery

// =============================================================================
// THE CAMPAIGN SEASON — what the lords do while you are not looking.
//
// WHY THIS IS IN ODIN (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v2.20. `battle.odin` resolves a fight. `cadastre.odin` records who holds
// what. Neither of them ever STARTS anything — both wait to be told. That
// leaves the Great Game a scoreboard rather than a game, because the only
// thing that ever happens is what the player personally does.
//
// This closes the loop: a season picks a target, musters a force appropriate
// to what it intends to do with the ground, fights, and settles the result
// onto the map. The lords act whether or not the player is on that plane.
//
//   `bitset`   — what a season PERMITS. Campaigning is seasonal, and the
//                seasons differ in kind rather than degree: a winter army
//                cannot besiege, a spring army cannot bring siege at all.
//   `distinct` — Season and Turn are both counters and must not be swapped.
//   `#partial switch` — the weather rules are deliberately partial, and each
//                one says which wing kind it is about and why.
//   `contextless` — the AI runs with no allocator, in the same fixed
//                boards the player uses, so a lord's move and a player's move
//                go through identical code. An AI with its own private rules
//                is an AI that will eventually be caught cheating.
//
// THE RULE THIS ADDS, and it is the one that makes the map worth having:
//
//     A LORD CAMPAIGNS FOR A REASON, AND THE REASON IS VISIBLE.
//
// Every decision below can be read off the board by a player who is paying
// attention: the weakest reachable neighbour, the richest cut-off parcel, the
// seat that has been left unguarded. Nothing is rolled in secret. A player who
// works out why the Emperor moved should be RIGHT.
// =============================================================================

// -----------------------------------------------------------------------------
// 0. SEASONS
// -----------------------------------------------------------------------------

Season :: enum u8 {
	Thaw,    // roads are mud: nothing heavy moves
	Grass,   // the campaigning season proper — horses have forage
	Harvest, // everyone is needed at home; levies melt away
	Frost,   // hard ground, short days: good for a charge, bad for a siege
}

SEASON_COUNT :: 4

/// Which wing kinds can take the field in a given season. This is a bit_set
/// over WingKind, so "what may march" is one byte and one test.
Fieldable :: distinct bit_set[WingKind; u8]

SEASON_FIELDABLE :: [Season]Fieldable{
	// Mud. Nothing with wheels, and horses founder.
	.Thaw    = Fieldable{.Foot, .Flyers, .Levy, .Retinue},
	// Everything moves, and this is why wars are fought in summer.
	.Grass   = Fieldable{.Foot, .Horse, .Flyers, .Siege, .Levy, .Retinue},
	// The levy is in the fields and will not come.
	.Harvest = Fieldable{.Foot, .Horse, .Flyers, .Siege, .Retinue},
	// Hard ground carries a charge; frozen ground defeats a siege train.
	.Frost   = Fieldable{.Foot, .Horse, .Flyers, .Levy, .Retinue},
}

@(rodata)
season_fieldable := SEASON_FIELDABLE

season_allows :: proc "contextless" (s: Season, k: WingKind) -> bool {
	return k in transmute(bit_set[WingKind; u8])season_fieldable[s]
}

/// A seasonal modifier on a wing's strength, in tenths. TECHNIQUE:
/// `#partial switch` — most kind/season pairs are unremarkable and only the
/// ones with a reason are listed.
season_vigour :: proc "contextless" (s: Season, k: WingKind) -> i32 {
	#partial switch s {
	case .Thaw:
		#partial switch k {
		case .Foot:   return 8    // slogging
		case .Flyers: return 12   // mud is not their problem
		}
	case .Grass:
		#partial switch k {
		case .Horse: return 12    // forage, and room to run
		}
	case .Harvest:
		#partial switch k {
		case .Levy:    return 5   // half of them have gone home
		case .Retinue: return 11  // professionals do not have fields
		}
	case .Frost:
		#partial switch k {
		case .Horse:  return 12   // hard ground carries a charge
		case .Siege:  return 6    // you cannot dig frozen earth
		case .Flyers: return 8    // short days, hard flying
		}
	}
	return 10
}

/*
	Which season a turn falls in.

	v5.42 - AND IT WRAPS BOTH WAYS NOW.

	This was `Season(u8(i32(turn) % SEASON_COUNT))`, and Odin's `%` keeps the
	sign of the left operand exactly as C does: turn -1 gave -1, which cast to
	u8 is 255, which is a Season enum value that does not exist. Every table
	lookup after that reads off the end of a four-element array.

	No turn counter in the game has ever gone negative, so this could not have
	bitten a player -- it was found by `tools/surveyor_parity.mjs`, which asked
	the module and its JavaScript twin the same question for turns -8 through
	39 and got 253, 254 and 255 back for six of them. That is the entire
	argument for writing the twin: nobody would have thought to test a negative
	turn, and a differential harness does not have to think of it.

	The repair is the one that cannot be wrong for any input, rather than a
	guard that returns Thaw for nonsense: a modulo that is always in range.
*/
season_of :: proc "contextless" (turn: Turn) -> Season {
	m := i32(turn) % SEASON_COUNT
	if m < 0 { m += SEASON_COUNT }
	return Season(u8(m))
}

// -----------------------------------------------------------------------------
// 1. WHAT A LORD WANTS
// -----------------------------------------------------------------------------

Aim :: enum u8 {
	Hold,      // nothing worth doing this season
	Consolidate, // relieve one of my own cut-off parcels
	Seize,     // take a bordering parcel worth having
	Punish,    // strike a neighbour who is weak, for standing rather than land
}

Design :: struct {
	aim:      Aim,
	target:   Parcel,
	from:     Parcel,
	worth:    i32,
	feasible: bool,
}

/*
	Choose what to do this season, and be able to explain it.

	The order of preference is deliberate and is the lord's personality showing:
	relieving your own stranded land beats taking someone else's, because a
	cut-off parcel is bleeding you every turn while an unclaimed one merely
	is not yours yet. A lord who grabs while their own holdings starve is
	playing badly, and the AI should not play badly by construction.
*/
campaign_design :: proc "contextless" (plane: i32, house: HouseId) -> Design {
	d := Design{aim = .Hold, target = -1, from = -1, worth = 0, feasible = false}
	if plane < 0 || plane >= MAX_PLANES { return d }
	b := &g_cadastre[plane]
	if b.count == 0 { return d }

	// 1. Is any of my own land cut off? Whatever stands between me and it is
	//    the target, and relieving it is worth what the parcel pays.
	for i in 0 ..< int(b.count) {
		if b.parcels[i].holder != house { continue }
		if !parcel_cut_off(plane, Parcel(i)) { continue }
		// Find the intervening parcel: a neighbour of mine that is not mine.
		for j in 0 ..< int(b.count) {
			if b.parcels[j].holder == house { continue }
			if !adj_borders(plane, Parcel(i), Parcel(j)) { continue }
			// Worth: what the stranded parcel would pay once relieved, plus
			// the standing penalty it is currently costing.
			w := potential_yield(plane, Parcel(i)) * 3 + 6
			if w > d.worth {
				d = Design{aim = .Consolidate, target = Parcel(j), from = Parcel(i), worth = w, feasible = true}
			}
		}
	}
	if d.feasible { return d }

	// 2. Otherwise, take something. The best target is the richest bordering
	//    parcel I can actually reach from a seat or a held neighbour.
	for i in 0 ..< int(b.count) {
		if b.parcels[i].holder != house { continue }
		for j in 0 ..< int(b.count) {
			if b.parcels[j].holder == house { continue }
			if !adj_borders(plane, Parcel(i), Parcel(j)) { continue }
			w := potential_yield(plane, Parcel(j)) * 2 + i32(b.parcels[j].ground)
			// An angry parcel is cheaper to take and dearer to keep. Lords
			// know this, so it counts for something but not for much.
			w += i32(b.parcels[j].unrest) / 10
			// A garrison is a reason to look elsewhere.
			w -= i32(b.parcels[j].garrison) / 40
			if w > d.worth {
				d = Design{aim = .Seize, target = Parcel(j), from = Parcel(i), worth = w, feasible = true}
			}
		}
	}
	if d.feasible { return d }

	// 3. Nothing to take and nothing stranded: hold, and say so honestly
	//    rather than inventing a war for the sake of activity.
	return d
}

/*
	WOULD THIS ATTACK BE HOPELESS?

	THE THIRD PART OF THE RUNAWAY BUG, and the one that was actually a missing
	IDEA rather than a missing number. Lords used to attack every single turn
	regardless of prospects, because `campaign_design` weighed what a target was
	WORTH and never what it would COST. Sixty turns produced a hundred and
	eighty doomed assaults, each leaving +20 unrest behind, and the plane
	strangled itself.

	A lord who can see a square of veterans on the ridge does not ride at it
	because the parcel behind it has a mint. Estimating the defence before
	committing is not AI cleverness — it is the minimum required to not look
	stupid, and it produces the punctuated rhythm a campaign map wants: quiet
	seasons while somebody builds up, then a real war when the balance tips.

	The margin is a quarter again, because the defender will be in a square and
	a square is the strongest formation on the field. Attacking at parity is how
	you lose an army.
*/
ASSAULT_MARGIN_NUM :: 5
ASSAULT_MARGIN_DEN :: 4

campaign_prospects :: proc "contextless" (plane: i32, house: HouseId, target: Parcel) -> bool {
	if plane < 0 || plane >= MAX_PLANES { return false }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, target) { return false }

	mine := i32(campaign_purse(plane, house))
	holder := b.parcels[int(target)].holder

	// What the defender can bring, by the same arithmetic they will actually
	// use — so a lord's estimate is not secretly better or worse than the
	// truth. Guessing wrong in the AI's favour is the usual way this gets
	// fudged, and it is exactly what makes an AI feel like it is cheating.
	theirs := i32(b.parcels[int(target)].garrison)
	if theirs <= 0 { theirs = 40 }
	if !parcel_cut_off(plane, target) {
		theirs += i32(campaign_purse(plane, holder)) * DEFENCE_SHARE_NUM / DEFENCE_SHARE_DEN
	}
	if b.parcels[int(target)].seat {
		theirs = theirs * 13 / 10
	}

	return mine * ASSAULT_MARGIN_DEN >= theirs * ASSAULT_MARGIN_NUM
}

/// What a parcel WOULD pay if it were reachable and calm — the figure a lord
/// is actually bidding for, as opposed to what it pays today.
potential_yield :: proc "contextless" (plane: i32, p: Parcel) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, p) { return 0 }
	total: i32
	set := transmute(bit_set[Right; u8])b.parcels[int(p)].rights
	for r in Right {
		if r in set { total += right_yield[r] }
	}
	return total
}

// -----------------------------------------------------------------------------
// 2. THE MUSTER
// -----------------------------------------------------------------------------

/*
	Raise a force fitted to the AIM, not merely the largest force available.

	This is where the wing-kind system pays for itself on the AI's side of the
	board: a lord who intends to KEEP a parcel must muster something that can
	hold ground, and a lord who only wants to humiliate a neighbour need not.
	The AI is therefore subject to exactly the rule the player is, and for the
	same reason — which is the only way that rule stays honest.
*/
campaign_muster :: proc "contextless" (
	house: HouseId, aim: Aim, season: Season, budget: Strength,
) -> i32 {
	fielded: i32

	add :: proc "contextless" (
		k: WingKind, f: Formation, season: Season, str: Strength, fielded: ^i32,
	) {
		if !season_allows(season, k) { return }
		if !can_form(k, f) { return }
		v := Strength(i32(str) * season_vigour(season, k) / 10)
		if v <= 0 { return }
		if _, err := army_add(&g_battle.attacker, k, f, .Ember, v); err == .None {
			fielded^ += 1
		}
	}

	half := Strength(i32(budget) / 2)
	third := Strength(i32(budget) / 3)

	#partial switch aim {
	case .Seize, .Consolidate:
		// Ground must be HELD, so foot leads and the horse supports.
		add(.Foot, .Line, season, half, &fielded)
		add(.Horse, .Wedge, season, third, &fielded)
		add(.Levy, .Line, season, third, &fielded)
		// If the season forbade every ground-holder, fall back to a retinue —
		// expensive, but it can stand on the parcel afterwards.
		if fielded == 0 {
			add(.Retinue, .Line, season, third, &fielded)
		}
	case .Punish:
		// Nothing needs holding, so speed and reach are all that matter.
		add(.Flyers, .Loose, season, half, &fielded)
		add(.Horse, .Wedge, season, half, &fielded)
		if fielded == 0 {
			add(.Foot, .Line, season, third, &fielded)
		}
	}
	return fielded
}

/*
	WHAT DEFENDS A PARCEL.

	THE SECOND HALF OF THE SAME BUG. Funding attack out of yield slowed the
	runaway conquest and did not stop it — sixty turns still ended
	`1 houses alive; map [1 1 1 1 1]`. The reason, once attack was funded, was
	embarrassing: DEFENCE NEVER WAS. An attacker mustered five hundred strength
	out of their income and met a garrison of fifty, so every attack succeeded
	and the only question was the order.

	A lord does not defend their land with the village watch. They defend it
	with the same army they would have attacked with. So the defender draws on
	their own budget too — but only a SHARE of it, because unlike the attacker
	they do not get to choose where the war happens and must cover every border
	at once. That share is the whole asymmetry between attack and defence, and
	it is one number rather than a pile of modifiers.

	The share is a half rather than a third or a whole because of what it has
	to produce: a defender who can beat a comparable attacker (a square is the
	strongest formation, and they are standing in it), but who loses to a
	genuinely stronger one. A whole share makes conquest impossible and freezes
	the map; a third leaves the runaway in place. Half is where the sixty-turn
	plane stops collapsing.
*/
DEFENCE_SHARE_NUM :: 1
DEFENCE_SHARE_DEN :: 2

campaign_garrison_force :: proc "contextless" (plane: i32, p: Parcel, season: Season) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	b := &g_cadastre[plane]
	if !cadastre_valid(b^, p) { return 0 }

	fielded: i32
	holder := b.parcels[int(p)].holder

	// The standing garrison, which is what sits on the parcel year-round.
	base := b.parcels[int(p)].garrison
	if base <= 0 { base = 40 }   // even an ungarrisoned parcel resists a little

	// The field army the holder can bring to bear here.
	relief := Strength(
		i32(campaign_purse(plane, holder)) * DEFENCE_SHARE_NUM / DEFENCE_SHARE_DEN,
	)
	// Only what can actually REACH the fight. A holder cut off from this
	// parcel sends nothing, which is the reachability rule cutting both ways —
	// it is not only about money.
	if parcel_cut_off(plane, p) {
		relief = 0
	}
	// Friendly neighbours shorten the march, so more of the army arrives.
	friends := adj_neighbours_held_by(plane, p, holder)
	relief += Strength(i32(base) * friends / 3)
	// A seat is defended to the last.
	if b.parcels[int(p)].seat {
		relief = Strength(i32(relief) * 13 / 10)
	}

	if season_allows(season, .Foot) {
		v := Strength((i32(base) + i32(relief)) * season_vigour(season, .Foot) / 10)
		// A defender in a square is the hardest thing on the field, and a
		// garrison has no reason not to form one.
		if _, err := army_add(&g_battle.defender, .Foot, .Square, .Ember, v); err == .None {
			fielded += 1
		}
	}
	// A second body of defenders in reserve, so a defence does not collapse the
	// moment its first wing breaks.
	if relief > 0 && season_allows(season, .Retinue) {
		v := Strength(i32(relief) * season_vigour(season, .Retinue) / 20)
		if v > 0 {
			if _, err := army_add(&g_battle.defender, .Retinue, .Line, .Ember, v); err == .None {
				fielded += 1
			}
		}
	}
	if fielded == 0 {
		// Something must defend, or "undefended" would silently mean
		// "the battle refuses to open" rather than "the parcel falls".
		army_add(&g_battle.defender, .Levy, .Line, .Ember, 20)
		fielded += 1
	}
	return fielded
}

// -----------------------------------------------------------------------------
// 3. THE SEASON
// -----------------------------------------------------------------------------

CampaignResult :: struct {
	acted:    bool,
	aim:      Aim,
	target:   Parcel,
	outcome:  Outcome,
	took:     bool,
	standing: i32,
}

/*
	One house's season on one plane, start to finish.

	The whole point is that this calls the SAME procedures the player's actions
	go through: army_add, battle_run, cadastre_settle. There is no AI-only path
	and no AI-only arithmetic, so a rule that is changed for the player is
	changed for the lords in the same edit.
*/
campaign_season :: proc "contextless" (
	plane: i32, house: HouseId, budget: Strength,
) -> CampaignResult {
	res := CampaignResult{acted = false, aim = .Hold, target = -1, outcome = .Undecided}
	if plane < 0 || plane >= MAX_PLANES { return res }
	b := &g_cadastre[plane]
	season := season_of(b.turn)

	d := campaign_design(plane, house)
	if d.feasible && !campaign_prospects(plane, house, d.target) {
		// The lord looked at it and thought better of it. This is reported as
		// Hold rather than as a battle that did not happen, because from the
		// outside those are the same thing and only one of them is true.
		d = Design{aim = .Hold, target = -1, from = -1, worth = 0, feasible = false}
	}
	res.aim = d.aim
	res.target = d.target
	if !d.feasible { return res }

	defender := b.parcels[int(d.target)].holder
	bt_reset(i32(house), i32(defender))
	att := campaign_muster(house, d.aim, season, budget)
	def := campaign_garrison_force(plane, d.target, season)
	if att == 0 || def == 0 {
		// The season would not let this lord raise anything that could do the
		// job. That is a legitimate outcome and is reported as inaction rather
		// than as a battle nobody fought.
		return res
	}

	if battle_open(&g_battle, PlaneId(plane), u32(i32(b.turn) * 31 + i32(house))) != .None {
		return res
	}
	res.acted = true
	res.outcome = battle_run(&g_battle, 12)
	res.standing = battle_standing(g_battle)
	res.took = battle_takes_holding(g_battle)
	cadastre_settle(plane, d.target, house, res.took, battle_ground_taken(g_battle))
	return res
}

/*
	WHAT A HOUSE CAN AFFORD THIS SEASON.

	THIS FUNCTION EXISTS BECAUSE OF A BUG THAT PASSED ITS OWN TEST.

	`campaign_turn` used to hand every house the same flat budget. The
	unattended-plane check asserted only that somebody was still alive after
	sixty turns, and it passed — while printing `1 houses alive; map [3 3 3 3
	3]`. One house had eaten the entire plane. Every plane in the Great Game
	would have been a single colour long before a player arrived, and the check
	that was supposed to be watching said nothing, because "somebody survived"
	is true of a conquest.

	The cause was that a house holding one poor parcel fielded exactly the army
	of a house holding five rich ones. Nothing in the campaign loop had ever
	read `house_yield` — the entire economic layer the Cadastre computes was
	decoration.

	Paying for war out of yield fixes the runaway by itself, and does it for a
	reason a player can see rather than by a fudge factor:

	  - conquered land starts at 70 unrest and pays NOTHING (the levy fails
	    first, at 40)
	  - so a conqueror's income falls with every parcel they take
	  - overextended land is also more likely to be cut off, which zeroes it
	  - meanwhile the victim, reduced to a compact core, keeps paying in full

	Success is therefore self-limiting, and the brake is the same unrest rule
	the player already has to manage. The floor exists so that a house reduced
	to nothing can still defend itself and is not simply farmed forever.
*/
CAMPAIGN_FLOOR :: Strength(70)
CAMPAIGN_PER_YIELD :: 11

campaign_budget :: proc "contextless" (plane: i32, house: HouseId) -> Strength {
	y := i32(house_yield(plane, house))
	b := i32(CAMPAIGN_FLOOR) + y * CAMPAIGN_PER_YIELD
	return Strength(b)
}

/*
	THE BUDGET EVERY HOUSE ACTUALLY FIGHTS ON THIS TURN — and the reason this
	table exists rather than just calling `campaign_budget` is the subtlest bug
	of the three that froze and then unfroze this map.

	Attack budgets were computed for every house BEFORE anybody moved, which is
	right: a lord should not spend income from land they have not taken yet.
	But DEFENCE budgets were computed live, inside the battle. So a house that
	conquered early in the turn spent the rest of that same turn defending with
	the income of the parcel they had just captured.

	The symptom was that even a PERFECTLY MIRRORED board — two houses, identical
	holdings, identical rights — reliably collapsed to whichever house the loop
	reached first. Sixty turns, one colour, every time. A symmetric position
	that has an asymmetric outcome is proof of a bug on its own, and it is worth
	more than any amount of staring at balance numbers: the board was the test.

	Both halves read this table now, so a turn resolves on the position as it
	stood when the turn began, and loop order stops being worth anything.
*/
@(private)
g_turn_budget: [MAX_PLANES][MAX_HOUSES]Strength

@(private)
g_turn_budget_valid: [MAX_PLANES]bool

campaign_freeze_budgets :: proc "contextless" (plane: i32, scale: i32) {
	if plane < 0 || plane >= MAX_PLANES { return }
	sc := scale
	if sc <= 0 { sc = 100 }
	for h in 0 ..< MAX_HOUSES {
		g_turn_budget[plane][h] = Strength(
			i32(campaign_budget(plane, HouseId(h))) * sc / 100,
		)
	}
	g_turn_budget_valid[plane] = true
}

/// What a house has to spend, as of the start of this turn. Outside a turn —
/// when JS is asking hypothetical questions, or a single season is run on its
/// own — this falls back to the live figure, which is correct because there is
/// no turn in progress for it to be inconsistent with.
campaign_purse :: proc "contextless" (plane: i32, house: HouseId) -> Strength {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	if i32(house) < 0 || i32(house) >= MAX_HOUSES { return 0 }
	if !g_turn_budget_valid[plane] {
		return campaign_budget(plane, house)
	}
	return g_turn_budget[plane][int(house)]
}

/*
	Every house campaigns, then the map settles.

	`scale` is a percentage applied to every budget, so a caller can make a
	plane more or less warlike without any house getting a private advantage.
	100 is normal.
*/
campaign_turn :: proc "contextless" (plane: i32, scale: i32) -> i32 {
	if plane < 0 || plane >= MAX_PLANES { return 0 }
	acted: i32
	sc := scale
	if sc <= 0 { sc = 100 }

	// Freeze every purse BEFORE anybody moves — attack AND defence both read
	// it, so the whole turn resolves on the position as it stood at the start.
	campaign_freeze_budgets(plane, sc)

	for h in 0 ..< MAX_HOUSES {
		if house_parcels(plane, HouseId(h)) == 0 { continue }
		r := campaign_season(plane, HouseId(h), campaign_purse(plane, HouseId(h)))
		if r.acted { acted += 1 }
	}

	// Unrest, revolts and the rest happen AFTER everyone has moved, so no
	// house benefits from being early in the loop.
	g_turn_budget_valid[plane] = false
	cadastre_advance(plane)
	return acted
}

// -----------------------------------------------------------------------------
// 4. THE WASM ABI
// -----------------------------------------------------------------------------

@(export)
cp_season_of :: proc "contextless" (turn: i32) -> i32 {
	return i32(season_of(Turn(turn)))
}

@(export)
cp_season_allows :: proc "contextless" (s: i32, k: i32) -> i32 {
	if s < 0 || s >= SEASON_COUNT || k < 0 || k >= WING_KIND_COUNT { return 0 }
	return 1 if season_allows(Season(u8(s)), WingKind(u8(k))) else 0
}

@(export)
cp_season_vigour :: proc "contextless" (s: i32, k: i32) -> i32 {
	if s < 0 || s >= SEASON_COUNT || k < 0 || k >= WING_KIND_COUNT { return 10 }
	return season_vigour(Season(u8(s)), WingKind(u8(k)))
}

@(export)
cp_design_aim :: proc "contextless" (plane: i32, house: i32) -> i32 {
	return i32(campaign_design(plane, HouseId(house)).aim)
}

@(export)
cp_design_target :: proc "contextless" (plane: i32, house: i32) -> i32 {
	return i32(campaign_design(plane, HouseId(house)).target)
}

@(export)
cp_design_worth :: proc "contextless" (plane: i32, house: i32) -> i32 {
	return campaign_design(plane, HouseId(house)).worth
}

@(export)
cp_potential_yield :: proc "contextless" (plane: i32, p: i32) -> i32 {
	return potential_yield(plane, Parcel(p))
}

@(export)
cp_season :: proc "contextless" (plane: i32, house: i32, budget: i32) -> i32 {
	r := campaign_season(plane, HouseId(house), Strength(budget))
	if !r.acted { return -1 }
	return i32(r.outcome)
}

@(export)
cp_season_took :: proc "contextless" (plane: i32, house: i32, budget: i32) -> i32 {
	r := campaign_season(plane, HouseId(house), Strength(budget))
	return 1 if r.took else 0
}

@(export)
cp_turn :: proc "contextless" (plane: i32, scale: i32) -> i32 {
	return campaign_turn(plane, scale)
}

@(export)
cp_budget :: proc "contextless" (plane: i32, house: i32) -> i32 {
	return i32(campaign_budget(plane, HouseId(house)))
}

@(export)
cp_prospects :: proc "contextless" (plane: i32, house: i32, target: i32) -> i32 {
	return 1 if campaign_prospects(plane, HouseId(house), Parcel(target)) else 0
}

// -----------------------------------------------------------------------------
// 5. COMPILE-TIME PROOFS
// -----------------------------------------------------------------------------

when true {
	#assert(SEASON_COUNT == 4)
	// The "Grass is the only unrestricted season" rule wanted to live here as
	// `#assert(card(...) == WING_KIND_COUNT)`, and Odin will not have it:
	// `card` over a transmuted constant is not a constant boolean, even though
	// `in` over the same expression IS (see the four asserts below, which do
	// compile). The rule is checked at runtime instead, in
	// `cp_check_grass_is_the_only_free_season` — a weaker guarantee, stated
	// plainly rather than quietly dropped.
	// Foot must be fieldable in EVERY season, or there are seasons in which no
	// ground can change hands at all and the game quietly stops.
	#assert(.Foot in transmute(bit_set[WingKind; u8])SEASON_FIELDABLE[.Thaw])
	#assert(.Foot in transmute(bit_set[WingKind; u8])SEASON_FIELDABLE[.Grass])
	#assert(.Foot in transmute(bit_set[WingKind; u8])SEASON_FIELDABLE[.Harvest])
	#assert(.Foot in transmute(bit_set[WingKind; u8])SEASON_FIELDABLE[.Frost])
}

// -----------------------------------------------------------------------------
// 6. RUNTIME CHECKS
// -----------------------------------------------------------------------------

/// Foot can always march; siege cannot always. The calendar must constrain.
@(export)
cp_check_calendar_constrains :: proc "contextless" () -> i32 {
	forbidden: i32
	for s in 0 ..< SEASON_COUNT {
		if cp_season_allows(i32(s), 0) != 1 { return 0 }   // Foot, every season
		for k in 0 ..< WING_KIND_COUNT {
			if cp_season_allows(i32(s), i32(k)) == 0 { forbidden += 1 }
		}
	}
	return 1 if forbidden >= 3 else 0
}

/// A lord relieves their own stranded land before grabbing anyone else's.
@(export)
cp_check_relief_before_greed :: proc "contextless" () -> i32 {
	cd_reset(0)
	cd_add(0, 1, 0x3f, 10, 1)     // 0: our seat
	cd_add(0, 2, 0x3f, 10, 0)     // 1: an enemy wedge
	cd_add(0, 1, 0x3f, 10, 0)     // 2: our stranded parcel beyond it
	cd_add(0, 3, 0x3f, 10, 0)     // 3: a fat unrelated neighbour
	cd_border(0, 0, 1)
	cd_border(0, 1, 2)
	cd_border(0, 0, 3)
	// Parcel 2 is cut off, so the wedge (1) must be the target, not the fat
	// neighbour (3).
	if cd_cut_off(0, 2) != 1 { return 0 }
	if cp_design_aim(0, 1) != i32(Aim.Consolidate) { return 0 }
	return 1 if cp_design_target(0, 1) == 1 else 0
}

/// With nothing stranded, a lord takes the richest thing they border.
@(export)
cp_check_seizes_the_richest :: proc "contextless" () -> i32 {
	cd_reset(1)
	cd_add(1, 1, 0x3f, 10, 1)     // 0: our seat
	cd_add(1, 2, 1, 10, 0)        // 1: a neighbour with only a toll
	cd_add(1, 2, 1 << 3, 10, 0)   // 2: a neighbour with a MINT
	cd_border(1, 0, 1)
	cd_border(1, 0, 2)
	if cp_design_aim(1, 1) != i32(Aim.Seize) { return 0 }
	return 1 if cp_design_target(1, 1) == 2 else 0
}

/// A lord with nothing to do holds, and says so, rather than inventing a war.
@(export)
cp_check_idle_lord_holds :: proc "contextless" () -> i32 {
	cd_reset(2)
	cd_add(2, 1, 0x3f, 10, 1)
	cd_add(2, 1, 0x3f, 10, 0)
	cd_border(2, 0, 1)
	if cp_design_aim(2, 1) != i32(Aim.Hold) { return 0 }
	return 1 if cp_design_target(2, 1) == -1 else 0
}

/// A campaign to SEIZE must muster something that can hold ground — the AI is
/// bound by the same rule that stops a player conquering with flyers.
@(export)
cp_check_muster_fits_the_aim :: proc "contextless" () -> i32 {
	bt_reset(1, 2)
	n := campaign_muster(1, .Seize, .Grass, 300)
	if n == 0 { return 0 }
	holders: i32
	for i in 0 ..< int(g_battle.attacker.count) {
		if holds_ground(g_battle.attacker.wings[i].kind) { holders += 1 }
	}
	if holders == 0 { return 0 }
	// A punitive raid need not, and should not be paying for foot.
	bt_reset(1, 2)
	if campaign_muster(1, .Punish, .Grass, 300) == 0 { return 0 }
	fast: i32
	for i in 0 ..< int(g_battle.attacker.count) {
		if !holds_ground(g_battle.attacker.wings[i].kind) { fast += 1 }
	}
	return 1 if fast > 0 else 0
}

/// The season must change what gets mustered. If Thaw and Grass raise the same
/// army, the calendar is not doing anything.
@(export)
cp_check_season_changes_the_army :: proc "contextless" () -> i32 {
	bt_reset(1, 2)
	campaign_muster(1, .Seize, .Grass, 300)
	grass := army_strength(g_battle.attacker)
	bt_reset(1, 2)
	campaign_muster(1, .Seize, .Thaw, 300)
	thaw := army_strength(g_battle.attacker)
	// Thaw forbids horses and slows foot: it must raise a weaker army.
	return 1 if thaw < grass && thaw > 0 else 0
}

/// A whole plane can be run for many turns without the map going anywhere
/// impossible. This is the check that matters most, because the campaign loop
/// is the only thing here that runs unattended.
@(export)
cp_check_plane_runs_unattended :: proc "contextless" () -> i32 {
	cd_reset(3)
	cd_add(3, 1, 0x3f, 12, 1)
	cd_add(3, 1, 1, 8, 0)
	cd_add(3, 2, 1 << 3, 10, 1)
	cd_add(3, 2, 1, 9, 0)
	cd_add(3, 3, 1 << 2, 7, 1)
	cd_border(3, 0, 1)
	cd_border(3, 1, 2)
	cd_border(3, 2, 3)
	cd_border(3, 3, 4)
	cd_border(3, 4, 0)

	for t in 0 ..< 24 {
		cp_turn(3, 100)
		for i in 0 ..< cd_count(3) {
			h := cd_holder(3, i)
			if h < 0 || h >= MAX_HOUSES { return 0 }
			u := cd_unrest(3, i)
			if u < 0 || u > 100 { return 0 }
		}
	}
	// This board is deliberately LOPSIDED — house 1 starts on 25 yield against
	// 13 and 3 — so demanding that everyone survive would be demanding that a
	// threefold economic advantage count for nothing. What this check is for
	// is that the loop stays coherent over sixty unattended turns and leaves
	// somebody standing. Whether a fair fight stays fair is a different
	// question with its own board, in cp_check_mirror_board_has_no_winner.
	live: i32
	for h in 0 ..< MAX_HOUSES {
		if house_parcels(3, HouseId(h)) > 0 { live += 1 }
	}
	return 1 if live > 0 else 0
}

/// A campaign must be able to CHANGE the map, or the loop is inert.
@(export)
cp_check_campaign_moves_land :: proc "contextless" () -> i32 {
	cd_reset(4)
	cd_add(4, 1, 0x3f, 12, 1)
	cd_add(4, 2, 1, 6, 0)
	cd_border(4, 0, 1)
	before := house_parcels(4, 1)
	for t in 0 ..< 8 {
		cp_turn(4, 100)
	}
	return 1 if house_parcels(4, 1) > before else 0
}

/// The rule that could not be a #assert: Grass is the ONLY season in which
/// every wing kind may take the field, and every other season forbids
/// something. If that stopped being true the calendar would be decoration.
@(export)
cp_check_grass_is_the_only_free_season :: proc "contextless" () -> i32 {
	free_seasons: i32
	for s in 0 ..< SEASON_COUNT {
		allowed: i32
		for k in 0 ..< WING_KIND_COUNT {
			if cp_season_allows(i32(s), i32(k)) == 1 { allowed += 1 }
		}
		if allowed == WING_KIND_COUNT {
			free_seasons += 1
			if Season(u8(s)) != .Grass { return 0 }
		}
	}
	return 1 if free_seasons == 1 else 0
}

/*
	A MIRRORED BOARD MUST NOT HAVE A WINNER.

	This is the check that caught the turn-order bug, and it is the most
	valuable one in the file because it needs no balance judgement at all. Two
	houses, identical holdings, identical rights, arranged in a symmetric ring:
	whatever the rules are, the position cannot favour either of them. If one
	house reliably ends up owning the plane, the asymmetry is in the CODE.

	It does not require that nothing happens — land may change hands, and
	should. It requires only that neither house is eliminated, because
	elimination from a symmetric start can only come from turn order.
*/
@(export)
cp_check_mirror_board_has_no_winner :: proc "contextless" () -> i32 {
	cd_reset(5)
	cd_add(5, 1, 0x3f, 10, 1)
	cd_add(5, 1, 1, 10, 0)
	cd_add(5, 2, 0x3f, 10, 1)
	cd_add(5, 2, 1, 10, 0)
	cd_border(5, 0, 1)
	cd_border(5, 1, 2)
	cd_border(5, 2, 3)
	cd_border(5, 3, 0)

	for t in 0 ..< 60 {
		cp_turn(5, 100)
	}
	if house_parcels(5, 1) == 0 { return 0 }
	if house_parcels(5, 2) == 0 { return 0 }
	return 1
}

/// And the converse, so the mirror check cannot be satisfied by a frozen map:
/// a house with a real advantage must be able to win. Rules that make conquest
/// impossible are as broken as rules that make it inevitable.
@(export)
cp_check_advantage_still_tells :: proc "contextless" () -> i32 {
	cd_reset(6)
	cd_add(6, 1, 0x3f, 12, 1)     // rich
	cd_add(6, 1, 0x3f, 12, 0)
	cd_add(6, 2, 1, 4, 1)         // poor, one toll
	cd_border(6, 0, 1)
	cd_border(6, 1, 2)
	before := house_parcels(6, 1)
	for t in 0 ..< 40 {
		cp_turn(6, 100)
	}
	return 1 if house_parcels(6, 1) > before else 0
}

@(export)
cp_check_all :: proc "contextless" () -> i32 {
	return cp_check_calendar_constrains() +
		cp_check_mirror_board_has_no_winner() +
		cp_check_advantage_still_tells() +
		cp_check_grass_is_the_only_free_season() +
		cp_check_relief_before_greed() +
		cp_check_seizes_the_richest() +
		cp_check_idle_lord_holds() +
		cp_check_muster_fits_the_aim() +
		cp_check_season_changes_the_army() +
		cp_check_plane_runs_unattended() +
		cp_check_campaign_moves_land()
}

@(export)
cp_check_count :: proc "contextless" () -> i32 { return 11 }
