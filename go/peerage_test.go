// THE PEERAGE'S SPECIFICATION, EXECUTABLE.
//
// POLYITCH-BRAG: `TABLE-DRIVEN SPEC` — the dignity ladder is data, and these
// tests read the same table the code does, so a rule that stops matching its
// own row is caught rather than argued about.

package main

import (
	"errors"
	"testing"
)

func TestDignityLadderIsCoherent(t *testing.T) {
	// Requirements must climb. A dignity that is easier to reach than the one
	// below it would be reachable by accident.
	last := -1
	lastPlanes := -1
	for _, r := range dignityRules {
		if r.MinHold <= last {
			t.Errorf("%v needs %d parcels, no more than the rung below (%d)", r.Dignity, r.MinHold, last)
		}
		if r.Planes < lastPlanes {
			t.Errorf("%v needs fewer planes than the rung below", r.Dignity)
		}
		last, lastPlanes = r.MinHold, r.Planes
		if r.Name == "" || r.Style == "" {
			t.Errorf("%v has no name or style", r.Dignity)
		}
	}
}

// THE PLANE IS THE BOUNDARY. This is the definition the whole roadmap rests on
// and it must be exactly one rung wide.
func TestPlaneIsTheMinorMajorBoundary(t *testing.T) {
	for _, d := range []Dignity{DignHedge, DignJarl, DignViscount, DignGraf, DignWrit} {
		if !d.IsMinor() {
			t.Errorf("%v holds no whole plane and is not a House Minor", d)
		}
	}
	for _, d := range []Dignity{DignSeated, DignEmir, DignCadastre, DignMarquess, DignRaja, DignRim, DignMarcher, DignKhan, DignDaimyo, DignUnmaker, DignPrince, DignKnyaz, DignNinefold, DignArchon, DignEmperor} {
		if d.IsMinor() {
			t.Errorf("%v holds a plane or more and is still counted Minor", d)
		}
	}
	// And the arithmetic agrees with the table: holding no whole plane can
	// never produce a Major dignity however many parcels you have.
	for parcels := 0; parcels < 60; parcels++ {
		if got := dignityFor(parcels, 0); !got.IsMinor() {
			t.Errorf("%d parcels but no whole plane produced %v", parcels, got)
		}
	}
}

func TestDignityForClimbsWithHolding(t *testing.T) {
	cases := []struct {
		parcels, planes int
		want            Dignity
	}{
		{1, 0, DignHedge},
		{2, 0, DignJarl},
		{3, 0, DignViscount},
		{4, 0, DignGraf},
		{5, 0, DignWrit},
		{6, 1, DignSeated},
		{8, 1, DignEmir},
		{9, 1, DignCadastre},
		{10, 1, DignMarquess},
		{12, 1, DignRaja},
		{13, 1, DignRim},
		{14, 2, DignMarcher},
		{16, 2, DignKhan},
		{18, 2, DignDaimyo},
		{19, 2, DignUnmaker},
		{20, 3, DignPrince},
		{23, 3, DignKnyaz},
		{24, 3, DignNinefold},
		{26, 4, DignArchon},
		{30, 5, DignEmperor},
	}
	for _, c := range cases {
		if got := dignityFor(c.parcels, c.planes); got != c.want {
			t.Errorf("%d parcels / %d planes -> %v, want %v", c.parcels, c.planes, got, c.want)
		}
	}
}

// THE THRONE IS EMPTY AT THE START. The whole Vacant Throne design rests on
// this being a real state rather than a default nobody set.
func TestTheThroneBeginsVacant(t *testing.T) {
	p := NewPeerage(1234)
	p.Found(40, 9)
	if !p.ThroneVacant() {
		t.Fatal("somebody was Emperor before the game began")
	}
	if p.EmperorID() != -1 {
		t.Errorf("vacant throne reported holder %d", p.EmperorID())
	}
	for _, x := range p.All() {
		if x.Dignity() == DignEmperor {
			t.Errorf("%s is styled Emperor on a vacant throne", x.Name())
		}
	}
}

func TestFoundProducesAPyramid(t *testing.T) {
	p := NewPeerage(99)
	if n := p.Found(50, 9); n != 50 {
		t.Fatalf("founded %d peers, want 50", n)
	}
	tally := p.TallyByDignity()
	if tally[DignHedge] <= tally[DignMarcher] {
		t.Errorf("not a pyramid: %d hedge-lords, %d marchers", tally[DignHedge], tally[DignMarcher])
	}
	if len(p.Minors()) <= len(p.Majors()) {
		t.Errorf("Minors (%d) should outnumber Majors (%d)", len(p.Minors()), len(p.Majors()))
	}
	// Everyone must be styled and want something.
	for _, x := range p.All() {
		if x.Style() == "" || x.Wants() == "" {
			t.Errorf("peer %d has no style or no agenda", x.PeerID())
		}
	}
}

func TestAcclaimRequiresAVacancyAndEligibility(t *testing.T) {
	p := NewPeerage(7)
	p.Found(40, 9)

	// Somebody who does not hold enough cannot be raised.
	small := p.Minors()
	if len(small) == 0 {
		t.Fatal("no Minor houses to test with")
	}
	if err := p.Acclaim(small[0].PeerID(), 10); !errors.Is(err, ErrNotEligible) {
		t.Errorf("a hedge-lord was acclaimed: %v", err)
	}

	// Make somebody eligible and raise them.
	big := p.All()[0]
	pt := p.patentOf(big)
	pt.parcels, pt.planes = 40, 6
	if err := p.Acclaim(big.PeerID(), 12); err != nil {
		t.Fatalf("eligible peer refused: %v", err)
	}
	if p.ThroneVacant() {
		t.Error("throne still vacant after a successful acclaim")
	}
	if p.EmperorID() != big.PeerID() {
		t.Error("the wrong peer is on the throne")
	}
	// And a second acclaim is refused.
	if err := p.Acclaim(big.PeerID(), 13); !errors.Is(err, ErrThroneFilled) {
		t.Errorf("the throne was filled twice: %v", err)
	}
}

// A CYCLE MUST BE IMPOSSIBLE. rust/src/retinue.rs gets this from ownership; Go
// will happily build one, so it is checked. A circular oath hangs any walk of
// the chain, which is the kind of bug that only shows up on a large realm.
func TestOathsCannotCloseACircle(t *testing.T) {
	p := NewPeerage(3)
	p.Found(10, 3)
	ids := make([]int, 0, 4)
	for _, x := range p.All()[:4] {
		ids = append(ids, x.PeerID())
	}
	if err := p.Swear(ids[1], ids[0]); err != nil {
		t.Fatalf("first oath: %v", err)
	}
	if err := p.Swear(ids[2], ids[1]); err != nil {
		t.Fatalf("second oath: %v", err)
	}
	// Closing the ring must be refused.
	if err := p.Swear(ids[0], ids[2]); !errors.Is(err, ErrWouldCycle) {
		t.Errorf("a circular oath was permitted: %v", err)
	}
	// And swearing to yourself.
	if err := p.Swear(ids[0], ids[0]); !errors.Is(err, ErrSelfSworn) {
		t.Errorf("a peer swore to themselves: %v", err)
	}
	// The chain must terminate.
	chain := p.Chain(ids[2])
	if len(chain) != 2 || chain[0] != ids[1] || chain[1] != ids[0] {
		t.Errorf("chain came out %v, want [%d %d]", chain, ids[1], ids[0])
	}
}

func TestStyleRollDescendsAndCaps(t *testing.T) {
	if LesserCount(1) != 0 {
		t.Error("one seat is the main title only")
	}
	if LesserCount(8) != SubsidyCap {
		t.Errorf("lesser titles must cap at %d, got %d", SubsidyCap, LesserCount(8))
	}
	got := StyleRoll("Aldis", "Baron of the Turf",
		[]string{"Thane of Nine Wells", "Lord of Low Ford", "Keeper of Ash Gate", "Warden of the Ford", "Thane of Salt", "of Extra"},
		[]string{"the Quiet", "Defender of the Word"})
	if got[:5] != "Aldis" {
		t.Errorf("roll should open with the name: %s", got)
	}
	if !containsAll(got, "Baron of the Turf", "Thane of Nine Wells", "called the Quiet") {
		t.Errorf("roll missing clauses: %s", got)
	}
	if containsAll(got, "of Extra") {
		t.Errorf("sixth lesser should be dropped: %s", got)
	}
}

func TestLettersPatentOpensLikeAGrant(t *testing.T) {
	line := LettersPatent("town", "Low Ford", 0)
	if !stringHas(line, "these presents") && !stringHas(line, "these letters") {
		t.Errorf("a grant must speak like a grant: %s", line)
	}
	if !stringHas(line, "Low Ford") {
		t.Errorf("the writ must name the town: %s", line)
	}
	throne := LettersPatent("throne", "", 1)
	if !stringHas(throne, "Lords Spiritual") {
		t.Errorf("the Seat wants the long form: %s", throne)
	}
}

func TestPickCognomensFilesTheWordAndTheRide(t *testing.T) {
	oath := PickCognomens(2, 0, 0, 0, 0, 0)
	if len(oath) == 0 || oath[0] != "Defender of the Word" {
		t.Errorf("two kept dates and none broken is Fidei Defensor, got %v", oath)
	}
	late := PickCognomens(0, 2, 0, 0, 0, 0)
	if len(late) == 0 || late[0] != "Date-Passed" {
		t.Errorf("broken dates should brand them, got %v", late)
	}
	graze := PickCognomens(0, 0, 14, 4, 0, 0)
	if !containsAll(joinCogs(graze), "the Grazer") {
		t.Errorf("a graze-heavy ride should be called the Grazer, got %v", graze)
	}
}

func containsAll(s string, bits ...string) bool {
	for _, b := range bits {
		if len(b) == 0 || !stringHas(s, b) {
			return false
		}
	}
	return true
}

func stringHas(s, sub string) bool {
	return len(s) >= len(sub) && (s == sub || len(sub) == 0 || indexOf(s, sub) >= 0)
}

func indexOf(s, sub string) int {
	for i := 0; i+len(sub) <= len(s); i++ {
		if s[i:i+len(sub)] == sub {
			return i
		}
	}
	return -1
}

func joinCogs(c []string) string {
	out := ""
	for i, x := range c {
		if i > 0 {
			out += ","
		}
		out += x
	}
	return out
}

// THE SUBTREE IS WHAT A DEFECTION COSTS — the mechanic the intrigue design
// rests on, so it must be exactly right.
func TestSubtreeIsWhatWouldWalkAway(t *testing.T) {
	p := NewPeerage(5)
	p.Found(12, 3)
	ids := []int{}
	for _, x := range p.All()[:5] {
		ids = append(ids, x.PeerID())
	}
	// 0 <- 1 <- {2,3}, and 4 unrelated
	p.Swear(ids[1], ids[0])
	p.Swear(ids[2], ids[1])
	p.Swear(ids[3], ids[1])

	sub := p.Subtree(ids[0])
	if len(sub) != 3 {
		t.Errorf("subtree of the head is %v, want three below", sub)
	}
	mid := p.Subtree(ids[1])
	if len(mid) != 2 {
		t.Errorf("subtree of the middle is %v, want two", mid)
	}
	if len(p.Subtree(ids[4])) != 0 {
		t.Error("an unsworn peer has a subtree")
	}
}

func TestSwearingAgainLeavesTheOldLiege(t *testing.T) {
	p := NewPeerage(11)
	p.Found(8, 2)
	ids := []int{p.All()[0].PeerID(), p.All()[1].PeerID(), p.All()[2].PeerID()}
	p.Swear(ids[2], ids[0])
	if len(p.Subtree(ids[0])) != 1 {
		t.Fatal("the first oath did not take")
	}
	p.Swear(ids[2], ids[1])
	if len(p.Subtree(ids[0])) != 0 {
		t.Error("the old liege still counts them as sworn")
	}
	if len(p.Subtree(ids[1])) != 1 {
		t.Error("the new liege does not count them")
	}
}

func TestPrecedenceIsATotalOrder(t *testing.T) {
	sig := func() string {
		p := NewPeerage(555)
		p.Found(40, 9)
		s := ""
		for _, x := range p.All() {
			s += itoa(x.PeerID()) + ":" + itoa(int(x.Dignity())) + ";"
		}
		return s
	}
	if a, b := sig(), sig(); a != b {
		t.Errorf("precedence is not deterministic\n a=%s\n b=%s", a, b)
	}
	// And it really is ordered by dignity.
	p := NewPeerage(555)
	p.Found(40, 9)
	last := DignEmperor + 1
	for _, x := range p.All() {
		if x.Dignity() > last {
			t.Errorf("peer %d (%v) sorts above a higher dignity", x.PeerID(), x.Dignity())
		}
		last = x.Dignity()
	}
}

func TestForemostIsTheClosestToTheThrone(t *testing.T) {
	p := NewPeerage(21)
	p.Found(40, 9)
	f, ok := p.Foremost()
	if !ok {
		t.Fatal("no foremost peer in a realm of forty")
	}
	score := func(x Peer) int { return x.Parcels() + x.Planes()*10 + int(x.Dignity())*20 }
	for _, x := range p.All() {
		if score(x) > score(f) {
			t.Errorf("%s outranks the foremost", x.Name())
		}
	}
}

func TestEligibilityMatchesTheTable(t *testing.T) {
	p := NewPeerage(31)
	p.Found(40, 9)
	r := ruleFor(DignEmperor)
	for _, id := range p.Eligible() {
		x, err := p.Get(id)
		if err != nil {
			t.Fatalf("eligible list names a missing peer %d", id)
		}
		if x.Parcels() < r.MinHold || x.Planes() < r.Planes {
			t.Errorf("%s is listed eligible on %d parcels / %d planes", x.Name(), x.Parcels(), x.Planes())
		}
	}
}

func TestDignityHasManyMouths(t *testing.T) {
	for _, r := range dignityRules {
		if int(r.Dignity) >= len(dignityTitles) {
			t.Errorf("%v has no title row", r.Dignity)
			continue
		}
		xs := dignityTitles[r.Dignity]
		if len(xs) < 7 {
			t.Errorf("%v has only %d mouths, want at least 7", r.Dignity, len(xs))
		}
		seen := map[string]bool{}
		for _, mouth := range xs {
			if mouth.Name == "" || mouth.Style == "" {
				t.Errorf("%v has an empty mouth", r.Dignity)
			}
			if seen[mouth.Name] {
				t.Errorf("%v repeats mouth %q", r.Dignity, mouth.Name)
			}
			seen[mouth.Name] = true
		}
	}
}

func TestLookupFailureIsWrapped(t *testing.T) {
	p := NewPeerage(1)
	if _, err := p.Get(9999); !errors.Is(err, ErrNoSuchPeer) {
		t.Errorf("got %v, want ErrNoSuchPeer", err)
	}
	if err := p.Swear(9999, 1); !errors.Is(err, ErrNoSuchPeer) {
		t.Errorf("swearing for a missing peer gave %v", err)
	}
}

func TestEveryPeerDescribesThemselves(t *testing.T) {
	p := NewPeerage(88)
	p.Found(30, 6)
	for _, x := range p.All() {
		d, err := p.Describe(x.PeerID())
		if err != nil {
			t.Fatalf("describing %d: %v", x.PeerID(), err)
		}
		if len(d) < 20 {
			t.Errorf("peer %d describes themselves in %d characters", x.PeerID(), len(d))
		}
	}
}

func TestNamesVaryAndAreStyled(t *testing.T) {
	p := NewPeerage(404)
	p.Found(40, 9)
	seen := map[string]bool{}
	for _, x := range p.All() {
		seen[x.Name()] = true
	}
	// Forty peers should not be six people.
	if len(seen) < 25 {
		t.Errorf("only %d distinct names among 40 peers", len(seen))
	}
}
