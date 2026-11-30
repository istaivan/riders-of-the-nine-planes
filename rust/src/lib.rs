//! Vault geometry, unique-name parts, and artifact affixes.
//! Deterministic integer math. The JS twin in live/src/polyglot.js matches.

use wasm_bindgen::prelude::*;

fn mix(seed: u32, a: i32, b: i32) -> u32 {
    let mut x = seed
        ^ (a.wrapping_mul(374761393) as u32)
        ^ (b.wrapping_mul(668265263) as u32);
    x = x.wrapping_mul(2246822519);
    x ^= x >> 15;
    x = x.wrapping_mul(3266489917);
    x ^= x >> 13;
    x
}

#[wasm_bindgen]
pub fn vault_hash(seed: u32, depth: i32, x: i32, y: i32) -> u32 {
    mix(mix(seed, depth, x), y, 41)
}

#[wasm_bindgen]
pub fn vault_w(seed: u32, depth: i32) -> i32 {
    7 + (mix(seed, depth, 3) % 6) as i32
}

#[wasm_bindgen]
pub fn vault_h(seed: u32, depth: i32) -> i32 {
    5 + (mix(seed, depth, 5) % 5) as i32
}

#[wasm_bindgen]
pub fn vault_door(seed: u32, depth: i32) -> i32 {
    (mix(seed, depth, 9) % 4) as i32
}

#[wasm_bindgen]
pub fn unique_prefix(seed: u32, plane: i32) -> i32 {
    (mix(seed, plane, 13) % 16) as i32
}

#[wasm_bindgen]
pub fn unique_suffix(seed: u32, plane: i32) -> i32 {
    (mix(seed, plane, 17) % 16) as i32
}

#[wasm_bindgen]
pub fn artifact_affix(seed: u32, depth: i32) -> i32 {
    (mix(seed, depth, 19) % 12) as i32
}

#[wasm_bindgen]
pub fn artifact_power(seed: u32, depth: i32) -> i32 {
    2 + (depth.max(1) / 3) + (mix(seed, depth, 23) % 3) as i32
}

#[wasm_bindgen]
pub fn has_vault(seed: u32, depth: i32) -> i32 {
    let permille = 80 + depth.max(0) * 6;
    if ((mix(seed, depth, 11) % 1000) as i32) < permille {
        1
    } else {
        0
    }
}

/// Plane-family → shoeing index. Matches live/src/kit.js SHOE_BY_FAMILY.
/// 0 material 1 verdant 2 frost 3 salt 4 fire 5 kiln 6 cog 7 bureau
/// 8 gilded 9 void 10 nodes 11 shadow 12 under 13 seal 14 caverns
#[wasm_bindgen]
pub fn shoe_index(family: i32) -> i32 {
    match family {
        0 | 1 | 8 => 0,      // road-shoes
        2 | 14 => 2,         // frost-caulks
        3 => 4,              // salt-cups
        4 | 5 => 3,          // ember-nails
        6 | 7 => 5,          // cog-cleats
        9 | 10 | 11 => 6,    // hush-felt
        12 | 13 => 7,        // nail-shoes
        _ => 0,
    }
}

#[wasm_bindgen]
pub fn saddle_points() -> i32 {
    9
}

// v2.04 — THE ASSAY OFFICE. Real technique demos; see assay.rs header.
pub mod assay;
pub mod lists;
pub mod retinue;
pub mod grid;
pub mod passes;
