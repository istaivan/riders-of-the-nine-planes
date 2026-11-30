// THE MARSHAL — Go says what just happened, out loud.
//
// WHY THIS IS IN GO (the technique citation — see POLYGLOT ROADMAP §--brag)
// ============================================================================
// v4.10, the peristaltic distillate of v3.90's `live/src/duel.js` and v4.00's
// `live/src/seams.js`. The job map gives Go "sentences: death lines,
// inscriptions, dispatches", and this is the newest sentence mill in the game:
// a pass in the Lists produces a fact — who aimed where, what landed, who is
// on the ground — and somebody has to SAY it, in the register of a marshal
// calling a joust in front of a crowd who paid to be there.
//
// Two mills, one file, because they are the same shape:
//
//   THE MARSHAL   calls each pass. Four aims x landed/missed x four unhorsing
//                 outcomes x foul or clean is a combinatorial table that would
//                 be sixteen nested ternaries in JS and is a `switch` here.
//   THE HERALD    announces a crossing. "So-and-so rode out of the Standing
//                 Mire into the Ash Flats by the northern pass." That sentence
//                 is what turns a lattice edge into a PLACE, and it is the
//                 difference between the world being a graph and the world
//                 being somewhere you have been.
//
// TECHNIQUES ON SHOW, and each earns its keep:
//
//	SWITCH+FALLTHROUGH  Go's switch takes no break and is the natural shape for
//	                    "what kind of pass was that" — one arm per outcome,
//	                    exhaustively, with the compiler on your side.
//	SLICEOFSLICES       the phrase tables are indexed by two axes at once (aim
//	                    x result), so a variant is added by adding a row.
//	STRINGSBUILDER-FREE the wasm buffer is a fixed array, as in main.go. TinyGo
//	                    on a freestanding target has no business allocating for
//	                    a sentence.
//	DETERMINISTIC       every choice comes from the same `mix` the C, Zig and
//	                    JS kernels use, so the same duel narrates identically
//	                    twice — which matters, because the Chronicle writes
//	                    these lines down and a replay must match the record.
//
// The JS twin (`passLine`/`verdictLine` in duel.js) stays the reference and
// always answers. This is the wider vocabulary: JS has one line per outcome,
// Go has several and picks by seed, so a long course does not repeat itself.
package main

// The four aims, in the order duel.js and rust/src/lists.rs declare them.
const (
	AimShield = 0
	AimBody   = 1
	AimHelm   = 2
	AimHorse  = 3
)

// Who went down.
const (
	DownNeither = 0
	DownYou     = 1
	DownThem    = 2
	DownBoth    = 3
)

var marshalBuf [256]byte

func writeInto(dst []byte, s string) int32 {
	n := len(s)
	if n > len(dst) {
		n = len(dst)
	}
	for i := 0; i < n; i++ {
		dst[i] = s[i]
	}
	return int32(n)
}

// ---------------------------------------------------------------------------
// WHAT A LANDED BLOW SOUNDS LIKE, by where it landed.
//
// Rows are aims; a marshal does not describe a shield-strike the way he
// describes a helm-strike, and the whole point of choosing an aim is undone if
// the game narrates them identically.
// ---------------------------------------------------------------------------
var landed = [4][]string{
	{ // shield
		"Taken clean on the shield. Sound, and worth one.",
		"The lance finds the boss and skids. One to the striker.",
		"Shield-work. Nobody is hurt and everybody saw it.",
		"On the shield, square. The safe stroke, and it scored.",
	},
	{ // body
		"Through the body. Two, and the crowd knows it.",
		"Struck full in the ribs. Two, and a long breath after.",
		"Body, and the seat held. Two.",
		"A workmanlike blow, and the ones that win courses.",
	},
	{ // helm
		"THE HELM. Three, and the head goes back.",
		"Struck at the crest and found it. Three.",
		"On the helm, and the plume comes off with it. Three.",
		"The stroke everybody came to see. Three, and rung like a bell.",
	},
	{ // horse — a foul, and never described admiringly
		"At the HORSE. The marshal's staff is already up.",
		"The lance goes low, into the beast. That will be counted.",
		"A stroke at the animal. The crowd has gone quiet.",
		"The horse takes it. Nobody in this yard will forget who did that.",
	},
}

var missed = []string{
	"Wide. The lance passes through nothing but the day.",
	"Short, and the horses are past each other before it tells.",
	"Nothing. A pass ridden and a pass wasted.",
	"The point goes by a hand's width. A hand is a mile.",
	"Missed, and the recovery is worse than the miss.",
}

var unhorsedThem = []string{
	"AND THEY ARE DOWN. The far end of the lists gets to its feet.",
	"Out of the saddle and into the sand. That is the course.",
	"Lifted clean off and set down hard. It is finished.",
	"Down, and the horse goes on without them, which is the picture that lasts.",
}

var unhorsedYou = []string{
	"And YOU are down. The ground arrives sooner than expected.",
	"Out of the seat. The sky, then the sand, in that order.",
	"Taken off the horse. It is a long walk to the rail.",
	"Down. Whatever you meant to do next, you are not doing it.",
}

var bothDown = []string{
	"BOTH DOWN. Two houses on the sand at once, and neither will speak of it.",
	"They meet and neither survives the meeting. The marshal looks at the sky.",
	"Both riders unhorsed. The heralds confer. Nobody is pleased.",
}

var fouled = []string{
	"The marshal has seen it. It will be counted at the end, and told after.",
	"A foul, and there are a thousand witnesses.",
	"The staff comes up. That stroke has a price and it is not paid here.",
}

// ---------------------------------------------------------------------------
// THE HERALD — a crossing announced.
//
// "You rode out of X into Y" is a strategic fact. Said properly it is a small
// event, and this is the difference between a lattice edge and a road you
// remember taking.
// ---------------------------------------------------------------------------
var crossings = []string{
	"The road climbs, turns once, and lets you down the other side.",
	"A day's ride, and the country changes under the hooves before it changes in the eye.",
	"The pass is narrow and somebody has kept it clear. Somebody always has.",
	"Old stones mark the border. Nobody has read them in a long while.",
	"You cross where everybody crosses. The ruts say so.",
	"The way over is barely a way. It is, however, the way.",
}

var manyWays = []string{
	"There are other roads here; this is only the one you took.",
	"Three passes within a morning's ride. This border is much used.",
	"A well-travelled march. You will not be the only one on it.",
}

var oneWay = []string{
	"One way over, and this is it. It will be this way coming back.",
	"A single pass. Whoever holds it holds the border.",
	"The only road. That is worth remembering if it ever closes.",
}

func pickFrom(seed uint32, a, b int32, table []string) string {
	if len(table) == 0 {
		return ""
	}
	return table[int(mix(seed, a, b)%uint32(len(table)))]
}

// ---------------------------------------------------------------------------
// THE WASM SURFACE — write a sentence into the buffer, return its length.
// ---------------------------------------------------------------------------

//export marshal_version
func marshal_version() int32 { return 410 }

// marshal_pass composes the whole call of one pass.
//
// The switch is the technique: one arm per outcome, exhaustively, rather than
// a ladder of ternaries that nobody can read and everybody edits.
//
//export marshal_pass
func marshal_pass(seed uint32, aim int32, landedHit int32, down int32, foul int32) int32 {
	if aim < 0 || aim > 3 {
		aim = AimBody
	}
	n := int32(0)
	if landedHit != 0 {
		n += writeInto(marshalBuf[n:], pickFrom(seed, aim, 1, landed[aim]))
	} else {
		n += writeInto(marshalBuf[n:], pickFrom(seed, aim, 2, missed))
	}
	switch down {
	case DownThem:
		n += writeInto(marshalBuf[n:], " ")
		n += writeInto(marshalBuf[n:], pickFrom(seed, aim, 3, unhorsedThem))
	case DownYou:
		n += writeInto(marshalBuf[n:], " ")
		n += writeInto(marshalBuf[n:], pickFrom(seed, aim, 4, unhorsedYou))
	case DownBoth:
		n += writeInto(marshalBuf[n:], " ")
		n += writeInto(marshalBuf[n:], pickFrom(seed, aim, 5, bothDown))
	}
	if foul != 0 {
		n += writeInto(marshalBuf[n:], " ")
		n += writeInto(marshalBuf[n:], pickFrom(seed, aim, 6, fouled))
	}
	return n
}

// marshal_crossing composes the herald's line for riding into a new section.
// `ways` is how many roads cross that border — the one fact that turns a
// crossing into a place with a character.
//
//export marshal_crossing
func marshal_crossing(seed uint32, ways int32, days int32) int32 {
	n := writeInto(marshalBuf[0:], pickFrom(seed, ways, days, crossings))
	n += writeInto(marshalBuf[n:], " ")
	if ways >= 2 {
		n += writeInto(marshalBuf[n:], pickFrom(seed, ways, 11, manyWays))
	} else {
		n += writeInto(marshalBuf[n:], pickFrom(seed, ways, 12, oneWay))
	}
	return n
}

//export marshal_byte
func marshal_byte(i int32) uint8 {
	if i < 0 || int(i) >= len(marshalBuf) {
		return 0
	}
	return marshalBuf[i]
}

// marshal_lines reports how many distinct calls exist for one aim, so the
// client can tell whether the wasm vocabulary is wider than its own.
//
//export marshal_lines
func marshal_lines(aim int32) int32 {
	if aim < 0 || aim > 3 {
		return 0
	}
	return int32(len(landed[aim]))
}

// ===========================================================================
// THE MUSTER, CALLED ALOUD — v5.51.
//
// ── AN UNORTHODOX FIX TO A DEAD BRIDGE ────────────────────────────────────
// `polyglot.js` has carried a bridge entry called `musterLances` since v3.62,
// pointing at a Go function named `MusterLances`. **That function has never
// existed.** It was written into the bridge and never into the Go, so the
// entry has fallen through to its JavaScript twin, silently, for its whole
// life — the last genuinely dead bridge in the tree.
//
// The orthodox repair is obvious and wrong: build a flat index ABI —
// `mu_begin`, `mu_house`, `mu_vassal` — push the whole house across as
// scalars, and have Go hand back an integer.
//
// It is wrong for two reasons.
//
//   1. THE NUMBER WAS NEVER GOING TO BE AUTHORITATIVE. The house rule is that
//      wasm is an optimisation and never an authority: if Go and JS disagreed
//      about how many lances answered, the JS would win. So the entire ABI
//      would exist to compute a number we would then decline to believe.
//
//   2. IT IS NOT WHAT GO IS FOR HERE. The job map gives Go the SENTENCES —
//      death lines, inscriptions, dispatches. `MusterOne` already knows the
//      interesting half of a muster and it is not the total: it is WHO DID
//      NOT COME AND WHY. Four reasons, each already written as a phrase.
//
// So the fix is to change the question. JavaScript keeps the arithmetic, which
// it was going to keep anyway, and Go is asked for the thing it is built to
// produce: a marshal calling the roll in front of a hall.
//
// And it cures two dead families at once. `marshal_*` was five dark exports
// with nothing calling them; `musterLances` was a bridge with nothing behind
// it. Pointing the second at the first leaves neither.
// ===========================================================================

// Why a vassal did not come. The order matches `WillAnswer` in retinue.go, and
// it is the wire: these cross as an integer and must not be reordered.
const (
	AbsentOther    = 0 // has found something else to be doing
	AbsentPride    = 1 // does not ride out for a border squabble
	AbsentDistance = 2 // is too far off to arrive in time
	AbsentAnswered = 3 // answered the call
)

// How a marshal opens the roll, by how well it went.
var musterFull = []string{
	"The roll is called and the roll is answered.",
	"Every name on the roll stands in the yard.",
	"They came. All of them, and early.",
}

var musterThin = []string{
	"The roll is called. It is answered thinly.",
	"The yard is emptier than the roll says it should be.",
	"Names are called that nothing answers to.",
	"The clerk reads the roll twice, which fools nobody.",
}

var musterRuin = []string{
	"The roll is called. Almost nobody is there.",
	"There are more names on that roll than men in this yard.",
	"The marshal stops reading before the end. Everyone understands why.",
}

// And how the absences are put, one per reason.
// Each stands on its own as a sentence. The first draft began them all with
// "and", which made the marshal say "Everyone understands why. and the missing
// have all been called away." A joiner is not punctuation.
var absentWhy = [][]string{
	{
		"Half the shire has discovered urgent business elsewhere.",
		"The missing have all, remarkably, been called away.",
		"Nobody who stayed home will look you in the eye afterwards.",
	},
	{
		"The grander names will not ride out for a border squabble.",
		"There are men who consider this beneath them, and who say so.",
		"Pride keeps more spears at home than fear ever has.",
	},
	{
		"The far holdings could not have arrived in time whatever they intended.",
		"Some of the missing are still on the road, and will be tomorrow.",
		"Distance has excused more absence than disloyalty ever has.",
	},
	{
		"Every name is accounted for.",
		"The clerk has nothing to write in the margin.",
		"Nobody is asked twice.",
	},
}

// marshal_muster calls the roll out loud.
//
// `lances` is what turned out, `onPaper` is what the roll says it should have
// been, `missing` is how many names went unanswered and `why` is the commonest
// reason among them. All scalars, all crossing the ABI without complaint —
// which is the other half of why this shape works and the flat-index one was
// never needed.
//
//export marshal_muster
func marshal_muster(seed uint32, lances int32, onPaper int32, missing int32, why int32) int32 {
	if why < 0 || int(why) >= len(absentWhy) {
		why = AbsentAnswered
	}
	var opener []string
	switch {
	case missing <= 0:
		opener = musterFull
	case onPaper > 0 && lances*3 < onPaper:
		opener = musterRuin
	default:
		opener = musterThin
	}
	n := writeInto(marshalBuf[0:], pickFrom(seed, lances, missing, opener))
	n += writeInto(marshalBuf[n:], " ")
	n += writeInto(marshalBuf[n:], pickFrom(seed, why, missing, absentWhy[why]))
	return n
}

// marshal_muster_reasons reports how many ways there are of not coming, so the
// client can tell whether the wasm vocabulary is wider than its own. Same
// contract as `marshal_lines`.
//
//export marshal_muster_reasons
func marshal_muster_reasons(why int32) int32 {
	if why < 0 || int(why) >= len(absentWhy) {
		return 0
	}
	return int32(len(absentWhy[why]))
}

// ---------------------------------------------------------------------------
// THE SURVEYOR'S WRIT — the parcel ceremonies, out loud. v6.66.
//
// The peristaltic distillate of the JS `parcelScene` lines in cutaway.js:
// when ground changes hands the game raises a ceremony, and each kind has a
// script. The JS twin stays the reference and always answers; this is the
// WIDER vocabulary — Go picks by seed, so the same event can be put a
// handful of ways and a long game does not hear the same writ twice.
//
// Kinds, in the order cutaway.js declares them:
//	0 promised    a lord swears to speak for you
//	1 granted     the Surveyor enters a parcel
//	2 conquered   the Lists take ground off a beaten house
//	3 lost        the board came for you
//	4 folded      new ground joined to a parcel you already hold
//
// The seed is the world's own; kind and salt make the pick stable per event.
// ---------------------------------------------------------------------------

var parcelLines = [5][]string{
	{ // promised
		"Their word is given, and the Surveyor will hear it.",
		"A promise sworn in front of witnesses, and witnesses remember.",
		"The lord speaks for you before the sitting. That is how it is done.",
	},
	{ // granted
		"The sheet is opened, and the parcel entered under your name.",
		"The Surveyor cuts the plate. You hold ground.",
		"It is written into the cadastre, and the cadastre forgets nothing.",
	},
	{ // conquered
		"They yield in front of the field, and the ground is yours.",
		"The plate is re-cut by conquest, and the board reads it as one.",
		"Taken in the Lists, witnessed, and entered. It is conquest.",
	},
	{ // lost
		"They came for the parcel, and it is not yours now.",
		"The plate is re-cut without you. The cadastre keeps the truth of it.",
		"It was held, and it is gone. The board does not grieve.",
	},
	{ // folded
		"The new ground is joined to the parcel, and one sheet holds it all.",
		"The taken ground is folded in. One plate, one name, one holding.",
		"It is stronger for the joining, and the cadastre says so.",
	},
}

// parcel_ceremony writes the Surveyor's line for a parcel event into the
// buffer and returns its length; 0 when the kind is unknown or the module is
// absent. Same read-by-byte contract as the marshal's other mills.
//
//export parcel_ceremony
func parcel_ceremony(seed uint32, kind int32, salt int32) int32 {
	if kind < 0 || int(kind) >= len(parcelLines) {
		return 0
	}
	table := parcelLines[kind]
	if len(table) == 0 {
		return 0
	}
	return writeInto(marshalBuf[0:], pickFrom(seed, kind, salt, table))
}

// parcel_ceremony_lines reports how many ways the wasm knows for a kind, so
// the client can tell whether the vocabulary is wider than its own.
//
//export parcel_ceremony_lines
func parcel_ceremony_lines(kind int32) int32 {
	if kind < 0 || int(kind) >= len(parcelLines) {
		return 0
	}
	return int32(len(parcelLines[kind]))
}
