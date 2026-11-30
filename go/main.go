// Lore, death-lines, and Great Game dispatches.
// TinyGo wasm. Returns text through a small byte buffer the JS reads.
package main

var buf [256]byte

func mix(seed uint32, a, b int32) uint32 {
	x := seed ^ uint32(a*374761393) ^ uint32(b*668265263)
	x *= 2246822519
	x ^= x >> 15
	x *= 3266489917
	x ^= x >> 13
	return x
}

func pick(seed uint32, kind, n int32, table []string) string {
	if n <= 0 || len(table) == 0 {
		return ""
	}
	i := int(mix(seed, kind, n) % uint32(len(table)))
	return table[i]
}

func writeStr(s string) int32 {
	n := len(s)
	if n > 255 {
		n = 255
	}
	for i := 0; i < n; i++ {
		buf[i] = s[i]
	}
	return int32(n)
}

var epithets = []string{
	"the Unquiet", "Called Twice", "of the Hollow Stair", "Who Keeps the Toll",
	"the Last Clerk", "of Salt and Iron", "Who Will Not Yield", "the Nine-Times Named",
	"of the Outer Writ", "the Soft-Spoken", "Who Rides No Horse", "the Kiln-Born",
	"of the Singing Dark", "the Unridden", "Who Holds the Nail", "the Provincial",
}

var deaths = []string{
	"It falls like a ledger closing.",
	"The name it kept goes slack.",
	"Something under the plane takes a breath.",
	"Its last sound is a hoof-beat that is not yours.",
	"The Guild will want this in writing.",
	"It thanks you, which is worse.",
	"The charge was enough. Barely.",
	"A unique thing, and now a unique absence.",
}

var dispatches = []string{
	"A house moves a banner two planes closer.",
	"A marriage is announced. Nobody is pleased.",
	"Research into the Seal advances one careful page.",
	"A stable changes hands in the night.",
	"Two houses dine. One leaves poorer.",
	"A rider is discussed as if they were weather.",
	"The board notes your passing, then pretends it did not.",
	"A contract is drafted in a hand you would recognise.",
}

var inscriptions = []string{
	"BUILT BEFORE THE SEAL. LEFT AFTER.",
	"DO NOT STAND. THE FLOOR REMEMBERS.",
	"A CHARGE WAS THE KEY. IT STILL IS.",
	"THE OUTER WORKS BEGIN HERE.",
	"NAMED ONCE. COUNTED TWICE. KEPT.",
	"THE HORSE EATS FIRST. THEN THE RIDER.",
}

var offers = []string{
	"Hold this plane. We will remember who did.",
	"Loosen the ward. The house will owe you.",
	"Do not linger. The Unmaking is a kind of argument.",
	"Fell what keeps the stair. Payment follows.",
	"Ride through. Leave the lord the credit.",
	"A small thing, for a house that keeps its books.",
}

var fog = []string{
	"You cannot tell.",
	"Too far. The plane keeps that to itself.",
	"A shape, or a wish. The gaze will not commit.",
	"Fog of the kind the Guild files as 'unresolved.'",
	"Something is there. Naming it would be a lie.",
	"The air thickens. That is all the eye will sign.",
}

var farrier = []string{
	"The farrier does not look up. \"For the horse. The shoeing follows the plane.\"",
	"A tap on the anvil. \"Irons first. Then we discuss the plates.\"",
	"\"These nails are in season. Retroactively.\"",
	"The farrier weighs the sack. \"Not a coat. The mount's own ordinance.\"",
	"\"Chapter irons or plane-shoes. I do not do both in one sitting.\"",
	"Someone fetches a pot of nails that was never inventoried.",
}

var feed = []string{
	"It takes the sack without comment. Fine. Not a fight.",
	"The favourite. The gallop will remember.",
	"Quality. Gold in the stride already.",
	"Topped off. The next charge will mean it.",
	"Course after course. It all rises.",
	"A writ, not a meal. The lean still comes.",
}

var mastery = []string{
	"The Guild writes it against the saddle, not the rider.",
	"A feat is a stamp. It keeps.",
	"The roll of honor takes a name.",
	"That mount will not forget how you rode it.",
	"Entered. The unknown saddles stay fogged.",
	"One of ninety-six. The rest wait.",
}

var fasten = []string{
	"A name the First Rider left on the slate.",
	"Once taken. Not again this journey.",
	"The ordinance finds the point it was made for.",
	"Eighteen above, nine on the horse. This one has a name.",
	"The plane yields a fastening it had been keeping.",
	"It sits as if it had always been yours.",
}

var kiln = []string{
	"The kiln does not cook. It reduces.",
	"Career, not lunch. File the writ.",
	"The mash is named for this saddle alone.",
	"Another horse would call it a form.",
	"The Guild stamps the pot. Retroactively.",
	"Harvest, favourite, kiln. That is the errand.",
}

//export lore_write
func lore_write(seed uint32, kind int32) int32 {
	var s string
	switch kind {
	case 1:
		s = pick(seed, kind, 1, epithets)
	case 2:
		s = pick(seed, kind, 2, deaths)
	case 3:
		s = pick(seed, kind, 3, dispatches)
	case 4:
		s = pick(seed, kind, 4, inscriptions)
	case 5:
		s = pick(seed, kind, 5, offers)
	case 6:
		s = pick(seed, kind, 6, fog)
	case 7:
		s = pick(seed, kind, 7, farrier)
	case 8:
		s = pick(seed, kind, 8, feed)
	case 9:
		s = pick(seed, kind, 9, mastery)
	case 10:
		s = pick(seed, kind, 10, fasten)
	case 11:
		s = pick(seed, kind, 11, kiln)
	default:
		s = "The Library keeps what the planes will not."
	}
	return writeStr(s)
}

//export lore_byte
func lore_byte(i int32) uint8 {
	if i < 0 || i >= 256 {
		return 0
	}
	return buf[i]
}

//export lore_kind_count
func lore_kind_count() int32 { return 12 }

func main() {}
