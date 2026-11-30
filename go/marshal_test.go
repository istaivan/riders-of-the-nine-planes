package main

import (
	"strings"
	"testing"
)

func called(seed uint32, aim, landedHit, down, foul int32) string {
	n := marshal_pass(seed, aim, landedHit, down, foul)
	b := make([]byte, 0, n)
	for i := int32(0); i < n; i++ {
		b = append(b, marshal_byte(i))
	}
	return string(b)
}

// EVERY OUTCOME IS CALLED. The combinatorial table is the whole reason this
// module is in Go rather than in sixteen nested ternaries, so the test walks
// all of it: four aims x hit/miss x four unhorsings x foul/clean = 128 passes,
// and not one of them may come back silent.
func TestEveryPassIsCalled(t *testing.T) {
	for aim := int32(0); aim < 4; aim++ {
		for _, hit := range []int32{0, 1} {
			for down := int32(0); down < 4; down++ {
				for _, foul := range []int32{0, 1} {
					s := called(99, aim, hit, down, foul)
					if s == "" {
						t.Fatalf("silent pass: aim=%d hit=%d down=%d foul=%d", aim, hit, down, foul)
					}
					if len(s) > 255 {
						t.Fatalf("a call overran the buffer: %d bytes", len(s))
					}
				}
			}
		}
	}
}

// A FOUL IS ALWAYS NAMED. The mode's entire moral content is that you CAN ride
// at the horse and everyone will see you do it. A foul the marshal does not
// call is a rule that does not exist.
func TestAFoulIsAlwaysSaid(t *testing.T) {
	for seed := uint32(0); seed < 40; seed++ {
		for aim := int32(0); aim < 4; aim++ {
			s := called(seed, aim, 1, DownNeither, 1)
			low := strings.ToLower(s)
			if !strings.Contains(low, "foul") && !strings.Contains(low, "marshal") &&
				!strings.Contains(low, "staff") {
				t.Fatalf("a foul went uncalled: %q", s)
			}
		}
	}
}

// AND STRIKING THE HORSE IS NEVER ADMIRED. The four lines for AimHorse must
// not read like praise — this is a table a later hand could edit carelessly.
func TestTheHorseIsNeverAdmired(t *testing.T) {
	bad := []string{"clean", "worth", "sound", "workmanlike", "came to see"}
	for _, line := range landed[AimHorse] {
		low := strings.ToLower(line)
		for _, w := range bad {
			if strings.Contains(low, w) {
				t.Fatalf("the horse-stroke is described admiringly: %q contains %q", line, w)
			}
		}
	}
}

// DETERMINISTIC. The Chronicle writes these down; a replay must match the
// record or the record is fiction.
func TestTheSamePassIsCalledTheSameWay(t *testing.T) {
	a := called(1234, AimHelm, 1, DownThem, 0)
	b := called(1234, AimHelm, 1, DownThem, 0)
	if a != b {
		t.Fatalf("the same pass narrated two ways:\n  %q\n  %q", a, b)
	}
}

// AND NOT ALWAYS THE SAME WAY FOR DIFFERENT PASSES. A mill with one output is
// a constant wearing a hat — and the reason to have the Go vocabulary at all
// is that JS has exactly one line per outcome.
func TestALongCourseDoesNotRepeatItself(t *testing.T) {
	seen := map[string]bool{}
	for seed := uint32(0); seed < 60; seed++ {
		seen[called(seed, AimBody, 1, DownNeither, 0)] = true
	}
	if len(seen) < 3 {
		t.Fatalf("sixty passes produced only %d distinct calls", len(seen))
	}
}

// THE HERALD SAYS HOW MANY ROADS THERE ARE. That single fact is what gives a
// border a character, and it must differ between a highway and a col.
func TestTheHeraldNamesTheBorder(t *testing.T) {
	crossed := func(seed uint32, ways, days int32) string {
		n := marshal_crossing(seed, ways, days)
		b := make([]byte, 0, n)
		for i := int32(0); i < n; i++ {
			b = append(b, marshal_byte(i))
		}
		return string(b)
	}
	one := crossed(5, 1, 2)
	many := crossed(5, 4, 2)
	if one == "" || many == "" {
		t.Fatal("a crossing was announced silently")
	}
	if one == many {
		t.Fatal("a single pass and a four-pass border were announced identically")
	}
	if !strings.Contains(strings.ToLower(one), "one") &&
		!strings.Contains(strings.ToLower(one), "single") &&
		!strings.Contains(strings.ToLower(one), "only") {
		t.Fatalf("a lone pass was not described as one: %q", one)
	}
}

// EVERY AIM HAS A VOCABULARY. A row left empty would narrate as silence.
func TestNoAimIsMute(t *testing.T) {
	for aim := int32(0); aim < 4; aim++ {
		if marshal_lines(aim) < 3 {
			t.Fatalf("aim %d has only %d calls", aim, marshal_lines(aim))
		}
	}
	if marshal_lines(9) != 0 {
		t.Fatal("an aim that does not exist reported a vocabulary")
	}
}
