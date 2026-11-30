// THE SPECIFICATION, WHICH HAPPENS TO BE EXECUTABLE.
//
// POLYITCH-BRAG: `TABLE-DRIVEN SPEC` — the rules of the NPC world and the
// abodes are stated here as DATA, and the tests read the same tables the code
// does. Where a rule can be restated independently of its implementation it is,
// because a test that merely echoes the code it tests proves only that the code
// was copied correctly.

package main

import (
	"errors"
	"testing"
)

// -----------------------------------------------------------------------------
// The folk table
// -----------------------------------------------------------------------------

func TestFolkTableIsCompleteAndDistinct(t *testing.T) {
	// Every Folk constant must have exactly one row. A missing row would fall
	// through to plainsborn and be invisible.
	seen := map[Folk]int{}
	for _, tr := range folkTable {
		seen[tr.Folk]++
	}
	for f := FolkPlainsborn; f <= FolkGlassborn; f++ {
		if seen[f] != 1 {
			t.Errorf("folk %v has %d rows, want exactly 1", f, seen[f])
		}
		if f.String() == "unknown" {
			t.Errorf("folk %d has no name", int(f))
		}
	}
	// The table must actually distinguish. Rows that are all zeroes would mean
	// folk are cosmetic.
	differing := 0
	for _, tr := range folkTable {
		if tr.Vigour != 0 || tr.Ride != 0 || tr.Courtesy != 0 {
			differing++
		}
	}
	if differing < 5 {
		t.Errorf("only %d folk differ from the baseline; the table says nothing", differing)
	}
	// And a trait must be a trade-off somewhere: nobody is better at everything.
	for _, tr := range folkTable {
		if tr.Vigour > 0 && tr.Ride > 0 && tr.Courtesy > 0 {
			t.Errorf("%v is better at everything, which is not a trait", tr.Folk)
		}
	}
}

func TestTraitOfFallsBackSafely(t *testing.T) {
	if got := traitOf(Folk(99)); got.Folk != FolkPlainsborn {
		t.Errorf("unknown folk fell back to %v, want plainsborn", got.Folk)
	}
}

// -----------------------------------------------------------------------------
// Dispositions
// -----------------------------------------------------------------------------

func TestDispositionOrdering(t *testing.T) {
	// The ordering is load-bearing: `Sides` partitions on `<= Wary`.
	if !(Hostile < Wary && Wary < Neutral && Neutral < Warm && Warm < Devoted) {
		t.Fatal("dispositions are not ordered from hostile to devoted")
	}
	for _, d := range []Disposition{Hostile, Wary, Neutral, Warm, Devoted} {
		if d.String() == "" {
			t.Errorf("disposition %d has no name", int(d))
		}
	}
}

// -----------------------------------------------------------------------------
// The world
// -----------------------------------------------------------------------------

func newTestWorld(t *testing.T) *World {
	t.Helper()
	w := NewWorld(12345, 3, 16)
	if n := w.Populate(24, 0); n == 0 {
		t.Fatal("populate added nobody")
	}
	return w
}

func TestPopulateProducesAMix(t *testing.T) {
	w := newTestWorld(t)
	kinds := map[string]int{}
	for _, x := range w.All() {
		kinds[x.Kind()]++
	}
	// The whole point of five kinds is that a plane has more than one of them.
	if len(kinds) < 3 {
		t.Errorf("populate produced only %d kinds: %v", len(kinds), kinds)
	}
	// Lesser folk and travellers should dominate; lords should be rare. A world
	// of nothing but lords is not a world.
	if kinds["lord"] > kinds["lesser"]+kinds["neutral"] {
		t.Errorf("lords outnumber ordinary folk: %v", kinds)
	}
}

func TestEveryWandererStaysInBounds(t *testing.T) {
	w := newTestWorld(t)
	for tick := 0; tick < 200; tick++ {
		w.Advance()
		for _, x := range w.All() {
			px, py := x.At()
			if px < 0 || px >= w.bounds || py < 0 || py >= w.bounds {
				t.Fatalf("tick %d: %s %d left the plane at %d,%d",
					tick, x.Kind(), x.ID(), px, py)
			}
		}
	}
}

// The world must resolve identically twice, or it cannot be saved or replayed.
func TestTheWorldIsDeterministic(t *testing.T) {
	snapshot := func() string {
		w := NewWorld(999, 2, 12)
		w.Populate(20, 5)
		for i := 0; i < 40; i++ {
			w.Advance()
		}
		s := ""
		for _, x := range w.All() {
			px, py := x.At()
			s += x.Kind() + ":" + itoa(x.ID()) + ":" + itoa(px) + "," + itoa(py) + ";"
		}
		return s
	}
	a, b := snapshot(), snapshot()
	if a != b {
		t.Errorf("two identical worlds diverged\n a=%s\n b=%s", a, b)
	}
}


// The world must be ordered the same way regardless of the order things were
// added — the sweep removes entries and "insertion order" stops meaning
// anything the moment it does.
func TestOrderingIsStableAfterASweep(t *testing.T) {
	w := NewWorld(7, 1, 10)
	w.Populate(16, 0)
	w.Advance()
	before := make([]int, 0, w.Len())
	for _, x := range w.All() {
		before = append(before, x.ID())
	}
	w.sortStable()
	after := make([]int, 0, w.Len())
	for _, x := range w.All() {
		after = append(after, x.ID())
	}
	if len(before) != len(after) {
		t.Fatalf("sorting changed the population %d -> %d", len(before), len(after))
	}
	for i := range before {
		if before[i] != after[i] {
			t.Errorf("sorting is not idempotent at %d: %d != %d", i, before[i], after[i])
		}
	}
}

// -----------------------------------------------------------------------------
// Encounters — the reaction matrix, as a table
// -----------------------------------------------------------------------------

func TestEncounterReactions(t *testing.T) {
	cases := []struct {
		name        string
		make        func() Wanderer
		renown      int
		conspicuity int
		want        Reaction
	}{
		{
			name:        "a covetous lord and a conspicuous rider",
			make:        func() Wanderer { return &LordAbroad{body: body{id: 1, plane: 0}, house: 1, covetous: true} },
			renown:      10,
			conspicuity: 50,
			want:        ReactDemand,
		},
		{
			name:        "a covetous lord and a shabby rider",
			make:        func() Wanderer { return &LordAbroad{body: body{id: 2, plane: 0}, house: 1, covetous: true} },
			renown:      10,
			conspicuity: 5,
			want:        ReactGreet,
		},
		{
			name:   "a rival with a grudge",
			make:   func() Wanderer { return &Rival{body: body{id: 3, plane: 0}, grudge: 4} },
			renown: 50,
			want:   ReactChallenge,
		},
		{
			name:   "a rival with no history",
			make:   func() Wanderer { return &Rival{body: body{id: 4, plane: 0}, renown: 50} },
			renown: 50,
			want:   ReactGreet,
		},
		{
			name:   "an unretained footman",
			make:   func() Wanderer { return &Lesser{body: body{id: 5, plane: 0}, rung: 2} },
			renown: 10,
			want:   ReactOffer,
		},
		{
			name:   "your own retained footman",
			make:   func() Wanderer { return &Lesser{body: body{id: 6, plane: 0}, rung: 2, retained: true} },
			renown: 10,
			want:   ReactGreet,
		},
		{
			name:   "a beast",
			make:   func() Wanderer { return &Beast{body: body{id: 7, plane: 0}, ferocity: 5} },
			renown: 99,
			want:   ReactAttack,
		},
		{
			name:   "a traveller who has heard of you",
			make:   func() Wanderer { return &Traveller{body: body{id: 8, plane: 0}, calling: CallingHerald, errand: "an errand"} },
			renown: 90,
			want:   ReactOffer,
		},
		{
			name:   "a traveller who has not",
			make:   func() Wanderer { return &Traveller{body: body{id: 9, plane: 0}, calling: CallingDrover, errand: "an errand"} },
			renown: 5,
			want:   ReactTrade,
		},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			w := NewWorld(1, 0, 8)
			x := c.make()
			if err := w.Add(x); err != nil {
				t.Fatalf("adding: %v", err)
			}
			e, err := w.Meet(x.ID(), c.renown, c.conspicuity)
			if err != nil {
				t.Fatalf("meeting: %v", err)
			}
			if e.Reaction != c.want {
				t.Errorf("got %v, want %v", e.Reaction, c.want)
			}
			if e.Text == "" {
				t.Error("an encounter with no text tells the player nothing")
			}
		})
	}
}

// A beast is hostile to everyone, however famous you are. Some things are not
// negotiable and the code should say so.
func TestBeastsAreNotImpressedByFame(t *testing.T) {
	b := &Beast{body: body{id: 1}, ferocity: 5}
	for _, renown := range []int{-100, 0, 50, 1000} {
		if d := b.Disposed(renown); d != Hostile {
			t.Errorf("renown %d made a beast %v", renown, d)
		}
	}
}

func TestMeetingSomeoneAbsentIsAWrappedError(t *testing.T) {
	w := NewWorld(1, 0, 8)
	_, err := w.Meet(404, 0, 0)
	if !errors.Is(err, ErrNoSuchWanderer) {
		t.Errorf("got %v, want it to wrap ErrNoSuchWanderer", err)
	}
}

func TestGrudgesMakeFeuds(t *testing.T) {
	w := NewWorld(1, 0, 8)
	r := &Rival{body: body{id: 1}, renown: 50}
	w.Add(r)
	e, _ := w.Meet(1, 50, 0)
	if e.Reaction == ReactChallenge {
		t.Fatal("a rival with no history should not open with a challenge")
	}
	for i := 0; i < 3; i++ {
		if err := w.Aggrieve(1); err != nil {
			t.Fatalf("aggrieving: %v", err)
		}
	}
	e2, _ := w.Meet(1, 50, 0)
	if e2.Reaction != ReactChallenge {
		t.Errorf("after three grudges the rival reacted %v", e2.Reaction)
	}
}

func TestRetainingChangesTheRelationship(t *testing.T) {
	w := NewWorld(1, 0, 8)
	l := &Lesser{body: body{id: 1}, rung: 3}
	w.Add(l)
	if d := l.Disposed(0); d == Devoted {
		t.Fatal("an unretained footman should not start devoted")
	}
	rung, err := w.Retain(1)
	if err != nil {
		t.Fatalf("retaining: %v", err)
	}
	if rung != "serjeant" {
		t.Errorf("retained a %q, want serjeant", rung)
	}
	if d := l.Disposed(0); d != Devoted {
		t.Errorf("a retained footman is %v, want devoted", d)
	}
	// And a retained follower stops wandering off.
	before := coord(l)
	for i := 0; i < 20; i++ {
		w.Advance()
	}
	if coord(l) != before {
		t.Error("a retained footman wandered away from their lord")
	}
}

func TestRetainingSomethingThatIsNotAFootmanFails(t *testing.T) {
	w := NewWorld(1, 0, 8)
	w.Add(&Beast{body: body{id: 1}, ferocity: 3})
	if _, err := w.Retain(1); err == nil {
		t.Error("a beast was taken into service")
	}
}

// -----------------------------------------------------------------------------
// The abodes
// -----------------------------------------------------------------------------

func TestGrandeurThresholdsClimb(t *testing.T) {
	last := -1 << 30
	for _, g := range []Grandeur{GrandeurSteading, GrandeurManor, GrandeurKeep, GrandeurCourt} {
		th := g.Threshold()
		if th <= last {
			t.Errorf("%v admits at %d, no harder than the rung below (%d)", g, th, last)
		}
		last = th
		if g.String() == "unknown" {
			t.Errorf("grandeur %d has no name", int(g))
		}
	}
}

func TestRefusalCostsClimbWithWhatIsAsked(t *testing.T) {
	// A request you can refuse for free is a menu, not a request.
	if RequestNothing.RefusalCost() != 0 {
		t.Error("refusing nothing should cost nothing")
	}
	for _, r := range []Request{RequestErrand, RequestGear, RequestOath, RequestLists, RequestSilence, RequestTithe} {
		if r.RefusalCost() <= 0 {
			t.Errorf("refusing %v is free", r)
		}
	}
	// An oath is the heaviest thing anyone can ask for.
	if RequestOath.RefusalCost() <= RequestErrand.RefusalCost() {
		t.Error("refusing an oath costs no more than refusing an errand")
	}
}

func TestFoundBuildsAPyramid(t *testing.T) {
	r := NewRealm(4242)
	if n := r.Found(60, 9); n != 60 {
		t.Fatalf("founded %d halls, want 60", n)
	}
	steadings := r.CountGrandeur(GrandeurSteading)
	courts := r.CountGrandeur(GrandeurCourt)
	if steadings <= courts {
		t.Errorf("%d steadings and %d courts is not a pyramid", steadings, courts)
	}
	if courts == 0 {
		t.Error("a realm with no court has nowhere for the Great Game to happen")
	}
}

// STANDING IS A CURRENCY. The number of doors open to a rider must rise with
// their standing, or the whole system is decorative.
func TestStandingOpensDoors(t *testing.T) {
	r := NewRealm(77)
	r.Found(80, 9)
	last := -1
	for _, standing := range []int{-50, -10, 10, 30, 70, 200} {
		open := len(r.OpenTo(standing))
		if open < last {
			t.Errorf("standing %d opens %d doors, fewer than the tier below (%d)",
				standing, open, last)
		}
		last = open
	}
	if len(r.OpenTo(-50)) >= len(r.OpenTo(200)) {
		t.Error("standing makes no difference to where you are received")
	}
}

func TestArrivingBeneathNoticeIsRefused(t *testing.T) {
	r := NewRealm(5)
	s := newSeat(1, 2, 0, 3, 3, "Someone Grand")
	h := &Court{seat: s, factions: 3, imperial: true}
	r.add(h, &h.seat)

	v, err := r.Arrive(1, 99, 0, 1, 10)
	if !errors.Is(err, ErrBeneathNotice) {
		t.Fatalf("got %v, want ErrBeneathNotice", err)
	}
	if v.Received {
		t.Error("refused at the gate but recorded as received")
	}
	// And they are not now a guest.
	if h.IsGuest(99) {
		t.Error("someone turned away at the gate became a guest")
	}
}

// GUEST-RIGHT BINDS BOTH WAYS, and the half that binds the PLAYER is the
// interesting one.
func TestGuestRightForbidsViolence(t *testing.T) {
	r := NewRealm(5)
	s := newSeat(1, 2, 0, 3, 3, "A Hedge Lord")
	h := &Steading{seat: s, crop: 5}
	r.add(h, &h.seat)

	v, err := r.Arrive(1, 42, 10, 1, 5)
	if err != nil {
		t.Fatalf("arriving: %v", err)
	}
	if !v.Received {
		t.Fatal("a steading turned away an ordinary rider")
	}
	if !v.GuestRight {
		t.Fatal("bread and salt were not set; guest-right did not attach")
	}
	// Drawing steel at a table that has fed you is refused.
	if err := r.StrikeInHall(1, 42); !errors.Is(err, ErrGuestRightHeld) {
		t.Errorf("striking a host gave %v, want ErrGuestRightHeld", err)
	}
	// Once you have left, it is merely a crime.
	if _, err := r.Accept(1, 42); err != nil {
		t.Fatalf("accepting: %v", err)
	}
	if err := r.StrikeInHall(1, 42); err != nil {
		t.Errorf("striking after leaving gave %v, want it permitted", err)
	}
	if !h.IsBarred(42) {
		t.Error("a hall that was attacked did not bar the attacker")
	}
}

func TestRefusingCostsMoreAtGranderHalls(t *testing.T) {
	mk := func(g Grandeur) *Realm {
		r := NewRealm(1)
		s := newSeat(1, 0, 0, 0, 0, "Host")
		s.standing = 10
		switch g {
		case GrandeurSteading:
			h := &Steading{seat: s, crop: 4}
			r.add(h, &h.seat)
		case GrandeurManor:
			h := &Manor{seat: s, steward: "Ord"}
			r.add(h, &h.seat)
		case GrandeurKeep:
			h := &Keep{seat: s, walls: 20}
			r.add(h, &h.seat)
		default:
			h := &Court{seat: s, factions: 2, imperial: true}
			r.add(h, &h.seat)
		}
		return r
	}
	last := -1
	for _, g := range []Grandeur{GrandeurSteading, GrandeurManor, GrandeurKeep, GrandeurCourt} {
		r := mk(g)
		// Arrive with enough standing to be received anywhere.
		if _, err := r.Arrive(1, 1, 500, 0, 5); err != nil {
			t.Fatalf("%v: arriving: %v", g, err)
		}
		cost, err := r.Refuse(1, 1)
		if err != nil {
			t.Fatalf("%v: refusing: %v", g, err)
		}
		if cost <= last {
			t.Errorf("refusing a %v costs %d, no more than the rung below (%d)", g, cost, last)
		}
		last = cost
	}
}

func TestAcceptingMendsAndRefusingOffends(t *testing.T) {
	r := NewRealm(1)
	s := newSeat(1, 0, 0, 0, 0, "Host")
	h := &Manor{seat: s, steward: "Vell"}
	r.add(h, &h.seat)

	if _, err := r.Arrive(1, 1, 100, 0, 5); err != nil {
		t.Fatalf("arriving: %v", err)
	}
	if _, err := r.Refuse(1, 1); err != nil {
		t.Fatalf("refusing: %v", err)
	}
	offended := h.Offence()
	if offended <= 0 {
		t.Fatal("a refusal gave no offence")
	}
	// Come back and accept: the offence should ease.
	if _, err := r.Arrive(1, 1, 100, 0, 5); err != nil {
		t.Fatalf("arriving again: %v", err)
	}
	if _, err := r.Accept(1, 1); err != nil {
		t.Fatalf("accepting: %v", err)
	}
	if h.Offence() >= offended {
		t.Errorf("offence %d did not ease after an accepted request (was %d)",
			h.Offence(), offended)
	}
}

func TestYouCannotArriveTwiceWithoutLeaving(t *testing.T) {
	r := NewRealm(1)
	s := newSeat(1, 0, 0, 0, 0, "Host")
	h := &Steading{seat: s, crop: 4}
	r.add(h, &h.seat)
	if _, err := r.Arrive(1, 1, 10, 0, 0); err != nil {
		t.Fatalf("arriving: %v", err)
	}
	if _, err := r.Arrive(1, 1, 10, 0, 0); !errors.Is(err, ErrAlreadyAGuest) {
		t.Errorf("got %v, want ErrAlreadyAGuest", err)
	}
}

// The covetous system, at the table. Conspicuous gear must be noticed.
func TestConspicuousGearIsNoticedAtTable(t *testing.T) {
	mk := func(consp int) *Visit {
		r := NewRealm(1)
		s := newSeat(1, 0, 0, 0, 0, "Host")
		s.standing = 90
		h := &Court{seat: s, factions: 2, imperial: true}
		r.add(h, &h.seat)
		v, err := r.Arrive(1, 1, 500, 0, consp)
		if err != nil {
			t.Fatalf("arriving: %v", err)
		}
		return v
	}
	if mk(5).Coveted {
		t.Error("shabby gear was coveted")
	}
	rich := mk(80)
	if !rich.Coveted {
		t.Error("a relic at an imperial court went unnoticed")
	}
	if rich.Asked != RequestGear {
		t.Errorf("an imperial court asked for %v, want your gear", rich.Asked)
	}
}

// Every custom must be able to fire at least once, or it is dead code wearing
// a name.
func TestEveryCustomCanFire(t *testing.T) {
	fired := map[string]bool{}
	probes := []struct {
		standing, house, consp, larder, offence int
		received                                bool
	}{
		{10, 0, 0, 10, 0, true},
		{500, -1, 0, 10, 0, true},
		{10, -1, 0, 10, 0, true},
		{10, 0, 90, 10, 0, true},
		{10, 0, 0, 0, 0, true},
		{10, 0, 0, 10, 3, true},
	}
	for _, p := range probes {
		v := &Visit{
			Received: p.received, Standing: p.standing, House: p.house,
			Conspicuity: p.consp, Larder: p.larder, PriorOffence: p.offence,
			HostStanding: 10, Warmth: 2,
		}
		for _, c := range customs {
			if c.Rule(v) != "" {
				fired[c.Name] = true
			}
		}
	}
	for _, c := range customs {
		if !fired[c.Name] {
			t.Errorf("the custom %q never fires under any probe", c.Name)
		}
	}
}

func TestOpinionTracksHowYouHaveBehaved(t *testing.T) {
	r := NewRealm(9)
	r.Found(30, 4)
	base := r.OpinionOf(1)
	// Get received somewhere.
	for _, h := range r.OpenTo(500) {
		if _, err := r.Arrive(h.HallID(), 1, 500, 0, 0); err == nil {
			break
		}
	}
	if r.OpinionOf(1) <= base {
		t.Error("being received improved nobody's opinion")
	}
}

func TestGrandestFindsTheBestHallOnAPlane(t *testing.T) {
	r := NewRealm(31)
	r.Found(50, 5)
	for plane := 0; plane < 5; plane++ {
		h, ok := r.Grandest(plane)
		if !ok {
			continue
		}
		p, _, _ := h.Where()
		if p != plane {
			t.Errorf("grandest hall on plane %d is actually on %d", plane, p)
		}
		for _, other := range r.halls {
			op, _, _ := other.Where()
			if op == plane && other.Grand() > h.Grand() {
				t.Errorf("plane %d: %v is grander than the chosen %v",
					plane, other.Grand(), h.Grand())
			}
		}
	}
}

func TestRealmIsDeterministic(t *testing.T) {
	sig := func() string {
		r := NewRealm(555)
		r.Found(40, 6)
		s := ""
		for _, h := range r.halls {
			p, x, y := h.Where()
			s += itoa(h.HallID()) + ":" + itoa(int(h.Grand())) + ":" +
				itoa(p) + "," + itoa(x) + "," + itoa(y) + ";"
		}
		return s
	}
	if a, b := sig(), sig(); a != b {
		t.Errorf("two identical realms differ\n a=%s\n b=%s", a, b)
	}
}

func TestHallLookupFailureIsWrapped(t *testing.T) {
	r := NewRealm(1)
	if _, err := r.Hall(404); !errors.Is(err, ErrNoSuchHall) {
		t.Errorf("got %v, want ErrNoSuchHall", err)
	}
	if _, err := r.Arrive(404, 1, 100, 0, 0); !errors.Is(err, ErrNoSuchHall) {
		t.Errorf("arriving at a missing hall gave %v", err)
	}
}

func TestEveryHallDescribesItself(t *testing.T) {
	r := NewRealm(88)
	r.Found(40, 5)
	for _, h := range r.halls {
		d := h.Describe()
		if len(d) < 20 {
			t.Errorf("hall %d describes itself in %d characters", h.HallID(), len(d))
		}
	}
}

// The boons and requests must all be named, or the log prints "unknown".
func TestEveryBoonAndRequestIsNamed(t *testing.T) {
	for b := BoonNone; b <= BoonIntroduction; b++ {
		if b.String() == "unknown" {
			t.Errorf("boon %d has no name", int(b))
		}
	}
	for r := RequestNothing; r <= RequestTithe; r++ {
		if r.String() == "unknown" {
			t.Errorf("request %d has no name", int(r))
		}
	}
	for r := ReactPass; r <= ReactOffer; r++ {
		if r.String() == "unknown" {
			t.Errorf("reaction %d has no name", int(r))
		}
	}
	for c := CallingNone; c <= CallingQuencher; c++ {
		if c.String() == "unknown" {
			t.Errorf("calling %d has no name", int(c))
		}
	}
}
