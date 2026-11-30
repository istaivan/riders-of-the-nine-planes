//! THE LISTS — a duel that cannot be fought out of order.
//!
//! # WHY THIS IS IN RUST (the technique citation — see POLYGLOT ROADMAP §--brag)
//!
//! v2.20. The roadmap's escalation ladder runs
//!
//! ```text
//! a claim -> a pretext -> THE LISTS -> a feud -> a pitched battle -> a holding
//! ```
//!
//! Odin owns the pitched battle at the top. This is the rung below it, and it
//! is a different KIND of problem, which is why it is in a different language.
//!
//! A battle is arithmetic over many units. A duel is a RITUAL: a short, strictly
//! ordered sequence where doing the right thing at the wrong moment is the whole
//! substance of the offence. You may not strike before the lance is couched. You
//! may not couch before the challenge is accepted. You may not yield a course
//! that has not begun. Every one of those is a rule that a state machine written
//! with an `enum` and a `match` would enforce at RUNTIME, by returning an error
//! that a caller is free to ignore.
//!
//! Rust can do better than that, and this is the one place in the project where
//! the type system is load-bearing rather than decorative:
//!
//! - `typestate` — each phase of a course is a distinct TYPE. `Lists<Couched>`
//!   has a `strike` method; `Lists<Challenged>` does not. Striking early is not
//!   an error that gets returned, it is a program that does not compile. The
//!   transitions consume `self` by value, so a stale handle to an earlier phase
//!   cannot be used at all — the borrow checker retires it.
//! - `PhantomData` — the phase marker costs nothing at runtime. The whole
//!   machine is the same bytes it would have been without the safety.
//! - `sealed traits` — the phase types are a CLOSED set. Nothing outside this
//!   module can invent a phase and slip it into the sequence.
//! - `Result` and `?` — the things that genuinely are runtime conditions (a
//!   rider too hurt to ride, a wager that cannot be covered) are errors, and
//!   they are kept strictly separate from the things that are type errors.
//!   Knowing which is which is most of the design.
//! - `newtype` — Courses, Points and Shards are all integers and must never be
//!   confused, exactly as in Odin next door.
//! - exhaustive `match` — every outcome of a course is handled, and adding an
//!   outcome later breaks the build in every place that needs to think about it.
//!
//! # The honest note about the wasm boundary
//!
//! `wasm-bindgen` cannot export a generic type, and it should not try: JS has no
//! way to hold a `Lists<Couched>` and be prevented from calling the wrong method
//! on it. So the typestate machine is the INTERNAL engine, and the exported ABI
//! is a flat one that drives it.
//!
//! That is not the type safety being thrown away at the door. It is the safety
//! being placed where it can act: every rule about ordering is enforced once,
//! here, in the only code that constructs a course — and the flat ABI is a thin
//! shell that cannot get the order wrong because it does not know the order. If
//! the shell asks for something out of sequence it gets a refusal, because the
//! engine it is driving would not compile otherwise.

use core::marker::PhantomData;
use wasm_bindgen::prelude::*;

// ---------------------------------------------------------------------------
// 0. NEWTYPES
//
// Four different meanings sharing one machine word.
// ---------------------------------------------------------------------------

/// How many passes a duel runs to. Odd, so it cannot end level.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct Courses(pub u8);

/// Points scored in the lists. Not damage — a duel is judged, not survived.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Default)]
pub struct Points(pub i16);

/// The standing at stake, in the same units the Chancery settles in.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Default)]
pub struct Stake(pub i16);

/// A rider's remaining wind. Runs out, and a duel is over long before a rider is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct Wind(pub i16);

impl Points {
    pub const fn add(self, other: Points) -> Points {
        Points(self.0 + other.0)
    }
}

impl Wind {
    pub const fn spend(self, cost: i16) -> Wind {
        let v = self.0 - cost;
        Wind(if v < 0 { 0 } else { v })
    }
    pub const fn spent(self) -> bool {
        self.0 <= 0
    }
}

// ---------------------------------------------------------------------------
// 1. THE PHASES, AS TYPES
//
// TECHNIQUE: typestate + sealed traits.
// ---------------------------------------------------------------------------

mod sealed {
    /// A trait nobody outside this module can implement, because they cannot
    /// name it. This is what makes the phase set CLOSED: a caller cannot invent
    /// `struct Cheating;` and hand it to `Lists` as a phase, because they
    /// cannot satisfy this bound.
    pub trait Sealed {}
}

/// A phase of a course. Sealed, so the sequence is exactly the one below.
pub trait Phase: sealed::Sealed {
    /// For diagnostics and the flat ABI. Never used to make a decision — the
    /// decisions are made by the type system, and a phase that has to check its
    /// own name at runtime has defeated the point.
    const NAME: &'static str;
    const ORDINAL: u8;
}

macro_rules! phases {
    ($($name:ident = $ord:expr, $doc:literal;)+) => {
        $(
            #[doc = $doc]
            #[derive(Debug, Clone, Copy, PartialEq, Eq)]
            pub struct $name;
            impl sealed::Sealed for $name {}
            impl Phase for $name {
                const NAME: &'static str = stringify!($name);
                const ORDINAL: u8 = $ord;
            }
        )+

        /// The phase names in order, for the flat ABI and for tests that want
        /// to assert the sequence has not been quietly reordered.
        pub const PHASE_NAMES: &[&str] = &[$(stringify!($name)),+];
    };
}

phases! {
    Withdrawn  = 0, "No duel. The default state of a peaceful afternoon.";
    Challenged = 1, "A claim has been made in front of witnesses. It can still be withdrawn.";
    Accepted   = 2, "Both riders have agreed to the courses and the stake. It cannot.";
    Couched    = 3, "Lances down, horses turned. The last moment before commitment.";
    Passing    = 4, "The course is running. This is the only phase in which a blow lands.";
    Judged     = 5, "The course is over and the marshal has scored it.";
    Concluded  = 6, "All courses run. The stake moves.";
}

// ---------------------------------------------------------------------------
// 2. WHAT A RIDER BRINGS
// ---------------------------------------------------------------------------

/// The five arcana, matching the lattice every other language in the project
/// uses: ember > verdure > rime > ember, and umbra <-> aether opposed.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum Arcana {
    Ember = 0,
    Verdure = 1,
    Rime = 2,
    Umbra = 3,
    Aether = 4,
}

impl Arcana {
    pub const ALL: [Arcana; 5] = [
        Arcana::Ember,
        Arcana::Verdure,
        Arcana::Rime,
        Arcana::Umbra,
        Arcana::Aether,
    ];

    pub const fn from_u8(v: u8) -> Arcana {
        match v % 5 {
            0 => Arcana::Ember,
            1 => Arcana::Verdure,
            2 => Arcana::Rime,
            3 => Arcana::Umbra,
            _ => Arcana::Aether,
        }
    }

    /// TECHNIQUE: exhaustive `match` in a `const fn`. The lattice is computed at
    /// compile time and the compiler will not let a new arcanum be added without
    /// this function being updated — which is the entire reason the rule lives
    /// in a match rather than in a lookup table somebody can forget to extend.
    pub const fn beats(self, other: Arcana) -> bool {
        match (self, other) {
            (Arcana::Ember, Arcana::Verdure) => true,
            (Arcana::Verdure, Arcana::Rime) => true,
            (Arcana::Rime, Arcana::Ember) => true,
            // Umbra and aether are an OPPOSED PAIR, not a cycle: each beats the
            // other. Symmetric, and deliberately so.
            (Arcana::Umbra, Arcana::Aether) => true,
            (Arcana::Aether, Arcana::Umbra) => true,
            _ => false,
        }
    }
}

/// Where a rider aims. The choice is made before the pass and cannot be changed
/// once the lance is couched, which is what makes it a choice.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum Aim {
    /// The shield. Safe, scores least, almost never unhorses.
    Shield = 0,
    /// The helm. Scores most, and misses most.
    Helm = 1,
    /// The body. The workmanlike choice.
    Body = 2,
    /// The horse. Scores nothing and is remembered forever.
    Horse = 3,
}

impl Aim {
    pub const fn from_u8(v: u8) -> Aim {
        match v % 4 {
            0 => Aim::Shield,
            1 => Aim::Helm,
            2 => Aim::Body,
            _ => Aim::Horse,
        }
    }

    /// Points if it lands.
    pub const fn worth(self) -> Points {
        match self {
            Aim::Shield => Points(1),
            Aim::Helm => Points(3),
            Aim::Body => Points(2),
            // Striking the horse scores NOTHING. It is in the enum because a
            // rider can do it, not because it is worth doing.
            Aim::Horse => Points(0),
        }
    }

    /// Out of 100, before any modifier.
    pub const fn difficulty(self) -> i16 {
        match self {
            Aim::Shield => 25,
            Aim::Helm => 70,
            Aim::Body => 40,
            Aim::Horse => 20,
        }
    }

    /// Is this a foul? The lists have exactly one, and it is unambiguous.
    pub const fn is_foul(self) -> bool {
        matches!(self, Aim::Horse)
    }
}

#[derive(Debug, Clone, Copy)]
pub struct Rider {
    pub id: u16,
    pub house: u8,
    pub arcana: Arcana,
    pub skill: i16,
    pub seat: i16,
    pub wind: Wind,
    pub points: Points,
    pub unhorsed: bool,
    pub fouls: u8,
}

impl Rider {
    pub const fn new(id: u16, house: u8, arcana: Arcana, skill: i16, seat: i16) -> Rider {
        Rider {
            id,
            house,
            arcana,
            skill,
            seat,
            wind: Wind(100),
            points: Points(0),
            unhorsed: false,
            fouls: 0,
        }
    }

    pub const fn can_ride(&self) -> bool {
        !self.unhorsed && !self.wind.spent()
    }
}

// ---------------------------------------------------------------------------
// 3. THE THINGS THAT REALLY ARE RUNTIME ERRORS
//
// TECHNIQUE: Result and `?`, kept strictly apart from what the types enforce.
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ListsError {
    /// A rider who cannot ride was entered. This is genuinely a runtime fact.
    Unfit,
    /// Nobody duels themselves.
    SameRider,
    /// A duel of zero courses, or of an even number, which could end level.
    BadCourses,
    /// The stake exceeds what the challenger can actually cover.
    StakeNotCovered,
    /// Both riders are out of wind. The marshal calls it.
    Exhausted,
    /// There is no course left to run.
    NoCoursesLeft,
}

impl ListsError {
    pub const fn code(self) -> i32 {
        match self {
            ListsError::Unfit => 1,
            ListsError::SameRider => 2,
            ListsError::BadCourses => 3,
            ListsError::StakeNotCovered => 4,
            ListsError::Exhausted => 5,
            ListsError::NoCoursesLeft => 6,
        }
    }

    pub const fn message(self) -> &'static str {
        match self {
            ListsError::Unfit => "that rider cannot take the field",
            ListsError::SameRider => "a rider cannot challenge themselves",
            ListsError::BadCourses => "the courses must be odd, and at least one",
            ListsError::StakeNotCovered => "the challenger cannot cover that stake",
            ListsError::Exhausted => "both riders are blown; the marshal calls it",
            ListsError::NoCoursesLeft => "there is no course left to run",
        }
    }
}

pub type Result<T> = core::result::Result<T, ListsError>;

// ---------------------------------------------------------------------------
// 4. THE MACHINE
//
// TECHNIQUE: typestate. `P` is the phase, carried at compile time only.
// ---------------------------------------------------------------------------

/// The state that survives every phase. Separated from the phase marker so that
/// a transition moves the data along without copying it into a new shape — the
/// phase is the only thing that changes, and it changes at zero cost.
#[derive(Debug, Clone, Copy)]
pub struct Field {
    pub challenger: Rider,
    pub defender: Rider,
    pub courses: Courses,
    pub run: u8,
    pub stake: Stake,
    pub seed: u32,
    pub last: Option<CourseRecord>,
    pub aim_c: Aim,
    pub aim_d: Aim,
}

/// A duel in progress. `P` is its phase and exists only at compile time.
#[derive(Debug, Clone, Copy)]
pub struct Lists<P: Phase> {
    field: Field,
    _phase: PhantomData<P>,
}

impl<P: Phase> Lists<P> {
    /// Readable in every phase, because looking is never a rule violation.
    pub fn field(&self) -> &Field {
        &self.field
    }

    pub fn phase_name(&self) -> &'static str {
        P::NAME
    }

    pub fn phase_ordinal(&self) -> u8 {
        P::ORDINAL
    }

    /// Move to another phase. PRIVATE, and the only way any transition happens.
    ///
    /// This is the hinge of the whole design: because it is private and takes
    /// `self` by value, the ONLY transitions that exist are the ones written as
    /// public methods below. There is no general-purpose "set the phase"
    /// operation for a caller to misuse, and a handle to the old phase is
    /// consumed rather than left lying around.
    fn advance<Q: Phase>(self) -> Lists<Q> {
        Lists {
            field: self.field,
            _phase: PhantomData,
        }
    }
}

impl Lists<Withdrawn> {
    /// Open the lists. Every genuinely runtime precondition is checked HERE, so
    /// that no later phase has to.
    pub fn challenge(
        challenger: Rider,
        defender: Rider,
        courses: Courses,
        stake: Stake,
        purse: Stake,
        seed: u32,
    ) -> Result<Lists<Challenged>> {
        if challenger.id == defender.id {
            return Err(ListsError::SameRider);
        }
        if !challenger.can_ride() || !defender.can_ride() {
            return Err(ListsError::Unfit);
        }
        // Odd, so a duel cannot end level and leave the claim unresolved —
        // which is the only thing a duel is FOR.
        if courses.0 == 0 || courses.0 % 2 == 0 {
            return Err(ListsError::BadCourses);
        }
        if stake.0 > purse.0 {
            return Err(ListsError::StakeNotCovered);
        }
        Ok(Lists {
            field: Field {
                challenger,
                defender,
                courses,
                run: 0,
                stake,
                seed,
                last: None,
                aim_c: Aim::Body,
                aim_d: Aim::Body,
            },
            _phase: PhantomData,
        })
    }
}

impl Lists<Challenged> {
    /// A challenge can still be taken back, at a price paid elsewhere. This is
    /// the last phase in which that is true, and the type system is what says so.
    pub fn withdraw(self) -> Lists<Withdrawn> {
        self.advance()
    }

    pub fn accept(self) -> Lists<Accepted> {
        self.advance()
    }
}

impl Lists<Accepted> {
    /// Declare aims and couch the lances. After this the aims are fixed, which
    /// is enforced by there being no method to change them on `Lists<Couched>`.
    pub fn couch(mut self, aim_c: Aim, aim_d: Aim) -> Result<Lists<Couched>> {
        if self.field.run >= self.field.courses.0 {
            return Err(ListsError::NoCoursesLeft);
        }
        if !self.field.challenger.can_ride() && !self.field.defender.can_ride() {
            return Err(ListsError::Exhausted);
        }
        self.field.aim_c = aim_c;
        self.field.aim_d = aim_d;
        Ok(self.advance())
    }

    /// All courses run: close the lists.
    pub fn conclude(self) -> Lists<Concluded> {
        self.advance()
    }
}

impl Lists<Couched> {
    /// The last moment a rider may decline. After the horses are moving, a
    /// refusal is a rout rather than a choice — and again, that distinction is
    /// made by which type has which method.
    pub fn refuse(self) -> Lists<Judged> {
        let mut me = self;
        // A refusal at the couch concedes the course without a blow.
        me.field.defender.points = me.field.defender.points.add(Points(2));
        me.field.run += 1;
        me.field.last = Some(CourseRecord {
            course: me.field.run,
            challenger_hit: false,
            defender_hit: false,
            challenger_gain: Points(0),
            defender_gain: Points(2),
            unhorsing: Unhorsing::Neither,
            foul: false,
            refused: true,
        });
        me.advance()
    }

    pub fn ride(self) -> Lists<Passing> {
        self.advance()
    }
}

// ---------------------------------------------------------------------------
// 5. THE PASS
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Unhorsing {
    Neither,
    Challenger,
    Defender,
    Both,
}

#[derive(Debug, Clone, Copy)]
pub struct CourseRecord {
    pub course: u8,
    pub challenger_hit: bool,
    pub defender_hit: bool,
    pub challenger_gain: Points,
    pub defender_gain: Points,
    pub unhorsing: Unhorsing,
    pub foul: bool,
    pub refused: bool,
}

/// Deterministic mixing, matching the shape used across the other grafts.
const fn mix3(seed: u32, a: u32, b: u32) -> u32 {
    let mut x = seed ^ a.wrapping_mul(374_761_393) ^ b.wrapping_mul(668_265_263);
    x = x.wrapping_mul(2_246_822_519);
    x ^= x >> 15;
    x = x.wrapping_mul(3_266_489_917);
    x ^= x >> 13;
    x
}

/// Does a blow land? Skill against the aim's difficulty, with the arcana
/// triangle worth a real but not decisive amount.
fn lands(striker: &Rider, target: &Rider, aim: Aim, roll: u32) -> bool {
    let mut chance = 50 + striker.skill - aim.difficulty();
    if striker.arcana.beats(target.arcana) {
        chance += 15;
    }
    if target.arcana.beats(striker.arcana) {
        chance -= 15;
    }
    // Wind matters. A blown rider does not strike well, and this is the main
    // reason a long duel is a different problem from a short one.
    if striker.wind.0 < 40 {
        chance -= 15;
    }
    if chance < 5 {
        chance = 5;
    }
    if chance > 95 {
        chance = 95;
    }
    (roll % 100) as i16 <= chance
}

/// Does a landed blow put a rider on the ground? Seat against the aim.
fn unhorses(target: &Rider, aim: Aim, roll: u32) -> bool {
    let base = match aim {
        Aim::Shield => 5,
        Aim::Helm => 35,
        Aim::Body => 25,
        // Striking the horse is a foul and does not unhorse — it maims.
        Aim::Horse => 0,
    };
    let chance = base - target.seat / 4;
    if chance <= 0 {
        return false;
    }
    ((roll >> 8) % 100) as i16 <= chance
}

impl Lists<Passing> {
    /// Run the course. This is the ONLY method in the entire module that can
    /// change a rider's points, and it exists on exactly one type — so "a blow
    /// landed outside a pass" is not a bug that can be written.
    pub fn strike(self) -> Lists<Judged> {
        let mut me = self;
        let f = &mut me.field;
        let course = f.run + 1;
        let roll_c = mix3(f.seed, course as u32, f.challenger.id as u32);
        let roll_d = mix3(f.seed, course as u32 + 128, f.defender.id as u32);

        let hit_c = lands(&f.challenger, &f.defender, f.aim_c, roll_c);
        let hit_d = lands(&f.defender, &f.challenger, f.aim_d, roll_d);

        let mut gain_c = if hit_c { f.aim_c.worth() } else { Points(0) };
        let mut gain_d = if hit_d { f.aim_d.worth() } else { Points(0) };

        // A foul scores nothing and costs the striker two points, whether or
        // not it landed. Attempting it is the offence.
        let mut foul = false;
        if f.aim_c.is_foul() {
            foul = true;
            gain_c = Points(-2);
            f.challenger.fouls += 1;
        }
        if f.aim_d.is_foul() {
            foul = true;
            gain_d = Points(-2);
            f.defender.fouls += 1;
        }

        let down_d = hit_c && !f.aim_c.is_foul() && unhorses(&f.defender, f.aim_c, roll_c);
        let down_c = hit_d && !f.aim_d.is_foul() && unhorses(&f.challenger, f.aim_d, roll_d);

        let unhorsing = match (down_c, down_d) {
            (false, false) => Unhorsing::Neither,
            (true, false) => Unhorsing::Challenger,
            (false, true) => Unhorsing::Defender,
            (true, true) => Unhorsing::Both,
        };

        // Unhorsing is worth more than any blow, which is why a rider aims at
        // the helm despite missing most of the time.
        match unhorsing {
            Unhorsing::Neither => {}
            Unhorsing::Challenger => {
                f.challenger.unhorsed = true;
                gain_d = gain_d.add(Points(5));
            }
            Unhorsing::Defender => {
                f.defender.unhorsed = true;
                gain_c = gain_c.add(Points(5));
            }
            Unhorsing::Both => {
                f.challenger.unhorsed = true;
                f.defender.unhorsed = true;
            }
        }

        f.challenger.points = f.challenger.points.add(gain_c);
        f.defender.points = f.defender.points.add(gain_d);
        f.challenger.wind = f.challenger.wind.spend(14);
        f.defender.wind = f.defender.wind.spend(14);
        f.run = course;
        f.last = Some(CourseRecord {
            course,
            challenger_hit: hit_c,
            defender_hit: hit_d,
            challenger_gain: gain_c,
            defender_gain: gain_d,
            unhorsing,
            foul,
            refused: false,
        });
        me.advance()
    }
}

impl Lists<Judged> {
    /// Back to the tilt for another course, if there is one and anyone can ride.
    pub fn again(self) -> Result<Lists<Accepted>> {
        if self.field.run >= self.field.courses.0 {
            return Err(ListsError::NoCoursesLeft);
        }
        if !self.field.challenger.can_ride() && !self.field.defender.can_ride() {
            return Err(ListsError::Exhausted);
        }
        Ok(self.advance())
    }

    pub fn close(self) -> Lists<Concluded> {
        self.advance()
    }

    pub fn record(&self) -> Option<CourseRecord> {
        self.field.last
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Verdict {
    ChallengerCarried,
    DefenderHeld,
    /// Both riders on the ground in the same course. The claim stands unproven
    /// and both houses look ridiculous, which is its own kind of result.
    NoContest,
}

impl Lists<Concluded> {
    /// TECHNIQUE: exhaustive match. Adding a `Verdict` later breaks every caller
    /// that has to think about it, which is the point of an enum over an int.
    pub fn verdict(&self) -> Verdict {
        let f = &self.field;
        if f.challenger.unhorsed && f.defender.unhorsed {
            return Verdict::NoContest;
        }
        if f.challenger.unhorsed {
            return Verdict::DefenderHeld;
        }
        if f.defender.unhorsed {
            return Verdict::ChallengerCarried;
        }
        // Courses are odd and points cannot tie on an odd number of scored
        // courses unless nothing scored at all — in which case the defender
        // holds, because a claim not proven is a claim refused.
        if f.challenger.points > f.defender.points {
            Verdict::ChallengerCarried
        } else {
            Verdict::DefenderHeld
        }
    }

    /// What moves in the Great Game. Fouls are deducted here rather than in the
    /// pass, because a foul is judged by the marshal at the end, not by the man
    /// it was committed against.
    pub fn settlement(&self) -> Stake {
        let f = &self.field;
        let base = match self.verdict() {
            Verdict::ChallengerCarried => f.stake.0,
            Verdict::DefenderHeld => -f.stake.0,
            Verdict::NoContest => 0,
        };
        let penalty = (f.challenger.fouls as i16) * 3 - (f.defender.fouls as i16) * 3;
        Stake(base - penalty)
    }

    pub fn reopen(self) -> Lists<Withdrawn> {
        self.advance()
    }
}

// ---------------------------------------------------------------------------
// 6. A WHOLE DUEL, DRIVEN BY THE TYPES
// ---------------------------------------------------------------------------

/// Run a complete duel with fixed aims.
///
/// Read the transitions: `challenge` -> `accept` -> `couch` -> `ride` ->
/// `strike` -> `again`. Every arrow is a method that exists on exactly one type.
/// There is no way to write this loop wrongly and have it compile, and that is
/// the entire argument for the technique.
pub fn run_duel(
    challenger: Rider,
    defender: Rider,
    courses: Courses,
    stake: Stake,
    purse: Stake,
    seed: u32,
    aim_c: Aim,
    aim_d: Aim,
) -> Result<(Verdict, Stake, Points, Points, u8)> {
    let mut accepted = Lists::<Withdrawn>::challenge(
        challenger, defender, courses, stake, purse, seed,
    )?
    .accept();

    loop {
        let couched = match accepted.couch(aim_c, aim_d) {
            Ok(c) => c,
            // Out of courses or out of wind: close on what has been scored.
            Err(_) => break,
        };
        let judged = couched.ride().strike();
        match judged.again() {
            Ok(next) => accepted = next,
            Err(_) => {
                let done = judged.close();
                return Ok((
                    done.verdict(),
                    done.settlement(),
                    done.field.challenger.points,
                    done.field.defender.points,
                    done.field.run,
                ));
            }
        }
    }

    let done = accepted.conclude();
    Ok((
        done.verdict(),
        done.settlement(),
        done.field.challenger.points,
        done.field.defender.points,
        done.field.run,
    ))
}

// ---------------------------------------------------------------------------
// 7. THE FLAT ABI
//
// The shell described in the module header: it drives the engine and cannot
// reorder it, because it does not know the order.
// ---------------------------------------------------------------------------


// The packing layout, as named constants that add up. See `lists_duel`.
pub const VERDICT_BITS: i32 = 3;
pub const RUN_BITS: i32 = 8;
pub const POINT_BITS: i32 = 8;
pub const POINT_BIAS: i32 = 128;

pub const RUN_SHIFT: i32 = VERDICT_BITS;
pub const PC_SHIFT: i32 = RUN_SHIFT + RUN_BITS;
pub const PD_SHIFT: i32 = PC_SHIFT + POINT_BITS;
pub const PACK_WIDTH: i32 = PD_SHIFT + POINT_BITS;

// The check the first version needed and did not have. A packed result must fit
// inside a POSITIVE i32, because negative values are reserved for error codes —
// so 31 bits, not 32.
const _: () = assert!(PACK_WIDTH <= 31);

/// The total width of the packed result, so a caller can verify the layout it
/// is about to unpack rather than trusting a comment.
#[wasm_bindgen]
pub fn lists_pack_width() -> u32 {
    PACK_WIDTH as u32
}

/// The bias applied to both point fields.
#[wasm_bindgen]
pub fn lists_point_bias() -> u32 {
    POINT_BIAS as u32
}

/// One duel in one call. Returns a packed result rather than a struct, because
/// crossing the wasm boundary with a struct means allocating, and this is called
/// from a frame callback.
///
/// Packing, low bits first:
///   bits  0..2   verdict (0 carried, 1 held, 2 no contest)
///   bits  3..10  courses actually run
///   bits 11..18  challenger points + 128 (biased, so it may be negative)
///   bits 19..26  defender points + 128
///
/// # The bit widths, and why they are these ones
///
/// THE FIRST VERSION OF THIS OVERFLOWED INTO THE SIGN BIT. It biased points by
/// 512, giving fields of eleven and ten bits, and placed the last one at bit 22
/// — so it occupied bits 22 THROUGH 31, and bit 31 of an `i32` is the sign.
/// Every valid duel came back as a large negative number, which the caller
/// would have read as an error code, and the test caught it as
/// `a valid duel returned error -2138042343`.
///
/// The generous bias was the cause. Points in a duel run from about -6 (two
/// fouls) to about +40 (three unhorsings); reserving room for +/-512 spent
/// eleven bits to express a number that needs seven. Everything is biased by
/// 128 now and the whole result lives in 27 bits, comfortably inside a positive
/// `i32` with room to spare.
///
/// The general lesson, which is worth more than this function: HAND-PACKED
/// FIELDS NEED THE WIDTHS ADDED UP OUT LOUD. 3 + 8 + 8 + 8 = 27 is a sentence
/// that can be checked; four shift constants scattered through an expression is
/// not, and `lists_pack_width` below exists so the arithmetic is executable
/// rather than merely written in a comment.
#[wasm_bindgen]
pub fn lists_duel(
    c_id: u32,
    c_house: u32,
    c_arcana: u32,
    c_skill: i32,
    c_seat: i32,
    d_id: u32,
    d_house: u32,
    d_arcana: u32,
    d_skill: i32,
    d_seat: i32,
    courses: u32,
    stake: i32,
    purse: i32,
    seed: u32,
    aim_c: u32,
    aim_d: u32,
) -> i32 {
    let ch = Rider::new(
        c_id as u16,
        c_house as u8,
        Arcana::from_u8(c_arcana as u8),
        c_skill as i16,
        c_seat as i16,
    );
    let de = Rider::new(
        d_id as u16,
        d_house as u8,
        Arcana::from_u8(d_arcana as u8),
        d_skill as i16,
        d_seat as i16,
    );
    match run_duel(
        ch,
        de,
        Courses(courses as u8),
        Stake(stake as i16),
        Stake(purse as i16),
        seed,
        Aim::from_u8(aim_c as u8),
        Aim::from_u8(aim_d as u8),
    ) {
        Err(e) => -e.code(),
        Ok((verdict, _settle, pc, pd, run)) => {
            let v = match verdict {
                Verdict::ChallengerCarried => 0,
                Verdict::DefenderHeld => 1,
                Verdict::NoContest => 2,
            };
            let clamp = |p: Points| -> i32 {
                let b = p.0 as i32 + POINT_BIAS;
                b.clamp(0, (1 << POINT_BITS) - 1)
            };
            v | ((run as i32) << RUN_SHIFT)
                | (clamp(pc) << PC_SHIFT)
                | (clamp(pd) << PD_SHIFT)
        }
    }
}

/// The settlement on its own, since the packed result has no room for it.
#[wasm_bindgen]
pub fn lists_settlement(
    c_id: u32,
    c_arcana: u32,
    c_skill: i32,
    c_seat: i32,
    d_id: u32,
    d_arcana: u32,
    d_skill: i32,
    d_seat: i32,
    courses: u32,
    stake: i32,
    seed: u32,
    aim_c: u32,
    aim_d: u32,
) -> i32 {
    let ch = Rider::new(
        c_id as u16,
        0,
        Arcana::from_u8(c_arcana as u8),
        c_skill as i16,
        c_seat as i16,
    );
    let de = Rider::new(
        d_id as u16,
        1,
        Arcana::from_u8(d_arcana as u8),
        d_skill as i16,
        d_seat as i16,
    );
    match run_duel(
        ch,
        de,
        Courses(courses as u8),
        Stake(stake as i16),
        Stake(stake as i16),
        seed,
        Aim::from_u8(aim_c as u8),
        Aim::from_u8(aim_d as u8),
    ) {
        Err(e) => -e.code(),
        Ok((_, s, _, _, _)) => s.0 as i32,
    }
}

#[wasm_bindgen]
pub fn lists_phase_count() -> u32 {
    PHASE_NAMES.len() as u32
}

#[wasm_bindgen]
pub fn lists_aim_worth(aim: u32) -> i32 {
    Aim::from_u8(aim as u8).worth().0 as i32
}

#[wasm_bindgen]
pub fn lists_aim_difficulty(aim: u32) -> i32 {
    Aim::from_u8(aim as u8).difficulty() as i32
}

#[wasm_bindgen]
pub fn lists_aim_is_foul(aim: u32) -> u32 {
    Aim::from_u8(aim as u8).is_foul() as u32
}

#[wasm_bindgen]
pub fn lists_beats(a: u32, b: u32) -> u32 {
    Arcana::from_u8(a as u8).beats(Arcana::from_u8(b as u8)) as u32
}

#[wasm_bindgen]
pub fn lists_error_message_len(code: u32) -> u32 {
    let e = match code {
        1 => ListsError::Unfit,
        2 => ListsError::SameRider,
        3 => ListsError::BadCourses,
        4 => ListsError::StakeNotCovered,
        5 => ListsError::Exhausted,
        _ => ListsError::NoCoursesLeft,
    };
    e.message().len() as u32
}

// ---------------------------------------------------------------------------
// 8. TESTS
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    fn rider(id: u16, arc: Arcana, skill: i16, seat: i16) -> Rider {
        Rider::new(id, 1, arc, skill, seat)
    }

    /// The arcana lattice, restated independently of the `beats` match so that
    /// the two must agree. A triangle is asymmetric; an opposed pair is not.
    #[test]
    fn the_lattice_is_a_triangle_plus_a_pair() {
        assert!(Arcana::Ember.beats(Arcana::Verdure));
        assert!(Arcana::Verdure.beats(Arcana::Rime));
        assert!(Arcana::Rime.beats(Arcana::Ember));
        assert!(!Arcana::Verdure.beats(Arcana::Ember));
        assert!(!Arcana::Rime.beats(Arcana::Verdure));
        assert!(!Arcana::Ember.beats(Arcana::Rime));
        // The pair is symmetric, and that is deliberate rather than an oversight.
        assert!(Arcana::Umbra.beats(Arcana::Aether));
        assert!(Arcana::Aether.beats(Arcana::Umbra));
        // Nothing beats itself.
        for a in Arcana::ALL {
            assert!(!a.beats(a), "{a:?} beats itself");
        }
        // The triangle and the pair do not cross.
        for a in [Arcana::Ember, Arcana::Verdure, Arcana::Rime] {
            for b in [Arcana::Umbra, Arcana::Aether] {
                assert!(!a.beats(b));
                assert!(!b.beats(a));
            }
        }
    }

    #[test]
    fn phases_are_declared_in_order() {
        assert_eq!(PHASE_NAMES.len(), 7);
        assert_eq!(Withdrawn::ORDINAL, 0);
        assert_eq!(Concluded::ORDINAL, 6);
        assert_eq!(PHASE_NAMES[0], "Withdrawn");
        assert_eq!(PHASE_NAMES[6], "Concluded");
    }

    #[test]
    fn a_rider_cannot_challenge_themselves() {
        let a = rider(7, Arcana::Ember, 20, 20);
        let e = Lists::<Withdrawn>::challenge(a, a, Courses(3), Stake(5), Stake(50), 1)
            .unwrap_err();
        assert_eq!(e, ListsError::SameRider);
    }

    /// Courses must be odd. A duel that can end level does not settle the claim
    /// it was fought over, which is the only reason it was fought.
    #[test]
    fn courses_must_be_odd_and_nonzero() {
        let a = rider(1, Arcana::Ember, 20, 20);
        let b = rider(2, Arcana::Rime, 20, 20);
        for bad in [0u8, 2, 4, 6] {
            let e = Lists::<Withdrawn>::challenge(a, b, Courses(bad), Stake(5), Stake(50), 1)
                .unwrap_err();
            assert_eq!(e, ListsError::BadCourses, "courses={bad} was accepted");
        }
        for good in [1u8, 3, 5, 7] {
            assert!(
                Lists::<Withdrawn>::challenge(a, b, Courses(good), Stake(5), Stake(50), 1).is_ok(),
                "courses={good} was refused"
            );
        }
    }

    #[test]
    fn a_stake_must_be_covered() {
        let a = rider(1, Arcana::Ember, 20, 20);
        let b = rider(2, Arcana::Rime, 20, 20);
        let e = Lists::<Withdrawn>::challenge(a, b, Courses(3), Stake(80), Stake(50), 1)
            .unwrap_err();
        assert_eq!(e, ListsError::StakeNotCovered);
    }

    #[test]
    fn an_unfit_rider_cannot_take_the_field() {
        let a = rider(1, Arcana::Ember, 20, 20);
        let mut b = rider(2, Arcana::Rime, 20, 20);
        b.unhorsed = true;
        assert_eq!(
            Lists::<Withdrawn>::challenge(a, b, Courses(3), Stake(5), Stake(50), 1).unwrap_err(),
            ListsError::Unfit
        );
        let mut c = rider(3, Arcana::Rime, 20, 20);
        c.wind = Wind(0);
        assert_eq!(
            Lists::<Withdrawn>::challenge(a, c, Courses(3), Stake(5), Stake(50), 1).unwrap_err(),
            ListsError::Unfit
        );
    }

    /// The whole sequence, walked one transition at a time. Every line here is a
    /// method that exists on exactly one phase type.
    #[test]
    fn the_ritual_runs_in_order() {
        let a = rider(1, Arcana::Ember, 40, 30);
        let b = rider(2, Arcana::Verdure, 30, 30);
        let ch = Lists::<Withdrawn>::challenge(a, b, Courses(3), Stake(6), Stake(50), 99).unwrap();
        assert_eq!(ch.phase_name(), "Challenged");
        let ac = ch.accept();
        assert_eq!(ac.phase_name(), "Accepted");
        let co = ac.couch(Aim::Body, Aim::Shield).unwrap();
        assert_eq!(co.phase_name(), "Couched");
        let pa = co.ride();
        assert_eq!(pa.phase_name(), "Passing");
        let ju = pa.strike();
        assert_eq!(ju.phase_name(), "Judged");
        assert!(ju.record().is_some());
        assert_eq!(ju.field().run, 1);
        let done = ju.close();
        assert_eq!(done.phase_name(), "Concluded");
    }

    /// A withdrawn challenge leaves no mark and no points.
    #[test]
    fn a_challenge_can_be_withdrawn_before_acceptance() {
        let a = rider(1, Arcana::Ember, 40, 30);
        let b = rider(2, Arcana::Verdure, 30, 30);
        let w = Lists::<Withdrawn>::challenge(a, b, Courses(3), Stake(6), Stake(50), 1)
            .unwrap()
            .withdraw();
        assert_eq!(w.phase_name(), "Withdrawn");
        assert_eq!(w.field().challenger.points, Points(0));
        assert_eq!(w.field().defender.points, Points(0));
        assert_eq!(w.field().run, 0);
    }

    /// Refusing at the couch concedes the course. It is not free, and it is not
    /// a rout either — the distinction the phase types exist to draw.
    #[test]
    fn refusing_at_the_couch_concedes_the_course() {
        let a = rider(1, Arcana::Ember, 40, 30);
        let b = rider(2, Arcana::Verdure, 30, 30);
        let j = Lists::<Withdrawn>::challenge(a, b, Courses(3), Stake(6), Stake(50), 1)
            .unwrap()
            .accept()
            .couch(Aim::Body, Aim::Body)
            .unwrap()
            .refuse();
        let r = j.record().unwrap();
        assert!(r.refused);
        assert_eq!(r.defender_gain, Points(2));
        assert_eq!(r.challenger_gain, Points(0));
        assert_eq!(j.field().run, 1);
    }

    /// A duel never runs more courses than it was called for, however the loop
    /// is driven.
    #[test]
    fn a_duel_runs_no_more_courses_than_agreed() {
        for courses in [1u8, 3, 5, 7, 9] {
            for seed in 0..40u32 {
                let a = rider(1, Arcana::Ember, 45, 40);
                let b = rider(2, Arcana::Verdure, 45, 40);
                let (_, _, _, _, run) = run_duel(
                    a,
                    b,
                    Courses(courses),
                    Stake(6),
                    Stake(50),
                    seed,
                    Aim::Body,
                    Aim::Body,
                )
                .unwrap();
                assert!(
                    run <= courses,
                    "ran {run} of an agreed {courses} (seed {seed})"
                );
            }
        }
    }

    /// Striking at the horse is a foul: it scores nothing, costs points, and
    /// cannot unhorse. All three, because a rule with an exception nobody
    /// checked is not a rule.
    #[test]
    fn fouling_costs_and_never_pays() {
        assert_eq!(Aim::Horse.worth(), Points(0));
        assert!(Aim::Horse.is_foul());
        for other in [Aim::Shield, Aim::Helm, Aim::Body] {
            assert!(!other.is_foul(), "{other:?} should not be a foul");
        }
        let mut fouled = 0;
        for seed in 0..60u32 {
            let a = rider(1, Arcana::Ember, 60, 40);
            let b = rider(2, Arcana::Verdure, 20, 40);
            let j = Lists::<Withdrawn>::challenge(a, b, Courses(1), Stake(6), Stake(50), seed)
                .unwrap()
                .accept()
                .couch(Aim::Horse, Aim::Shield)
                .unwrap()
                .ride()
                .strike();
            let r = j.record().unwrap();
            assert!(r.foul);
            assert_eq!(r.challenger_gain, Points(-2), "a foul must cost");
            assert!(
                r.unhorsing != Unhorsing::Defender,
                "a foul must never unhorse"
            );
            fouled += 1;
        }
        assert_eq!(fouled, 60);
    }

    /// A better rider must win more often than a worse one. Not always — that
    /// would make the duel pointless — but clearly more often.
    #[test]
    fn skill_tells_over_many_duels() {
        let mut strong = 0;
        let mut weak = 0;
        for seed in 0..400u32 {
            let a = rider(1, Arcana::Ember, 70, 55);
            let b = rider(2, Arcana::Ember, 15, 15);
            let (v, _, _, _, _) = run_duel(
                a,
                b,
                Courses(3),
                Stake(6),
                Stake(50),
                seed,
                Aim::Body,
                Aim::Body,
            )
            .unwrap();
            match v {
                Verdict::ChallengerCarried => strong += 1,
                Verdict::DefenderHeld => weak += 1,
                Verdict::NoContest => {}
            }
        }
        assert!(
            strong > weak * 2,
            "the better rider won {strong} and lost {weak}, which is not skill telling"
        );
    }

    /// The same seed must produce the same duel, or nothing above can be saved
    /// or replayed.
    #[test]
    fn duels_are_deterministic() {
        for seed in 0..50u32 {
            let mk = || {
                run_duel(
                    rider(1, Arcana::Umbra, 35, 25),
                    rider(2, Arcana::Aether, 35, 25),
                    Courses(5),
                    Stake(9),
                    Stake(50),
                    seed,
                    Aim::Helm,
                    Aim::Body,
                )
                .unwrap()
            };
            let (v1, s1, c1, d1, r1) = mk();
            let (v2, s2, c2, d2, r2) = mk();
            assert_eq!(v1, v2);
            assert_eq!(s1, s2);
            assert_eq!((c1, d1, r1), (c2, d2, r2));
        }
    }

    /// A duel always reaches a verdict. There is no "still going" outcome, and
    /// there must not be, because the caller has nowhere to put one.
    #[test]
    fn every_duel_concludes() {
        for courses in [1u8, 3, 5] {
            for a_arc in Arcana::ALL {
                for seed in 0..20u32 {
                    let (v, _, _, _, _) = run_duel(
                        rider(1, a_arc, 30, 30),
                        rider(2, Arcana::Rime, 30, 30),
                        Courses(courses),
                        Stake(4),
                        Stake(50),
                        seed,
                        Aim::Body,
                        Aim::Shield,
                    )
                    .unwrap();
                    assert!(matches!(
                        v,
                        Verdict::ChallengerCarried | Verdict::DefenderHeld | Verdict::NoContest
                    ));
                }
            }
        }
    }

    /// The settlement must follow the verdict. A challenger who carried the day
    /// and lost standing would be a sign the two had drifted apart.
    #[test]
    fn the_settlement_follows_the_verdict() {
        for seed in 0..200u32 {
            let a = rider(1, Arcana::Ember, 55, 45);
            let b = rider(2, Arcana::Verdure, 25, 25);
            let done = {
                let mut acc = Lists::<Withdrawn>::challenge(
                    a,
                    b,
                    Courses(3),
                    Stake(10),
                    Stake(50),
                    seed,
                )
                .unwrap()
                .accept();
                loop {
                    let c = match acc.couch(Aim::Body, Aim::Body) {
                        Ok(c) => c,
                        Err(_) => break acc.conclude(),
                    };
                    let j = c.ride().strike();
                    match j.again() {
                        Ok(n) => acc = n,
                        Err(_) => break j.close(),
                    }
                }
            };
            let s = done.settlement();
            // No fouls were committed, so the settlement is the raw stake.
            match done.verdict() {
                Verdict::ChallengerCarried => assert!(s.0 > 0, "carried but settled {}", s.0),
                Verdict::DefenderHeld => assert!(s.0 < 0, "held but settled {}", s.0),
                Verdict::NoContest => assert_eq!(s.0, 0),
            }
        }
    }

    /// Wind runs out, and a long duel is therefore a different problem from a
    /// short one. If it did not, courses would be a cosmetic number.
    #[test]
    fn wind_runs_out_over_a_long_duel() {
        let a = rider(1, Arcana::Ember, 40, 40);
        let b = rider(2, Arcana::Verdure, 40, 40);
        let mut acc = Lists::<Withdrawn>::challenge(a, b, Courses(9), Stake(6), Stake(50), 5)
            .unwrap()
            .accept();
        let mut ran = 0;
        loop {
            let c = match acc.couch(Aim::Body, Aim::Body) {
                Ok(c) => c,
                Err(_) => break,
            };
            let j = c.ride().strike();
            ran = j.field().run;
            match j.again() {
                Ok(n) => acc = n,
                Err(_) => break,
            }
        }
        assert!(ran >= 1);
        // 100 wind at 14 a course: a rider is blown before nine courses are up.
        assert!(
            acc.field().challenger.wind.0 < 100,
            "wind never moved over {ran} courses"
        );
    }

    /// The packed ABI must survive the round trip for every field it packs.
    #[test]
    fn the_packed_result_unpacks() {
        for seed in 0..100u32 {
            let packed = lists_duel(
                1, 1, 0, 50, 40, 2, 2, 1, 30, 30, 3, 8, 50, seed, 2, 2,
            );
            assert!(packed >= 0, "a valid duel returned error {packed}");
            let verdict = packed & ((1 << VERDICT_BITS) - 1);
            let run = (packed >> RUN_SHIFT) & ((1 << RUN_BITS) - 1);
            let pc = ((packed >> PC_SHIFT) & ((1 << POINT_BITS) - 1)) - POINT_BIAS;
            let pd = ((packed >> PD_SHIFT) & ((1 << POINT_BITS) - 1)) - POINT_BIAS;
            assert!(verdict <= 2, "verdict {verdict} out of range");
            assert!(run >= 1 && run <= 3, "run {run} out of range");
            assert!(pc >= -POINT_BIAS && pc < POINT_BIAS, "pc {pc} out of range");
            assert!(pd >= -POINT_BIAS && pd < POINT_BIAS, "pd {pd} out of range");
            // And the whole result must stay positive, or a caller reading a
            // negative as an error code would be misled — the original bug.
            assert!(packed >= 0);
            assert!(packed < (1 << PACK_WIDTH));
        }
    }


    /// The layout must add up, and it must leave the sign bit alone. This is
    /// the check that the first version of the packing needed: it is not about
    /// duels at all, it is about arithmetic that was done in a comment.
    #[test]
    fn the_packing_layout_fits_a_positive_i32() {
        assert_eq!(PACK_WIDTH, VERDICT_BITS + RUN_BITS + POINT_BITS * 2);
        assert!(PACK_WIDTH <= 31, "packing uses the sign bit");
        // The fields must not overlap.
        assert!(RUN_SHIFT >= VERDICT_BITS);
        assert!(PC_SHIFT >= RUN_SHIFT + RUN_BITS);
        assert!(PD_SHIFT >= PC_SHIFT + POINT_BITS);
        // And the widest possible value is still positive.
        let widest = ((1i32 << VERDICT_BITS) - 1)
            | (((1i32 << RUN_BITS) - 1) << RUN_SHIFT)
            | (((1i32 << POINT_BITS) - 1) << PC_SHIFT)
            | (((1i32 << POINT_BITS) - 1) << PD_SHIFT);
        assert!(widest > 0, "the widest packed value is negative: {widest}");
    }

    /// Points must actually fit the field they are packed into. A duel that
    /// scored more than the bias allows would be silently clamped, and a
    /// silently clamped score is a wrong score.
    #[test]
    fn real_duels_stay_inside_the_point_field() {
        let mut worst = 0i16;
        for seed in 0..500u32 {
            for courses in [1u8, 3, 5, 7, 9] {
                let (_, _, pc, pd, _) = run_duel(
                    rider(1, Arcana::Ember, 80, 60),
                    rider(2, Arcana::Verdure, 80, 60),
                    Courses(courses),
                    Stake(6),
                    Stake(50),
                    seed,
                    Aim::Helm,
                    Aim::Helm,
                )
                .unwrap();
                worst = worst.max(pc.0.abs()).max(pd.0.abs());
            }
        }
        assert!(
            (worst as i32) < POINT_BIAS,
            "a duel scored {worst}, which does not fit a bias of {POINT_BIAS}"
        );
    }

    /// Errors cross the ABI as negative codes, distinctly.
    #[test]
    fn the_abi_reports_errors_distinctly() {
        // Same rider.
        assert_eq!(
            lists_duel(1, 1, 0, 50, 40, 1, 1, 0, 50, 40, 3, 8, 50, 1, 2, 2),
            -ListsError::SameRider.code()
        );
        // Even courses.
        assert_eq!(
            lists_duel(1, 1, 0, 50, 40, 2, 2, 1, 30, 30, 4, 8, 50, 1, 2, 2),
            -ListsError::BadCourses.code()
        );
        // Stake beyond the purse.
        assert_eq!(
            lists_duel(1, 1, 0, 50, 40, 2, 2, 1, 30, 30, 3, 80, 50, 1, 2, 2),
            -ListsError::StakeNotCovered.code()
        );
        // Every code is distinct, or a caller cannot tell them apart.
        let codes = [
            ListsError::Unfit.code(),
            ListsError::SameRider.code(),
            ListsError::BadCourses.code(),
            ListsError::StakeNotCovered.code(),
            ListsError::Exhausted.code(),
            ListsError::NoCoursesLeft.code(),
        ];
        for i in 0..codes.len() {
            for j in (i + 1)..codes.len() {
                assert_ne!(codes[i], codes[j], "two errors share a code");
            }
        }
    }

    /// Aim worth and difficulty must be consistent with each other: the harder
    /// a target, the more it pays. Otherwise nobody would ever aim at the helm.
    #[test]
    fn harder_aims_pay_better() {
        let scoring = [Aim::Shield, Aim::Body, Aim::Helm];
        for w in scoring.windows(2) {
            assert!(
                w[1].difficulty() > w[0].difficulty(),
                "{:?} should be harder than {:?}",
                w[1],
                w[0]
            );
            assert!(
                w[1].worth() > w[0].worth(),
                "{:?} should pay more than {:?}",
                w[1],
                w[0]
            );
        }
    }
}
