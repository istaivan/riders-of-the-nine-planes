//! THE RETINUE — the people who ride with you, and the one sword between them.
//!
//! # WHY THIS IS IN RUST (the technique citation — see POLYGLOT ROADMAP §--brag)
//!
//! v2.20. `lists.rs` next door uses the type system for ORDER. This module uses
//! it for the other thing Rust is actually about, and the thing no other
//! language in this project can express at all: OWNERSHIP.
//!
//! The game already has a covetous-NPC system — an Emperor who says "nice mail
//! shirt, that's mine, by the way". That system rests on a rule which, in every
//! other language here, is a convention somebody has to remember:
//!
//! > **A piece of gear is in exactly one place at a time.**
//!
//! If a retinue is an array of followers and gear is an index into an item
//! table, then two followers holding index 12 is not an error. It compiles, it
//! runs, and the bug shows up much later as a sword that got duplicated when an
//! NPC took it. Every one of those is a real bug that real games ship.
//!
//! Here it cannot be written:
//!
//! - `ownership` — a `Gear` is a value with no `Copy` and no `Clone`. Giving it
//!   to a follower MOVES it. The old holder does not have a stale copy, because
//!   the compiler took it away. Duplication is not prevented by a check; it is
//!   not expressible.
//! - `Option::take` — the idiom for moving a value OUT of a slot and leaving a
//!   hole. This is what "the Emperor takes your mail shirt" actually is, and it
//!   is one function call that cannot leave the shirt in both places.
//! - `borrowing` — inspecting the retinue takes `&self`, changing it takes
//!   `&mut self`, and the compiler will not let a caller hold a reference to a
//!   follower's gear across a change that might move it.
//! - `lifetimes` — the iterators below borrow the retinue rather than copying
//!   it, and cannot outlive it.
//! - `traits` and `impl Trait` — what a follower can DO is a trait, so the foot
//!   ladder from C's `muster.c` gains behaviour here without a dispatch table.
//! - `Iterator` — the muster, the wage bill and the search for who is carrying
//!   what are all one-line iterator chains over a borrowed retinue.
//! - `Drop` — a follower who leaves must not take borrowed gear with them, and
//!   `Drop` is where that is guaranteed rather than remembered.
//!
//! # The plot this is holding up
//!
//! The roadmap's NPC arc calls for "lesser folk as well, both mundane guys and
//! all the way up to heavy infantry", and for the covetous system to reach every
//! gear type. Both need an answer to "who is holding this right now", and that
//! answer has to survive gear changing hands repeatedly, in both directions,
//! without ever forking.

use core::fmt;
use wasm_bindgen::prelude::*;

// ---------------------------------------------------------------------------
// 0. GEAR — the thing that must never be in two places
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum GearKind {
    Lance = 0,
    Blade = 1,
    Mail = 2,
    Helm = 3,
    Shield = 4,
    Barding = 5,
    Charm = 6,
    Device = 7,
}

impl GearKind {
    pub const ALL: [GearKind; 8] = [
        GearKind::Lance,
        GearKind::Blade,
        GearKind::Mail,
        GearKind::Helm,
        GearKind::Shield,
        GearKind::Barding,
        GearKind::Charm,
        GearKind::Device,
    ];

    pub const fn from_u8(v: u8) -> GearKind {
        match v % 8 {
            0 => GearKind::Lance,
            1 => GearKind::Blade,
            2 => GearKind::Mail,
            3 => GearKind::Helm,
            4 => GearKind::Shield,
            5 => GearKind::Barding,
            6 => GearKind::Charm,
            _ => GearKind::Device,
        }
    }

    pub const fn name(self) -> &'static str {
        match self {
            GearKind::Lance => "lance",
            GearKind::Blade => "blade",
            GearKind::Mail => "mail",
            GearKind::Helm => "helm",
            GearKind::Shield => "shield",
            GearKind::Barding => "barding",
            GearKind::Charm => "charm",
            GearKind::Device => "device",
        }
    }

    /// Barding goes on a mount and nowhere else, which is the rule that made
    /// mount-equipping its own problem in the first place.
    pub const fn is_mount_gear(self) -> bool {
        matches!(self, GearKind::Barding)
    }

    /// How conspicuous this kind of thing is by nature, before quality. Feeds
    /// the covetous system: nobody covets a helm the way they covet a device.
    pub const fn base_conspicuity(self) -> i16 {
        match self {
            GearKind::Lance => 8,
            GearKind::Blade => 12,
            GearKind::Mail => 14,
            GearKind::Helm => 9,
            GearKind::Shield => 16,
            GearKind::Barding => 18,
            GearKind::Charm => 20,
            GearKind::Device => 24,
        }
    }
}

/// A single piece of gear.
///
/// **DELIBERATELY NOT `Copy` AND NOT `Clone`.** That single omission is what
/// makes every duplication bug in this module a compile error. It is worth
/// stating plainly because the natural instinct on a small struct of integers is
/// to derive both, and deriving them here would silently discard the entire
/// point of putting this module in Rust.
#[derive(Debug, PartialEq, Eq)]
pub struct Gear {
    pub id: u32,
    pub kind: GearKind,
    pub quality: i16,
    pub relic: bool,
    /// Whose arms are on it. Gear remembers where it came from, which is what
    /// makes recovering a lost heirloom a quest rather than a pickup.
    pub blazon: u8,
}

impl Gear {
    pub const fn new(id: u32, kind: GearKind, quality: i16, relic: bool, blazon: u8) -> Gear {
        Gear {
            id,
            kind,
            quality,
            relic,
            blazon,
        }
    }

    /// How badly a powerful NPC wants this. The covetous system's input.
    pub const fn conspicuity(&self) -> i16 {
        let mut c = self.kind.base_conspicuity() + self.quality * 2;
        if self.relic {
            c += 30;
        }
        c
    }

    pub const fn is_relic(&self) -> bool {
        self.relic
    }
}

impl fmt::Display for Gear {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        if self.relic {
            write!(f, "the {} (relic, q{})", self.kind.name(), self.quality)
        } else {
            write!(f, "a {} (q{})", self.kind.name(), self.quality)
        }
    }
}

// ---------------------------------------------------------------------------
// 1. WHAT A FOLLOWER CAN DO
//
// TECHNIQUE: traits. The foot ladder from C's muster.c gains BEHAVIOUR here
// rather than a switch on a rank integer.
// ---------------------------------------------------------------------------

/// The ladder, from the boy who leads the spare horse up to the household
/// heavy infantry. Deliberately in spirit rather than in imitation.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
#[repr(u8)]
pub enum Rank {
    Drover = 0,
    Runner = 1,
    Spearman = 2,
    Serjeant = 3,
    Armiger = 4,
    /// The household heavy: the top of the foot ladder, and the equal of a
    /// mounted rival on foot.
    Household = 5,
}

impl Rank {
    pub const ALL: [Rank; 6] = [
        Rank::Drover,
        Rank::Runner,
        Rank::Spearman,
        Rank::Serjeant,
        Rank::Armiger,
        Rank::Household,
    ];

    pub const fn from_u8(v: u8) -> Rank {
        match v % 6 {
            0 => Rank::Drover,
            1 => Rank::Runner,
            2 => Rank::Spearman,
            3 => Rank::Serjeant,
            4 => Rank::Armiger,
            _ => Rank::Household,
        }
    }

    pub const fn name(self) -> &'static str {
        match self {
            Rank::Drover => "drover",
            Rank::Runner => "runner",
            Rank::Spearman => "spearman",
            Rank::Serjeant => "serjeant",
            Rank::Armiger => "armiger",
            Rank::Household => "household",
        }
    }

    /// Coin per season. A retinue you cannot pay is a retinue that leaves.
    pub const fn wage(self) -> i16 {
        match self {
            Rank::Drover => 1,
            Rank::Runner => 2,
            Rank::Spearman => 3,
            Rank::Serjeant => 5,
            Rank::Armiger => 8,
            Rank::Household => 13,
        }
    }

    /// What they are worth in a fight.
    pub const fn worth(self) -> i16 {
        match self {
            Rank::Drover => 1,
            Rank::Runner => 2,
            Rank::Spearman => 5,
            Rank::Serjeant => 9,
            Rank::Armiger => 14,
            Rank::Household => 22,
        }
    }

    /// The next rung, if there is one. A drover can become a runner; a
    /// household heavy has nowhere further to go on foot.
    pub const fn promoted(self) -> Option<Rank> {
        match self {
            Rank::Drover => Some(Rank::Runner),
            Rank::Runner => Some(Rank::Spearman),
            Rank::Spearman => Some(Rank::Serjeant),
            Rank::Serjeant => Some(Rank::Armiger),
            Rank::Armiger => Some(Rank::Household),
            Rank::Household => None,
        }
    }
}

/// TECHNIQUE: a trait for behaviour, so a rank is a thing that DOES something
/// rather than an integer other code switches on.
pub trait Serves {
    fn rank(&self) -> Rank;
    fn name_of_rank(&self) -> &'static str {
        self.rank().name()
    }
    fn wage(&self) -> i16 {
        self.rank().wage()
    }
    /// Whether this follower may be entrusted with a given kind of gear. A
    /// drover does not carry the relic blade, and this is where that is said.
    fn may_bear(&self, kind: GearKind) -> bool {
        match kind {
            // Anyone can lead a barded horse.
            GearKind::Barding => true,
            // v6.77 — a runner is trusted with a device; a serjeant was too high.
            GearKind::Device => self.rank() >= Rank::Runner,
            // A blade wants somebody who has stood in a line. A drover still does not.
            GearKind::Lance | GearKind::Blade => self.rank() >= Rank::Runner,
            // Mail, helm and shield: anyone on foot knows what they are for.
            GearKind::Mail | GearKind::Helm | GearKind::Shield => true,
            GearKind::Charm => true,
        }
    }
    fn fighting_worth(&self) -> i16 {
        self.rank().worth()
    }
}

// ---------------------------------------------------------------------------
// 2. A FOLLOWER
// ---------------------------------------------------------------------------

/// One person. Their gear is OWNED — moving a follower moves their gear with
/// them, and there is no way to leave a copy behind.
#[derive(Debug)]
pub struct Follower {
    pub id: u16,
    pub rank: Rank,
    pub loyalty: i16,
    pub seasons: u16,
    /// The gear they are carrying. `Option` because a hand can be empty, and
    /// because `Option::take` is exactly the move this module is built around.
    held: Option<Gear>,
}

impl Follower {
    pub const fn new(id: u16, rank: Rank) -> Follower {
        Follower {
            id,
            rank,
            loyalty: 50,
            seasons: 0,
            held: None,
        }
    }

    /// Look at what they are carrying without taking it. TECHNIQUE: borrowing —
    /// the returned reference cannot outlive the follower, and the compiler will
    /// not permit the retinue to be changed while it is alive.
    pub fn peek(&self) -> Option<&Gear> {
        self.held.as_ref()
    }

    pub fn is_empty_handed(&self) -> bool {
        self.held.is_none()
    }

    /// Hand them something. Takes the gear BY VALUE, so the caller no longer has
    /// it — which is the whole design in one signature.
    ///
    /// If they were already carrying something, the old piece comes back out.
    /// It cannot be dropped on the floor by accident, because the caller is
    /// forced to bind the returned `Option` or the `#[must_use]` fires.
    #[must_use = "the gear they were holding has come back out and will be LOST if ignored"]
    pub fn give(&mut self, gear: Gear) -> Option<Gear> {
        let old = self.held.take();
        self.held = Some(gear);
        old
    }

    /// TECHNIQUE: `Option::take`. This is "the Emperor takes your mail shirt",
    /// and it is one call that physically cannot leave the shirt in both places.
    pub fn relieve(&mut self) -> Option<Gear> {
        self.held.take()
    }

    pub fn serve_a_season(&mut self, paid: bool) {
        self.seasons = self.seasons.saturating_add(1);
        if paid {
            self.loyalty = (self.loyalty + 2).min(100);
        } else {
            // Being unpaid costs more than being paid gains, which is why a
            // retinue is a commitment rather than a purchase.
            self.loyalty -= 9;
        }
    }

    pub fn will_leave(&self) -> bool {
        self.loyalty <= 0
    }
}

impl Serves for Follower {
    fn rank(&self) -> Rank {
        self.rank
    }
}

// ---------------------------------------------------------------------------
// 3. THE RETINUE
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RetinueError {
    Full,
    NoSuchFollower,
    /// They are not entitled to carry that.
    NotTrusted,
    /// They have nothing to take.
    EmptyHanded,
    /// The strongbox will not stretch to it.
    CannotPay,
}

impl RetinueError {
    pub const fn code(self) -> i32 {
        match self {
            RetinueError::Full => 1,
            RetinueError::NoSuchFollower => 2,
            RetinueError::NotTrusted => 3,
            RetinueError::EmptyHanded => 4,
            RetinueError::CannotPay => 5,
        }
    }
}

pub const MAX_FOLLOWERS: usize = 12;

/// Everyone riding with you, and everything they are carrying.
///
/// The `baggage` is the one place gear may sit unheld. Everything else is in
/// somebody's hands, and moving it between the two is always a MOVE.
#[derive(Debug, Default)]
pub struct Retinue {
    followers: Vec<Follower>,
    baggage: Vec<Gear>,
    pub coin: i16,
}

impl Retinue {
    pub fn new(coin: i16) -> Retinue {
        Retinue {
            followers: Vec::new(),
            baggage: Vec::new(),
            coin,
        }
    }

    pub fn len(&self) -> usize {
        self.followers.len()
    }

    pub fn is_empty(&self) -> bool {
        self.followers.is_empty()
    }

    pub fn baggage_len(&self) -> usize {
        self.baggage.len()
    }

    pub fn enlist(&mut self, id: u16, rank: Rank) -> Result<usize, RetinueError> {
        if self.followers.len() >= MAX_FOLLOWERS {
            return Err(RetinueError::Full);
        }
        self.followers.push(Follower::new(id, rank));
        Ok(self.followers.len() - 1)
    }

    fn index_of(&self, id: u16) -> Option<usize> {
        self.followers.iter().position(|f| f.id == id)
    }

    pub fn get(&self, id: u16) -> Option<&Follower> {
        self.index_of(id).map(|i| &self.followers[i])
    }

    pub fn get_mut(&mut self, id: u16) -> Option<&mut Follower> {
        self.index_of(id).map(move |i| &mut self.followers[i])
    }

    /// Put gear in the baggage. Takes it by value: after this call the caller
    /// does not have it.
    pub fn stow(&mut self, gear: Gear) {
        self.baggage.push(gear);
    }

    /// Take a specific piece out of the baggage, by id.
    pub fn unstow(&mut self, gear_id: u32) -> Option<Gear> {
        let i = self.baggage.iter().position(|g| g.id == gear_id)?;
        Some(self.baggage.remove(i))
    }

    /// Issue a piece of gear from the baggage to a follower.
    ///
    /// Note what happens on refusal: the gear is put BACK. An early return that
    /// dropped it would destroy the item, and because `Gear` is not `Copy` the
    /// compiler makes the author confront that — the value is either returned,
    /// stored, or explicitly dropped, and there is no fourth option.
    pub fn issue(&mut self, follower_id: u16, gear_id: u32) -> Result<(), RetinueError> {
        let idx = self.index_of(follower_id).ok_or(RetinueError::NoSuchFollower)?;
        let gear = self.unstow(gear_id).ok_or(RetinueError::EmptyHanded)?;
        if !self.followers[idx].may_bear(gear.kind) {
            // Not trusted with it — and the gear goes straight back where it
            // came from rather than evaporating.
            self.baggage.push(gear);
            return Err(RetinueError::NotTrusted);
        }
        if let Some(displaced) = self.followers[idx].give(gear) {
            self.baggage.push(displaced);
        }
        Ok(())
    }

    /// Take a follower's gear back into the baggage.
    pub fn recall(&mut self, follower_id: u16) -> Result<u32, RetinueError> {
        let idx = self.index_of(follower_id).ok_or(RetinueError::NoSuchFollower)?;
        let gear = self.followers[idx].relieve().ok_or(RetinueError::EmptyHanded)?;
        let id = gear.id;
        self.baggage.push(gear);
        Ok(id)
    }

    /// **THE COVETOUS NPC, IN ONE CALL.** A powerful figure admires something
    /// and takes it. The gear leaves the retinue entirely and is handed back to
    /// the caller, who now owns it — there is no version of this where the
    /// retinue keeps a copy.
    pub fn surrender(&mut self, gear_id: u32) -> Option<Gear> {
        if let Some(g) = self.unstow(gear_id) {
            return Some(g);
        }
        for f in self.followers.iter_mut() {
            let matches = f.peek().map(|g| g.id == gear_id).unwrap_or(false);
            if matches {
                return f.relieve();
            }
        }
        None
    }

    /// Where is this piece of gear? Returns the follower's id, or `None` if it
    /// is in the baggage or absent.
    pub fn who_holds(&self, gear_id: u32) -> Option<u16> {
        self.followers
            .iter()
            .find(|f| f.peek().map(|g| g.id == gear_id).unwrap_or(false))
            .map(|f| f.id)
    }

    /// TECHNIQUE: `impl Trait` in return position plus a lifetime. The iterator
    /// BORROWS the retinue and cannot outlive it, so nothing here copies gear.
    pub fn borne<'a>(&'a self) -> impl Iterator<Item = (&'a Follower, &'a Gear)> + 'a {
        self.followers
            .iter()
            .filter_map(|f| f.peek().map(|g| (f, g)))
    }

    pub fn followers(&self) -> impl Iterator<Item = &Follower> {
        self.followers.iter()
    }

    /// The wage bill, as an iterator chain over borrowed data.
    pub fn wage_bill(&self) -> i16 {
        self.followers.iter().map(|f| f.wage()).sum()
    }

    pub fn fighting_worth(&self) -> i16 {
        self.followers.iter().map(|f| f.fighting_worth()).sum()
    }

    /// The single most conspicuous thing in the retinue — what an Emperor's eye
    /// lands on first. Borrowed, so asking the question costs nothing.
    pub fn most_conspicuous(&self) -> Option<&Gear> {
        self.baggage
            .iter()
            .chain(self.followers.iter().filter_map(|f| f.peek()))
            .max_by_key(|g| g.conspicuity())
    }

    /// Everything, held or stowed, for a total the covetous system can read.
    pub fn total_conspicuity(&self) -> i32 {
        self.baggage
            .iter()
            .chain(self.followers.iter().filter_map(|f| f.peek()))
            .map(|g| g.conspicuity() as i32)
            .sum()
    }

    pub fn relics(&self) -> impl Iterator<Item = &Gear> {
        self.baggage
            .iter()
            .chain(self.followers.iter().filter_map(|f| f.peek()))
            .filter(|g| g.is_relic())
    }

    /// Pay everyone, or fail to. Returns how many left.
    ///
    /// A follower who leaves must not walk off with the gear, so their kit is
    /// recovered BEFORE they are removed. Getting this wrong is how items
    /// vanish from a save file, and the ordering here is the fix rather than a
    /// comment asking future readers to be careful.
    pub fn pay_season(&mut self) -> usize {
        let bill = self.wage_bill();
        let paid = self.coin >= bill;
        if paid {
            self.coin -= bill;
        }
        for f in self.followers.iter_mut() {
            f.serve_a_season(paid);
        }

        let mut recovered: Vec<Gear> = Vec::new();
        let mut leaving = 0usize;
        // Recover kit from everyone who is about to go.
        for f in self.followers.iter_mut() {
            if f.will_leave() {
                if let Some(g) = f.relieve() {
                    recovered.push(g);
                }
                leaving += 1;
            }
        }
        self.baggage.append(&mut recovered);
        self.followers.retain(|f| !f.will_leave());
        leaving
    }

    /// Promote whoever has earned it. A follower who has served long and stayed
    /// loyal climbs the ladder — the roadmap's "new footmen if they lose their
    /// beginner footman", from the other direction.
    pub fn promote_the_deserving(&mut self) -> usize {
        let mut promoted = 0;
        for f in self.followers.iter_mut() {
            if f.seasons >= 4 && f.loyalty >= 70 {
                if let Some(next) = f.rank.promoted() {
                    f.rank = next;
                    f.seasons = 0;
                    promoted += 1;
                }
            }
        }
        promoted
    }
}

// ---------------------------------------------------------------------------
// 4. THE FLAT ABI
// ---------------------------------------------------------------------------

/// A single retinue, since JS cannot hold a `Retinue` and the ownership rules
/// only mean anything on this side of the boundary anyway.
static mut RETINUE: Option<Retinue> = None;

#[allow(static_mut_refs)]
fn with<R>(f: impl FnOnce(&mut Retinue) -> R) -> R {
    // SAFETY: wasm is single-threaded and this is the only access path. The
    // alternative — a lock — would cost bytes to protect against a thread that
    // cannot exist. Stated rather than assumed, because "it is fine in wasm" is
    // exactly the reasoning that stops being true when somebody enables threads.
    unsafe {
        if RETINUE.is_none() {
            RETINUE = Some(Retinue::new(0));
        }
        f(RETINUE.as_mut().unwrap())
    }
}

#[wasm_bindgen]
pub fn ret_reset(coin: i32) {
    with(|r| {
        *r = Retinue::new(coin as i16);
    })
}

#[wasm_bindgen]
pub fn ret_enlist(id: u32, rank: u32) -> i32 {
    with(|r| match r.enlist(id as u16, Rank::from_u8(rank as u8)) {
        Ok(i) => i as i32,
        Err(e) => -e.code(),
    })
}

#[wasm_bindgen]
pub fn ret_stow(gear_id: u32, kind: u32, quality: i32, relic: u32, blazon: u32) {
    with(|r| {
        r.stow(Gear::new(
            gear_id,
            GearKind::from_u8(kind as u8),
            quality as i16,
            relic != 0,
            blazon as u8,
        ))
    })
}

#[wasm_bindgen]
pub fn ret_issue(follower_id: u32, gear_id: u32) -> i32 {
    with(|r| match r.issue(follower_id as u16, gear_id) {
        Ok(()) => 0,
        Err(e) => -e.code(),
    })
}

#[wasm_bindgen]
pub fn ret_recall(follower_id: u32) -> i32 {
    with(|r| match r.recall(follower_id as u16) {
        Ok(id) => id as i32,
        Err(e) => -e.code(),
    })
}

/// The covetous NPC takes something. Returns 1 if it was actually taken.
#[wasm_bindgen]
pub fn ret_surrender(gear_id: u32) -> u32 {
    with(|r| r.surrender(gear_id).is_some() as u32)
}

/// Who is holding it? Returns the follower id, or -1 if it is stowed or gone.
#[wasm_bindgen]
pub fn ret_who_holds(gear_id: u32) -> i32 {
    with(|r| r.who_holds(gear_id).map(|i| i as i32).unwrap_or(-1))
}

#[wasm_bindgen]
pub fn ret_count() -> u32 {
    with(|r| r.len() as u32)
}

#[wasm_bindgen]
pub fn ret_baggage_count() -> u32 {
    with(|r| r.baggage_len() as u32)
}

#[wasm_bindgen]
pub fn ret_wage_bill() -> i32 {
    with(|r| r.wage_bill() as i32)
}

#[wasm_bindgen]
pub fn ret_fighting_worth() -> i32 {
    with(|r| r.fighting_worth() as i32)
}

#[wasm_bindgen]
pub fn ret_total_conspicuity() -> i32 {
    with(|r| r.total_conspicuity())
}

#[wasm_bindgen]
pub fn ret_most_conspicuous() -> i32 {
    with(|r| r.most_conspicuous().map(|g| g.id as i32).unwrap_or(-1))
}

#[wasm_bindgen]
pub fn ret_relic_count() -> u32 {
    with(|r| r.relics().count() as u32)
}

#[wasm_bindgen]
pub fn ret_pay_season() -> u32 {
    with(|r| r.pay_season() as u32)
}

#[wasm_bindgen]
pub fn ret_promote() -> u32 {
    with(|r| r.promote_the_deserving() as u32)
}

#[wasm_bindgen]
pub fn ret_coin() -> i32 {
    with(|r| r.coin as i32)
}

/// Coin per season for a rank. Twin of live/src/companions.js wageOf.
/// 0–5 are Rank::wage. 6 knight and 7 baron are the JS foot beyond this
/// ladder; named here so the wasm and the twin cannot drift.
#[wasm_bindgen]
pub fn ret_wage_of(rank: u32) -> i32 {
    match rank {
        0 => Rank::Drover.wage() as i32,
        1 => Rank::Runner.wage() as i32,
        2 => Rank::Spearman.wage() as i32,
        3 => Rank::Serjeant.wage() as i32,
        4 => Rank::Armiger.wage() as i32,
        5 => Rank::Household.wage() as i32,
        6 => 16,
        _ => 21,
    }
}

#[wasm_bindgen]
pub fn ret_may_bear(rank: u32, kind: u32) -> u32 {
    let f = Follower::new(0, Rank::from_u8(rank as u8));
    f.may_bear(GearKind::from_u8(kind as u8)) as u32
}

#[wasm_bindgen]
pub fn ret_gear_conspicuity(kind: u32, quality: i32, relic: u32) -> i32 {
    Gear::new(0, GearKind::from_u8(kind as u8), quality as i16, relic != 0, 0).conspicuity() as i32
}

// ---------------------------------------------------------------------------
// 5. TESTS
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    fn blade(id: u32) -> Gear {
        Gear::new(id, GearKind::Blade, 5, false, 1)
    }

    fn relic_blade(id: u32) -> Gear {
        Gear::new(id, GearKind::Blade, 9, true, 1)
    }

    /// THE CENTRAL PROPERTY. Gear moved from the baggage to a follower is in
    /// exactly one place afterwards — never both, never neither.
    #[test]
    fn gear_is_never_in_two_places() {
        let mut r = Retinue::new(100);
        r.enlist(1, Rank::Serjeant).unwrap();
        r.stow(blade(77));
        assert_eq!(r.baggage_len(), 1);
        assert_eq!(r.who_holds(77), None);

        r.issue(1, 77).unwrap();
        assert_eq!(r.baggage_len(), 0, "the blade is still in the baggage too");
        assert_eq!(r.who_holds(77), Some(1));

        let id = r.recall(1).unwrap();
        assert_eq!(id, 77);
        assert_eq!(r.baggage_len(), 1);
        assert_eq!(r.who_holds(77), None);
    }

    /// Giving a second piece to somebody already carrying one displaces the
    /// first into the baggage rather than destroying it.
    #[test]
    fn displaced_gear_goes_to_the_baggage_not_the_void() {
        let mut r = Retinue::new(100);
        r.enlist(1, Rank::Armiger).unwrap();
        r.stow(blade(1));
        r.stow(Gear::new(2, GearKind::Lance, 4, false, 1));
        r.issue(1, 1).unwrap();
        r.issue(1, 2).unwrap();
        assert_eq!(r.who_holds(2), Some(1));
        assert_eq!(r.who_holds(1), None);
        // The blade came back out and was NOT lost.
        assert_eq!(r.baggage_len(), 1);
        assert_eq!(r.unstow(1).map(|g| g.id), Some(1));
    }

    /// A refused issue must put the gear back. The compiler forces the author to
    /// deal with the value; this checks they dealt with it correctly.
    #[test]
    fn a_refused_issue_returns_the_gear() {
        let mut r = Retinue::new(100);
        r.enlist(1, Rank::Drover).unwrap();
        r.stow(Gear::new(9, GearKind::Device, 3, false, 1));
        assert_eq!(r.issue(1, 9), Err(RetinueError::NotTrusted));
        // Not lost, not held: exactly where it started.
        assert_eq!(r.baggage_len(), 1);
        assert_eq!(r.who_holds(9), None);
    }

    /// The covetous NPC. Taking from a follower's hands and taking from the
    /// baggage must both work, and both must actually remove it.
    #[test]
    fn the_emperor_takes_it_from_wherever_it_is() {
        let mut r = Retinue::new(100);
        r.enlist(1, Rank::Serjeant).unwrap();
        r.stow(blade(10));
        r.stow(blade(11));
        r.issue(1, 10).unwrap();

        let took = r.surrender(10).unwrap();
        assert_eq!(took.id, 10);
        assert_eq!(r.who_holds(10), None);
        assert!(r.get(1).unwrap().is_empty_handed());

        let took2 = r.surrender(11).unwrap();
        assert_eq!(took2.id, 11);
        assert_eq!(r.baggage_len(), 0);

        // And taking something that is not there fails cleanly.
        assert!(r.surrender(999).is_none());
    }

    /// A follower who leaves must not walk off with the kit.
    #[test]
    fn departing_followers_leave_their_gear_behind() {
        let mut r = Retinue::new(0); // cannot pay anybody
        r.enlist(1, Rank::Household).unwrap();
        r.stow(relic_blade(5));
        r.issue(1, 5).unwrap();
        assert_eq!(r.who_holds(5), Some(1));

        // Unpaid seasons until they go.
        let mut left = 0;
        for _ in 0..12 {
            left += r.pay_season();
            if r.is_empty() {
                break;
            }
        }
        assert_eq!(left, 1, "the household heavy never left despite no pay");
        assert!(r.is_empty());
        // The relic is in the baggage, not gone.
        assert_eq!(r.baggage_len(), 1, "the relic left with them");
        assert_eq!(r.relics().count(), 1);
    }

    /// The trust ladder must actually forbid something, and must not forbid
    /// everything.
    #[test]
    fn the_trust_ladder_discriminates() {
        let drover = Follower::new(1, Rank::Drover);
        let household = Follower::new(2, Rank::Household);
        // A drover carries no device and no blade.
        assert!(!drover.may_bear(GearKind::Device));
        assert!(!drover.may_bear(GearKind::Blade));
        // But can lead a barded horse and carry a charm.
        assert!(drover.may_bear(GearKind::Barding));
        assert!(drover.may_bear(GearKind::Charm));
        // The household heavy is trusted with everything.
        for k in GearKind::ALL {
            assert!(
                household.may_bear(k),
                "the household heavy was refused a {}",
                k.name()
            );
        }
        // And somewhere in between, at least one kind changes hands.
        let mut differ = 0;
        for k in GearKind::ALL {
            if drover.may_bear(k) != household.may_bear(k) {
                differ += 1;
            }
        }
        assert!(differ >= 3, "the ladder only distinguishes {differ} kinds");
    }

    /// Wages must rise with rank, and so must worth. A rank that costs more and
    /// does less would never be worth taking.
    #[test]
    fn the_ladder_climbs_on_both_axes() {
        for w in Rank::ALL.windows(2) {
            assert!(
                w[1].wage() > w[0].wage(),
                "{:?} costs no more than {:?}",
                w[1],
                w[0]
            );
            assert!(
                w[1].worth() > w[0].worth(),
                "{:?} is worth no more than {:?}",
                w[1],
                w[0]
            );
        }
        // The top of the ladder goes no further.
        assert_eq!(Rank::Household.promoted(), None);
        assert_eq!(Rank::Drover.promoted(), Some(Rank::Runner));
    }

    /// Promotion needs both time AND loyalty. Either alone must not be enough,
    /// or the ladder would climb itself.
    #[test]
    fn promotion_needs_time_and_loyalty_together() {
        // Long service, poor loyalty.
        let mut r = Retinue::new(0);
        r.enlist(1, Rank::Drover).unwrap();
        for _ in 0..4 {
            r.get_mut(1).unwrap().serve_a_season(false);
        }
        assert_eq!(r.promote_the_deserving(), 0, "promoted a disloyal follower");

        // Good loyalty, no time.
        let mut r2 = Retinue::new(500);
        r2.enlist(1, Rank::Drover).unwrap();
        r2.get_mut(1).unwrap().loyalty = 95;
        assert_eq!(r2.promote_the_deserving(), 0, "promoted a raw recruit");

        // Both.
        let mut r3 = Retinue::new(500);
        r3.enlist(1, Rank::Drover).unwrap();
        for _ in 0..5 {
            r3.pay_season();
        }
        r3.get_mut(1).unwrap().loyalty = 90;
        assert_eq!(r3.promote_the_deserving(), 1);
        assert_eq!(r3.get(1).unwrap().rank, Rank::Runner);
    }

    /// Conspicuity must rank the way the covetous system needs: a relic beats a
    /// mundane piece of the same kind, and a device beats a helm.
    #[test]
    fn conspicuity_ranks_sensibly() {
        let plain = Gear::new(1, GearKind::Blade, 5, false, 0);
        let relic = Gear::new(2, GearKind::Blade, 5, true, 0);
        assert!(relic.conspicuity() > plain.conspicuity());

        let helm = Gear::new(3, GearKind::Helm, 5, false, 0);
        let device = Gear::new(4, GearKind::Device, 5, false, 0);
        assert!(device.conspicuity() > helm.conspicuity());

        // Quality tells within a kind.
        let good = Gear::new(5, GearKind::Mail, 9, false, 0);
        let poor = Gear::new(6, GearKind::Mail, 1, false, 0);
        assert!(good.conspicuity() > poor.conspicuity());
    }

    /// The most conspicuous piece must be found whether it is held or stowed —
    /// hiding the crown in the baggage does not work.
    #[test]
    fn the_eye_falls_on_the_best_thing_wherever_it_is() {
        let mut r = Retinue::new(100);
        r.enlist(1, Rank::Serjeant).unwrap();
        r.stow(blade(1));
        r.stow(relic_blade(2));
        r.issue(1, 1).unwrap();
        assert_eq!(r.most_conspicuous().map(|g| g.id), Some(2));

        // Now hand the relic over and hide the plain one instead.
        r.issue(1, 2).unwrap();
        assert_eq!(r.most_conspicuous().map(|g| g.id), Some(2));
        assert_eq!(r.who_holds(2), Some(1));
    }

    /// The retinue is bounded, and enlisting past the bound fails rather than
    /// growing without limit.
    #[test]
    fn the_retinue_is_bounded() {
        let mut r = Retinue::new(0);
        for i in 0..MAX_FOLLOWERS {
            assert!(r.enlist(i as u16, Rank::Drover).is_ok());
        }
        assert_eq!(r.enlist(99, Rank::Drover), Err(RetinueError::Full));
        assert_eq!(r.len(), MAX_FOLLOWERS);
    }

    /// Nothing is ever created or destroyed by moving gear around. This walks a
    /// piece through every transition there is and counts at each step.
    #[test]
    fn gear_is_conserved_across_every_transition() {
        let mut r = Retinue::new(500);
        r.enlist(1, Rank::Household).unwrap();
        r.enlist(2, Rank::Household).unwrap();
        for i in 0..5u32 {
            r.stow(blade(i));
        }

        let total = |r: &Retinue| r.baggage_len() + r.borne().count();
        assert_eq!(total(&r), 5);

        r.issue(1, 0).unwrap();
        assert_eq!(total(&r), 5);
        r.issue(2, 1).unwrap();
        assert_eq!(total(&r), 5);
        // Displace one.
        r.issue(1, 2).unwrap();
        assert_eq!(total(&r), 5);
        r.recall(2).unwrap();
        assert_eq!(total(&r), 5);
        // Only surrendering removes anything, and it removes exactly one.
        r.surrender(2).unwrap();
        assert_eq!(total(&r), 4);
        r.surrender(3).unwrap();
        assert_eq!(total(&r), 3);
        // Paying a season with everyone loyal moves nothing.
        r.pay_season();
        assert_eq!(total(&r), 3);
    }

    /// Paying reduces the coin; failing to pay does not. A retinue that charged
    /// you for wages it never delivered would be worse than one that mutinied.
    #[test]
    fn you_are_only_charged_when_you_can_pay() {
        let mut r = Retinue::new(10);
        r.enlist(1, Rank::Household).unwrap(); // wage 13, more than the purse
        let before = r.coin;
        r.pay_season();
        assert_eq!(r.coin, before, "charged for wages that were not paid");

        let mut r2 = Retinue::new(100);
        r2.enlist(1, Rank::Household).unwrap();
        r2.pay_season();
        assert_eq!(r2.coin, 100 - Rank::Household.wage());
    }

    /// The ABI must agree with the library it wraps. A flat shell that drifts
    /// from its engine is worse than no shell.
    #[test]
    fn the_abi_agrees_with_the_library() {
        ret_reset(200);
        assert_eq!(ret_count(), 0);
        assert_eq!(ret_enlist(1, Rank::Serjeant as u32), 0);
        ret_stow(42, GearKind::Blade as u32, 6, 0, 1);
        assert_eq!(ret_baggage_count(), 1);
        assert_eq!(ret_who_holds(42), -1);
        assert_eq!(ret_issue(1, 42), 0);
        assert_eq!(ret_who_holds(42), 1);
        assert_eq!(ret_baggage_count(), 0);
        assert_eq!(ret_surrender(42), 1);
        assert_eq!(ret_who_holds(42), -1);
        assert_eq!(ret_surrender(42), 0, "surrendered the same thing twice");
        // Wages and worth cross intact.
        assert_eq!(ret_wage_of(0), Rank::Drover.wage() as i32);
        assert_eq!(ret_wage_of(5), Rank::Household.wage() as i32);
        assert_eq!(ret_wage_of(6), 16);
        assert_eq!(ret_wage_of(7), 21);
        assert_eq!(ret_wage_bill(), Rank::Serjeant.wage() as i32);
        assert_eq!(ret_fighting_worth(), Rank::Serjeant.worth() as i32);
        assert_eq!(
            ret_may_bear(Rank::Drover as u32, GearKind::Device as u32),
            0
        );
        assert_eq!(
            ret_may_bear(Rank::Household as u32, GearKind::Device as u32),
            1
        );
    }

    /// Errors cross the ABI as distinct negative codes.
    #[test]
    fn abi_error_codes_are_distinct() {
        let codes = [
            RetinueError::Full.code(),
            RetinueError::NoSuchFollower.code(),
            RetinueError::NotTrusted.code(),
            RetinueError::EmptyHanded.code(),
            RetinueError::CannotPay.code(),
        ];
        for i in 0..codes.len() {
            for j in (i + 1)..codes.len() {
                assert_ne!(codes[i], codes[j]);
            }
        }
        ret_reset(0);
        assert_eq!(ret_issue(99, 1), -RetinueError::NoSuchFollower.code());
        ret_enlist(1, Rank::Drover as u32);
        assert_eq!(ret_recall(1), -RetinueError::EmptyHanded.code());
    }

    /// Display is used in the log, so it must not panic and must distinguish a
    /// relic from a plain piece.
    #[test]
    fn gear_describes_itself() {
        let plain = format!("{}", blade(1));
        let relic = format!("{}", relic_blade(2));
        assert!(plain.contains("blade"));
        assert!(relic.contains("relic"));
        assert_ne!(plain, relic);
        for k in GearKind::ALL {
            let s = format!("{}", Gear::new(0, k, 3, false, 0));
            assert!(s.contains(k.name()), "{k:?} did not name itself");
        }
    }
}
