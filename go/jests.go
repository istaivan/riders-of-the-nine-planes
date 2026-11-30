// THE KITCHEN ORDINANCE — Go holds the counts.
//
// Twin of live/src/jests.js and d/jests.d. JS authors the jokes.
// This file is the spec of how many there are, so a sitting that
// adds a jest and leaves the numbers is caught here.
//
//	TABLE-DRIVEN   four veins, one floor
//	DETERMINISTIC  no floats; the counts are the joke
package main

const (
	JestCount     = 228
	JestAssay     = 25
	JestMarch     = 29
	JestFolio     = 31
	JestZine      = 25
	JestDelve     = 118
	JestVeinFloor = 20
)

const (
	BeastCount     = 218
	BeastAssay     = 25
	BeastMarch     = 27
	BeastFolio     = 37
	BeastZine      = 27
	BeastDelve     = 102
)

// BeastDrawerHolds — true if the second bestiary adds up.
func BeastDrawerHolds() bool {
	if BeastAssay+BeastMarch+BeastFolio+BeastZine+BeastDelve != BeastCount {
		return false
	}
	if BeastAssay < JestVeinFloor || BeastMarch < JestVeinFloor {
		return false
	}
	if BeastFolio < JestVeinFloor || BeastZine < JestVeinFloor {
		return false
	}
	if BeastDelve < JestVeinFloor {
		return false
	}
	return BeastCount >= 80
}

// JestDrawerHolds — true if the veins add up and none is thin.
func JestDrawerHolds() bool {
	if JestAssay+JestMarch+JestFolio+JestZine+JestDelve != JestCount {
		return false
	}
	if JestAssay < JestVeinFloor || JestMarch < JestVeinFloor {
		return false
	}
	if JestFolio < JestVeinFloor || JestZine < JestVeinFloor {
		return false
	}
	if JestDelve < JestVeinFloor {
		return false
	}
	return JestCount >= 80
}
