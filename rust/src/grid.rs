//! THE SURVEYOR'S GRID — bit-packed terrain, and an arena that frees at once.
//!
//! ============================================================================
//! TECHNIQUE CITATIONS (POLYGLOT ROADMAP §--brag: name the trick or do not
//! write the lines)
//! ============================================================================
//!   `BitGrid`   — BIT-PACKING. 128x88 tiles at one bit each is 1408 bytes
//!                 instead of 11,264. The whole plane fits in L1, so a
//!                 flood-fill touches cache lines instead of pages.
//!   `Arena`     — BUMP ALLOCATION with a single reset. Per-plane scratch is
//!                 allocated by incrementing a cursor and freed by setting it
//!                 back to zero. No per-node free, no fragmentation.
//!   `flood`     — EXPLICIT STACK. Recursion depth on a 128x88 cave can reach
//!                 thousands; an explicit Vec cannot blow the wasm stack.
//!   `Rle`       — RUN-LENGTH over the packed rows, so a plane can be sent to
//!                 JS or stored in a save blob without a general compressor.
//!
//! WHY THE GAME WANTED IT: `world.js` proved (over 120 seeds) that caves are
//! connected, and v1.97 added seams that can OPEN. Both questions —
//! "is it connected?" and "what does opening this seam connect?" — are
//! flood-fills over the tile grid, and they now want to be cheap enough to
//! ask every time a seam breaks.

use wasm_bindgen::prelude::*;

pub const GRID_W: usize = 128;
pub const GRID_H: usize = 88;
const WORDS: usize = (GRID_W * GRID_H + 63) / 64;

// ===========================================================================
// BIT-PACKED GRID
// ===========================================================================

#[derive(Clone)]
pub struct BitGrid {
    bits: [u64; WORDS],
}

impl Default for BitGrid {
    fn default() -> Self { BitGrid { bits: [0u64; WORDS] } }
}

impl BitGrid {
    pub fn new() -> Self { Self::default() }

    #[inline]
    fn index(x: usize, y: usize) -> usize { y * GRID_W + x }

    #[inline]
    pub fn get(&self, x: usize, y: usize) -> bool {
        if x >= GRID_W || y >= GRID_H { return false; }
        let i = Self::index(x, y);
        (self.bits[i >> 6] >> (i & 63)) & 1 == 1
    }

    #[inline]
    pub fn set(&mut self, x: usize, y: usize, v: bool) {
        if x >= GRID_W || y >= GRID_H { return; }
        let i = Self::index(x, y);
        let m = 1u64 << (i & 63);
        if v { self.bits[i >> 6] |= m; } else { self.bits[i >> 6] &= !m; }
    }

    /// Population count over the whole grid — one `count_ones` per word
    /// rather than 11,264 conditionals.
    pub fn count(&self) -> u32 {
        self.bits.iter().map(|w| w.count_ones()).sum()
    }

    pub fn clear(&mut self) { self.bits = [0u64; WORDS]; }

    /// Load from a byte-per-tile slice: 0 = floor (set), anything else = wall.
    pub fn from_tiles(tiles: &[u8]) -> Self {
        let mut g = Self::new();
        let n = tiles.len().min(GRID_W * GRID_H);
        for i in 0..n {
            if tiles[i] == 0 {
                g.bits[i >> 6] |= 1u64 << (i & 63);
            }
        }
        g
    }

    /// Bitwise ops let whole-grid questions be answered a word at a time.
    pub fn intersect(&self, other: &BitGrid) -> BitGrid {
        let mut out = BitGrid::new();
        for i in 0..WORDS { out.bits[i] = self.bits[i] & other.bits[i]; }
        out
    }

    pub fn difference(&self, other: &BitGrid) -> BitGrid {
        let mut out = BitGrid::new();
        for i in 0..WORDS { out.bits[i] = self.bits[i] & !other.bits[i]; }
        out
    }

    pub fn equals(&self, other: &BitGrid) -> bool {
        self.bits.iter().zip(other.bits.iter()).all(|(a, b)| a == b)
    }
}

// ===========================================================================
// ARENA — bump allocation, one reset.
// ===========================================================================

pub struct Arena {
    buf: Vec<u32>,
    cursor: usize,
}

impl Arena {
    pub fn with_capacity(n: usize) -> Self {
        Arena { buf: vec![0u32; n], cursor: 0 }
    }
    /// Hand out a window. Returns None rather than growing — a plane's
    /// scratch budget is fixed on purpose, so a runaway is a visible failure.
    pub fn alloc(&mut self, n: usize) -> Option<&mut [u32]> {
        if self.cursor + n > self.buf.len() { return None; }
        let s = self.cursor;
        self.cursor += n;
        Some(&mut self.buf[s..s + n])
    }
    /// Free everything at once. This is the entire deallocation strategy.
    pub fn reset(&mut self) { self.cursor = 0; }
    pub fn used(&self) -> usize { self.cursor }
    pub fn capacity(&self) -> usize { self.buf.len() }
}

// ===========================================================================
// FLOOD FILL — explicit stack, never recursion.
// ===========================================================================

/// Fill from (sx, sy) across set bits. Returns the region size and marks
/// `seen`. Four-connected, matching `world.js`.
pub fn flood(open: &BitGrid, seen: &mut BitGrid, sx: usize, sy: usize) -> u32 {
    if !open.get(sx, sy) || seen.get(sx, sy) { return 0; }
    let mut stack: Vec<(usize, usize)> = Vec::with_capacity(256);
    stack.push((sx, sy));
    seen.set(sx, sy, true);
    let mut n = 0u32;
    while let Some((x, y)) = stack.pop() {
        n += 1;
        let neigh = [
            (x.wrapping_add(1), y), (x.wrapping_sub(1), y),
            (x, y.wrapping_add(1)), (x, y.wrapping_sub(1)),
        ];
        for (nx, ny) in neigh {
            if nx >= GRID_W || ny >= GRID_H { continue; }
            if !open.get(nx, ny) || seen.get(nx, ny) { continue; }
            seen.set(nx, ny, true);
            stack.push((nx, ny));
        }
    }
    n
}

/// How many disjoint regions does this plane have? 1 means connected.
pub fn region_count(open: &BitGrid) -> u32 {
    let mut seen = BitGrid::new();
    let mut regions = 0u32;
    for y in 0..GRID_H {
        for x in 0..GRID_W {
            if open.get(x, y) && !seen.get(x, y) {
                flood(open, &mut seen, x, y);
                regions += 1;
            }
        }
    }
    regions
}

/// The size of the largest region.
pub fn largest_region(open: &BitGrid) -> u32 {
    let mut seen = BitGrid::new();
    let mut best = 0u32;
    for y in 0..GRID_H {
        for x in 0..GRID_W {
            if open.get(x, y) && !seen.get(x, y) {
                let n = flood(open, &mut seen, x, y);
                if n > best { best = n; }
            }
        }
    }
    best
}

// ===========================================================================
// RLE — pack the grid for a save blob without a general compressor.
// ===========================================================================

pub struct Rle;

impl Rle {
    /// Runs of (value, length) over the packed bits, length capped at 255.
    pub fn encode(g: &BitGrid) -> Vec<u8> {
        let mut out = Vec::new();
        let total = GRID_W * GRID_H;
        let mut i = 0usize;
        while i < total {
            let v = g.get(i % GRID_W, i / GRID_W);
            let mut run = 1usize;
            while i + run < total
                && run < 255
                && g.get((i + run) % GRID_W, (i + run) / GRID_W) == v
            {
                run += 1;
            }
            out.push(if v { 1 } else { 0 });
            out.push(run as u8);
            i += run;
        }
        out
    }

    pub fn decode(data: &[u8]) -> BitGrid {
        let mut g = BitGrid::new();
        let mut i = 0usize;
        let mut cell = 0usize;
        let total = GRID_W * GRID_H;
        while i + 1 < data.len() && cell < total {
            let v = data[i] != 0;
            let run = data[i + 1] as usize;
            for k in 0..run {
                let c = cell + k;
                if c >= total { break; }
                g.set(c % GRID_W, c / GRID_W, v);
            }
            cell += run;
            i += 2;
        }
        g
    }
}

// ===========================================================================
// WASM SURFACE
// ===========================================================================

#[wasm_bindgen]
pub fn grid_regions(tiles: &[u8]) -> u32 { region_count(&BitGrid::from_tiles(tiles)) }

#[wasm_bindgen]
pub fn grid_largest(tiles: &[u8]) -> u32 { largest_region(&BitGrid::from_tiles(tiles)) }

#[wasm_bindgen]
pub fn grid_open_count(tiles: &[u8]) -> u32 { BitGrid::from_tiles(tiles).count() }

#[wasm_bindgen]
pub fn grid_connected(tiles: &[u8]) -> u32 {
    if region_count(&BitGrid::from_tiles(tiles)) <= 1 { 1 } else { 0 }
}

/// What would opening this seam gain? The size of the region it joins that
/// is NOT already the main region. 0 means the seam opens nothing new.
#[wasm_bindgen]
pub fn seam_gain(tiles: &[u8], x: u32, y: u32) -> u32 {
    let base = BitGrid::from_tiles(tiles);
    let before = largest_region(&base);
    let mut opened = base.clone();
    opened.set(x as usize, y as usize, true);
    let after = largest_region(&opened);
    after.saturating_sub(before)
}

#[wasm_bindgen]
pub fn grid_rle_len(tiles: &[u8]) -> u32 {
    Rle::encode(&BitGrid::from_tiles(tiles)).len() as u32
}

#[wasm_bindgen]
pub fn arena_probe(capacity: u32, take: u32, times: u32) -> u32 {
    let mut a = Arena::with_capacity(capacity as usize);
    let mut ok = 0u32;
    for _ in 0..times {
        if a.alloc(take as usize).is_some() { ok += 1; }
    }
    a.reset();
    ok
}

// ===========================================================================
// TESTS
// ===========================================================================

#[cfg(test)]
mod tests {
    use super::*;

    fn all_floor() -> Vec<u8> { vec![0u8; GRID_W * GRID_H] }

    #[test]
    fn bitgrid_packs_and_counts() {
        let mut g = BitGrid::new();
        assert_eq!(g.count(), 0);
        g.set(0, 0, true);
        g.set(127, 87, true);
        assert!(g.get(0, 0) && g.get(127, 87));
        assert_eq!(g.count(), 2);
        g.set(0, 0, false);
        assert_eq!(g.count(), 1);
        assert!(!g.get(200, 200), "out of range reads are false, not panics");
    }

    #[test]
    fn one_open_cave_is_one_region() {
        let t = all_floor();
        assert_eq!(grid_regions(&t), 1);
        assert_eq!(grid_connected(&t), 1);
        assert_eq!(grid_open_count(&t), (GRID_W * GRID_H) as u32);
    }

    #[test]
    fn a_wall_across_the_middle_splits_it() {
        let mut t = all_floor();
        for x in 0..GRID_W { t[44 * GRID_W + x] = 1; }
        assert_eq!(grid_regions(&t), 2);
        assert_eq!(grid_connected(&t), 0);
    }

    #[test]
    fn seam_gain_reports_what_opening_joins() {
        let mut t = all_floor();
        for x in 0..GRID_W { t[44 * GRID_W + x] = 1; }
        // Opening one cell in that wall should join the two halves.
        let gain = seam_gain(&t, 10, 44);
        assert!(gain > 0, "opening the seam must gain ground, got {}", gain);
    }

    #[test]
    fn rle_round_trips() {
        let mut t = all_floor();
        for x in 0..GRID_W { t[10 * GRID_W + x] = 1; }
        let g = BitGrid::from_tiles(&t);
        let packed = Rle::encode(&g);
        let back = Rle::decode(&packed);
        assert!(g.equals(&back), "RLE must round-trip exactly");
        assert!(packed.len() < GRID_W * GRID_H, "and it must actually be smaller");
    }

    #[test]
    fn arena_is_bounded_and_resets() {
        let mut a = Arena::with_capacity(16);
        assert!(a.alloc(8).is_some());
        assert!(a.alloc(8).is_some());
        assert!(a.alloc(1).is_none(), "arena refuses to grow");
        a.reset();
        assert_eq!(a.used(), 0);
        assert!(a.alloc(16).is_some());
        assert_eq!(arena_probe(16, 8, 3), 2);
    }

    #[test]
    fn set_ops_work_a_word_at_a_time() {
        let mut a = BitGrid::new();
        let mut b = BitGrid::new();
        a.set(1, 1, true); a.set(2, 2, true);
        b.set(2, 2, true);
        assert_eq!(a.intersect(&b).count(), 1);
        assert_eq!(a.difference(&b).count(), 1);
    }
}
