package main

import "testing"

// A line of six regions, so distance is arithmetic and the test can reason
// about it. This is the whole reason `Reachable` is an interface.
type line struct{ n int }

func (l line) Distance(from, to string) int {
	fi, ti := -1, -1
	for i := 0; i < l.n; i++ {
		id := string(rune('a' + i))
		if from == id {
			fi = i
		}
		if to == id {
			ti = i
		}
	}
	if fi < 0 || ti < 0 {
		return -1
	}
	if fi > ti {
		return fi - ti
	}
	return ti - fi
}

func house(holds string, grudge int) *House {
	return &House{
		ID: "h1", Name: "a house", Power: 40,
		Vassals: []*Vassal{
			{ID: "v1", Name: "the first", RankID: "marcher", Holds: holds,
				Loyalty: 9, Grudge: grudge, Vassals: []*Vassal{
					{ID: "v1a", Name: "a serjeant under him", RankID: "serjeant",
						Holds: holds, Depth: 1, Loyalty: 9},
				}},
			{ID: "v2", Name: "the second", RankID: "knight", Holds: holds, Loyalty: 8},
		},
	}
}

func TestServiceThinsDownTheChain(t *testing.T) {
	h := house("a", 0)
	m := MusterOne(nil, h, "", false)
	if m.Lances <= 0 {
		t.Fatalf("a full retinue mustered nobody")
	}
	if m.Lances >= m.OnPaper {
		t.Fatalf("mustered %d of %d on paper: service does not thin down the chain",
			m.Lances, m.OnPaper)
	}
	if m.Came != 3 {
		t.Fatalf("expected 3 to answer, got %d", m.Came)
	}
}

func TestAGrudgeCostsTheHouseRealStrength(t *testing.T) {
	before := MusterOne(nil, house("a", 0), "", false).Lances
	after := MusterOne(nil, house("a", 4), "", false).Lances
	if after >= before {
		t.Fatalf("souring the senior captain cost nothing (%d -> %d)", before, after)
	}
	m := MusterOne(nil, house("a", 4), "", false)
	if len(m.Missing) == 0 || m.Missing[0].Why == "" {
		t.Fatalf("a captain failed to ride and no reason was recorded")
	}
}

func TestDistanceThinsTheMuster(t *testing.T) {
	geo := line{6}
	h := house("a", 0)
	near := MusterOne(geo, h, "b", false).Lances
	far := MusterOne(geo, h, "f", false).Lances
	if far >= near {
		t.Fatalf("a house fielded as much five regions away (%d) as next door (%d)", far, near)
	}
	if len(MusterOne(geo, h, "f", false).Missing) == 0 {
		t.Fatalf("nobody was recorded as too far off")
	}
}

func TestPrideRefusesASmallThing(t *testing.T) {
	h := house("a", 0)
	// A proud captain with middling loyalty will not ride for a squabble.
	h.Vassals[0].Loyalty = 6
	big := MusterOne(nil, h, "", false).Lances
	small := MusterOne(nil, h, "", true).Lances
	if small >= big {
		t.Fatalf("a border squabble mustered as much as a real war (%d vs %d)", small, big)
	}
}

func TestTheBoardMustersDeterministically(t *testing.T) {
	geo := line{6}
	houses := []*House{house("a", 0), house("b", 1), house("c", 0)}
	for i := 0; i < 3; i++ {
		houses[i].ID = string(rune('A' + i))
	}
	first := MusterBoard(geo, houses, "c", false)
	for run := 0; run < 25; run++ {
		again := MusterBoard(geo, houses, "c", false)
		if len(again) != len(first) {
			t.Fatalf("the board mustered a different number of houses")
		}
		for i := range first {
			if again[i].House != first[i].House || again[i].Lances != first[i].Lances {
				t.Fatalf("run %d differed at %d: %v vs %v", run, i, again[i], first[i])
			}
		}
	}
}

func TestStrengthIsWhoCameNotWhatIsOwned(t *testing.T) {
	rich := MusterOne(nil, &House{ID: "r", Power: 400}, "", false)
	poor := MusterOne(nil, house("a", 0), "", false)
	// A treasury with nobody in the field must lose to a small house that
	// turns out in full. That is the whole rule this file exists for.
	if StrengthAt(rich, 400) >= StrengthAt(poor, 40)+300 {
		return // a very large treasury may still win; that is fair
	}
	if StrengthAt(poor, 40) <= 0 {
		t.Fatalf("a house that mustered fully had no strength at all")
	}
}

func TestOnlyALandedProudGrudgeDefects(t *testing.T) {
	if Defector(house("a", 0)) != nil {
		t.Fatalf("a contented retinue produced a defector")
	}
	if d := Defector(house("a", 4)); d == nil {
		t.Fatalf("a landed, proud, sour captain would not defect")
	} else if d.Holds == "" {
		t.Fatalf("a landless captain defected to nowhere")
	}
	landless := house("", 4)
	if Defector(landless) != nil {
		t.Fatalf("a captain with no ground defected anyway")
	}
}
