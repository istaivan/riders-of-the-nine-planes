// THE PEERAGE — the lords and ladies, named, with reasons.
//
// =============================================================================
// TECHNIQUE CITATIONS (POLYGLOT ROADMAP §--brag: name the trick, or do not
// write the lines).
// =============================================================================
//
//	INTERFACES        `Peer` is one contract over four ranks that behave very
//	                  differently — a hedge-lord and an Emperor are not the same
//	                  kind of problem. The realm holds them all as `Peer` and
//	                  never asks which, exactly as `world.go` does for wanderers.
//	EMBEDDING         `patent` carries the name, house, seat and arms that every
//	                  rank has; each rank embeds it and adds only what is its own.
//	GENERICS          `strongestBy`, `filterPeers` and `tally` work over any
//	                  Peer with one constraint apiece.
//	SORT.SLICE        Precedence is a total order with an explicit tie-break —
//	                  who outranks whom must never depend on map iteration.
//	MAPS AS SETS      Who has met whom, and who is sworn to whom, as
//	                  `map[int]struct{}`.
//	TABLE-DRIVEN      The ranks, the styles of address and the succession rules
//	                  are DATA, and the tests read the same tables.
//	SENTINEL ERRORS   Wrapped with %w so callers use errors.Is.
//	STRINGS.BUILDER   A full style of address is assembled once, not concatenated.
//
// WHY THE GAME WANTED IT: v2.21 gave the planes people, but the lords among
// them were anonymous — `A lord of the Ninth Gate` and nothing more. A covetous
// demand from a stranger is an inconvenience; the same demand from Corran
// Marchwarden, who you know holds two parcels on this plane and has a grudge
// against your patron, is politics. The whole ascent arc in the roadmap rests
// on lords being PEOPLE, and this is where they become people.
//
// It also supplies the thing the Vacant Throne design needs: **nobody is
// Emperor at the start**, and the peerage must be able to represent that
// vacancy honestly rather than by leaving a field blank.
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
	ErrNoSuchPeer   = errors.New("no such peer")
	ErrThroneFilled = errors.New("the throne is not vacant")
	ErrNotEligible  = errors.New("not eligible for that dignity")
	ErrSelfSworn    = errors.New("a peer cannot swear to themselves")
	ErrWouldCycle   = errors.New("that oath would close a circle")
)

type PeerError struct {
	Who  int
	What string
	Err  error
}

func (e *PeerError) Error() string {
	return fmt.Sprintf("%s (peer %d): %v", e.What, e.Who, e.Err)
}

func (e *PeerError) Unwrap() error { return e.Err }

// -----------------------------------------------------------------------------
// 1. DIGNITY
//
// The ladder from the roadmap's Vacant Throne section, with the plane as the
// boundary between Minor and Major.
// -----------------------------------------------------------------------------

type Dignity int

const (
	DignHedge     Dignity = iota // baron / thane / sheikh / laird
	DignJarl                     // jarl / boyar / hersir
	DignViscount                 // viscount / zaim / ban
	DignGraf                     // graf / count / voivode
	DignWrit                     // writ-thane / kiln-thane — invented, last Minor
	DignSeated                   // earl / stanchiar / ealdorman — first Major
	DignEmir                     // high emir / atabeg / nawab
	DignCadastre                 // cadastre-lord / tithe-lord — invented
	DignMarquess                 // marquess / marchwarden / shugo
	DignRaja                     // raja / oba / tlatoani
	DignRim                      // rim-warden / nail-warden — invented
	DignMarcher                  // duke / shogun / herceg
	DignKhan                     // khan / khagan / noyan
	DignDaimyo                   // daimyo / taiko
	DignUnmaker                  // unmaking-duke / void-duke — invented
	DignPrince                   // prince / assize-prince
	DignKnyaz                    // knyaz / despot / exarch
	DignNinefold                 // ninefold / seal-nine — invented
	DignArchon                   // archon / hierarch / void-archon
	DignEmperor                  // emperor / padishah / nail-emperor
)

type dignityRule struct {
	Dignity Dignity
	Name    string
	Style   string // how they are addressed
	Minor   bool   // is this a House Minor?
	MinHold int    // parcels needed
	Planes  int    // whole planes needed
}

// TABLE-DRIVEN. The tests read this same table, so a rank that stops matching
// its own rule is caught rather than argued about.
var dignityRules = []dignityRule{
	{DignHedge, "baron", "Baron of", true, 1, 0},
	{DignJarl, "jarl", "Jarl of", true, 2, 0},
	{DignViscount, "viscount", "Viscount of", true, 3, 0},
	{DignGraf, "graf", "Graf of", true, 4, 0},
	{DignWrit, "writ-thane", "Writ-Thane of", true, 5, 0},
	{DignSeated, "earl", "Stanchiar-Earl of", false, 6, 1},
	{DignEmir, "emir", "High Emir of", false, 8, 1},
	{DignCadastre, "cadastre-lord", "Cadastre-Lord of", false, 9, 1},
	{DignMarquess, "marquess", "Stanchiar-Marquess of", false, 10, 1},
	{DignRaja, "raja", "Raja of", false, 12, 1},
	{DignRim, "rim-warden", "Rim-Warden of", false, 13, 1},
	{DignMarcher, "duke", "Stanchiar-Duke of", false, 14, 2},
	{DignKhan, "khan", "Khan of", false, 16, 2},
	{DignDaimyo, "daimyo", "Daimyo of", false, 18, 2},
	{DignUnmaker, "unmaking-duke", "Unmaking-Duke of", false, 19, 2},
	{DignPrince, "prince", "Prince of the Assize of", false, 20, 3},
	{DignKnyaz, "knyaz", "Knyaz of", false, 23, 3},
	{DignNinefold, "ninefold", "Ninefold of", false, 24, 3},
	{DignArchon, "archon", "Archon of", false, 26, 4},
	{DignEmperor, "emperor", "Emperor of the Known", false, 30, 5},
}

// A house keeps one mouth for the journey. The Surveyor files one ladder;
// the houses do not agree what to call the person who holds it.
type titleMouth struct {
	Name  string
	Style string
}

var dignityTitles = [...][]titleMouth{
	DignHedge: {
		{"baron", "Baron of"}, {"thane", "Thane of"}, {"sheikh", "Sheikh of"},
		{"bey", "Bey of"}, {"laird", "Laird of"}, {"tuan", "Tuan of"},
		{"hedge-thane", "Hedge-Thane of"},
	},
	DignJarl: {
		{"jarl", "Jarl of"}, {"boyar", "Boyar of"}, {"beg", "Beg of"},
		{"hersir", "Hersir of"}, {"nobile", "Nobile of"}, {"temnik", "Temnik of"},
		{"seal-thane", "Seal-Thane of"},
	},
	DignViscount: {
		{"viscount", "Viscount of"}, {"zaim", "Zaim of"}, {"vidame", "Vidame of"},
		{"ban", "Ban of"}, {"vicomte", "Vicomte of"}, {"komes", "Komes of"},
		{"toparch", "Toparch of"},
	},
	DignGraf: {
		{"graf", "Graf of"}, {"count", "Count of"}, {"voivode", "Voivode of"},
		{"satrap", "Satrap of"}, {"comes", "Comes of"}, {"ispan", "Ispan of"},
		{"moongate-count", "Moongate-Count of"},
	},
	DignWrit: {
		{"writ-thane", "Writ-Thane of"}, {"kiln-thane", "Kiln-Thane of"},
		{"rime-thane", "Rime-Thane of"}, {"hedge-clerk", "Hedge-Clerk of"},
		{"thin-warden", "Thin-Warden of"}, {"cinder-thane", "Cinder-Thane of"},
		{"salt-thane", "Salt-Thane of"},
	},
	DignSeated: {
		{"earl", "Stanchiar-Earl of"}, {"stanchiar", "Stanchiar of"},
		{"ealdorman", "Ealdorman of"}, {"shehu", "Shehu of"},
		{"landgrave", "Landgrave of"}, {"nizam", "Nizam of"},
		{"plane-jarl", "Plane-Jarl of"},
	},
	DignEmir: {
		{"high emir", "High Emir of"}, {"atabeg", "Atabeg of"},
		{"hospodar", "Hospodar of"}, {"nawab", "Nawab of"}, {"wali", "Wali of"},
		{"pasha", "Pasha of"}, {"stanchion-emir", "Stanchion-Emir of"},
	},
	DignCadastre: {
		{"cadastre-lord", "Cadastre-Lord of"}, {"tithe-lord", "Tithe-Lord of"},
		{"parcel-warden", "Parcel-Warden of"}, {"surveyor-lord", "Surveyor-Lord of"},
		{"plate-holder", "Plate-Holder of"}, {"filed-lord", "Filed-Lord of"},
		{"yield-thane", "Yield-Thane of"},
	},
	DignMarquess: {
		{"marquess", "Stanchiar-Marquess of"}, {"marchwarden", "Marchwarden of"},
		{"margrave", "Margrave of"}, {"shugo", "Shugo of"}, {"markiz", "Markiz of"},
		{"jiedushi", "Jiedushi of"}, {"ash-marquess", "Ash-Marquess of"},
	},
	DignRaja: {
		{"raja", "Raja of"}, {"maharaja", "Maharaja of"}, {"oba", "Oba of"},
		{"mwami", "Mwami of"}, {"tlatoani", "Tlatoani of"}, {"kabaka", "Kabaka of"},
		{"moon-raja", "Moon-Raja of"},
	},
	DignRim: {
		{"rim-warden", "Rim-Warden of"}, {"nail-warden", "Nail-Warden of"},
		{"march-rim", "March-Rim of"}, {"border-seal", "Border-Seal of"},
		{"plane-rim", "Plane-Rim of"}, {"stanchion-rim", "Stanchion-Rim of"},
		{"thin-rim", "Thin-Rim of"},
	},
	DignMarcher: {
		{"duke", "Stanchiar-Duke of"}, {"archduke", "Archduke of"},
		{"grand duke", "Grand Duke of"}, {"shogun", "Shogun of"},
		{"herceg", "Herceg of"}, {"grandee", "Grandee of"},
		{"kiln-duke", "Kiln-Duke of"},
	},
	DignKhan: {
		{"khan", "Khan of"}, {"khagan", "Khagan of"}, {"gurkhan", "Gurkhan of"},
		{"noyan", "Noyan of"}, {"tarkhan", "Tarkhan of"}, {"orlok", "Orlok of"},
		{"steppe-stanchiar", "Steppe-Stanchiar of"},
	},
	DignDaimyo: {
		{"daimyo", "Daimyo of"}, {"taiko", "Taiko of"}, {"kuge", "Kuge of"},
		{"kokushu", "Kokushu of"}, {"banner-lord", "Banner-Lord of"},
		{"gate-daimyo", "Gate-Daimyo of"}, {"plane-daimyo", "Plane-Daimyo of"},
	},
	DignUnmaker: {
		{"unmaking-duke", "Unmaking-Duke of"}, {"cinder-duke", "Cinder-Duke of"},
		{"void-duke", "Void-Duke of"}, {"unmade-lord", "Unmade-Lord of"},
		{"ash-duke", "Ash-Duke of"}, {"thinning-duke", "Thinning-Duke of"},
		{"orda-lord", "Orda-Lord of"},
	},
	DignPrince: {
		{"prince", "Prince of the Assize of"}, {"infante", "Infante of"},
		{"tsarevich", "Tsarevich of"}, {"morza", "Morza of"},
		{"assize-prince", "Assize-Prince of"}, {"seal-prince", "Seal-Prince of"},
		{"bench-prince", "Bench-Prince of"},
	},
	DignKnyaz: {
		{"knyaz", "Knyaz of"}, {"veliky knyaz", "Veliky Knyaz of"},
		{"despot", "Despot of"}, {"exarch", "Exarch of"},
		{"sebastokrator", "Sebastokrator of"}, {"rime-knyaz", "Rime-Knyaz of"},
		{"caesar", "Caesar of"},
	},
	DignNinefold: {
		{"ninefold", "Ninefold of"}, {"ninefold-knyaz", "Ninefold-Knyaz of"},
		{"ninefold-lord", "Ninefold-Lord of"}, {"plane-paramount", "Plane-Paramount of"},
		{"seal-nine", "Seal-Nine of"}, {"stanchiar-nine", "Stanchiar-Nine of"},
		{"moongate-prince", "Moongate-Prince of"},
	},
	DignArchon: {
		{"archon", "Archon of"}, {"hierarch", "Hierarch of"}, {"aeon", "Aeon of"},
		{"phylarch", "Phylarch of"}, {"tetrarch", "Tetrarch of"},
		{"stanchiar-paramount", "Stanchiar-Paramount of"},
		{"void-archon", "Void-Archon of"},
	},
	DignEmperor: {
		{"emperor", "Emperor of the Known"}, {"basileus", "Basileus of the Known"},
		{"padishah", "Padishah of the Known"}, {"huangdi", "Huangdi of the Known"},
		{"shahanshah", "Shahanshah of the Known"}, {"qaghan", "Qaghan of the Known"},
		{"nail-emperor", "Emperor of the Nail"},
	},
}

func titleFor(d Dignity, key string) titleMouth {
	if int(d) < 0 || int(d) >= len(dignityTitles) || len(dignityTitles[d]) == 0 {
		r := ruleFor(d)
		return titleMouth{r.Name, r.Style}
	}
	xs := dignityTitles[d]
	var h uint32
	for i := 0; i < len(key); i++ {
		h = h*33 + uint32(key[i])
	}
	return xs[int(h)%len(xs)]
}

func ruleFor(r Dignity) dignityRule {
	for _, x := range dignityRules {
		if x.Dignity == r {
			return x
		}
	}
	return dignityRules[0]
}

func (r Dignity) String() string { return ruleFor(r).Name }

// IsMinor — the plane is the boundary, exactly as the roadmap defines it.
func (r Dignity) IsMinor() bool { return ruleFor(r).Minor }

// dignityFor works out what a holding entitles somebody to. This is the single
// place the ladder is decided, so a peer cannot be styled above their means.
func dignityFor(parcels, planes int) Dignity {
	best := DignHedge
	for _, x := range dignityRules {
		if parcels >= x.MinHold && planes >= x.Planes {
			if x.Dignity > best {
				best = x.Dignity
			}
		}
	}
	return best
}

// -----------------------------------------------------------------------------
// 2. THE CONTRACT
// -----------------------------------------------------------------------------

type Peer interface {
	PeerID() int
	Name() string
	House() int
	Dignity() Dignity
	Seat() (plane, x, y int)
	Parcels() int
	Planes() int
	// Style is the full form of address, assembled once.
	Style() string
	// Wants is what this peer is currently after — the agenda, in one line.
	Wants() string
}

// -----------------------------------------------------------------------------
// 3. THE SHARED PATENT
//
// TECHNIQUE: embedding. Everything every rank has, in one place.
// -----------------------------------------------------------------------------

type patent struct {
	id      int
	name    string
	house   int
	plane   int
	x, y    int
	parcels int
	planes  int
	arms    int // index into the D-generated roll of arms
	covet   bool
	// TECHNIQUE: maps as sets.
	met   map[int]struct{}
	sworn map[int]struct{} // who has sworn to THEM
	liege int              // who THEY have sworn to; -1 for nobody
}

func (p *patent) PeerID() int            { return p.id }
func (p *patent) Name() string           { return p.name }
func (p *patent) House() int             { return p.house }
func (p *patent) Seat() (int, int, int)  { return p.plane, p.x, p.y }
func (p *patent) Parcels() int           { return p.parcels }
func (p *patent) Planes() int            { return p.planes }
func (p *patent) Dignity() Dignity      { return dignityFor(p.parcels, p.planes) }
func (p *patent) Covetous() bool         { return p.covet }
func (p *patent) Liege() int             { return p.liege }
func (p *patent) HasMet(who int) bool    { _, ok := p.met[who]; return ok }
func (p *patent) SwornCount() int        { return len(p.sworn) }

// Style — TECHNIQUE: strings.Builder. Called on every panel redraw for every
// visible lord, so it is assembled rather than concatenated.
func (p *patent) Style() string {
	t := titleFor(p.Dignity(), p.name)
	var b strings.Builder
	b.WriteString(p.name)
	b.WriteString(", ")
	b.WriteString(t.Style)
	b.WriteString(" ")
	b.WriteString(houseWord(p.house))
	if !p.Dignity().IsMinor() && p.planes >= 2 {
		b.WriteString(fmt.Sprintf(" (%d planes)", p.planes))
	}
	return b.String()
}

// Forms of address. Twin of live/src/address.js.
// Main title, then at most five lesser, then cognomens.
const (
	SubsidyCap  = 5
	CognomenCap = 6
)

func LesserCount(seats int) int {
	extra := seats - 1
	if extra < 0 {
		extra = 0
	}
	if extra > SubsidyCap {
		extra = SubsidyCap
	}
	return extra
}

func StyleRoll(name, main string, lesser, cognomens []string) string {
	var b strings.Builder
	if name != "" && main != "" {
		b.WriteString(name)
		b.WriteString(", ")
		b.WriteString(main)
	} else if name != "" {
		b.WriteString(name)
	} else {
		b.WriteString(main)
	}
	n := LesserCount(1 + len(lesser))
	if n > len(lesser) {
		n = len(lesser)
	}
	for i := 0; i < n; i++ {
		if lesser[i] == "" {
			continue
		}
		b.WriteString(", ")
		b.WriteString(lesser[i])
	}
	if len(cognomens) > 0 {
		b.WriteString(", called ")
		for i, c := range cognomens {
			if i >= CognomenCap {
				break
			}
			if i > 0 {
				b.WriteString(", ")
			}
			b.WriteString(c)
		}
	}
	return b.String()
}

// PickCognomens — table-driven. Twin of live/src/address.js pickCognomens.
// kept/broke are autoquests; grazes/kills/waited/secrets are the ride.
func PickCognomens(kept, broke, grazes, kills, waited, secrets int) []string {
	var out []string
	add := func(s string) {
		if s == "" || len(out) >= CognomenCap {
			return
		}
		for _, have := range out {
			if have == s {
				return
			}
		}
		out = append(out, s)
	}
	if kept >= 2 && broke == 0 {
		add("Defender of the Word")
	} else if kept >= 1 && broke == 0 {
		add("Oath-Kept")
	}
	if broke >= 2 {
		add("Date-Passed")
	}
	if grazes >= 12 && grazes*2 >= kills {
		add("the Grazer")
	}
	if waited >= 24 && kills < 8 {
		add("the Still")
	}
	if secrets >= 5 {
		add("Hollow-Finder")
	}
	if kills >= 20 && grazes*3 < kills {
		add("of the Charge")
	}
	return out
}

// LettersPatent — twin of live/src/patent.js.
// Genuine openings. kind: town, parcel, major, throne.
func LettersPatent(kind string, subject string, salt int) string {
	opens := []string{
		"To all and singular to whom these presents shall come, welcome!",
		"To all to whom these presents shall come, greeting.",
		"To all to whom these letters patent shall come, greeting.",
		"Be it known unto all men by these presents.",
		"Know ye that of especial grace, certain knowledge and mere motion these presents are made.",
		"To all Lords Spiritual and Temporal and all other subjects whatsoever to whom these presents shall come, greeting.",
		"Now know ye that by these presents we advance, create and prefer.",
	}
	closes := []string{
		"Witness ourself. These letters are made patent.",
		"To have and to hold, and the heirs of the body.",
		"In witness whereof these letters have been made patent.",
		"Given under the Surveyor's hand, and made patent.",
		"Willing and by these presents granting the same.",
		"Witness ourself. Let all take due notice.",
		"To have and to hold the said name, state, degree and dignity.",
	}
	i := salt % len(opens)
	if i < 0 {
		i = -i % len(opens)
	}
	if kind == "throne" || kind == "major" {
		i = 5
	}
	what := "these presents are entered"
	switch kind {
	case "throne":
		what = "the Imperial Seat of the Known Multiverse is entered"
	case "major":
		if subject != "" {
			what = subject + " is entered, and the Surveyor will call you a House Major"
		} else {
			what = "the Surveyor will call you a House Major"
		}
	case "parcel":
		if subject != "" {
			what = "Parcel " + subject + " is granted, to have and to hold"
		} else {
			what = "a sitting is granted, to have and to hold"
		}
	case "town":
		if subject != "" {
			what = "the writ of " + subject + " is entered"
		} else {
			what = "a writ is entered"
		}
	}
	return opens[i] + " " + what + ". " + closes[i]
}

// -----------------------------------------------------------------------------
// 4. THE DIGNITIES AS TYPES
// Coarse buckets: Minor (baron/viscount), one-plane (earl/marquess),
// several-plane (duke/prince), Emperor. Dignity() is the real rank.
// -----------------------------------------------------------------------------

// HedgeLord holds parcels and no plane. A House Minor.
type HedgeLord struct {
	patent
	grievance string
}

func (h *HedgeLord) Wants() string {
	if h.grievance != "" {
		return "redress: " + h.grievance
	}
	return "another parcel, and to be taken seriously"
}

// Stanchiar holds one whole plane.
type Stanchiar struct {
	patent
	stanchion int
}

func (s *Stanchiar) Wants() string {
	return fmt.Sprintf("to keep stanchion %d, and to be owed by the neighbours", s.stanchion)
}

// Marcher reaches across planes — the first power you cannot outrun.
type Marcher struct {
	patent
	reach int
}

func (m *Marcher) Wants() string {
	return fmt.Sprintf("a third plane, and a bench when the Assize next sits (reach %d)", m.reach)
}

// Emperor holds the Assize. AT THE START OF A GAME THERE IS NONE.
type Emperor struct {
	patent
	acclaimed int // the turn they were acclaimed
}

func (e *Emperor) Wants() string {
	return "nothing, publicly. That is what makes them dangerous"
}

// -----------------------------------------------------------------------------
// 5. THE REALM
// -----------------------------------------------------------------------------

const MaxPeers = 64

type Peerage struct {
	peers []Peer
	byID  map[int]Peer
	// THE THRONE IS EMPTY AT THE START. -1 is not a placeholder for "we have not
	// decided yet" — it is the actual state of the setting, and the whole
	// Vacant Throne design rests on it being representable and true.
	emperor int
	seed    uint32
	turn    int
}

func NewPeerage(seed uint32) *Peerage {
	return &Peerage{
		peers:   make([]Peer, 0, 16),
		byID:    make(map[int]Peer),
		emperor: -1,
		seed:    seed,
	}
}

func (p *Peerage) Len() int          { return len(p.peers) }
func (p *Peerage) All() []Peer       { return p.peers }
func (p *Peerage) ThroneVacant() bool { return p.emperor < 0 }
func (p *Peerage) EmperorID() int    { return p.emperor }

func (p *Peerage) Get(id int) (Peer, error) {
	if x, ok := p.byID[id]; ok {
		return x, nil
	}
	return nil, &PeerError{Who: id, What: "looking up", Err: ErrNoSuchPeer}
}

func (p *Peerage) add(x Peer) {
	p.peers = append(p.peers, x)
	p.byID[x.PeerID()] = x
}

func (p *Peerage) patentOf(x Peer) *patent {
	switch t := x.(type) {
	case *HedgeLord:
		return &t.patent
	case *Stanchiar:
		return &t.patent
	case *Marcher:
		return &t.patent
	case *Emperor:
		return &t.patent
	}
	return nil
}

// -----------------------------------------------------------------------------
// 6. NAMES — ours, and enough of them
// -----------------------------------------------------------------------------

var peerFirsts = [...]string{
	"Aldis", "Bree", "Corran", "Delve", "Esker", "Fallow", "Garrow", "Hulme",
	"Ivrey", "Jarrow", "Keld", "Lune", "Merrow", "Noy", "Orrin", "Pell",
	"Quillon", "Rade", "Sarn", "Thurl", "Ulmet", "Vance", "Wend", "Yarrow",
	"Bram", "Corbin", "Drum", "Eadric", "Fintan", "Galt", "Hedric", "Ingmar",
	"Jost", "Keir", "Lyle", "Mab", "Nessa", "Owen", "Petra", "Quill",
	"Rook", "Sable", "Tamsin", "Una", "Vex", "Willa", "Xan", "Yseult",
	"Zeb", "Ansel", "Blythe", "Cael", "Dagny", "Ermengarde", "Ferdia", "Grim",
	"Hild", "Ivar", "Jutte", "Kendra", "Lark", "Mireille", "Niall", "Oda",
	"Percival", "Quorra", "Reinhard", "Sigrid", "Tolliver", "Ursa", "Vale",
	"Whit", "Xenia", "Yngve", "Zola", "Arden", "Basil", "Cressida", "Dorian",
	"Elva", "Fenris", "Gavril", "Hallow", "Idony", "Jasper", "Kestrel", "Lyra",
	"Morwen", "Nestor", "Oisin", "Pandora", "Quade", "Rowena", "Sterling",
	"Tristan", "Uilleag", "Vesper", "Wynne", "Xavier", "Yvette", "Zane",
	"Aislinn", "Bramwell", "Carys", "Donal", "Elowen", "Finnian", "Gwendra",
	"Hollin", "Iagan", "Jubal", "Keegan", "Lir", "Mara", "Niamh", "Oran",
	"Pryce", "Quillan", "Roisin", "Siora", "Teagan", "Ula", "Vernon", "Wren",
	"Xaver", "Ysolt", "Zebedee", "Amaris", "Bevin", "Cillian", "Dwyn", "Eilidh",
	"Fionn", "Gormlaith", "Hew", "Ione", "Jago", "Kian", "Lioslaith", "Mael",
	"Naoise", "Odhran", "Peig", "Rian", "Sibeal", "Tadhg", "Uaine", "Vinnie",
	"Wylie", "Xiomara", "Yann", "Zinnia",
}

var peerSeconds = [...]string{
	"of the Low Ford", "Marchwarden", "of Nine Wells", "the Younger",
	"of the Ash Gate", "Longtally", "of Rime Hollow", "the Quiet",
	"of the Cinder Road", "Ninefold", "of the Salt Stair", "the Unbudging",
	"of the Kiln", "Coldharbour", "of the Thin Places", "the Patient",
	"of the Green Assize", "the Farrier", "of the Ember Chair", "the Short",
	"of the Umbral Bench", "Tallowfoot", "of the Aether Hall", "the Lamplighter",
	"of the Iron Warrant", "the Clerk", "of the Long Tally", "the Unread",
	"of the Grey Market", "the Fence", "of the Rime Court", "the Cold",
	"of the Outer Stables", "the Ostler", "of the Deep Stair", "the Diver",
	"of the Bell Yard", "the Sexton", "of the Wide Water", "the Ferryman",
	"of the Crooked Lane", "the Tinker", "of the High Gate", "the Watch",
	"of the Stone Bridge", "the Mason", "of the Willow Bank", "the Thatcher",
	"of the Salt Pan", "the Briner", "of the Ash Grove", "the Cooper",
	"of the Hollow Hill", "the Digger", "of the Cold Yard", "the Gravedigger",
	"of the Market Cross", "the Crier", "of the Old Road", "the Carter",
	"of the Mill Race", "the Miller", "of the Wool Fair", "the Shearer",
	"of the Brewhouse", "the Brewer", "of the Tan Yard", "the Tanner",
	"of the Chalk Pit", "the Lime-burner", "of the Tile Roof", "the Tiler",
	"of the Rope Walk", "the Roper", "of the Glasshouse", "the Glazier",
	"of the Smithy", "the Smith", "of the Wheelwright's Lane", "the Wheeler",
	"of the Chandler's Row", "the Chandler", "of the Tallow House", "the Soap-boiler",
	"of the Dyers' Vat", "the Dyer", "of the Fuller's Meadow", "the Fuller",
	"of the Saddlers' Court", "the Saddler", "of the Spurriers' Gate", "the Spurrier",
	"of the Lorimers' Walk", "the Lorimer", "of the Cutlers' Close", "the Cutler",
	"of the Armourers' Hall", "the Armourer", "of the Bowyers' Rents", "the Bowyer",
	"of the Fletchers' Yard", "the Fletcher", "of the Stringers' Alley", "the Stringer",
	"of the Coopers' Wharf", "the Hooper", "of the Turners' End", "the Turner",
	"of the Joiners' Green", "the Joiner", "of the Sawyers' Gate", "the Sawyer",
	"of the Weavers' Close", "the Weaver", "of the Tuckers' Fold", "the Tucker",
	"of the Mercers' Row", "the Mercer", "of the Haberdashers' Entry", "the Haberdasher",
	"of the Ironmongers' Lane", "the Ironmonger", "of the Pewterers' Yard", "the Pewterer",
	"of the Founders' Close", "the Founder", "of the Bakers' Gate", "the Baker",
	"of the Butchers' Row", "the Butcher", "of the Poulterers' Green", "the Poulterer",
	"of the Fishmongers' Wharf", "the Fishmonger", "of the Cheesemongers' Lane", "the Cheesemonger",
	"of the Vintners' Court", "the Vintner", "of the Taverners' Walk", "the Taverner",
}

var peerStyles = [...]string{"Lord", "Lady", "Lord", "Lady", "the Warden", "the Elder"}

func peerName(seed uint32, i int) string {
	a := peerFirsts[mixWorld(seed, uint32(i), 3)%uint32(len(peerFirsts))]
	b := peerSeconds[mixWorld(seed, uint32(i), 5)%uint32(len(peerSeconds))]
	st := peerStyles[mixWorld(seed, uint32(i), 7)%uint32(len(peerStyles))]
	return st + " " + a + " " + b
}

// -----------------------------------------------------------------------------
// 7. FOUNDING A REALM
// -----------------------------------------------------------------------------

// Found builds a peerage across `planes` planes.
//
// THE DISTRIBUTION IS THE DESIGN, and it matches the Vacant Throne section:
// many barons, fewer viscounts, a pyramid of earls and dukes, and NO EMPEROR.
// The multiverse begins in unresolved succession.
func (p *Peerage) Found(n, planes int) int {
	if planes < 1 {
		planes = 1
	}
	for i := 0; i < n && len(p.peers) < MaxPeers; i++ {
		m := mixWorld(p.seed, uint32(i), 4099)
		plane := int(m % uint32(planes))
		pat := patent{
			id:    i + 1,
			name:  peerName(p.seed, i),
			house: int(m>>4) % 8,
			plane: plane,
			x:     int(m>>8) % 24,
			y:     int(m>>12) % 24,
			arms:  int(m>>16) % 10094, // lawful coats, per d/rollofarms.d
			covet: m%4 == 0,
			met:   make(map[int]struct{}),
			sworn: make(map[int]struct{}),
			liege: -1,
		}

		roll := int(m>>24) % 100
		switch {
		case roll < 62:
			pat.parcels = 1 + int(m%2) // baron or jarl — keep the base of the pyramid
			pat.planes = 0
			h := &HedgeLord{patent: pat}
			if m%3 == 0 {
				h.grievance = grievanceFor(int(m >> 5))
			}
			p.add(h)
		case roll < 90:
			pat.parcels = 6 + int(m%8)
			pat.planes = 1
			p.add(&Stanchiar{patent: pat, stanchion: plane + 1})
		default:
			pat.parcels = 14 + int(m%12)
			pat.planes = 2 + int(m%2)
			p.add(&Marcher{patent: pat, reach: 2 + int(m%4)})
		}
	}
	p.sortByPrecedence()
	return len(p.peers)
}

func grievanceFor(i int) string {
	g := [...]string{
		"a ford taken and never returned",
		"a bench denied at the last assize",
		"a marriage promised and quietly forgotten",
		"a toll levied on a road they built",
		"an heir fostered and not sent home",
		"arms borne that were not theirs to bear",
	}
	if i < 0 {
		i = -i
	}
	return g[i%len(g)]
}

// TECHNIQUE: sort.Slice with an EXPLICIT tie-break. Precedence is a total
// order and must never depend on map iteration, or two panels disagree about
// who outranks whom.
func (p *Peerage) sortByPrecedence() {
	sort.Slice(p.peers, func(i, j int) bool {
		a, b := p.peers[i], p.peers[j]
		if a.Dignity() != b.Dignity() {
			return a.Dignity() > b.Dignity()
		}
		if a.Parcels() != b.Parcels() {
			return a.Parcels() > b.Parcels()
		}
		return a.PeerID() < b.PeerID()
	})
}

// -----------------------------------------------------------------------------
// 8. OATHS — the sub-infeudation tree
// -----------------------------------------------------------------------------

// Swear makes `vassal` the sworn man of `liege`.
//
// A CYCLE MUST BE IMPOSSIBLE. `rust/src/retinue.rs` gets this from ownership;
// here it is checked, because Go will happily let you build one. A circular
// oath would hang any walk of the chain, which is the kind of bug that only
// appears once the realm is large.
func (p *Peerage) Swear(vassalID, liegeID int) error {
	if vassalID == liegeID {
		return &PeerError{Who: vassalID, What: "swearing", Err: ErrSelfSworn}
	}
	v, err := p.Get(vassalID)
	if err != nil {
		return err
	}
	l, err := p.Get(liegeID)
	if err != nil {
		return err
	}
	// Walk up from the proposed liege; if we meet the vassal, this closes a ring.
	for cur := l.PeerID(); cur >= 0; {
		if cur == vassalID {
			return &PeerError{Who: vassalID, What: "swearing", Err: ErrWouldCycle}
		}
		x, e := p.Get(cur)
		if e != nil {
			break
		}
		pt := p.patentOf(x)
		if pt == nil {
			break
		}
		cur = pt.liege
	}
	vp, lp := p.patentOf(v), p.patentOf(l)
	if vp == nil || lp == nil {
		return &PeerError{Who: vassalID, What: "swearing", Err: ErrNoSuchPeer}
	}
	// Leaving a previous liege is implicit and silent, which is historically
	// accurate and mechanically convenient.
	if vp.liege >= 0 {
		if old, e := p.Get(vp.liege); e == nil {
			if op := p.patentOf(old); op != nil {
				delete(op.sworn, vassalID)
			}
		}
	}
	vp.liege = liegeID
	lp.sworn[vassalID] = struct{}{}
	return nil
}

// Chain returns the line of lieges above a peer, nearest first.
func (p *Peerage) Chain(id int) []int {
	var out []int
	seen := map[int]struct{}{}
	cur := id
	for i := 0; i < MaxPeers; i++ {
		x, err := p.Get(cur)
		if err != nil {
			break
		}
		pt := p.patentOf(x)
		if pt == nil || pt.liege < 0 {
			break
		}
		if _, dup := seen[pt.liege]; dup {
			break // defensive; Swear should have made this impossible
		}
		seen[pt.liege] = struct{}{}
		out = append(out, pt.liege)
		cur = pt.liege
	}
	return out
}

// Subtree — everyone below a peer, which is what a defection costs.
func (p *Peerage) Subtree(id int) []int {
	var out []int
	x, err := p.Get(id)
	if err != nil {
		return out
	}
	pt := p.patentOf(x)
	if pt == nil {
		return out
	}
	for v := range pt.sworn {
		out = append(out, v)
		out = append(out, p.Subtree(v)...)
	}
	sort.Ints(out)
	return out
}

// -----------------------------------------------------------------------------
// 9. THE THRONE
// -----------------------------------------------------------------------------

// Acclaim raises a peer to Emperor. Refused unless the throne is vacant AND
// they are eligible, so the vacancy is a real state rather than a default.
func (p *Peerage) Acclaim(id, turn int) error {
	if !p.ThroneVacant() {
		return &PeerError{Who: id, What: "acclaiming", Err: ErrThroneFilled}
	}
	x, err := p.Get(id)
	if err != nil {
		return err
	}
	r := ruleFor(DignEmperor)
	if x.Parcels() < r.MinHold || x.Planes() < r.Planes {
		return &PeerError{Who: id, What: "acclaiming", Err: ErrNotEligible}
	}
	pt := p.patentOf(x)
	if pt == nil {
		return &PeerError{Who: id, What: "acclaiming", Err: ErrNoSuchPeer}
	}
	em := &Emperor{patent: *pt, acclaimed: turn}
	// Replace in place so precedence and lookups stay consistent.
	for i, q := range p.peers {
		if q.PeerID() == id {
			p.peers[i] = em
		}
	}
	p.byID[id] = em
	p.emperor = id
	p.sortByPrecedence()
	return nil
}

// Eligible lists who could be acclaimed if the throne fell vacant today.
func (p *Peerage) Eligible() []int {
	r := ruleFor(DignEmperor)
	var out []int
	for _, x := range p.peers {
		if x.Parcels() >= r.MinHold && x.Planes() >= r.Planes {
			out = append(out, x.PeerID())
		}
	}
	sort.Ints(out)
	return out
}

// -----------------------------------------------------------------------------
// 10. GENERIC QUERIES
// -----------------------------------------------------------------------------

func filterPeers(xs []Peer, pred func(Peer) bool) []Peer {
	var out []Peer
	for _, x := range xs {
		if pred(x) {
			out = append(out, x)
		}
	}
	return out
}

func strongestBy(xs []Peer, key func(Peer) int) (Peer, bool) {
	var best Peer
	bestK := 0
	for _, x := range xs {
		k := key(x)
		if best == nil || k > bestK || (k == bestK && x.PeerID() < best.PeerID()) {
			best, bestK = x, k
		}
	}
	return best, best != nil
}

func (p *Peerage) OnPlane(plane int) []Peer {
	return filterPeers(p.peers, func(x Peer) bool {
		pl, _, _ := x.Seat()
		return pl == plane
	})
}

func (p *Peerage) Majors() []Peer {
	return filterPeers(p.peers, func(x Peer) bool { return !x.Dignity().IsMinor() })
}

func (p *Peerage) Minors() []Peer {
	return filterPeers(p.peers, func(x Peer) bool { return x.Dignity().IsMinor() })
}

// Foremost — who is closest to the throne today.
func (p *Peerage) Foremost() (Peer, bool) {
	return strongestBy(p.peers, func(x Peer) int {
		return x.Parcels() + x.Planes()*10 + int(x.Dignity())*20
	})
}

func (p *Peerage) TallyByDignity() map[Dignity]int {
	out := map[Dignity]int{}
	for _, x := range p.peers {
		out[x.Dignity()]++
	}
	return out
}

// Describe — a full line for the log and the chart.
func (p *Peerage) Describe(id int) (string, error) {
	x, err := p.Get(id)
	if err != nil {
		return "", err
	}
	var b strings.Builder
	b.WriteString(x.Style())
	b.WriteString(" — ")
	b.WriteString(x.Wants())
	if pt := p.patentOf(x); pt != nil {
		if pt.liege >= 0 {
			if l, e := p.Get(pt.liege); e == nil {
				b.WriteString(", sworn to ")
				b.WriteString(l.Name())
			}
		}
		if n := len(pt.sworn); n > 0 {
			b.WriteString(fmt.Sprintf(", %d sworn to them", n))
		}
	}
	return b.String(), nil
}
