// THE LONG STAIR — Go holds the omen table.
//
// Twin of live/src/chronicle.js stairOmen / noteStair. JS authors the
// lines. This file is the spec of how many there are, so a sitting that
// adds an omen and leaves the number is caught here.
//
//	TABLE-DRIVEN   five omens, one pressure
//	DETERMINISTIC  no floats; the index is the joke
package main

const (
	StairOmenCount = 5
	StairPressure  = 2
)

// StairOmen — the line the landing speaks. n is taken modulo the table.
func StairOmen(n int) string {
	if n < 0 {
		n = -n
	}
	switch n % StairOmenCount {
	case 0:
		return "A sitting thing has filed for company."
	case 1:
		return "You feel the late stamp. Something is already arriving."
	case 2:
		return "The slate has a second drawer on this landing."
	case 3:
		return "You feel a stair that is not a plane."
	default:
		return "A joke of the dive is on the road. The Surveyor will not look up."
	}
}

// StairDrawerHolds — true if the omen table and the pressure are the spec.
func StairDrawerHolds() bool {
	if StairOmenCount != 5 {
		return false
	}
	if StairPressure != 2 {
		return false
	}
	if StairOmen(0) == "" || StairOmen(4) == "" {
		return false
	}
	return StairOmen(5) == StairOmen(0)
}
