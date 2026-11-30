// THE REGARD SPEC, EXECUTABLE.
//
// POLYITCH-BRAG: `TABLE-DRIVEN SPEC` — the lean/join/leave bands are
// data, and these tests read the same constants the code does.

package main

import "testing"

func TestClientelaBandClimbsWithRegard(t *testing.T) {
	cases := []struct {
		regard  int
		seated  bool
		want    int
	}{
		{-8, true, -2},
		{-3, true, -2},
		{-2, true, -1},
		{0, true, -1},
		{1, true, 0},
		{3, true, 0},
		{4, true, 1},
		{5, true, 1},
		{6, true, 2},
		{8, true, 2},
		{6, false, 1}, // would join, but you hold no ground
		{4, false, 1},
		{-3, false, -2},
	}
	for _, c := range cases {
		if got := ClientelaBand(c.regard, c.seated); got != c.want {
			t.Errorf("regard %d seated %v -> %d, want %d", c.regard, c.seated, got, c.want)
		}
	}
}

func TestClientelaThresholdsMatchTheTable(t *testing.T) {
	if LeanJoin >= JoinAt {
		t.Error("lean-join must be easier than join")
	}
	if LeaveAt >= LeanLeave {
		t.Error("leave must be colder than lean-leave")
	}
	if ClientelaBand(JoinAt, true) != 2 {
		t.Error("JoinAt seated is not a join")
	}
	if ClientelaBand(JoinAt, false) == 2 {
		t.Error("JoinAt unseated must not grant the writ")
	}
}

func TestNoticeSignTakesASide(t *testing.T) {
	cases := []struct {
		kind              string
		covetous, theirs  bool
		deed, want        int
	}{
		{"lesser", false, false, DeedFeat, 1},
		{"traveller", false, false, DeedErrandKept, 1},
		{"rival", false, false, DeedFeat, -1},
		{"rival", false, false, DeedQuestBroke, 1},
		{"lord", false, true, DeedQuestKept, 1},
		{"lord", false, true, DeedQuestBroke, -1},
		{"lord", true, false, DeedFeat, -1},
		{"lesser", false, false, DeedErrandBroke, -1},
	}
	for _, c := range cases {
		if got := NoticeSign(c.kind, c.covetous, c.theirs, c.deed); got != c.want {
			t.Errorf("%s covet=%v theirs=%v deed %d -> %d, want %d",
				c.kind, c.covetous, c.theirs, c.deed, got, c.want)
		}
	}
}

func TestNoticeActAdvancesOrInvades(t *testing.T) {
	kept := NoticeAct(DeedFeat, 2, 0, true)
	if !kept.Purse || !kept.Join || !kept.Power || kept.Posse || kept.Seize {
		t.Errorf("a liked feat should advance, not invade: %+v", kept)
	}
	broke := NoticeAct(DeedQuestBroke, 0, 2, true)
	if broke.Purse || !broke.Posse || !broke.Seize || !broke.Bounty {
		t.Errorf("a broken promise should come for you: %+v", broke)
	}
	split := NoticeAct(DeedFeat, 2, 2, true)
	if !split.Purse || !split.Posse || !split.Seize {
		t.Errorf("a split road should do both: %+v", split)
	}
	unseated := NoticeAct(DeedFeat, 1, 2, false)
	if unseated.Seize || !unseated.Posse {
		t.Errorf("unseated jealousy is riders, not a parcel: %+v", unseated)
	}
}

func TestBribeSpectrum(t *testing.T) {
	if BribeTemper(99) != "insane" || BribeTemper(98) != "insane" {
		t.Error("the last two rolls must be unbribable")
	}
	if BribeTemper(0) != "venal" {
		t.Errorf("low roll should be venal, got %s", BribeTemper(0))
	}
	if BribeTemper(55) != "ordinary" {
		t.Errorf("mid roll should be ordinary, got %s", BribeTemper(55))
	}
	if BribeVerdict("insane", "huge", 0) != "attack" || BribeVerdict("insane", "mid", 99) != "attack" {
		t.Error("the unbribable are insulted by any purse")
	}
	seen := map[string]bool{}
	tempers := []string{"venal", "mercenary", "practical", "ordinary", "cautious", "proud", "honour", "scrupulous", "insane"}
	for _, temper := range tempers {
		for _, size := range []string{"mid", "huge"} {
			for salt := 0; salt < 100; salt++ {
				seen[BribeVerdict(temper, size, salt)] = true
			}
		}
	}
	if len(seen) != 9 {
		t.Errorf("want all nine landings, got %d %v", len(seen), seen)
	}
	for _, v := range []string{"join-warm", "join", "join-cold", "lean", "haggle", "refuse", "refuse-cold", "insult", "attack"} {
		if !seen[v] {
			t.Errorf("missing landing %s", v)
		}
	}
	joins := 0
	for salt := 0; salt < 100; salt++ {
		v := BribeVerdict("ordinary", "huge", salt)
		if v == "join" || v == "join-warm" || v == "join-cold" {
			joins++
		}
	}
	if joins < 80 {
		t.Errorf("a huge bribe should usually join, got %d/100", joins)
	}
}

func TestHostBandClimbsTheRiding(t *testing.T) {
	if HostBand(1, 0) != 0 {
		t.Error("cavalier and the footman is the stirrup")
	}
	if HostBand(6, 1) != 1 {
		t.Error("an Ultima company is still a party, even with one captain")
	}
	if HostBand(12, 1) != 2 {
		t.Error("a gaggle without two leaders is a platoon, not a lordship")
	}
	if HostBand(12, 2) != 3 {
		t.Error("a platoon with two leaders is officers")
	}
	if TownSway(6, 1, false) {
		t.Error("a company must not pull towns")
	}
	if TownSway(12, 1, false) {
		t.Error("a platoon without leaders must not pull towns")
	}
	if !TownSway(12, 2, false) {
		t.Error("officers should start pulling towns")
	}
	if !TownSway(1, 0, true) {
		t.Error("a lord already seated still has sway")
	}
	if TownSwayWithLord(1, 0, false, false) {
		t.Error("a stirrup without an oath must not pull towns")
	}
	if !TownSwayWithLord(1, 0, false, true) {
		t.Error("a sworn lord at the stirrup still could not press a town")
	}
}

func TestLordPressAlmostAlwaysJoins(t *testing.T) {
	joins := 0
	other := 0
	for salt := 0; salt < 100; salt++ {
		v := LordPressVerdict(salt)
		if v == "join" || v == "join-warm" || v == "join-cold" {
			joins++
		} else if v != "lean" {
			other++
		}
	}
	if joins < 85 {
		t.Errorf("an established oath at a chapter joined only %d/100", joins)
	}
	if other != 0 {
		t.Error("a sworn lord's press must not refuse, insult, or draw")
	}
	if TownPressVerdict("insane", "huge", 0, true) == "attack" {
		t.Error("an oath still let an insane hall draw")
	}
	if TownPressVerdict("insane", "huge", 0, false) != "attack" {
		t.Error("gold at an insane hall must still draw when no lord stands there")
	}
}

func TestLordPressSeatWeighsAYoungWrit(t *testing.T) {
	demand := PressJoinAt(2, 2, 0, 0, 0, 0)
	lord := LordPressJoinAt(2, 2, 0)
	if lord < demand+40 {
		t.Errorf("a lord at a neutral seat was not a huge Yes (%d vs demand %d)", lord, demand)
	}
	odious := PressJoinAt(0, 2, 0, -1, 0, 1)
	alone := PressJoinAt(0, 2, 0, 0, 0, 0)
	if odious > alone {
		t.Errorf("an odious lord still beat demanding the seat alone (%d vs %d)", odious, alone)
	}
	joins := 0
	other := 0
	for salt := 0; salt < 100; salt++ {
		v := LordPressVerdictAt(salt, 2, 2, 0)
		if v == "join" || v == "join-warm" || v == "join-cold" {
			joins++
		} else if v != "lean" {
			other++
		}
	}
	if joins != lord {
		t.Errorf("a green novice at a seat joined %d/100 — want %d", joins, lord)
	}
	if other != 0 {
		t.Error("a seat must not draw on a young writ; it stalls")
	}
	if PressGreen(1, 0, 8, 0) != 2 {
		t.Error("a first sitting is not a novice writ")
	}
	if PressGreen(3, 0, 24, 0) != 0 {
		t.Error("three parcels should be established")
	}
	if PressScaleOf(false, true, false, false, false, 0) != 2 {
		t.Error("a house town is not a seat on the press table")
	}
}

func TestJestDrawerHolds(t *testing.T) {
	if !JestDrawerHolds() {
		t.Error("the kitchen ordinance does not add up")
	}
}

func TestBeastDrawerHolds(t *testing.T) {
	if !BeastDrawerHolds() {
		t.Error("the second bestiary does not add up")
	}
}

func TestStairDrawerHolds(t *testing.T) {
	if !StairDrawerHolds() {
		t.Error("the long stair omen table does not add up")
	}
	if StairPressure != 2 {
		t.Error("stair pressure should be two")
	}
}

func TestOpeningFortuneIsRingil(t *testing.T) {
	if OpeningFortune(0) != "ringil" {
		t.Error("one in four thousand Ringil is in the grass")
	}
	if OpeningFortune(1) != "marquis" {
		t.Error("one in four thousand a march is already yours")
	}
	if OpeningFortune(2) != "none" || OpeningFortune(3999) != "none" {
		t.Error("the rest of the fortunes are empty")
	}
	ringil, marquis := 0, 0
	for n := 0; n < 4000; n++ {
		switch OpeningFortune(n) {
		case "ringil":
			ringil++
		case "marquis":
			marquis++
		}
	}
	if ringil != 1 || marquis != 1 {
		t.Errorf("want 1 ringil and 1 marquis per four thousand, got %d / %d", ringil, marquis)
	}
}

func TestOpeningCrackIsACrack(t *testing.T) {
	if OpeningCrack(0) != "baron" {
		t.Error("one in a thousand is a writ already filed")
	}
	if OpeningCrack(1) != "platoon" || OpeningCrack(24) != "platoon" {
		t.Error("one in forty a platoon is at the gate")
	}
	if OpeningCrack(25) != "none" || OpeningCrack(999) != "none" {
		t.Error("the rest of the draws are the stirrup")
	}
	barons, platoons := 0, 0
	for n := 0; n < 1000; n++ {
		switch OpeningCrack(n) {
		case "baron":
			barons++
		case "platoon":
			platoons++
		}
	}
	if barons != 1 || platoons != 24 {
		t.Errorf("want 1 baron and 24 platoons per thousand draws, got %d / %d", barons, platoons)
	}
}

func TestWritChanceLeavesBreathingRoom(t *testing.T) {
	if FreshWritChance(false) > 2 || FreshWritChance(true) > 3 {
		t.Errorf("the first ride must be a tiny chance, got trash %d deal %d",
			FreshWritChance(false), FreshWritChance(true))
	}
	if WritChance(0, false) >= 10 {
		t.Errorf("a cavalier's trash should be mostly writless, got %d", WritChance(0, false))
	}
	if WritChance(5, false) < 90 || WritChance(5, false) >= 100 {
		t.Errorf("an almost-Emperor still has a few percent of quiet charges, got %d", WritChance(5, false))
	}
	if WritChance(5, true) < 90 || WritChance(5, true) >= 100 {
		t.Errorf("even dealings leave a few percent unfiled at the throne, got %d", WritChance(5, true))
	}
	if WritChance(0, false) >= WritChance(3, false) || WritChance(3, false) >= WritChance(5, false) {
		t.Error("writ chance must climb with the rung")
	}
}
