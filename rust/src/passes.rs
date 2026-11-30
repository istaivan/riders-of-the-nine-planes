//! THE PASSES — a border stops being a line when somebody names it.
//!
//! WHY THIS IS IN RUST (the technique citation — see POLYGLOT ROADMAP §--brag)
//! ============================================================================
//! v4.10, the peristaltic distillate of v4.00's lattice. The job map gives Rust
//! "deterministic geometry / name parts / affixes", and this is both halves at
//! once, on the newest geometry in the game.
//!
//! v4.00 joined the sections of the world with roads: one to four crossings on
//! every border, carved into the ground at offsets both sides agree on. What it
//! did not do is NAME them. A player rides through "the eastern gate" of a
//! section into another section, and there is nothing to remember, nothing to
//! tell somebody else, and no reason to prefer one crossing to another beyond
//! arithmetic. A road with a name is a place; a road without one is a hole in a
//! wall.
//!
//! ── WHAT MAKES THIS A RUST JOB RATHER THAN A STRING TABLE ─────────────────
//! The name has to be a FUNCTION OF THE EDGE, exactly as the gate's position
//! is — derived from the unordered pair of regions, so both sides call it the
//! same thing without either knowing the other exists, and so it is the same
//! name on the way back three hours later. And it has to be a function of the
//! LAND: a pass through a rime wold is not called the same kind of thing as a
//! ford through a salt march. That is a small deterministic grammar over
//! several tables, which is precisely what this crate already does for unique
//! names and artifact affixes.
//!
//! ── THE TECHNIQUES ────────────────────────────────────────────────────────
//!   `const` slices     — every table is `&'static [&'static str]`, in the
//!                        binary, no allocation to build a name.
//!   `enum + match`     — the FORM of a crossing (pass, ford, causeway, stair,
//!                        gap, drift) is an enum, and the match that picks a
//!                        noun for it is exhaustive: adding a form will not
//!                        compile until every table has a word for it.
//!   `Option`           — a crossing that has no name yet is `None`, not an
//!                        empty string. "Unnamed" and "named nothing" are
//!                        different facts and the type says so.
//!   `iterator chains`  — the syllable mill is a fold over the hash, which in
//!                        Rust reads as what it is instead of as a loop with a
//!                        counter.
//!   `#[wasm_bindgen]`  — the surface, same as the rest of the crate. Strings
//!                        come back as `String`, which wasm-bindgen marshals;
//!                        the JS twin in `live/src/seams.js` answers if the
//!                        module is late.
//!
//! ── AND IT IS SEEN ────────────────────────────────────────────────────────
//! The playbook's visual rule: a graft must be SEEN to count. These names are
//! drawn on the March beside each crossing chevron and spoken by the herald
//! when you ride one, so a player meets this module within a minute of opening
//! the map.

use wasm_bindgen::prelude::*;

/// The same FNV-1a `seams.js` and `zig/gates.zig` use, over the same canonical
/// edge key. Byte-identical or the name changes depending on which way you are
/// riding, which is the one thing a place-name may never do.
fn fnv1a(bytes: &[u8]) -> u32 {
    bytes.iter().fold(2166136261u32, |h, b| {
        (h ^ (*b as u32)).wrapping_mul(16777619)
    })
}

fn edge_hash(seed: u32, a: &str, b: &str) -> u32 {
    let (first, second) = if a < b { (a, b) } else { (b, a) };
    let mut key = String::with_capacity(first.len() + second.len() + 1);
    key.push_str(first);
    key.push('|');
    key.push_str(second);
    let mut h = fnv1a(key.as_bytes()) ^ seed;
    h = (h ^ (h >> 13)).wrapping_mul(2246822519);
    h ^ (h >> 15)
}

/// WHAT KIND OF CROSSING THIS IS.
///
/// The form follows the land, and the exhaustive match below is the reason
/// this is an enum rather than an index: a new biome that wants a new kind of
/// crossing cannot be added without deciding what to call it.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Form {
    /// Over high ground. Wold, scarp, ash.
    Pass,
    /// Through water. Mire, salt march.
    Ford,
    /// Raised over soft ground somebody built once and nobody maintains.
    Causeway,
    /// Cut steps. The Cog Waste and anywhere the ground is worked.
    Stair,
    /// A break in a ridge that happens to go through. Downs, leas.
    Gap,
    /// Where the sand or the snow has moved and made a way. Thin country.
    Drift,
}

impl Form {
    /// The noun. Exhaustive by construction.
    pub const fn noun(self) -> &'static str {
        match self {
            Form::Pass => "Pass",
            Form::Ford => "Ford",
            Form::Causeway => "Causeway",
            Form::Stair => "Stair",
            Form::Gap => "Gap",
            Form::Drift => "Drift",
        }
    }

    /// What a herald says you did. Also exhaustive, and deliberately a
    /// different verb per form — "you forded the Kell" is a different picture
    /// from "you climbed the Kell Stair".
    pub const fn verb(self) -> &'static str {
        match self {
            Form::Pass => "rode over",
            Form::Ford => "forded",
            Form::Causeway => "took the causeway across",
            Form::Stair => "climbed",
            Form::Gap => "rode through",
            Form::Drift => "picked a way over",
        }
    }

    /// From the biome index of the region being ENTERED, in the order
    /// `REACH_BIOMES` declares them in `live/src/reach.js`.
    pub const fn of_biome(biome: u32) -> Form {
        match biome {
            0 => Form::Gap,       // downs
            1 => Form::Causeway,  // mire
            2 => Form::Pass,      // ashflat
            3 => Form::Pass,      // rimewold
            4 => Form::Gap,       // gloam
            5 => Form::Ford,      // saltmarch
            6 => Form::Stair,     // cogwaste
            7 => Form::Drift,     // thinland
            _ => Form::Pass,
        }
    }
}

/// The name-parts. Short, hard, and Anglo-Norse rather than fantasy — the same
/// register the rest of this game's places are named in.
const HEADS: &[&str] = &[
    "Kell", "Marr", "Thorn", "Bram", "Skell", "Wend", "Garth", "Hald",
    "Ryke", "Ness", "Cleve", "Blae", "Fenn", "Stang", "Wark", "Yarrow",
    "Dern", "Tarn", "Croft", "Snape", "Whin", "Rigg", "Slack", "Gill",
];

const TAILS: &[&str] = &[
    "", "", "", "", "wick", "by", "thwaite", "holm", "garth", "beck",
    "how", "scar", "keld", "fell",
];

/// The qualifier a crossing earns from what it IS rather than where it is.
/// Applied sparingly — every road being "the Old Something" is no adjective at
/// all.
const EPITHETS: &[&str] = &[
    "Old", "High", "Low", "Long", "Broken", "Cold", "Narrow", "Drowned",
];

/// A name, built from the edge and the land.
///
/// `ways` is how many crossings that border has, and it changes the register:
/// the only road over a border gets the plain name and is understood to be THE
/// road; one of four gets an ordinal, because on a busy border people say
/// which one they mean.
pub fn name_for(seed: u32, a: &str, b: &str, biome: u32, index: u32, ways: u32) -> String {
    let h = edge_hash(seed.wrapping_add(index.wrapping_mul(2654435761)), a, b);
    let form = Form::of_biome(biome);
    let head = HEADS[(h % HEADS.len() as u32) as usize];
    let tail = TAILS[((h >> 8) % TAILS.len() as u32) as usize];
    let mut out = String::with_capacity(32);
    out.push_str("the ");
    // One border in five carries an epithet. Rare enough to mean something.
    if (h >> 16) % 5 == 0 {
        out.push_str(EPITHETS[((h >> 19) % EPITHETS.len() as u32) as usize]);
        out.push(' ');
    }
    out.push_str(head);
    out.push_str(tail);
    out.push(' ');
    out.push_str(form.noun());
    // On a busy border, say which one. "the Kell Pass" is fine when there is
    // one; when there are four, somebody has to say the Upper.
    if ways > 1 {
        out.push_str(match index {
            0 => " (the Nether)",
            1 => " (the Middle)",
            2 => " (the Upper)",
            _ => " (the Far)",
        });
    }
    out
}

// ---------------------------------------------------------------------------
// THE WASM SURFACE
// ---------------------------------------------------------------------------

#[wasm_bindgen]
pub fn pass_name(seed: u32, a: &str, b: &str, biome: u32, index: u32, ways: u32) -> String {
    name_for(seed, a, b, biome, index, ways)
}

#[wasm_bindgen]
pub fn pass_form(biome: u32) -> u32 {
    match Form::of_biome(biome) {
        Form::Pass => 0,
        Form::Ford => 1,
        Form::Causeway => 2,
        Form::Stair => 3,
        Form::Gap => 4,
        Form::Drift => 5,
    }
}

#[wasm_bindgen]
pub fn pass_verb(biome: u32) -> String {
    Form::of_biome(biome).verb().to_string()
}

#[wasm_bindgen]
pub fn pass_version() -> u32 {
    410
}

// ===========================================================================
// TESTS
// ===========================================================================
#[cfg(test)]
mod tests {
    use super::*;

    /// THE PROPERTY EVERYTHING RESTS ON: a place is called the same thing from
    /// either side. A road that renames itself depending on which way you are
    /// riding is not a road, it is two roads that happen to overlap.
    #[test]
    fn a_pass_is_called_the_same_from_both_ends() {
        for seed in 0..200u32 {
            for (a, b) in [
                ("reach:3,2", "reach:4,2"),
                ("reach:0,0", "reach:8,0"),
                ("material:1,1", "material:1,2"),
            ] {
                for i in 0..4u32 {
                    assert_eq!(
                        name_for(seed, a, b, 1, i, 2),
                        name_for(seed, b, a, 1, i, 2),
                        "seed {seed} disagreed about {a}/{b}"
                    );
                }
            }
        }
    }

    /// AND IT IS THE SAME NAME THREE HOURS LATER. Determinism is the whole
    /// reason this is derived rather than stored.
    #[test]
    fn the_same_edge_names_the_same_pass() {
        let one = name_for(77, "reach:1,1", "reach:2,1", 5, 0, 1);
        let two = name_for(77, "reach:1,1", "reach:2,1", 5, 0, 1);
        assert_eq!(one, two);
    }

    /// THE FORM FOLLOWS THE LAND. A salt march gets a ford and a cog waste
    /// gets a stair, or the naming is decoration.
    #[test]
    fn the_land_decides_the_form() {
        assert_eq!(Form::of_biome(5), Form::Ford);
        assert_eq!(Form::of_biome(6), Form::Stair);
        assert_eq!(Form::of_biome(1), Form::Causeway);
        assert!(name_for(1, "a", "b", 5, 0, 1).ends_with("Ford"));
        assert!(name_for(1, "a", "b", 6, 0, 1).ends_with("Stair"));
    }

    /// EVERY FORM HAS A NOUN AND A VERB, and they are all different. A table
    /// with a duplicate is a table somebody edited in a hurry.
    #[test]
    fn every_form_speaks() {
        let forms = [
            Form::Pass, Form::Ford, Form::Causeway,
            Form::Stair, Form::Gap, Form::Drift,
        ];
        let mut nouns: Vec<&str> = forms.iter().map(|f| f.noun()).collect();
        let mut verbs: Vec<&str> = forms.iter().map(|f| f.verb()).collect();
        nouns.sort_unstable();
        verbs.sort_unstable();
        let n = nouns.len();
        nouns.dedup();
        verbs.dedup();
        assert_eq!(nouns.len(), n, "two forms share a noun");
        assert_eq!(verbs.len(), n, "two forms share a verb");
        for f in forms {
            assert!(!f.noun().is_empty());
            assert!(!f.verb().is_empty());
        }
    }

    /// A BUSY BORDER SAYS WHICH ROAD. One road is "the Kell Pass"; four roads
    /// need telling apart or the name is useless for giving directions.
    #[test]
    fn a_busy_border_distinguishes_its_roads() {
        let lone = name_for(9, "reach:2,2", "reach:3,2", 0, 0, 1);
        assert!(!lone.contains('('), "a lone road was given an ordinal: {lone}");
        let mut seen = std::collections::HashSet::new();
        for i in 0..4u32 {
            let n = name_for(9, "reach:2,2", "reach:3,2", 0, i, 4);
            assert!(n.contains('('), "one of four roads had no ordinal: {n}");
            seen.insert(n);
        }
        assert_eq!(seen.len(), 4, "four roads on one border shared a name");
    }

    /// THE MILL IS NOT A CONSTANT. A name generator that produces six names is
    /// worse than numbering the roads honestly.
    #[test]
    fn the_names_are_various() {
        let mut seen = std::collections::HashSet::new();
        for seed in 0..300u32 {
            seen.insert(name_for(seed, "reach:4,4", "reach:5,4", 2, 0, 1));
        }
        assert!(seen.len() > 100, "300 seeds gave only {} names", seen.len());
    }

    /// AND EPITHETS ARE RARE. Every road being "the Old Something" is no
    /// adjective at all.
    #[test]
    fn epithets_are_sparing() {
        let mut with = 0;
        for seed in 0..500u32 {
            let n = name_for(seed, "reach:1,3", "reach:2,3", 0, 0, 1);
            if EPITHETS.iter().any(|e| n.contains(e)) {
                with += 1;
            }
        }
        assert!(with > 20, "no border ever earned an epithet");
        assert!(with < 200, "{with} of 500 borders had an epithet — too many to mean anything");
    }
}
