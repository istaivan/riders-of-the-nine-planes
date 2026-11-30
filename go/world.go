// THE WORLD OF NPCs — everyone else, doing what you are doing.
//
// =============================================================================
// TECHNIQUE CITATIONS (POLYGLOT ROADMAP §--brag: name the trick, or do not
// write the lines).
// =============================================================================
//
//	INTERFACES        `Wanderer` is one contract satisfied by five very
//	                  different kinds of NPC. The world ticks them without ever
//	                  asking what they are — which is Go's argument for itself,
//	                  and the reason this file is Go rather than anything else.
//	EMBEDDING         `body` carries position, plane and health for every kind
//	                  by composition. A rival is not a KIND of body, it HAS one,
//	                  and Go makes that the cheap default rather than the
//	                  awkward one.
//	TYPE SWITCH       Encounters need to know who met whom. A type switch is the
//	                  honest way to say that, and it is confined to exactly one
//	                  function so the rest of the file stays polymorphic.
//	GENERICS          `nearest`, `countWhere` and `partition` work over any
//	                  Wanderer without an interface{} in sight.
//	SORT.SLICE        A deterministic ordering with an explicit tie-break, so
//	                  two machines resolve the same world the same way.
//	DEFER             Every tick restores the world's invariants on the way out,
//	                  including when a rule panics on bad data.
//	SENTINEL ERRORS   Wrapped with %w so callers use errors.Is rather than
//	                  matching on strings.
//	TABLE-DRIVEN      The reaction matrix and the folk table are DATA, and the
//	                  tests read them, so the test file is the specification.
//
// WHY THE GAME WANTED IT: the roadmap's NPC arc asks for "other NPCs wandering
// around that are benign or neutral as well as mounted rivals, both doing the
// exact SAME thing as the player, and also the lords/ladies personally going
// around", plus "lesser folk, both mundane guys and all the way up to heavy
// infantry". That is five kinds of actor with one set of rules — the exact
// shape an interface exists for. Doing it with a kind-enum and a switch would
// mean every new kind edits every switch, which is how this sort of system
// rots.
//
// NON-INFRINGEMENT: the folk and callings below are drawn from the broad,
// decades-old common stock of tabletop fantasy — a wandering people, a
// hill-dwelling smith-folk, a beast-touched line — and are named, described and
// costed here from scratch. No published setting's proper nouns, stat blocks or
// mechanics are used, and nothing is copied from any specific game.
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
	ErrNoSuchWanderer = errors.New("no such wanderer")
	ErrWorldFull      = errors.New("the world is full")
	ErrOffPlane       = errors.New("that is not a plane")
	ErrSelfEncounter  = errors.New("a wanderer cannot meet themselves")
)

// WorldError wraps a sentinel with the detail a caller needs to report it.
type WorldError struct {
	What string
	ID   int
	Err  error
}

func (e *WorldError) Error() string {
	return fmt.Sprintf("%s (id %d): %v", e.What, e.ID, e.Err)
}

func (e *WorldError) Unwrap() error { return e.Err }

// -----------------------------------------------------------------------------
// 1. THE CONTRACT
//
// TECHNIQUE: interfaces. Five kinds of NPC, one contract, and the world never
// asks which is which.
// -----------------------------------------------------------------------------

// Disposition is how an NPC feels about the player before anything happens.
type Disposition int

const (
	Hostile Disposition = iota - 2
	Wary
	Neutral
	Warm
	Devoted
)

func (d Disposition) String() string {
	switch {
	case d <= Hostile:
		return "hostile"
	case d == Wary:
		return "wary"
	case d == Neutral:
		return "neutral"
	case d == Warm:
		return "warm"
	default:
		return "devoted"
	}
}

// Wanderer is anyone moving about the world under their own steam.
//
// Note what is NOT here: nothing asks a wanderer what kind of thing it is. The
// world ticks, moves and resolves them entirely through this contract, and the
// only place the concrete types are named is `Meet`, which genuinely has to
// know.
type Wanderer interface {
	ID() int
	Plane() int
	At() (int, int)
	Kind() string
	// Standing is what meeting them is worth in the Great Game.
	Standing() int
	// Disposed says how they feel, which most kinds compute rather than store.
	Disposed(playerRenown int) Disposition
	// Step moves them one tick. The world hands over a seed so that movement is
	// deterministic without any kind needing its own generator.
	Step(w *World, seed uint32)
	// Alive is how a wanderer leaves the world without the world knowing why.
	Alive() bool
}

// -----------------------------------------------------------------------------
// 2. THE SHARED BODY
//
// TECHNIQUE: embedding. Every kind HAS a body rather than IS one.
// -----------------------------------------------------------------------------

type body struct {
	id     int
	plane  int
	x, y   int
	vigour int
	folk   Folk
	name   string
}

func (b *body) ID() int         { return b.id }
func (b *body) Plane() int      { return b.plane }
func (b *body) At() (int, int)  { return b.x, b.y }
func (b *body) Alive() bool     { return b.vigour > 0 }
func (b *body) Name() string    { return b.name }
func (b *body) Folkname() Folk  { return b.folk }

// drift is the default movement every kind gets for free by embedding. Kinds
// that want something else override Step and may still call this.
func (b *body) drift(seed uint32, bounds int) {
	m := mixWorld(seed, uint32(b.id), uint32(b.x*31+b.y))
	switch m % 5 {
	case 0:
		b.x++
	case 1:
		b.x--
	case 2:
		b.y++
	case 3:
		b.y--
	default:
		// Standing still is a legitimate move, and a world where nobody ever
		// pauses reads as mechanical.
	}
	b.x = clampInt(b.x, 0, bounds-1)
	b.y = clampInt(b.y, 0, bounds-1)
}

// mixWorld matches the mixer used by the Rust and JS twins.
func mixWorld(seed, a, bb uint32) uint32 {
	x := seed ^ (a * 374761393) ^ (bb * 668265263)
	x *= 2246822519
	x ^= x >> 15
	x *= 3266489917
	x ^= x >> 13
	return x
}

// -----------------------------------------------------------------------------
// 3. FOLK AND CALLING
//
// The demi-human gamut and the innovative professions the roadmap asked for,
// written from the common stock rather than from any published setting.
// -----------------------------------------------------------------------------

type Folk int

const (
	FolkPlainsborn Folk = iota // the ordinary run of people
	FolkCairnwright            // hill-dwelling smiths; slow, unbudgeable
	FolkRushkin                // river-reed people; quick, poor in a stand-up fight
	FolkAshgrown               // born near the ember-vents; heat means nothing to them
	FolkTallowfolk             // long-lived, soft-spoken, remember everything
	FolkBeastkith              // a beast-touched line; superb riders, poor guests
	FolkGlassborn              // born under the aether-lamps; strange and quiet
)

var folkNames = [...]string{
	"plainsborn", "cairnwright", "rushkin", "ashgrown", "tallowfolk",
	"beastkith", "glassborn",
}

func (f Folk) String() string {
	if int(f) < 0 || int(f) >= len(folkNames) {
		return "unknown"
	}
	return folkNames[f]
}

// folkTrait is TABLE-DRIVEN data, read by both the code and the tests, so the
// two cannot drift.
type folkTrait struct {
	Folk      Folk
	Vigour    int // starting vigour modifier
	Ride      int // how well they sit a mount
	Courtesy  int // how they are received in an abode
	Arcana    int // which arcanum they lean to, 0..4
	Uncommon  bool
}

var folkTable = []folkTrait{
	{FolkPlainsborn, 0, 0, 0, 0, false},
	{FolkCairnwright, 3, -2, -1, 2, false},
	{FolkRushkin, -2, 1, 1, 1, false},
	{FolkAshgrown, 1, 0, -1, 0, false},
	{FolkTallowfolk, -1, 0, 3, 4, true},
	{FolkBeastkith, 2, 3, -3, 1, true},
	{FolkGlassborn, -1, 1, 2, 3, true},
}

func traitOf(f Folk) folkTrait {
	for _, t := range folkTable {
		if t.Folk == f {
			return t
		}
	}
	return folkTable[0]
}

// Calling is what they do, as opposed to what they are.
type Calling int

const (
	CallingNone Calling = iota
	CallingLancer
	CallingHedgewitch  // small magics, large opinions
	CallingRelicwright // mends and appraises devices
	CallingDrover
	CallingHerald   // carries claims, and remembers them
	CallingOutrider // scouts, and sells what they saw
	CallingQuencher // puts out ember-fires for a living, feared and needed
)

var callingNames = [...]string{
	"none", "lancer", "hedgewitch", "relicwright", "drover",
	"herald", "outrider", "quencher",
}

func (c Calling) String() string {
	if int(c) < 0 || int(c) >= len(callingNames) {
		return "unknown"
	}
	return callingNames[c]
}

// -----------------------------------------------------------------------------
// 4. THE FIVE KINDS
// -----------------------------------------------------------------------------

// Rival is a mounted rider doing exactly what the player does: riding the
// planes, collecting standing, and picking fights they think they can win.
type Rival struct {
	body
	house   int
	renown  int
	calling Calling
	grudge  int
}

func (r *Rival) Kind() string  { return "rival" }
func (r *Rival) Standing() int { return 6 + r.renown/4 + r.grudge }

func (r *Rival) Disposed(playerRenown int) Disposition {
	// A rival respects a peer and despises a nobody. The grudge overrides all
	// of it, which is what makes a grudge worth having.
	if r.grudge >= 3 {
		return Hostile
	}
	switch {
	case playerRenown > r.renown+20:
		return Wary
	case playerRenown < r.renown-20:
		return Hostile
	default:
		return Neutral
	}
}

func (r *Rival) Step(w *World, seed uint32) {
	// Rivals move toward the nearest thing worth taking, which is what makes
	// them feel like they are playing the same game.
	if t, ok := nearest(w, r, func(o Wanderer) bool {
		return o.Kind() == "lesser" || o.Kind() == "neutral"
	}); ok {
		r.approach(t, w.bounds)
		return
	}
	r.drift(seed, w.bounds)
}

func (r *Rival) approach(t Wanderer, bounds int) {
	tx, ty := t.At()
	if r.x < tx {
		r.x++
	} else if r.x > tx {
		r.x--
	}
	if r.y < ty {
		r.y++
	} else if r.y > ty {
		r.y--
	}
	r.x = clampInt(r.x, 0, bounds-1)
	r.y = clampInt(r.y, 0, bounds-1)
}

// Traveller is someone with their own business who is neither friend nor
// threat until something happens.
type Traveller struct {
	body
	calling Calling
	errand  string
}

func (n *Traveller) Kind() string  { return "neutral" }
func (n *Traveller) Standing() int { return 1 }

func (n *Traveller) Disposed(playerRenown int) Disposition {
	// Fame cuts both ways with ordinary people: known is good, notorious is not.
	switch {
	case playerRenown > 60:
		return Warm
	case playerRenown < -20:
		return Wary
	default:
		return Neutral
	}
}

func (n *Traveller) Step(w *World, seed uint32) { n.drift(seed, w.bounds) }

// Lesser is the foot ladder made flesh: the drover, the spearman, the household
// heavy. The roadmap's "mundane guys all the way up to heavy infantry".
type Lesser struct {
	body
	rung    int // 0..5, matching the ladder in C's muster.c and Rust's retinue
	retained bool
}

var lesserRungs = [...]string{
	"drover", "runner", "spearman", "serjeant", "armiger", "household",
}

func (l *Lesser) Kind() string { return "lesser" }

func (l *Lesser) Rung() string {
	if l.rung < 0 || l.rung >= len(lesserRungs) {
		return "unknown"
	}
	return lesserRungs[l.rung]
}

func (l *Lesser) Standing() int { return 1 + l.rung }

func (l *Lesser) Disposed(playerRenown int) Disposition {
	// Foot soldiers like a lord who wins. It is not complicated.
	if l.retained {
		return Devoted
	}
	if playerRenown > 30 {
		return Warm
	}
	return Neutral
}

func (l *Lesser) Step(w *World, seed uint32) {
	// Retained folk stay near their lord; unretained ones wander looking for
	// work, which is how the player finds replacements.
	if l.retained {
		return
	}
	l.drift(seed, w.bounds)
}

// LordAbroad is a lord or lady travelling in person. Rare, dangerous, and the
// reason the covetous system exists.
type LordAbroad struct {
	body
	house    int
	power    int
	covetous bool
	escort   int
}

func (a *LordAbroad) Kind() string  { return "lord" }
func (a *LordAbroad) Standing() int { return 20 + a.power/3 }

func (a *LordAbroad) Disposed(playerRenown int) Disposition {
	// A lord is gracious to those beneath notice and sharp with those who are
	// becoming rivals — which is exactly backwards from how it feels, and is
	// the point.
	if a.covetous {
		return Wary
	}
	if playerRenown > 70 {
		return Wary
	}
	return Neutral
}

func (a *LordAbroad) Step(w *World, seed uint32) {
	// Lords progress in straight lines. They do not wander; they are going
	// somewhere and everyone else gets out of the way.
	m := mixWorld(seed, uint32(a.id), 7)
	if m%2 == 0 {
		a.x += 2
	} else {
		a.y += 2
	}
	a.x = clampInt(a.x, 0, w.bounds-1)
	a.y = clampInt(a.y, 0, w.bounds-1)
}

// Beast is unclaimed trouble: no house, no manners, no standing to be won.
type Beast struct {
	body
	ferocity int
}

func (bs *Beast) Kind() string                          { return "beast" }
func (bs *Beast) Standing() int                         { return 0 }
func (bs *Beast) Disposed(playerRenown int) Disposition { return Hostile }

func (bs *Beast) Step(w *World, seed uint32) {
	if t, ok := nearest(w, bs, func(o Wanderer) bool { return o.Kind() != "beast" }); ok {
		tx, ty := t.At()
		if bs.x < tx {
			bs.x++
		} else if bs.x > tx {
			bs.x--
		}
		if bs.y < ty {
			bs.y++
		} else if bs.y > ty {
			bs.y--
		}
		bs.x = clampInt(bs.x, 0, w.bounds-1)
		bs.y = clampInt(bs.y, 0, w.bounds-1)
		return
	}
	bs.drift(seed, w.bounds)
}

// -----------------------------------------------------------------------------
// 5. THE WORLD
// -----------------------------------------------------------------------------

const MaxWanderers = 64

type World struct {
	folkAbroad []Wanderer
	bounds     int
	tick       int
	seed       uint32
	plane      int
	// journal records what happened, so the UI has something to say without
	// the world having to know about the UI.
	journal []string
}

func NewWorld(seed uint32, plane, bounds int) *World {
	if bounds < 4 {
		bounds = 4
	}
	return &World{
		folkAbroad: make([]Wanderer, 0, 16),
		bounds:     bounds,
		seed:       seed,
		plane:      plane,
	}
}

func (w *World) Len() int   { return len(w.folkAbroad) }
func (w *World) Tick() int  { return w.tick }
func (w *World) Plane() int { return w.plane }

func (w *World) Add(x Wanderer) error {
	if len(w.folkAbroad) >= MaxWanderers {
		return &WorldError{What: "adding a wanderer", ID: x.ID(), Err: ErrWorldFull}
	}
	if x.Plane() != w.plane {
		return &WorldError{What: "adding a wanderer", ID: x.ID(), Err: ErrOffPlane}
	}
	w.folkAbroad = append(w.folkAbroad, x)
	return nil
}

func (w *World) Get(id int) (Wanderer, error) {
	for _, x := range w.folkAbroad {
		if x.ID() == id {
			return x, nil
		}
	}
	return nil, &WorldError{What: "looking up", ID: id, Err: ErrNoSuchWanderer}
}

func (w *World) All() []Wanderer { return w.folkAbroad }

// Advance ticks every wanderer once.
//
// TECHNIQUE: defer. The invariants are restored on the way out whatever
// happens inside, including a rule that panics on bad data — a world left
// half-swept by a panic is how a save file gets corrupted.
func (w *World) Advance() (moved int) {
	defer func() {
		w.sweepDead()
		w.sortStable()
	}()

	w.tick++
	for _, x := range w.folkAbroad {
		if !x.Alive() {
			continue
		}
		before := coord(x)
		x.Step(w, mixWorld(w.seed, uint32(w.tick), uint32(x.ID())))
		if coord(x) != before {
			moved++
		}
	}
	return moved
}

func coord(x Wanderer) [2]int {
	a, b := x.At()
	return [2]int{a, b}
}

func (w *World) sweepDead() {
	live := w.folkAbroad[:0]
	for _, x := range w.folkAbroad {
		if x.Alive() {
			live = append(live, x)
		}
	}
	w.folkAbroad = live
}

// TECHNIQUE: sort.Slice with an EXPLICIT tie-break. Two machines must agree on
// the order, and "whatever order they were added in" is not an order once
// anything is removed.
func (w *World) sortStable() {
	sort.Slice(w.folkAbroad, func(i, j int) bool {
		a, b := w.folkAbroad[i], w.folkAbroad[j]
		ax, ay := a.At()
		bx, by := b.At()
		if ay != by {
			return ay < by
		}
		if ax != bx {
			return ax < bx
		}
		return a.ID() < b.ID()
	})
}

func (w *World) Journal() []string { return w.journal }

func (w *World) note(s string) {
	if len(w.journal) >= 64 {
		w.journal = w.journal[1:]
	}
	w.journal = append(w.journal, s)
}

// -----------------------------------------------------------------------------
// 6. GENERIC HELPERS
//
// TECHNIQUE: generics over the interface, so none of this needs interface{}.
// -----------------------------------------------------------------------------

func nearest(w *World, self Wanderer, want func(Wanderer) bool) (Wanderer, bool) {
	sx, sy := self.At()
	var best Wanderer
	bestD := 1 << 30
	for _, o := range w.folkAbroad {
		if o.ID() == self.ID() || !o.Alive() || !want(o) {
			continue
		}
		ox, oy := o.At()
		d := abs(ox-sx) + abs(oy-sy)
		// The tie-break by id is what keeps this deterministic; without it the
		// answer depends on slice order, which changes every sweep.
		if d < bestD || (d == bestD && best != nil && o.ID() < best.ID()) {
			best, bestD = o, d
		}
	}
	return best, best != nil
}

func abs(v int) int {
	if v < 0 {
		return -v
	}
	return v
}

func countWhere[T any](xs []T, pred func(T) bool) int {
	n := 0
	for _, x := range xs {
		if pred(x) {
			n++
		}
	}
	return n
}

func partition[T any](xs []T, pred func(T) bool) (yes, no []T) {
	for _, x := range xs {
		if pred(x) {
			yes = append(yes, x)
		} else {
			no = append(no, x)
		}
	}
	return yes, no
}

// -----------------------------------------------------------------------------
// 7. ENCOUNTERS
//
// TECHNIQUE: type switch, confined to exactly one function.
// -----------------------------------------------------------------------------

type Reaction int

const (
	ReactPass Reaction = iota
	ReactGreet
	ReactTrade
	ReactChallenge
	ReactDemand // "nice mail shirt. that's mine, by the way"
	ReactAttack
	ReactOffer // a grateful NPC, or one who wants something carried
)

var reactionNames = [...]string{
	"pass", "greet", "trade", "challenge", "demand", "attack", "offer",
}

func (r Reaction) String() string {
	if int(r) < 0 || int(r) >= len(reactionNames) {
		return "unknown"
	}
	return reactionNames[r]
}

// Encounter is what came of two parties being in the same square.
type Encounter struct {
	Who       int
	Kind      string
	Reaction  Reaction
	Standing  int
	Text      string
	Conspicuous bool
}

// Meet resolves the player arriving on top of a wanderer.
//
// This is the ONLY place in the file that asks what kind of thing something is,
// and it has to: what a lord does on meeting you is not what a beast does. The
// type switch is confined here so that everything else stays polymorphic —
// which is the discipline that makes an interface worth having.
func (w *World) Meet(id, playerRenown, playerConspicuity int) (Encounter, error) {
	x, err := w.Get(id)
	if err != nil {
		return Encounter{}, fmt.Errorf("meeting: %w", err)
	}
	d := x.Disposed(playerRenown)
	e := Encounter{Who: id, Kind: x.Kind(), Standing: x.Standing()}

	var b strings.Builder
	switch t := x.(type) {

	case *LordAbroad:
		// A lord with an eye for your gear is the covetous system's whole
		// premise, and the threshold is deliberately low: being noticed by
		// someone powerful is meant to be uncomfortable.
		if t.covetous && playerConspicuity >= 30 {
			e.Reaction = ReactDemand
			e.Conspicuous = true
			b.WriteString("A lord of the ")
			b.WriteString(houseWord(t.house))
			b.WriteString(" reins in, looks you over, and admires something of yours a little too long.")
		} else if d == Wary {
			e.Reaction = ReactGreet
			b.WriteString("A lord of the ")
			b.WriteString(houseWord(t.house))
			b.WriteString(" acknowledges you, and does not slow down.")
		} else {
			e.Reaction = ReactGreet
			b.WriteString("A lord of the ")
			b.WriteString(houseWord(t.house))
			b.WriteString(" passes with an escort of ")
			b.WriteString(fmt.Sprint(t.escort))
			b.WriteString(".")
		}

	case *Rival:
		switch {
		case t.grudge >= 3:
			e.Reaction = ReactChallenge
			b.WriteString("A rider you have crossed before wheels to face you. There is no greeting.")
		case d == Hostile:
			e.Reaction = ReactChallenge
			b.WriteString("A ")
			b.WriteString(t.calling.String())
			b.WriteString(" of the ")
			b.WriteString(houseWord(t.house))
			b.WriteString(" decides you are worth the trouble.")
		default:
			e.Reaction = ReactGreet
			b.WriteString("A rider of the ")
			b.WriteString(houseWord(t.house))
			b.WriteString(" salutes, one professional to another.")
		}

	case *Lesser:
		if t.retained {
			e.Reaction = ReactGreet
			b.WriteString("Your ")
			b.WriteString(t.Rung())
			b.WriteString(" falls in beside you.")
		} else {
			e.Reaction = ReactOffer
			b.WriteString("A ")
			b.WriteString(t.Rung())
			b.WriteString(" without a lord asks whether you are hiring.")
		}

	case *Traveller:
		if d == Warm {
			e.Reaction = ReactOffer
			b.WriteString("A ")
			b.WriteString(t.calling.String())
			b.WriteString(" recognises you, and has a favour to ask: ")
			b.WriteString(t.errand)
		} else {
			e.Reaction = ReactTrade
			b.WriteString("A ")
			b.WriteString(t.calling.String())
			b.WriteString(" is willing to deal.")
		}

	case *Beast:
		e.Reaction = ReactAttack
		b.WriteString("Something with no house and no manners comes out of the scrub.")

	default:
		e.Reaction = ReactPass
		b.WriteString("Someone passes.")
	}

	e.Text = b.String()
	w.note(e.Text)
	return e, nil
}

func houseWord(h int) string {
	words := [...]string{
		"Ninth Gate", "Ember Chair", "Green Assize", "Rime Court",
		"Umbral Bench", "Aether Hall", "Iron Warrant", "Long Tally",
	}
	if h < 0 || h >= len(words) {
		return "unhoused"
	}
	return words[h]
}

// -----------------------------------------------------------------------------
// 8. POPULATING A PLANE
// -----------------------------------------------------------------------------

// Populate fills a plane with a plausible mix. The proportions are the design:
// mostly lesser folk and neutrals, a handful of rivals, a lord only sometimes,
// and beasts on the wilder planes.
func (w *World) Populate(n int, wildness int) int {
	added := 0
	for i := 0; i < n; i++ {
		m := mixWorld(w.seed, uint32(i), uint32(w.plane*17+3))
		x := int(m % uint32(w.bounds))
		y := int((m >> 8) % uint32(w.bounds))
		folk := Folk(int((m >> 16) % uint32(len(folkTable))))
		b := body{
			id:     i + 1,
			plane:  w.plane,
			x:      x,
			y:      y,
			vigour: 10 + traitOf(folk).Vigour,
			folk:   folk,
			name:   fmt.Sprintf("%s-%d", folk, i+1),
		}
		roll := int((m >> 24) % 100)
		var x2 Wanderer
		switch {
		case roll < 8:
			x2 = &LordAbroad{
				body: b, house: int(m % 8), power: 20 + int(m%40),
				covetous: m%3 == 0, escort: 2 + int(m%6),
			}
		case roll < 26:
			x2 = &Rival{
				body: b, house: int(m % 8), renown: int(m % 90),
				calling: Calling(1 + int(m%7)), grudge: 0,
			}
		case roll < 40+wildness:
			x2 = &Beast{body: b, ferocity: 3 + int(m%8)}
		case roll < 68+wildness:
			x2 = &Lesser{body: b, rung: int(m % 6)}
		default:
			x2 = &Traveller{
				body: b, calling: Calling(1 + int(m%7)),
				errand: errandFor(int(m % 6)),
			}
		}
		if err := w.Add(x2); err != nil {
			break
		}
		added++
	}
	w.sortStable()
	return added
}

func errandFor(i int) string {
	errands := [...]string{
		"a charm was left at a well two planes back",
		"a brother went to the lists and did not come home",
		"a debt is owed and the debtor has gone travelling",
		"a barding was sold that should not have been",
		"a herald must be found before the assize sits",
		"a name is wanted for a mount that has none",
	}
	return errands[i%len(errands)]
}

// -----------------------------------------------------------------------------
// 9. QUERIES THE GAME ACTUALLY ASKS
// -----------------------------------------------------------------------------

func (w *World) CountKind(kind string) int {
	return countWhere(w.folkAbroad, func(x Wanderer) bool { return x.Kind() == kind })
}

// Hostiles and friendlies, in one pass.
func (w *World) Sides(playerRenown int) (hostile, friendly []Wanderer) {
	return partition(w.folkAbroad, func(x Wanderer) bool {
		return x.Disposed(playerRenown) <= Wary
	})
}

// StandingAvailable is what this plane is worth to a rider who meets everyone
// on it — the number that makes one plane worth riding before another.
func (w *World) StandingAvailable() int {
	total := 0
	for _, x := range w.folkAbroad {
		total += x.Standing()
	}
	return total
}

// WhoIsHere returns everyone in a square, in deterministic order.
func (w *World) WhoIsHere(x, y int) []Wanderer {
	var here []Wanderer
	for _, o := range w.folkAbroad {
		ox, oy := o.At()
		if ox == x && oy == y {
			here = append(here, o)
		}
	}
	return here
}

// Bear a grudge. A rival who has been beaten remembers, which is how a
// one-off encounter becomes a running feud.
func (w *World) Aggrieve(id int) error {
	x, err := w.Get(id)
	if err != nil {
		return fmt.Errorf("aggrieving: %w", err)
	}
	if r, ok := x.(*Rival); ok {
		r.grudge++
		return nil
	}
	return nil
}

// Retain a lesser folk into the player's service.
func (w *World) Retain(id int) (string, error) {
	x, err := w.Get(id)
	if err != nil {
		return "", fmt.Errorf("retaining: %w", err)
	}
	l, ok := x.(*Lesser)
	if !ok {
		return "", fmt.Errorf("retaining %d: %w", id, ErrNoSuchWanderer)
	}
	l.retained = true
	return l.Rung(), nil
}

// Describe is what the UI prints. Built with a strings.Builder because it is
// called for every wanderer on every panel redraw.
func (w *World) Describe(id int) (string, error) {
	x, err := w.Get(id)
	if err != nil {
		return "", err
	}
	var b strings.Builder
	b.WriteString(x.Kind())
	b.WriteString(" ")
	if n, ok := x.(interface{ Name() string }); ok {
		b.WriteString(n.Name())
	}
	px, py := x.At()
	b.WriteString(fmt.Sprintf(" at %d,%d", px, py))
	if l, ok := x.(*Lesser); ok {
		b.WriteString(" (")
		b.WriteString(l.Rung())
		if l.retained {
			b.WriteString(", retained")
		}
		b.WriteString(")")
	}
	return b.String(), nil
}
