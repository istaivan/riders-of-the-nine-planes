// REGARD — how a town leans, then comes over, then goes.
//
// =============================================================================
// TECHNIQUE CITATIONS (POLYGLOT ROADMAP §--brag: name the trick, or do not
// write the lines).
// =============================================================================
//
//	TABLE-DRIVEN      The bands are DATA. JS regard.js and C# Catalog
//	                  ClientelaBand read the same thresholds. A sitting
//	                  that changes one and not the others is caught here.
//	DETERMINISTIC     No floats. A town at regard 4 always leans. A town
//	                  at 6 joins only if you hold ground.
//
// WHY THE GAME WANTED IT: v2.59 made towns lean and join in JS. The
// Clientela is C#'s graph; the world of folk is Go's. This file is the
// spec the JS twin already plays, so a later wasm graft cannot invent
// a second set of numbers.
//
// TinyGo-safe: no goroutines, no reflection, no os/fs.

package main

// Bands match live/src/regard.js and csharp/Catalog.ClientelaBand.
const (
	LeanJoin  = 4
	JoinAt    = 6
	LeanLeave = 0
	LeaveAt   = -3
)

// ClientelaBand — 2 join, 1 lean-join, 0 none, -1 lean-leave, -2 leave.
// seated is whether this journey holds ground. Without it they will not
// come over, only think about it.
func ClientelaBand(regard int, seated bool) int {
	if regard >= JoinAt {
		if seated {
			return 2
		}
		return 1
	}
	if regard >= LeanJoin {
		return 1
	}
	if regard <= LeaveAt {
		return -2
	}
	if regard <= LeanLeave {
		return -1
	}
	return 0
}

// NoticeSign — who likes a deed, and who does not.
// Twin of live/src/regard.js folkSign.
//
//	+1 impressed   −1 grudging   0 indifferent
//
// Glory (a feat, a kept errand, a kept promise) warms lesser folk and
// travellers. Rivals sour — they have been shown up. A lord whose house
// it was likes a kept word and hates a broken one. A covetous lord
// dislikes anybody else's feat.
const (
	DeedFeat        = 1
	DeedErrandKept  = 2
	DeedErrandBroke = 3
	DeedQuestKept   = 4
	DeedQuestBroke  = 5
)

func deedGlory(kind int) bool {
	return kind == DeedFeat || kind == DeedErrandKept || kind == DeedQuestKept
}

func deedFail(kind int) bool {
	return kind == DeedErrandBroke || kind == DeedQuestBroke
}

func NoticeSign(folkKind string, covetous, theirs bool, kind int) int {
	glory, fail := deedGlory(kind), deedFail(kind)
	if !glory && !fail {
		return 0
	}
	switch folkKind {
	case "rival":
		if glory {
			return -1
		}
		return 1
	case "lord":
		if theirs {
			if glory {
				return 1
			}
			return -1
		}
		if covetous && glory {
			return -1
		}
		if glory {
			return 1
		}
		return -1
	default:
		if glory {
			return 1
		}
		return -1
	}
}

// NoticeAct — what the road DOES after it has taken a side.
// Twin of live/src/regard.js noticeAct.
//
//	purse / join / power   they advance you
//	posse / seize / bounty they come for you
type NoticeActs struct {
	Purse, Join, Power, Posse, Seize, Bounty bool
}

// WritChance — percent of trash charges / dealings that carry a writ.
// Twin of live/src/ascent.js WRIT_TRASH / WRIT_DEAL.
// A cavalier almost never files a charge. An almost-Emperor still has
// a few percent that nobody enters.
var writTrash = []int{3, 22, 48, 70, 88, 95}
var writDeal = []int{5, 42, 72, 88, 94, 96}

// FreshWritChance — first plane / first ride. A tiny chance the Game
// saw you. Not a lecture. Percent.
// BribeTemper / BribeVerdict — how a hall takes gold.
// Twin of live/src/regard.js. A heavy purse usually buys the gate.
// Two in a hundred are insulted by any offer, always, and come for you.
func BribeTemper(roll int) string {
	r := roll % 100
	if r < 0 {
		r = -r % 100
	}
	switch {
	case r < 16:
		return "venal"
	case r < 32:
		return "mercenary"
	case r < 50:
		return "practical"
	case r < 66:
		return "ordinary"
	case r < 78:
		return "cautious"
	case r < 88:
		return "proud"
	case r < 94:
		return "honour"
	case r < 98:
		return "scrupulous"
	default:
		return "insane"
	}
}

var bribeVerdicts = []string{
	"join-warm", "join", "join-cold", "lean", "haggle",
	"refuse", "refuse-cold", "insult", "attack",
}

// Cumulative cutoffs. Twin of live/src/regard.js BRIBE_BANDS.
var bribeBands = map[string][2][8]int{
	"venal":      {{72, 90, 95, 97, 98, 99, 99, 99}, {90, 98, 99, 99, 99, 99, 99, 99}},
	"mercenary":  {{50, 82, 90, 94, 96, 98, 99, 99}, {78, 95, 98, 99, 99, 99, 99, 99}},
	"practical":  {{28, 64, 78, 86, 90, 96, 98, 99}, {55, 88, 94, 97, 98, 99, 99, 99}},
	"ordinary":   {{14, 48, 66, 78, 84, 94, 97, 99}, {36, 78, 90, 94, 96, 98, 99, 99}},
	"cautious":   {{6, 28, 44, 62, 74, 90, 96, 98}, {18, 58, 76, 86, 90, 96, 98, 99}},
	"proud":      {{2, 16, 30, 46, 58, 78, 88, 94}, {8, 42, 64, 76, 82, 92, 96, 98}},
	"honour":     {{0, 6, 14, 28, 40, 70, 84, 94}, {2, 22, 40, 55, 64, 86, 93, 97}},
	"scrupulous": {{0, 2, 6, 14, 24, 58, 78, 92}, {0, 8, 18, 32, 44, 78, 90, 96}},
	"insane":     {{0, 0, 0, 0, 0, 0, 0, 0}, {0, 0, 0, 0, 0, 0, 0, 0}},
}

func BribeVerdict(temper, size string, salt int) string {
	row, ok := bribeBands[temper]
	if !ok {
		row = bribeBands["ordinary"]
	}
	bands := row[0]
	if size == "huge" {
		bands = row[1]
	}
	roll := salt % 100
	if roll < 0 {
		roll = -roll % 100
	}
	for i, cut := range bands {
		if roll < cut {
			return bribeVerdicts[i]
		}
	}
	return "attack"
}

// DemandJoin: a cavalier demanding the hall alone.
// LordWeight: a sworn lord who is not odious, on a neutral town.
// Twin of live/src/regard.js DEMAND_JOIN / LORD_WEIGHT.
var demandJoin = [3][4]int{
	{40, 26, 18, 12},
	{28, 18, 12, 8},
	{20, 12, 8, 6},
}

const (
	LordWeight     = 50
	LordKinExtra   = 8
	OdiousPenalty  = 28
)

// PressJoinAt — v6.93. sworn 0/1, fit -1 odious / 0 plain / 1 kin, game 0..16.
func PressJoinAt(green, scale, regard, fit, game, sworn int) int {
	g := clampInt(green, 0, 2)
	s := clampInt(scale, 0, 3)
	cut := demandJoin[g][s]
	if sworn != 0 {
		if fit < 0 {
			cut = cut - OdiousPenalty
			if cut < 1 {
				cut = 1
			}
		} else {
			cut += LordWeight
			if fit > 0 {
				cut += LordKinExtra
			}
		}
	}
	if regard < -12 {
		regard = -12
	}
	if regard > 8 {
		regard = 8
	}
	cut += regard
	if game < 0 {
		game = 0
	}
	if game > 16 {
		game = 16
	}
	cut += game
	if cut < 1 {
		return 1
	}
	if cut > 99 {
		return 99
	}
	return cut
}

// LordPressJoinAt — a plain oath, no Game tilt. Twin of the 3-arg JS call.
func LordPressJoinAt(green, scale, regard int) int {
	return PressJoinAt(green, scale, regard, 0, 0, 1)
}

func verdictFromCut(salt, cut int) string {
	r := salt % 100
	if r < 0 {
		r = -r % 100
	}
	if r >= cut {
		return "lean"
	}
	warmAt := cut - 7
	if warmAt < 0 {
		warmAt = 0
	}
	joinAt := cut - 1
	if joinAt < warmAt {
		joinAt = warmAt
	}
	if r < warmAt {
		return "join-warm"
	}
	if r < joinAt {
		return "join"
	}
	return "join-cold"
}

// LordPressVerdictAt — v6.93. A plain oath at this green/scale.
func LordPressVerdictAt(salt, green, scale, regard int) string {
	return verdictFromCut(salt, LordPressJoinAt(green, scale, regard))
}

// LordPressVerdict — established chapter, a plain oath.
func LordPressVerdict(salt int) string {
	return LordPressVerdictAt(salt, 0, 0, 0)
}

// TownPressVerdict — gold, or the oath. Sworn uses the established-chapter
// floor; JS passes green/scale through LordPressVerdictAt.
func TownPressVerdict(temper, size string, salt int, sworn bool) string {
	if sworn {
		return LordPressVerdict(salt)
	}
	return BribeVerdict(temper, size, salt)
}

// PressGreen — twin of live/src/ascent.js pressGreen.
func PressGreen(holdings, clients, power, seasons int) int {
	if holdings >= 3 || clients >= 3 || power >= 36 {
		return 0
	}
	if holdings >= 2 || clients >= 1 || seasons >= 3 {
		return 1
	}
	return 2
}

// PressScaleOf — twin of live/src/regard.js pressScaleOf.
// kind: 0 other, 1 city. isCapital / sizeSeat / sizeCapital as flags.
func PressScaleOf(isCapital, isCity, sizeCapital, sizeSeat, sizeTown bool, population int) int {
	if isCapital || sizeCapital {
		return 3
	}
	if sizeSeat || isCity {
		return 2
	}
	if sizeTown || population >= 2 {
		return 1
	}
	return 0
}

// Host bands. Twin of live/src/ascent.js.
// stirrup 0, party 1, platoon 2, officers 3.
const (
	PartyCap    = 6
	PlatoonAt   = 12
	OfficersAt  = 2
)

func HostBand(hostSize, captains int) int {
	if hostSize >= PlatoonAt && captains >= OfficersAt {
		return 3
	}
	if hostSize >= PlatoonAt {
		return 2
	}
	if hostSize >= 2 {
		return 1
	}
	return 0
}

// TownSway — towns come over here. Below this, regard is garnish.
// seated is already a lord (a town or a parcel).
func TownSway(hostSize, captains int, seated bool) bool {
	if seated {
		return true
	}
	return HostBand(hostSize, captains) >= 3
}

// TownSwayWithLord — v6.81. A sworn lord at the gate is sway, even a stirrup.
func TownSwayWithLord(hostSize, captains int, seated, sworn bool) bool {
	if sworn {
		return true
	}
	return TownSway(hostSize, captains, seated)
}

// OpeningCrack — twin of live/src/ascent.js rollOpeningCrack.
// n is 0..999. 0 is a Baron writ. 1..24 a platoon. Else the stirrup.
func OpeningCrack(n int) string {
	r := n % 1000
	if r < 0 {
		r = -r % 1000
	}
	if r == 0 {
		return "baron"
	}
	if r < 25 {
		return "platoon"
	}
	return "none"
}

// OpeningFortune — twin of live/src/ascent.js rollOpeningFortune.
// n is 0..3999. 0 is Ringil on the grass. 1 is a Marquis writ.
// Either is a fortune. The halls usually hate it.
func OpeningFortune(n int) string {
	r := n % 4000
	if r < 0 {
		r = -r % 4000
	}
	if r == 0 {
		return "ringil"
	}
	if r == 1 {
		return "marquis"
	}
	return "none"
}

func FreshWritChance(deal bool) int {
	if deal {
		return 2
	}
	return 1
}

func WritChance(rung int, deal bool) int {
	t := writTrash
	if deal {
		t = writDeal
	}
	if rung < 0 {
		rung = 0
	}
	if rung >= len(t) {
		rung = len(t) - 1
	}
	return t[rung]
}

func NoticeAct(kind int, warmed, cooled int, seated bool) NoticeActs {
	glory := deedGlory(kind)
	fail := deedFail(kind)
	return NoticeActs{
		Purse:  glory,
		Join:   glory && warmed > 0,
		Power:  glory && seated,
		Posse:  fail || (glory && cooled >= 2),
		Seize:  seated && (fail || (glory && cooled >= 2)),
		Bounty: fail || (glory && cooled >= 1),
	}
}
