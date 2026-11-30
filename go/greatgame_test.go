// THE SPEC, EXECUTABLE — table-driven tests as the specification.
//
// TECHNIQUE: this is the citation for "table-driven spec". The tables below
// are not test fixtures decorating an implementation; they ARE the rules, and
// the implementation is checked against them. A reader who wants to know what
// the Great Game does reads this file, not the engine.
package main

import (
	"errors"
	"strings"
	"testing"
)

func names() []string {
	return []string{"Verrick", "Ashlin", "The Hanged Chapter", "Immolation", "Moot"}
}

// --- determinism -------------------------------------------------------------

func TestBoardIsDeterministic(t *testing.T) {
	a := NewBoard(1234, 27, names())
	b := NewBoard(1234, 27, names())
	for i := 0; i < 8; i++ {
		ma, mb := a.Resolve(), b.Resolve()
		if len(ma) != len(mb) {
			t.Fatalf("turn %d: move counts differ", i)
		}
		for k := range ma {
			if ma[k] != mb[k] {
				t.Fatalf("turn %d lord %d: %+v != %+v", i, k, ma[k], mb[k])
			}
		}
	}
	if a.Dispatch() != b.Dispatch() {
		t.Fatal("same seed must produce the same dispatch")
	}
}

func TestDifferentSeedsDiverge(t *testing.T) {
	a := NewBoard(1, 27, names())
	b := NewBoard(2, 27, names())
	for i := 0; i < 5; i++ {
		a.Resolve()
		b.Resolve()
	}
	if a.Dispatch() == b.Dispatch() {
		t.Fatal("different seeds should not produce identical boards")
	}
}

// --- ranks: the table IS the rule -------------------------------------------

func TestRankTable(t *testing.T) {
	cases := []struct {
		power int
		want  string
	}{
		{0, "Pretender"}, {29, "Pretender"},
		{30, "Landed"}, {59, "Landed"},
		{60, "Seated"}, {89, "Seated"},
		{90, "Banneret"}, {119, "Banneret"},
		{120, "Marcher"}, {159, "Marcher"},
		{160, "Paramount"}, {9999, "Paramount"},
	}
	for _, c := range cases {
		if got := RankOf(c.power); got != c.want {
			t.Errorf("RankOf(%d) = %q, want %q", c.power, got, c.want)
		}
	}
}

func TestRanksAreDescendingAndCoverZero(t *testing.T) {
	for i := 1; i < len(RANKS); i++ {
		if RANKS[i].AtLeast >= RANKS[i-1].AtLeast {
			t.Fatalf("RANKS must descend: %v then %v", RANKS[i-1], RANKS[i])
		}
	}
	if RANKS[len(RANKS)-1].AtLeast != 0 {
		t.Fatal("the last rank must catch 0 so RankOf is total")
	}
}

// --- influence: every kind must be complete ---------------------------------

func TestInfluenceTableIsComplete(t *testing.T) {
	want := []string{"clear", "warden", "stanchion", "secret", "seal", "march", "claim"}
	for _, k := range want {
		inf, ok := INFLUENCE[k]
		if !ok {
			t.Fatalf("INFLUENCE missing %q", k)
		}
		if inf.Kind != k {
			t.Errorf("%q: Kind is %q", k, inf.Kind)
		}
		if inf.Text == "" {
			t.Errorf("%q: needs dispatch text", k)
		}
		if inf.PowerGain < 0 {
			t.Errorf("%q: influence should not cost the beneficiary power", k)
		}
	}
}

func TestInfluenceOrdering(t *testing.T) {
	// Striking the Seal must outweigh everything; a secret must be least.
	if INFLUENCE["seal"].PowerGain <= INFLUENCE["stanchion"].PowerGain {
		t.Error("seal must outrank stanchion")
	}
	if INFLUENCE["stanchion"].PowerGain <= INFLUENCE["warden"].PowerGain {
		t.Error("stanchion must outrank warden")
	}
	if INFLUENCE["secret"].PowerGain > INFLUENCE["clear"].PowerGain {
		t.Error("a secret must not outrank clearing a plane")
	}
}

func TestApplyInfluenceCreditsAndCosts(t *testing.T) {
	b := NewBoard(7, 27, names())
	l, err := b.LordFor(b.Lords[0].Holdings[0])
	if err != nil {
		t.Fatalf("LordFor: %v", err)
	}
	before := l.Power
	// Hold the SPECIFIC rival: once the holder gains power the "nearest"
	// rival is a different lord, so re-querying after the fact compares
	// two different people. That was a flaw in this test, not the engine.
	rival := b.NearestRival(l.ID)
	rivalBefore := 0
	if rival != nil {
		rivalBefore = rival.Power
	}
	got, err := b.ApplyInfluence("warden", l.Holdings[0], 1)
	if err != nil {
		t.Fatalf("ApplyInfluence: %v", err)
	}
	if got.ID != l.ID {
		t.Fatalf("credited the wrong lord")
	}
	if l.Power <= before {
		t.Error("the holder must gain power")
	}
	if rival != nil && rivalBefore > 0 && rival.Power >= rivalBefore {
		t.Errorf("a gift to one should be a loss to one: %s %d -> %d",
			rival.Name, rivalBefore, rival.Power)
	}
}

func TestApplyInfluenceUnknownKindFallsBack(t *testing.T) {
	b := NewBoard(7, 27, names())
	if _, err := b.ApplyInfluence("nonsense", b.Lords[0].Holdings[0], 1); err != nil {
		t.Fatalf("unknown kinds should fall back, not fail: %v", err)
	}
}

// --- errors: wrapping, not string matching ----------------------------------

func TestPlaneErrorsWrapSentinels(t *testing.T) {
	b := NewBoard(3, 27, names())
	_, err := b.LordFor(9999)
	if err == nil {
		t.Fatal("expected an error for a plane off the board")
	}
	if !errors.Is(err, ErrNoSuchPlane) {
		t.Fatalf("errors.Is(ErrNoSuchPlane) failed for %v", err)
	}
	var pe *PlaneError
	if !errors.As(err, &pe) {
		t.Fatal("errors.As(*PlaneError) failed")
	}
	if pe.ID != 9999 {
		t.Errorf("PlaneError.ID = %d, want 9999", pe.ID)
	}
}

func TestEmptyBoardIsAnError(t *testing.T) {
	b := NewBoard(1, 9, nil)
	if _, err := b.Leader(); !errors.Is(err, ErrEmptyBoard) {
		t.Fatalf("want ErrEmptyBoard, got %v", err)
	}
}

// --- agendas: every registered type must behave ------------------------------

func TestEveryAgendaDecidesSomething(t *testing.T) {
	b := NewBoard(11, 27, names())
	for _, ag := range AGENDAS {
		if ag.Name() == "" || ag.Blurb() == "" {
			t.Errorf("%T must describe itself", ag)
		}
		l := &Lord{ID: 0, Name: "test", Power: 50, Agenda: ag, Holdings: []int{0}}
		m := ag.Decide(b, l)
		if m.Kind == "" {
			t.Errorf("%T returned a move with no kind", ag)
		}
		if m.Text == "" {
			t.Errorf("%T returned a move with no dispatch text", ag)
		}
	}
}

func TestAgendaNamesAreUnique(t *testing.T) {
	seen := map[string]bool{}
	for _, ag := range AGENDAS {
		if seen[ag.Name()] {
			t.Errorf("duplicate agenda name %q", ag.Name())
		}
		seen[ag.Name()] = true
	}
}

func TestAgendaDecisionsArePure(t *testing.T) {
	b := NewBoard(21, 27, names())
	for _, ag := range AGENDAS {
		l := &Lord{ID: 1, Name: "x", Power: 40, Agenda: ag, Holdings: []int{2}}
		a := ag.Decide(b, l)
		c := ag.Decide(b, l)
		if a != c {
			t.Errorf("%T is not pure: %+v then %+v", ag, a, c)
		}
	}
}

// --- generics ---------------------------------------------------------------

func TestTopNIsStableOnTies(t *testing.T) {
	vals := []int{5, 9, 9, 1}
	got := topN(vals, 3)
	want := []int{1, 2, 0} // both 9s, lower index first
	for i := range want {
		if got[i] != want[i] {
			t.Fatalf("topN = %v, want %v", got, want)
		}
	}
}

func TestTopNClampsAndHandlesEmpty(t *testing.T) {
	if got := topN([]int{1, 2}, 99); len(got) != 2 {
		t.Errorf("topN must clamp to len, got %v", got)
	}
	if got := topN([]int{}, 3); len(got) != 0 {
		t.Errorf("topN of empty must be empty, got %v", got)
	}
}

func TestGenericFolds(t *testing.T) {
	ls := []*Lord{{Power: 3}, {Power: 4}}
	if sumBy(ls, func(l *Lord) int { return l.Power }) != 7 {
		t.Error("sumBy")
	}
	m := mapOf([]*Lord{{Name: "a"}, {Name: "b"}}, func(l *Lord) string { return l.Name })
	if _, ok := m["b"]; !ok {
		t.Error("mapOf")
	}
	if maxOf(2, 9) != 9 || maxOf("a", "b") != "b" {
		t.Error("maxOf")
	}
}

// --- board invariants --------------------------------------------------------

func TestHoldingsNeverDoubleClaim(t *testing.T) {
	b := NewBoard(99, 27, names())
	for i := 0; i < 30; i++ {
		b.Resolve()
	}
	seen := map[int]int{}
	for _, l := range b.Lords {
		for _, h := range l.Holdings {
			if prev, dup := seen[h]; dup {
				t.Fatalf("plane %d held by both %d and %d", h, prev, l.ID)
			}
			seen[h] = l.ID
		}
	}
	if len(seen)+len(b.Unclaimed()) != b.Planes {
		t.Fatalf("held(%d) + unclaimed(%d) != planes(%d)",
			len(seen), len(b.Unclaimed()), b.Planes)
	}
}

func TestPowerNeverGoesNegative(t *testing.T) {
	b := NewBoard(5, 27, names())
	for i := 0; i < 50; i++ {
		b.Resolve()
		for _, l := range b.Lords {
			if l.Power < 0 {
				t.Fatalf("%s went negative on turn %d", l.Name, b.Turn)
			}
		}
	}
}

func TestDispatchMentionsEveryLord(t *testing.T) {
	b := NewBoard(13, 27, names())
	b.Resolve()
	d := b.Dispatch()
	for _, n := range names() {
		if !strings.Contains(d, n) {
			t.Errorf("dispatch omits %q", n)
		}
	}
	if !strings.Contains(d, "spread") {
		t.Error("dispatch should report the spread")
	}
}

func TestItoaMatchesTheObvious(t *testing.T) {
	cases := []struct {
		in   int
		want string
	}{{0, "0"}, {7, "7"}, {42, "42"}, {-1, "-1"}, {-12345, "-12345"}, {1000000, "1000000"}}
	for _, c := range cases {
		if got := itoa(c.in); got != c.want {
			t.Errorf("itoa(%d) = %q, want %q", c.in, got, c.want)
		}
	}
}
