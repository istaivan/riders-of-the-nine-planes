// THE ABODES — where lords and ladies actually live, and what happens when you
// turn up at the door.
//
// =============================================================================
// TECHNIQUE CITATIONS (POLYGLOT ROADMAP §--brag: name the trick, or do not
// write the lines).
// =============================================================================
//
//	INTERFACES        `Hall` is one contract over four very different kinds of
//	                  seat, from a hedge-lord's fortified farm to an Emperor's
//	                  court. Arriving somewhere does not need to know which.
//	EMBEDDING         `seat` carries the common furniture — house, guards,
//	                  standing, the state of the larder — and each hall embeds it.
//	MAPS AS SETS      Who has been received, and who has been turned away, as
//	                  `map[int]struct{}` — the zero-byte value that says "this is
//	                  a set, not a table".
//	GENERICS          `bestBy` picks the richest hall, the nearest hall, or the
//	                  most offended one, written once over a comparable key.
//	CLOSURES          Hospitality rules are functions stored in a table, so a
//	                  hall's manners are DATA rather than a switch — and adding a
//	                  custom is adding a row.
//	DEFER             An audience always closes properly, even when a rule
//	                  refuses partway through. A door left open is a bug that
//	                  only shows up three visits later.
//	ERROR WRAPPING    Sentinel errors + %w, so a caller can errors.Is a refused
//	                  audience without matching on prose.
//	STRINGS.BUILDER   Court description assembled once per visit rather than by
//	                  repeated concatenation.
//
// WHY THE GAME WANTED IT: the roadmap asks "have we met the lord/ladies in their
// abodes either? lets add all that pretty soon". An abode is not a shop. It is
// the one place in the game where STANDING is the currency and where the Great
// Game's politics are things you can walk into — a lord who covets your barding
// is a nuisance in the field and a crisis at their own table, because at their
// table you are a guest and refusing them is an insult with consequences.
//
// THE RULE THIS ADDS: HOSPITALITY BINDS BOTH WAYS. A hall that receives you may
// not harm you, and a guest who is received may not refuse a request outright
// without cost. That is what makes an invitation dangerous.
//
// TinyGo-safe: no goroutines, no reflection, no os/fs. Deterministic ints.

package main

import (
	"errors"
	"fmt"
	"sort"
	"strings"
)

// -----------------------------------------------------------------------------
// 0. ERRORS
// -----------------------------------------------------------------------------

var (
	ErrNoSuchHall     = errors.New("no such hall")
	ErrBarred         = errors.New("you are barred from this hall")
	ErrBeneathNotice  = errors.New("you are beneath their notice")
	ErrLarderEmpty    = errors.New("the hall cannot feed you")
	ErrAlreadyAGuest  = errors.New("you are already a guest here")
	ErrNotAGuest      = errors.New("you are not a guest here")
	ErrGuestRightHeld = errors.New("guest-right forbids it")
)

type HallError struct {
	Hall int
	What string
	Err  error
}

func (e *HallError) Error() string {
	return fmt.Sprintf("%s at hall %d: %v", e.What, e.Hall, e.Err)
}

func (e *HallError) Unwrap() error { return e.Err }

// -----------------------------------------------------------------------------
// 1. THE CONTRACT
// -----------------------------------------------------------------------------

// Grandeur is how much hall a hall is.
type Grandeur int

const (
	GrandeurSteading Grandeur = iota // a fortified farm with pretensions
	GrandeurManor                    // a proper seat with a proper table
	GrandeurKeep                     // walls, a garrison, and a hard opinion
	GrandeurCourt                    // where the Great Game is actually played
)

var grandeurNames = [...]string{"steading", "manor", "keep", "court"}

func (g Grandeur) String() string {
	if int(g) < 0 || int(g) >= len(grandeurNames) {
		return "unknown"
	}
	return grandeurNames[g]
}

// Threshold is the standing below which you are not received at all.
func (g Grandeur) Threshold() int {
	switch g {
	case GrandeurSteading:
		return -20
	case GrandeurManor:
		return 0
	case GrandeurKeep:
		return 25
	default:
		return 60
	}
}

// Hall is somewhere you can arrive at.
type Hall interface {
	HallID() int
	House() int
	Where() (plane, x, y int)
	Grand() Grandeur
	// Receives says whether a rider of this standing gets through the door.
	Receives(standing int) bool
	// Boon is what this hall can do for a guest it likes.
	Boon() Boon
	// Ask is what it will want in return, which is the interesting half.
	Ask() Request
	Describe() string
}

// -----------------------------------------------------------------------------
// 2. THE SHARED SEAT
//
// TECHNIQUE: embedding.
// -----------------------------------------------------------------------------

type seat struct {
	id       int
	house    int
	plane    int
	x, y     int
	guards   int
	larder   int
	standing int
	lordName string
	// TECHNIQUE: maps as sets. `struct{}` is zero bytes and says plainly that
	// this is membership, not a lookup table with a value nobody reads.
	received map[int]struct{}
	barred   map[int]struct{}
	guests   map[int]struct{}
	offended int
}

func newSeat(id, house, plane, x, y int, name string) seat {
	return seat{
		id: id, house: house, plane: plane, x: x, y: y,
		guards: 4, larder: 10, standing: 20, lordName: name,
		received: make(map[int]struct{}),
		barred:   make(map[int]struct{}),
		guests:   make(map[int]struct{}),
	}
}

func (s *seat) HallID() int                { return s.id }
func (s *seat) House() int                 { return s.house }
func (s *seat) Where() (int, int, int)     { return s.plane, s.x, s.y }
func (s *seat) LordName() string           { return s.lordName }
func (s *seat) Offence() int               { return s.offended }
func (s *seat) GuestCount() int            { return len(s.guests) }
func (s *seat) HasReceived(who int) bool   { _, ok := s.received[who]; return ok }
func (s *seat) IsBarred(who int) bool      { _, ok := s.barred[who]; return ok }
func (s *seat) IsGuest(who int) bool       { _, ok := s.guests[who]; return ok }

func (s *seat) bar(who int) {
	s.barred[who] = struct{}{}
	delete(s.guests, who)
}

func (s *seat) welcome(who int) {
	s.received[who] = struct{}{}
	s.guests[who] = struct{}{}
}

func (s *seat) showOut(who int) {
	delete(s.guests, who)
}

// -----------------------------------------------------------------------------
// 3. BOONS AND REQUESTS
// -----------------------------------------------------------------------------

type Boon int

const (
	BoonNone Boon = iota
	BoonBed          // rest, and a plane's travel without wear
	BoonForage       // the larder opens
	BoonSmith        // a piece of gear repaired or improved
	BoonEscort       // guards ride with you for a while
	BoonWrit         // a document that opens other doors
	BoonName         // the hall names your mount, which is not nothing
	BoonIntroduction // a word put in at a greater hall
)

var boonNames = [...]string{
	"none", "a bed", "the larder", "the forge", "an escort",
	"a writ", "a name for your mount", "an introduction",
}

func (b Boon) String() string {
	if int(b) < 0 || int(b) >= len(boonNames) {
		return "unknown"
	}
	return boonNames[b]
}

type Request int

const (
	RequestNothing Request = iota
	RequestErrand          // carry something, fetch something
	RequestGear            // "nice mail shirt. that's mine, by the way"
	RequestOath            // swear to their house
	RequestLists           // ride against someone on their behalf
	RequestSilence         // forget what you saw here
	RequestTithe           // coin, and more than you expected
)

var requestNames = [...]string{
	"nothing", "an errand", "a piece of your gear", "an oath",
	"a course in the lists", "your silence", "a tithe",
}

func (r Request) String() string {
	if int(r) < 0 || int(r) >= len(requestNames) {
		return "unknown"
	}
	return requestNames[r]
}

// Refusing is what it costs to say no. A request you can refuse for free is not
// a request, it is a menu.
func (r Request) RefusalCost() int {
	switch r {
	case RequestNothing:
		return 0
	case RequestErrand:
		return 2
	case RequestGear:
		return 9
	case RequestOath:
		return 14
	case RequestLists:
		return 6
	case RequestSilence:
		return 11
	default:
		return 4
	}
}

// -----------------------------------------------------------------------------
// 4. THE FOUR KINDS OF HALL
// -----------------------------------------------------------------------------

// Steading is a hedge-lord's fortified farm. Poor, proud, and glad of company.
type Steading struct {
	seat
	crop int
}

func (h *Steading) Grand() Grandeur { return GrandeurSteading }

func (h *Steading) Receives(standing int) bool {
	// A steading receives almost anyone, because almost nobody comes.
	return !h.IsBarred(0) && standing >= GrandeurSteading.Threshold()
}

func (h *Steading) Boon() Boon {
	if h.larder > 4 {
		return BoonForage
	}
	return BoonBed
}

func (h *Steading) Ask() Request {
	// They want a hand, not your possessions. That is what makes them likeable
	// and what makes taking advantage of them a real choice.
	return RequestErrand
}

func (h *Steading) Describe() string {
	var b strings.Builder
	b.WriteString(h.lordName)
	b.WriteString(" keeps a steading behind a thorn ditch: ")
	b.WriteString(fmt.Sprint(h.guards))
	b.WriteString(" hands under arms and a crop of ")
	b.WriteString(fmt.Sprint(h.crop))
	b.WriteString(". The welcome is warmer than the hall.")
	return b.String()
}

// Manor is a proper seat: a table, a steward, and opinions about precedence.
type Manor struct {
	seat
	steward string
}

func (h *Manor) Grand() Grandeur { return GrandeurManor }

func (h *Manor) Receives(standing int) bool {
	return !h.IsBarred(0) && standing >= GrandeurManor.Threshold()
}

func (h *Manor) Boon() Boon {
	if h.standing > 40 {
		return BoonSmith
	}
	return BoonBed
}

func (h *Manor) Ask() Request {
	if h.offended > 0 {
		return RequestTithe
	}
	return RequestErrand
}

func (h *Manor) Describe() string {
	var b strings.Builder
	b.WriteString(h.lordName)
	b.WriteString(" holds a manor of the ")
	b.WriteString(houseWord(h.house))
	b.WriteString("; the steward, ")
	b.WriteString(h.steward)
	b.WriteString(", decides who is announced and in what order.")
	return b.String()
}

// Keep is walls and a garrison. It receives you or it does not, and it does not
// explain.
type Keep struct {
	seat
	walls int
}

func (h *Keep) Grand() Grandeur { return GrandeurKeep }

func (h *Keep) Receives(standing int) bool {
	return !h.IsBarred(0) && standing >= GrandeurKeep.Threshold()
}

func (h *Keep) Boon() Boon {
	if h.guards > 6 {
		return BoonEscort
	}
	return BoonSmith
}

func (h *Keep) Ask() Request {
	// A keep wants a sword arm, which is the one thing a rider has plenty of.
	return RequestLists
}

func (h *Keep) Describe() string {
	var b strings.Builder
	b.WriteString("A keep of the ")
	b.WriteString(houseWord(h.house))
	b.WriteString(", walls ")
	b.WriteString(fmt.Sprint(h.walls))
	b.WriteString(" high, ")
	b.WriteString(fmt.Sprint(h.guards))
	b.WriteString(" under arms. ")
	b.WriteString(h.lordName)
	b.WriteString(" does not come to the gate.")
	return b.String()
}

// Court is where the Great Game is actually played, and where the Emperor's
// eye falls on your gear.
type Court struct {
	seat
	factions int
	imperial bool
}

func (h *Court) Grand() Grandeur { return GrandeurCourt }

func (h *Court) Receives(standing int) bool {
	return !h.IsBarred(0) && standing >= GrandeurCourt.Threshold()
}

func (h *Court) Boon() Boon {
	if h.imperial {
		return BoonWrit
	}
	return BoonIntroduction
}

func (h *Court) Ask() Request {
	// THE LINE THE WHOLE COVETOUS SYSTEM GREW OUT OF. At court, the ask is your
	// gear, and refusing an Emperor at their own table is expensive.
	if h.imperial {
		return RequestGear
	}
	if h.factions > 2 {
		return RequestSilence
	}
	return RequestOath
}

func (h *Court) Describe() string {
	var b strings.Builder
	if h.imperial {
		b.WriteString("The imperial court. ")
	} else {
		b.WriteString("The court of the ")
		b.WriteString(houseWord(h.house))
		b.WriteString(". ")
	}
	b.WriteString(fmt.Sprint(h.factions))
	b.WriteString(" factions, all of them watching the door. ")
	b.WriteString(h.lordName)
	b.WriteString(" is announced last.")
	return b.String()
}

// -----------------------------------------------------------------------------
// 5. HOSPITALITY AS DATA
//
// TECHNIQUE: closures in a table. A hall's manners are a row, not a switch.
// -----------------------------------------------------------------------------

// Custom is a rule of hospitality: given a visit, it may modify the outcome and
// must say what it did.
type Custom struct {
	Name  string
	Rule  func(v *Visit) string
	Since int // the era it dates from, purely as flavour in the log
}

// The customs, applied in order. Adding a custom is adding a row, which is the
// whole argument for holding behaviour as data.
var customs = []Custom{
	{
		Name:  "bread and salt",
		Since: 1,
		Rule: func(v *Visit) string {
			// GUEST-RIGHT. A hall that has fed you may not then set on you.
			if v.Received {
				v.GuestRight = true
				return "bread and salt are set before you; you are a guest now"
			}
			return ""
		},
	},
	{
		Name:  "precedence",
		Since: 2,
		Rule: func(v *Visit) string {
			// A guest of higher standing than the host is awkward for everyone.
			if v.Received && v.Standing > v.HostStanding+20 {
				v.Warmth--
				return "you are seated above the host's own kin, and the table notices"
			}
			return ""
		},
	},
	{
		Name:  "the unhoused",
		Since: 3,
		Rule: func(v *Visit) string {
			if v.Received && v.House < 0 {
				v.Warmth--
				return "a rider of no house is served, but served last"
			}
			return ""
		},
	},
	{
		Name:  "conspicuous wealth",
		Since: 4,
		Rule: func(v *Visit) string {
			// The covetous trigger, at the table rather than on the road.
			if v.Received && v.Conspicuity >= 40 {
				v.Coveted = true
				return "your gear is admired at length, and by the wrong person"
			}
			return ""
		},
	},
	{
		Name:  "an empty larder",
		Since: 5,
		Rule: func(v *Visit) string {
			if v.Received && v.Larder <= 0 {
				v.Warmth--
				return "the hall is generous with what it does not have"
			}
			return ""
		},
	},
	{
		Name:  "old offence",
		Since: 6,
		Rule: func(v *Visit) string {
			if v.Received && v.PriorOffence > 0 {
				v.Warmth -= v.PriorOffence
				return "there is an older matter, and nobody mentions it"
			}
			return ""
		},
	},
}

// -----------------------------------------------------------------------------
// 6. A VISIT
// -----------------------------------------------------------------------------

type Visit struct {
	HallID       int
	Who          int
	Standing     int
	House        int
	Conspicuity  int
	Received     bool
	GuestRight   bool
	Coveted      bool
	Warmth       int
	HostStanding int
	Larder       int
	PriorOffence int
	Offered      Boon
	Asked        Request
	Log          []string
}

// Arrive at a hall.
//
// TECHNIQUE: defer. Whatever happens inside — including a custom that refuses
// partway through — the visit is closed out consistently. A hall left thinking
// you are still at the table three visits later is exactly the sort of bug that
// only shows up in a long save.
func (r *Realm) Arrive(hallID, who, standing, house, conspicuity int) (*Visit, error) {
	h, err := r.Hall(hallID)
	if err != nil {
		return nil, err
	}
	s := r.seatOf(h)
	if s == nil {
		return nil, &HallError{Hall: hallID, What: "arriving", Err: ErrNoSuchHall}
	}
	if s.IsBarred(who) {
		return nil, &HallError{Hall: hallID, What: "arriving", Err: ErrBarred}
	}
	if s.IsGuest(who) {
		return nil, &HallError{Hall: hallID, What: "arriving", Err: ErrAlreadyAGuest}
	}

	v := &Visit{
		HallID: hallID, Who: who, Standing: standing, House: house,
		Conspicuity: conspicuity, Warmth: 2,
		HostStanding: s.standing, Larder: s.larder, PriorOffence: s.offended,
	}

	defer func() {
		// Always leave the hall in a consistent state.
		if v.Received {
			s.welcome(who)
		}
		r.visits++
	}()

	if !h.Receives(standing) {
		v.Received = false
		v.Log = append(v.Log, "the gate does not open")
		return v, &HallError{Hall: hallID, What: "arriving", Err: ErrBeneathNotice}
	}

	v.Received = true
	v.Offered = h.Boon()
	v.Asked = h.Ask()

	for _, c := range customs {
		if note := c.Rule(v); note != "" {
			v.Log = append(v.Log, note)
		}
	}
	return v, nil
}

// Accept the hall's request. Costs whatever it costs; earns the boon.
func (r *Realm) Accept(hallID, who int) (Boon, error) {
	h, err := r.Hall(hallID)
	if err != nil {
		return BoonNone, err
	}
	s := r.seatOf(h)
	if !s.IsGuest(who) {
		return BoonNone, &HallError{Hall: hallID, What: "accepting", Err: ErrNotAGuest}
	}
	// Goodwill is cheaper to earn than to repair, so accepting mends an old
	// offence rather than merely not adding to it.
	if s.offended > 0 {
		s.offended--
	}
	s.standing += 2
	b := h.Boon()
	if b == BoonForage {
		if s.larder <= 0 {
			return BoonNone, &HallError{Hall: hallID, What: "accepting", Err: ErrLarderEmpty}
		}
		s.larder--
	}
	s.showOut(who)
	return b, nil
}

// Refuse the hall's request. Free at a steading, ruinous at court.
func (r *Realm) Refuse(hallID, who int) (int, error) {
	h, err := r.Hall(hallID)
	if err != nil {
		return 0, err
	}
	s := r.seatOf(h)
	if !s.IsGuest(who) {
		return 0, &HallError{Hall: hallID, What: "refusing", Err: ErrNotAGuest}
	}
	cost := h.Ask().RefusalCost()
	// A grander hall takes a refusal harder, which is the whole reason to be
	// careful about which doors you knock on.
	cost += int(h.Grand()) * 2
	s.offended += 1 + int(h.Grand())
	s.showOut(who)
	return cost, nil
}

// Violence in a hall that has fed you. Guest-right forbids it, and the refusal
// is the point — the rule binds the PLAYER, not only the NPCs.
func (r *Realm) StrikeInHall(hallID, who int) error {
	h, err := r.Hall(hallID)
	if err != nil {
		return err
	}
	s := r.seatOf(h)
	if s.IsGuest(who) {
		return &HallError{Hall: hallID, What: "drawing steel", Err: ErrGuestRightHeld}
	}
	s.bar(who)
	s.offended += 5
	return nil
}

// -----------------------------------------------------------------------------
// 7. THE REALM
// -----------------------------------------------------------------------------

type Realm struct {
	halls  []Hall
	seats  map[int]*seat
	visits int
	seed   uint32
}

func NewRealm(seed uint32) *Realm {
	return &Realm{
		halls: make([]Hall, 0, 16),
		seats: make(map[int]*seat),
		seed:  seed,
	}
}

func (r *Realm) Len() int    { return len(r.halls) }
func (r *Realm) Visits() int { return r.visits }

func (r *Realm) Hall(id int) (Hall, error) {
	for _, h := range r.halls {
		if h.HallID() == id {
			return h, nil
		}
	}
	return nil, &HallError{Hall: id, What: "looking up", Err: ErrNoSuchHall}
}

func (r *Realm) seatOf(h Hall) *seat {
	return r.seats[h.HallID()]
}

func (r *Realm) add(h Hall, s *seat) {
	r.halls = append(r.halls, h)
	r.seats[h.HallID()] = s
}

// Found builds a realm of halls across the planes, in a plausible pyramid:
// many steadings, fewer manors, a handful of keeps, and one court per few
// planes. A world that is all courts has no texture.
func (r *Realm) Found(n, planes int) int {
	for i := 0; i < n; i++ {
		m := mixWorld(r.seed, uint32(i), 991)
		plane := int(m % uint32(maxInt(planes, 1)))
		x := int((m >> 8) % 24)
		y := int((m >> 12) % 24)
		house := int((m >> 16) % 8)
		name := lordNameFor(int(m>>20), house)
		roll := int((m >> 24) % 100)

		id := i + 1
		s := newSeat(id, house, plane, x, y, name)
		switch {
		case roll < 45:
			s.guards = 2 + int(m%4)
			s.larder = 4 + int(m%8)
			s.standing = 5 + int(m%15)
			h := &Steading{seat: s, crop: 3 + int(m%9)}
			r.add(h, &h.seat)
		case roll < 75:
			s.guards = 5 + int(m%6)
			s.larder = 10 + int(m%10)
			s.standing = 25 + int(m%20)
			h := &Manor{seat: s, steward: stewardNameFor(int(m >> 6))}
			r.add(h, &h.seat)
		case roll < 93:
			s.guards = 9 + int(m%10)
			s.larder = 14 + int(m%8)
			s.standing = 45 + int(m%25)
			h := &Keep{seat: s, walls: 20 + int(m%20)}
			r.add(h, &h.seat)
		default:
			s.guards = 20 + int(m%20)
			s.larder = 30
			s.standing = 75 + int(m%25)
			h := &Court{
				seat: s, factions: 2 + int(m%5),
				imperial: i == 0 || m%7 == 0,
			}
			r.add(h, &h.seat)
		}
	}
	r.sortHalls()
	return len(r.halls)
}

func (r *Realm) sortHalls() {
	sort.Slice(r.halls, func(i, j int) bool {
		pi, xi, yi := r.halls[i].Where()
		pj, xj, yj := r.halls[j].Where()
		if pi != pj {
			return pi < pj
		}
		if yi != yj {
			return yi < yj
		}
		if xi != xj {
			return xi < xj
		}
		return r.halls[i].HallID() < r.halls[j].HallID()
	})
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

func lordNameFor(i, house int) string {
	firsts := [...]string{
		"Aldis", "Bree", "Corran", "Delve", "Esker", "Fallow",
		"Garrow", "Hulme", "Ivrey", "Jarrow", "Keld", "Lune",
	}
	seconds := [...]string{
		"of the Low Ford", "Marchwarden", "of Nine Wells", "the Younger",
		"of the Ash Gate", "Longtally", "of Rime Hollow", "the Quiet",
	}
	if i < 0 {
		i = -i
	}
	return firsts[i%len(firsts)] + " " + seconds[(i+house)%len(seconds)]
}

func stewardNameFor(i int) string {
	names := [...]string{"Prewitt", "Sallow", "Meech", "Ord", "Thane", "Vell"}
	if i < 0 {
		i = -i
	}
	return names[i%len(names)]
}

// -----------------------------------------------------------------------------
// 8. QUERIES
//
// TECHNIQUE: generics. One selector, several questions.
// -----------------------------------------------------------------------------

// bestBy picks the hall with the highest key, breaking ties by id so that two
// machines agree.
func bestBy[T Hall](xs []T, key func(T) int) (T, bool) {
	var best T
	var found bool
	bestK := 0
	for _, x := range xs {
		k := key(x)
		if !found || k > bestK || (k == bestK && x.HallID() < best.HallID()) {
			best, bestK, found = x, k, true
		}
	}
	return best, found
}

// Grandest is the hall most worth getting into on a plane.
func (r *Realm) Grandest(plane int) (Hall, bool) {
	var on []Hall
	for _, h := range r.halls {
		if p, _, _ := h.Where(); p == plane {
			on = append(on, h)
		}
	}
	return bestBy(on, func(h Hall) int { return int(h.Grand()) })
}

// OpenTo lists the halls that would actually receive a rider of this standing.
// The single most useful question the UI can ask, and the one that makes
// standing feel like a currency rather than a score.
func (r *Realm) OpenTo(standing int) []Hall {
	var open []Hall
	for _, h := range r.halls {
		if h.Receives(standing) {
			open = append(open, h)
		}
	}
	return open
}

func (r *Realm) CountGrandeur(g Grandeur) int {
	return countWhere(r.halls, func(h Hall) bool { return h.Grand() == g })
}

// MostOffended is who is likeliest to move against you in the Great Game.
func (r *Realm) MostOffended() (Hall, bool) {
	return bestBy(r.halls, func(h Hall) int {
		if s := r.seatOf(h); s != nil {
			return s.offended
		}
		return 0
	})
}

// Standing is what the realm collectively thinks of a rider, which is what the
// Chancery next door settles on.
func (r *Realm) OpinionOf(who int) int {
	total := 0
	for _, h := range r.halls {
		s := r.seatOf(h)
		if s == nil {
			continue
		}
		if s.IsBarred(who) {
			total -= 5 + int(h.Grand())*3
		} else if s.HasReceived(who) {
			total += 2 + int(h.Grand())
		}
	}
	return total
}
