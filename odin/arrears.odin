package chancery

/*
	THE SCHEDULE OF ARREARS — what a creditor is owed, and when they stop
	waiting.

	POLYITCH-BRAG: the peristaltic pairing, v5.44.

	WHY THIS IS IN ODIN (the technique citation)
	============================================================================
	The house habit is that JavaScript is the front foot: a system is written
	there first, because JS is the language the game is discussed in. The
	peristaltic beat is the second one — the DISTILLATE, the part that is pure
	arithmetic over a fixed table, is devolved to the language that expresses it
	best, and JS keeps a twin so nothing can ever hard-depend on a module that
	might be late.

	`live/src/arrears.js` is the whole ledger: creditors with names, consequences
	that make a man walk off a map, a purse to debit. None of that belongs here.
	What belongs here is the SCHEDULE — given a kind of debt, an age, a
	goodwill and a standing, how sour is it and has the creditor acted? That is:

	  · a fixed table of ten kinds, known at compile time
	  · integer arithmetic with defined truncation
	  · no allocation, no state, no strings

	and it is asked once per debt per turn, for every debt every house on the
	board carries. Odin gives it three things JavaScript cannot:

	  `enumeratedarray` — GRACE, PATIENCE and ACT are [Obligation]T arrays, so
	                      adding a kind of debt and forgetting its patience is a
	                      COMPILE ERROR rather than an undefined at run time.
	                      This is the same defect the project has found nine
	                      times in other coats: a table that silently covers
	                      less than it claims.
	  `bit_set`         — which currencies a kind may be settled in is one byte
	                      and one test, not a string compare.
	  `#assert`         — the invariants that make the schedule mean anything
	                      (every grace positive, every patience inside the
	                      souring range) are checked by the COMPILER, so a
	                      schedule that cannot fire is not a bug anybody has to
	                      notice.

	The last of those is the one that earns its place. The JavaScript twin
	shipped with exactly that bug — `outOfPatience` compared against
	`patience + 1` while souring capped at 4, so a debt with patience 4 could
	never come due and a serjeant would have waited forever. It was caught by a
	hand-written self-check. Here it cannot compile.
*/

// -----------------------------------------------------------------------------
// 0. THE KINDS
// -----------------------------------------------------------------------------

Obligation :: enum u8 {
	Wages,
	Purchase,
	Remount,
	Toll,
	Ransom,
	Tribute,
	Dowry,
	Commission,
	Sponsorship,
	Mercenary,
}

OBLIGATION_COUNT :: 10

/*
	What a creditor DOES when patience runs out. This is the whole design: they
	are not ten flavours of one penalty, and the enum makes that structural.
*/
Redress :: enum u8 {
	Walks,      // takes his kit and his opinion of you
	Repossess,  // in the night, without waking you
	Bar,        // the way stops opening
	Shame,      // the board is told
	Seize,      // ground changes hands, and everyone agrees it may
	Annul,      // the contract fails
	Blacklist,  // offices talk to each other
	Disown,     // not owed money — owed being right about you
	Defect,     // there is always another offer
}

/*
	TECHNIQUE: enumeratedarray. Indexed BY the enum, so the compiler requires an
	entry for every kind. Add an eleventh obligation without a grace and the
	build stops; the JavaScript twin would simply have handed back `undefined`
	and treated it as zero, which is a creditor who acts on the day he agrees.
*/
GRACE :: [Obligation]i32{
	.Wages = 8, .Purchase = 6, .Remount = 10, .Toll = 3, .Ransom = 12,
	.Tribute = 4, .Dowry = 16, .Commission = 6, .Sponsorship = 20, .Mercenary = 2,
}

PATIENCE :: [Obligation]i32{
	.Wages = 4, .Purchase = 3, .Remount = 3, .Toll = 2, .Ransom = 4,
	.Tribute = 2, .Dowry = 4, .Commission = 3, .Sponsorship = 4, .Mercenary = 2,
}

ACT :: [Obligation]Redress{
	.Wages = .Walks, .Purchase = .Repossess, .Remount = .Repossess,
	.Toll = .Bar, .Ransom = .Shame, .Tribute = .Seize, .Dowry = .Annul,
	.Commission = .Blacklist, .Sponsorship = .Disown, .Mercenary = .Defect,
}

/*
	Which currency each is owed in. TECHNIQUE: bit_set — one byte, one test,
	and a kind could be settleable in either without changing the shape.
*/
Coinage :: enum u8 { Coin, Essence }
Settles :: distinct bit_set[Coinage; u8]

SETTLES :: [Obligation]Settles{
	.Wages = {.Coin}, .Purchase = {.Coin}, .Remount = {.Coin}, .Toll = {.Coin},
	.Ransom = {.Coin}, .Tribute = {.Essence}, .Dowry = {.Coin},
	.Commission = {.Coin}, .Sponsorship = {.Coin}, .Mercenary = {.Coin},
}

@(rodata) grace_of := GRACE
@(rodata) patience_of := PATIENCE
@(rodata) act_of := ACT
@(rodata) settles_in := SETTLES

/// The souring bands: paid up, owed, grumbling, sour, done waiting.
SOURING_MAX :: 4

// -----------------------------------------------------------------------------
// 1. THE SCHEDULE
// -----------------------------------------------------------------------------

/*
	How long this creditor waits before souring begins.

	Grace from the kind, plus goodwill, plus a bonus for standing — credit is
	reputational and always has been. Floored at one, because a grace of zero is
	a creditor who is angry on the day he agreed, which is not a creditor, it is
	a trap.
*/
/*
	FLOORED DIVISION, and it is not a nicety.

	Odin's `/` truncates toward zero exactly as C's does, so -40 / 12 is -3.
	JavaScript's `Math.floor(-40 / 12)` is -4. The pairing was written assuming
	those agreed and `tools/arrears_parity.mjs` found 285 disagreements out of
	12,157 on the first run, every single one of them at NEGATIVE goodwill —
	which is to say, every one of them was a creditor who thinks badly of you,
	which is the case that matters most.

	The house rule settles which is right: wasm is an optimisation and never an
	authority, so the JavaScript is the answer and this side floors. Written as
	its own procedure rather than inline, because the same sign trap is waiting
	in every future arithmetic that crosses this boundary.
*/
@(private)
floor_div :: proc "contextless" (a: i32, b: i32) -> i32 {
	q := a / b
	if (a % b != 0) && ((a < 0) != (b < 0)) { q -= 1 }
	return q
}

grace_for :: proc "contextless" (k: Obligation, goodwill: i32, standing: i32) -> i32 {
	g := grace_of[k] + floor_div(goodwill, 12)
	if standing > 0 { g += floor_div(standing, 40) }
	return 1 if g < 1 else g
}

/*
	Which souring band a debt of this age is in, 0..4.

	The step is half the grace, floored at two: a patient creditor sours slowly
	and an impatient one sours fast, from the same arithmetic and without a
	second table to keep in step with the first.
*/
souring_at :: proc "contextless" (k: Obligation, age: i32, goodwill: i32, standing: i32) -> i32 {
	g := grace_for(k, goodwill, standing)
	if age < g { return 0 }
	step := g / 2
	if step < 2 { step = 2 }
	s := 1 + floor_div(age - g, step)
	return SOURING_MAX if s > SOURING_MAX else s
}

/*
	Has this creditor stopped waiting?

	`patience` is the BAND at which they act, not a count on top of it. The
	#assert below is what makes that safe: if any patience ever exceeded
	SOURING_MAX the debt could never come due, which is exactly the bug the
	JavaScript twin shipped with and a self-check had to catch by hand.
*/
acts_at :: proc "contextless" (k: Obligation, age: i32, goodwill: i32, standing: i32) -> bool {
	return souring_at(k, age, goodwill, standing) >= patience_of[k]
}

/// The first age at which this creditor acts. What a player would want on a HUD.
due_at :: proc "contextless" (k: Obligation, goodwill: i32, standing: i32) -> i32 {
	g := grace_for(k, goodwill, standing)
	step := g / 2
	if step < 2 { step = 2 }
	need := patience_of[k]
	if need <= 1 { return g }
	return g + (need - 1) * step
}

// -----------------------------------------------------------------------------
// 2. THE COMPILER CHECKS THE THINGS THAT MAKE IT MEAN ANYTHING
// -----------------------------------------------------------------------------

#assert(len(Obligation) == OBLIGATION_COUNT)

/*
	AND THE TWO INVARIANTS THAT MAKE THE SCHEDULE MEAN ANYTHING, FOLDED.

	The first attempt at this was `#assert(schedule_is_sound())` over a proc
	that looped the table, and Odin refused it: `#assert` wants a CONSTANT
	boolean, and a proc reading @(rodata) is not one. That refusal is the
	feature. Written as folded `min`/`max` over the constant arrays it really
	is decided by the compiler, and the guarantee is the one that was wanted:

	  · NO GRACE IS ZERO. A grace of zero is a creditor who is angry on the day
	    of the bargain, which is not a creditor, it is a trap.
	  · NO PATIENCE EXCEEDS THE TOP SOURING BAND. This is the exact bug the
	    JavaScript twin shipped with — it compared against `patience + 1` while
	    souring capped at 4, so a debt with patience 4 could never come due and
	    a serjeant would have waited forever. Here it does not compile.
*/
#assert(min(
	GRACE[.Wages], GRACE[.Purchase], GRACE[.Remount], GRACE[.Toll],
	GRACE[.Ransom], GRACE[.Tribute], GRACE[.Dowry], GRACE[.Commission],
	GRACE[.Sponsorship], GRACE[.Mercenary],
) >= 1)

#assert(max(
	PATIENCE[.Wages], PATIENCE[.Purchase], PATIENCE[.Remount], PATIENCE[.Toll],
	PATIENCE[.Ransom], PATIENCE[.Tribute], PATIENCE[.Dowry], PATIENCE[.Commission],
	PATIENCE[.Sponsorship], PATIENCE[.Mercenary],
) <= SOURING_MAX)

#assert(min(
	PATIENCE[.Wages], PATIENCE[.Purchase], PATIENCE[.Remount], PATIENCE[.Toll],
	PATIENCE[.Ransom], PATIENCE[.Tribute], PATIENCE[.Dowry], PATIENCE[.Commission],
	PATIENCE[.Sponsorship], PATIENCE[.Mercenary],
) >= 1)

/// A kind that settles in nothing can never be paid off. Checked at run time
/// with the rest, because a bit_set is not foldable into a #assert.
@(private)
check_everything_can_be_settled :: proc "contextless" () -> bool {
	for k in Obligation {
		if settles_in[k] == {} { return false }
	}
	return true
}

// -----------------------------------------------------------------------------
// 3. THE WASM ABI
// -----------------------------------------------------------------------------

@(export)
ar_kind_count :: proc "contextless" () -> i32 { return OBLIGATION_COUNT }

@(export)
ar_grace :: proc "contextless" (k: i32, goodwill: i32, standing: i32) -> i32 {
	if k < 0 || k >= OBLIGATION_COUNT { return -1 }
	return grace_for(Obligation(u8(k)), goodwill, standing)
}

@(export)
ar_souring :: proc "contextless" (k: i32, age: i32, goodwill: i32, standing: i32) -> i32 {
	if k < 0 || k >= OBLIGATION_COUNT { return -1 }
	return souring_at(Obligation(u8(k)), age, goodwill, standing)
}

@(export)
ar_acts :: proc "contextless" (k: i32, age: i32, goodwill: i32, standing: i32) -> i32 {
	if k < 0 || k >= OBLIGATION_COUNT { return -1 }
	return 1 if acts_at(Obligation(u8(k)), age, goodwill, standing) else 0
}

@(export)
ar_due_at :: proc "contextless" (k: i32, goodwill: i32, standing: i32) -> i32 {
	if k < 0 || k >= OBLIGATION_COUNT { return -1 }
	return due_at(Obligation(u8(k)), goodwill, standing)
}

@(export)
ar_patience :: proc "contextless" (k: i32) -> i32 {
	if k < 0 || k >= OBLIGATION_COUNT { return -1 }
	return patience_of[Obligation(u8(k))]
}

@(export)
ar_redress :: proc "contextless" (k: i32) -> i32 {
	if k < 0 || k >= OBLIGATION_COUNT { return -1 }
	return i32(act_of[Obligation(u8(k))])
}

@(export)
ar_settles_in :: proc "contextless" (k: i32, c: i32) -> i32 {
	if k < 0 || k >= OBLIGATION_COUNT { return -1 }
	if c < 0 || c >= 2 { return 0 }
	set := transmute(bit_set[Coinage; u8])settles_in[Obligation(u8(k))]
	return 1 if Coinage(u8(c)) in set else 0
}

@(export)
ar_souring_max :: proc "contextless" () -> i32 { return SOURING_MAX }

// -----------------------------------------------------------------------------
// 4. THE MODULE'S OWN PROOFS
//
// Same shape as the Cadastre's and the campaign's: one roll-up the client can
// call, so a module whose self-tests nobody executes is not a module whose
// self-tests are a comment.
// -----------------------------------------------------------------------------

@(private)
check_grace_is_never_zero :: proc "contextless" () -> bool {
	for k in Obligation {
		if grace_for(k, -9999, -9999) < 1 { return false }
	}
	return true
}

@(private)
check_goodwill_buys_time :: proc "contextless" () -> bool {
	return grace_for(.Wages, 48, 0) > grace_for(.Wages, 0, 0)
}

@(private)
check_standing_buys_credit :: proc "contextless" () -> bool {
	return grace_for(.Wages, 0, 400) > grace_for(.Wages, 0, 0)
}

@(private)
check_ill_will_costs_time :: proc "contextless" () -> bool {
	return grace_for(.Wages, -36, 0) < grace_for(.Wages, 0, 0)
}

@(private)
check_nothing_sours_inside_grace :: proc "contextless" () -> bool {
	for k in Obligation {
		g := grace_for(k, 0, 0)
		if souring_at(k, g - 1, 0, 0) != 0 { return false }
		if souring_at(k, 0, 0, 0) != 0 { return false }
	}
	return true
}

@(private)
check_souring_only_rises :: proc "contextless" () -> bool {
	for k in Obligation {
		last: i32 = -1
		for age: i32 = 0; age < 400; age += 1 {
			s := souring_at(k, age, 0, 0)
			if s < last { return false }
			last = s
		}
	}
	return true
}

@(private)
check_souring_is_bounded :: proc "contextless" () -> bool {
	for k in Obligation {
		if souring_at(k, 100000, 0, 0) != SOURING_MAX { return false }
	}
	return true
}

/*
	THE ONE THAT MATTERS. Every kind must actually come due, eventually.

	This is the bug the JavaScript twin shipped with — a comparison against
	`patience + 1` where souring capped at 4 — and it meant a serjeant could be
	owed forever and never leave. The #assert above makes it structurally
	impossible; this proves it over the whole table anyway, because an assert
	about a constant and a sweep over behaviour are different guarantees.
*/
@(private)
check_everything_comes_due :: proc "contextless" () -> bool {
	for k in Obligation {
		found := false
		for age: i32 = 0; age < 4000; age += 1 {
			if acts_at(k, age, 0, 0) { found = true; break }
		}
		if !found { return false }
	}
	return true
}

@(private)
check_due_at_agrees_with_acts :: proc "contextless" () -> bool {
	for k in Obligation {
		d := due_at(k, 0, 0)
		if !acts_at(k, d, 0, 0) { return false }
		if d > 0 && acts_at(k, d - 1, 0, 0) { return false }
	}
	return true
}

@(private)
check_impatient_act_first :: proc "contextless" () -> bool {
	// A hired company is paid by the month and there is always somebody else
	// hiring; a patron waits longer than anybody. If that ever stops being
	// true the whole "who you borrow from is a decision" argument is gone.
	return due_at(.Mercenary, 0, 0) < due_at(.Sponsorship, 0, 0)
}

@(private)
check_every_redress_is_distinct_enough :: proc "contextless" () -> bool {
	// Not all ten differ — two kinds share Repossess on purpose — but a table
	// where fewer than six things can happen is one penalty in ten coats.
	seen: bit_set[Redress; u16]
	for k in Obligation {
		seen += {act_of[k]}
	}
	return card(seen) >= 6
}

@(private)
check_tribute_is_not_coin :: proc "contextless" () -> bool {
	coin := transmute(bit_set[Coinage; u8])settles_in[Obligation.Tribute]
	return .Essence in coin && .Coin not_in coin
}

CHECKS :: 11

@(export)
ar_check_count :: proc "contextless" () -> i32 { return CHECKS }

@(export)
ar_check_all :: proc "contextless" () -> i32 {
	n: i32
	if check_grace_is_never_zero() { n += 1 }
	if check_goodwill_buys_time() { n += 1 }
	if check_standing_buys_credit() { n += 1 }
	if check_ill_will_costs_time() { n += 1 }
	if check_nothing_sours_inside_grace() { n += 1 }
	if check_souring_only_rises() { n += 1 }
	if check_souring_is_bounded() { n += 1 }
	if check_everything_comes_due() { n += 1 }
	if check_due_at_agrees_with_acts() { n += 1 }
	if check_impatient_act_first() { n += 1 }
	if check_everything_can_be_settled() { n += 1 }
	return n
}

@(export)
ar_check_extra :: proc "contextless" () -> i32 {
	n: i32
	if check_every_redress_is_distinct_enough() { n += 1 }
	if check_tribute_is_not_coin() { n += 1 }
	return n
}
