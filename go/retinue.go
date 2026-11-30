// THE MUSTER — what a house can actually put in the field.
//
// WHY THIS IS IN GO (the technique citation — see POLYGLOT ROADMAP §--brag)
// =============================================================================
// v3.62, and it sits beside `greatgame.go` and `peerage.go` because it answers
// the same kind of question they do: not what a house OWNS, but what a house
// can DO, which on this board is never the same number.
//
// v3.54 gave every NPC house captains — rival (former) cavaliers with ranks,
// holding ground of their own, with sub-vassals under them and their own
// opinion of being called. That turned a house's strength from a stat into a
// TREE WALK with three independent gates on every node (rank, distance,
// loyalty), and a tree walk over a few hundred nodes per turn per house is
// exactly the shape Go is good at:
//
//	goroutine   Each house musters independently. A board of twenty-seven
//	            houses is twenty-seven walks with nothing shared between them,
//	            which is a fan-out of trivially independent work.
//	channel     Results come back on a channel and are collected in order, so
//	            the answer is DETERMINISTIC despite being concurrent — which
//	            matters enormously here, because the board must replay
//	            identically from a seed or a save is a lie.
//	waitgroup   The fan-in. No sleeping, no polling.
//	interface   `Reachable` is the only thing this file needs to know about
//	            geography, so the muster can be tested with a line of six
//	            regions and still run against the real lattice.
//	tablestests Every rule below is a table, because every one of them is a
//	            rule somebody will want to tune.
//
// THE RULE THIS FILE ENFORCES:
//
//	A HOUSE IS AS STRONG AS WHO TURNS UP, NOT AS WHAT IT OWNS.
//
// That is the whole reason a cavalier can matter to a war they could never
// win: you cannot beat a house's army, but you can be the reason a third of it
// does not arrive.

package main

import (
	"sort"
	"sync"
)

// Reachable is all the geography a muster needs. The real lattice implements
// it; so does a six-region line in the tests.
type Reachable interface {
	// Steps between two regions, or -1 if there is no way at all.
	Distance(from, to string) int
}

// MusterReach is how far service will actually walk. Beyond it, they arrive
// after the fighting.
const MusterReach = 3

// VassalRank is a rung on the ladder a captain stands on.
type VassalRank struct {
	ID     string
	Name   string
	Lances int
	Owes   float64 // how much of it is actually owed to the liege
	Pride  int     // and how much they mind being called
}

// The ladder, small to large. Deliberately the FOOT ladder rather than the
// peerage: these are people who ride, not people who sit.
var VassalRanks = []VassalRank{
	{"serjeant", "serjeant", 2, 1.00, 0},
	{"bannerman", "banneret", 4, 0.90, 1},
	{"knight", "knight of the road", 6, 0.85, 2},
	{"castellan", "castellan", 9, 0.80, 3},
	{"marcher", "marcher-captain", 13, 0.70, 5},
}

func RankByID(id string) VassalRank {
	for _, r := range VassalRanks {
		if r.ID == id {
			return r
		}
	}
	return VassalRanks[0]
}

// Vassal is a captain: a former cavalier who stopped, or was stopped.
type Vassal struct {
	ID      string
	Name    string
	RankID  string
	Holds   string // a region id, or "" for a landless captain
	Depth   int
	Loyalty int
	Grudge  int
	Vassals []*Vassal
}

// House is only what the muster needs to know about a lord.
type House struct {
	ID      string
	Name    string
	Power   int
	Vassals []*Vassal
}

// Absence is somebody who did not come, and why. The why is the point: every
// refusal is a thing a player could have caused.
type Absence struct {
	Name string
	Why  string
}

// Muster is what turned up, and what did not.
type Muster struct {
	House   string
	Lances  int
	Came    int
	OnPaper int
	Missing []Absence
}

// Chain flattens a retinue, deepest last.
func Chain(vs []*Vassal, out []*Vassal) []*Vassal {
	for _, v := range vs {
		out = append(out, v)
		out = Chain(v.Vassals, out)
	}
	return out
}

// WillAnswer is the three gates, in the order a chancery would apply them.
func WillAnswer(v *Vassal, distance int, small bool) (bool, string) {
	if v.Loyalty-v.Grudge*3 <= 0 {
		return false, "has found something else to be doing"
	}
	r := RankByID(v.RankID)
	if small && r.Pride >= 3 && v.Loyalty < 7 {
		return false, "does not ride out for a border squabble"
	}
	if distance >= 0 && distance > MusterReach {
		return false, "is too far off to arrive in time"
	}
	return true, "answers the call"
}

// MusterOne walks one house's chain. Pure: no shared state, so it is safe to
// run every house at once.
func MusterOne(geo Reachable, h *House, at string, small bool) Muster {
	all := Chain(h.Vassals, nil)
	m := Muster{House: h.ID, OnPaper: 0}
	for _, v := range all {
		r := RankByID(v.RankID)
		m.OnPaper += r.Lances
		distance := -1
		if geo != nil && at != "" && v.Holds != "" {
			distance = geo.Distance(v.Holds, at)
			if distance < 0 {
				distance = 99 // no way there at all
			}
		}
		ok, why := WillAnswer(v, distance, small)
		if !ok {
			m.Missing = append(m.Missing, Absence{Name: v.Name, Why: why})
			continue
		}
		// Service thins as it passes down the chain: a sub-vassal owes their
		// own liege, not yours, and only some of that reaches you.
		through := 1.0
		for i := 0; i < v.Depth; i++ {
			through *= 0.75
		}
		m.Came++
		m.Lances += int(float64(r.Lances)*r.Owes*through + 0.5)
	}
	return m
}

// MusterBoard calls every house at once and returns the answers IN ORDER.
//
// The concurrency is the technique; the ordering is the discipline. A board
// that replayed differently because two goroutines finished in a different
// order would make every save file a lie, so the results are sorted back into
// the order they were asked for before anybody sees them.
func MusterBoard(geo Reachable, houses []*House, at string, small bool) []Muster {
	out := make([]Muster, len(houses))
	ch := make(chan struct {
		i int
		m Muster
	}, len(houses))
	var wg sync.WaitGroup
	for i, h := range houses {
		wg.Add(1)
		go func(i int, h *House) {
			defer wg.Done()
			ch <- struct {
				i int
				m Muster
			}{i, MusterOne(geo, h, at, small)}
		}(i, h)
	}
	wg.Wait()
	close(ch)
	for r := range ch {
		out[r.i] = r.m
	}
	return out
}

// StrengthAt is what the board actually compares when ground changes hands.
// The treasury still counts — it pays for the men — but who came decides.
func StrengthAt(m Muster, power int) int {
	return int(float64(power)*0.4+0.5) + m.Lances*3
}

// Defector is a captain who has had enough: landed, proud, and carrying a
// standing grudge. Fission seen from below.
func Defector(h *House) *Vassal {
	all := Chain(h.Vassals, nil)
	sort.SliceStable(all, func(a, b int) bool {
		return RankByID(all[a].RankID).Pride > RankByID(all[b].RankID).Pride
	})
	for _, v := range all {
		if v.Grudge >= 3 && v.Holds != "" && RankByID(v.RankID).Pride >= 2 {
			return v
		}
	}
	return nil
}
