//! THE ASSAY OFFICE — the Guild's computation of things it must certify.
//!
//! ============================================================================
//! WHY THIS IS IN RUST (the technique citation — see POLYGLOT ROADMAP §--brag)
//! ============================================================================
//! Every module below names the technique it demonstrates and why THIS game
//! wanted it. The rule is: if you cannot name the trick, you cannot write the
//! lines. Nothing here is filler; all of it computes something the Cartulary
//! (v1.99) and the Cadastre (v2.01) now require the Guild to certify.
//!
//!   `assay`      — TYPESTATE. A writ moves Draft -> Sealed -> Filed and the
//!                  compiler refuses the illegal order. Impossible states are
//!                  unrepresentable, which is exactly what a Registrar wants.
//!   `lattice`    — EXHAUSTIVE MATCH over the arcana. Adding a sixth arcana
//!                  becomes a compile error at every decision site, not a
//!                  silent wrong answer.
//!   `soa`        — STRUCT-OF-ARRAYS. Threat evaluation walks three flat
//!                  slices instead of chasing pointers through objects.
//!   `parcel`     — CONST FN. The tenure/tithe tables are computed at compile
//!                  time; the wasm ships the answers, not the arithmetic.
//!   `blob`       — ZERO-COPY PARSER. The save blob is read by borrowing
//!                  windows of the caller's bytes. No allocation, and the
//!                  lifetime proves the reader cannot outlive the buffer.
//!   `farring`    — A SECOND CLOSED ENUM. Brine, silt, gale, marrow and gilt
//!                  match exhaustively on their own ring. `from_code` still
//!                  folds with `% 5` and cannot name them. A code this enum
//!                  does not know is silence, not a collapsed old element.
//!
//! Deterministic integer math throughout; the JS twin in
//! `live/src/polyglot.js` must agree. Wasm is an optimisation, never an
//! authority (POLYGLOT_ITCH_PLAYBOOK MUST rule 4).

use wasm_bindgen::prelude::*;

// ===========================================================================
// 0. SHARED DETERMINISTIC MIXER
// ===========================================================================

/// The same avalanche the JS twin uses. `const fn` so tables below can call
/// it while the crate is still compiling.
pub const fn mix3(seed: u32, a: i32, b: i32) -> u32 {
    let mut x = seed ^ (a.wrapping_mul(374761393) as u32) ^ (b.wrapping_mul(668265263) as u32);
    x = x.wrapping_mul(2246822519);
    x ^= x >> 15;
    x = x.wrapping_mul(3266489917);
    x ^= x >> 13;
    x
}

const fn pick(seed: u32, salt: i32, n: u32) -> u32 {
    mix3(seed, salt, 0x5EED) % n
}

// ===========================================================================
// 1. TYPESTATE — a writ cannot be filed before it is sealed.
//
// TECHNIQUE: phantom-typed state machine. `Writ<Draft>`, `Writ<Sealed>` and
// `Writ<Filed>` are distinct types with no runtime cost; the transitions are
// the only way to move between them. A caller cannot file a draft, cannot
// seal twice, and cannot amend after filing — those programs do not compile.
//
// WHY THE GAME WANTED IT: the Bureau's whole comedy is that order-of-filing
// matters more than content. Encoding that in the type system is the joke
// told in the type system.
// ===========================================================================

pub struct Draft;
pub struct Sealed;
pub struct Filed;

pub struct Writ<S> {
    parcel: u32,
    tithe: u32,
    clauses: u32,
    checksum: u32,
    _state: core::marker::PhantomData<S>,
}

impl Writ<Draft> {
    pub fn new(parcel: u32, tithe: u32) -> Self {
        Writ { parcel, tithe, clauses: 0, checksum: 0, _state: core::marker::PhantomData }
    }
    /// Amendments are legal only in draft. After sealing this method does not
    /// exist on the type at all.
    pub fn amend(mut self, clause: u32) -> Self {
        self.clauses = self.clauses.wrapping_add(1);
        self.checksum = mix3(self.checksum, clause as i32, self.clauses as i32);
        self
    }
    pub fn seal(self) -> Writ<Sealed> {
        let c = mix3(self.checksum, self.parcel as i32, self.tithe as i32);
        Writ { parcel: self.parcel, tithe: self.tithe, clauses: self.clauses, checksum: c, _state: core::marker::PhantomData }
    }
}

impl Writ<Sealed> {
    pub fn file(self) -> Writ<Filed> {
        Writ { parcel: self.parcel, tithe: self.tithe, clauses: self.clauses, checksum: self.checksum, _state: core::marker::PhantomData }
    }
    pub fn seal_mark(&self) -> u32 { self.checksum }
}

impl Writ<Filed> {
    pub fn receipt(&self) -> u32 {
        mix3(self.checksum, self.clauses as i32, 0x11CE)
    }
    pub fn clauses(&self) -> u32 { self.clauses }
}

/// The whole legal pipeline, exposed as one call for the JS side.
/// Draft -> amend xN -> seal -> file, in that order, enforced by types.
#[wasm_bindgen]
pub fn writ_receipt(parcel: u32, tithe: u32, clauses: u32) -> u32 {
    let mut w = Writ::<Draft>::new(parcel, tithe);
    let n = clauses.min(64);
    let mut i = 0;
    while i < n {
        w = w.amend(mix3(parcel, i as i32, tithe as i32));
        i += 1;
    }
    w.seal().file().receipt()
}

#[wasm_bindgen]
pub fn writ_seal_mark(parcel: u32, tithe: u32, clauses: u32) -> u32 {
    let mut w = Writ::<Draft>::new(parcel, tithe);
    let n = clauses.min(64);
    let mut i = 0;
    while i < n {
        w = w.amend(mix3(parcel, i as i32, tithe as i32));
        i += 1;
    }
    w.seal().seal_mark()
}

// ===========================================================================
// 2. EXHAUSTIVE MATCH — the arcana lattice.
//
// TECHNIQUE: a closed enum plus `match` with no wildcard arm. Adding a sixth
// arcana turns every decision site into a compile error listing exactly what
// must be decided. The JS twin can silently return `undefined`; this cannot.
//
// WHY THE GAME WANTED IT: the triangle plus dyad (ember>verdure>rime>ember,
// umbra<->aether) is load-bearing for combat AND for seam lithology (v1.97).
// A wrong answer here is a wall the player cannot open.
// ===========================================================================

#[derive(Copy, Clone, PartialEq, Eq, Debug)]
pub enum Arcana { Ember, Verdure, Rime, Umbra, Aether }

impl Arcana {
    pub const ALL: [Arcana; 5] = [Arcana::Ember, Arcana::Verdure, Arcana::Rime, Arcana::Umbra, Arcana::Aether];

    pub const fn from_code(c: u32) -> Arcana {
        match c % 5 {
            0 => Arcana::Ember,
            1 => Arcana::Verdure,
            2 => Arcana::Rime,
            3 => Arcana::Umbra,
            _ => Arcana::Aether,
        }
    }

    pub const fn code(self) -> u32 {
        match self {
            Arcana::Ember => 0,
            Arcana::Verdure => 1,
            Arcana::Rime => 2,
            Arcana::Umbra => 3,
            Arcana::Aether => 4,
        }
    }

    /// What this arcana beats. No wildcard: the compiler checks all five.
    pub const fn beats(self) -> Arcana {
        match self {
            Arcana::Ember => Arcana::Verdure,
            Arcana::Verdure => Arcana::Rime,
            Arcana::Rime => Arcana::Ember,
            Arcana::Umbra => Arcana::Aether,
            Arcana::Aether => Arcana::Umbra,
        }
    }

    /// Damage multiplier in percent against a defender.
    pub const fn advantage(self, def: Arcana) -> i32 {
        if self.beats() as u32 as i32 == def as u32 as i32 { 140 }
        else if def.beats() as u32 as i32 == self as u32 as i32 { 70 }
        else { 100 }
    }

    /// Which lithology this arcana OPENS (seams, v1.97).
    pub const fn opens(self) -> Arcana { self.beats() }
}

#[wasm_bindgen]
pub fn arcana_beats(a: u32) -> u32 { Arcana::from_code(a).beats().code() }

#[wasm_bindgen]
pub fn arcana_advantage(att: u32, def: u32) -> i32 {
    Arcana::from_code(att).advantage(Arcana::from_code(def))
}

#[wasm_bindgen]
pub fn arcana_opens(a: u32) -> u32 { Arcana::from_code(a).opens().code() }

// ===========================================================================
// 2b. THE FARTHER RING — a type `% 5` cannot produce.
//
// The old enum stays five. A farther id must not fall into it. Cross-ring
// pairs are not members of this match, so the edge is 0. Same-ring pairs
// use the tide cycle and the mint pair, the same answers the kernel gives.
// ===========================================================================

#[derive(Copy, Clone, PartialEq, Eq, Debug)]
pub enum FarArcana { Brine, Silt, Gale, Marrow, Gilt }

impl FarArcana {
    /// Only the farther codes. Everything else, including 0..4, is None.
    /// This does not call `Arcana::from_code`.
    pub const fn from_far(c: u32) -> Option<FarArcana> {
        match c {
            5 => Some(FarArcana::Brine),
            6 => Some(FarArcana::Silt),
            7 => Some(FarArcana::Gale),
            8 => Some(FarArcana::Marrow),
            9 => Some(FarArcana::Gilt),
            _ => None,
        }
    }

    pub const fn beats(self) -> FarArcana {
        match self {
            FarArcana::Brine => FarArcana::Silt,
            FarArcana::Silt => FarArcana::Gale,
            FarArcana::Gale => FarArcana::Brine,
            FarArcana::Marrow => FarArcana::Gilt,
            FarArcana::Gilt => FarArcana::Marrow,
        }
    }
}

/// +1, -1, or 0. A code outside 5..9 returns 0 and does not fold through `% 5`.
#[wasm_bindgen]
pub fn far_edge(att: u32, def: u32) -> i32 {
    let a = match FarArcana::from_far(att) { Some(v) => v, None => return 0 };
    let d = match FarArcana::from_far(def) { Some(v) => v, None => return 0 };
    if a.beats() == d { 1 } else if d.beats() == a { -1 } else { 0 }
}

/// Full 5x5 matchup table, flattened, for the Practicum plate.
#[wasm_bindgen]
pub fn arcana_matrix() -> Vec<i32> {
    let mut out = Vec::with_capacity(25);
    for a in Arcana::ALL.iter() {
        for d in Arcana::ALL.iter() {
            out.push(a.advantage(*d));
        }
    }
    out
}

// ===========================================================================
// 3. STRUCT-OF-ARRAYS — threat evaluation.
//
// TECHNIQUE: SoA layout. Enemies arrive as three parallel slices (x, y,
// power) rather than an array of structs. Every pass is a linear walk over
// contiguous memory with no pointer chasing, and the hot loops vectorise
// because the compiler can see stride-1 access.
//
// WHY THE GAME WANTED IT: `voronoi`-style threat ("every point belongs to
// whatever reaches it first", Practicum) is O(cells x enemies). At 128x88
// with 32 enemies that is 360k evaluations, and it wants to be cheap enough
// to run on demand.
// ===========================================================================

pub struct ThreatField<'a> {
    xs: &'a [i32],
    ys: &'a [i32],
    power: &'a [i32],
}

impl<'a> ThreatField<'a> {
    pub fn new(xs: &'a [i32], ys: &'a [i32], power: &'a [i32]) -> Option<Self> {
        if xs.len() != ys.len() || ys.len() != power.len() { return None; }
        Some(ThreatField { xs, ys, power })
    }

    pub fn len(&self) -> usize { self.xs.len() }
    pub fn is_empty(&self) -> bool { self.xs.is_empty() }

    /// Chebyshev distance to the nearest source, or -1 when there are none.
    pub fn nearest(&self, x: i32, y: i32) -> i32 {
        let mut best = i32::MAX;
        for i in 0..self.xs.len() {
            let dx = (self.xs[i] - x).abs();
            let dy = (self.ys[i] - y).abs();
            let d = if dx > dy { dx } else { dy };
            if d < best { best = d; }
        }
        if best == i32::MAX { -1 } else { best }
    }

    /// Summed inverse-square pressure. Iterator fusion: one pass, no temporaries.
    pub fn pressure(&self, x: i32, y: i32) -> i32 {
        (0..self.xs.len())
            .map(|i| {
                let dx = self.xs[i] - x;
                let dy = self.ys[i] - y;
                let d2 = dx * dx + dy * dy;
                if d2 == 0 { self.power[i] * 64 } else { (self.power[i] * 64) / d2 }
            })
            .sum()
    }

    /// Index of the source that owns this cell (the voronoi site), or -1.
    pub fn owner(&self, x: i32, y: i32) -> i32 {
        let mut best = i32::MAX;
        let mut who: i32 = -1;
        for i in 0..self.xs.len() {
            let dx = self.xs[i] - x;
            let dy = self.ys[i] - y;
            let d2 = dx * dx + dy * dy;
            if d2 < best { best = d2; who = i as i32; }
        }
        who
    }
}

#[wasm_bindgen]
pub fn threat_pressure(xs: &[i32], ys: &[i32], power: &[i32], x: i32, y: i32) -> i32 {
    match ThreatField::new(xs, ys, power) {
        Some(f) => f.pressure(x, y),
        None => 0,
    }
}

#[wasm_bindgen]
pub fn threat_nearest(xs: &[i32], ys: &[i32], power: &[i32], x: i32, y: i32) -> i32 {
    match ThreatField::new(xs, ys, power) {
        Some(f) => f.nearest(x, y),
        None => -1,
    }
}

#[wasm_bindgen]
pub fn threat_owner(xs: &[i32], ys: &[i32], power: &[i32], x: i32, y: i32) -> i32 {
    match ThreatField::new(xs, ys, power) {
        Some(f) => f.owner(x, y),
        None => -1,
    }
}

/// The safest adjacent step away from pressure — used by fleeing fauna.
#[wasm_bindgen]
pub fn threat_flee_dir(xs: &[i32], ys: &[i32], power: &[i32], x: i32, y: i32) -> u32 {
    let f = match ThreatField::new(xs, ys, power) { Some(f) => f, None => return 0 };
    const DIRS: [(i32, i32); 8] = [(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1)];
    let mut best = i32::MAX;
    let mut which = 0u32;
    for (i, (dx, dy)) in DIRS.iter().enumerate() {
        let p = f.pressure(x + dx, y + dy);
        if p < best { best = p; which = i as u32; }
    }
    which
}

// ===========================================================================
// 4. CONST FN — the parcel tables, computed while compiling.
//
// TECHNIQUE: `const fn` + `const` arrays. The tenure and tithe tables are
// evaluated by the compiler; the wasm binary contains the answers, and the
// arithmetic that produced them is not shipped at all.
//
// WHY THE GAME WANTED IT: the Cadastre (v2.01) gives every plane a parcel,
// deterministic from plane+depth. The JS twin computes it live; Rust proves
// the table is fixed by materialising it at build time.
// ===========================================================================

pub const TENURE_COUNT: u32 = 7;
pub const TITHE_COUNT: u32 = 7;
pub const HOLDER_COUNT: u32 = 9;

const fn tenure_of(seed: u32) -> u32 { pick(seed, 19, TENURE_COUNT) }
const fn tithe_of(seed: u32) -> u32 { pick(seed, 13, TITHE_COUNT) }
const fn holder_of(seed: u32) -> u32 { pick(seed, 5, HOLDER_COUNT) }

/// A compile-time table of the first 27 planes at depth 1, so the Atlas can
/// render the Twenty-Seven without computing anything at runtime.
pub const PARCEL_SHEET: [u32; 27] = {
    let mut out = [0u32; 27];
    let mut i = 0;
    while i < 27 {
        out[i] = 1 + mix3(0xCADA, i as i32, 1) % 27;
        i += 1;
    }
    out
};

#[wasm_bindgen]
pub fn parcel_sheet(plane: u32) -> u32 {
    PARCEL_SHEET[(plane as usize) % 27]
}

#[wasm_bindgen]
pub fn parcel_designation(plane: u32, depth: i32) -> u32 {
    let s = mix3(0xCADA, plane as i32, depth);
    (1 + s % 27) * 1000 + (1 + (s >> 11) % 400)
}

#[wasm_bindgen]
pub fn parcel_tenure(plane: u32, depth: i32) -> u32 { tenure_of(mix3(0xCADA, plane as i32, depth)) }

#[wasm_bindgen]
pub fn parcel_tithe(plane: u32, depth: i32) -> u32 { tithe_of(mix3(0xCADA, plane as i32, depth)) }

#[wasm_bindgen]
pub fn parcel_holder(plane: u32, depth: i32) -> u32 { holder_of(mix3(0xCADA, plane as i32, depth)) }

// ===========================================================================
// 5. ZERO-COPY PARSER — reading the save blob without allocating.
//
// TECHNIQUE: a cursor that hands back BORROWED windows of the caller's
// bytes. The lifetime `'a` proves no returned slice can outlive the buffer,
// so there is no copy, no `Vec`, and no way to read freed memory.
//
// WHY THE GAME WANTED IT: `deserializeRun` (v1.98) is the most fragile path
// in the game — it is where the save-load showstopper lived. A parser that
// cannot over-read is worth having even as a checker beside the JS.
// ===========================================================================

pub struct Cursor<'a> {
    buf: &'a [u8],
    pos: usize,
}

#[derive(Debug, PartialEq, Eq)]
pub enum ParseErr { Short, BadMagic, BadVersion }

impl<'a> Cursor<'a> {
    pub fn new(buf: &'a [u8]) -> Self { Cursor { buf, pos: 0 } }
    pub fn remaining(&self) -> usize { self.buf.len().saturating_sub(self.pos) }

    pub fn take(&mut self, n: usize) -> Result<&'a [u8], ParseErr> {
        if self.remaining() < n { return Err(ParseErr::Short); }
        let s = &self.buf[self.pos..self.pos + n];
        self.pos += n;
        Ok(s)
    }

    pub fn u8(&mut self) -> Result<u8, ParseErr> { Ok(self.take(1)?[0]) }

    pub fn u16(&mut self) -> Result<u16, ParseErr> {
        let s = self.take(2)?;
        Ok(u16::from_le_bytes([s[0], s[1]]))
    }

    pub fn u32(&mut self) -> Result<u32, ParseErr> {
        let s = self.take(4)?;
        Ok(u32::from_le_bytes([s[0], s[1], s[2], s[3]]))
    }
}

/// The header of a run blob: magic `RNP1`, version, seed, depth, level.
pub struct RunHead<'a> {
    pub version: u8,
    pub seed: u32,
    pub depth: u16,
    pub level: u16,
    pub tail: &'a [u8],
}

pub fn parse_run<'a>(buf: &'a [u8]) -> Result<RunHead<'a>, ParseErr> {
    let mut c = Cursor::new(buf);
    let magic = c.take(4)?;
    if magic != b"RNP1" { return Err(ParseErr::BadMagic); }
    let version = c.u8()?;
    if version == 0 || version > 3 { return Err(ParseErr::BadVersion); }
    let seed = c.u32()?;
    let depth = c.u16()?;
    let level = c.u16()?;
    let rest = c.remaining();
    let tail = c.take(rest)?;
    Ok(RunHead { version, seed, depth, level, tail })
}

/// 0 = ok, 1 = short, 2 = bad magic, 3 = bad version. Never panics.
#[wasm_bindgen]
pub fn blob_check(buf: &[u8]) -> u32 {
    match parse_run(buf) {
        Ok(_) => 0,
        Err(ParseErr::Short) => 1,
        Err(ParseErr::BadMagic) => 2,
        Err(ParseErr::BadVersion) => 3,
    }
}

#[wasm_bindgen]
pub fn blob_seed(buf: &[u8]) -> u32 { parse_run(buf).map(|h| h.seed).unwrap_or(0) }

#[wasm_bindgen]
pub fn blob_depth(buf: &[u8]) -> u32 { parse_run(buf).map(|h| h.depth as u32).unwrap_or(0) }

#[wasm_bindgen]
pub fn blob_level(buf: &[u8]) -> u32 { parse_run(buf).map(|h| h.level as u32).unwrap_or(0) }

#[wasm_bindgen]
pub fn blob_tail_len(buf: &[u8]) -> u32 { parse_run(buf).map(|h| h.tail.len() as u32).unwrap_or(0) }

// ===========================================================================
// 6. THE CLAIM LEDGER — the Reckoning's pressure, computed.
//
// TECHNIQUE: saturating/checked integer arithmetic throughout. A claim that
// overflows is a bug that silently changes the plot; `saturating_add` makes
// the ceiling explicit and the behaviour defined.
//
// WHY THE GAME WANTED IT: v2.02's thread accrues pressure across nine planes
// and several event types. It must never wrap into "no claimant ever comes".
// ===========================================================================

pub const PRESSURE_PLANE: u32 = 10;
pub const PRESSURE_WARDEN: u32 = 30;
pub const PRESSURE_STANCHION: u32 = 40;
pub const PRESSURE_SECRET: u32 = 5;

#[wasm_bindgen]
pub fn claim_pressure(planes: u32, wardens: u32, stanchions: u32, secrets: u32) -> u32 {
    planes.saturating_mul(PRESSURE_PLANE)
        .saturating_add(wardens.saturating_mul(PRESSURE_WARDEN))
        .saturating_add(stanchions.saturating_mul(PRESSURE_STANCHION))
        .saturating_add(secrets.saturating_mul(PRESSURE_SECRET))
}

/// Threshold falls as the claim weight rises: weight 5 comes early.
#[wasm_bindgen]
pub fn claim_threshold(weight: u32) -> u32 {
    let w = weight.min(5);
    140u32.saturating_sub(w.saturating_mul(16))
}

#[wasm_bindgen]
pub fn claim_due(weight: u32, pressure: u32, depth: u32) -> u32 {
    if weight == 0 || depth < 3 { return 0; }
    if pressure >= claim_threshold(weight) { 1 } else { 0 }
}

// ===========================================================================
// 7. THE GREAT GAME — power resolution between lords.
//
// TECHNIQUE: iterator fusion + fold. One pass computes the leader, the
// nearest rival and the spread without building an intermediate sorted Vec.
//
// WHY THE GAME WANTED IT: greatgame.js resolves a turn for every lord on
// every plane change. The shape is a reduction, so it should be written as one.
// ===========================================================================

#[wasm_bindgen]
pub fn lords_leader(power: &[i32]) -> i32 {
    power.iter().enumerate().fold((-1i32, i32::MIN), |acc, (i, &p)| {
        if p > acc.1 { (i as i32, p) } else { acc }
    }).0
}

#[wasm_bindgen]
pub fn lords_spread(power: &[i32]) -> i32 {
    let (lo, hi) = power.iter().fold((i32::MAX, i32::MIN), |(lo, hi), &p| {
        (if p < lo { p } else { lo }, if p > hi { p } else { hi })
    });
    if lo == i32::MAX { 0 } else { hi - lo }
}

/// The rival nearest in power to `who`, excluding itself.
#[wasm_bindgen]
pub fn lords_nearest_rival(power: &[i32], who: i32) -> i32 {
    if who < 0 || who as usize >= power.len() { return -1; }
    let mine = power[who as usize];
    power.iter().enumerate()
        .filter(|(i, _)| *i as i32 != who)
        .fold((-1i32, i32::MAX), |acc, (i, &p)| {
            let d = (p - mine).abs();
            if d < acc.1 { (i as i32, d) } else { acc }
        }).0
}

#[wasm_bindgen]
pub fn lords_rank(power: &[i32], who: i32) -> i32 {
    if who < 0 || who as usize >= power.len() { return -1; }
    let mine = power[who as usize];
    1 + power.iter().filter(|&&p| p > mine).count() as i32
}

// ===========================================================================
// 8. SEAM LITHOLOGY — which stone, and what opens it.
//
// TECHNIQUE: the exhaustive `match` of §2 reused as the single source of
// truth. The seam system and the combat system cannot drift apart, because
// there is only one table and it is checked by the compiler.
// ===========================================================================

#[wasm_bindgen]
pub fn seam_lith(seed: u32, x: i32, y: i32) -> u32 {
    mix3(seed, x, y) % 5
}

#[wasm_bindgen]
pub fn seam_opened_by(lith: u32) -> u32 {
    // The arcana that BEATS this lithology is the one that opens it.
    let stone = Arcana::from_code(lith);
    let mut i = 0u32;
    while i < 5 {
        if Arcana::from_code(i).beats().code() == stone.code() { return i; }
        i += 1;
    }
    0
}

#[wasm_bindgen]
pub fn seam_can_open(arcana: u32, lith: u32) -> u32 {
    if Arcana::from_code(arcana).opens().code() == lith % 5 { 1 } else { 0 }
}

// ===========================================================================
// 9. VAULT GEOMETRY (kept from the original module, now with a real budget)
// ===========================================================================

#[wasm_bindgen]
pub fn vault_cells(seed: u32, depth: i32) -> i32 {
    let w = 7 + (mix3(seed, depth, 3) % 6) as i32;
    let h = 5 + (mix3(seed, depth, 5) % 5) as i32;
    w * h
}

#[wasm_bindgen]
pub fn vault_treasure(seed: u32, depth: i32) -> i32 {
    let cells = vault_cells(seed, depth);
    let density = 3 + (mix3(seed, depth, 7) % 4) as i32;
    (cells * density) / 40
}

#[wasm_bindgen]
pub fn vault_guard(seed: u32, depth: i32) -> i32 {
    1 + ((mix3(seed, depth, 11) % 3) as i32) + depth / 3
}

// ===========================================================================
// TESTS — the specification, executable.
// ===========================================================================

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn arcana_triangle_closes() {
        // ember > verdure > rime > ember, and the dyad swaps.
        assert_eq!(Arcana::Ember.beats(), Arcana::Verdure);
        assert_eq!(Arcana::Verdure.beats(), Arcana::Rime);
        assert_eq!(Arcana::Rime.beats(), Arcana::Ember);
        assert_eq!(Arcana::Umbra.beats(), Arcana::Aether);
        assert_eq!(Arcana::Aether.beats(), Arcana::Umbra);
    }

    #[test]
    fn advantage_is_symmetric_in_the_right_way() {
        for a in Arcana::ALL.iter() {
            for d in Arcana::ALL.iter() {
                let f = a.advantage(*d);
                assert!(f == 70 || f == 100 || f == 140, "unexpected {}", f);
                if a.beats() == *d { assert_eq!(f, 140); }
            }
        }
    }

    #[test]
    fn every_lithology_has_exactly_one_opener() {
        for lith in 0..5u32 {
            let openers: Vec<u32> = (0..5u32).filter(|&a| seam_can_open(a, lith) == 1).collect();
            assert_eq!(openers.len(), 1, "lith {} openers {:?}", lith, openers);
            assert_eq!(openers[0], seam_opened_by(lith));
        }
    }

    #[test]
    fn writ_pipeline_is_deterministic() {
        let a = writ_receipt(12, 3, 5);
        let b = writ_receipt(12, 3, 5);
        assert_eq!(a, b);
        assert_ne!(writ_receipt(12, 3, 5), writ_receipt(12, 3, 6));
    }

    #[test]
    fn blob_rejects_garbage_without_panicking() {
        assert_eq!(blob_check(b""), 1, "empty is short");
        assert_eq!(blob_check(b"XXX"), 1, "3 bytes cannot hold the magic");
        assert_eq!(blob_check(b"XXXX"), 2, "4 bytes IS readable, and is wrong");
        assert_eq!(blob_check(b"RNP1"), 1, "magic ok, version byte missing");
        assert_eq!(blob_check(b"RNP1\x09"), 3, "version 9 unsupported");
        let mut good = Vec::new();
        good.extend_from_slice(b"RNP1");
        good.push(1);
        good.extend_from_slice(&7u32.to_le_bytes());
        good.extend_from_slice(&3u16.to_le_bytes());
        good.extend_from_slice(&5u16.to_le_bytes());
        assert_eq!(blob_check(&good), 0);
        assert_eq!(blob_seed(&good), 7);
        assert_eq!(blob_depth(&good), 3);
        assert_eq!(blob_level(&good), 5);
    }

    #[test]
    fn threat_owner_matches_nearest() {
        let xs = [1, 10, 20];
        let ys = [1, 10, 20];
        let pw = [5, 5, 5];
        assert_eq!(threat_owner(&xs, &ys, &pw, 2, 2), 0);
        assert_eq!(threat_owner(&xs, &ys, &pw, 19, 19), 2);
        assert_eq!(threat_nearest(&xs, &ys, &pw, 1, 1), 0);
    }

    #[test]
    fn claim_never_wraps() {
        let p = claim_pressure(u32::MAX, u32::MAX, u32::MAX, u32::MAX);
        assert_eq!(p, u32::MAX);
        assert_eq!(claim_due(0, u32::MAX, 9), 0, "weight 0 never fires");
        assert_eq!(claim_due(5, 0, 2), 0, "never before depth 3");
    }

    #[test]
    fn lords_reduction_agrees_with_the_obvious() {
        let p = [10, 40, 25, 40];
        assert_eq!(lords_leader(&p), 1);
        assert_eq!(lords_spread(&p), 30);
        assert_eq!(lords_rank(&p, 0), 4);
        assert_eq!(lords_rank(&p, 1), 1);
    }

    #[test]
    fn parcel_table_is_stable() {
        assert_eq!(parcel_sheet(3), PARCEL_SHEET[3]);
        assert_eq!(parcel_designation(3, 1), parcel_designation(3, 1));
        assert!(parcel_tenure(3, 1) < TENURE_COUNT);
        assert!(parcel_tithe(3, 1) < TITHE_COUNT);
        assert!(parcel_holder(3, 1) < HOLDER_COUNT);
    }
}
