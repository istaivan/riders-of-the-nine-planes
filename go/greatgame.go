// THE GREAT GAME, RESOLVED — the 4X campaign you are not playing.
//
// =============================================================================
// TECHNIQUE CITATIONS (POLYGLOT ROADMAP §--brag: name the trick, or do not
// write the lines). Every section below names what it demonstrates and why
// THIS game wanted it. Nothing here is filler.
// =============================================================================
//
//	INTERFACES        One concrete type per AGENDA, all satisfying Agenda.
//	                  Adding a war-aim means adding a type, not editing a
//	                  switch — which is precisely Go's argument for itself.
//	EMBEDDING         Shared lord behaviour by composition (`base`), not by
//	                  inheritance. Each agenda embeds it and overrides one method.
//	GENERICS          `topN`, `mapOf`, `sumBy` over any ordered field, written
//	                  once. Go 1.18+ type parameters, constrained properly.
//	DETERMINISTIC     A seeded mixer identical to the Rust and JS twins, plus
//	  ORDERING        explicit tie-breaking by index. A 4X that resolves
//	                  differently on two machines is not a simulation.
//	TABLE-DRIVEN      The lore and the resolution rules are DATA, and the tests
//	  SPEC            are tables. The test file is the specification.
//	ERROR WRAPPING    Sentinel errors + %w, so a caller can errors.Is a bad
//	                  plane without string-matching.
//	STRINGS.BUILDER   Dispatch text assembled without quadratic concatenation.
//
// WHY THE GAME WANTED IT: greatgame.js has twenty-seven planes, nine-ish lords,
// agendas, holdings, power and favour — and resolves a turn on every plane
// change. It is the largest system in the game with the least code behind it.
// This gives it a real engine whose rules are types, and whose spec is a table.
//
// TinyGo-safe: no goroutines, no reflection, no os/fs. Deterministic ints.
package main

import (
	"errors"
	"fmt"
	"sort"
	"strings"
)

// =============================================================================
// ERRORS — sentinels, so callers can errors.Is instead of matching strings.
// =============================================================================

var (
	ErrNoSuchPlane = errors.New("greatgame: no such plane")
	ErrNoSuchLord  = errors.New("greatgame: no such lord")
	ErrEmptyBoard  = errors.New("greatgame: no lords on the board")
)

// PlaneError carries the offending id and wraps a sentinel.
type PlaneError struct {
	ID  int
	Err error
}

func (e *PlaneError) Error() string {
	return fmt.Sprintf("plane %d: %v", e.ID, e.Err)
}
func (e *PlaneError) Unwrap() error { return e.Err }

// =============================================================================
// GENERICS — written once, used by every report below.
// =============================================================================

type ordered interface {
	~int | ~int32 | ~int64 | ~float64 | ~string
}

// topN returns the indices of the n largest values, ties broken by index so
// the result is stable across machines.
func topN[T ordered](vals []T, n int) []int {
	idx := make([]int, len(vals))
	for i := range idx {
		idx[i] = i
	}
	sort.SliceStable(idx, func(a, b int) bool {
		if vals[idx[a]] != vals[idx[b]] {
			return vals[idx[a]] > vals[idx[b]]
		}
		return idx[a] < idx[b]
	})
	if n > len(idx) {
		n = len(idx)
	}
	return idx[:n]
}

func sumBy[T any](xs []T, f func(T) int) int {
	total := 0
	for _, x := range xs {
		total += f(x)
	}
	return total
}

func mapOf[T any, K comparable](xs []T, key func(T) K) map[K]T {
	m := make(map[K]T, len(xs))
	for _, x := range xs {
		m[key(x)] = x
	}
	return m
}

func maxOf[T ordered](a, b T) T {
	if a > b {
		return a
	}
	return b
}

func clampInt(v, lo, hi int) int {
	if v < lo {
		return lo
	}
	if v > hi {
		return hi
	}
	return v
}

// =============================================================================
// THE BOARD
// =============================================================================

// Lord is a player in the campaign. Holdings are plane ids.
type Lord struct {
	ID       int
	Name     string
	Power    int
	Favour   int
	Holdings []int
	Agenda   Agenda
	LastAct  string
}

// Board is the whole campaign state.
type Board struct {
	Lords  []*Lord
	Planes int
	Seed   uint32
	Turn   int
	claim  map[int]int // plane id -> lord id
}

// NewBoard seats the lords and assigns each their first holding.
func NewBoard(seed uint32, planes int, names []string) *Board {
	b := &Board{Seed: seed, Planes: planes, claim: map[int]int{}}
	for i, n := range names {
		ag := agendaFor(mix(seed, int32(i), 7))
		l := &Lord{
			ID:      i,
			Name:    n,
			Power:   18 + int(mix(seed, int32(i), 3)%16),
			Favour:  int(mix(seed, int32(i), 5) % 10),
			Agenda:  ag,
			LastAct: "is consolidating.",
		}
		if planes > 0 {
			// Probe forward past any plane already seated. Two lords sharing
			// a home plane broke the board invariant at seed 99 — the claim
			// map kept the last writer while BOTH kept it in Holdings.
			home := int(mix(seed, int32(i), 11)) % planes
			for probe := 0; probe < planes; probe++ {
				cand := (home + probe) % planes
				if _, held := b.claim[cand]; !held {
					home = cand
					break
				}
			}
			if _, held := b.claim[home]; !held {
				l.Holdings = []int{home}
				b.claim[home] = i
			}
		}
		b.Lords = append(b.Lords, l)
	}
	return b
}

func (b *Board) LordFor(plane int) (*Lord, error) {
	if plane < 0 || plane >= b.Planes {
		return nil, &PlaneError{ID: plane, Err: ErrNoSuchPlane}
	}
	id, ok := b.claim[plane]
	if !ok {
		return nil, &PlaneError{ID: plane, Err: ErrNoSuchPlane}
	}
	return b.Lords[id], nil
}

func (b *Board) Leader() (*Lord, error) {
	if len(b.Lords) == 0 {
		return nil, ErrEmptyBoard
	}
	pw := make([]int, len(b.Lords))
	for i, l := range b.Lords {
		pw[i] = l.Power
	}
	return b.Lords[topN(pw, 1)[0]], nil
}

func (b *Board) Unclaimed() []int {
	out := []int{}
	for p := 0; p < b.Planes; p++ {
		if _, held := b.claim[p]; !held {
			out = append(out, p)
		}
	}
	return out
}

func (b *Board) Spread() int {
	if len(b.Lords) == 0 {
		return 0
	}
	lo, hi := b.Lords[0].Power, b.Lords[0].Power
	for _, l := range b.Lords[1:] {
		if l.Power < lo {
			lo = l.Power
		}
		if l.Power > hi {
			hi = l.Power
		}
	}
	return hi - lo
}

// TotalPower is a one-liner thanks to the generic fold.
func (b *Board) TotalPower() int {
	return sumBy(b.Lords, func(l *Lord) int { return l.Power })
}

func (b *Board) ByName() map[string]*Lord {
	return mapOf(b.Lords, func(l *Lord) string { return l.Name })
}

// =============================================================================
// AGENDAS — one TYPE per war-aim, all satisfying Agenda.
//
// This is the section that justifies Go being here at all. A switch statement
// over an enum would work; it would also mean every new agenda edits every
// decision site. An interface means a new agenda is a new file and nothing else
// changes — and the compiler lists what a new type still owes.
// =============================================================================

// Move is what an agenda decides to do this turn.
type Move struct {
	Kind   string // "expand" | "raid" | "consolidate" | "court" | "hold"
	Target int    // plane id, or -1
	Power  int    // power delta to the actor
	Favour int    // favour delta to the actor
	Text   string
}

// Agenda decides a lord's move and describes itself.
type Agenda interface {
	Name() string
	Blurb() string
	// Decide is pure: same board, same lord, same turn -> same move.
	Decide(b *Board, l *Lord) Move
}

// base carries what every agenda shares. Embedded, not inherited.
type base struct {
	name  string
	blurb string
}

func (b base) Name() string  { return b.name }
func (b base) Blurb() string { return b.blurb }

// --- Expansionist -----------------------------------------------------------

type Expansionist struct{ base }

func (a Expansionist) Decide(b *Board, l *Lord) Move {
	free := b.Unclaimed()
	if len(free) > 0 && l.Power > 20 {
		t := free[int(mix(b.Seed, int32(l.ID), int32(b.Turn)))%len(free)]
		return Move{Kind: "expand", Target: t, Power: 4, Favour: 1,
			Text: "has taken ground nobody was using."}
	}
	return Move{Kind: "consolidate", Target: -1, Power: 2,
		Text: "is consolidating, for want of anywhere to go."}
}

// --- Raider -----------------------------------------------------------------

type Raider struct{ base }

func (a Raider) Decide(b *Board, l *Lord) Move {
	pw := make([]int, len(b.Lords))
	for i, o := range b.Lords {
		if o.ID == l.ID {
			pw[i] = -1 << 30
		} else {
			pw[i] = o.Power
		}
	}
	top := topN(pw, 1)
	if len(top) == 0 {
		return Move{Kind: "hold", Target: -1, Text: "has no one to raid."}
	}
	victim := b.Lords[top[0]]
	if len(victim.Holdings) == 0 {
		return Move{Kind: "hold", Target: -1, Text: "finds nothing worth taking."}
	}
	t := victim.Holdings[int(mix(b.Seed, int32(l.ID), int32(b.Turn+1)))%len(victim.Holdings)]
	return Move{Kind: "raid", Target: t, Power: 6, Favour: -2,
		Text: "has raided " + victim.Name + "."}
}

// --- Courtier ---------------------------------------------------------------

type Courtier struct{ base }

func (a Courtier) Decide(b *Board, l *Lord) Move {
	return Move{Kind: "court", Target: -1, Power: 1, Favour: 5,
		Text: "has been charming at somebody else's expense."}
}

// --- Fortifier --------------------------------------------------------------

type Fortifier struct{ base }

func (a Fortifier) Decide(b *Board, l *Lord) Move {
	return Move{Kind: "consolidate", Target: -1, Power: 3, Favour: 1,
		Text: "has deepened what it already holds."}
}

// --- Sealkeeper -------------------------------------------------------------

type Sealkeeper struct{ base }

func (a Sealkeeper) Decide(b *Board, l *Lord) Move {
	if b.Turn%3 == 0 {
		return Move{Kind: "hold", Target: -1, Power: 0, Favour: 3,
			Text: "has done nothing, publicly and at length."}
	}
	return Move{Kind: "consolidate", Target: -1, Power: 2,
		Text: "attends the stanchion and says little."}
}

// AGENDAS is the registry. Adding one here is the whole change.
var AGENDAS = []Agenda{
	Expansionist{base{"Expansionist", "Wants ground, and is not fussy about which."}},
	Raider{base{"Raider", "Would rather take yours than find its own."}},
	Courtier{base{"Courtier", "Plays the room. Power follows favour, eventually."}},
	Fortifier{base{"Fortifier", "Holds what it has, deeper every season."}},
	Sealkeeper{base{"Sealkeeper", "Attends the Seal. Claims this is a full-time post."}},
}

func agendaFor(h uint32) Agenda { return AGENDAS[int(h)%len(AGENDAS)] }

// =============================================================================
// RESOLUTION — one turn for every lord, deterministically ordered.
// =============================================================================

// Resolve advances the board one turn and returns the moves in lord order.
func (b *Board) Resolve() []Move {
	b.Turn++
	moves := make([]Move, 0, len(b.Lords))
	for _, l := range b.Lords {
		m := l.Agenda.Decide(b, l)
		b.apply(l, m)
		l.LastAct = m.Text
		moves = append(moves, m)
	}
	return moves
}

func (b *Board) apply(l *Lord, m Move) {
	l.Power = clampInt(l.Power+m.Power, 0, 9999)
	l.Favour = clampInt(l.Favour+m.Favour, -99, 999)
	switch m.Kind {
	case "expand":
		if m.Target >= 0 && m.Target < b.Planes {
			if _, held := b.claim[m.Target]; !held {
				b.claim[m.Target] = l.ID
				l.Holdings = append(l.Holdings, m.Target)
			}
		}
	case "raid":
		if m.Target >= 0 {
			if prev, held := b.claim[m.Target]; held && prev != l.ID {
				victim := b.Lords[prev]
				victim.Power = clampInt(victim.Power-4, 0, 9999)
				victim.Holdings = without(victim.Holdings, m.Target)
				b.claim[m.Target] = l.ID
				l.Holdings = append(l.Holdings, m.Target)
			}
		}
	}
}

func without(xs []int, v int) []int {
	out := xs[:0]
	for _, x := range xs {
		if x != v {
			out = append(out, x)
		}
	}
	return out
}

// Influence is what the RIDER does to the board — the only thing that crosses
// from the game you are playing into the game you are not.
type Influence struct {
	Kind      string
	PowerGain int
	Favour    int
	Text      string
}

// INFLUENCE is table-driven on purpose: the tests read this table as the spec.
var INFLUENCE = map[string]Influence{
	"clear":     {"clear", 3, 2, "cleared"},
	"warden":    {"warden", 8, 5, "felled the warden of"},
	"stanchion": {"stanchion", 12, 7, "loosened the stanchion of"},
	"secret":    {"secret", 1, 1, "opened something hidden in"},
	"seal":      {"seal", 30, 20, "struck the Ninth from"},
	"march":     {"march", 2, 1, "rode the March beside"},
	"claim":     {"claim", 10, 12, "has pressed a claim on a beast in"},
}

// ApplyInfluence credits the lord holding `plane`, and costs their nearest
// rival — a gift to one is a loss to one.
func (b *Board) ApplyInfluence(kind string, plane int, magnitude int) (*Lord, error) {
	inf, ok := INFLUENCE[kind]
	if !ok {
		inf = INFLUENCE["clear"]
	}
	l, err := b.LordFor(plane)
	if err != nil {
		lead, lerr := b.Leader()
		if lerr != nil {
			return nil, fmt.Errorf("influence %q: %w", kind, lerr)
		}
		l = lead
	}
	// Find the rival BEFORE crediting the holder. Measuring "nearest" against
	// an already-inflated power picks a different lord than the one who was
	// actually closest, so the loss landed on the wrong person. A gift to one
	// is a loss to one — to the one who WAS nearest.
	rival := b.NearestRival(l.ID)
	l.Power = clampInt(l.Power+inf.PowerGain*maxOf(1, magnitude), 0, 9999)
	l.Favour = clampInt(l.Favour+inf.Favour, -99, 999)
	if rival != nil {
		rival.Power = clampInt(rival.Power-maxOf(1, inf.PowerGain/2), 0, 9999)
	}
	return l, nil
}

func (b *Board) NearestRival(id int) *Lord {
	if id < 0 || id >= len(b.Lords) {
		return nil
	}
	mine := b.Lords[id].Power
	var best *Lord
	bestD := 1 << 30
	for _, o := range b.Lords {
		if o.ID == id {
			continue
		}
		d := o.Power - mine
		if d < 0 {
			d = -d
		}
		if d < bestD {
			bestD, best = d, o
		}
	}
	return best
}

// =============================================================================
// RANKS — table-driven, and the table is the spec.
// =============================================================================

type Rank struct {
	AtLeast int
	Title   string
}

var RANKS = []Rank{
	{160, "Paramount"},
	{120, "Marcher"},
	{90, "Banneret"},
	{60, "Seated"},
	{30, "Landed"},
	{0, "Pretender"},
}

func RankOf(power int) string {
	for _, r := range RANKS {
		if power >= r.AtLeast {
			return r.Title
		}
	}
	return RANKS[len(RANKS)-1].Title
}

// =============================================================================
// DISPATCHES — strings.Builder, not concatenation in a loop.
// =============================================================================

// Dispatch renders the state of the board as the Guild would circulate it.
func (b *Board) Dispatch() string {
	var sb strings.Builder
	sb.Grow(64 * (len(b.Lords) + 2))
	sb.WriteString("DISPATCH, turn ")
	sb.WriteString(itoa(b.Turn))
	sb.WriteString("\n")

	pw := make([]int, len(b.Lords))
	for i, l := range b.Lords {
		pw[i] = l.Power
	}
	for place, idx := range topN(pw, len(b.Lords)) {
		l := b.Lords[idx]
		sb.WriteString(itoa(place + 1))
		sb.WriteString(". ")
		sb.WriteString(l.Name)
		sb.WriteString(" (")
		sb.WriteString(RankOf(l.Power))
		sb.WriteString(", ")
		sb.WriteString(itoa(len(l.Holdings)))
		sb.WriteString(" holdings) ")
		sb.WriteString(l.LastAct)
		sb.WriteString("\n")
	}
	sb.WriteString("spread ")
	sb.WriteString(itoa(b.Spread()))
	sb.WriteString(", unclaimed ")
	sb.WriteString(itoa(len(b.Unclaimed())))
	return sb.String()
}

// itoa without strconv, so the TinyGo wasm stays small.
func itoa(n int) string {
	if n == 0 {
		return "0"
	}
	neg := n < 0
	if neg {
		n = -n
	}
	var d [20]byte
	i := len(d)
	for n > 0 {
		i--
		d[i] = byte('0' + n%10)
		n /= 10
	}
	if neg {
		i--
		d[i] = '-'
	}
	return string(d[i:])
}
